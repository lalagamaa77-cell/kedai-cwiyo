import React, { useState } from 'react';
import {
  Award,
  ExternalLink,
  Info,
  MessageCircle,
  MessageSquareHeart,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { STORE_INFO } from '../data';
import { CwiyoAvatarMascot, CwiyoBannerArt } from './CwiyoArt';
import { GardenCornerVine } from './SwanOrnaments';

export type ActiveTab = 'catalog' | 'loyalty' | 'testi';

const CWIYO_SWAN_BANNER_URL =
  '/assets/aistudio/4271e4ef-39da-4efb-8884-a1a3afacf21d_f2049586.jpeg';
const CWIYO_AVATAR_URL =
  '/assets/aistudio/971e3b05-8888-42b4-b973-2b686da0b7cc_c47a060f.jpeg';

interface ProfileHeaderProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  totalApps: number;
  cartCount: number;
  onOpenCart: () => void;
  stampCount: number;
}

const ANIMATED_BRAND_LETTERS = STORE_INFO.brandName.split('');

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  activeTab,
  onChangeTab,
  totalApps,
  cartCount,
  onOpenCart,
  stampCount,
}) => {
  const [bannerError, setBannerError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const tabs: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'catalog',
      label: 'Catalog',
      shortLabel: 'Catalog',
      icon: <Tag className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'loyalty',
      label: 'Loyalty Card',
      shortLabel: 'Loyalty',
      icon: <Award className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'testi',
      label: 'Testi',
      shortLabel: 'Testi',
      icon: <MessageSquareHeart className="w-4 h-4 shrink-0" />,
    },
  ];

  return (
    <header className="relative z-10 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5">
      <div className="cwiyo-swan-panel rounded-[30px] overflow-hidden">
        {/* Banner kolam angsa ungu pastel */}
        <div className="relative w-full h-44 sm:h-58 overflow-hidden bg-gradient-to-br from-[#c9b4f7] via-[#e2d0ff] to-[#f8cde8]">
          {bannerError ? (
            <CwiyoBannerArt />
          ) : (
            <img
              src={CWIYO_SWAN_BANNER_URL}
              alt="Banner Taman Angsa Ungu - Kedai Cwiyo"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover object-[50%_58%]"
            />
          )}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#fffcff]/85 via-[#f6efff]/35 to-transparent"
            aria-hidden="true"
          />
          {/* Tiny floating swans gliding on the banner pond */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-5 text-2xl sm:text-3xl cwiyo-swan-swim drop-shadow-sm"
          >
            🦢
          </span>
        </div>

        {/* Area profil X: avatar bulat + tombol aksi cepat */}
        <div className="relative px-4 sm:px-7 pb-5">
          <GardenCornerVine
            side="left"
            className="absolute bottom-2 left-1 opacity-55"
          />
          <GardenCornerVine
            side="right"
            className="absolute bottom-2 right-1 opacity-55"
          />

          <div className="flex items-end justify-between gap-3 -mt-12 sm:-mt-16 mb-3.5">
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white p-1.5 shadow-[0_8px_24px_rgba(94,61,158,0.28)] ring-2 ring-[#cfaef2] overflow-hidden">
                {avatarError ? (
                  <CwiyoAvatarMascot className="w-full h-full rounded-full" />
                ) : (
                  <img
                    src={CWIYO_AVATAR_URL}
                    alt="Logo Kedai Cwiyo"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-full h-full rounded-full object-cover object-[58%_32%]"
                  />
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-14 sm:pt-18">
              <a
                href={STORE_INFO.twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 sm:px-4 rounded-full bg-[#f4eeff] hover:bg-[#e8dcff] text-[#342352] border border-[#c7aee9] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a580e8]"
                aria-label="Buka profil X Cwiyo @thesleepybean"
              >
                <span>X / Twitter</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#6d4ac2]" />
              </a>

              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 sm:px-4 rounded-full bg-[#fde8f4] hover:bg-[#fad4ea] text-[#9c3870] border border-[#f2b5d8] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d96ea8]"
                aria-label="Chat WhatsApp Kedai Cwiyo"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">WhatsApp</span>
                <span className="sm:hidden">WA</span>
              </a>

              <button
                type="button"
                onClick={onOpenCart}
                className="relative min-h-[40px] min-w-[40px] px-2.5 rounded-full bg-[#e9efff] hover:bg-[#d8e3ff] text-[#342352] border border-[#b4c8f4] inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a580e8]"
                aria-label={`Buka keranjang belanja (${cartCount} item)`}
              >
                <ShoppingBag className="w-4 h-4" />
                {cartCount > 0 && (
                  <span className="ml-1 font-display text-xs font-bold tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Nama Kedai Cwiyo & moving swan accent */}
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <h1 className="font-display text-[32px] sm:text-5xl font-bold tracking-tight leading-[1.1] flex flex-wrap items-center gap-x-2">
                <span className="cwiyo-title-animated inline-flex flex-wrap">
                  {ANIMATED_BRAND_LETTERS.map((char, idx) => (
                    <span
                      key={`${char}-${idx}`}
                      className="cwiyo-wave-char"
                      style={{
                        animationDelay: `${idx * 0.08}s`,
                      }}
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </span>
                  ))}
                </span>
                <span
                  className="text-2xl sm:text-3xl leading-none cwiyo-swan-swim"
                  aria-hidden="true"
                >
                  🦢
                </span>
              </h1>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
                <a
                  href={STORE_INFO.twitterUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display text-base sm:text-xl font-bold text-[#5e3d9e] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a580e8] rounded"
                >
                  {STORE_INFO.displayName} {STORE_INFO.username}
                </a>
                <span className="text-[#9e8cc4]" aria-hidden="true">
                  ·
                </span>
                <span className="cwiyo-glow-text font-display text-sm sm:text-base font-extrabold tracking-wide">
                  {STORE_INFO.pageTitle}
                </span>
              </div>

              <p className="text-[13px] sm:text-[15px] text-[#342352] font-semibold leading-relaxed whitespace-pre-line pt-1.5">
                {STORE_INFO.bio}
              </p>

              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#513b78] pt-1">
                <Info className="w-4 h-4 text-[#7859b8] shrink-0" />
                <span>
                  work hours ·{' '}
                  <span className="tabular-nums">{STORE_INFO.workHours}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] font-semibold text-[#5f4d80] pt-0.5">
                <span className="text-[#6e42b5] font-extrabold">
                  {STORE_INFO.paymentMethod}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  WA {STORE_INFO.whatsappDisplay}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{totalApps} Aplikasi</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#9c3870]">
                  {stampCount}/{STORE_INFO.loyaltyTotalStamps} Stamp
                </span>
              </div>
            </div>

            {/* Graceful animated swan pair */}
            <div
              className="shrink-0 hidden sm:flex flex-col items-center gap-0.5 pb-1 pr-2 select-none"
              aria-hidden="true"
            >
              <span
                className="text-4xl cwiyo-swan-swim drop-shadow-sm"
                style={{ animationDelay: '0s' }}
              >
                🦢
              </span>
              <span className="text-[10px] font-bold text-[#8a6ec4] tracking-wide">
                Cwiyo Pond
              </span>
            </div>
          </div>
        </div>

        {/* Menu Tab (3 tab bersih tanpa Voucher & Flash Sale) */}
        <nav
          aria-label="Menu Kedai Cwiyo"
          className="border-t border-[#e5d8fb] bg-[#faf7ff]/90 px-2 sm:px-4"
        >
          <div className="grid grid-cols-3">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`relative min-h-[48px] px-2 sm:px-4 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 text-[11px] sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#a580e8] ${
                    isActive
                      ? 'text-[#342352] bg-[#f4ebff]/90'
                      : 'text-[#6a578f] hover:text-[#342352] hover:bg-[#f2ebff]/60'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span
                    className={
                      isActive ? 'text-[#b54c8d]' : 'text-[#8472a6]'
                    }
                  >
                    {tab.icon}
                  </span>
                  <span className="sm:hidden truncate">{tab.shortLabel}</span>
                  <span className="hidden sm:inline truncate">{tab.label}</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-3 right-3 sm:left-6 sm:right-6 h-1 rounded-t-full bg-gradient-to-r from-[#98b4f4] via-[#a580e8] to-[#d96ea8]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
};
