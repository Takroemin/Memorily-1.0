import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Play, RotateCcw, Volume2, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { AppScreen } from '../types';

export interface IntroChapter {
  index: string;
  startSec: number;
  endSec: number;
  timestamp: string;
  title: string;
  description: string;
  targetScreen?: AppScreen;
  targetLabel?: string;
}

const INTRO_CHAPTERS: IntroChapter[] = [
  {
    index: '01',
    startSec: 0,
    endSec: 5,
    timestamp: '00:00',
    title: "Welkom bij Mama's Stem",
    description: 'Bewaar levensverhalen in haar eigen warme stem als blijvend familie-erfgoed.',
  },
  {
    index: '02',
    startSec: 5,
    endSec: 10,
    timestamp: '00:05',
    title: '98 vragen in 5 hoofdstukken',
    description: 'Van jeugd en tienerjaren tot gezin, werk en levenswijsheid.',
    targetScreen: 'questions',
    targetLabel: 'Open vragen',
  },
  {
    index: '03',
    startSec: 10,
    endSec: 15,
    timestamp: '00:10',
    title: 'Opnemen, pauzeren & hervatten',
    description: 'Neem rustig op, pauzeer tussendoor en ga later verder waar je stopte.',
    targetScreen: 'library',
    targetLabel: 'Opnames',
  },
  {
    index: '04',
    startSec: 15,
    endSec: 20,
    timestamp: '00:15',
    title: "Foto's, levenslijn & transcripties",
    description: "Voeg foto's per jaar toe en zet elk antwoord automatisch om in tekst.",
    targetScreen: 'timeline',
    targetLabel: 'Levenslijn',
  },
  {
    index: '05',
    startSec: 20,
    endSec: 25,
    timestamp: '00:20',
    title: 'Privépodcast voor de familie',
    description: 'Luister alle hoofdstukken achter elkaar terug op telefoon en desktop.',
    targetScreen: 'podcast',
    targetLabel: 'Luisteren',
  },
  {
    index: '06',
    startSec: 25,
    endSec: 30,
    timestamp: '00:25',
    title: 'PDF-boek, MP3, MP4 & offline app',
    description: 'Exporteer het hele archief als boek, audio of video — werkt ook offline.',
    targetScreen: 'export',
    targetLabel: 'Exporteren',
  },
];

export const IntroVideoSection: React.FC<{
  onNavigateScreen?: (screen: AppScreen) => void;
}> = ({ onNavigateScreen }) => {
  const { isPlaying: isPodcastPlaying, togglePlayPause } = usePlayer();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('moms_voice_intro_collapsed') === '1';
  });
  const [hasStarted, setHasStarted] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [videoError, setVideoError] = useState(false);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('moms_voice_intro_collapsed', next ? '1' : '0');
    if (next && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  };

  const handleVideoPlay = () => {
    setHasStarted(true);
    if (isPodcastPlaying) {
      void togglePlayPause();
    }
  };

  const handleStartFromOverlay = () => {
    const el = videoRef.current;
    if (!el) return;
    setHasStarted(true);
    void el.play();
  };

  const handleJumpToChapter = (startSec: number) => {
    const el = videoRef.current;
    if (!el) return;
    setHasStarted(true);
    el.currentTime = startSec;
    setCurrentSec(startSec);
    void el.play();
  };

  const handleReplay = () => {
    const el = videoRef.current;
    if (!el) return;
    setHasStarted(true);
    el.currentTime = 0;
    setCurrentSec(0);
    void el.play();
  };

  const activeChapterIdx = INTRO_CHAPTERS.findIndex(
    (ch) => currentSec >= ch.startSec && currentSec < ch.endSec,
  );
  const effectiveChapterIdx = activeChapterIdx >= 0 ? activeChapterIdx : hasStarted && currentSec >= 29.5 ? 5 : 0;

  return (
    <section
      aria-label="Introductievideo van alle functies"
      className="bg-white/92 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium text-[#8C3B4A]">
            Introductievideo · <span className="font-mono-num">00:30</span> · Nederlands
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1D1A]">
            Ontdek alle functies &amp; mogelijkheden
          </h3>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!collapsed && hasStarted && (
            <button
              type="button"
              onClick={handleReplay}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-xs font-medium text-[#1F1D1A] inline-flex items-center gap-1.5 hover:bg-[#F2EFE9] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#8C3B4A]" />
              <span>Opnieuw</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            className="min-h-[44px] px-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-xs font-medium text-[#686259] hover:text-[#1F1D1A] hover:bg-[#F2EFE9] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>{collapsed ? 'Video tonen' : 'Verbergen'}</span>
            {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-2.5">
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#1F1D1A] border border-[#E6E1D8]">
              {videoError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-[#FAF8F5] space-y-2">
                  <Volume2 className="w-8 h-8 text-[#E3B8BF]" />
                  <p className="text-sm font-medium">
                    De introductievideo kon niet worden geladen.
                  </p>
                  <p className="text-xs text-white/75 max-w-md">
                    Gebruik het overzicht hiernaast om direct alle onderdelen van de app te bekijken.
                  </p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    src="/intro-nl.mp4"
                    poster="/src/assets/images/cartoon_family_backdrop_1797022559499.jpg"
                    controls
                    playsInline
                    preload="metadata"
                    onPlay={handleVideoPlay}
                    onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                    onError={() => setVideoError(true)}
                    className="w-full h-full object-cover"
                  >
                    Je browser ondersteunt geen HTML5-video.
                  </video>

                  {!hasStarted && (
                    <button
                      type="button"
                      onClick={handleStartFromOverlay}
                      aria-label="Speel de 30 seconden Nederlandse introductievideo af"
                      className="group absolute inset-0 bg-gradient-to-t from-[#1F1D1A]/85 via-[#1F1D1A]/35 to-[#1F1D1A]/20 flex flex-col items-center justify-center p-5 text-white transition-opacity hover:from-[#1F1D1A]/90"
                    >
                      <span className="w-16 h-16 rounded-full bg-[#8C3B4A] group-hover:bg-[#9E4455] group-active:scale-95 transition-all flex items-center justify-center shadow-lg shadow-black/30">
                        <Play className="w-7 h-7 fill-white text-white ml-0.5" />
                      </span>
                      <span className="mt-3 font-display text-lg sm:text-xl font-semibold">
                        Bekijk de rondleiding van <span className="font-mono-num">30</span> seconden
                      </span>
                      <span className="mt-1 text-xs sm:text-sm text-white/85">
                        Nederlands gesproken · Alle functies in één overzicht
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-[#686259] px-1">
              <span>Klik op een onderdeel om direct naar dat moment in de video te springen.</span>
              <span className="font-mono-num shrink-0">
                {Math.min(30, Math.floor(currentSec))}s / 30s
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-[#F2EFE9] border border-[#F2EFE9] rounded-2xl bg-[#FAF8F5]/75 px-3.5 py-1">
            {INTRO_CHAPTERS.map((ch, idx) => {
              const isActive = hasStarted && effectiveChapterIdx === idx;
              return (
                <div
                  key={ch.index}
                  className={`py-2.5 flex items-start justify-between gap-2.5 transition-colors ${
                    isActive ? 'bg-white/90 -mx-2 px-2 rounded-xl' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleJumpToChapter(ch.startSec)}
                    className="flex-1 min-w-0 min-h-[44px] text-left flex items-start gap-2.5 group"
                  >
                    <span
                      className={`font-mono-num text-xs font-semibold pt-0.5 shrink-0 ${
                        isActive ? 'text-[#8C3B4A]' : 'text-[#686259] group-hover:text-[#8C3B4A]'
                      }`}
                    >
                      {ch.timestamp}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-semibold leading-snug ${
                          isActive ? 'text-[#8C3B4A]' : 'text-[#1F1D1A] group-hover:text-[#8C3B4A]'
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="text-xs text-[#686259] leading-relaxed mt-0.5">
                        {ch.description}
                      </p>
                    </div>
                  </button>

                  {ch.targetScreen && onNavigateScreen && (
                    <button
                      type="button"
                      onClick={() => onNavigateScreen(ch.targetScreen!)}
                      className="min-h-[40px] px-2.5 rounded-lg text-xs font-medium text-[#8C3B4A] hover:bg-[#8C3B4A]/10 transition-colors whitespace-nowrap shrink-0 self-center"
                    >
                      {ch.targetLabel}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export const IntroVideoModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto bg-white border border-[#E6E1D8] rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#8C3B4A]">
              Introductievideo · <span className="font-mono-num">00:30</span> · Nederlands
            </p>
            <h3 id="intro-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1F1D1A]">
              Zo werkt Mama&apos;s Stem
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Sluit introductievideo"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-[#686259] hover:text-[#1F1D1A] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="aspect-video w-full rounded-2xl overflow-hidden bg-[#1F1D1A] border border-[#E6E1D8]">
          <video
            src="/intro-nl.mp4"
            poster="/src/assets/images/cartoon_family_backdrop_1797022559499.jpg"
            controls
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          >
            Je browser ondersteunt geen HTML5-video.
          </video>
        </div>

        <p className="text-xs sm:text-sm text-[#686259] leading-relaxed">
          In 30 seconden zie je hoe je 98 levensvragen opneemt, pauzeert en hervat, foto&apos;s en transcripties toevoegt, alles als familiepodcast beluistert en exporteert naar PDF-boek, MP3 of MP4 — ook offline.
        </p>
      </div>
    </div>
  );
};
