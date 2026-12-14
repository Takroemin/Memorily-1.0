import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Play, RotateCcw, Volume2, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext';
import { assetUrl } from '../lib/apiUrl';

export const IntroVideoSection: React.FC = () => {
  const { isPlaying: isPodcastPlaying, togglePlayPause } = usePlayer();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [collapsed, setCollapsed] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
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

  const handleReplay = () => {
    const el = videoRef.current;
    if (!el) return;
    setHasStarted(true);
    el.currentTime = 0;
    void el.play();
  };

  return (
    <section
      aria-label="Introductievideo"
      className="bg-white/92 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1F1D1A]">
          Introductievideo
        </h3>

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
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#1F1D1A] border border-[#E6E1D8]">
          {videoError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-[#FAF8F5] space-y-2">
              <Volume2 className="w-8 h-8 text-[#E3B8BF]" />
              <p className="text-sm font-medium">
                De introductievideo kon niet worden geladen.
              </p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                src={assetUrl('/intro-nl.mp4')}
                poster={assetUrl('/src/assets/images/cartoon_family_backdrop_1797022559499.jpg')}
                controls
                playsInline
                preload="metadata"
                onPlay={handleVideoPlay}
                onError={() => setVideoError(true)}
                className="w-full h-full object-contain"
              >
                Je browser ondersteunt geen HTML5-video.
              </video>

              {!hasStarted && (
                <button
                  type="button"
                  onClick={handleStartFromOverlay}
                  aria-label="Speel de introductievideo af"
                  className="group absolute inset-0 bg-[#1F1D1A]/35 flex items-center justify-center p-5 text-white transition-colors hover:bg-[#1F1D1A]/45"
                >
                  <span className="w-16 h-16 rounded-full bg-[#8C3B4A] group-hover:bg-[#9E4455] group-active:scale-95 transition-all flex items-center justify-center shadow-lg shadow-black/30">
                    <Play className="w-7 h-7 fill-white text-white ml-0.5" />
                  </span>
                </button>
              )}
            </>
          )}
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
        <div className="flex items-center justify-between gap-3">
          <h3 id="intro-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-[#1F1D1A]">
            Zo werkt Woentify
          </h3>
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
            src={assetUrl('/intro-nl.mp4')}
            poster={assetUrl('/src/assets/images/cartoon_family_backdrop_1797022559499.jpg')}
            controls
            autoPlay
            playsInline
            className="w-full h-full object-contain"
          >
            Je browser ondersteunt geen HTML5-video.
          </video>
        </div>
      </div>
    </div>
  );
};
