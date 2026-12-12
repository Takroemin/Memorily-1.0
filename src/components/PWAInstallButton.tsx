import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={() => void install()}
        className={
          variant === 'full'
            ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#8C3B4A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#76303D] transition-colors whitespace-nowrap shrink-0'
            : 'min-h-[40px] flex items-center gap-1.5 rounded-lg border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4" />
        <span>Installeer Android-app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowGuide(true)}
          className={
            variant === 'full'
              ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] bg-white px-4 py-2.5 text-sm font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] transition-colors whitespace-nowrap shrink-0'
              : 'min-h-[40px] flex items-center gap-1.5 rounded-lg border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="w-4 h-4" />
          <span>App installeren</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 border border-[#E6E1D8] space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">Zet op beginscherm</h3>
              <p className="text-sm text-[#686259] leading-relaxed">
                1. Tik op het pictogram <strong>Deel</strong> in de browserbalk.
                <br />
                2. Scrol omlaag en kies <strong>Zet op beginscherm</strong> om Mama&apos;s Stem als app te gebruiken.
              </p>
              <button
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
              >
                Gereed
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'full') {
    return (
      <>
        <button
          onClick={() => setShowGuide(true)}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] bg-white px-4 py-2.5 text-sm font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4" />
          <span>Installeren op Android</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 border border-[#E6E1D8] space-y-4">
              <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">Installeren op Android</h3>
              <p className="text-sm text-[#686259] leading-relaxed">
                Open het Chrome-menu op Android en tik op <strong>App installeren</strong> of{' '}
                <strong>Toevoegen aan startscherm</strong> om Mama&apos;s Stem schermvullend en offline te gebruiken.
              </p>
              <button
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
              >
                Begrepen
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 border border-[#E6E1D8] space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#1F1D1A]">Installeren op Android</h3>
            <p className="text-sm text-[#686259] leading-relaxed">
              Open het Chrome-menu op Android en tik op <strong>App installeren</strong> of{' '}
              <strong>Toevoegen aan startscherm</strong> om Mama&apos;s Stem schermvullend en offline te gebruiken.
            </p>
            <button
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
            >
              Begrepen
            </button>
          </div>
        </div>
      )}
    </>
  );
};
