import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { assetUrl } from '../lib/apiUrl';

const REQUIRED_ACCESS_CODE = '10081907';

export const AccessCodeView: React.FC<{
  onSuccess: () => void;
}> = ({ onSuccess }) => {
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, REQUIRED_ACCESS_CODE.length);
    setCode(digitsOnly);
    if (error) setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code !== REQUIRED_ACCESS_CODE) {
      setError('Onjuiste code. Controleer de cijfers en probeer het opnieuw.');
      return;
    }
    setError(null);
    onSuccess();
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#FAF8F5] text-[#1F1D1A] flex items-center justify-center p-4 py-8 sm:p-8 overflow-x-clip overflow-y-auto">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={assetUrl('/src/assets/images/cartoon_family_backdrop_1797022559499.jpg')}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-[50%_25%]"
        />
        <div className="absolute inset-0 bg-[#FAF8F5]/86 backdrop-blur-[2px]" />
      </div>

      <main className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md border border-[#E6E1D8] rounded-3xl p-6 sm:p-8 shadow-xl shadow-[#1F1D1A]/10 space-y-6">
        <div className="flex items-center gap-3.5">
          <img
            src={assetUrl('/assets/aistudio/image_e795d53c_cd0f21d4.jpg')}
            alt="Woentify"
            className="w-12 h-12 rounded-2xl object-cover border border-[#E6E1D8] shadow-xs shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#8C3B4A]">Woentify</p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1D1A] leading-tight break-words">
              Voer de code in
            </h1>
          </div>
        </div>

        <p className="text-sm text-[#686259] leading-relaxed">
          Voer de 8-cijferige toegangscode in om door te gaan naar het aanmeldscherm.
        </p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 px-3.5 py-2.5 text-sm text-[#9E2A2B]"
            >
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="woentify-access-code"
              className="flex items-center gap-1.5 text-xs font-medium text-[#686259]"
            >
              <LockKeyhole className="w-3.5 h-3.5 text-[#8C3B4A]" aria-hidden="true" />
              <span>Toegangscode</span>
            </label>

            <div className="relative flex items-center">
              <input
                id="woentify-access-code"
                type={showCode ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                autoFocus
                maxLength={REQUIRED_ACCESS_CODE.length}
                value={code}
                onChange={(e) => handleChange(e.target.value)}
                aria-invalid={Boolean(error)}
                className="w-full min-h-[54px] pl-4 pr-12 rounded-2xl bg-[#FAF8F5] border border-[#E6E1D8] text-xl sm:text-2xl font-mono-num tracking-[0.28em] text-[#1F1D1A] focus:outline-none focus:border-[#8C3B4A] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowCode((prev) => !prev)}
                aria-label={showCode ? 'Verberg code' : 'Toon code'}
                className="absolute right-1.5 min-h-[44px] min-w-[44px] rounded-xl text-[#686259] hover:text-[#1F1D1A] hover:bg-[#EFEAE2]/70 flex items-center justify-center transition-colors"
              >
                {showCode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: REQUIRED_ACCESS_CODE.length }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 w-4 rounded-full transition-colors ${
                      idx < code.length ? 'bg-[#8C3B4A]' : 'bg-[#E6E1D8]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-mono-num text-[#686259]">
                {code.length}/{REQUIRED_ACCESS_CODE.length}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={code.length === 0}
            className="w-full min-h-[48px] px-5 rounded-xl bg-[#8C3B4A] hover:bg-[#76303D] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
          >
            <span>Doorgaan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </main>
    </div>
  );
};
