import React, { useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw, ShieldAlert, X } from 'lucide-react';

interface RestartConfirmModalProps {
  open: boolean;
  recordingCount: number;
  photoCount: number;
  onClose: () => void;
  onConfirmReset: () => Promise<void>;
}

export const RestartConfirmModal: React.FC<RestartConfirmModalProps> = ({
  open,
  recordingCount,
  photoCount,
  onClose,
  onConfirmReset,
}) => {
  const [step, setStep] = useState<'warning' | 'confirm'>('warning');
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep('warning');
      setAcknowledged(false);
      setBusy(false);
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleFinalConfirm = async () => {
    if (!acknowledged || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirmReset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Opnieuw starten is mislukt. Probeer het opnieuw.');
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restart-modal-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white border border-[#E6E1D8] rounded-3xl p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#9E2A2B]/10 text-[#9E2A2B] flex items-center justify-center shrink-0">
              {step === 'warning' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-[#9E2A2B]">
                Stap {step === 'warning' ? '1 van 2' : '2 van 2'} · Restart
              </p>
              <h3
                id="restart-modal-title"
                className="font-display text-xl font-semibold text-[#1F1D1A]"
              >
                {step === 'warning' ? 'Terug naar startscherm?' : 'Bevestig wissen & herstart'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Sluiten"
            className="min-h-[36px] min-w-[36px] rounded-xl text-[#686259] hover:text-[#1F1D1A] hover:bg-[#FAF8F5] flex items-center justify-center disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === 'warning' ? (
          <>
            <div className="rounded-2xl bg-[#9E2A2B]/6 border border-[#9E2A2B]/20 p-4 space-y-2">
              <p className="text-sm font-medium text-[#1F1D1A] leading-relaxed">
                Let op: als je op <strong>Ja</strong> klikt, worden <strong>alle opnames definitief gewist</strong> en keer je terug naar het startscherm om helemaal opnieuw te beginnen.
              </p>
              <p className="text-xs font-mono-num text-[#686259]">
                Wordt gewist: {recordingCount} {recordingCount === 1 ? 'opname' : 'opnames'} ·{' '}
                {photoCount} {photoCount === 1 ? 'foto' : "foto's"} · alle transcripties en profielgegevens
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-sm font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] transition-colors"
              >
                Nee, annuleren
              </button>
              <button
                type="button"
                onClick={() => setStep('confirm')}
                className="min-h-[46px] px-4 rounded-xl bg-[#9E2A2B] text-white text-sm font-semibold hover:bg-[#822122] transition-colors"
              >
                Ja
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl bg-[#9E2A2B]/8 border border-[#9E2A2B]/25 p-4 space-y-2">
              <p className="text-sm text-[#1F1D1A] leading-relaxed">
                Bevestig dat je <strong>alle {recordingCount} {recordingCount === 1 ? 'opname' : 'opnames'}</strong> en alle opgeslagen herinneringen permanent wilt verwijderen. Dit kan niet ongedaan worden gemaakt.
              </p>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-[#E6E1D8] bg-[#FAF8F5] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={acknowledged}
                disabled={busy}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 w-5 h-5 accent-[#9E2A2B] rounded shrink-0"
              />
              <span className="text-sm font-medium text-[#1F1D1A] leading-snug">
                Ja, ik bevestig dat alle opnames definitief gewist worden en ik opnieuw wil starten.
              </span>
            </label>

            {error && (
              <div className="rounded-xl bg-[#9E2A2B]/10 border border-[#9E2A2B]/25 px-3.5 py-2.5 text-xs text-[#9E2A2B]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setAcknowledged(false);
                  setStep('warning');
                }}
                className="min-h-[46px] px-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-sm font-medium text-[#1F1D1A] hover:bg-[#F2EFE9] disabled:opacity-40 transition-colors"
              >
                Terug
              </button>
              <button
                type="button"
                disabled={!acknowledged || busy}
                onClick={() => void handleFinalConfirm()}
                className="min-h-[46px] px-4 rounded-xl bg-[#9E2A2B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#822122] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{busy ? 'Alles wissen...' : 'Bevestig & restart'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
