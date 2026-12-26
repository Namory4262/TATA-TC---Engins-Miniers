import { QRCodeSVG } from 'qrcode.react';
import { Printer, X } from 'lucide-react';
import { TYPE_ENGIN_LABELS, type Engin } from '../../types/domain';
import { BrandLogo } from '../ui/BrandLogo';

interface QrLabelModalProps {
  engin: Engin | null;
  customLogoUrl?: string | null;
  onClose: () => void;
}

export function QrLabelModal({ engin, customLogoUrl, onClose }: QrLabelModalProps) {
  if (!engin) return null;

  const scanUrl = `${window.location.origin}/scan/${engin.qrToken}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-[#D8DEE6]">
        <div className="no-print flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
          <h2 className="text-base font-bold text-[#111827]">Étiquette QR code à imprimer</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="qr-print-sheet mt-5 rounded-xl border-2 border-[#111827] bg-white p-6 text-center">
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <BrandLogo customLogoUrl={customLogoUrl} sizeClass="h-10 w-10" roundedClass="rounded-full" />
            <div className="text-xs font-bold tracking-widest text-[#0B3B8C]">TATA TC · STTMS-SARL</div>
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#111827] tabular-nums">{engin.numero}</div>
          <div className="mt-0.5 text-sm font-medium text-[#374151]">
            {TYPE_ENGIN_LABELS[engin.type]} · {engin.marque} {engin.modele}
          </div>

          <div className="my-5 flex justify-center">
            <div className="rounded-xl border border-[#D8DEE6] bg-white p-3">
              <QRCodeSVG value={scanUrl} size={184} level="H" includeMargin={false} />
            </div>
          </div>

          <div className="text-xs text-[#4B5563]">
            Scannez ce code pour ouvrir la fiche, consulter l'historique ou déclarer une panne.
          </div>
          <div className="mt-2 font-mono text-[11px] text-[#6B7280] break-all">
            {engin.immatriculation || engin.numeroChassis || engin.qrToken.slice(0, 18)}
          </div>
        </div>

        <div className="no-print mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 text-sm font-semibold text-white hover:bg-[#92400E]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimer l'étiquette
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-[#D8DEE6] bg-white px-5 text-sm font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
