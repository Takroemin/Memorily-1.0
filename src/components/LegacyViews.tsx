import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  Check,
  Copy,
  Download,
  Headphones,
  ImagePlus,
  Mail,
  MessageCircle,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react';
import { CATEGORIES, LIFE_QUESTIONS, getCategoryById } from '../data/questions';
import { useArchive } from '../context/ArchiveContext';
import { usePlayer } from '../context/PlayerContext';
import { generateFamilyArchiveZip, generateMemoryBookPdf } from '../lib/archiveExporter';
import {
  AudiobookBuildProgress,
  AudiobookResult,
  buildAudiobook,
  selectRecordingsForScope,
} from '../lib/audiobookExporter';
import { CategoryId } from '../types';
import { BlobImage } from './BlobImage';

export const TimelineView: React.FC<{
  onOpenPlayer: () => void;
}> = ({ onOpenPlayer }) => {
  const { timeline, recordings, photos, addMilestone, updateMilestone, removeMilestone } = useArchive();
  const { playQueue } = usePlayer();

  const [showAdd, setShowAdd] = useState(false);
  const [year, setYear] = useState('1976');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [linkedQuestionId, setLinkedQuestionId] = useState<number>(0);
  const [linkedRecordingId, setLinkedRecordingId] = useState<string>('');
  const [linkedPhotoKey, setLinkedPhotoKey] = useState<string>('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editYear, setEditYear] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editQuestionId, setEditQuestionId] = useState<number>(0);
  const [editRecordingId, setEditRecordingId] = useState<string>('');
  const [editPhotoKey, setEditPhotoKey] = useState<string>('');

  const sorted = [...timeline].sort((a, b) => a.year - b.year);

  const startEditing = (item: (typeof timeline)[number]) => {
    setEditingId(item.id);
    setEditYear(String(item.year));
    setEditTitle(item.title);
    setEditDescription(item.description);
    setEditQuestionId(item.questionId);
    setEditRecordingId(item.recordingId);
    setEditPhotoKey(item.localPhotoKey);
  };

  const handleSaveEdit = async (e: React.FormEvent, eventId: string) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    await updateMilestone(eventId, {
      year: Number(editYear) || new Date().getFullYear(),
      title: editTitle,
      description: editDescription,
      questionId: editQuestionId,
      recordingId: editRecordingId,
      localPhotoKey: editPhotoKey,
    });
    setEditingId(null);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addMilestone({
      year: Number(year) || new Date().getFullYear(),
      title,
      description,
      questionId: linkedQuestionId,
      recordingId: linkedRecordingId,
      localPhotoKey: linkedPhotoKey,
    });
    setTitle('');
    setDescription('');
    setLinkedQuestionId(0);
    setLinkedRecordingId('');
    setLinkedPhotoKey('');
    setShowAdd(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
            Levenslijn
          </h2>
          <p className="text-sm text-[#686259]">
            Belangrijke jaren, familiefoto&apos;s en stemverhalen in chronologische volgorde.
          </p>
        </div>

        <button
          onClick={() => setShowAdd((v) => !v)}
          className="min-h-[44px] px-5 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#76303D] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{showAdd ? 'Formulier sluiten' : 'Mijlpaal toevoegen'}</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="bg-white border border-[#E6E1D8] rounded-3xl p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">Nieuwe levensmijlpaal</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#686259] mb-1">Jaar</label>
              <input
                type="number"
                required
                min={1900}
                max={2026}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-mono-num"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#686259] mb-1">Titel van mijlpaal</label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="bijv. Eerste baan, Verhuisd naar Utrecht, Bijzondere reis"
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#686259] mb-1">Notities</label>
            <textarea
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deel het verhaal of de achtergrond van dit jaar..."
              className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#686259] mb-1">
                Koppel stemverhaal (optioneel)
              </label>
              <select
                value={linkedRecordingId}
                onChange={(e) => setLinkedRecordingId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
              >
                <option value="">Geen</option>
                {recordings.map((r) => (
                  <option key={r.id} value={r.id}>
                    V{r.questionId} · {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#686259] mb-1">
                Koppel foto (optioneel)
              </label>
              <select
                value={linkedPhotoKey}
                onChange={(e) => setLinkedPhotoKey(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
              >
                <option value="">Geen</option>
                {photos.map((p) => (
                  <option key={p.id} value={p.localBlobKey}>
                    {p.year} · {p.caption || 'Foto'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
          >
            Mijlpaal opslaan
          </button>
        </form>
      )}

      <div className="space-y-4">
        {sorted.map((item) => {
          const linkedRec = item.recordingId
            ? recordings.find((r) => r.id === item.recordingId)
            : undefined;
          const isEditing = editingId === item.id;

          if (isEditing) {
            return (
              <form
                key={item.id}
                onSubmit={(e) => void handleSaveEdit(e, item.id)}
                className="bg-white border-2 border-[#8C3B4A]/40 rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">
                    Mijlpaal bewerken
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#E6E1D8] text-xs font-medium text-[#686259] hover:text-[#1F1D1A] transition-colors"
                  >
                    Annuleren
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#686259] mb-1">Jaar</label>
                    <input
                      type="number"
                      required
                      min={1900}
                      max={2026}
                      value={editYear}
                      onChange={(e) => setEditYear(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-mono-num"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#686259] mb-1">Titel van mijlpaal</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#686259] mb-1">Notities</label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Deel het verhaal of de achtergrond van dit jaar..."
                    className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#686259] mb-1">
                      Koppel stemverhaal (optioneel)
                    </label>
                    <select
                      value={editRecordingId}
                      onChange={(e) => setEditRecordingId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
                    >
                      <option value="">Geen</option>
                      {recordings.map((r) => (
                        <option key={r.id} value={r.id}>
                          V{r.questionId} · {r.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#686259] mb-1">
                      Koppel foto (optioneel)
                    </label>
                    <select
                      value={editPhotoKey}
                      onChange={(e) => setEditPhotoKey(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
                    >
                      <option value="">Geen</option>
                      {photos.map((p) => (
                        <option key={p.id} value={p.localBlobKey}>
                          {p.year} · {p.caption || 'Foto'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 rounded-xl bg-[#3E6B58] text-white text-sm font-medium hover:bg-[#325747] transition-colors"
                  >
                    Wijzigingen opslaan
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="min-h-[44px] px-5 rounded-xl border border-[#E6E1D8] text-sm font-medium text-[#686259] hover:text-[#1F1D1A] transition-colors"
                  >
                    Annuleren
                  </button>
                </div>
              </form>
            );
          }

          return (
            <div
              key={item.id}
              className="bg-white border border-[#E6E1D8] rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row gap-5 justify-between"
            >
              <div className="flex items-start gap-4 sm:gap-5 min-w-0 flex-1">
                <div className="shrink-0 pt-0.5">
                  <span className="font-mono-num text-xl sm:text-2xl font-semibold text-[#8C3B4A]">
                    {item.year}
                  </span>
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <h3 className="font-display text-xl font-semibold text-[#1F1D1A] break-words">{item.title}</h3>
                  {item.description && (
                    <p className="text-sm text-[#686259] leading-relaxed break-words">{item.description}</p>
                  )}

                  {linkedRec && (
                    <button
                      onClick={() => void playQueue([linkedRec], 0, 0, false).then(onOpenPlayer)}
                      className="max-w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-xs font-medium text-[#1F1D1A] inline-flex items-center gap-2 text-left hover:bg-[#F2EFE9] transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 text-[#8C3B4A] shrink-0" />
                      <span className="break-words">Luister: {linkedRec.title}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5 shrink-0">
                {item.localPhotoKey && (
                  <div className="w-24 h-20 rounded-xl overflow-hidden border border-[#E6E1D8]">
                    <BlobImage
                      blobKey={item.localPhotoKey}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => startEditing(item)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] text-[#686259] flex items-center justify-center hover:text-[#1F1D1A] hover:bg-[#FAF8F5] transition-colors"
                  aria-label="Mijlpaal bewerken"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void removeMilestone(item.id)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] text-[#686259] flex items-center justify-center hover:text-[#8C3B4A] hover:bg-[#FAF8F5] transition-colors"
                  aria-label="Mijlpaal verwijderen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PhotoGalleryView: React.FC<{
  onOpenQuestion: (qId: number) => void;
}> = ({ onOpenQuestion }) => {
  const { photos, addPhoto, removePhoto } = useArchive();
  const [questionId, setQuestionId] = useState<number>(50);
  const [caption, setCaption] = useState('');
  const [year, setYear] = useState('1980');
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await addPhoto({
        questionId,
        caption: caption || file.name.replace(/\.[^/.]+$/, ''),
        year: Number(year) || new Date().getFullYear(),
        blob: file,
      });
      setCaption('');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
          Familiefotogalerij
        </h2>
        <p className="text-sm text-[#686259]">
          Koppel foto&apos;s aan jeugd, ouderlijk huis en gezinshoofdstukken.
        </p>
      </div>

      {/* Uploadbalk */}
      <div className="bg-white border border-[#E6E1D8] rounded-3xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <select
          value={questionId}
          onChange={(e) => setQuestionId(Number(e.target.value))}
          className="w-full min-w-0 min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
          aria-label="Vraag bij foto"
        >
          {LIFE_QUESTIONS.map((q) => (
            <option key={q.id} value={q.id}>
              V{q.id} · {q.prompt.slice(0, 38)}...
            </option>
          ))}
        </select>

        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Bijschrift (bijv. Trouwdag)"
          maxLength={300}
          className="min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
        />

        <input
          type="number"
          min={1900}
          max={2026}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          placeholder="Jaar"
          className="min-h-[44px] px-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-mono-num"
        />

        <label className="min-h-[44px] px-4 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#76303D] transition-colors">
          <ImagePlus className="w-4 h-4" />
          <span>{uploading ? 'Opslaan...' : 'Foto uploaden'}</span>
          <input type="file" accept="image/*" onChange={(e) => void handleFile(e)} className="hidden" />
        </label>
      </div>

      {photos.length === 0 ? (
        <div className="bg-white border border-[#E6E1D8] rounded-3xl p-10 text-center text-sm text-[#686259]">
          Nog geen foto&apos;s toegevoegd. Kies hierboven een vraag en upload een dierbare foto.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((photo) => {
            const q = LIFE_QUESTIONS.find((item) => item.id === photo.questionId);
            return (
              <div
                key={photo.id}
                className="bg-white border border-[#E6E1D8] rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F2EFE9]">
                  <BlobImage
                    blobKey={photo.localBlobKey}
                    alt={photo.caption}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-mono-num text-[#686259]">
                        {photo.year} · Vraag {photo.questionId}
                      </p>
                      <p className="text-sm font-medium text-[#1F1D1A] line-clamp-2 break-words">
                        {photo.caption || 'Familieherinnering'}
                      </p>
                    </div>
                    <button
                      onClick={() => void removePhoto(photo.id)}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-[#686259] flex items-center justify-center hover:text-[#8C3B4A] transition-colors shrink-0"
                      aria-label="Foto verwijderen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {q && (
                    <button
                      onClick={() => onOpenQuestion(q.id)}
                      className="text-xs font-medium text-[#8C3B4A] hover:underline text-left line-clamp-2 block max-w-full"
                    >
                      {getCategoryById(q.categoryId).title}: {q.prompt}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

function formatMinutesLabel(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatFileSizeMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1).replace('.', ',')} MB`;
}

export const ExportCenterView: React.FC = () => {
  const { profile, recordings, photos, timeline, answeredQuestionIds } = useArchive();
  const [busy, setBusy] = useState<'pdf' | 'zip' | 'mp3' | null>(null);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const [audioScope, setAudioScope] = useState<CategoryId | 'all'>('all');
  const [buildProgress, setBuildProgress] = useState<AudiobookBuildProgress | null>(null);
  const [audiobook, setAudiobook] = useState<AudiobookResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const scopedRecordings = selectRecordingsForScope(recordings, audioScope);
  const scopedDurationSec = scopedRecordings.reduce((acc, r) => acc + (r.durationSec || 0), 0);

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleBuildAudiobook = async () => {
    if (scopedRecordings.length === 0) {
      setErrorText('Neem eerst minstens één stemverhaal op binnen deze selectie om een luisterboek te maken.');
      return;
    }

    setBusy('mp3');
    setErrorText(null);
    setStatusText(null);
    setBuildProgress({ percent: 5, message: 'Opnames verzamelen...' });

    try {
      const result = await buildAudiobook(
        'mp3',
        profile,
        recordings,
        audioScope,
        (prog) => setBuildProgress(prog),
      );
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const nextUrl = URL.createObjectURL(result.blob);
      setPreviewUrl(nextUrl);
      setAudiobook(result);
      setStatusText(
        `MP3-luisterboek gereed (${result.trackCount} ${
          result.trackCount === 1 ? 'verhaal' : 'verhalen'
        }, ${formatMinutesLabel(result.durationSec)}). Je kunt het nu downloaden of direct versturen.`,
      );
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Het maken van het luisterboek is mislukt.');
    } finally {
      setBusy(null);
      setBuildProgress(null);
    }
  };

  const buildShareText = (book: AudiobookResult): string => {
    const mins = Math.max(1, Math.round(book.durationSec / 60));
    return `Luister naar "${book.title}" — ${book.trackCount} ingesproken herinneringen van ${profile.motherName} (${mins} min, ${book.format.toUpperCase()}-luisterboek).`;
  };

  const canShareFileNatively = (book: AudiobookResult): boolean => {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare) return false;
    try {
      const testFile = new File([book.blob], book.filename, { type: book.mimeType });
      return navigator.canShare({ files: [testFile] });
    } catch {
      return false;
    }
  };

  const handleNativeShare = async () => {
    if (!audiobook) return;
    setErrorText(null);
    const shareText = buildShareText(audiobook);

    try {
      const file = new File([audiobook.blob], audiobook.filename, { type: audiobook.mimeType });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: audiobook.title,
          text: shareText,
          files: [file],
        });
        setStatusText('Luisterboek gedeeld via het deelmenu.');
        return;
      }

      if (navigator.share) {
        triggerDownload(audiobook.blob, audiobook.filename);
        await navigator.share({
          title: audiobook.title,
          text: `${shareText} (Het bestand ${audiobook.filename} is zojuist gedownload om mee te sturen.)`,
        });
        return;
      }

      triggerDownload(audiobook.blob, audiobook.filename);
      setStatusText(
        `${audiobook.filename} is gedownload — je kunt dit bestand nu direct als bijlage meesturen via WhatsApp of e-mail.`,
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setErrorText('Delen geannuleerd of niet ondersteund op dit apparaat. Gebruik de download- of WhatsApp/E-mailknoppen.');
    }
  };

  const handleCopyInvite = async () => {
    if (!audiobook) return;
    try {
      await navigator.clipboard.writeText(buildShareText(audiobook));
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      setErrorText('Kopiëren naar klembord mislukt.');
    }
  };

  const handlePdf = async () => {
    setBusy('pdf');
    setErrorText(null);
    setStatusText('Het Familieherinneringsboek (PDF) wordt samengesteld...');
    try {
      const pdf = await generateMemoryBookPdf(profile, recordings, photos, timeline);
      triggerDownload(pdf, `${profile.bookTitle.replace(/[^a-z0-9]+/gi, '_') || 'Het_Familieherinneringsboek'}.pdf`);
      setStatusText('PDF Herinneringsboek gedownload.');
    } finally {
      setBusy(null);
    }
  };

  const handleZip = async () => {
    setBusy('zip');
    setErrorText(null);
    try {
      const zip = await generateFamilyArchiveZip(profile, recordings, photos, timeline, setStatusText);
      triggerDownload(zip, 'WoentifyArchief.zip');
      setStatusText('WoentifyArchief.zip gedownload — klaar voor Google Drive, OneDrive of een externe schijf.');
    } finally {
      setBusy(null);
    }
  };

  const whatsappHref = audiobook
    ? `https://wa.me/?text=${encodeURIComponent(
        `${buildShareText(audiobook)}\n\n(Bestand: ${audiobook.filename})`,
      )}`
    : '#';

  const mailtoHref = audiobook
    ? `mailto:?subject=${encodeURIComponent(audiobook.title)}&body=${encodeURIComponent(
        `Hoi,\n\n${buildShareText(audiobook)}\n\nVoeg het gedownloade bestand (${audiobook.filename}) gerust toe als bijlage aan dit bericht.\n\nLiefs`,
      )}`
    : '#';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
          Luisterboek &amp; Familiearchief
        </h2>
        <p className="text-sm text-[#686259]">
          Maak een MP3-luisterboek om te delen met familie, of bewaar een volledig PDF- en ZIP-archief.
        </p>
      </div>

      {errorText && (
        <div className="rounded-2xl bg-[#8C3B4A]/10 border border-[#8C3B4A]/25 p-4 text-sm text-[#8C3B4A]">
          {errorText}
        </div>
      )}

      {statusText && (
        <div className="rounded-2xl bg-[#3E6B58]/10 border border-[#3E6B58]/25 p-4 text-sm text-[#3E6B58]">
          {statusText}
        </div>
      )}

      {/* MP3 Luisterboek Maken & Versturen */}
      <section className="bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1A]">
              MP3-luisterboek maken &amp; versturen
            </h3>
            <p className="text-sm text-[#686259]">
              Voeg de stemopnames samen tot één compact MP3-luisterboek en stuur het direct door naar familieleden.
            </p>
          </div>
          <span className="font-mono-num text-xs text-[#686259] shrink-0">
            {scopedRecordings.length} {scopedRecordings.length === 1 ? 'opname' : 'opnames'} ·{' '}
            {formatMinutesLabel(scopedDurationSec)}
          </span>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="audiobook-scope" className="block text-xs font-medium text-[#686259]">
            Welke verhalen wil je bundelen?
          </label>
          <select
            id="audiobook-scope"
            value={audioScope}
            onChange={(e) => {
              setAudioScope(e.target.value as CategoryId | 'all');
              setAudiobook(null);
              if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                setPreviewUrl(null);
              }
            }}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
          >
            <option value="all">
              Volledig luisterboek (alle {recordings.length} opnames)
            </option>
            {CATEGORIES.map((cat) => {
              const count = selectRecordingsForScope(recordings, cat.id).length;
              return (
                <option key={cat.id} value={cat.id}>
                  Hoofdstuk {cat.episodeNumber}: {cat.title} ({count} opnames)
                </option>
              );
            })}
          </select>
        </div>

        <p className="text-xs text-[#686259] leading-relaxed">
          MP3 maakt één compact geluidsbestand (.mp3) — ideaal voor onderweg, in de auto, of om te bewaren.
        </p>

        {buildProgress && (
          <div className="space-y-2 bg-[#FAF8F5] border border-[#E6E1D8] rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#1F1D1A]">
              <span>{buildProgress.message}</span>
              <span className="font-mono-num">{buildProgress.percent}%</span>
            </div>
            <div className="h-2 w-full bg-[#E6E1D8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#8C3B4A] rounded-full transition-all duration-200"
                style={{ width: `${buildProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        <button
          onClick={() => void handleBuildAudiobook()}
          disabled={busy !== null || scopedRecordings.length === 0}
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#8C3B4A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#76303D] disabled:opacity-50 transition-colors"
        >
          <Headphones className="w-4 h-4" />
          <span>
            {busy === 'mp3'
              ? 'MP3-luisterboek maken...'
              : 'MP3-luisterboek maken'}
          </span>
        </button>

        {/* Klaar om terug te luisteren, te downloaden & te versturen */}
        {audiobook && previewUrl && (
          <div className="pt-5 border-t border-[#E6E1D8] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#3E6B58]">
                  Klaar om te versturen · MP3
                </p>
                <p className="text-sm font-semibold text-[#1F1D1A] break-all">{audiobook.filename}</p>
              </div>
              <span className="text-xs font-mono-num text-[#686259]">
                {formatMinutesLabel(audiobook.durationSec)} · {formatFileSizeMb(audiobook.blob.size)}
              </span>
            </div>

            <audio src={previewUrl} controls className="w-full" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="min-h-[46px] px-4 rounded-xl bg-[#3E6B58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#325747] transition-colors"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>
                  {canShareFileNatively(audiobook) ? 'Bestand direct delen' : 'Delen / bijvoegen'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => triggerDownload(audiobook.blob, audiobook.filename)}
                className="min-h-[46px] px-4 rounded-xl bg-[#1F1D1A] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#322E29] transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download MP3</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (!canShareFileNatively(audiobook)) {
                    triggerDownload(audiobook.blob, audiobook.filename);
                  }
                }}
                className="min-h-[46px] px-4 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-2 hover:bg-[#F2EFE9] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#3E6B58] shrink-0" />
                <span>Via WhatsApp</span>
              </a>

              <a
                href={mailtoHref}
                onClick={() => {
                  if (!canShareFileNatively(audiobook)) {
                    triggerDownload(audiobook.blob, audiobook.filename);
                  }
                }}
                className="min-h-[46px] px-4 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-2 hover:bg-[#F2EFE9] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#8C3B4A] shrink-0" />
                <span>Via E-mail</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#686259]">
              <span>
                Tip: Op telefoons stuurt &ldquo;Bestand direct delen&rdquo; het {audiobook.format.toUpperCase()}-bestand meteen als bijlage mee.
              </span>
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="min-h-[36px] px-3 rounded-lg border border-[#E6E1D8] bg-white text-xs font-medium text-[#1F1D1A] inline-flex items-center gap-1.5 hover:bg-[#FAF8F5] transition-colors"
              >
                {copiedMsg ? <Check className="w-3.5 h-3.5 text-[#3E6B58]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMsg ? 'Bericht gekopieerd' : 'Begeleidend bericht kopiëren'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* PDF-boekkaart */}
        <div className="bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#8C3B4A]/10 text-[#8C3B4A] flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1A]">
              {profile.bookTitle || 'Het Familieherinneringsboek'} (PDF)
            </h3>
            <p className="text-sm text-[#686259] leading-relaxed">
              Vormgegeven herinneringsboek met alle {CATEGORIES.length} hoofdstukken, de {LIFE_QUESTIONS.length} levensvragen, de transcripties, gekoppelde foto&apos;s en de levenslijn.
            </p>
            <p className="text-xs font-mono-num text-[#686259]">
              {answeredQuestionIds.size}/{LIFE_QUESTIONS.length} vragen · {recordings.length} verhalen · {photos.length} foto&apos;s
            </p>
          </div>

          <button
            onClick={() => void handlePdf()}
            disabled={busy !== null}
            className="w-full min-h-[48px] rounded-xl bg-[#8C3B4A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#76303D] disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{busy === 'pdf' ? 'PDF genereren...' : 'PDF Herinneringsboek maken'}</span>
          </button>
        </div>

        {/* ZIP-archiefkaart */}
        <div className="bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#3E6B58]/10 text-[#3E6B58] flex items-center justify-center">
              <Archive className="w-6 h-6" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1A]">
              WoentifyArchief.zip
            </h3>
            <p className="text-sm text-[#686259] leading-relaxed">
              Compleet permanent archief met alle geluidsbestanden, foto&apos;s in hoge resolutie, teksttranscripties, Levenslijn.json en het PDF-boek. Klaar voor Google Drive, OneDrive of een externe schijf.
            </p>
            <p className="text-xs font-mono-num text-[#686259]">
              Mappen: Audio/ · Fotos/ · Transcripties/ · Levenslijn.json · PDF-boek
            </p>
          </div>

          <button
            onClick={() => void handleZip()}
            disabled={busy !== null}
            className="w-full min-h-[48px] rounded-xl bg-[#1F1D1A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#322E29] disabled:opacity-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{busy === 'zip' ? 'Archief verpakken...' : 'Familiearchief exporteren (.zip)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{
  onRequestRestart?: () => void;
}> = ({ onRequestRestart }) => {
  const { profile, updateProfile } = useArchive();
  const [motherName, setMotherName] = useState(profile.motherName);
  const [birthYear, setBirthYear] = useState(String(profile.birthYear));
  const [bookTitle, setBookTitle] = useState(profile.bookTitle);
  const [dedication, setDedication] = useState(profile.dedication);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      motherName,
      birthYear: Number(birthYear) || 1960,
      bookTitle,
      dedication,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
          Archiefinstellingen
        </h2>
        <p className="text-sm text-[#686259]">
          Personaliseer het herinneringsboek en de gegevens van de verteller.
        </p>
      </div>

      {/* Boekprofiel */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white border border-[#E6E1D8] rounded-3xl p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">Gegevens van boek &amp; verteller</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#686259] mb-1">Naam van de verteller</label>
            <input
              type="text"
              required
              maxLength={120}
              value={motherName}
              onChange={(e) => setMotherName(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#686259] mb-1">Geboortejaar</label>
            <input
              type="number"
              min={1900}
              max={2026}
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-mono-num"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#686259] mb-1">Titel van het herinneringsboek</label>
          <input
            type="text"
            required
            maxLength={160}
            value={bookTitle}
            onChange={(e) => setBookTitle(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#686259] mb-1">Opdracht aan de familie</label>
          <textarea
            rows={3}
            maxLength={1000}
            value={dedication}
            onChange={(e) => setDedication(e.target.value)}
            className="w-full p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="min-h-[44px] px-6 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
          >
            Gegevens opslaan
          </button>
          {savedMsg && <span className="text-xs font-medium text-[#3E6B58]">Opgeslagen</span>}
        </div>
      </form>

      {onRequestRestart && (
        <div className="bg-white/95 backdrop-blur-md border border-[#9E2A2B]/25 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-[#9E2A2B]">Restart</h3>
            <p className="text-sm text-[#686259]">
              Wis alle opnames en herinneringen en begin helemaal opnieuw vanaf het startscherm.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestRestart}
            className="min-h-[44px] px-5 rounded-xl bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 text-sm font-semibold text-[#9E2A2B] inline-flex items-center justify-center gap-2 hover:bg-[#9E2A2B] hover:text-white transition-colors shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>
        </div>
      )}
    </div>
  );
};
