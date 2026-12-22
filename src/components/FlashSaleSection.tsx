import React, { useEffect, useState } from 'react';
import { Clock, Plus, Zap } from 'lucide-react';
import type { FlashSaleItem } from '../data';
import { formatRupiahFromK, type CartItem } from '../utils';
import { AppIcon } from './AppIcon';
import type { ActiveTab } from './ProfileHeader';

interface FlashSaleSectionProps {
  flashSales: FlashSaleItem[];
  onAddToCart: (item: CartItem) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

function getCountdownParts(endsAtIso: string, nowMs: number) {
  const diff = Math.max(0, new Date(endsAtIso).getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    expired: diff <= 0,
    hh: String(hours).padStart(2, '0'),
    mm: String(mins).padStart(2, '0'),
    ss: String(secs).padStart(2, '0'),
  };
}

export const FlashSaleSection: React.FC<FlashSaleSectionProps> = ({
  flashSales,
  onAddToCart,
  onNavigateTab,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (flashSales.length === 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [flashSales.length]);

  const activeItems = flashSales.filter(
    (item) => new Date(item.endsAt).getTime() > nowMs && item.quota > 0,
  );

  const primaryEnd =
    activeItems.length > 0
      ? activeItems.reduce(
          (earliest, item) =>
            new Date(item.endsAt).getTime() < new Date(earliest).getTime()
              ? item.endsAt
              : earliest,
          activeItems[0].endsAt,
        )
      : null;

  const countdown = primaryEnd ? getCountdownParts(primaryEnd, nowMs) : null;

  return (
    <section aria-label="Flash Sale" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e6f4ff] border border-[#7eb7e6] text-[11px] font-extrabold tracking-wide text-[#2c2454]">
            <Zap className="w-3.5 h-3.5 text-[#e85d8f]" />
            <span>SPECIAL DROP 🎀</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2454]">
            Flash Sale Cwiyo
          </h2>
        </div>

        {countdown && !countdown.expired && (
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2c2454] text-white shadow-sm"
            aria-label={`Berakhir dalam ${countdown.hh} jam ${countdown.mm} menit ${countdown.ss} detik`}
          >
            <Clock className="w-3.5 h-3.5 text-[#fff3b0]" />
            <span className="font-display text-xs sm:text-sm font-bold tabular-nums tracking-wider text-[#fff3b0]">
              {countdown.hh} : {countdown.mm} : {countdown.ss}
            </span>
          </div>
        )}
      </div>

      {activeItems.length === 0 ? (
        <div className="cwiyo-ticket rounded-[26px] p-8 sm:p-10 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#e6f4ff] flex items-center justify-center text-3xl">
            🧸
          </div>
          <h3 className="font-display text-2xl font-bold text-[#2c2454]">
            Coming soon 🧸
          </h3>
          <p className="text-sm text-[#5b5282] max-w-md mx-auto leading-relaxed">
            Belum ada promo flash sale yang berjalan saat ini. Sementara itu,
            kamu bisa cek semua paket lengkap di tab Catalog Order ya!
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab('catalog')}
            className="mt-1 min-h-[44px] px-6 rounded-full bg-[#e85d8f] hover:bg-[#d6457a] text-white text-sm font-bold shadow-[0_3px_0_#b63063] transition-colors"
          >
            Lihat Catalog Order
          </button>
        </div>
      ) : (
        <div className="cwiyo-ticket-purple rounded-[26px] p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeItems.map((item) => {
              const discountPct = Math.round(
                ((item.originalPriceK - item.salePriceK) / item.originalPriceK) *
                  100,
              );
              const itemCountdown = getCountdownParts(item.endsAt, nowMs);

              return (
                <article
                  key={item.id}
                  className="bg-[#fff9db] rounded-[20px] border-2 border-dashed border-[#f2c96b] p-3.5 sm:p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AppIcon
                      productId={item.productId}
                      productName={item.productName}
                      size="md"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="font-display text-base font-bold text-[#2c2454] truncate">
                        {item.productName}
                      </h3>
                      <p className="text-xs font-semibold text-[#5b5282] truncate">
                        {item.type} · {item.duration}
                      </p>

                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-base font-bold text-[#c4366b] tabular-nums">
                          {formatRupiahFromK(item.salePriceK)}
                        </span>
                        <span className="text-xs text-[#7c73a6] line-through tabular-nums">
                          {formatRupiahFromK(item.originalPriceK)}
                        </span>
                        {discountPct > 0 && (
                          <span className="text-[11px] font-extrabold text-[#c4366b]">
                            -{discountPct}%
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] font-semibold text-[#5b5282] tabular-nums">
                        Sisa {item.quota} kuota · {itemCountdown.hh}:
                        {itemCountdown.mm}:{itemCountdown.ss}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onAddToCart({
                        key: `fs::${item.id}`,
                        productId: item.productId,
                        productName: item.productName,
                        type: item.type,
                        duration: item.duration,
                        basePriceK: item.salePriceK,
                        unitPriceK: item.salePriceK,
                        quantity: 1,
                        isFlashSale: true,
                      })
                    }
                    className="min-w-[44px] min-h-[44px] rounded-full bg-[#e85d8f] hover:bg-[#d6457a] text-white flex items-center justify-center shadow-[0_3px_0_#b63063] shrink-0 transition-transform active:scale-95"
                    aria-label={`Tambah flash sale ${item.productName} ke keranjang`}
                  >
                    <Plus className="w-5 h-5" strokeWidth={2.8} />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
