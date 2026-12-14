import { Mp3Encoder } from '@breezystack/lamejs';
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { CATEGORIES, getCategoryById } from '../data/questions';
import { CategoryId, LegacyArchiveProfile, VoiceRecording } from '../types';
import { assetUrl, getApiUrl } from './apiUrl';
import { getAudioBlob } from './localMediaDb';

const TARGET_SAMPLE_RATE = 44100;
const FULL_BOOK_COVER_URL = assetUrl(
  '/src/assets/images/cartoon_family_backdrop_1797022559499.jpg',
);

export interface AudiobookBuildProgress {
  percent: number;
  message: string;
}

export interface AudiobookResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  format: 'mp3' | 'mp4';
  durationSec: number;
  trackCount: number;
  title: string;
}

function slugifyFilename(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'luisterboek'
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const comma = reader.result.indexOf(',');
        resolve(comma >= 0 ? reader.result.slice(comma + 1) : reader.result);
      } else {
        reject(new Error('Kan bestand niet omzetten naar base64.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Leesfout bij bestand.'));
    reader.readAsDataURL(blob);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Omslagfoto kon niet worden geladen.'));
    img.src = src;
  });
}

async function decodeToMono44100(blob: Blob): Promise<Float32Array> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Audiodecodering wordt niet ondersteund in deze browser.');
  }

  const arrayBuffer = await blob.arrayBuffer();
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const targetLength = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
    const offline = new OfflineAudioContext(1, targetLength, TARGET_SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0).slice();
  } finally {
    await ctx.close().catch(() => {});
  }
}

export function selectRecordingsForScope(
  recordings: VoiceRecording[],
  scope: CategoryId | 'all',
): VoiceRecording[] {
  const categoryOrder = new Map(CATEGORIES.map((c, idx) => [c.id, idx]));
  return [...recordings]
    .filter((r) => (scope === 'all' ? true : getCategoryById(r.categoryId).id === scope))
    .sort((a, b) => {
      const catA = categoryOrder.get(getCategoryById(a.categoryId).id) ?? 0;
      const catB = categoryOrder.get(getCategoryById(b.categoryId).id) ?? 0;
      if (catA !== catB) return catA - catB;
      if (a.questionId !== b.questionId) return a.questionId - b.questionId;
      return a.createdAtMs - b.createdAtMs;
    });
}

async function buildConcatenatedPcm(
  recordings: VoiceRecording[],
  onProgress?: (p: AudiobookBuildProgress) => void,
): Promise<{ samples: Float32Array; durationSec: number; trackCount: number }> {
  if (recordings.length === 0) {
    throw new Error('Er zijn nog geen opnames gevonden voor deze selectie.');
  }

  const segments: Float32Array[] = [];
  const shortGapSamples = Math.floor(TARGET_SAMPLE_RATE * 0.7);
  const chapterGapSamples = Math.floor(TARGET_SAMPLE_RATE * 1.4);
  let prevCatId: CategoryId | null = null;
  let validCount = 0;

  for (let i = 0; i < recordings.length; i++) {
    const rec = recordings[i];
    onProgress?.({
      percent: Math.round(((i + 0.5) / recordings.length) * 45),
      message: `Stemopname ${i + 1} van ${recordings.length} voorbereiden...`,
    });

    const blob = await getAudioBlob(rec.localBlobKey);
    if (!blob) continue;

    try {
      const mono = await decodeToMono44100(blob);
      const catId = getCategoryById(rec.categoryId).id;
      if (validCount > 0) {
        const gapSize = prevCatId !== null && prevCatId !== catId ? chapterGapSamples : shortGapSamples;
        segments.push(new Float32Array(gapSize));
      }
      segments.push(mono);
      prevCatId = catId;
      validCount++;
    } catch {
      // Onleesbaar audiofragment overslaan zodat het luisterboek altijd afbouwt
    }
  }

  if (validCount === 0 || segments.length === 0) {
    throw new Error('Geen lokale audiobestanden gevonden op dit apparaat om samen te voegen.');
  }

  const totalSamples = segments.reduce((sum, seg) => sum + seg.length, 0);
  const merged = new Float32Array(totalSamples);
  let offset = 0;
  for (const seg of segments) {
    merged.set(seg, offset);
    offset += seg.length;
  }

  return {
    samples: merged,
    durationSec: totalSamples / TARGET_SAMPLE_RATE,
    trackCount: validCount,
  };
}

async function encodePcmToMp3Blob(
  samples: Float32Array,
  onProgress?: (p: AudiobookBuildProgress) => void,
  progressOffset = 45,
  progressSpan = 50,
): Promise<Blob> {
  const encoder = new Mp3Encoder(1, TARGET_SAMPLE_RATE, 128);
  const int16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const blockSize = 1152;
  const mp3Chunks: Uint8Array<ArrayBuffer>[] = [];
  let yieldCounter = 0;

  for (let i = 0; i < int16.length; i += blockSize) {
    const slice = int16.subarray(i, i + blockSize);
    const encoded = encoder.encodeBuffer(slice);
    if (encoded.length > 0) {
      mp3Chunks.push(new Uint8Array(encoded));
    }

    yieldCounter++;
    if (yieldCounter % 200 === 0) {
      const ratio = i / int16.length;
      onProgress?.({
        percent: Math.min(97, Math.round(progressOffset + ratio * progressSpan)),
        message: 'MP3-luisterboek samenstellen...',
      });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    mp3Chunks.push(new Uint8Array(flushed));
  }

  return new Blob(mp3Chunks, { type: 'audio/mpeg' });
}

export async function mergeAudioBlobsToMp3(
  blobs: Blob[],
): Promise<{ blob: Blob; mimeType: string }> {
  const valid = blobs.filter((b) => b.size > 0);
  if (valid.length === 0) {
    throw new Error('Geen audiofragmenten om samen te voegen.');
  }
  if (valid.length === 1) {
    return { blob: valid[0], mimeType: valid[0].type || 'audio/webm' };
  }

  const decodedSegments: Float32Array[] = [];
  const tinyGapSamples = Math.floor(TARGET_SAMPLE_RATE * 0.06);

  for (const segBlob of valid) {
    try {
      const mono = await decodeToMono44100(segBlob);
      if (decodedSegments.length > 0) {
        decodedSegments.push(new Float32Array(tinyGapSamples));
      }
      decodedSegments.push(mono);
    } catch {
      // Sla een beschadigd fragment over zodat resterende audio behouden blijft
    }
  }

  if (decodedSegments.length === 0) {
    return { blob: valid[valid.length - 1], mimeType: valid[valid.length - 1].type || 'audio/webm' };
  }

  const totalSamples = decodedSegments.reduce((sum, seg) => sum + seg.length, 0);
  const merged = new Float32Array(totalSamples);
  let offset = 0;
  for (const seg of decodedSegments) {
    merged.set(seg, offset);
    offset += seg.length;
  }

  const mp3Blob = await encodePcmToMp3Blob(merged);
  return { blob: mp3Blob, mimeType: 'audio/mpeg' };
}

async function renderCoverCanvas(
  profile: LegacyArchiveProfile,
  scope: CategoryId | 'all',
  trackCount: number,
  durationSec: number,
): Promise<HTMLCanvasElement> {
  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context niet beschikbaar.');

  const category = scope === 'all' ? null : getCategoryById(scope);
  const coverUrl = category ? category.coverImage : FULL_BOOK_COVER_URL;

  ctx.fillStyle = '#1F1D1A';
  ctx.fillRect(0, 0, width, height);

  try {
    const img = await loadImage(coverUrl);
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = (width - drawW) / 2;
    const drawY = (height - drawH) * 0.22;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } catch {
    // Val terug op egale donkere achtergrond als afbeelding ontbreekt
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, 'rgba(31, 29, 26, 0.28)');
  gradient.addColorStop(0.55, 'rgba(31, 29, 26, 0.52)');
  gradient.addColorStop(1, 'rgba(20, 18, 16, 0.94)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const mins = Math.max(1, Math.round(durationSec / 60));
  const eyebrow = category
    ? `LUISTERBOEK · HOOFDSTUK ${category.episodeNumber}`
    : 'WOENTIFY · VOLLEDIG LUISTERBOEK';
  const mainTitle = category ? category.title : profile.bookTitle || 'Ons Familieherinneringsboek';
  const subtitle = `Verteld door ${profile.motherName} · ${trackCount} ${
    trackCount === 1 ? 'verhaal' : 'verhalen'
  } · ±${mins} min`;

  ctx.fillStyle = '#E3B8BF';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(eyebrow, 72, height - 166);

  ctx.fillStyle = '#FAF8F5';
  ctx.font = '700 52px Georgia, serif';
  ctx.fillText(mainTitle.slice(0, 44), 72, height - 102);

  ctx.fillStyle = 'rgba(250, 248, 245, 0.86)';
  ctx.font = '400 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 72, height - 56);

  return canvas;
}

async function encodeMp4InBrowser(
  samples: Float32Array,
  coverCanvas: HTMLCanvasElement,
  onProgress?: (p: AudiobookBuildProgress) => void,
): Promise<Blob> {
  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    throw new Error('WebCodecs MP4 wordt niet ondersteund door deze browser.');
  }

  const videoConfig: VideoEncoderConfig = {
    codec: 'avc1.42E01E',
    width: coverCanvas.width,
    height: coverCanvas.height,
    bitrate: 350_000,
    framerate: 1,
  };
  const audioConfig: AudioEncoderConfig = {
    codec: 'mp4a.40.2',
    numberOfChannels: 1,
    sampleRate: TARGET_SAMPLE_RATE,
    bitrate: 96_000,
  };

  const [vSupport, aSupport] = await Promise.all([
    VideoEncoder.isConfigSupported(videoConfig),
    AudioEncoder.isConfigSupported(audioConfig),
  ]);

  if (!vSupport.supported || !aSupport.supported) {
    throw new Error('MP4-hardwarecodering (H.264/AAC) is niet beschikbaar in deze browser.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: coverCanvas.width,
      height: coverCanvas.height,
      frameRate: 1,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 1,
      sampleRate: TARGET_SAMPLE_RATE,
    },
    fastStart: 'in-memory',
  });

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      throw err;
    },
  });
  videoEncoder.configure(videoConfig);

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (err) => {
      throw err;
    },
  });
  audioEncoder.configure(audioConfig);

  onProgress?.({ percent: 70, message: 'Omslagfoto en videoframes toevoegen...' });
  const totalSec = Math.max(1, Math.ceil(samples.length / TARGET_SAMPLE_RATE));
  const stepSec = totalSec > 120 ? 5 : 2;
  for (let sec = 0; sec < totalSec; sec += stepSec) {
    const frame = new VideoFrame(coverCanvas, {
      timestamp: sec * 1_000_000,
      duration: Math.min(stepSec, totalSec - sec) * 1_000_000,
    });
    videoEncoder.encode(frame, { keyFrame: sec === 0 });
    frame.close();
  }

  onProgress?.({ percent: 82, message: 'Stemgeluid coderen naar MP4...' });
  const chunkSize = 4096;
  for (let i = 0; i < samples.length; i += chunkSize) {
    const slice = samples.subarray(i, i + chunkSize);
    const timestampUs = Math.round((i / TARGET_SAMPLE_RATE) * 1_000_000);
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate: TARGET_SAMPLE_RATE,
      numberOfFrames: slice.length,
      numberOfChannels: 1,
      timestamp: timestampUs,
      data: new Float32Array(slice),
    });
    audioEncoder.encode(audioData);
    audioData.close();
    if ((i / chunkSize) % 60 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  await Promise.all([videoEncoder.flush(), audioEncoder.flush()]);
  videoEncoder.close();
  audioEncoder.close();
  muxer.finalize();

  return new Blob([target.buffer], { type: 'video/mp4' });
}

export async function buildAudiobook(
  format: 'mp3' | 'mp4',
  profile: LegacyArchiveProfile,
  recordings: VoiceRecording[],
  scope: CategoryId | 'all',
  onProgress?: (p: AudiobookBuildProgress) => void,
): Promise<AudiobookResult> {
  const selected = selectRecordingsForScope(recordings, scope);
  const category = scope === 'all' ? null : getCategoryById(scope);
  const baseTitle = category
    ? `${profile.bookTitle} - ${category.title}`
    : `${profile.bookTitle || 'Ons Familieherinneringsboek'} - Luisterboek`;
  const slug = slugifyFilename(baseTitle);

  const { samples, durationSec, trackCount } = await buildConcatenatedPcm(selected, onProgress);

  if (format === 'mp3') {
    onProgress?.({ percent: 50, message: 'MP3-luisterboek samenstellen...' });
    const mp3Blob = await encodePcmToMp3Blob(samples, onProgress, 48, 49);
    onProgress?.({ percent: 100, message: 'MP3-luisterboek is klaar om te downloaden of te versturen.' });
    return {
      blob: mp3Blob,
      filename: `${slug}.mp3`,
      mimeType: 'audio/mpeg',
      format: 'mp3',
      durationSec,
      trackCount,
      title: baseTitle,
    };
  }

  // MP4 Luisterboek
  onProgress?.({ percent: 50, message: 'Omslagfoto van het luisterboek opmaken...' });
  const coverCanvas = await renderCoverCanvas(profile, scope, trackCount, durationSec);

  if (navigator.onLine) {
    try {
      onProgress?.({ percent: 58, message: 'Audio voorbereiden voor MP4-video...' });
      const tempMp3 = await encodePcmToMp3Blob(samples, onProgress, 58, 22);
      const coverBlob = await new Promise<Blob>((resolve, reject) => {
        coverCanvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Omslag maken mislukt.'))),
          'image/jpeg',
          0.9,
        );
      });

      onProgress?.({ percent: 84, message: 'MP4-luisterboek samenvoegen...' });
      const [audioBase64, coverJpegBase64] = await Promise.all([
        blobToBase64(tempMp3),
        blobToBase64(coverBlob),
      ]);

      const resp = await fetch(getApiUrl('/api/export-mp4'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, coverJpegBase64 }),
      });

      if (resp.ok) {
        const mp4Blob = await resp.blob();
        onProgress?.({ percent: 100, message: 'MP4-luisterboek is klaar om te downloaden of te versturen.' });
        return {
          blob: mp4Blob,
          filename: `${slug}.mp4`,
          mimeType: 'video/mp4',
          format: 'mp4',
          durationSec,
          trackCount,
          title: baseTitle,
        };
      }
    } catch {
      // Val door naar lokale browser WebCodecs MP4-codering
    }
  }

  onProgress?.({ percent: 65, message: 'MP4-luisterboek op dit apparaat opbouwen...' });
  const mp4Blob = await encodeMp4InBrowser(samples, coverCanvas, onProgress);
  onProgress?.({ percent: 100, message: 'MP4-luisterboek is klaar om te downloaden of te versturen.' });
  return {
    blob: mp4Blob,
    filename: `${slug}.mp4`,
    mimeType: 'video/mp4',
    format: 'mp4',
    durationSec,
    trackCount,
    title: baseTitle,
  };
}
