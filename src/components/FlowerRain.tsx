import React, { useMemo } from 'react';

interface FlowerSpec {
  id: number;
  leftPct: number;
  size: number;
  durationSec: number;
  delaySec: number;
  swayPx: number;
  kind: 'daisy' | 'sakura' | 'petal' | 'blossom';
  color: string;
  centerColor: string;
  opacity: number;
}

const FLOWER_PALETTE = [
  { color: '#FFB8D2', centerColor: '#FFF3B0' }, // soft pink sakura
  { color: '#C9DFFF', centerColor: '#FFFFFF' }, // soft sky blue
  { color: '#D9C8FF', centerColor: '#FFF5B8' }, // soft lavender purple
  { color: '#FFF0A6', centerColor: '#FF9EBB' }, // butter yellow
  { color: '#FFFFFF', centerColor: '#FFD670' }, // crisp white daisy
];

function FlowerSvg({
  kind,
  size,
  color,
  centerColor,
}: {
  kind: FlowerSpec['kind'];
  size: number;
  color: string;
  centerColor: string;
}) {
  if (kind === 'petal') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2C16.5 6 19 11.5 16.5 16.5C14.5 20.5 9.5 21 7 17.5C4.5 14 7.5 6.5 12 2Z"
          fill={color}
          opacity="0.92"
        />
        <path
          d="M12 4.5C13.5 9 13 13 11.5 17.5"
          stroke="#FFFFFF"
          strokeOpacity="0.65"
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
          <circle r="3.4" fill={centerColor} />
        </g>
      </svg>
    );
  }

  if (kind === 'blossom') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <g transform="translate(16 16)">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              transform={`rotate(${angle}) translate(0 -7.2)`}
              rx="4.2"
              ry="6"
              fill={color}
            />
          ))}
          <circle r="4.2" fill={centerColor} />
        </g>
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g transform="translate(16 16)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <ellipse
            key={angle}
            transform={`rotate(${angle}) translate(0 -7.5)`}
            rx="3.1"
            ry="5.8"
            fill={color}
          />
        ))}
        <circle r="4.4" fill={centerColor} />
      </g>
    </svg>
  );
}

export const FlowerRain: React.FC = () => {
  const flowers = useMemo<FlowerSpec[]>(() => {
    const kinds: FlowerSpec['kind'][] = ['sakura', 'daisy', 'petal', 'blossom'];
    return Array.from({ length: 18 }, (_, i) => {
      const palette = FLOWER_PALETTE[i % FLOWER_PALETTE.length];
      const leftPct = (i * 5.7 + (i % 3) * 2.1) % 97;
      const size = 14 + (i % 5) * 4;
      const durationSec = 10 + (i % 6) * 2.3;
      const delaySec = -((i * 1.9) % 14);
      const swayPx = (i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 10);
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
      {flowers.map((f) => (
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
          <FlowerSvg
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
