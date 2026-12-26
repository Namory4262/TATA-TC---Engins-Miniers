import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Search, X } from 'lucide-react';
import { TYPE_ENGIN_LABELS, type Engin } from '../../types/domain';

interface QrScannerModalProps {
  open: boolean;
  engins: Engin[];
  onClose: () => void;
  onSelectToken: (qrToken: string) => void;
}

function extractToken(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/scan\/([a-zA-Z0-9-]+)/);
  if (match?.[1]) return match[1];
  return trimmed;
}

export function QrScannerModal({ open, engins, onClose, onSelectToken }: QrScannerModalProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const regionId = 'tata-tc-qr-reader';

    const startScanner = async () => {
      try {
        setCameraError(null);
        const qr = new Html5Qrcode(regionId);
        scannerRef.current = qr;
        await qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            if (cancelled) return;
            const token = extractToken(decodedText);
            void qr.stop().catch(() => {});
            onSelectToken(token);
          },
          () => {}
        );
        if (!cancelled) setActive(true);
      } catch {
        if (!cancelled) {
          setCameraError(
            'Caméra indisponible ou permission refusée. Utilisez la sélection rapide ci-dessous ou saisissez le code.'
          );
          setActive(false);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void startScanner();
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      const qr = scannerRef.current;
      scannerRef.current = null;
      if (qr) {
        void qr.stop().catch(() => {});
      }
      setActive(false);
    };
  }, [open, onSelectToken]);

  if (!open) return null;

  const matchingEngins = engins.filter((e) => {
    const q = manualInput.trim().toLowerCase();
    if (!q) return true;
    return (
      e.numero.toLowerCase().includes(q) ||
      e.marque.toLowerCase().includes(q) ||
      e.modele.toLowerCase().includes(q) ||
      e.qrToken.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 border border-[#D8DEE6]">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E5E7EB]">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Scanner un QR code engin</h2>
            <p className="text-xs text-[#4B5563]">Pointez la caméra vers l'étiquette fixée sur l'engin.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le scanner"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#374151] hover:bg-[#F3F4F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4">
          <div className="relative overflow-hidden rounded-xl bg-[#111827] min-h-[220px] flex items-center justify-center">
            <div id="tata-tc-qr-reader" className="w-full" />
            {!active && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white text-xs">
                <Camera className="h-7 w-7 text-[#D97706]" />
                <span>Activation de la caméra...</span>
              </div>
            )}
          </div>
          {cameraError && (
            <p className="mt-2 rounded-lg bg-[#FEF3C7] px-3 py-2 text-xs font-medium text-[#92400E]">
              {cameraError}
            </p>
          )}
        </div>

        <div className="mt-5">
          <label className="block text-xs font-semibold text-[#374151] mb-1.5">
            Ou rechercher / simuler un scan manuellement
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280]" aria-hidden="true" />
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Numéro engin (ex. TTC-CAM-01) ou code QR..."
              className="h-12 w-full rounded-xl border border-[#D8DEE6] bg-[#F9FAFB] pl-9 pr-3 text-sm text-[#111827] focus:border-[#B45309] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-3 max-h-52 divide-y divide-[#E5E7EB] overflow-y-auto rounded-xl border border-[#E5E7EB]">
            {matchingEngins.map((engin) => (
              <button
                key={engin.id}
                type="button"
                onClick={() => onSelectToken(engin.qrToken)}
                className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#F9FAFB]"
              >
                <div>
                  <div className="font-mono text-sm font-bold text-[#111827] tabular-nums">{engin.numero}</div>
                  <div className="text-xs text-[#4B5563]">
                    {TYPE_ENGIN_LABELS[engin.type]} · {engin.marque} {engin.modele}
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#B45309] whitespace-nowrap">Ouvrir</span>
              </button>
            ))}
            {matchingEngins.length === 0 && (
              <div className="p-4 text-center text-xs text-[#6B7280]">Aucun engin correspondant.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
