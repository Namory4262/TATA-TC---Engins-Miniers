import { useState } from 'react';
import { Car, Hammer, HardHat, Truck } from 'lucide-react';
import { TYPE_ENGIN_LABELS, type TypeEngin } from '../../types/domain';

interface EnginPhotoProps {
  src?: string;
  alt: string;
  type: TypeEngin;
  numero: string;
  className?: string;
}

export function EnginPhoto({ src, alt, type, numero, className = 'aspect-[4/3] w-full' }: EnginPhotoProps) {
  const [failed, setFailed] = useState(false);

  const validSrc = src && !failed && (src.startsWith('/') || src.startsWith('data:image/') || src.startsWith('https://'));

  if (validSrc) {
    return (
      <div className={`overflow-hidden bg-[#E5E7EB] ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const Icon =
    type === 'vehicule_leger'
      ? Car
      : type === 'compacteur' || type === 'bulldozer'
        ? Hammer
        : type === 'camion'
          ? Truck
          : HardHat;

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1F2937] to-[#111827] text-white ${className}`}
      role="img"
      aria-label={alt}
    >
      <Icon className="h-9 w-9 text-[#D97706]" aria-hidden="true" />
      <div className="text-center px-3">
        <div className="font-mono text-xs font-semibold tracking-wide text-white tabular-nums">{numero}</div>
        <div className="text-[11px] text-[#D1D5DB]">{TYPE_ENGIN_LABELS[type]}</div>
      </div>
    </div>
  );
}
