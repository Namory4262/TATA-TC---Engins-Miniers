import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../lib/pwa';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#111827] text-xs font-semibold text-white transition hover:bg-[#1F2937] active:scale-[0.98] whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-2' : 'px-4 py-2'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Installer</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#D8DEE6] bg-white px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] whitespace-nowrap shrink-0"
        >
          <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Installer</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-[#D8DEE6]">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-bold text-[#111827]">Installer TATA TC sur iPhone</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#374151]">
                <li>1. Appuyez sur le bouton <strong>Partager</strong> en bas de Safari.</li>
                <li>2. Faites défiler puis choisissez <strong>Sur l'écran d'accueil</strong>.</li>
                <li>3. Validez en appuyant sur <strong>Ajouter</strong>.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 h-12 w-full rounded-xl bg-[#111827] text-sm font-semibold text-white hover:bg-[#1F2937]"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
