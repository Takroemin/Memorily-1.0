import React, { useState } from 'react';
import { BookmarkCheck, ChevronRight, Mic, Play } from 'lucide-react';
import { CATEGORIES, LIFE_QUESTIONS, getQuestionById } from '../data/questions';
import { useArchive } from '../context/ArchiveContext';
import { AppScreen, CategoryId, LifeQuestion } from '../types';
import { IntroVideoModal, IntroVideoSection } from './IntroVideoSection';
import { PWAInstallButton } from './PWAInstallButton';

export const WelcomeView: React.FC<{
  onComplete: () => void;
  onCancelToHome?: () => void;
}> = ({ onComplete, onCancelToHome }) => {
  const { profile, updateProfile } = useArchive();
  const [motherName, setMotherName] = useState('');
  const [birthday, setBirthday] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showIntroModal, setShowIntroModal] = useState(false);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = motherName.trim();
    if (!trimmedName) {
      setValidationError('Vul eerst haar naam in om te beginnen.');
      return;
    }
    if (!birthday) {
      setValidationError('Vul eerst haar geboortedatum in om te beginnen.');
      return;
    }

    const parsedYear = Number(birthday.slice(0, 4));
    if (!Number.isFinite(parsedYear) || parsedYear < 1900 || parsedYear > 2026) {
      setValidationError('Vul een geldige geboortedatum in tussen 1900 en 2026.');
      return;
    }

    setValidationError(null);
    setSaving(true);
    try {
      await updateProfile({
        motherName: trimmedName,
        birthYear: parsedYear,
        bookTitle: `Het Verhaal van ${trimmedName}`,
        dedication: profile.dedication,
      });
      localStorage.setItem('moms_voice_birthday', birthday);
      localStorage.setItem('moms_voice_onboarded', '1');
      localStorage.setItem('moms_voice_welcome_v2', '1');
      onComplete();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#FAF8F5] text-[#1F1D1A] flex items-start sm:items-center justify-center p-4 py-6 sm:p-8 overflow-x-clip overflow-y-auto">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src="/src/assets/images/cartoon_family_backdrop_1797022559499.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[50%_25%]"
        />
        <div className="absolute inset-0 bg-[#FAF8F5]/85 backdrop-blur-[2px]" />
      </div>

      <div className="relative z-10 max-w-5xl w-full bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xl shadow-[#1F1D1A]/10">
        <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-full">
          <img
            src="/src/assets/images/cartoon_chapter_family_1797022558799.jpg"
            alt="Cartoon familieportret"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_20%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1F1D1A]/85 via-[#1F1D1A]/30 to-transparent flex flex-col justify-end p-5 sm:p-8 text-white">
            <p className="text-xs font-medium text-[#E3B8BF]">Digitaal Familie-erfgoed</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">
              Mama&apos;s Stem
            </h1>
            <p className="text-sm text-white/90 mt-2 max-w-md leading-relaxed">
              {LIFE_QUESTIONS.length} levensvragen beantwoord in haar eigen stem — bewaard als privé-familiepodcast, geïllustreerde levenslijn en herinneringsboek.
            </p>
          </div>
        </div>

        <div className="lg:col-span-6 p-5 sm:p-10 flex flex-col justify-between space-y-6">
          <form onSubmit={(e) => void handleStart(e)} noValidate className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1F1D1A]">
                Woen Memoirly
              </h2>
            </div>

            {validationError && (
              <div className="rounded-xl bg-[#8C3B4A]/10 border border-[#8C3B4A]/25 px-3.5 py-2.5 text-sm text-[#8C3B4A]">
                {validationError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="welcome-mother-name" className="block text-xs font-medium text-[#686259] mb-1.5">
                  Naam <span className="text-[#8C3B4A]">*</span>
                </label>
                <input
                  id="welcome-mother-name"
                  type="text"
                  required
                  value={motherName}
                  onChange={(e) => {
                    setMotherName(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  maxLength={120}
                  placeholder="Mama, Ma, Johanna..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
                />
              </div>
              <div>
                <label htmlFor="welcome-mother-birthday" className="block text-xs font-medium text-[#686259] mb-1.5">
                  Geboortedatum <span className="text-[#8C3B4A]">*</span>
                </label>
                <input
                  id="welcome-mother-birthday"
                  type="date"
                  required
                  min="1900-01-01"
                  max="2026-12-31"
                  value={birthday}
                  onChange={(e) => {
                    setBirthday(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-mono-num text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A]"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={saving || !motherName.trim() || !birthday}
                className="w-full min-h-[48px] rounded-xl bg-[#8C3B4A] text-white text-sm font-semibold hover:bg-[#76303D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? 'Herinneringsboek voorbereiden...' : 'Start jouw reis'}
              </button>

              {onCancelToHome && (
                <button
                  type="button"
                  onClick={onCancelToHome}
                  className="w-full min-h-[40px] rounded-xl text-xs font-medium text-[#686259] hover:text-[#1F1D1A] transition-colors"
                >
                  Terug naar herinneringsboek
                </button>
              )}
            </div>
          </form>

          <div className="pt-4 border-t border-[#F2EFE9] space-y-3">
            <button
              type="button"
              onClick={() => setShowIntroModal(true)}
              className="w-full min-h-[44px] px-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] hover:bg-[#F2EFE9] text-sm font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4 text-[#8C3B4A] fill-[#8C3B4A]" />
              <span>Bekijk introductievideo (0:30 · Nederlands)</span>
            </button>
            <PWAInstallButton variant="full" />
            <p className="text-xs text-[#686259] text-center">
              Werkt offline op Android en desktop · Altijd te exporteren naar PDF &amp; ZIP
            </p>
          </div>
        </div>
      </div>

      <IntroVideoModal open={showIntroModal} onClose={() => setShowIntroModal(false)} />
    </div>
  );
};

export const HomeDashboardView: React.FC<{
  onSelectCategory: (id: CategoryId) => void;
  onRecordQuestion: (q: LifeQuestion) => void;
  onNavigateScreen?: (screen: AppScreen) => void;
}> = ({ onSelectCategory, onRecordQuestion, onNavigateScreen }) => {
  const { profile, recordings, photos, drafts, answeredQuestionIds } = useArchive();

  const totalQuestions = LIFE_QUESTIONS.length;
  const completedCount = answeredQuestionIds.size;
  const pct = Math.round((completedCount / totalQuestions) * 100);
  const transcriptCount = recordings.filter((r) => r.transcript.trim()).length;

  const formatDraftClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const latestDraft = drafts[0];
  const latestDraftQuestion = latestDraft ? getQuestionById(latestDraft.questionId) : undefined;

  return (
    <div className="space-y-5 sm:space-y-6 pb-8">
      {/* Bovenkant: Voortgang van het herinneringsboek */}
      <section
        aria-label="Voortgang van het herinneringsboek"
        className="bg-white/92 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8C3B4A] truncate">
              Voortgang herinneringsboek · Voor {profile.motherName}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A] truncate mt-0.5">
              {profile.bookTitle}
            </h2>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#3E6B58] leading-none">
              {pct}%
            </p>
            <p className="font-mono-num text-xs text-[#686259] mt-1">
              {completedCount}/{totalQuestions} vragen
            </p>
          </div>
        </div>

        <div className="h-2.5 w-full bg-[#EFEAE2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#3E6B58] rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-xs sm:text-sm text-[#686259] font-mono-num">
          {recordings.length} {recordings.length === 1 ? 'opname' : 'opnames'} · {photos.length}{' '}
          {photos.length === 1 ? 'foto' : "foto's"} · {transcriptCount}{' '}
          {transcriptCount === 1 ? 'transcriptie' : 'transcripties'}
        </p>
      </section>

      {latestDraft && latestDraftQuestion && (
        <section
          aria-label="Gepauzeerde opname hervatten"
          className="bg-white/95 backdrop-blur-md border border-[#3E6B58]/35 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#3E6B58]/12 text-[#3E6B58] flex items-center justify-center shrink-0">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs font-semibold text-[#3E6B58]">
                Gepauzeerde opname · Vraag {latestDraftQuestion.id} ({formatDraftClock(latestDraft.elapsedSec)})
              </p>
              <p className="text-sm font-medium text-[#1F1D1A] line-clamp-2">
                {latestDraftQuestion.prompt}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRecordQuestion(latestDraftQuestion)}
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#3E6B58] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#325747] transition-colors whitespace-nowrap shrink-0"
          >
            <Mic className="w-4 h-4" />
            <span>Verder opnemen</span>
          </button>
        </section>
      )}

      {/* 30 seconden Nederlandse introductievideo over alle functies */}
      <IntroVideoSection onNavigateScreen={onNavigateScreen} />

      {/* Daaronder: Alleen de 5 hoofdstukken met familiefoto's en directe 1-klik opname */}
      <section aria-label="Hoofdstukken" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {CATEGORIES.map((cat) => {
          const qs = LIFE_QUESTIONS.filter((q) => q.categoryId === cat.id);
          const done = qs.filter((q) => answeredQuestionIds.has(q.id)).length;
          const catPct = Math.round((done / qs.length) * 100);
          const catQuestionIds = new Set(qs.map((q) => q.id));
          const recCount = recordings.filter((r) => catQuestionIds.has(r.questionId)).length;
          const photoCount = photos.filter((p) => catQuestionIds.has(p.questionId)).length;
          const nextInCat = qs.find((q) => !answeredQuestionIds.has(q.id)) ?? qs[0];
          const allDone = done === qs.length;

          return (
            <div
              key={cat.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectCategory(cat.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCategory(cat.id);
                }
              }}
              className="group relative min-h-[236px] sm:min-h-[264px] rounded-3xl overflow-hidden border border-white/40 shadow-md shadow-[#1F1D1A]/10 text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8C3B4A] flex flex-col justify-between"
            >
              <img
                src={cat.coverImage}
                alt={cat.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-[50%_22%] group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#1F1D1A]/95 via-[#1F1D1A]/65 to-[#1F1D1A]/25"
                aria-hidden="true"
              />

              {/* Bovenste hoofdstuk-informatie */}
              <div className="relative z-10 p-5 flex items-center justify-between gap-2 text-xs font-medium text-white/90">
                <span>
                  Hoofdstuk <span className="font-mono-num">{cat.episodeNumber}</span> ·{' '}
                  <span className="font-mono-num">
                    {done}/{qs.length}
                  </span>{' '}
                  vragen
                </span>
                <span className="font-mono-num text-white/95">{catPct}%</span>
              </div>

              {/* Onderste inhoud + directe actie */}
              <div className="relative z-10 p-5 pt-2 space-y-3">
                <div className="space-y-1">
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-white leading-snug">
                    {cat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed line-clamp-2">
                    {cat.subtitle}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="h-1.5 w-full bg-white/25 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E3B8BF] rounded-full transition-all duration-300"
                      style={{ width: `${catPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-mono-num text-white/80">
                    {recCount} {recCount === 1 ? 'opname' : 'opnames'} · {photoCount}{' '}
                    {photoCount === 1 ? 'foto' : "foto's"}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRecordQuestion(nextInCat);
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#8C3B4A] hover:bg-[#9E4455] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm whitespace-nowrap"
                  >
                    <Mic className="w-4 h-4 shrink-0" />
                    <span>
                      {allDone
                        ? `Opnieuw opnemen (V${nextInCat.id})`
                        : `Vraag ${nextInCat.id} opnemen`}
                    </span>
                  </button>

                  <span
                    className="min-h-[44px] px-3 rounded-xl bg-white/15 backdrop-blur-xs text-white text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
                    aria-hidden="true"
                  >
                    <span>Vragen</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
