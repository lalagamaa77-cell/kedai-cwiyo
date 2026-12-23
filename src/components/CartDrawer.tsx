import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { STORE_INFO } from '../data';
import {
  buildWhatsAppOrderUrl,
  formatRupiahFromK,
  getEligibleReward,
  type CartItem,
  type OrderFormData,
} from '../utils';
import { AppIcon } from './AppIcon';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  orderForm: OrderFormData;
  onUpdateOrderForm: (patch: Partial<OrderFormData>) => void;
  currentStampCount: number;
  pendingStampCount: number;
  onConfirmStampSent: (payload: {
    totalK: number;
    itemsSummary: string;
    rewardClaimed?: '4th_10pct' | '8th_free';
  }) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  orderForm,
  onUpdateOrderForm,
  currentStampCount,
  pendingStampCount,
  onConfirmStampSent,
}) => {
  const [formErrors, setFormErrors] = useState<{
    whatsapp?: string;
    deviceBrand?: string;
    loginLocation?: string;
  }>({});
  const [claimRewardChecked, setClaimRewardChecked] = useState(false);
  const [showSentConfirm, setShowSentConfirm] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowSentConfirm(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotalK = items.reduce(
    (sum, item) => sum + item.unitPriceK * item.quantity,
    0,
  );
  const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalK = subtotalK;
  const qualifiesForStamp = totalK >= STORE_INFO.loyaltyMinPurchaseK;

  const nextStampNumber = currentStampCount + (qualifiesForStamp ? 1 : 0);
  const eligibleReward =
    getEligibleReward(currentStampCount) ?? getEligibleReward(nextStampNumber);

  const isFormValid =
    orderForm.whatsapp.trim().length >= 8 &&
    orderForm.deviceBrand.trim().length >= 2 &&
    orderForm.loginLocation.trim().length >= 2;

  const waUrl = buildWhatsAppOrderUrl({
    items,
    subtotalK,
    appliedVoucher: null,
    discountK: 0,
    totalK,
    form: orderForm,
    currentStampCount,
    pendingStampCount,
    qualifiesForStamp,
    claimReward: claimRewardChecked && eligibleReward ? eligibleReward : null,
  });

  const validateForm = () => {
    const errors: typeof formErrors = {};
    if (orderForm.whatsapp.trim().length < 8) {
      errors.whatsapp = 'Isi nomor WhatsApp yang aktif (min. 8 digit).';
    }
    if (orderForm.deviceBrand.trim().length < 2) {
      errors.deviceBrand = 'Isi merk & tipe device (contoh: iPhone 13).';
    }
    if (orderForm.loginLocation.trim().length < 2) {
      errors.loginLocation = 'Isi Kota/Kabupaten lokasi login.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOrderAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!validateForm()) {
      e.preventDefault();
      return;
    }
    setShowSentConfirm(true);
  };

  const handleConfirmSent = () => {
    if (qualifiesForStamp) {
      const summary = items
        .map((it) => `${it.productName} ${it.duration} (x${it.quantity})`)
        .join(', ');
      onConfirmStampSent({
        totalK,
        itemsSummary: summary,
        rewardClaimed:
          claimRewardChecked && eligibleReward ? eligibleReward : undefined,
      });
    }
    setShowSentConfirm(false);
    setClaimRewardChecked(false);
    onClearCart();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#271842]/50 backdrop-blur-[3px] cwiyo-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cwiyo-cart-title"
    >
      <div
        className="w-full sm:max-w-md h-[92dvh] sm:h-full bg-gradient-to-b from-[#f5eeff] via-[#eee8ff] to-[#fcebf5] rounded-t-[30px] sm:rounded-t-none sm:rounded-l-[30px] border-t-2 sm:border-t-0 sm:border-l-2 border-[#cbb2f2] shadow-[0_-10px_40px_rgba(52,35,82,0.24)] flex flex-col overflow-hidden cwiyo-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-5 pt-4 pb-3 border-b border-[#dfd0fa] flex items-start justify-between gap-3 bg-white/70 backdrop-blur-sm">
          <div>
            <p className="text-[11px] font-bold tracking-wide text-[#6d4ac2]">
              Your Little Bag
            </p>
            <h2
              id="cwiyo-cart-title"
              className="font-display text-2xl font-bold text-[#342352] mt-0.5 tabular-nums flex items-center gap-2"
            >
              <span>Keranjang</span>
              <span className="text-[#9c3870]">({totalItemCount})</span>
              <span className="text-xl cwiyo-swan-swim" aria-hidden="true">
                🦢
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] rounded-full bg-[#f0e6ff] hover:bg-[#e2d2fc] border border-[#c6adef] text-[#342352] flex items-center justify-center transition-colors shrink-0"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white/90 rounded-[24px] border border-[#d6c2f5] p-8 text-center space-y-2.5 my-6">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#f4e8ff] flex items-center justify-center text-[#7c4cc9]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#342352]">
                Keranjang masih kosong
              </h3>
              <p className="text-sm text-[#5f4d80]">
                Yuk pilih aplikasi favoritmu di Catalog Order dulu.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 min-h-[42px] px-5 rounded-full bg-gradient-to-r from-[#d46ea7] to-[#8d63d9] text-white text-sm font-bold"
              >
                Pilih Aplikasi
              </button>
            </div>
          ) : (
            <>
              {/* Items list */}
              <div className="bg-white/92 rounded-[24px] border border-[#d4bdf5] divide-y divide-dashed divide-[#e0d2f8]">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="p-3.5 flex items-start gap-3"
                  >
                    <AppIcon
                      productId={item.productId}
                      productName={item.productName}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#342352] truncate">
                            {item.productName}
                          </h3>
                          <p className="text-xs text-[#5f4d80] leading-snug">
                            {item.type} · {item.duration}
                            {item.addonLabel ? ` + ${item.addonLabel}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          className="text-xs font-bold text-[#9c3870] hover:underline whitespace-nowrap shrink-0 py-1 px-1"
                        >
                          Hapus
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="font-display text-sm sm:text-base font-bold text-[#8c3168] tabular-nums">
                          {formatRupiahFromK(item.unitPriceK * item.quantity)}
                        </span>

                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            className="w-8 h-8 rounded-lg bg-[#f2ebff] hover:bg-[#e3d4fc] border border-[#cbb4f2] text-[#342352] flex items-center justify-center"
                            aria-label={`Kurangi jumlah ${item.productName}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-display text-sm font-bold text-[#342352] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            className="w-8 h-8 rounded-lg bg-[#f2ebff] hover:bg-[#e3d4fc] border border-[#cbb4f2] text-[#342352] flex items-center justify-center"
                            aria-label={`Tambah jumlah ${item.productName}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Summary */}
              <div className="bg-white/92 rounded-[22px] border border-[#d6c2f5] p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-[#513b78] font-semibold">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-bold">
                    {formatRupiahFromK(subtotalK)}
                  </span>
                </div>

                <div className="border-t border-dashed border-[#dac8f7] pt-2 flex items-center justify-between">
                  <span className="font-display text-base font-bold text-[#342352]">
                    Total
                  </span>
                  <span className="font-display text-xl font-bold text-[#8c3168] tabular-nums">
                    {formatRupiahFromK(totalK)}
                  </span>
                </div>

                <p className="text-[11px] font-semibold text-[#5f4d80] pt-0.5">
                  Jika ada info discount aktif di pricelist, potongan akan
                  dikonfirmasi admin lewat WhatsApp.
                </p>

                <p className="text-[11px] font-semibold text-[#5f4d80]">
                  {qualifiesForStamp
                    ? `Order ini memenuhi syarat +1 stamp loyalty (min. ${formatRupiahFromK(STORE_INFO.loyaltyMinPurchaseK)}).`
                    : `Tambah ${formatRupiahFromK(Math.max(0, STORE_INFO.loyaltyMinPurchaseK - totalK))} lagi untuk dapat +1 stamp loyalty.`}
                </p>

                {eligibleReward && (
                  <label className="mt-2 p-2.5 rounded-xl bg-[#f5efff] border border-[#cbb4f2] flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={claimRewardChecked}
                      onChange={(e) => setClaimRewardChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#8d63d9]"
                    />
                    <span className="text-xs font-bold text-[#342352] leading-snug">
                      Klaim reward{' '}
                      {eligibleReward === '8th_free'
                        ? STORE_INFO.loyaltyReward8
                        : STORE_INFO.loyaltyReward4}{' '}
                      di pesan WhatsApp (dicek admin, harga belum dipotong
                      otomatis)
                    </span>
                  </label>
                )}
              </div>

              {/* Mandatory checkout form */}
              <div className="bg-white/95 rounded-[22px] border border-[#c7b0f0] p-4 space-y-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#342352]">
                    Data Wajib Sebelum Order
                  </h3>
                  <p className="text-xs text-[#5f4d80]">
                    Pembayaran:{' '}
                    <strong className="text-[#9c3870]">QRIS Only</strong>
                  </p>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="form-wa"
                    className="block text-xs font-bold text-[#342352]"
                  >
                    Nomor WhatsApp <span className="text-[#9c3870]">*</span>
                  </label>
                  <input
                    id="form-wa"
                    type="tel"
                    value={orderForm.whatsapp}
                    onChange={(e) => {
                      onUpdateOrderForm({ whatsapp: e.target.value });
                      if (formErrors.whatsapp) {
                        setFormErrors((prev) => ({
                          ...prev,
                          whatsapp: undefined,
                        }));
                      }
                    }}
                    placeholder="Contoh: 081234567890"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#faf7ff] border border-[#cbb4f2] text-sm font-semibold text-[#342352] focus:outline-none focus:ring-2 focus:ring-[#a580e8]"
                  />
                  {formErrors.whatsapp && (
                    <p className="text-[11px] font-bold text-[#9c3870]">
                      {formErrors.whatsapp}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="form-device"
                    className="block text-xs font-bold text-[#342352]"
                  >
                    Merk Device <span className="text-[#9c3870]">*</span>
                  </label>
                  <input
                    id="form-device"
                    type="text"
                    value={orderForm.deviceBrand}
                    onChange={(e) => {
                      onUpdateOrderForm({ deviceBrand: e.target.value });
                      if (formErrors.deviceBrand) {
                        setFormErrors((prev) => ({
                          ...prev,
                          deviceBrand: undefined,
                        }));
                      }
                    }}
                    placeholder="Contoh: iPhone 13 / Samsung A55"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#faf7ff] border border-[#cbb4f2] text-sm font-semibold text-[#342352] focus:outline-none focus:ring-2 focus:ring-[#a580e8]"
                  />
                  {formErrors.deviceBrand && (
                    <p className="text-[11px] font-bold text-[#9c3870]">
                      {formErrors.deviceBrand}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="form-location"
                    className="block text-xs font-bold text-[#342352]"
                  >
                    Lokasi Login (Kota/Kabupaten){' '}
                    <span className="text-[#9c3870]">*</span>
                  </label>
                  <input
                    id="form-location"
                    type="text"
                    value={orderForm.loginLocation}
                    onChange={(e) => {
                      onUpdateOrderForm({ loginLocation: e.target.value });
                      if (formErrors.loginLocation) {
                        setFormErrors((prev) => ({
                          ...prev,
                          loginLocation: undefined,
                        }));
                      }
                    }}
                    placeholder="Contoh: Kota Bandung"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#faf7ff] border border-[#cbb4f2] text-sm font-semibold text-[#342352] focus:outline-none focus:ring-2 focus:ring-[#a580e8]"
                  />
                  {formErrors.loginLocation && (
                    <p className="text-[11px] font-bold text-[#9c3870]">
                      {formErrors.loginLocation}
                    </p>
                  )}
                </div>
              </div>

              {/* Confirmation banner after opening WhatsApp */}
              {showSentConfirm && (
                <div className="bg-[#f5efff] rounded-[22px] border border-[#b897ea] p-4 space-y-2.5 cwiyo-bounce-in">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#146c43] shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm text-[#342352] leading-snug">
                      <p className="font-bold">
                        Sudah kirim pesan ordernya ke WhatsApp?
                      </p>
                      <p className="text-xs text-[#5f4d80] mt-0.5">
                        {qualifiesForStamp
                          ? 'Konfirmasi untuk mencatat +1 stamp berstatus "menunggu verifikasi admin" dan mengosongkan keranjang.'
                          : 'Konfirmasi untuk mengosongkan keranjang setelah pesan terkirim.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmSent}
                      className="flex-1 min-h-[40px] px-3 rounded-full bg-gradient-to-r from-[#d46ea7] to-[#8d63d9] text-white text-xs font-bold transition-colors"
                    >
                      Sudah terkirim
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSentConfirm(false)}
                      className="min-h-[40px] px-4 rounded-full bg-white border border-[#cbb4f2] text-[#342352] text-xs font-bold hover:bg-[#faf6ff]"
                    >
                      Belum
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Fixed bottom checkout CTA */}
        {items.length > 0 && (
          <div className="px-5 py-4 bg-white/88 backdrop-blur-sm border-t border-[#dfd0fa] space-y-2">
            <a
              href={isFormValid ? waUrl : '#form-wa'}
              target={isFormValid ? '_blank' : undefined}
              rel={isFormValid ? 'noopener noreferrer' : undefined}
              onClick={handleOrderAnchorClick}
              className="w-full min-h-[50px] px-5 rounded-full bg-gradient-to-r from-[#cf69a6] via-[#a667db] to-[#7476e0] hover:brightness-95 text-white font-display text-[15px] font-bold flex items-center justify-center gap-2 shadow-[0_4px_0_rgba(94,61,158,0.28)] active:translate-y-[1px] transition-all"
            >
              <span>Order via WhatsApp</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
            <p className="text-[11px] text-center font-semibold text-[#5f4d80]">
              Pembayaran manual via WhatsApp · QRIS Only
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
