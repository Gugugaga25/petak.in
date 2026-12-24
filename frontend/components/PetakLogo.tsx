import React from 'react';

interface PetakLogoProps {
  iconClassName?: string;
  textClassName?: string;
  className?: string;
}

export default function PetakLogo({
  iconClassName = 'h-6 w-auto',
  textClassName = 'text-base',
  className = '',
}: PetakLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src="/logo%20petak.in.svg"
        alt=""
        aria-hidden="true"
        className={`shrink-0 object-contain ${iconClassName}`}
      />
      <span className="sr-only">Petak.in</span>
      <span
        aria-hidden="true"
        className={`inline-flex items-baseline font-bold leading-none tracking-tight text-[#31590B] select-none ${textClassName}`}
      >
        <span>Petak</span>
        <span className="inline-block w-[0.21em] h-[0.21em] rounded-full bg-[#E19F15] mx-[0.04em]" />
        <span className="relative inline-block">
          ı
          <span className="absolute left-1/2 -translate-x-1/2 top-[0.08em] w-[0.21em] h-[0.21em] rounded-full bg-[#E19F15]" />
        </span>
        <span>n</span>
      </span>
    </span>
  );
}
