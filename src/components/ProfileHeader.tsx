import React, { useState } from 'react';
import {
  Award,
  ExternalLink,
  Info,
  MessageCircle,
  MessageSquareHeart,
  ShoppingBag,
  Tag,
  Ticket,
  Zap,
} from 'lucide-react';
import { STORE_INFO } from '../data';
import { CwiyoAvatarMascot, CwiyoBannerArt } from './CwiyoArt';
import { HoneyBearIcon } from './HoneyBear';

export type ActiveTab = 'catalog' | 'voucher' | 'flashsale' | 'loyalty' | 'testi';

const CWIYO_BANNER_URL =
  '/assets/aistudio/6599eb49-7a2f-4d9d-bc7d-fe5b4b28c27e_4b4a87d1.jpeg';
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
      id: 'voucher',
      label: 'Voucher',
      shortLabel: 'Voucher',
      icon: <Ticket className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'flashsale',
      label: 'Flash Sale',
      shortLabel: 'Flash',
      icon: <Zap className="w-4 h-4 shrink-0" />,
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
      <div className="bg-white/95 backdrop-blur-sm rounded-[28px] overflow-hidden shadow-[0_10px_30px_rgba(74,92,168,0.12)] border-2 border-[#c8e4fb]">
        {/* Banner ala profil X menggunakan ilustrasi Cwiyo Land asli */}
        <div className="relative w-full h-40 sm:h-56 overflow-hidden bg-gradient-to-br from-[#9ee3ff] via-[#dcd0ff] to-[#ffc8e2]">
          {bannerError ? (
            <CwiyoBannerArt />
          ) : (
            <img
              src={CWIYO_BANNER_URL}
              alt="Banner Cwiyo Land - Kedai Cwiyo"
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover object-[50%_38%]"
            />
          )}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white/35 to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* Area profil X: avatar bulat logo Cwiyo Land + tombol aksi cepat */}
        <div className="px-4 sm:px-7 pb-5">
          <div className="flex items-end justify-between gap-3 -mt-12 sm:-mt-16 mb-3.5">
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-white p-1.5 shadow-[0_8px_22px_rgba(91,63,166,0.24)] ring-2 ring-[#ffbdd6] overflow-hidden">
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
                className="min-h-[40px] px-3 sm:px-4 rounded-full bg-[#edf5ff] hover:bg-[#dcebff] text-[#2c2454] border border-[#b7daf7] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6bb9f0]"
                aria-label="Buka profil X Cwiyo @thesleepybean"
              >
                <span>X / Twitter</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#3478b5]" />
              </a>

              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 sm:px-4 rounded-full bg-[#ffe6f0] hover:bg-[#ffd4e5] text-[#a32555] border border-[#f8b3cd] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f25f92]"
                aria-label="Chat WhatsApp Kedai Cwiyo"
              >
                <MessageCircle className="w-4 h-4" />
                <span className="hidden sm:inline">WhatsApp</span>
                <span className="sm:hidden">WA</span>
              </a>

              <button
                type="button"
                onClick={onOpenCart}
                className="relative min-h-[40px] min-w-[40px] px-2.5 rounded-full bg-[#fff3b0] hover:bg-[#ffe97c] text-[#2c2454] border border-[#f2d663] inline-flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a78bfa]"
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

          {/* Nama Kedai Cwiyo & Username diperbesar sesuai permintaan */}
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1.5 min-w-0 flex-1">
                <h1 className="font-display text-[34px] sm:text-5xl font-bold tracking-tight leading-[1.1] flex flex-wrap items-center gap-x-2">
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
                  <span className="text-2xl sm:text-3xl leading-none" aria-hidden="true">
                    🌷
                  </span>
                </h1>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
                  <a
                    href={STORE_INFO.twitterUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-base sm:text-xl font-bold text-[#3478b5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6bb9f0] rounded"
                  >
                    {STORE_INFO.displayName} {STORE_INFO.username}
                  </a>
                  <span className="text-[#8a80b8]" aria-hidden="true">·</span>
                  <span className="cwiyo-glow-text font-display text-sm sm:text-base font-extrabold tracking-wide">
                    {STORE_INFO.pageTitle}
                  </span>
                </div>

                <p className="text-[13px] sm:text-[15px] text-[#2c2454] font-semibold leading-relaxed whitespace-pre-line pt-1.5">
                  {STORE_INFO.bio}
                </p>

                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#493f78] pt-1">
                  <Info className="w-4 h-4 text-[#5b5282] shrink-0" />
                  <span>
                    🌴 ๑  work hours  ⋮  <span className="tabular-nums">{STORE_INFO.workHours}</span>
                  </span>
                </div>

                {/* Metadata bersih tanpa pill clutter */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] font-semibold text-[#5b5282] pt-0.5">
                  <span className="text-[#825909] font-extrabold">{STORE_INFO.paymentMethod}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">WA {STORE_INFO.whatsappDisplay}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{totalApps} Aplikasi</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-[#c4366b]">
                    {stampCount}/{STORE_INFO.loyaltyTotalStamps} Stamp
                  </span>
                </div>
              </div>

              {/* Tiny cute honey bear illustration matching yellow pricelist theme */}
              <div className="shrink-0 cwiyo-float pb-1">
                <HoneyBearIcon className="w-16 h-16 sm:w-22 sm:h-22 drop-shadow-sm" />
              </div>
            </div>
        </div>

        {/* Menu Tab ala Profil X */}
        <nav
          aria-label="Menu Kedai Cwiyo"
          className="border-t border-[#e5ecfb] bg-[#fbfaff] px-1 sm:px-4"
        >
          <div className="grid grid-cols-5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`relative min-h-[48px] px-1 sm:px-3 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 text-[10px] sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#a78bfa] ${
                    isActive
                      ? 'text-[#2c2454] bg-[#fff4fa]/80'
                      : 'text-[#62598a] hover:text-[#2c2454] hover:bg-[#f2f6ff]'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span
                    className={
                      isActive ? 'text-[#e14981]' : 'text-[#7c72a8]'
                    }
                  >
                    {tab.icon}
                  </span>
                  <span className="sm:hidden truncate">{tab.shortLabel}</span>
                  <span className="hidden sm:inline truncate">{tab.label}</span>
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-2 right-2 sm:left-5 sm:right-5 h-1 rounded-t-full bg-gradient-to-r from-[#6bb9f0] via-[#a78bfa] to-[#f25f92]"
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
