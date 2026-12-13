import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FileText,
  Heart,
  ImagePlus,
  Mic,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CATEGORIES, LIFE_QUESTIONS, getCategoryById } from '../data/questions';
import { useArchive } from '../context/ArchiveContext';
import { usePlayer } from '../context/PlayerContext';
import { CategoryId, LifeQuestion } from '../types';
import { BlobImage } from './BlobImage';

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const CategoryListView: React.FC<{
  onSelectCategory: (id: CategoryId) => void;
}> = ({ onSelectCategory }) => {
  const { answeredQuestionIds, recordings } = useArchive();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
          Hoofdstukken uit haar leven
        </h2>
        <p className="text-sm text-[#686259]">
          {LIFE_QUESTIONS.length} betekenisvolle vragen verdeeld over {CATEGORIES.length} levenshoofdstukken.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((cat) => {
          const qs = LIFE_QUESTIONS.filter((q) => q.categoryId === cat.id);
          const doneCount = qs.filter((q) => answeredQuestionIds.has(q.id)).length;
          const recCount = recordings.filter((r) => getCategoryById(r.categoryId).id === cat.id).length;
          const pct = Math.round((doneCount / qs.length) * 100);

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className="text-left bg-white border border-[#E6E1D8] rounded-3xl overflow-hidden hover:border-[#8C3B4A]/40 transition-colors flex flex-col justify-between group"
            >
              <div>
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#F2EFE9]">
                  <img
                    src={cat.coverImage}
                    alt={cat.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_22%] group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <p className="text-xs text-[#686259]">
                    Hoofdstuk {cat.episodeNumber} · <span className="font-mono-num">{doneCount}/{qs.length}</span> beantwoord · {recCount} {recCount === 1 ? 'opname' : 'opnames'}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">{cat.title}</h3>
                  <p className="text-sm text-[#686259] leading-relaxed">{cat.subtitle}</p>
                </div>
              </div>

              <div className="px-5 pb-5 space-y-2">
                <div className="h-1.5 w-full bg-[#F2EFE9] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#3E6B58] rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-medium text-[#8C3B4A]">
                  <span>Bekijk {qs.length} vragen</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const QuestionListView: React.FC<{
  selectedCategory: CategoryId | 'all';
  onChangeCategory: (cat: CategoryId | 'all') => void;
  onSelectQuestion: (q: LifeQuestion) => void;
  onRecordQuestion: (q: LifeQuestion) => void;
}> = ({ selectedCategory, onChangeCategory, onSelectQuestion, onRecordQuestion }) => {
  const { recordings, photos, drafts } = useArchive();
  const [statusFilter, setStatusFilter] = useState<'all' | 'unanswered' | 'answered'>('all');
  const [queryText, setQueryText] = useState('');
  const draftByQuestion = new Map(drafts.map((d) => [d.questionId, d]));

  const filtered = LIFE_QUESTIONS.filter((q) => {
    if (selectedCategory !== 'all' && q.categoryId !== selectedCategory) return false;
    const count = recordings.filter((r) => r.questionId === q.id).length;
    if (statusFilter === 'answered' && count === 0) return false;
    if (statusFilter === 'unanswered' && count > 0) return false;
    if (queryText.trim()) {
      const needle = queryText.toLowerCase();
      return (
        q.prompt.toLowerCase().includes(needle) ||
        String(q.id).includes(needle) ||
        getCategoryById(q.categoryId).title.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  const nextUnansweredInView = filtered.find(
    (q) => recordings.filter((r) => r.questionId === q.id).length === 0,
  );

  const statusTabs: { id: 'all' | 'unanswered' | 'answered'; label: string }[] = [
    { id: 'all', label: 'Alle' },
    { id: 'unanswered', label: 'Onbeantwoord' },
    { id: 'answered', label: 'Beantwoord' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
            {selectedCategory === 'all' ? `Alle ${LIFE_QUESTIONS.length} vragen` : getCategoryById(selectedCategory).title}
          </h2>
          <p className="text-sm text-[#686259]">
            Tik op Opnemen om direct te antwoorden, of op een vraag voor foto&apos;s en opnames.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EFE9]/95 rounded-xl self-start">
          {statusTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white text-[#1F1D1A] shadow-sm'
                  : 'text-[#686259] hover:text-[#1F1D1A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Directe snelstart voor de eerstvolgende open vraag */}
      {nextUnansweredInView && (
        <div className="bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-medium text-[#8C3B4A]">
              Volgende open vraag · <span className="font-mono-num">Vraag {nextUnansweredInView.id}</span>
            </p>
            <p className="text-sm sm:text-base font-medium text-[#1F1D1A] line-clamp-2">
              {nextUnansweredInView.prompt}
            </p>
          </div>
          <button
            onClick={() => onRecordQuestion(nextUnansweredInView)}
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#8C3B4A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#76303D] transition-colors whitespace-nowrap shrink-0"
          >
            <Mic className="w-4 h-4" />
            <span>Direct opnemen</span>
          </button>
        </div>
      )}

      {/* Categoriefilter + Zoeken */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#686259] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Zoek vragen (bijv. jeugd, school, eerste baantje)..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white/95 border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => onChangeCategory(e.target.value as CategoryId | 'all')}
          className="w-full md:w-auto min-w-0 max-w-full min-h-[44px] px-3.5 rounded-xl bg-white/95 border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
          aria-label="Filter op hoofdstuk"
        >
          <option value="all">Alle {CATEGORIES.length} hoofdstukken ({LIFE_QUESTIONS.length})</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {/* Vragenlijst */}
      <div className="bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-3xl divide-y divide-[#F2EFE9]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#686259]">
            Geen vragen gevonden voor dit filter.
          </div>
        ) : (
          filtered.map((q) => {
            const qRecs = recordings.filter((r) => r.questionId === q.id);
            const qPhotos = photos.filter((p) => p.questionId === q.id);
            const qDraft = draftByQuestion.get(q.id);
            const cat = getCategoryById(q.categoryId);
            return (
              <div
                key={q.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F5]/80 transition-colors"
              >
                <button
                  onClick={() => onSelectQuestion(q)}
                  className="flex-1 min-w-0 text-left flex items-start gap-3.5"
                >
                  <div className="mt-0.5 shrink-0">
                    {qRecs.length > 0 ? (
                      <CheckCircle2 className="w-5 h-5 text-[#3E6B58]" />
                    ) : (
                      <span className="w-5 h-5 rounded-full border border-[#D4CCC0] flex items-center justify-center font-mono-num text-[10px] text-[#686259]">
                        {q.id}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-[#686259]">
                      Vraag <span className="font-mono-num">{q.id}</span> · {cat.title}
                      {qDraft && (
                        <span className="text-[#3E6B58] font-medium">
                          {' '}
                          · Gepauzeerd ({formatSec(qDraft.elapsedSec)})
                        </span>
                      )}
                      {qRecs.length > 0 && ` · ${qRecs.length} ${qRecs.length === 1 ? 'opname' : 'opnames'}`}
                      {qPhotos.length > 0 && ` · ${qPhotos.length} ${qPhotos.length === 1 ? 'foto' : "foto's"}`}
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#1F1D1A] leading-snug">
                      {q.prompt}
                    </p>
                    <p className="text-xs text-[#686259] leading-relaxed">
                      {q.followUpHint}
                    </p>
                  </div>
                </button>

                <div className="flex items-center justify-end gap-2 pl-8 sm:pl-0 shrink-0">
                  <button
                    onClick={() => onRecordQuestion(q)}
                    className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      qDraft
                        ? 'bg-[#3E6B58] text-white hover:bg-[#325747]'
                        : qRecs.length > 0
                          ? 'bg-[#FAF8F5] border border-[#E6E1D8] text-[#1F1D1A] hover:bg-[#F2EFE9]'
                          : 'bg-[#8C3B4A] text-white hover:bg-[#76303D]'
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                    <span>{qDraft ? 'Hervatten' : qRecs.length > 0 ? 'Extra opname' : 'Opnemen'}</span>
                  </button>
                  <button
                    onClick={() => onSelectQuestion(q)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] flex items-center justify-center text-[#686259] hover:text-[#1F1D1A] hover:bg-white transition-colors"
                    aria-label={`Bekijk details van vraag ${q.id}`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const QuestionDetailView: React.FC<{
  question: LifeQuestion;
  onBack: () => void;
  onStartRecord: () => void;
  onOpenPlayer: () => void;
}> = ({ question, onBack, onStartRecord, onOpenPlayer }) => {
  const {
    recordings,
    photos,
    drafts,
    toggleFavoriteRecording,
    removeRecording,
    transcribeRecording,
    updateTranscript,
    addPhoto,
    removePhoto,
  } = useArchive();
  const { playQueue } = usePlayer();

  const category = getCategoryById(question.categoryId);
  const qRecs = recordings.filter((r) => r.questionId === question.id);
  const qPhotos = photos.filter((p) => p.questionId === question.id);
  const qDraft = drafts.find((d) => d.questionId === question.id);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTranscript, setDraftTranscript] = useState('');
  const [transcribeError, setTranscribeError] = useState<string | null>(null);

  const [photoCaption, setPhotoCaption] = useState('');
  const [photoYear, setPhotoYear] = useState(String(new Date().getFullYear()));
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      await addPhoto({
        questionId: question.id,
        caption: photoCaption || file.name.replace(/\.[^/.]+$/, ''),
        year: Number(photoYear) || new Date().getFullYear(),
        blob: file,
      });
      setPhotoCaption('');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <button
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#686259] hover:text-[#1F1D1A] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Terug naar vragen</span>
      </button>

      {/* Vraagkaart */}
      <div className="bg-white border border-[#E6E1D8] rounded-3xl p-5 sm:p-8 space-y-5">
        <div className="space-y-2">
          <p className="text-xs text-[#686259]">
            Vraag <span className="font-mono-num">{question.id}</span> van {LIFE_QUESTIONS.length} · {category.title}
          </p>
          <h2 className="font-display text-xl sm:text-3xl font-semibold text-[#1F1D1A] leading-snug">
            {question.prompt}
          </h2>
          <p className="text-sm text-[#686259] leading-relaxed">{question.followUpHint}</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
          <button
            onClick={onStartRecord}
            className={`w-full sm:w-auto min-h-[48px] px-6 rounded-xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              qDraft ? 'bg-[#3E6B58] hover:bg-[#325747]' : 'bg-[#8C3B4A] hover:bg-[#76303D]'
            }`}
          >
            <Mic className="w-4 h-4" />
            <span>
              {qDraft
                ? `Opname hervatten (${formatSec(qDraft.elapsedSec)})`
                : qRecs.length > 0
                  ? 'Nog een opname toevoegen'
                  : 'Antwoord opnemen'}
            </span>
          </button>

          {qRecs.length > 0 && (
            <button
              onClick={() => void playQueue(qRecs, 0, 0, false).then(onOpenPlayer)}
              className="w-full sm:w-auto min-h-[48px] px-5 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-sm font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-2 hover:bg-[#F2EFE9] transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 text-[#8C3B4A]" />
              <span>Alles afspelen ({qRecs.length})</span>
            </button>
          )}
        </div>
      </div>

      {transcribeError && (
        <div className="rounded-2xl bg-[#8C3B4A]/10 border border-[#8C3B4A]/25 p-4 text-sm text-[#8C3B4A]">
          {transcribeError}
        </div>
      )}

      {/* Lijst met opnames */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">
            Stemverhalen ({qRecs.length})
          </h3>
          <span className="text-xs text-[#686259]">Meerdere delen mogelijk</span>
        </div>

        {qRecs.length === 0 ? (
          <div className="bg-white border border-[#E6E1D8] rounded-3xl p-6 sm:p-8 text-center space-y-3">
            <Mic className="w-8 h-8 text-[#8C3B4A] mx-auto opacity-75" />
            <p className="text-sm text-[#686259]">
              Nog geen stemherinneringen opgenomen voor deze vraag. Tik op Antwoord opnemen om te beginnen.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {qRecs.map((rec, idx) => (
              <div
                key={rec.id}
                className="bg-white border border-[#E6E1D8] rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3.5">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-[#686259]">
                      Opname <span className="font-mono-num">{idx + 1}</span> ·{' '}
                      <span className="font-mono-num">{formatSec(rec.durationSec)}</span> ·{' '}
                      {new Date(rec.createdAtMs).toLocaleDateString('nl-NL')}
                    </p>
                    <h4 className="font-display text-lg font-semibold text-[#1F1D1A]">
                      {rec.title}
                    </h4>
                    {rec.notes && <p className="text-sm text-[#686259]">{rec.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => void playQueue(qRecs, idx, 0, false).then(onOpenPlayer)}
                      className="flex-1 sm:flex-initial min-h-[44px] sm:min-w-[44px] px-4 sm:px-0 rounded-xl bg-[#8C3B4A] text-white flex items-center justify-center gap-2 hover:bg-[#76303D] transition-colors text-sm font-medium"
                      aria-label={`Speel ${rec.title} af`}
                    >
                      <Play className="w-4 h-4 ml-0.5" />
                      <span className="sm:hidden">Afspelen</span>
                    </button>
                    <button
                      onClick={() => void toggleFavoriteRecording(rec.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] flex items-center justify-center hover:bg-[#FAF8F5] transition-colors"
                      aria-label="Opname favoriet maken"
                    >
                      <Heart
                        className={`w-4 h-4 ${rec.isFavorite ? 'fill-[#8C3B4A] text-[#8C3B4A]' : 'text-[#686259]'}`}
                      />
                    </button>
                    <button
                      onClick={() => void removeRecording(rec.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] text-[#686259] flex items-center justify-center hover:text-[#8C3B4A] hover:bg-[#FAF8F5] transition-colors"
                      aria-label="Opname verwijderen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Transcriptiegedeelte */}
                <div className="pt-3 border-t border-[#F2EFE9] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#686259]">
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {rec.transcriptStatus === 'transcribing'
                          ? 'Audio wordt getranscribeerd...'
                          : rec.transcript
                            ? 'Transcriptie beschikbaar'
                            : 'Nog geen transcriptie'}
                      </span>
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          setTranscribeError(null);
                          void transcribeRecording(rec.id).catch((err) => {
                            setTranscribeError(err instanceof Error ? err.message : 'Transcriptie mislukt.');
                          });
                        }}
                        disabled={rec.transcriptStatus === 'transcribing'}
                        className="min-h-[36px] px-3 rounded-lg bg-[#FAF8F5] border border-[#E6E1D8] text-xs font-medium text-[#1F1D1A] inline-flex items-center gap-1.5 hover:bg-[#F2EFE9] disabled:opacity-50 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#8C3B4A]" />
                        <span>{rec.transcript ? 'Opnieuw transcriberen' : 'Transcribeer met AI'}</span>
                      </button>

                      <button
                        onClick={() => {
                          if (editingId === rec.id) {
                            setEditingId(null);
                          } else {
                            setEditingId(rec.id);
                            setDraftTranscript(rec.transcript);
                          }
                        }}
                        className="min-h-[36px] px-3 rounded-lg border border-[#E6E1D8] text-xs font-medium text-[#686259] hover:text-[#1F1D1A] transition-colors"
                      >
                        {editingId === rec.id ? 'Annuleren' : 'Tekst bewerken'}
                      </button>
                    </div>
                  </div>

                  {editingId === rec.id ? (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        value={draftTranscript}
                        onChange={(e) => setDraftTranscript(e.target.value)}
                        className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
                        placeholder="Bewerk of schrijf de tekst van dit verhaal..."
                      />
                      <button
                        onClick={() => {
                          void updateTranscript(rec.id, draftTranscript);
                          setEditingId(null);
                        }}
                        className="min-h-[40px] px-4 rounded-xl bg-[#3E6B58] text-white text-xs font-medium hover:bg-[#325747] transition-colors"
                      >
                        Transcriptie opslaan
                      </button>
                    </div>
                  ) : rec.transcript ? (
                    <p className="text-sm text-[#3F3A34] leading-relaxed whitespace-pre-wrap">
                      {rec.transcript}
                    </p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Gekoppelde foto's */}
      <div className="bg-white border border-[#E6E1D8] rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">
              Gekoppelde foto&apos;s ({qPhotos.length})
            </h3>
            <p className="text-xs text-[#686259]">
              Voeg dierbare foto&apos;s toe aan deze herinnering.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FAF8F5] border border-[#E6E1D8] rounded-2xl p-4">
          <input
            type="text"
            value={photoCaption}
            onChange={(e) => setPhotoCaption(e.target.value)}
            placeholder="Fotobijschrift..."
            maxLength={300}
            className="min-h-[44px] px-3 rounded-xl bg-white border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
          />
          <input
            type="number"
            value={photoYear}
            onChange={(e) => setPhotoYear(e.target.value)}
            min={1900}
            max={2026}
            placeholder="Jaar"
            className="min-h-[44px] px-3 rounded-xl bg-white border border-[#E6E1D8] text-sm font-mono-num text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
          />
          <label className="min-h-[44px] px-4 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#76303D] transition-colors">
            <ImagePlus className="w-4 h-4" />
            <span>{uploadingPhoto ? 'Uploaden...' : 'Foto toevoegen'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhotoUpload(e)}
              className="hidden"
            />
          </label>
        </div>

        {qPhotos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {qPhotos.map((photo) => (
              <div
                key={photo.id}
                className="rounded-2xl overflow-hidden border border-[#E6E1D8] bg-[#FAF8F5] flex flex-col justify-between"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <BlobImage
                    blobKey={photo.localBlobKey}
                    alt={photo.caption || 'Familiefoto'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#1F1D1A] line-clamp-2 break-words">{photo.caption || 'Familiefoto'}</p>
                    <p className="text-[11px] font-mono-num text-[#686259]">{photo.year}</p>
                  </div>
                  <button
                    onClick={() => void removePhoto(photo.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#686259] hover:text-[#8C3B4A] transition-colors"
                    aria-label="Foto verwijderen"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
