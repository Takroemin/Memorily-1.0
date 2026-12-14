import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { getCategoryById, getQuestionById } from '../data/questions';
import { assetUrl } from '../lib/apiUrl';
import { getAudioBlob } from '../lib/localMediaDb';
import { VoiceRecording } from '../types';
import { useArchive } from './ArchiveContext';

interface PlayerContextValue {
  queue: VoiceRecording[];
  currentIndex: number;
  currentTrack: VoiceRecording | null;
  isPlaying: boolean;
  isShuffle: boolean;
  playbackRate: number;
  currentTime: number;
  duration: number;
  audioError: string | null;
  playQueue: (tracks: VoiceRecording[], startIndex?: number, startAtSec?: number, shuffle?: boolean) => Promise<void>;
  playListenToMom: () => Promise<void>;
  playMemoryRadio: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrev: () => Promise<void>;
  seekTo: (sec: number) => void;
  setPlaybackRate: (rate: number) => void;
  toggleShuffle: () => void;
  stopAndClearPlayer: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { recordings, profile, savePlaybackCursor } = useArchive();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const lastSavedSecRef = useRef<number>(0);

  const [queue, setQueue] = useState<VoiceRecording[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const currentTrack = queue[currentIndex] ?? null;

  // Create singleton audio element
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    return () => {
      audio.pause();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const loadAndPlayIndex = useCallback(
    async (tracks: VoiceRecording[], index: number, startAtSec = 0) => {
      const audio = audioRef.current;
      const track = tracks[index];
      if (!audio || !track) return;

      setAudioError(null);
      try {
        const blob = await getAudioBlob(track.localBlobKey);
        if (!blob) {
          setAudioError('Het audiobestand is lokaal opgeslagen op het apparaat waarmee het is opgenomen.');
          setIsPlaying(false);
          return;
        }

        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;

        audio.src = url;
        audio.playbackRate = playbackRate;
        audio.currentTime = startAtSec;
        setCurrentTime(startAtSec);
        setDuration(track.durationSec || 0);

        await audio.play();
        setIsPlaying(true);
        void savePlaybackCursor(track.id, startAtSec);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Kan audio niet afspelen.';
        setAudioError(msg);
        setIsPlaying(false);
      }
    },
    [playbackRate, savePlaybackCursor],
  );

  const playQueue = useCallback(
    async (tracks: VoiceRecording[], startIndex = 0, startAtSec = 0, shuffle = false) => {
      if (tracks.length === 0) return;
      const ordered = shuffle ? shuffleArray(tracks) : [...tracks];
      const idx = shuffle ? 0 : Math.max(0, Math.min(startIndex, ordered.length - 1));
      setIsShuffle(shuffle);
      setQueue(ordered);
      setCurrentIndex(idx);
      await loadAndPlayIndex(ordered, idx, startAtSec);
    },
    [loadAndPlayIndex],
  );

  const playListenToMom = useCallback(async () => {
    if (recordings.length === 0) return;
    const chronological = [...recordings].sort((a, b) => a.questionId - b.questionId || a.createdAtMs - b.createdAtMs);
    const resumeIdx = profile.lastRecordingId
      ? chronological.findIndex((r) => r.id === profile.lastRecordingId)
      : -1;
    const startIdx = resumeIdx >= 0 ? resumeIdx : 0;
    const startSec = resumeIdx >= 0 ? profile.lastPositionSec : 0;
    await playQueue(chronological, startIdx, startSec, false);
  }, [playQueue, profile.lastPositionSec, profile.lastRecordingId, recordings]);

  const playMemoryRadio = useCallback(async () => {
    if (recordings.length === 0) return;
    await playQueue(recordings, 0, 0, true);
  }, [playQueue, recordings]);

  const togglePlayPause = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!currentTrack) {
      await playListenToMom();
      return;
    }
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      void savePlaybackCursor(currentTrack.id, audio.currentTime);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        setAudioError(err instanceof Error ? err.message : 'Afspelen geblokkeerd.');
      }
    }
  }, [currentTrack, isPlaying, playListenToMom, savePlaybackCursor]);

  const playNext = useCallback(async () => {
    if (queue.length === 0) return;
    const nextIdx = (currentIndex + 1) % queue.length;
    setCurrentIndex(nextIdx);
    await loadAndPlayIndex(queue, nextIdx, 0);
  }, [currentIndex, loadAndPlayIndex, queue]);

  const playPrev = useCallback(async () => {
    const audio = audioRef.current;
    if (queue.length === 0) return;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    setCurrentIndex(prevIdx);
    await loadAndPlayIndex(queue, prevIdx, 0);
  }, [currentIndex, loadAndPlayIndex, queue]);

  const seekTo = useCallback((sec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, sec);
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    setPlaybackRateState(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffle((prev) => {
      const next = !prev;
      if (next && queue.length > 1 && currentTrack) {
        const rest = shuffleArray(queue.filter((t) => t.id !== currentTrack.id));
        setQueue([currentTrack, ...rest]);
        setCurrentIndex(0);
      }
      return next;
    });
  }, [currentTrack, queue]);

  const stopAndClearPlayer = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setQueue([]);
    setCurrentIndex(0);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  }, []);

  // Audio events & Media Session API (Android lock-screen & background controls)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
      if (currentTrack && Math.abs(audio.currentTime - lastSavedSecRef.current) >= 4) {
        lastSavedSecRef.current = audio.currentTime;
        void savePlaybackCursor(currentTrack.id, audio.currentTime);
      }
    };

    const onEnded = () => {
      if (queue.length > 1 && currentIndex < queue.length - 1) {
        void playNext();
      } else {
        setIsPlaying(false);
      }
    };

    const onLoadedMetadata = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
    };
  }, [currentIndex, currentTrack, playNext, queue.length, savePlaybackCursor]);

  useEffect(() => {
    if (!currentTrack || !('mediaSession' in navigator)) return;
    const cat = getCategoryById(currentTrack.categoryId);
    const q = getQuestionById(currentTrack.questionId);

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: profile.motherName || 'Verteller',
      album: `${cat.episodeTitle}${q ? ` · V${q.id}` : ''}`,
      artwork: [
        { src: assetUrl('/pwa-192x192.png'), sizes: '192x192', type: 'image/png' },
        { src: assetUrl('/pwa-512x512.png'), sizes: '512x512', type: 'image/png' },
      ],
    });

    navigator.mediaSession.setActionHandler('play', () => void togglePlayPause());
    navigator.mediaSession.setActionHandler('pause', () => void togglePlayPause());
    navigator.mediaSession.setActionHandler('previoustrack', () => void playPrev());
    navigator.mediaSession.setActionHandler('nexttrack', () => void playNext());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        seekTo(details.seekTime);
      }
    });
  }, [currentTrack, playNext, playPrev, profile.motherName, seekTo, togglePlayPause]);

  return (
    <PlayerContext.Provider
      value={{
        queue,
        currentIndex,
        currentTrack,
        isPlaying,
        isShuffle,
        playbackRate,
        currentTime,
        duration,
        audioError,
        playQueue,
        playListenToMom,
        playMemoryRadio,
        togglePlayPause,
        playNext,
        playPrev,
        seekTo,
        setPlaybackRate,
        toggleShuffle,
        stopAndClearPlayer,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
