import React from 'react';

/**
 * Ilustrasi kecil beruang madu kuning berbaju merah (gaya Winnie the Pooh lucu)
 * Dibuat inline SVG agar tajam, transparan, dan menyatu dengan tema kuning pastel Kedai Cwiyo.
 */
export const HoneyBearIcon: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => (
  <svg
    viewBox="0 0 120 120"
    className={className}
    aria-label="Beruang madu kuning lucu"
  >
    {/* Cute rounded ears */}
    <circle
      cx="34"
      cy="28"
      r="13"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="3"
    />
    <circle
      cx="86"
      cy="28"
      r="13"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="3"
    />
    <circle cx="34" cy="28" r="6" fill="#ffbe6b" opacity="0.7" />
    <circle cx="86" cy="28" r="6" fill="#ffbe6b" opacity="0.7" />

    {/* Little waving arm left */}
    <ellipse
      cx="28"
      cy="74"
      rx="11"
      ry="15"
      transform="rotate(28 28 74)"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="3"
    />

    {/* Body + classic little red crop shirt */}
    <ellipse
      cx="60"
      cy="84"
      rx="30"
      ry="27"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="3"
    />
    <path
      d="M32 76 C33 61 87 61 88 76 L88 86 C75 82 45 82 32 86 Z"
      fill="#e84343"
      stroke="#7a4c1d"
      strokeWidth="3"
      strokeLinejoin="round"
    />

    {/* Chubby feet */}
    <ellipse
      cx="43"
      cy="107"
      rx="12"
      ry="7.5"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="3"
    />
    <ellipse
      cx="77"
      cy="107"
      rx="12"
      ry="7.5"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="3"
    />

    {/* Honey pot held on right side */}
    <g transform="translate(72, 74)">
      <ellipse
        cx="16"
        cy="18"
        rx="14"
        ry="13"
        fill="#a3622f"
        stroke="#5c3312"
        strokeWidth="2.5"
      />
      <ellipse
        cx="16"
        cy="7"
        rx="11"
        ry="4.2"
        fill="#ffce36"
        stroke="#5c3312"
        strokeWidth="2.2"
      />
      <path
        d="M8 9 C10 14 14 11 16 15 C18 11 22 14 24 9"
        fill="#ffce36"
      />
      <text
        x="16"
        y="22"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="800"
        fill="#fff3b0"
        fontFamily="sans-serif"
      >
        HUNNY
      </text>
    </g>

    {/* Right paw hugging honey pot */}
    <ellipse
      cx="74"
      cy="80"
      rx="9"
      ry="7"
      transform="rotate(-12 74 80)"
      fill="#ffd94a"
      stroke="#7a4c1d"
      strokeWidth="2.8"
    />

    {/* Round yellow head */}
    <ellipse
      cx="60"
      cy="46"
      rx="32"
      ry="27"
      fill="#ffe055"
      stroke="#7a4c1d"
      strokeWidth="3"
    />

    {/* Soft eyebrows */}
    <path
      d="M42 36 Q47 32 52 35"
      fill="none"
      stroke="#7a4c1d"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M68 35 Q73 32 78 36"
      fill="none"
      stroke="#7a4c1d"
      strokeWidth="2.2"
      strokeLinecap="round"
    />

    {/* Cute glossy eyes */}
    <circle cx="48" cy="44" r="3.6" fill="#2c2454" />
    <circle cx="49.2" cy="42.8" r="1.2" fill="#ffffff" />
    <circle cx="72" cy="44" r="3.6" fill="#2c2454" />
    <circle cx="73.2" cy="42.8" r="1.2" fill="#ffffff" />

    {/* Rosy blush cheeks */}
    <ellipse cx="38" cy="52" rx="6" ry="3.8" fill="#ff9bb2" opacity="0.7" />
    <ellipse cx="82" cy="52" rx="6" ry="3.8" fill="#ff9bb2" opacity="0.7" />

    {/* Nose + sweet smile */}
    <ellipse cx="60" cy="50" rx="5" ry="3.5" fill="#4f2c12" />
    <path
      d="M52 55 Q60 62 68 55"
      fill="none"
      stroke="#7a4c1d"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);
