import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Calendar,
  FileText,
  FolderHeart,
  Headphones,
  Home,
  Image as ImageIcon,
  Layers,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Settings,
  WifiOff,
} from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import { ArchiveProvider, useArchive } from './context/ArchiveContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { LIFE_QUESTIONS, getQuestionById } from './data/questions';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { assetUrl } from './lib/apiUrl';
import { AppScreen, CategoryId, LifeQuestion } from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AccessCodeView } from './components/AccessCodeView';
import { HomeDashboardView, WelcomeView } from './components/HomeAndWelcome';
import {
  CategoryListView,
  QuestionDetailView,
  QuestionListView,
} from './components/QuestionViews';
import { RecordingStudio } from './components/RecordingStudio';
import { RecordingLibraryView, TranscriptViewerView } from './components/LibraryAndTranscripts';
import { PodcastHome, PodcastPlayerView } from './components/PodcastView';
import {
  ExportCenterView,
  PhotoGalleryView,
  SettingsView,
  TimelineView,
} from './components/LegacyViews';
import { RestartConfirmModal } from './components/RestartConfirmModal';

const SCREEN_TITLES: Record<AppScreen, string> = {
  splash: 'Woentify',
  access: 'Voer de code in',
  welcome: 'Welkom bij Woentify',
  home: 'Woentify',
  categories: 'Levenshoofdstukken',
  questions: `${LIFE_QUESTIONS.length} Vragen`,
  question_detail: 'Vraag & herinnering',
  record: 'Opnamestudio',
  library: 'Opnamebibliotheek',
  podcast: 'Familiepodcast',
  player: 'Podcastspeler',
  timeline: 'Levenslijn',
  gallery: 'Fotogalerij',
  transcripts: 'Transcripties',
  export: 'Exportcentrum',
  settings: 'Instellingen',
};

const MainShell: React.FC = () => {
  const { authReady, answeredQuestionIds, photos, profile, recordings, resetAllData } = useArchive();
  const { currentTrack, isPlaying, stopAndClearPlayer, togglePlayPause } = usePlayer();
  const isOnline = useOnlineStatus();

  const [screen, setScreen] = useState<AppScreen>(() => {
    const accessUnlocked = localStorage.getItem('woentify_access_unlocked_v1') === '1';
    const onboarded = localStorage.getItem('moms_voice_welcome_v2') === '1';
    return accessUnlocked && onboarded ? 'home' : 'splash';
  });
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [activeQuestion, setActiveQuestion] = useState<LifeQuestion>(LIFE_QUESTIONS[0]);
  const [recordReturnScreen, setRecordReturnScreen] = useState<'home' | 'questions' | 'question_detail'>('question_detail');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showRestartModal, setShowRestartModal] = useState(false);

  const getNextPreHomeScreen = (): AppScreen => {
    const accessUnlocked = localStorage.getItem('woentify_access_unlocked_v1') === '1';
    if (!accessUnlocked) return 'access';
    return localStorage.getItem('moms_voice_welcome_v2') === '1' ? 'home' : 'welcome';
  };

  useEffect(() => {
    if (screen !== 'splash') return;
    const t = window.setTimeout(() => {
      setScreen(getNextPreHomeScreen());
    }, 650);
    return () => window.clearTimeout(t);
  }, [screen]);

  const openQuestionById = (qId: number) => {
    const found = getQuestionById(qId);
    if (found) {
      setActiveQuestion(found);
      setScreen('question_detail');
    }
  };

  const startDirectRecording = (q: LifeQuestion, fromScreen: 'home' | 'questions' | 'question_detail') => {
    setActiveQuestion(q);
    setRecordReturnScreen(fromScreen);
    setScreen('record');
  };

  const nextQuestionAfterActive =
    LIFE_QUESTIONS.find(
      (q) =>
        q.categoryId === activeQuestion.categoryId &&
        q.id > activeQuestion.id &&
        !answeredQuestionIds.has(q.id),
    ) ??
    LIFE_QUESTIONS.find((q) => q.id > activeQuestion.id && !answeredQuestionIds.has(q.id)) ??
    LIFE_QUESTIONS.find((q) => q.id !== activeQuestion.id && !answeredQuestionIds.has(q.id));

  const handleConfirmFullRestart = async () => {
    stopAndClearPlayer();
    await resetAllData();
    setSelectedCategory('all');
    setActiveQuestion(LIFE_QUESTIONS[0]);
    setShowMoreMenu(false);
    setShowRestartModal(false);
    setScreen('access');
  };

  if (screen === 'splash') {
    return (
      <div
        onClick={() => setScreen(getNextPreHomeScreen())}
        className="relative min-h-[100dvh] bg-[#8C3B4A] text-[#FAF8F5] flex flex-col items-center justify-center p-6 cursor-pointer overflow-x-clip"
      >
        <img
          src={assetUrl('/src/assets/images/cartoon_family_backdrop_1797022559499.jpg')}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[50%_25%] opacity-20 mix-blend-luminosity pointer-events-none"
        />
        <div className="relative z-10 flex flex-col items-center">
          <img
            src={assetUrl('/assets/aistudio/image_e795d53c_cd0f21d4.jpg')}
            alt="Woentify"
            className="w-24 h-24 rounded-3xl shadow-lg object-cover mb-5"
          />
          <h1 className="font-display text-3xl font-semibold tracking-tight">Woentify</h1>
          <p className="text-sm text-white/85 mt-1.5 text-center">Ieders levensverhaal, voor altijd in eigen stem</p>
        </div>
      </div>
    );
  }

  if (screen === 'access') {
    return (
      <AccessCodeView
        onSuccess={() => {
          localStorage.setItem('woentify_access_unlocked_v1', '1');
          setScreen('welcome');
        }}
      />
    );
  }

  if (screen === 'welcome') {
    const hasCompletedBefore = localStorage.getItem('moms_voice_welcome_v2') === '1';
    return (
      <WelcomeView
        onComplete={() => setScreen('home')}
        onCancelToHome={hasCompletedBefore ? () => setScreen('home') : undefined}
      />
    );
  }

  const navItems: { id: AppScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'categories', label: 'Hoofdstukken', icon: <Layers className="w-4 h-4" /> },
    { id: 'questions', label: `${LIFE_QUESTIONS.length} Vragen`, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'podcast', label: 'Familiepodcast', icon: <Headphones className="w-4 h-4" /> },
    { id: 'library', label: 'Opnames', icon: <Mic className="w-4 h-4" /> },
    { id: 'timeline', label: 'Levenslijn', icon: <Calendar className="w-4 h-4" /> },
    { id: 'gallery', label: "Foto's", icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'transcripts', label: 'Transcripties', icon: <FileText className="w-4 h-4" /> },
    { id: 'export', label: 'Boek exporteren', icon: <Archive className="w-4 h-4" /> },
    { id: 'settings', label: 'Instellingen', icon: <Settings className="w-4 h-4" /> },
  ];

  const isNavActive = (id: AppScreen) => {
    if (id === screen) return true;
    if (id === 'questions' && (screen === 'question_detail' || screen === 'record')) return true;
    if (id === 'podcast' && screen === 'player') return true;
    return false;
  };

  const handleMobileBack = () => {
    if (screen === 'record') setScreen(recordReturnScreen);
    else if (screen === 'question_detail') setScreen('questions');
    else if (screen === 'player') setScreen('podcast');
    else setScreen('home');
  };

  const showMobileBack = screen !== 'home' && screen !== 'questions' && screen !== 'podcast';

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[#FAF8F5] text-[#1F1D1A] flex flex-col lg:flex-row">
      {/* Vaste familiefoto als warme app-achtergrond */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={assetUrl('/src/assets/images/cartoon_family_backdrop_1797022559499.jpg')}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[50%_25%]"
        />
        <div className="absolute inset-0 bg-[#FAF8F5]/86 backdrop-blur-[2px]" />
      </div>

      {/* Desktop Zijbalk */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-20 bg-white/95 backdrop-blur-md border-r border-[#E6E1D8] p-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2">
            <button
              onClick={() => setScreen('home')}
              className="flex items-center gap-2.5 font-display text-xl font-semibold text-[#1F1D1A] whitespace-nowrap shrink-0"
            >
              <img
                src={assetUrl('/assets/aistudio/image_e795d53c_cd0f21d4.jpg')}
                alt=""
                className="w-9 h-9 rounded-xl object-cover border border-[#E6E1D8] shadow-xs shrink-0"
              />
              <span>Woentify</span>
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'questions') setSelectedCategory('all');
                    setScreen(item.id);
                  }}
                  className={`w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#8C3B4A]/10 text-[#8C3B4A]'
                      : 'text-[#686259] hover:text-[#1F1D1A] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowRestartModal(true)}
              className="w-full min-h-[42px] px-3.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap shrink-0 text-[#9E2A2B] hover:bg-[#9E2A2B]/10"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
            </button>
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-[#F2EFE9]">
          <div className="px-2 space-y-1">
            <p className="text-xs font-medium text-[#1F1D1A] truncate">{profile.bookTitle}</p>
            <p className="text-xs font-mono-num text-[#686259]">
              {answeredQuestionIds.size}/{LIFE_QUESTIONS.length} beantwoord
            </p>
          </div>
        </div>
      </aside>

      {/* Mobiele compacte bovenbalk (48px) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 bg-white/92 backdrop-blur-md border-b border-[#E6E1D8] px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {showMobileBack && (
            <button
              onClick={handleMobileBack}
              className="min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-lg text-[#1F1D1A] active:bg-[#F2EFE9]"
              aria-label="Ga terug"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setScreen('home')}
            className="font-display text-base font-semibold text-[#1F1D1A] truncate"
          >
            {SCREEN_TITLES[screen]}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {currentTrack && screen !== 'player' && (
            <button
              onClick={() => setScreen('player')}
              className="min-h-[36px] px-2.5 rounded-lg bg-[#8C3B4A]/10 text-[#8C3B4A] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="max-w-[92px] truncate">{currentTrack.title}</span>
            </button>
          )}
          <button
            onClick={() => setScreen('settings')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#686259] hover:text-[#1F1D1A] active:bg-[#F2EFE9]"
            aria-label="Instellingen"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Hoofdinhoud */}
      <main className="relative z-10 flex-1 min-w-0 lg:pl-64 pb-24 lg:pb-24">
        {!isOnline && (
          <div className="bg-[#1F1D1A] text-[#FAF8F5] px-4 py-2 text-xs flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline modus — opgenomen audio &amp; foto&apos;s blijven lokaal op dit apparaat bewaard.</span>
          </div>
        )}

        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-8">
          {!authReady ? (
            <div className="py-16 text-center text-sm text-[#686259]">Archief laden...</div>
          ) : (
            <>
              {screen === 'home' && (
                <HomeDashboardView
                  onSelectCategory={(catId) => {
                    setSelectedCategory(catId);
                    setScreen('questions');
                  }}
                  onRecordQuestion={(q) => startDirectRecording(q, 'home')}
                />
              )}

              {screen === 'categories' && (
                <CategoryListView
                  onSelectCategory={(catId) => {
                    setSelectedCategory(catId);
                    setScreen('questions');
                  }}
                />
              )}

              {screen === 'questions' && (
                <QuestionListView
                  selectedCategory={selectedCategory}
                  onChangeCategory={setSelectedCategory}
                  onSelectQuestion={(q) => {
                    setActiveQuestion(q);
                    setScreen('question_detail');
                  }}
                  onRecordQuestion={(q) => startDirectRecording(q, 'questions')}
                />
              )}

              {screen === 'question_detail' && (
                <QuestionDetailView
                  question={activeQuestion}
                  onBack={() => setScreen('questions')}
                  onStartRecord={() => startDirectRecording(activeQuestion, 'question_detail')}
                  onOpenPlayer={() => setScreen('player')}
                />
              )}

              {screen === 'record' && (
                <RecordingStudio
                  key={activeQuestion.id}
                  question={activeQuestion}
                  existingCount={recordings.filter((r) => r.questionId === activeQuestion.id).length}
                  nextQuestion={nextQuestionAfterActive}
                  onCancel={() => setScreen(recordReturnScreen)}
                  onSaved={() => setScreen('question_detail')}
                  onSavedNext={(nextQ) => startDirectRecording(nextQ, recordReturnScreen)}
                />
              )}

              {screen === 'library' && (
                <RecordingLibraryView
                  onOpenPlayer={() => setScreen('player')}
                  onOpenQuestion={openQuestionById}
                />
              )}

              {screen === 'podcast' && (
                <PodcastHome
                  onOpenPlayer={() => setScreen('player')}
                  onStartRecordingPrompt={() => {
                    setActiveQuestion(LIFE_QUESTIONS[0]);
                    setScreen('record');
                  }}
                  onOpenExport={() => setScreen('export')}
                />
              )}

              {screen === 'player' && <PodcastPlayerView onBack={() => setScreen('podcast')} />}

              {screen === 'timeline' && <TimelineView onOpenPlayer={() => setScreen('player')} />}

              {screen === 'gallery' && <PhotoGalleryView onOpenQuestion={openQuestionById} />}

              {screen === 'transcripts' && <TranscriptViewerView />}

              {screen === 'export' && <ExportCenterView />}

              {screen === 'settings' && (
                <SettingsView onRequestRestart={() => setShowRestartModal(true)} />
              )}
            </>
          )}
        </div>
      </main>

      {/* Desktop Minispeler */}
      {currentTrack && screen !== 'player' && (
        <div className="hidden lg:flex fixed bottom-0 left-64 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-[#E6E1D8] px-8 items-center justify-between gap-4">
          <button
            onClick={() => setScreen('player')}
            className="flex items-center gap-3 min-w-0 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-[#8C3B4A]/10 text-[#8C3B4A] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#1F1D1A] truncate">{currentTrack.title}</p>
              <p className="text-xs text-[#686259] truncate">
                Vraag {currentTrack.questionId} · Tik om volledige speler te openen
              </p>
            </div>
          </button>

          <button
            onClick={() => void togglePlayPause()}
            className="min-h-[42px] px-5 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#76303D] transition-colors shrink-0"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Pauzeren' : 'Afspelen'}</span>
          </button>
        </div>
      )}

      {/* Mobiele navigatiebalk onderaan */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[56px] bg-white/95 backdrop-blur-md border-t border-[#E6E1D8] grid grid-cols-4 items-center pb-safe">
        <button
          onClick={() => {
            setShowMoreMenu(false);
            setScreen('home');
          }}
          className={`flex flex-col items-center justify-center min-h-[50px] active:scale-95 transition-transform ${
            screen === 'home' ? 'text-[#8C3B4A]' : 'text-[#686259]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-0.5">Home</span>
        </button>

        <button
          onClick={() => {
            setShowMoreMenu(false);
            setScreen('questions');
          }}
          className={`flex flex-col items-center justify-center min-h-[50px] active:scale-95 transition-transform ${
            screen === 'questions' || screen === 'categories' || screen === 'question_detail' || screen === 'record'
              ? 'text-[#8C3B4A]'
              : 'text-[#686259]'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-0.5">Vragen</span>
        </button>

        <button
          onClick={() => {
            setShowMoreMenu(false);
            setScreen('podcast');
          }}
          className={`flex flex-col items-center justify-center min-h-[50px] active:scale-95 transition-transform ${
            screen === 'podcast' || screen === 'player' ? 'text-[#8C3B4A]' : 'text-[#686259]'
          }`}
        >
          <Headphones className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-0.5">Luister</span>
        </button>

        <button
          onClick={() => setShowMoreMenu((v) => !v)}
          className={`flex flex-col items-center justify-center min-h-[50px] active:scale-95 transition-transform ${
            showMoreMenu ||
            screen === 'timeline' ||
            screen === 'gallery' ||
            screen === 'transcripts' ||
            screen === 'export' ||
            screen === 'library'
              ? 'text-[#8C3B4A]'
              : 'text-[#686259]'
          }`}
        >
          <FolderHeart className="w-5 h-5" />
          <span className="text-[11px] font-medium mt-0.5">Archief</span>
        </button>
      </nav>

      {/* Mobiel keuzemenu Archief */}
      {showMoreMenu && (
        <div
          onClick={() => setShowMoreMenu(false)}
          className="lg:hidden fixed inset-0 z-30 bg-black/40 backdrop-blur-xs flex items-end pb-14"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82dvh] overflow-y-auto bg-white rounded-t-3xl border-t border-[#E6E1D8] p-5 space-y-3"
          >
            <div className="w-10 h-1.5 bg-[#E6E1D8] rounded-full mx-auto mb-2" />
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'categories', label: 'Hoofdstukken', icon: <Layers className="w-4 h-4" /> },
                  { id: 'library', label: 'Opnames', icon: <Mic className="w-4 h-4" /> },
                  { id: 'timeline', label: 'Levenslijn', icon: <Calendar className="w-4 h-4" /> },
                  { id: 'gallery', label: 'Fotogalerij', icon: <ImageIcon className="w-4 h-4" /> },
                  { id: 'transcripts', label: 'Transcripties', icon: <FileText className="w-4 h-4" /> },
                  { id: 'export', label: 'Exportcentrum', icon: <Archive className="w-4 h-4" /> },
                  { id: 'settings', label: 'Instellingen', icon: <Settings className="w-4 h-4" /> },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setShowMoreMenu(false);
                    setScreen(item.id);
                  }}
                  className="min-h-[48px] px-3 sm:px-4 rounded-2xl bg-[#FAF8F5] border border-[#E6E1D8] text-xs sm:text-sm font-medium text-[#1F1D1A] flex items-center gap-2 min-w-0 text-left"
                >
                  <span className="text-[#8C3B4A] shrink-0">{item.icon}</span>
                  <span className="break-words">{item.label}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  setShowRestartModal(true);
                }}
                className="min-h-[48px] px-3 sm:px-4 rounded-2xl bg-[#9E2A2B]/8 border border-[#9E2A2B]/25 text-xs sm:text-sm font-semibold text-[#9E2A2B] flex items-center gap-2 min-w-0 text-left"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Restart</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <RestartConfirmModal
        open={showRestartModal}
        recordingCount={recordings.length}
        photoCount={photos.length}
        onClose={() => setShowRestartModal(false)}
        onConfirmReset={handleConfirmFullRestart}
      />
    </div>
  );
};

export default function App() {
  useEffect(() => {
    registerSW({ immediate: true });
  }, []);

  return (
    <ErrorBoundary>
      <ArchiveProvider>
        <PlayerProvider>
          <MainShell />
        </PlayerProvider>
      </ArchiveProvider>
    </ErrorBoundary>
  );
}
