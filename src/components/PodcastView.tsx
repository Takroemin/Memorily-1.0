import React from 'react';
import {
  Heart,
  Headphones,
  Pause,
  Play,
  Radio,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { CATEGORIES, getCategoryById, getQuestionById } from '../data/questions';
import { useArchive } from '../context/ArchiveContext';
import { usePlayer } from '../context/PlayerContext';
import { assetUrl } from '../lib/apiUrl';

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface PodcastHomeProps {
  onOpenPlayer: () => void;
  onStartRecordingPrompt: () => void;
  onOpenExport: () => void;
}

export const PodcastHome: React.FC<PodcastHomeProps> = ({
  onOpenPlayer,
  onStartRecordingPrompt,
  onOpenExport,
}) => {
  const { recordings, profile } = useArchive();
  const { playQueue, playListenToMom, playMemoryRadio, currentTrack, isPlaying } = usePlayer();

  const totalDurationSec = recordings.reduce((acc, r) => acc + (r.durationSec || 0), 0);

  return (
    <div className="space-y-8">
      {/* Hoofdkaart: Luister naar Mama */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1F1D1A] text-[#FAF8F5] border border-[#322E29]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#E3B8BF]">
                Privé-familiepodcast · {recordings.length} {recordings.length === 1 ? 'verhaal' : 'verhalen'} · {Math.max(1, Math.round(totalDurationSec / 60))} min totaal
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
                Het leven van {profile.motherName} in eigen stem
              </h2>
              <p className="text-sm sm:text-base text-[#D6CFC7] leading-relaxed max-w-xl">
                Druk op afspelen om dit levensverhaal achter elkaar als een privé-podcast te beluisteren, of zet Herinneringsradio aan voor willekeurige verhalen.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <button
                onClick={() => {
                  if (recordings.length === 0) {
                    onStartRecordingPrompt();
                    return;
                  }
                  void playListenToMom().then(onOpenPlayer);
                }}
                className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#8C3B4A] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#9E4455] transition-colors whitespace-nowrap shrink-0"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>
                  {recordings.length === 0
                    ? 'Eerste verhaal opnemen'
                    : profile.lastRecordingId
                      ? `Verder luisteren naar ${profile.motherName}`
                      : `Luister naar ${profile.motherName}`}
                </span>
              </button>

              {recordings.length > 0 && (
                <>
                  <button
                    onClick={() => void playMemoryRadio().then(onOpenPlayer)}
                    className="w-full sm:w-auto min-h-[48px] px-5 rounded-xl bg-white/10 text-[#FAF8F5] border border-white/15 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Radio className="w-4 h-4" />
                    <span>Herinneringsradio</span>
                  </button>

                  <button
                    onClick={onOpenExport}
                    className="w-full sm:w-auto min-h-[48px] px-5 rounded-xl bg-white/10 text-[#FAF8F5] border border-white/15 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>MP3 / MP4 delen</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full">
            <img
              src={assetUrl('/src/assets/images/cartoon_family_backdrop_1797022559499.jpg')}
              alt="Cartoon illustratie van het gezin samen"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[50%_25%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#1F1D1A] via-[#1F1D1A]/30 to-transparent" />
          </div>
        </div>
      </div>

      {/* Automatische afleveringen */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-2">
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1A]">Podcastafleveringen</h3>
          <span className="text-xs text-[#686259]">Automatisch samengesteld uit de antwoorden</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORIES.map((cat) => {
            const epTracks = recordings
              .filter((r) => getCategoryById(r.categoryId).id === cat.id)
              .sort((a, b) => a.questionId - b.questionId || a.createdAtMs - b.createdAtMs);
            const epSec = epTracks.reduce((acc, r) => acc + r.durationSec, 0);
            const isCurrentEpisode = currentTrack && getCategoryById(currentTrack.categoryId).id === cat.id;

            return (
              <div
                key={cat.id}
                className="bg-white border border-[#E6E1D8] rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#F2EFE9] relative">
                    <img
                      src={cat.coverImage}
                      alt={cat.episodeTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[50%_22%]"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <p className="text-xs text-[#686259]">
                      Aflevering {cat.episodeNumber} · {epTracks.length} {epTracks.length === 1 ? 'opname' : 'opnames'} · {formatSec(epSec)}
                    </p>
                    <h4 className="font-display text-lg font-semibold text-[#1F1D1A]">{cat.title}</h4>
                    <p className="text-sm text-[#686259] leading-relaxed">{cat.subtitle}</p>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    disabled={epTracks.length === 0}
                    onClick={() => void playQueue(epTracks, 0, 0, false).then(onOpenPlayer)}
                    className="w-full min-h-[44px] rounded-xl bg-[#FAF8F5] border border-[#E6E1D8] text-sm font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-2 hover:bg-[#F2EFE9] disabled:opacity-45 transition-colors"
                  >
                    {isCurrentEpisode && isPlaying ? (
                      <>
                        <Volume2 className="w-4 h-4 text-[#8C3B4A]" />
                        <span>Speelt nu</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 text-[#8C3B4A]" />
                        <span>{epTracks.length > 0 ? 'Aflevering afspelen' : 'Nog geen opnames'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface PodcastPlayerViewProps {
  onBack: () => void;
}

export const PodcastPlayerView: React.FC<PodcastPlayerViewProps> = ({ onBack }) => {
  const { recordings, profile, toggleFavoriteRecording } = useArchive();
  const {
    queue,
    currentIndex,
    currentTrack,
    isPlaying,
    isShuffle,
    playbackRate,
    currentTime,
    duration,
    audioError,
    playListenToMom,
    playQueue,
    togglePlayPause,
    playNext,
    playPrev,
    seekTo,
    setPlaybackRate,
    toggleShuffle,
  } = usePlayer();

  const liveTrack = currentTrack
    ? recordings.find((r) => r.id === currentTrack.id) ?? currentTrack
    : null;
  const cat = liveTrack ? getCategoryById(liveTrack.categoryId) : CATEGORIES[0];
  const question = liveTrack ? getQuestionById(liveTrack.questionId) : undefined;

  if (!liveTrack) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-[#E6E1D8] rounded-3xl p-8 text-center space-y-4">
        <Headphones className="w-10 h-10 text-[#8C3B4A] mx-auto" />
        <h2 className="font-display text-2xl font-semibold text-[#1F1D1A]">Luister naar {profile.motherName}</h2>
        <p className="text-sm text-[#686259]">
          {recordings.length === 0
            ? 'Neem minstens één levensvraag op om je familiepodcast te starten.'
            : 'Tik hieronder om de opgenomen verhalen te beluisteren.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {recordings.length > 0 && (
            <button
              onClick={() => void playListenToMom()}
              className="min-h-[44px] px-6 rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
            >
              Podcast starten
            </button>
          )}
          <button
            onClick={onBack}
            className="min-h-[44px] px-5 rounded-xl border border-[#E6E1D8] text-sm font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] transition-colors"
          >
            Terug naar podcast
          </button>
        </div>
      </div>
    );
  }

  const maxSec = Math.max(duration || liveTrack.durationSec || 1, 1);
  const speeds = [0.75, 1, 1.25, 1.5];

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pb-8">
      {/* Speler */}
      <div className="lg:col-span-7 bg-white border border-[#E6E1D8] rounded-3xl p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="aspect-[16/10] sm:aspect-[4/3] max-h-52 sm:max-h-none w-full rounded-2xl overflow-hidden bg-[#F2EFE9]">
          <img
            src={cat.coverImage}
            alt={cat.episodeTitle}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_22%]"
          />
        </div>

        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-[#686259]">
              {cat.episodeTitle} · Vraag {liveTrack.questionId}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1D1A] leading-snug">
              {liveTrack.title}
            </h2>
            {question && (
              <p className="text-sm text-[#686259] line-clamp-2 sm:line-clamp-none">{question.prompt}</p>
            )}
          </div>

          <button
            onClick={() => void toggleFavoriteRecording(liveTrack.id)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6E1D8] hover:bg-[#FAF8F5] transition-colors shrink-0"
            aria-label={liveTrack.isFavorite ? 'Verwijder favoriet' : 'Markeer als favoriet'}
          >
            <Heart
              className={`w-5 h-5 ${liveTrack.isFavorite ? 'fill-[#8C3B4A] text-[#8C3B4A]' : 'text-[#686259]'}`}
            />
          </button>
        </div>

        {audioError && (
          <div className="rounded-xl bg-[#8C3B4A]/10 p-3 text-xs text-[#8C3B4A]">
            {audioError}
          </div>
        )}

        {/* Voortgangsbalk */}
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={maxSec}
            value={Math.min(currentTime, maxSec)}
            onChange={(e) => seekTo(Number(e.target.value))}
            className="w-full accent-[#8C3B4A] cursor-pointer"
            aria-label="Audiovoortgang"
          />
          <div className="flex items-center justify-between text-xs font-mono-num text-[#686259]">
            <span>{formatSec(currentTime)}</span>
            <span>{formatSec(maxSec)}</span>
          </div>
        </div>

        {/* Bedieningsknoppen */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={toggleShuffle}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              isShuffle ? 'bg-[#8C3B4A]/10 text-[#8C3B4A]' : 'text-[#686259] hover:bg-[#FAF8F5]'
            }`}
            aria-label="Herinneringsradio shuffle wisselen"
            title="Herinneringsradio Shuffle"
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => void playPrev()}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full border border-[#E6E1D8] text-[#1F1D1A] hover:bg-[#FAF8F5] transition-colors"
              aria-label="Vorig verhaal"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={() => void togglePlayPause()}
              className="w-16 h-16 rounded-full bg-[#8C3B4A] text-white flex items-center justify-center shadow-md hover:bg-[#76303D] active:scale-95 transition-all"
              aria-label={isPlaying ? 'Pauzeren' : 'Afspelen'}
            >
              {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-0.5" />}
            </button>

            <button
              onClick={() => void playNext()}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full border border-[#E6E1D8] text-[#1F1D1A] hover:bg-[#FAF8F5] transition-colors"
              aria-label="Volgend verhaal"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => {
              const idx = speeds.indexOf(playbackRate);
              setPlaybackRate(speeds[(idx + 1) % speeds.length]);
            }}
            className="min-h-[44px] px-3 rounded-xl border border-[#E6E1D8] font-mono-num text-xs font-medium text-[#1F1D1A] hover:bg-[#FAF8F5] transition-colors"
            aria-label="Afspeelsnelheid wijzigen"
          >
            {playbackRate}×
          </button>
        </div>
      </div>

      {/* Transcriptie & Wachtrij */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white border border-[#E6E1D8] rounded-3xl p-6 space-y-3">
          <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">Transcriptie van dit verhaal</h3>
          {liveTrack.transcript ? (
            <p className="text-sm text-[#3F3A34] leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto">
              {liveTrack.transcript}
            </p>
          ) : (
            <p className="text-sm text-[#686259]">
              {liveTrack.transcriptStatus === 'transcribing'
                ? 'De opname wordt nu getranscribeerd...'
                : 'Nog geen transcriptie opgeslagen. Open Transcripties om deze herinnering om te zetten of zelf te schrijven.'}
            </p>
          )}
        </div>

        <div className="bg-white border border-[#E6E1D8] rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#1F1D1A]">
              {isShuffle ? 'Herinneringsradio-wachtrij' : 'Hierna in wachtrij'}
            </h3>
            <span className="text-xs font-mono-num text-[#686259]">
              {currentIndex + 1} / {queue.length}
            </span>
          </div>

          <div className="divide-y divide-[#F2EFE9] max-h-72 overflow-y-auto">
            {queue.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => void playQueue(queue, idx, 0, false)}
                className={`w-full min-h-[48px] py-2.5 px-2 text-left flex items-center justify-between gap-3 rounded-xl transition-colors ${
                  idx === currentIndex ? 'bg-[#8C3B4A]/10' : 'hover:bg-[#FAF8F5]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium line-clamp-2 break-words ${idx === currentIndex ? 'text-[#8C3B4A]' : 'text-[#1F1D1A]'}`}>
                    {item.title}
                  </p>
                  <p className="text-xs text-[#686259] truncate">
                    V{item.questionId} · {getCategoryById(item.categoryId).title}
                  </p>
                </div>
                <span className="text-xs font-mono-num text-[#686259] shrink-0">
                  {formatSec(item.durationSec)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
