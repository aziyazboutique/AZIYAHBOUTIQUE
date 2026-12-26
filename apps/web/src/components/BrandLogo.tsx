import React from 'react';

interface BrandLogoProps {
  variant?: 'horizontal' | 'stacked' | 'monogram';
  tone?: 'dark' | 'light' | 'mono';
  className?: string;
}

export function BrandLogo({
  variant = 'horizontal',
  tone = 'dark',
  className = '',
}: BrandLogoProps) {
  const stroke = tone === 'light' ? '#F8F5F0' : '#1C1C1C';
  const accent = tone === 'mono' ? stroke : '#C6A76B';
  const textMain = tone === 'light' ? 'text-ivory' : 'text-charcoal';
  const textSub = tone === 'mono' ? textMain : 'text-champagne';

  const monogramSvg = (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1.5" y="1.5" width="37" height="37" rx="2" stroke={accent} strokeWidth="1.2" />
      <text
        x="50%"
        y="55%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill={stroke}
        fontFamily="Georgia, serif"
        fontSize="16"
        letterSpacing="1.5"
      >
        BM
      </text>
    </svg>
  );

  if (variant === 'monogram') {
    return <span className={`inline-flex items-center ${className}`}>{monogramSvg}</span>;
  }

  if (variant === 'stacked') {
    return (
      <span className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
        {monogramSvg}
        <span className={`font-serif text-base tracking-[0.16em] uppercase ${textMain}`}>
          Aziyah Boutique
        </span>
        <span className={`text-[10px] tracking-[0.26em] uppercase ${textSub}`}>
          Boutique Moments
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {monogramSvg}
      <span className="flex flex-col leading-none">
        <span className={`font-serif text-lg sm:text-xl tracking-[0.12em] uppercase ${textMain}`}>
          Aziyah Boutique
        </span>
        <span className={`text-[9.5px] tracking-[0.26em] uppercase mt-1 ${textSub}`}>
          Boutique Moments
        </span>
      </span>
    </span>
  );
}
