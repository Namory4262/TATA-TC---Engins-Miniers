import { useState } from 'react';

export const DEFAULT_LOGO_SRC = '/assets/aistudio/LOGO_TTC_1342dfd3.jpg';

interface BrandLogoProps {
  customLogoUrl?: string | null;
  sizeClass?: string;
  roundedClass?: string;
  alt?: string;
}

export function BrandLogo({
  customLogoUrl,
  sizeClass = 'h-10 w-10',
  roundedClass = 'rounded-full',
  alt = 'Logo officiel TATA TC – STTMS-SARL',
}: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const src = customLogoUrl && !failed ? customLogoUrl : DEFAULT_LOGO_SRC;

  return (
    <div
      className={`overflow-hidden bg-white border border-[#D8DEE6] shrink-0 flex items-center justify-center ${sizeClass} ${roundedClass}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => {
          if (customLogoUrl && !failed) setFailed(true);
        }}
        className="h-full w-full object-contain p-0.5"
      />
    </div>
  );
}
