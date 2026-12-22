import React from 'react';

/**
 * Ilustrasi banner pastel Kedai Cwiyo (sky blue, lavender, soft pink, clouds, bunga, kamera lucu)
 * Dibuat inline SVG sehingga tajam di semua layar dan bebas link gambar rusak.
 */
export const CwiyoBannerArt: React.FC = () => (
  <div className="relative w-full h-36 sm:h-48 overflow-hidden select-none bg-gradient-to-br from-[#9ee3ff] via-[#dcd0ff] to-[#ffc8e2]">
    <svg
      viewBox="0 0 900 240"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cwiyoBannerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#94e0ff" />
          <stop offset="52%" stopColor="#dfd3ff" />
          <stop offset="100%" stopColor="#ffc5e0" />
        </linearGradient>
        <linearGradient id="cwiyoHillBack" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d9f4ff" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#f5ecff" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <rect width="900" height="240" fill="url(#cwiyoBannerGrad)" />

      {/* Soft diagonal light rays */}
      <g opacity="0.24" fill="#ffffff">
        <polygon points="100,0 220,0 70,240 -20,240" />
        <polygon points="400,0 500,0 380,240 280,240" />
        <polygon points="710,0 820,0 720,240 610,240" />
      </g>

      {/* Fluffy pastel clouds */}
      <g fill="#ffffff" opacity="0.92">
        <circle cx="110" cy="68" r="32" />
        <circle cx="145" cy="60" r="38" />
        <circle cx="182" cy="72" r="28" />
        <rect x="108" y="68" width="76" height="32" rx="16" />

        <circle cx="715" cy="66" r="28" />
        <circle cx="748" cy="54" r="36" />
        <circle cx="786" cy="68" r="26" />
        <rect x="712" y="66" width="76" height="28" rx="14" />

        <circle cx="430" cy="40" r="22" opacity="0.7" />
        <circle cx="458" cy="34" r="26" opacity="0.7" />
        <circle cx="484" cy="42" r="20" opacity="0.7" />
      </g>

      {/* Soft rolling pastel bottom hills */}
      <path
        d="M0 190 Q180 140 360 182 T720 176 T900 164 L900 240 L0 240 Z"
        fill="url(#cwiyoHillBack)"
      />
      <path
        d="M0 205 Q220 168 450 198 T900 190 L900 240 L0 240 Z"
        fill="#fff8fc"
        opacity="0.85"
      />

      {/* Cute retro pastel camera on left matching pricelist vibe */}
      <g transform="translate(88, 106) rotate(-9)">
        <rect
          x="10"
          y="-10"
          width="24"
          height="14"
          rx="5"
          fill="#ffe680"
          stroke="#5c4789"
          strokeWidth="2.5"
        />
        <rect
          x="0"
          y="0"
          width="84"
          height="58"
          rx="14"
          fill="#fff5fa"
          stroke="#5c4789"
          strokeWidth="2.8"
        />
        <rect
          x="0"
          y="20"
          width="84"
          height="18"
          fill="#ff9ec2"
          opacity="0.75"
        />
        <circle
          cx="42"
          cy="30"
          r="19"
          fill="#cdeeff"
          stroke="#5c4789"
          strokeWidth="2.8"
        />
        <circle cx="42" cy="30" r="12" fill="#ffe4ef" />
        <path
          d="M42 36 C36 31 35 24 39 24 C41 24 42 26 42 26 C42 26 43 24 45 24 C49 24 48 31 42 36 Z"
          fill="#f25f92"
        />
        <circle cx="70" cy="12" r="4" fill="#fff099" stroke="#5c4789" strokeWidth="1.5" />
      </g>

      {/* Cute pastel flower clusters */}
      <g transform="translate(246, 154)">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse
            key={a}
            transform={`rotate(${a}) translate(0 -10)`}
            rx="5.5"
            ry="8"
            fill="#ffd6e8"
          />
        ))}
        <circle r="6" fill="#ffe985" />
      </g>

      <g transform="translate(650, 146)">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse
            key={a}
            transform={`rotate(${a}) translate(0 -11)`}
            rx="6"
            ry="9"
            fill="#cdeaff"
          />
        ))}
        <circle r="6.5" fill="#fff3b0" />
      </g>

      <g transform="translate(790, 134)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse
            key={a}
            transform={`rotate(${a}) translate(0 -10)`}
            rx="5.5"
            ry="8"
            fill="#e6d7ff"
          />
        ))}
        <circle r="5.5" fill="#ffabc8" />
      </g>

      {/* Tiny cute sparkles & hearts */}
      <g fill="#ffffff" opacity="0.9">
        <path d="M310 56 L313 64 L321 67 L313 70 L310 78 L307 70 L299 67 L307 64 Z" />
        <path d="M590 48 L592.5 55 L599.5 57.5 L592.5 60 L590 67 L587.5 60 L580.5 57.5 L587.5 55 Z" />
        <circle cx="235" cy="48" r="3" />
        <circle cx="670" cy="96" r="3.5" />
        <circle cx="530" cy="144" r="3" />
      </g>

      <path
        d="M545 84 C537 77 536 69 541.5 68 C543.8 68 545 70 545 70 C545 70 546.2 68 548.5 68 C554 69 553 77 545 84 Z"
        fill="#ff7aa8"
        opacity="0.9"
      />
      <path
        d="M366 130 C360 125 359 119 363.5 118.5 C365.2 118.5 366 120 366 120 C366 120 366.8 118.5 368.5 118.5 C373 119 372 125 366 130 Z"
        fill="#ff9ec2"
        opacity="0.85"
      />
    </svg>

    {/* Centered floating decorative sticker title */}
    <div className="relative z-10 h-full flex flex-col items-center justify-center px-4 text-center">
      <div className="cwiyo-float inline-flex flex-col items-center">
        <span
          className="font-display text-lg sm:text-xl font-bold tracking-wide text-white"
          style={{
            textShadow:
              '0 2px 0 #e6598b, 0 -1px 0 #e6598b, 2px 0 0 #e6598b, -2px 0 0 #e6598b, 0 0 16px rgba(255,224,85,0.9)',
          }}
        >
          Kedai
        </span>
        <span
          className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white -mt-1.5"
          style={{
            textShadow:
              '0 3px 0 #4d9be0, 0 -2px 0 #4d9be0, 2px 0 0 #4d9be0, -2px 0 0 #4d9be0, 0 0 22px rgba(255,110,168,0.85)',
          }}
        >
          Cwiyo
        </span>
      </div>
    </div>
  </div>
);

/**
 * Avatar maskot lucu Kedai Cwiyo (chick / sleepy bean kuning lembut dengan topi bunga pink & pipi merona)
 */
export const CwiyoAvatarMascot: React.FC<{ className?: string }> = ({
  className = 'w-full h-full',
}) => (
  <svg viewBox="0 0 120 120" className={className} aria-label="Maskot Kedai Cwiyo">
    <defs>
      <radialGradient id="cwiyoAvatarBg" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stopColor="#fff8d6" />
        <stop offset="55%" stopColor="#ffdced" />
        <stop offset="100%" stopColor="#d9edff" />
      </radialGradient>
    </defs>

    <circle cx="60" cy="60" r="60" fill="url(#cwiyoAvatarBg)" />

    {/* Little flower hood ears */}
    <circle cx="28" cy="48" r="14" fill="#ff9dc2" stroke="#5b3fa6" strokeWidth="2.6" />
    <circle cx="92" cy="48" r="14" fill="#ff9dc2" stroke="#5b3fa6" strokeWidth="2.6" />

    {/* Soft chick / bean body */}
    <ellipse
      cx="60"
      cy="72"
      rx="38"
      ry="36"
      fill="#ffe885"
      stroke="#5b3fa6"
      strokeWidth="3"
    />

    {/* Strawberry pink hood rim */}
    <path
      d="M23 64 C21 32 41 20 60 20 C79 20 99 32 97 64 C93 52 84 44 74 44 C68 44 64 47 60 47 C56 47 52 44 46 44 C36 44 27 52 23 64 Z"
      fill="#ff7fa9"
      stroke="#5b3fa6"
      strokeWidth="3"
      strokeLinejoin="round"
    />

    {/* Little flower pin on hood */}
    <g transform="translate(82, 34)">
      <circle cx="-4" cy="0" r="4" fill="#ffffff" />
      <circle cx="4" cy="0" r="4" fill="#ffffff" />
      <circle cx="0" cy="-4" r="4" fill="#ffffff" />
      <circle cx="0" cy="4" r="4" fill="#ffffff" />
      <circle cx="0" cy="0" r="3.4" fill="#ffe373" />
    </g>

    {/* Sprout tuft */}
    <path
      d="M60 20 C57 12 49 11 49 17 C49 20 55 21 60 20 Z"
      fill="#8fe3a7"
      stroke="#5b3fa6"
      strokeWidth="2"
    />
    <path
      d="M60 20 C63 12 71 11 71 17 C71 20 65 21 60 20 Z"
      fill="#8fe3a7"
      stroke="#5b3fa6"
      strokeWidth="2"
    />

    {/* Eyes */}
    <circle cx="45" cy="70" r="4.5" fill="#2c2454" />
    <circle cx="46.6" cy="68.4" r="1.6" fill="#ffffff" />
    <circle cx="75" cy="70" r="4.5" fill="#2c2454" />
    <circle cx="76.6" cy="68.4" r="1.6" fill="#ffffff" />

    {/* Rosy cheeks */}
    <ellipse cx="35" cy="78" rx="6.5" ry="4" fill="#ff9bb8" opacity="0.72" />
    <ellipse cx="85" cy="78" rx="6.5" ry="4" fill="#ff9bb8" opacity="0.72" />

    {/* Cute beak / smile */}
    <ellipse cx="60" cy="75.5" rx="6.5" ry="4.5" fill="#ff9e44" stroke="#5b3fa6" strokeWidth="2" />
    <path
      d="M54 75.5 Q60 79.5 66 75.5"
      fill="none"
      stroke="#5b3fa6"
      strokeWidth="1.8"
      strokeLinecap="round"
    />

    {/* Tiny waving paws */}
    <ellipse cx="32" cy="96" rx="8" ry="6" fill="#ffe885" stroke="#5b3fa6" strokeWidth="2.4" />
    <ellipse cx="88" cy="96" rx="8" ry="6" fill="#ffe885" stroke="#5b3fa6" strokeWidth="2.4" />
  </svg>
);
