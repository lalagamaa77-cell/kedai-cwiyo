import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gift,
  MessageCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { STORE_INFO, type CloudLoyaltyCard } from '../data';
import { subscribeLoyaltyCardByPhone } from '../firebase';
import {
  buildWhatsAppLoyaltyClaimUrl,
  formatRupiahFromK,
  formatWhatsAppDisplay,
  isValidWhatsAppPhone,
  normalizeWhatsAppPhone,
  readStorage,
  writeStorage,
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

const SAVED_PHONE_KEY = 'cwiyo_loyalty_phone_v1';

export const LoyaltySection: React.FC<LoyaltySectionProps> = ({
  loyalty,
  onRemovePendingStamp,
  onNavigateTab,
}) => {
  const totalSlots = STORE_INFO.loyaltyTotalStamps;

  const [phoneInput, setPhoneInput] = useState<string>(() =>
    readStorage<string>(SAVED_PHONE_KEY, ''),
  );
  const [activePhone, setActivePhone] = useState<string>(() =>
    normalizeWhatsAppPhone(readStorage<string>(SAVED_PHONE_KEY, '')),
  );
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [checking, setChecking] = useState<boolean>(false);
  const [cloudCard, setCloudCard] = useState<CloudLoyaltyCard | null>(null);
  const [lookupDone, setLookupDone] = useState<boolean>(false);

  useEffect(() => {
    if (!activePhone || !isValidWhatsAppPhone(activePhone)) {
      setCloudCard(null);
      setLookupDone(false);
      setChecking(false);
      return;
    }
    setChecking(true);
    setLookupDone(false);
    const unsub = subscribeLoyaltyCardByPhone(
      activePhone,
      (card) => {
        setCloudCard(card);
        setChecking(false);
        setLookupDone(true);
      },
      () => {
        setCloudCard(null);
        setChecking(false);
        setLookupDone(true);
      },
    );
    return () => unsub();
  }, [activePhone]);

  const handleCheckPhone = (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError(null);
    const normalized = normalizeWhatsAppPhone(phoneInput);
    if (!isValidWhatsAppPhone(normalized)) {
      setPhoneError(
        'Masukkan nomor WhatsApp yang valid (contoh: 081234567890).',
      );
      return;
    }
    writeStorage(SAVED_PHONE_KEY, normalized);
    setActivePhone(normalized);
  };

  const handleClearPhone = () => {
    setPhoneInput('');
    setActivePhone('');
    setCloudCard(null);
    setLookupDone(false);
    setPhoneError(null);
    writeStorage(SAVED_PHONE_KEY, '');
  };

  // Use live Firestore admin-verified card when customer checked their WA number & found it;
  // otherwise gracefully display local device stamps.
  const isCloudMode = Boolean(activePhone && cloudCard);
  const localStamps = loyalty.stamps.slice(0, totalSlots);
  const pendingCount = isCloudMode
    ? 0
    : loyalty.stamps.filter((s) => s.status === 'pending').length;
  const totalCount = isCloudMode ? cloudCard!.stampCount : loyalty.stamps.length;
  const displayCount = Math.min(totalSlots, totalCount);
  const progressPct = Math.round((displayCount / totalSlots) * 100);

  const buildClaimUrl = (claimType: 'verify' | '4th_10pct' | '8th_free') => {
    if (isCloudMode && cloudCard) {
      const syntheticStamps: StampRecord[] = cloudCard.history
        .filter((h) => h.delta > 0)
        .slice(0, totalSlots)
        .map((h, i) => ({
          id: `cloud-${i}`,
          createdAt: h.date,
          totalK: STORE_INFO.loyaltyMinPurchaseK,
          itemsSummary: h.note,
          status: 'verified',
        }));
      const baseUrl = buildWhatsAppLoyaltyClaimUrl({
        stampCount: cloudCard.stampCount,
        pendingCount: 0,
        claimType,
        stamps: syntheticStamps,
      });
      const extraText = encodeURIComponent(
        `\nNomor WA Loyalty: ${formatWhatsAppDisplay(cloudCard.phone)}` +
          (cloudCard.customerName ? ` (${cloudCard.customerName})` : ''),
      );
      return `${baseUrl}${extraText}`;
    }
    return buildWhatsAppLoyaltyClaimUrl({
      stampCount: totalCount,
      pendingCount,
      claimType,
      stamps: loyalty.stamps,
    });
  };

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
            per order untuk dapat 1 stamp. Masukkan nomor WhatsApp-mu di bawah
            untuk cek stamp resmi dari admin secara <em>real-time</em>!
          </p>
        </div>

        <div className="shrink-0 cwiyo-float hidden sm:block">
          <HoneyBearIcon className="w-20 h-20 drop-shadow-sm" />
        </div>
      </div>

      {/* WA Lookup Card */}
      <div className="rounded-[24px] bg-white/95 border-2 border-[#f0d677] shadow-[0_6px_18px_rgba(145,112,26,0.12)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#2c2454]">
              Cek Stamp Pakai Nomor WhatsApp 📱
            </h3>
            <p className="text-xs text-[#665c96]">
              Stamp yang ditambahkan admin tersimpan permanen per nomor WA.
            </p>
          </div>
          {activePhone && (
            <button
              type="button"
              onClick={handleClearPhone}
              className="min-h-[34px] px-3 rounded-full bg-[#f5efff] hover:bg-[#e9dfff] text-[#5b3fa6] text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Ganti WA</span>
            </button>
          )}
        </div>

        <form onSubmit={handleCheckPhone} className="flex gap-2">
          <input
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            placeholder="Contoh: 081234567890"
            className="flex-1 min-w-0 min-h-[44px] px-4 rounded-2xl bg-[#fffef5] border-2 border-[#ebd065] text-sm font-bold text-[#2c2454] placeholder:text-[#9c8c5e] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            inputMode="tel"
            aria-label="Nomor WhatsApp untuk cek stamp"
          />
          <button
            type="submit"
            disabled={checking}
            className="min-h-[44px] px-4 sm:px-5 rounded-2xl bg-gradient-to-r from-[#ff4d9e] to-[#8d5cf6] hover:brightness-95 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            <span>{checking ? 'Cek...' : 'Cek Stamp'}</span>
          </button>
        </form>

        {phoneError && (
          <p className="text-xs font-bold text-[#a32555]">{phoneError}</p>
        )}

        {activePhone && lookupDone && !checking && !cloudCard && (
          <div className="rounded-2xl bg-[#fff8dc] border border-[#ebd065] p-3 text-xs text-[#664f19] flex flex-wrap items-center justify-between gap-2">
            <span>
              Nomor{' '}
              <strong className="font-mono">
                {formatWhatsAppDisplay(activePhone)}
              </strong>{' '}
              belum punya stamp dari admin. Kirim bukti order min. Rp15.000 ke
              WA ya!
            </span>
            <a
              href={buildWhatsAppLoyaltyClaimUrl({
                stampCount: 0,
                pendingCount: 0,
                claimType: 'verify',
                stamps: [],
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#15803d] font-extrabold hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Hubungi Admin</span>
            </a>
          </div>
        )}

        {isCloudMode && cloudCard && (
          <div className="rounded-2xl bg-[#ecfdf5] border border-[#86efac] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#14532d]">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0" />
              <span>
                Data Resmi Admin ·{' '}
                {cloudCard.customerName ? `${cloudCard.customerName} · ` : ''}
                <span className="font-mono">
                  {formatWhatsAppDisplay(cloudCard.phone)}
                </span>
              </span>
            </div>
            {cloudCard.lastNote && (
              <span className="text-[11px] font-semibold text-[#166534]">
                Catatan: {cloudCard.lastNote}
              </span>
            )}
          </div>
        )}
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
                {isCloudMode
                  ? 'Stamp Terverifikasi Admin ✨'
                  : 'Progres Stamp-mu ✨'}
              </p>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#2c2454] tabular-nums">
                {displayCount} / {totalSlots}{' '}
                <span className="text-base font-semibold text-[#7a6b9e]">
                  stamp
                </span>
              </p>
            </div>
          </div>

          {isCloudMode ? (
            <div className="px-3.5 py-1.5 rounded-full bg-[#dcfce7] border border-[#86efac] text-xs font-extrabold text-[#15803d]">
              {displayCount >= 8
                ? '🎁 Siap Klaim Free 1 App!'
                : displayCount >= 4
                  ? '🌷 Siap Klaim Diskon 10%!'
                  : '✅ Terhubung ke WA'}
            </div>
          ) : pendingCount > 0 ? (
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
            const localRecord: StampRecord | undefined = localStamps[idx];
            const isReward4 = slotNumber === 4;
            const isReward8 = slotNumber === 8;
            const emoji = STAMP_EMOJIS[idx] ?? '🌼';

            const state: 'verified' | 'pending' | 'empty' = isCloudMode
              ? slotNumber <= displayCount
                ? 'verified'
                : 'empty'
              : localRecord
                ? localRecord.status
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
              href={buildClaimUrl('4th_10pct')}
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
              href={buildClaimUrl('8th_free')}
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
            {isCloudMode
              ? 'Disinkronkan langsung dari data Admin Kedai Cwiyo 🍯'
              : 'Cek nomor WA di atas untuk lihat stamp resmi dari admin 🧸'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildClaimUrl(
                displayCount >= 8
                  ? '8th_free'
                  : displayCount >= 4
                    ? '4th_10pct'
                    : 'verify',
              )}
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

      {/* Cloud stamp history log */}
      {isCloudMode && cloudCard && cloudCard.history.length > 0 && (
        <div className="cwiyo-ticket rounded-[24px] p-4 sm:p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#2c2454]">
            Riwayat Stamp Resmi Admin 📒
          </h3>
          <ul className="divide-y divide-dashed divide-[#ebd074]">
            {cloudCard.history.slice(0, 10).map((entry, idx) => (
              <li
                key={`${entry.date}-${idx}`}
                className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#2c2454] truncate">
                    {entry.note}
                  </p>
                  <p className="text-[11px] text-[#7c5c17]">
                    {new Date(entry.date).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold tabular-nums shrink-0 ${
                    entry.delta > 0
                      ? 'bg-[#dcfce7] text-[#15803d]'
                      : entry.delta < 0
                        ? 'bg-[#ffe4ec] text-[#b82863]'
                        : 'bg-[#f3efff] text-[#5b3fa6]'
                  }`}
                >
                  {entry.delta > 0 ? `+${entry.delta}` : entry.delta}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Local device history log when not in cloud mode */}
      {!isCloudMode && loyalty.stamps.length > 0 && (
        <div className="cwiyo-ticket rounded-[24px] p-4 sm:p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-[#2c2454]">
            Riwayat Stamp di Perangkat Ini 📒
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
