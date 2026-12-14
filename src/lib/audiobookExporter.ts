import { Mp3Encoder } from '@breezystack/lamejs';
import { CATEGORIES, getCategoryById } from '../data/questions';
import { CategoryId, LegacyArchiveProfile, VoiceRecording } from '../types';
import { getAudioBlob } from './localMediaDb';

const TARGET_SAMPLE_RATE = 44100;

export interface AudiobookBuildProgress {
  percent: number;
  message: string;
}

export interface AudiobookResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  format: 'mp3';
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

export async function buildAudiobook(
  _format: 'mp3',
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
