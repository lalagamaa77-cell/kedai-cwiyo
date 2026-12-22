import React from 'react';
import { Clock, Gift, MessageCircle, Sparkles, Trash2 } from 'lucide-react';
import { STORE_INFO } from '../data';
import {
  buildWhatsAppLoyaltyClaimUrl,
  formatRupiahFromK,
  type LoyaltyState,
  type StampRecord,
} from '../utils';
import { HoneyBearIcon } from './HoneyBear';
import type { ActiveTab } from './ProfileHeader';

interface LoyaltySectionProps {
  loyalty: LoyaltyState;
  onRemovePendingStamp: (id: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

const STAMP_EMOJIS = ['🍯', '🧸', '🍓', '🌷', '💗', '⭐', '🎀', '🎁'];
const STAMP_LABELS_EMPTY = [
  'Stamp 1',
  'Stamp 2',
  'Stamp 3',
  'Diskon 10%',
  'Stamp 5',
  'Stamp 6',
  'Stamp 7',
  'Free 1 App',
];

export const LoyaltySection: React.FC<LoyaltySectionProps> = ({
  loyalty,
  onRemovePendingStamp,
  onNavigateTab,
}) => {
  const totalSlots = STORE_INFO.loyaltyTotalStamps;
  const stamps = loyalty.stamps.slice(0, totalSlots);
  const pendingCount = loyalty.stamps.filter((s) => s.status === 'pending').length;
  const totalCount = loyalty.stamps.length;
  const displayCount = Math.min(totalSlots, totalCount);
  const progressPct = Math.round((displayCount / totalSlots) * 100);

  return (
    <section aria-label="Loyalty Card" className="space-y-5">
      {/* Header with cute honey bear mascot */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff3a6] border-2 border-[#e8bc35] text-[11px] font-extrabold tracking-wide text-[#5e3b09]">
            <Sparkles className="w-3.5 h-3.5 text-[#c4366b]" />
            <span>CWIYO LOYALTY CLUB 🍯</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2454]">
            Kumpulkan 8 Stamp Lucu 🧸
          </h2>
          <p className="text-sm text-[#4f4675] max-w-xl leading-relaxed">
            Minimal transaksi{' '}
            <strong className="text-[#2c2454]">
              {formatRupiahFromK(STORE_INFO.loyaltyMinPurchaseK)}
            </strong>{' '}
            per order untuk dapat 1 stamp. Reward{' '}
            <strong className="text-[#c4366b]">
              tidak memotong harga otomatis
            </strong>{' '}
            — klaim tertulis di pesan WhatsApp untuk diverifikasi admin.
          </p>
        </div>

        <div className="shrink-0 cwiyo-float hidden sm:block">
          <HoneyBearIcon className="w-20 h-20 drop-shadow-sm" />
        </div>
      </div>

      {/* Main Stamp Card in sunny honey-yellow + pastel purple vibe */}
      <div className="bg-gradient-to-br from-[#fffce8] via-[#ffffff] to-[#fff0f6] rounded-[28px] border-2 border-dashed border-[#eab93d] shadow-[0_8px_26px_rgba(145,112,26,0.14)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="sm:hidden shrink-0">
              <HoneyBearIcon className="w-12 h-12" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#7c5c17]">
                Progres Stamp-mu ✨
              </p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#2c2454] tabular-nums">
                {displayCount} / {totalSlots}{' '}
                <span className="text-base font-semibold text-[#7a6b9e]">
                  stamp
                </span>
              </p>
            </div>
          </div>

          {pendingCount > 0 ? (
            <div className="px-3.5 py-1.5 rounded-full bg-[#fff2a6] border-2 border-[#e0b22c] text-xs font-extrabold text-[#6b4608] tabular-nums">
              ⏳ {pendingCount} menunggu verifikasi admin
            </div>
          ) : (
            <div className="px-3.5 py-1.5 rounded-full bg-[#ffe8f2] border border-[#f5b4ce] text-xs font-bold text-[#a32555]">
              💖 Yuk kumpulkan stamp!
            </div>
          )}
        </div>

        {/* Sunny progress bar */}
        <div className="w-full h-3.5 rounded-full bg-[#fff1be] border border-[#ebd074] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ffcf40] via-[#ff7ea8] to-[#9b7af5] transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>

        {/* 8 cute emoji stamps (4x2 grid) */}
        <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
          {Array.from({ length: totalSlots }, (_, idx) => {
            const slotNumber = idx + 1;
            const record: StampRecord | undefined = stamps[idx];
            const isReward4 = slotNumber === 4;
            const isReward8 = slotNumber === 8;
            const emoji = STAMP_EMOJIS[idx] ?? '🌼';

            const state: 'verified' | 'pending' | 'empty' = record
              ? record.status
              : 'empty';

            return (
              <div
                key={slotNumber}
                className={`relative rounded-[22px] p-2.5 sm:p-3.5 flex flex-col items-center justify-center text-center min-h-[104px] sm:min-h-[122px] border-2 transition-transform hover:-translate-y-0.5 ${
                  state === 'verified'
                    ? 'bg-gradient-to-b from-[#ffe4f0] to-[#fff5bd] border-[#e85d8f] shadow-[0_4px_0_rgba(232,93,143,0.22)]'
                    : state === 'pending'
                      ? 'bg-[#fff6bf] border-dashed border-[#d9a21b]'
                      : isReward8
                        ? 'bg-gradient-to-b from-[#f3ecff] to-[#ffeaf4] border-dashed border-[#9673f2]'
                        : isReward4
                          ? 'bg-gradient-to-b from-[#e8f6ff] to-[#fff8c9] border-dashed border-[#6bb9f0]'
                          : 'bg-white/95 border-dashed border-[#ebd074]'
                }`}
              >
                <span className="text-[10px] font-extrabold text-[#7c5c17] tabular-nums mb-1">
                  #{slotNumber}
                </span>

                <div
                  className={`w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center text-2xl sm:text-[28px] select-none transition-transform ${
                    state === 'verified'
                      ? 'bg-white shadow-sm scale-105'
                      : state === 'pending'
                        ? 'bg-white/80'
                        : 'bg-[#fff9db] opacity-75'
                  }`}
                  aria-hidden="true"
                >
                  {state === 'pending' ? (
                    <span className="relative flex items-center justify-center">
                      <span>{emoji}</span>
                      <Clock className="w-3.5 h-3.5 text-[#8a5d07] bg-[#fff2a6] rounded-full p-0.5 absolute -bottom-1 -right-1" />
                    </span>
                  ) : (
                    <span>{emoji}</span>
                  )}
                </div>

                <span
                  className={`mt-1.5 text-[10px] sm:text-[11px] font-extrabold leading-tight ${
                    state === 'pending'
                      ? 'text-[#7c5206]'
                      : state === 'verified'
                        ? 'text-[#c4366b]'
                        : isReward8
                          ? 'text-[#5b3fa6]'
                          : isReward4
                            ? 'text-[#28649b]'
                            : 'text-[#6c5a37]'
                  }`}
                >
                  {state === 'pending'
                    ? 'Pending'
                    : state === 'verified'
                      ? 'Dapet! ✨'
                      : STAMP_LABELS_EMPTY[idx]}
                </span>
              </div>
            );
          })}
        </div>

        {/* Reward milestones summary with direct WhatsApp Claim */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-2xl bg-[#fff7c7] border-2 border-[#ebd065] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                🌷
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#2c2454]">
                  Stamp ke-4: {STORE_INFO.loyaltyReward4}
                </p>
                <p className="text-xs text-[#664f19]">
                  {displayCount >= 4
                    ? 'Sudah bisa diklaim via WhatsApp!'
                    : `Butuh ${4 - displayCount} stamp lagi.`}
                </p>
              </div>
            </div>
            <a
              href={buildWhatsAppLoyaltyClaimUrl({
                stampCount: totalCount,
                pendingCount,
                claimType: '4th_10pct',
                stamps: loyalty.stamps,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-3 rounded-full bg-[#25d366] hover:bg-[#1fbd5a] text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 shadow-sm transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Klaim</span>
            </a>
          </div>

          <div className="rounded-2xl bg-[#ffeaf4] border-2 border-[#f7bfd6] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                <Gift className="w-5 h-5 text-[#c4366b]" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#2c2454]">
                  Stamp ke-8: {STORE_INFO.loyaltyReward8}
                </p>
                <p className="text-xs text-[#6d3d54]">
                  {displayCount >= 8
                    ? 'Sudah bisa diklaim via WhatsApp!'
                    : `Butuh ${8 - displayCount} stamp lagi.`}
                </p>
              </div>
            </div>
            <a
              href={buildWhatsAppLoyaltyClaimUrl({
                stampCount: totalCount,
                pendingCount,
                claimType: '8th_free',
                stamps: loyalty.stamps,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-3 rounded-full bg-[#25d366] hover:bg-[#1fbd5a] text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 shadow-sm transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Klaim</span>
            </a>
          </div>
        </div>

        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#665c96] font-semibold">
            Progres tersimpan di perangkat ini · Klaim diverifikasi admin via WA 🧸
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildWhatsAppLoyaltyClaimUrl({
                stampCount: totalCount,
                pendingCount,
                claimType:
                  displayCount >= 8
                    ? '8th_free'
                    : displayCount >= 4
                      ? '4th_10pct'
                      : 'verify',
                stamps: loyalty.stamps,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-5 rounded-full bg-[#25d366] hover:bg-[#1fbd5a] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-[0_3px_0_rgba(21,128,61,0.28)] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Klaim / Verifikasi via WA</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigateTab('catalog')}
              className="min-h-[42px] px-5 rounded-full bg-[#ffe055] hover:bg-[#ffd62b] border-2 border-[#7a4c1d]/30 text-[#2c2454] text-xs sm:text-sm font-extrabold shadow-[0_3px_0_rgba(122,76,29,0.2)] transition-colors"
            >
              Belanja & kumpulkan 🍯
            </button>
          </div>
        </div>
      </div>

      {/* History log of recorded stamps */}
      {loyalty.stamps.length > 0 && (
        <div className="cwiyo-ticket rounded-[24px] p-4 sm:p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#2c2454]">
            Riwayat Stamp Tersimpan 📒
          </h3>
          <ul className="divide-y divide-dashed divide-[#ebd074]">
            {loyalty.stamps.map((stamp, idx) => (
              <li
                key={stamp.id}
                className="py-2.5 flex items-start justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-[#2c2454] truncate">
                    {STAMP_EMOJIS[idx % STAMP_EMOJIS.length]} Stamp #{idx + 1} ·{' '}
                    {formatRupiahFromK(stamp.totalK)}
                  </p>
                  <p className="text-xs text-[#5b5282] truncate">
                    {stamp.itemsSummary}
                  </p>
                  <p className="text-[11px] font-semibold text-[#875c08]">
                    {stamp.status === 'pending'
                      ? 'Menunggu verifikasi admin'
                      : 'Terverifikasi'}
                    {' · '}
                    {new Date(stamp.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {stamp.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => onRemovePendingStamp(stamp.id)}
                    className="min-w-[36px] min-h-[36px] rounded-xl text-[#a32555] hover:bg-[#ffeef5] flex items-center justify-center shrink-0 transition-colors"
                    aria-label="Batalkan stamp menunggu verifikasi ini"
                    title="Batalkan jika pesan WA belum terkirim"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
