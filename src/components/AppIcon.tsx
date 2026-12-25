import React, { useEffect, useMemo, useState } from 'react';
import { normalizeProductImageUrl } from '../utils';

interface AppIconProps {
  productId: string;
  productName?: string;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

function resolveIconKey(productId: string, productName?: string): string {
  const raw = `${productId} ${productName ?? ''}`.toLowerCase();
  if (raw.includes('hbo')) return 'hbo';
  if (raw.includes('vidio')) return 'vidio-platinum';
  if (raw.includes('prime')) return 'prime';
  if (raw.includes('netflix')) return 'netflix';
  if (raw.includes('gemini')) return 'gemini-ai';
  if (raw.includes('chatgpt') || raw.includes('openai')) return 'chatgpt-plus';
  if (raw.includes('apple-music') || raw.includes('apple music')) return 'apple-music';
  if (raw.includes('spotify')) return 'spotify';
  if (raw.includes('viu')) return 'viu';
  if (raw.includes('crunchy')) return 'crunchyroll';
  if (raw.includes('microsoft') || raw.includes('m365')) return 'microsoft-365';
  if (raw.includes('iqiyi')) return 'iqiyi';
  if (raw.includes('youtube')) return 'youtube';
  if (raw.includes('disney')) return 'disney-plus';
  if (raw.includes('canva')) return 'canva';
  if (raw.includes('wetv')) return 'wetv';
  if (raw.includes('capcut')) return 'capcut';
  return productId.toLowerCase();
}

export const AppIcon: React.FC<AppIconProps> = ({
  productId,
  productName,
  imageUrl,
  size = 'md',
}) => {
  const normalized = useMemo(
    () => normalizeProductImageUrl(imageUrl),
    [imageUrl],
  );
  const [attempt, setAttempt] = useState<'primary' | 'fallback' | 'failed'>(
    'primary',
  );

  useEffect(() => {
    setAttempt('primary');
  }, [normalized.url, normalized.fallbackUrl]);

  const sizeClasses =
    size === 'sm'
      ? 'w-11 h-11 rounded-[12px]'
      : size === 'lg'
        ? 'w-16 h-16 rounded-[18px]'
        : 'w-12 h-12 rounded-[14px]';

  const activeSrc =
    attempt === 'primary'
      ? normalized.url
      : attempt === 'fallback'
        ? normalized.fallbackUrl
        : null;

  if (normalized.isValidFormat && activeSrc) {
    return (
      <div
        className={`${sizeClasses} overflow-hidden shrink-0 bg-white shadow-[0_3px_10px_rgba(44,36,84,0.14)] ring-1 ring-black/10`}
      >
        <img
          src={activeSrc}
          alt={productName || productId}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (attempt === 'primary' && normalized.fallbackUrl) {
              setAttempt('fallback');
            } else {
              setAttempt('failed');
            }
          }}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const iconKey = resolveIconKey(productId, productName);

  const renderGlyph = () => {
    switch (iconKey) {
      case 'hbo':
        // Classic bold black & white HBO rounded square emblem
        return (
          <div className="w-full h-full bg-[#101014] flex flex-col items-center justify-center px-1">
            <svg viewBox="0 0 60 28" className="w-10 h-5" aria-hidden="true">
              {/* H */}
              <path
                d="M2 3h6.2v8.4h5.6V3H20v22h-6.2v-8.4H8.2V25H2V3z"
                fill="#ffffff"
              />
              {/* B */}
              <path
                d="M22.2 3h9.8c4.4 0 7.2 2.2 7.2 5.6 0 2.3-1.3 4-3.3 4.8 2.4.7 3.9 2.6 3.9 5.3 0 3.8-3 6.3-7.6 6.3H22.2V3zm6.1 8.4h2.5c1.6 0 2.5-.7 2.5-1.9 0-1.3-.9-1.9-2.5-1.9h-2.5v3.8zm0 8.9h3c1.7 0 2.7-.8 2.7-2.2s-1-2.2-2.7-2.2h-3v4.4z"
                fill="#ffffff"
              />
              {/* O with inner bullseye dot */}
              <circle cx="49.5" cy="14" r="10.2" fill="#ffffff" />
              <circle cx="49.5" cy="14" r="5" fill="#101014" />
              <circle cx="49.5" cy="14" r="2.4" fill="#ffffff" />
            </svg>
            <span className="text-[6px] font-extrabold tracking-[0.2em] text-[#a7a7c2] uppercase leading-none mt-0.5">
              MAX
            </span>
          </div>
        );
      case 'spotify':
        return (
          <div className="w-full h-full bg-[#1db954] flex items-center justify-center">
            <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
              <circle cx="20" cy="20" r="14" fill="#121212" />
              <path d="M12.5 16c5-1.5 10.5-1.2 15 1.1" stroke="#1db954" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M13.8 20.5c4.2-1.2 8.8-1 12.6 1" stroke="#1db954" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path d="M15 24.8c3.4-.9 7-.7 10 .8" stroke="#1db954" strokeWidth="2" strokeLinecap="round" fill="none" />
            </svg>
          </div>
        );
      case 'vidio-platinum':
        // Hot magenta-pink rounded square with bold white stylized "V" (matching reference sheet)
        return (
          <div className="w-full h-full bg-[#f50853] flex items-center justify-center">
            <svg viewBox="0 0 48 48" className="w-9 h-9" aria-hidden="true">
              <path
                d="M11 14C14.5 14 17 16.5 19.5 22.5L23 30.8C23.5 32 24.7 32 25.3 30.8L30.5 20.5C32.2 17 34.4 14 37.5 14C39.2 14 39.8 15.8 38.6 17.8L28.2 35C26.4 37.8 21.8 37.8 20.2 34.8L10.2 17.8C9.2 16 9.6 14 11 14Z"
                fill="#ffffff"
              />
              <circle cx="31.5" cy="15.5" r="4.2" fill="#ffffff" />
            </svg>
          </div>
        );
      case 'prime':
        // Solid bright blue square with stacked "prime video" + smile arrow
        return (
          <div className="w-full h-full bg-[#00a8e1] flex flex-col items-center justify-center text-white px-0.5">
            <span className="font-sans font-extrabold text-[10.5px] leading-[1] tracking-tight">
              prime
            </span>
            <span className="font-sans font-bold text-[10.5px] leading-[1] tracking-tight">
              video
            </span>
            <svg viewBox="0 0 40 12" className="w-8 h-2.5 mt-0.5" aria-hidden="true">
              <path
                d="M5 3 C14 10 26 10 34 3.5"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M30 2.5 L35 3.3 L33 8"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        );
      case 'netflix':
        // Deep black rounded square with classic red ribbon "N"
        return (
          <div className="w-full h-full bg-[#111111] flex items-center justify-center">
            <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
              <path d="M11 6h5.8v28H11z" fill="#b1060f" />
              <path d="M23.2 6H29v28h-5.8z" fill="#b1060f" />
              <path d="M11 6h5.8L29 34h-5.8z" fill="#e50914" />
            </svg>
          </div>
        );
      case 'gemini-ai':
        // Clean white square with 4-pointed star in Google multicolor gradient (blue/green/yellow/red)
        return (
          <div className="w-full h-full bg-white flex items-center justify-center">
            <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
              <defs>
                <linearGradient id="cwiyoGeminiMulti" x1="15%" y1="15%" x2="85%" y2="85%">
                  <stop offset="0%" stopColor="#ea4335" />
                  <stop offset="30%" stopColor="#fbbc04" />
                  <stop offset="60%" stopColor="#34a853" />
                  <stop offset="100%" stopColor="#4285f4" />
                </linearGradient>
              </defs>
              <path
                d="M22 4C22 14.5 29.5 22 40 22C29.5 22 22 29.5 22 40C22 29.5 14.5 22 4 22C14.5 22 22 14.5 22 4Z"
                fill="url(#cwiyoGeminiMulti)"
              />
            </svg>
          </div>
        );
      case 'chatgpt-plus':
        // Clean white square with crisp black OpenAI interlocking knot
        return (
          <div className="w-full h-full bg-white flex items-center justify-center">
            <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
              <g fill="none" stroke="#111111" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 8.5c3.5 0 6.5 2.4 7.3 5.7 2.8.8 5 3.1 5.3 6.2.4 3.4-1.3 6.7-4.4 8.2.1 3.3-1.6 6.4-4.7 7.8-3 1.3-6.5.8-8.9-1.2-3.2.8-6.6-.4-8.4-3.3-1.7-2.8-1.4-6.4.6-8.9-1.1-3.1-.3-6.7 2.2-8.8 2.4-2.1 5.8-2.6 8.7-1.4 0-2.4 1.2-4.3 2.3-4.3Z" />
                <polygon points="22,16.5 27,19.5 27,24.5 22,27.5 17,24.5 17,19.5" strokeWidth="2.4" />
                <path d="M22 16.5V9.5M27 19.5l5.5-3.2M27 24.5l5.5 3.2M22 27.5v7M17 24.5l-5.5 3.2M17 19.5l-5.5-3.2" strokeWidth="2.2" />
              </g>
            </svg>
          </div>
        );
      case 'apple-music':
        // Vibrant coral-red/pink square with white double music note
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#fc5c7d] via-[#fb3b5c] to-[#f42a43] flex items-center justify-center">
            <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
              <path
                d="M15.5 27.5V12.5L30 9.5V24.5"
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M15.5 16L30 13" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx="12.2" cy="27.8" rx="4.2" ry="3.4" transform="rotate(-18 12.2 27.8)" fill="#ffffff" />
              <ellipse cx="26.7" cy="24.8" rx="4.2" ry="3.4" transform="rotate(-18 26.7 24.8)" fill="#ffffff" />
            </svg>
          </div>
        );
      case 'viu':
        // Signature bright golden-yellow Viu icon
        return (
          <div className="w-full h-full bg-[#ffd400] flex items-center justify-center">
            <span className="font-display font-bold text-[19px] tracking-tight text-[#1e1a2b] leading-none">
              viu
            </span>
          </div>
        );
      case 'crunchyroll':
        // Clean white square with bold orange crescent ring + dot (matching reference sheet)
        return (
          <div className="w-full h-full bg-white flex items-center justify-center">
            <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
              <circle cx="22" cy="22" r="15.5" fill="#f47521" />
              <circle cx="24.8" cy="23.2" r="9.4" fill="#ffffff" />
              <circle cx="28" cy="21" r="3.8" fill="#f47521" />
            </svg>
          </div>
        );
      case 'microsoft-365':
        // Clean white square with M365 colorful ribbon emblem + label (matching reference sheet)
        return (
          <div className="w-full h-full bg-white flex flex-col items-center justify-center">
            <svg viewBox="0 0 40 32" className="w-8 h-6" aria-hidden="true">
              <defs>
                <linearGradient id="m365a" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#28a8ea" />
                  <stop offset="100%" stopColor="#0f54b5" />
                </linearGradient>
                <linearGradient id="m365b" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#8661c5" />
                  <stop offset="100%" stopColor="#4f6bed" />
                </linearGradient>
              </defs>
              <path
                d="M20 3 L8 10 L8 22 L15 26 L15 14 L20 11 L26 15 L26 23 L20 26 L20 30 L32 23 L32 10 Z"
                fill="url(#m365a)"
              />
              <path
                d="M20 3 L32 10 L26 15 L20 11 Z"
                fill="url(#m365b)"
              />
              <path
                d="M8 22 L15 26 L20 23 L20 30 Z"
                fill="#00c7fd"
              />
            </svg>
            <span className="font-sans font-extrabold text-[8px] leading-none text-[#2c2454] tracking-tight mt-0.5">
              M365
            </span>
          </div>
        );
      case 'iqiyi':
        // Bright green rounded square with crisp white iQIYI wordmark (matching reference sheet)
        return (
          <div className="w-full h-full bg-[#00cc4c] flex items-center justify-center px-1">
            <span className="font-sans font-extrabold text-[13px] tracking-tight text-white leading-none">
              iQIYI
            </span>
          </div>
        );
      case 'youtube':
        // Clean white square with red play badge (matching reference sheet)
        return (
          <div className="w-full h-full bg-white flex items-center justify-center">
            <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
              <rect x="4" y="10.5" width="36" height="23" rx="6.8" fill="#ff0033" />
              <path d="M18.2 16.8L29.2 22L18.2 27.2Z" fill="#ffffff" />
            </svg>
          </div>
        );
      case 'disney-plus':
        // Deep teal-blue gradient rounded square with curved arc + Disney+ text (matching reference sheet)
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#063647] via-[#095d6f] to-[#128996] flex flex-col items-center justify-center px-1">
            <svg viewBox="0 0 40 12" className="w-8 h-2.5 -mb-0.5" aria-hidden="true">
              <path
                d="M5 10 C12 2 28 1.5 34 6"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.9"
              />
            </svg>
            <span className="font-display font-bold text-[10px] leading-none text-white tracking-tight">
              Disney+
            </span>
            <span className="font-sans font-semibold text-[6.5px] leading-tight text-[#b6f2fa] tracking-tight">
              hotstar
            </span>
          </div>
        );
      case 'canva':
        // Turquoise -> blue -> purple gradient rounded square with white script "Canva" (matching reference sheet)
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#08c8d4] via-[#3d7cf0] to-[#7d42e8] flex items-center justify-center px-0.5">
            <span className="font-display font-bold italic text-[11.5px] tracking-tight text-white leading-none drop-shadow-sm">
              Canva
            </span>
          </div>
        );
      case 'wetv':
        // Clean white square with colorful blue/green/orange play icon + WeTV text (matching reference sheet)
        return (
          <div className="w-full h-full bg-white flex flex-col items-center justify-center">
            <svg viewBox="0 0 40 30" className="w-7 h-5" aria-hidden="true">
              <path d="M9 4 L33 15 L9 26 Z" fill="#1aa3ff" />
              <path d="M9 4 L24 11 L9 18 Z" fill="#6be53d" opacity="0.92" />
              <path d="M9 17 L23 15 L9 26 Z" fill="#ff9f24" opacity="0.9" />
              <path d="M13 8 L28 15 L13 22 Z" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.5" />
            </svg>
            <span className="font-sans font-extrabold text-[8px] leading-none text-[#2c2454] tracking-tight mt-0.5">
              WeTV
            </span>
          </div>
        );
      case 'capcut':
        // Clean white square with bold black CapCut crossed ribbon mark (matching reference sheet)
        return (
          <div className="w-full h-full bg-white flex items-center justify-center">
            <svg viewBox="0 0 44 44" className="w-9 h-9" aria-hidden="true">
              <path
                d="M9 14.5 L35 28.5 L35 32.5 L26 27.6 L9 18.5 Z"
                fill="#111111"
              />
              <path
                d="M9 29.5 L35 15.5 L35 11.5 L26 16.4 L9 25.5 Z"
                fill="#111111"
              />
              <path
                d="M9 14.5 L9 18.5 L20 12.5 L20 10.5 Z"
                fill="#111111"
              />
              <rect
                x="7.5"
                y="12"
                width="10"
                height="20"
                rx="2.6"
                fill="none"
                stroke="#111111"
                strokeWidth="2.8"
              />
            </svg>
          </div>
        );
      default: {
        const label = (productName || productId || 'AP').trim();
        return (
          <div className="w-full h-full bg-[#ede6ff] flex items-center justify-center font-display font-bold text-[#5b3fa6]">
            {label.slice(0, 2).toUpperCase()}
          </div>
        );
      }
    }
  };

  return (
    <div
      className={`${sizeClasses} overflow-hidden shrink-0 shadow-[0_3px_10px_rgba(44,36,84,0.14)] ring-1 ring-black/10`}
    >
      {renderGlyph()}
    </div>
  );
};
