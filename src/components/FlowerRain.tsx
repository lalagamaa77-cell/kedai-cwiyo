import React, { useMemo } from 'react';

interface PetalSpec {
  id: number;
  leftPct: number;
  size: number;
  durationSec: number;
  delaySec: number;
  swayPx: number;
  kind: 'wisteria' | 'sakura' | 'petal' | 'butterfly';
  color: string;
  centerColor: string;
  opacity: number;
}

interface SwanGliderSpec {
  id: number;
  topPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  direction: 'ltr' | 'rtl';
}

const FAIRY_PALETTE = [
  { color: '#E2C9FF', centerColor: '#FFF5D6' }, // soft wisteria lilac
  { color: '#F9C9E4', centerColor: '#FFFFFF' }, // blush rose petal
  { color: '#D4DCFF', centerColor: '#FFF3C4' }, // fairy periwinkle
  { color: '#FFFFFF', centerColor: '#F3D299' }, // pearl white lily
  { color: '#CBB4F7', centerColor: '#FFE8F4' }, // lavender orchid
];

function FairyParticleSvg({
  kind,
  size,
  color,
  centerColor,
}: {
  kind: PetalSpec['kind'];
  size: number;
  color: string;
  centerColor: string;
}) {
  if (kind === 'butterfly') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M14 14C9 6 2 7 3.5 13C4.5 16.5 9.5 17 14 14Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <path
          d="M14 14C19 6 26 7 24.5 13C23.5 16.5 18.5 17 14 14Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <path
          d="M14 14C9.5 15.5 6 20 8.5 22C10.5 23.2 13 20 14 14Z"
          fill={color}
          fillOpacity="0.9"
        />
        <path
          d="M14 14C18.5 15.5 22 20 19.5 22C17.5 23.2 15 20 14 14Z"
          fill={color}
          fillOpacity="0.9"
        />
        <ellipse cx="14" cy="14" rx="1.1" ry="4.2" fill="#B596E8" />
      </svg>
    );
  }

  if (kind === 'petal') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2C16.5 6 19 11.5 16.5 16.5C14.5 20.5 9.5 21 7 17.5C4.5 14 7.5 6.5 12 2Z"
          fill={color}
          opacity="0.9"
        />
        <path
          d="M12 4.5C13.5 9 13 13 11.5 17.5"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }

  if (kind === 'sakura') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <g transform="translate(16 16)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle})`}
              d="M0 0C-4.8 -4.5 -5.2 -11.5 -1.4 -13.2C-0.5 -12.1 0.5 -12.1 1.4 -13.2C5.2 -11.5 4.8 -4.5 0 0Z"
              fill={color}
            />
          ))}
          <circle r="3.2" fill={centerColor} />
        </g>
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g transform="translate(16 16)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse
            key={angle}
            transform={`rotate(${angle}) translate(0 -7.2)`}
            rx="4"
            ry="5.8"
            fill={color}
          />
        ))}
        <circle r="3.8" fill={centerColor} />
      </g>
    </svg>
  );
}

const SWAN_GLIDERS: SwanGliderSpec[] = [
  { id: 1, topPct: 16, sizePx: 26, durationSec: 28, delaySec: -4, direction: 'ltr' },
  { id: 2, topPct: 44, sizePx: 24, durationSec: 34, delaySec: -18, direction: 'rtl' },
  { id: 3, topPct: 72, sizePx: 30, durationSec: 30, delaySec: -9, direction: 'ltr' },
  { id: 4, topPct: 86, sizePx: 22, durationSec: 36, delaySec: -24, direction: 'rtl' },
];

export const FlowerRain: React.FC = () => {
  const petals = useMemo<PetalSpec[]>(() => {
    const kinds: PetalSpec['kind'][] = [
      'petal',
      'wisteria',
      'butterfly',
      'sakura',
    ];
    return Array.from({ length: 16 }, (_, i) => {
      const palette = FAIRY_PALETTE[i % FAIRY_PALETTE.length];
      const leftPct = (i * 6.3 + (i % 3) * 2.2) % 97;
      const size = 14 + (i % 5) * 4;
      const durationSec = 11 + (i % 6) * 2.4;
      const delaySec = -((i * 2.1) % 15);
      const swayPx = (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 10);
      return {
        id: i,
        leftPct,
        size,
        durationSec,
        delaySec,
        swayPx,
        kind: kinds[i % kinds.length],
        color: palette.color,
        centerColor: palette.centerColor,
        opacity: 0.65 + (i % 3) * 0.12,
      };
    });
  }, []);

  return (
    <div
      className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {/* Moving swan emojis gliding gracefully across the soft purple pond */}
      {SWAN_GLIDERS.map((swan) => (
        <span
          key={swan.id}
          className={
            swan.direction === 'ltr'
              ? 'cwiyo-swan-glider-ltr'
              : 'cwiyo-swan-glider-rtl'
          }
          style={{
            top: `${swan.topPct}vh`,
            fontSize: `${swan.sizePx}px`,
            animationDuration: `${swan.durationSec}s`,
            animationDelay: `${swan.delaySec}s`,
            filter: 'drop-shadow(0 3px 8px rgba(94, 61, 158, 0.28))',
          }}
        >
          🦢
        </span>
      ))}

      {/* Soft drifting wisteria petals & tiny glowing white butterflies */}
      {petals.map((f) => (
        <span
          key={f.id}
          className="cwiyo-flower"
          style={
            {
              left: `${f.leftPct}%`,
              animationDuration: `${f.durationSec}s`,
              animationDelay: `${f.delaySec}s`,
              opacity: f.opacity,
              '--sway-x': `${f.swayPx}px`,
            } as React.CSSProperties
          }
        >
          <FairyParticleSvg
            kind={f.kind}
            size={f.size}
            color={f.color}
            centerColor={f.centerColor}
          />
        </span>
      ))}
    </div>
  );
};
