import React, { useState } from 'react';
import {
  FileText,
  Heart,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getCategoryById, getQuestionById } from '../data/questions';
import { useArchive } from '../context/ArchiveContext';
import { usePlayer } from '../context/PlayerContext';

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const RecordingLibraryView: React.FC<{
  onOpenPlayer: () => void;
  onOpenQuestion: (questionId: number) => void;
}> = ({ onOpenPlayer, onOpenQuestion }) => {
  const { recordings, toggleFavoriteRecording, removeRecording } = useArchive();
  const { playQueue } = usePlayer();

  const [filter, setFilter] = useState<'all' | 'favorites' | 'transcribed'>('all');
  const [search, setSearch] = useState('');

  const filtered = recordings.filter((rec) => {
    if (filter === 'favorites' && !rec.isFavorite) return false;
    if (filter === 'transcribed' && !rec.transcript.trim()) return false;
    if (search.trim()) {
      const needle = search.toLowerCase();
      const q = getQuestionById(rec.questionId);
      return (
        rec.title.toLowerCase().includes(needle) ||
        rec.transcript.toLowerCase().includes(needle) ||
        (q?.prompt.toLowerCase().includes(needle) ?? false)
      );
    }
    return true;
  });

  const filterTabs: { id: 'all' | 'favorites' | 'transcribed'; label: string }[] = [
    { id: 'all', label: 'Alle' },
    { id: 'favorites', label: 'Favorieten' },
    { id: 'transcribed', label: 'Getranscribeerd' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
            Opnamebibliotheek
          </h2>
          <p className="text-sm text-[#686259]">
            <span className="font-mono-num">{recordings.length}</span> opgeslagen stemherinneringen uit haar levensverhaal.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2EFE9] rounded-xl self-start">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-[#1F1D1A] shadow-sm'
                  : 'text-[#686259] hover:text-[#1F1D1A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#686259] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek opnames op titel, vraag of gesproken woorden..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6E1D8] rounded-3xl p-8 text-center text-sm text-[#686259]">
          Geen opnames gevonden. Beantwoord een levensvraag om haar stemarchief op te bouwen.
        </div>
      ) : (
        <div className="bg-white border border-[#E6E1D8] rounded-3xl divide-y divide-[#F2EFE9]">
          {filtered.map((rec, idx) => {
            const cat = getCategoryById(rec.categoryId);
            const q = getQuestionById(rec.questionId);
            return (
              <div
                key={rec.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <button
                    onClick={() => void playQueue(filtered, idx, 0, false).then(onOpenPlayer)}
                    className="min-h-[44px] min-w-[44px] rounded-full bg-[#8C3B4A] text-white flex items-center justify-center hover:bg-[#76303D] transition-colors shrink-0"
                    aria-label={`Speel ${rec.title} af`}
                  >
                    <Play className="w-4 h-4 ml-0.5" />
                  </button>
                  <button
                    onClick={() => onOpenQuestion(rec.questionId)}
                    className="min-w-0 flex-1 text-left space-y-0.5"
                  >
                    <p className="text-xs text-[#686259] break-words">
                      V{rec.questionId} · {cat.title} · <span className="font-mono-num">{formatSec(rec.durationSec)}</span>
                    </p>
                    <p className="text-sm sm:text-base font-medium text-[#1F1D1A] line-clamp-2 break-words">
                      {rec.title}
                    </p>
                    {q && <p className="text-xs text-[#686259] line-clamp-2">{q.prompt}</p>}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  <button
                    onClick={() => void toggleFavoriteRecording(rec.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] flex items-center justify-center hover:bg-[#FAF8F5] transition-colors"
                    aria-label="Favoriet wisselen"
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
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TranscriptViewerView: React.FC = () => {
  const { recordings, transcribeRecording, updateTranscript } = useArchive();
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const filtered = recordings.filter((rec) => {
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    return (
      rec.title.toLowerCase().includes(needle) ||
      rec.transcript.toLowerCase().includes(needle)
    );
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A]">
          Transcriptiearchief
        </h2>
        <p className="text-sm text-[#686259]">
          Doorzoek, genereer en verfijn uitgeschreven teksten van haar gesproken verhalen.
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#686259] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Zoek in alle transcripties..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
        />
      </div>

      {error && (
        <div className="rounded-2xl bg-[#8C3B4A]/10 border border-[#8C3B4A]/25 p-4 text-sm text-[#8C3B4A]">
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E6E1D8] rounded-3xl p-8 text-center text-sm text-[#686259]">
          Nog geen opnames beschikbaar om te transcriberen.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((rec) => {
            const q = getQuestionById(rec.questionId);
            const cat = getCategoryById(rec.categoryId);
            return (
              <div
                key={rec.id}
                className="bg-white border border-[#E6E1D8] rounded-3xl p-6 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#686259]">
                      Vraag {rec.questionId} · {cat.title} · {rec.title}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">
                      {q?.prompt || rec.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => {
                        setError(null);
                        void transcribeRecording(rec.id).catch((err) => {
                          setError(err instanceof Error ? err.message : 'Transcriptiefout.');
                        });
                      }}
                      disabled={rec.transcriptStatus === 'transcribing'}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-xs font-medium text-[#1F1D1A] inline-flex items-center gap-1.5 hover:bg-[#F2EFE9] disabled:opacity-50 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#8C3B4A]" />
                      <span>
                        {rec.transcriptStatus === 'transcribing'
                          ? 'Transcriberen...'
                          : rec.transcript
                            ? 'AI-transcriptie vernieuwen'
                            : 'Transcribeer met AI'}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        if (editingId === rec.id) {
                          setEditingId(null);
                        } else {
                          setEditingId(rec.id);
                          setDraft(rec.transcript);
                        }
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#E6E1D8] text-xs font-medium text-[#1F1D1A] hover:bg-[#FAF8F5] transition-colors"
                    >
                      {editingId === rec.id ? 'Annuleren' : 'Bewerken'}
                    </button>
                  </div>
                </div>

                {editingId === rec.id ? (
                  <div className="space-y-2.5 pt-2">
                    <textarea
                      rows={5}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      className="w-full p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
                    />
                    <button
                      onClick={() => {
                        void updateTranscript(rec.id, draft);
                        setEditingId(null);
                      }}
                      className="min-h-[44px] px-5 rounded-xl bg-[#3E6B58] text-white text-sm font-medium hover:bg-[#325747] transition-colors"
                    >
                      Transcriptie opslaan
                    </button>
                  </div>
                ) : rec.transcript ? (
                  <p className="text-sm text-[#3F3A34] leading-relaxed whitespace-pre-wrap pt-1">
                    {rec.transcript}
                  </p>
                ) : (
                  <p className="text-sm text-[#686259] flex items-center gap-2 pt-1">
                    <FileText className="w-4 h-4 opacity-60" />
                    <span>Tik op &ldquo;Transcribeer met AI&rdquo; om deze stemopname om te zetten in bewerkbare tekst.</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
