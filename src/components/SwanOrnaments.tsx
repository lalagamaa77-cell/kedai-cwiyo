import React from 'react';

/** Delicate SVG wisteria & garden leaf filigree corner for swan pond catalog frames */
export const GardenCornerVine: React.FC<{
  side: 'left' | 'right';
  className?: string;
}> = ({ side, className = '' }) => (
  <svg
    viewBox="0 0 44 44"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none w-8 h-8 sm:w-9 sm:h-9 ${
      side === 'right' ? '-scale-x-100' : ''
    } ${className}`}
  >
    <path
      d="M4 34C4 17 16 5 36 4"
      stroke="#c7aff2"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M8 22C11 17 14 14 19 12"
      stroke="#e2c882"
      strokeWidth="1"
      strokeLinecap="round"
      strokeOpacity="0.85"
    />
    <ellipse
      cx="11"
      cy="13"
      rx="3.6"
      ry="2"
      transform="rotate(-42 11 13)"
      fill="#e8d6ff"
    />
    <ellipse
      cx="18"
      cy="8.5"
      rx="3.2"
      ry="1.8"
      transform="rotate(-18 18 8.5)"
      fill="#f8d2ea"
    />
    <ellipse
      cx="7.5"
      cy="21"
      rx="3"
      ry="1.7"
      transform="rotate(-68 7.5 21)"
      fill="#d7e4ff"
    />
    <circle cx="9.5" cy="9.5" r="2.2" fill="#f7c8e4" />
    <circle cx="9.5" cy="9.5" r="0.9" fill="#fdf2c5" />
    <circle cx="24.5" cy="6.2" r="1.2" fill="#dfc7ff" />
    <circle cx="5.5" cy="27.5" r="1.1" fill="#e2c882" fillOpacity="0.7" />
  </svg>
);

/** Subtle swan pond water-ripple divider with a tiny floating lotus blossom */
export const PondWaveDivider: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <div
    className={`flex items-center gap-1.5 my-2.5 ${className}`}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 80 10"
      className="flex-1 h-2.5 text-[#c7b0f0]"
      fill="none"
      preserveAspectRatio="none"
    >
      <path
        d="M0 5C10 1 20 9 30 5C40 1 50 9 60 5C70 1 75 7 80 5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
    <svg viewBox="0 0 22 14" className="w-5 h-3.5 shrink-0" fill="none">
      {/* Tiny lotus blossom */}
      <path
        d="M11 11C8 11 5.5 9.2 4.5 6.8C7 6.5 9.5 8 11 11Z"
        fill="#f6c7e4"
      />
      <path
        d="M11 11C14 11 16.5 9.2 17.5 6.8C15 6.5 12.5 8 11 11Z"
        fill="#f6c7e4"
      />
      <path
        d="M11 11C9.2 8 9 4.5 11 2C13 4.5 12.8 8 11 11Z"
        fill="#fce3f2"
        stroke="#e2b4d5"
        strokeWidth="0.6"
      />
      <ellipse
        cx="11"
        cy="11.8"
        rx="6.2"
        ry="1.2"
        fill="#b8cdf7"
        fillOpacity="0.65"
      />
    </svg>
    <svg
      viewBox="0 0 80 10"
      className="flex-1 h-2.5 text-[#c7b0f0]"
      fill="none"
      preserveAspectRatio="none"
    >
      <path
        d="M0 5C10 9 20 1 30 5C40 9 50 1 60 5C70 9 75 3 80 5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

/** Arch header wave separating catalog content from pond floor */
export const FairyCrownDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center gap-3 px-1" aria-hidden={!label}>
    <span className="flex-1 h-px bg-gradient-to-r from-transparent via-[#bfa3ee] to-[#bfa3ee]" />
    {label && (
      <span className="font-display text-xs sm:text-sm font-bold text-[#5e3d9e] tracking-wide whitespace-nowrap flex items-center gap-1.5">
        <span className="cwiyo-swan-swim" aria-hidden="true">
          🦢
        </span>
        <span>{label}</span>
      </span>
    )}
    <span className="flex-1 h-px bg-gradient-to-l from-transparent via-[#bfa3ee] to-[#bfa3ee]" />
  </div>
);
