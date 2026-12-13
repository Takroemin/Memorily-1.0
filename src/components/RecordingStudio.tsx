import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { getCategoryById } from '../data/questions';
import { useArchive } from '../context/ArchiveContext';
import { mergeAudioBlobsToMp3 } from '../lib/audiobookExporter';
import {
  deleteRecordingDraft,
  getRecordingDraft,
  saveRecordingDraft,
} from '../lib/localMediaDb';
import { LifeQuestion, RecordingDraftSegment } from '../types';

interface RecordingStudioProps {
  question: LifeQuestion;
  existingCount: number;
  nextQuestion?: LifeQuestion;
  onCancel: () => void;
  onSaved: () => void;
  onSavedNext?: (nextQuestion: LifeQuestion) => void;
}

type RecorderPhase = 'idle' | 'recording' | 'paused' | 'review';
type StopIntent = 'pause' | 'stop' | 'cancel' | 'reset';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getSupportedMimeType(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

export const RecordingStudio: React.FC<RecordingStudioProps> = ({
  question,
  existingCount,
  nextQuestion,
  onCancel,
  onSaved,
  onSavedNext,
}) => {
  const { addRecording, refreshDrafts } = useArchive();
  const category = getCategoryById(question.categoryId);

  const defaultTitle =
    existingCount === 0
      ? `Verhaal: ${question.prompt.replace(/\?$/, '').slice(0, 60)}`
      : `Herinnering deel ${existingCount + 1}`;

  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedMime, setRecordedMime] = useState('audio/webm');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [merging, setMerging] = useState(false);
  const [segmentCount, setSegmentCount] = useState(0);

  const [title, setTitle] = useState(defaultTitle);
  const [notes, setNotes] = useState('');
  const [autoTranscribe, setAutoTranscribe] = useState(true);
  const [saving, setSaving] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const segmentsRef = useRef<RecordingDraftSegment[]>([]);
  const stopIntentRef = useRef<StopIntent>('stop');
  const timerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const elapsedSecRef = useRef(0);
  const segmentStartSecRef = useRef(0);
  const titleRef = useRef(title);
  const notesRef = useRef(notes);
  const autoTranscribeRef = useRef(autoTranscribe);

  useEffect(() => {
    elapsedSecRef.current = elapsedSec;
  }, [elapsedSec]);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    autoTranscribeRef.current = autoTranscribe;
  }, [autoTranscribe]);

  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStreamAndAnalyser = () => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  };

  const persistCurrentDraft = async () => {
    if (segmentsRef.current.length === 0) return;
    await saveRecordingDraft({
      questionId: question.id,
      segments: segmentsRef.current,
      elapsedSec: elapsedSecRef.current,
      title: titleRef.current,
      notes: notesRef.current,
      autoTranscribe: autoTranscribeRef.current,
      updatedAtMs: Date.now(),
    });
    setHasSavedDraft(true);
    setSegmentCount(segmentsRef.current.length);
    await refreshDrafts();
  };

  // Laad eventuele eerder gepauzeerde opname voor deze vraag
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const draft = await getRecordingDraft(question.id);
        if (cancelled || !draft || draft.segments.length === 0) return;

        segmentsRef.current = draft.segments;
        elapsedSecRef.current = draft.elapsedSec;
        setElapsedSec(draft.elapsedSec);
        setTitle(draft.title || defaultTitle);
        setNotes(draft.notes || '');
        setAutoTranscribe(draft.autoTranscribe);
        setSegmentCount(draft.segments.length);
        setHasSavedDraft(true);
        setPhase('paused');
      } catch {
        // Negeer laad-fout van tijdelijke conceptopslag
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [defaultTitle, question.id]);

  // Sla lopende opname op als de browser of tab plotseling wordt gesloten
  useEffect(() => {
    const handlePageHide = () => {
      const rec = mediaRecorderRef.current;
      if (rec && rec.state === 'recording') {
        stopIntentRef.current = 'pause';
        stopTimer();
        try {
          rec.stop();
        } catch {
          // Negeer
        }
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      stopTimer();
      stopStreamAndAnalyser();
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const drawWaveform = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animFrameRef.current = requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const step = Math.max(1, Math.floor(bufferLength / barCount));
      const barWidth = Math.max(3, Math.floor(width / (barCount * 1.8)));
      const gap = (width - barCount * barWidth) / Math.max(1, barCount - 1);

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step] / 255;
        const barHeight = Math.max(6, value * (height * 0.86));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;
        ctx.fillStyle = '#8C3B4A';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
        ctx.fill();
      }
    };
    render();
  };

  const finalizeSegmentsToReview = async () => {
    const segs = segmentsRef.current;
    if (segs.length === 0) {
      setPhase('idle');
      return;
    }

    setMerging(true);
    setError(null);
    try {
      const merged = await mergeAudioBlobsToMp3(segs.map((s) => s.blob));
      setRecordedBlob(merged.blob);
      setRecordedMime(merged.mimeType);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      setPreviewUrl(URL.createObjectURL(merged.blob));
      setPhase('review');
    } catch (err) {
      const fallback = segs[segs.length - 1];
      setRecordedBlob(fallback.blob);
      setRecordedMime(fallback.mimeType);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      setPreviewUrl(URL.createObjectURL(fallback.blob));
      setPhase('review');
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setMerging(false);
    }
  };

  const startMediaSegment = async (isResume: boolean) => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Microfoonopname wordt niet ondersteund in deze browser.');
      return;
    }

    if (!isResume) {
      segmentsRef.current = [];
      elapsedSecRef.current = 0;
      setElapsedSec(0);
      setSegmentCount(0);
      setHasSavedDraft(false);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      segmentStartSecRef.current = elapsedSecRef.current;
      stopIntentRef.current = 'stop';
      const activeMime = recorder.mimeType || mimeType || 'audio/webm';
      setRecordedMime(activeMime);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const intent = stopIntentRef.current;
        const finalMime = recorder.mimeType || activeMime;
        const segmentBlob = new Blob(chunksRef.current, { type: finalMime });
        const segDuration = Math.max(1, elapsedSecRef.current - segmentStartSecRef.current);

        stopStreamAndAnalyser();
        mediaRecorderRef.current = null;

        if (intent === 'reset') {
          segmentsRef.current = [];
          return;
        }

        if (segmentBlob.size > 0) {
          segmentsRef.current = [
            ...segmentsRef.current,
            { blob: segmentBlob, mimeType: finalMime, durationSec: segDuration },
          ];
          setSegmentCount(segmentsRef.current.length);
        }

        if (intent === 'pause') {
          void persistCurrentDraft().then(() => {
            setPhase('paused');
          });
        } else if (intent === 'cancel') {
          void persistCurrentDraft().finally(() => {
            onCancel();
          });
        } else {
          void finalizeSegmentsToReview();
        }
      };

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;
        analyserRef.current = analyser;
      }

      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setPhase('recording');
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          const next = prev + 1;
          elapsedSecRef.current = next;
          return next;
        });
      }, 1000);
      drawWaveform();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kan geen toegang krijgen tot de microfoon.';
      setError(`Microfoonfout: ${msg}`);
    }
  };

  const pauseRecording = () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'recording') {
      stopIntentRef.current = 'pause';
      stopTimer();
      rec.stop();
    }
  };

  const resumeRecording = () => {
    void startMediaSegment(true);
  };

  const stopRecording = () => {
    stopTimer();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      stopIntentRef.current = 'stop';
      rec.stop();
    } else if (phase === 'paused') {
      void finalizeSegmentsToReview();
    }
  };

  const resetRecording = async () => {
    stopIntentRef.current = 'reset';
    stopTimer();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // Negeer
      }
    }
    stopStreamAndAnalyser();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewPlaying(false);
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      setPreviewUrl(null);
    }
    segmentsRef.current = [];
    elapsedSecRef.current = 0;
    setRecordedBlob(null);
    setElapsedSec(0);
    setSegmentCount(0);
    setHasSavedDraft(false);
    setPhase('idle');
    await deleteRecordingDraft(question.id).catch(() => {});
    await refreshDrafts();
  };

  const handleBack = async () => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'recording') {
      stopIntentRef.current = 'cancel';
      stopTimer();
      rec.stop();
      return;
    }
    if (phase === 'paused' && segmentsRef.current.length > 0) {
      await persistCurrentDraft().catch(() => {});
    }
    onCancel();
  };

  const togglePreview = () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (isPreviewPlaying) {
      audio.pause();
      setIsPreviewPlaying(false);
    } else {
      void audio.play();
      setIsPreviewPlaying(true);
    }
  };

  const handleSave = async (goNext: boolean) => {
    if (!recordedBlob) return;
    setSaving(true);
    setError(null);
    try {
      await addRecording({
        questionId: question.id,
        categoryId: question.categoryId,
        title,
        durationSec: Math.max(1, elapsedSec),
        mimeType: recordedMime,
        blob: recordedBlob,
        notes,
        autoTranscribe,
      });
      await deleteRecordingDraft(question.id).catch(() => {});
      await refreshDrafts();
      if (goNext && nextQuestion && onSavedNext) {
        onSavedNext(nextQuestion);
      } else {
        onSaved();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opslaan van opname mislukt.');
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => void handleBack()}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#686259] hover:text-[#1F1D1A] transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Terug</span>
        </button>
        <span className="text-xs text-[#686259] text-right min-w-0 break-words">
          Vraag {question.id} · {category.title}
        </span>
      </div>

      <div className="bg-white border border-[#E6E1D8] rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#8C3B4A]">
            {existingCount > 0 ? `Opname #${existingCount + 1} voor deze vraag` : 'Eerste opname voor deze vraag'}
          </p>
          <h2 className="font-display text-xl sm:text-3xl font-semibold text-[#1F1D1A] leading-snug">
            {question.prompt}
          </h2>
          <p className="text-sm text-[#686259] leading-relaxed">{question.followUpHint}</p>
        </div>

        {error && (
          <div className="rounded-2xl bg-[#8C3B4A]/10 border border-[#8C3B4A]/25 p-4 text-sm text-[#8C3B4A]">
            {error}
          </div>
        )}

        {phase === 'paused' && hasSavedDraft && (
          <div className="rounded-2xl bg-[#3E6B58]/10 border border-[#3E6B58]/25 p-4 flex items-start gap-3">
            <BookmarkCheck className="w-5 h-5 text-[#3E6B58] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#1F1D1A] space-y-0.5">
              <p className="font-semibold text-[#3E6B58]">
                Sessie tijdelijk opgeslagen ({formatClock(elapsedSec)}
                {segmentCount > 1 ? ` · ${segmentCount} delen` : ''})
              </p>
              <p className="text-[#686259]">
                Je kunt gerust weggaan of later terugkomen. Tik op <strong>Hervatten</strong> om verder te spreken vanaf dit punt, of op <strong>Stoppen</strong> om op te slaan.
              </p>
            </div>
          </div>
        )}

        {/* Golfvorm & Timer */}
        <div className="rounded-2xl bg-[#FAF8F5] border border-[#E6E1D8] p-5 sm:p-6 flex flex-col items-center justify-center space-y-4">
          <div className="font-mono-num text-4xl sm:text-5xl font-medium tracking-tight text-[#1F1D1A]">
            {formatClock(elapsedSec)}
          </div>

          <p className="text-xs font-medium text-[#686259] text-center">
            {merging && 'Opnamedelen naadloos samenvoegen...'}
            {!merging && phase === 'idle' && 'Tik op de microfoon zodra je klaar bent om te spreken'}
            {!merging && phase === 'recording' && 'Opname bezig — spreek rustig en natuurlijk'}
            {!merging && phase === 'paused' && 'Opname gepauzeerd & tijdelijk bewaard — tik op Hervatten om door te gaan'}
            {!merging && phase === 'review' && 'Opname voltooid — luister terug en sla op'}
          </p>

          <div className="w-full min-h-[80px] flex items-center justify-center">
            {phase === 'recording' ? (
              <canvas ref={canvasRef} width={440} height={80} className="w-full max-w-md h-20" />
            ) : phase === 'paused' ? (
              <button
                type="button"
                onClick={() => void resetRecording()}
                className="min-h-[42px] px-4 rounded-xl border border-[#E6E1D8] bg-white text-xs font-medium text-[#686259] inline-flex items-center gap-2 hover:text-[#1F1D1A] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Opnieuw beginnen (concept wissen)</span>
              </button>
            ) : phase === 'review' && previewUrl ? (
              <div className="w-full grid grid-cols-1 sm:flex items-center justify-center gap-2.5 sm:gap-3">
                <audio
                  ref={previewAudioRef}
                  src={previewUrl}
                  onEnded={() => setIsPreviewPlaying(false)}
                />
                <button
                  onClick={togglePreview}
                  className="min-h-[48px] px-4 sm:px-6 rounded-xl bg-white border border-[#E6E1D8] text-sm font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-2 hover:bg-[#F2EFE9] transition-colors"
                >
                  {isPreviewPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPreviewPlaying ? 'Pauze' : 'Terugluisteren'}</span>
                </button>
                <button
                  onClick={() => void resetRecording()}
                  className="min-h-[48px] px-4 rounded-xl border border-[#E6E1D8] text-sm font-medium text-[#686259] inline-flex items-center justify-center gap-2 hover:text-[#1F1D1A] hover:bg-white transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Opnieuw opnemen</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[#686259]">
                <Volume2 className="w-4 h-4 text-[#8C3B4A]" />
                <span>Pauzeren bewaart je voortgang automatisch voor later</span>
              </div>
            )}
          </div>

          {/* Opnameknoppen */}
          {phase === 'idle' && (
            <button
              onClick={() => void startMediaSegment(false)}
              className="w-20 h-20 rounded-full bg-[#8C3B4A] text-white flex items-center justify-center shadow-lg shadow-[#8C3B4A]/20 hover:bg-[#76303D] active:scale-95 transition-all"
              aria-label="Opname starten"
            >
              <Mic className="w-8 h-8" />
            </button>
          )}

          {(phase === 'recording' || phase === 'paused') && (
            <div className="w-full grid grid-cols-2 sm:flex sm:w-auto items-center justify-center gap-3">
              {phase === 'recording' ? (
                <button
                  onClick={pauseRecording}
                  disabled={merging}
                  className="min-h-[52px] px-5 sm:px-6 rounded-2xl bg-white border border-[#E6E1D8] text-sm font-semibold text-[#1F1D1A] inline-flex items-center justify-center gap-2 hover:bg-[#F2EFE9] disabled:opacity-50 transition-colors"
                >
                  <Pause className="w-5 h-5" />
                  <span>Pauzeren</span>
                </button>
              ) : (
                <button
                  onClick={resumeRecording}
                  disabled={merging}
                  className="min-h-[52px] px-5 sm:px-6 rounded-2xl bg-[#3E6B58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#325747] disabled:opacity-50 transition-colors"
                >
                  <Mic className="w-5 h-5" />
                  <span>Hervatten</span>
                </button>
              )}

              <button
                onClick={stopRecording}
                disabled={merging}
                className="min-h-[52px] px-5 sm:px-6 rounded-2xl bg-[#8C3B4A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#76303D] disabled:opacity-50 transition-colors"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{merging ? 'Samenvoegen...' : 'Stoppen'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Formulier voor opslaan */}
        {phase === 'review' && (
          <div className="space-y-4 pt-2 border-t border-[#E6E1D8]">
            <div>
              <label className="block text-xs font-medium text-[#686259] mb-1.5">
                Titel van herinnering
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
                placeholder="bijv. Oorspronkelijk verhaal of Grappig detail"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#686259] mb-1.5">
                Optionele notitie of jaartal
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={2000}
                className="w-full p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
                placeholder="Voeg genoemde personen, plaatsen of context toe..."
              />
            </div>

            <label className="flex items-start sm:items-center gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={autoTranscribe}
                onChange={(e) => setAutoTranscribe(e.target.checked)}
                className="mt-0.5 sm:mt-0 w-4 h-4 accent-[#8C3B4A] shrink-0"
              />
              <span className="text-sm text-[#1F1D1A]">
                Maak na het opslaan automatisch een bewerkbare AI-transcriptie
              </span>
            </label>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => void handleSave(false)}
                disabled={saving}
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#8C3B4A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#76303D] disabled:opacity-60 transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'Opname opslaan...' : 'Spraakherinnering opslaan'}</span>
              </button>

              {nextQuestion && onSavedNext && (
                <button
                  onClick={() => void handleSave(true)}
                  disabled={saving}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#3E6B58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#325747] disabled:opacity-60 transition-colors"
                >
                  <Mic className="w-4 h-4" />
                  <span>Opslaan &amp; vraag {nextQuestion.id}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
