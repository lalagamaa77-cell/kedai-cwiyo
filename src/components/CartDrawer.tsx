import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { STORE_INFO, type Voucher } from '../data';
import {
  buildWhatsAppOrderUrl,
  calculateVoucherDiscountK,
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
  vouchers: Voucher[];
  appliedVoucherCode: string | null;
  onSetAppliedVoucherCode: (code: string | null) => void;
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
  vouchers,
  appliedVoucherCode,
  onSetAppliedVoucherCode,
  orderForm,
  onUpdateOrderForm,
  currentStampCount,
  pendingStampCount,
  onConfirmStampSent,
}) => {
  const [voucherInput, setVoucherInput] = useState(appliedVoucherCode ?? '');
  const [voucherFeedback, setVoucherFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [formErrors, setFormErrors] = useState<{
    whatsapp?: string;
    deviceBrand?: string;
    loginLocation?: string;
  }>({});
  const [claimRewardChecked, setClaimRewardChecked] = useState(false);
  const [showSentConfirm, setShowSentConfirm] = useState(false);

  useEffect(() => {
    setVoucherInput(appliedVoucherCode ?? '');
  }, [appliedVoucherCode]);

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

  const appliedVoucher =
    vouchers.find(
      (v) => v.code.toUpperCase() === (appliedVoucherCode ?? '').toUpperCase(),
    ) ?? null;

  const voucherCalc = calculateVoucherDiscountK(appliedVoucher, subtotalK);
  const discountK = voucherCalc.valid ? voucherCalc.discountK : 0;
  const totalK = Math.max(0, subtotalK - discountK);
  const qualifiesForStamp = totalK >= STORE_INFO.loyaltyMinPurchaseK;

  // Next stamp position if user submits this qualifying order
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
    appliedVoucher: voucherCalc.valid ? appliedVoucher : null,
    discountK,
    totalK,
    form: orderForm,
    currentStampCount,
    pendingStampCount,
    qualifiesForStamp,
    claimReward: claimRewardChecked && eligibleReward ? eligibleReward : null,
  });

  const handleApplyVoucher = () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setVoucherFeedback({ type: 'err', text: 'Masukkan kode voucher dulu ya.' });
      return;
    }
    const found = vouchers.find((v) => v.code.toUpperCase() === code);
    if (!found) {
      setVoucherFeedback({
        type: 'err',
        text: 'Kode voucher tidak ditemukan atau belum tersedia.',
      });
      return;
    }
    const check = calculateVoucherDiscountK(found, subtotalK);
    if (!check.valid) {
      setVoucherFeedback({
        type: 'err',
        text: check.reason ?? 'Voucher belum bisa dipakai.',
      });
      return;
    }
    onSetAppliedVoucherCode(found.code);
    setVoucherFeedback({
      type: 'ok',
      text: `${found.code} terpasang, hemat ${formatRupiahFromK(check.discountK)}`,
    });
  };

  const handleRemoveVoucher = () => {
    onSetAppliedVoucherCode(null);
    setVoucherInput('');
    setVoucherFeedback(null);
  };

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
    // Anchor opens wa.me natively without window.open popup blocking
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
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#231a47]/45 backdrop-blur-[3px] cwiyo-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cwiyo-cart-title"
    >
      <div
        className="w-full sm:max-w-md h-[92dvh] sm:h-full bg-gradient-to-b from-[#e5f3ff] via-[#f0ebff] to-[#ffeaf4] rounded-t-[30px] sm:rounded-t-none sm:rounded-l-[30px] border-t-2 sm:border-t-0 sm:border-l-2 border-[#a8d1f2] shadow-[0_-10px_40px_rgba(44,36,84,0.22)] flex flex-col overflow-hidden cwiyo-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar matching Image 5 ("YOUR LITTLE BAG" / "My cart 💗 (N)") */}
        <div className="px-5 pt-4 pb-3 border-b border-[#d4e2f7] flex items-start justify-between gap-3 bg-white/60 backdrop-blur-sm">
          <div>
            <span className="inline-block px-3 py-0.5 rounded-full bg-[#fff3b0] border border-[#5b3fa6]/35 text-[10px] font-extrabold tracking-wider text-[#2c2454]">
              YOUR LITTLE BAG
            </span>
            <h2
              id="cwiyo-cart-title"
              className="font-display text-2xl font-bold text-[#2c2454] mt-1 tabular-nums"
            >
              My cart 💗 <span className="text-[#c4366b]">({totalItemCount})</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] rounded-full bg-[#fff3b0] hover:bg-[#ffe97c] border-2 border-[#5b3fa6]/40 text-[#2c2454] flex items-center justify-center transition-colors shrink-0"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white/90 rounded-[24px] border-2 border-dashed border-[#a8d1f2] p-8 text-center space-y-2.5 my-6">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#ffe6f0] flex items-center justify-center text-[#c4366b]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#2c2454]">
                Keranjang masih kosong
              </h3>
              <p className="text-sm text-[#5b5282]">
                Yuk pilih aplikasi favoritmu di Catalog Order dulu 🧸
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 min-h-[42px] px-5 rounded-full bg-[#e85d8f] text-white text-sm font-bold"
              >
                Pilih Aplikasi
              </button>
            </div>
          ) : (
            <>
              {/* Items list */}
              <div className="bg-white/90 rounded-[24px] border-2 border-dashed border-[#a8d1f2] divide-y divide-dashed divide-[#d4e5f7]">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="p-3.5 flex items-start gap-3"
                  >
                    <AppIcon productId={item.productId} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#2c2454] truncate">
                            {item.productName}
                            {item.isFlashSale && (
                              <span className="ml-1.5 text-[10px] font-extrabold text-[#c4366b]">
                                FLASH
                              </span>
                            )}
                          </h3>
                          <p className="text-xs text-[#5b5282] leading-snug">
                            {item.type} · {item.duration}
                            {item.addonLabel ? ` + ${item.addonLabel}` : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          className="text-xs font-bold text-[#c4366b] hover:underline whitespace-nowrap shrink-0 py-1 px-1"
                        >
                          Hapus
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="font-display text-sm sm:text-base font-bold text-[#c4366b] tabular-nums">
                          {formatRupiahFromK(item.unitPriceK * item.quantity)}
                        </span>

                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            className="w-8 h-8 rounded-lg bg-[#f3f0ff] hover:bg-[#e5ddff] border border-[#c9bdf7] text-[#2c2454] flex items-center justify-center"
                            aria-label={`Kurangi jumlah ${item.productName}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-display text-sm font-bold text-[#2c2454] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            className="w-8 h-8 rounded-lg bg-[#f3f0ff] hover:bg-[#e5ddff] border border-[#c9bdf7] text-[#2c2454] flex items-center justify-center"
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

              {/* Voucher Input */}
              <div className="space-y-2">
                <label
                  htmlFor="cwiyo-voucher-input"
                  className="block text-xs font-bold text-[#2c2454]"
                >
                  Punya kode voucher? 🎟️
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="cwiyo-voucher-input"
                    type="text"
                    value={voucherInput}
                    onChange={(e) => {
                      setVoucherInput(e.target.value.toUpperCase());
                      if (voucherFeedback) setVoucherFeedback(null);
                    }}
                    placeholder="Masukkan kode voucher"
                    className="flex-1 min-h-[44px] px-4 rounded-full bg-white border-2 border-[#7eb7e6] text-sm font-bold uppercase text-[#2c2454] placeholder:normal-case placeholder:font-semibold placeholder:text-[#7c73a6] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="min-h-[44px] px-5 rounded-full bg-white hover:bg-[#fff3b0] border-2 border-[#5b3fa6]/60 text-sm font-bold text-[#2c2454] transition-colors shrink-0"
                  >
                    Pakai
                  </button>
                </div>

                {voucherCalc.valid && appliedVoucher && (
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#146c43] px-1">
                    <span>
                      ✅ {appliedVoucher.code} terpasang, hemat{' '}
                      {formatRupiahFromK(discountK)}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveVoucher}
                      className="text-[#c4366b] hover:underline shrink-0"
                    >
                      Lepas
                    </button>
                  </div>
                )}

                {voucherFeedback?.type === 'err' && (
                  <p className="text-xs font-bold text-[#c4366b] px-1">
                    {voucherFeedback.text}
                  </p>
                )}

                {appliedVoucher && !voucherCalc.valid && (
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#c4366b] px-1">
                    <span>{voucherCalc.reason}</span>
                    <button
                      type="button"
                      onClick={handleRemoveVoucher}
                      className="underline shrink-0"
                    >
                      Lepas
                    </button>
                  </div>
                )}
              </div>

              {/* Subtotal / Discount / Total Summary */}
              <div className="bg-white/90 rounded-[22px] border-2 border-dashed border-[#d6c8fa] p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-[#493f78] font-semibold">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-bold">
                    {formatRupiahFromK(subtotalK)}
                  </span>
                </div>

                {voucherCalc.valid && appliedVoucher && discountK > 0 && (
                  <div className="flex items-center justify-between text-[#146c43] font-semibold">
                    <span>Voucher {appliedVoucher.code}</span>
                    <span className="tabular-nums font-bold">
                      - {formatRupiahFromK(discountK)}
                    </span>
                  </div>
                )}

                <div className="border-t border-dashed border-[#d6c8fa] pt-2 flex items-center justify-between">
                  <span className="font-display text-base font-bold text-[#2c2454]">
                    Total
                  </span>
                  <span className="font-display text-xl font-bold text-[#c4366b] tabular-nums">
                    {formatRupiahFromK(totalK)}
                  </span>
                </div>

                <p className="text-[11px] font-semibold text-[#5b5282] pt-0.5">
                  {qualifiesForStamp
                    ? `Order ini memenuhi syarat +1 stamp loyalty (min. ${formatRupiahFromK(STORE_INFO.loyaltyMinPurchaseK)}).`
                    : `Tambah ${formatRupiahFromK(Math.max(0, STORE_INFO.loyaltyMinPurchaseK - totalK))} lagi untuk dapat +1 stamp loyalty.`}
                </p>

                {eligibleReward && (
                  <label className="mt-2 p-2.5 rounded-xl bg-[#fff8d6] border border-[#ebd065] flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={claimRewardChecked}
                      onChange={(e) => setClaimRewardChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-[#c4366b]"
                    />
                    <span className="text-xs font-bold text-[#2c2454] leading-snug">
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
              <div className="bg-white/95 rounded-[22px] border-2 border-[#a8d1f2] p-4 space-y-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#2c2454]">
                    Data Wajib Sebelum Order
                  </h3>
                  <p className="text-xs text-[#5b5282]">
                    Pembayaran: <strong className="text-[#c4366b]">QRIS Only</strong>
                  </p>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="form-wa"
                    className="block text-xs font-bold text-[#2c2454]"
                  >
                    Nomor WhatsApp <span className="text-[#c4366b]">*</span>
                  </label>
                  <input
                    id="form-wa"
                    type="tel"
                    value={orderForm.whatsapp}
                    onChange={(e) => {
                      onUpdateOrderForm({ whatsapp: e.target.value });
                      if (formErrors.whatsapp) {
                        setFormErrors((prev) => ({ ...prev, whatsapp: undefined }));
                      }
                    }}
                    placeholder="Contoh: 081234567890"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f9fbff] border border-[#b7d6f2] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#6bb9f0]"
                  />
                  {formErrors.whatsapp && (
                    <p className="text-[11px] font-bold text-[#c4366b]">
                      {formErrors.whatsapp}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="form-device"
                    className="block text-xs font-bold text-[#2c2454]"
                  >
                    Merk Device <span className="text-[#c4366b]">*</span>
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
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f9fbff] border border-[#b7d6f2] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#6bb9f0]"
                  />
                  {formErrors.deviceBrand && (
                    <p className="text-[11px] font-bold text-[#c4366b]">
                      {formErrors.deviceBrand}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="form-location"
                    className="block text-xs font-bold text-[#2c2454]"
                  >
                    Lokasi Login (Kota/Kabupaten){' '}
                    <span className="text-[#c4366b]">*</span>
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
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f9fbff] border border-[#b7d6f2] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#6bb9f0]"
                  />
                  {formErrors.loginLocation && (
                    <p className="text-[11px] font-bold text-[#c4366b]">
                      {formErrors.loginLocation}
                    </p>
                  )}
                </div>
              </div>

              {/* Confirmation banner after opening WhatsApp */}
              {showSentConfirm && (
                <div className="bg-[#fff8d6] rounded-[22px] border-2 border-[#e4be51] p-4 space-y-2.5 cwiyo-bounce-in">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#146c43] shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm text-[#2c2454] leading-snug">
                      <p className="font-bold">
                        Sudah kirim pesan ordernya ke WhatsApp?
                      </p>
                      <p className="text-xs text-[#5b5282] mt-0.5">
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
                      className="flex-1 min-h-[40px] px-3 rounded-full bg-[#e85d8f] hover:bg-[#d6457a] text-white text-xs font-bold transition-colors"
                    >
                      Sudah terkirim 💗
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSentConfirm(false)}
                      className="min-h-[40px] px-4 rounded-full bg-white border border-[#d6c278] text-[#2c2454] text-xs font-bold hover:bg-[#fffdf0]"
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
          <div className="px-5 py-4 bg-white/85 backdrop-blur-sm border-t border-[#d4e2f7] space-y-2">
            <a
              href={isFormValid ? waUrl : '#form-wa'}
              target={isFormValid ? '_blank' : undefined}
              rel={isFormValid ? 'noopener noreferrer' : undefined}
              onClick={handleOrderAnchorClick}
              className="w-full min-h-[50px] px-5 rounded-full bg-gradient-to-r from-[#e85d8f] via-[#cf59be] to-[#5b8ee8] hover:brightness-95 text-white font-display text-[15px] font-bold flex items-center justify-center gap-2 shadow-[0_4px_0_rgba(91,63,166,0.28)] active:translate-y-[1px] transition-all"
            >
              <span>Order via WhatsApp 💗</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
            <p className="text-[11px] text-center font-semibold text-[#5b5282]">
              Pembayaran manual via WhatsApp · QRIS Only
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
