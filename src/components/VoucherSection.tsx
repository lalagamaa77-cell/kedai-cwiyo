import React, { useState } from 'react';
import {
  Award,
  Check,
  ChevronRight,
  Copy,
  Tag,
  Ticket,
} from 'lucide-react';
import type { Voucher } from '../data';
import { formatRupiahFromK } from '../utils';
import type { ActiveTab } from './ProfileHeader';

interface VoucherSectionProps {
  vouchers: Voucher[];
  onApplyVoucherToCart: (code: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onNotify: (msg: string) => void;
}

export const VoucherSection: React.FC<VoucherSectionProps> = ({
  vouchers,
  onApplyVoucherToCart,
  onNavigateTab,
  onNotify,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const activeVouchers = vouchers.filter((v) => v.active);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      onNotify(`Kode ${code} berhasil disalin! 💗`);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      onNotify(`Salin manual kode: ${code}`);
    }
  };

  return (
    <section aria-label="Voucher Promo" className="space-y-6">
      <div className="space-y-1.5 px-1">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff3b0] border border-[#5b3fa6]/30 text-[11px] font-extrabold tracking-wide text-[#2c2454]">
          PROMO LAGI BERLAKU 🎀
        </span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2454]">
          Voucher buat kamu
        </h2>
      </div>

      {activeVouchers.length === 0 ? (
        <div className="cwiyo-ticket-pink rounded-[26px] p-8 sm:p-10 text-center space-y-2.5">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#ffe6f0] flex items-center justify-center text-3xl">
            🧸
          </div>
          <h3 className="font-display text-2xl font-bold text-[#2c2454]">
            Coming soon 🧸
          </h3>
          <p className="text-sm text-[#5b5282] max-w-md mx-auto leading-relaxed">
            Saat ini belum ada voucher aktif. Pantau terus halaman ini dan X{' '}
            <strong className="text-[#3478b5]">@thesleepybean</strong> buat
            info kode promo terbaru dari Kedai Cwiyo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeVouchers.map((voucher) => {
            const isCopied = copiedCode === voucher.code;
            const stubText =
              voucher.stubLabel ??
              (voucher.discountType === 'fixed'
                ? `${voucher.value}K OFF`
                : `${voucher.value}% OFF`);

            return (
              <article
                key={voucher.code}
                className="relative bg-white rounded-[24px] border-2 border-dashed border-[#ed90b5] shadow-[0_6px_20px_rgba(196,54,107,0.08)] flex overflow-hidden"
              >
                {/* Main left ticket */}
                <div className="flex-1 p-5 space-y-3">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#665c96]">
                      Voucher
                    </p>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#c4366b] leading-tight">
                      {voucher.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5b5282] mt-0.5">
                      {voucher.description ||
                        `Min. belanja ${formatRupiahFromK(voucher.minPurchaseK)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="min-h-[38px] px-3.5 rounded-full border-2 border-[#7eb7e6] bg-[#f4faff] inline-flex items-center font-display font-bold text-xs sm:text-sm tracking-wide text-[#2c2454]">
                      {voucher.code}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleCopy(voucher.code)}
                      className="min-h-[38px] px-3.5 rounded-full border-2 border-[#5b3fa6]/60 bg-white hover:bg-[#fff3b0] text-[#2c2454] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#15803d]" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin kode</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onApplyVoucherToCart(voucher.code)}
                      className="min-h-[38px] px-3.5 rounded-full bg-[#e85d8f] hover:bg-[#d6457a] text-white text-xs font-bold transition-colors"
                    >
                      Pakai
                    </button>
                  </div>
                </div>

                {/* Vertical perforated divider + semicircular notches */}
                <div className="relative w-24 sm:w-28 bg-[#fff6c9] border-l-2 border-dashed border-[#ed90b5] flex flex-col items-center justify-center p-3 text-center shrink-0">
                  <span
                    className="w-5 h-5 rounded-full bg-[#e9e8ff] absolute -top-2.5 -left-2.5"
                    aria-hidden="true"
                  />
                  <span
                    className="w-5 h-5 rounded-full bg-[#e9e8ff] absolute -bottom-2.5 -left-2.5"
                    aria-hidden="true"
                  />
                  <Ticket className="w-5 h-5 text-[#c4366b] mb-1" />
                  <span className="font-display text-lg font-bold text-[#c4366b] leading-none">
                    {stubText}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Little Corner shortcut cards matching reference Image 2 */}
      <div className="space-y-3 pt-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff3b0] border border-[#5b3fa6]/30 text-[11px] font-extrabold tracking-wide text-[#2c2454]">
          🍓 LITTLE CORNER
        </span>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('catalog')}
            className="cwiyo-ticket rounded-[22px] p-4 text-left flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6bb9f0]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-full bg-[#e6f4ff] border-2 border-[#7eb7e6] flex items-center justify-center text-[#3478b5]">
                <Tag className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold text-[#c4366b]">
                LENGKAP
              </span>
            </div>
            <div className="border-t-2 border-dashed border-[#d4e5f7] pt-3 flex items-end justify-between gap-2">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#2c2454]">
                  Pricelist
                </h3>
                <p className="text-xs text-[#5b5282] leading-snug mt-0.5">
                  Daftar aplikasi, paket & harga terbaru
                </p>
              </div>
              <span className="w-7 h-7 rounded-full bg-[#3478b5] text-white flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('loyalty')}
            className="cwiyo-ticket-purple rounded-[22px] p-4 text-left flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a78bfa]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-11 h-11 rounded-full bg-[#f4eeff] border-2 border-[#a78bfa] flex items-center justify-center text-[#5b3fa6]">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-extrabold text-[#5b3fa6]">
                8 STAMP
              </span>
            </div>
            <div className="border-t-2 border-dashed border-[#ddd2fb] pt-3 flex items-end justify-between gap-2">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#2c2454]">
                  Cek Loyalty
                </h3>
                <p className="text-xs text-[#5b5282] leading-snug mt-0.5">
                  Lihat stamp & reward Loyalty Card-mu
                </p>
              </div>
              <span className="w-7 h-7 rounded-full bg-[#5b3fa6] text-white flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};
