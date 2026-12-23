import React, { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product, ProductVariant } from '../data';
import { formatRupiahFromK, formatShortK, type CartItem } from '../utils';
import { AppIcon } from './AppIcon';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedAddonId, setSelectedAddonId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (!product) return;
    setSelectedVariantId(product.variants[0]?.id ?? '');
    setSelectedAddonId(null);
    setQuantity(1);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  const groupedVariants = useMemo(() => {
    if (!product) return [];
    const map = new Map<string, ProductVariant[]>();
    product.variants.forEach((v) => {
      const list = map.get(v.type) ?? [];
      list.push(v);
      map.set(v.type, list);
    });
    return Array.from(map.entries());
  }, [product]);

  if (!product) return null;

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  const availableAddons = selectedVariant?.addons ?? [];
  const activeAddon =
    availableAddons.find((a) => a.id === selectedAddonId) ?? null;

  const unitPriceK = selectedVariant.priceK + (activeAddon?.priceK ?? 0);
  const totalPriceK = unitPriceK * quantity;

  const handleSelectVariant = (v: ProductVariant) => {
    setSelectedVariantId(v.id);
    // Reset addon if the newly selected variant doesn't support it
    if (!v.addons || !v.addons.some((a) => a.id === selectedAddonId)) {
      setSelectedAddonId(null);
    }
  };

  const handleAdd = () => {
    const key = [
      product.id,
      selectedVariant.id,
      activeAddon?.id ?? 'none',
    ].join('::');

    onAddToCart({
      key,
      productId: product.id,
      productName: product.name,
      type: selectedVariant.type,
      duration: selectedVariant.duration,
      basePriceK: selectedVariant.priceK,
      unitPriceK,
      addonLabel: activeAddon?.label,
      addonPriceK: activeAddon?.priceK,
      quantity,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#231a47]/45 backdrop-blur-[3px] cwiyo-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[88dvh] bg-gradient-to-b from-[#fffcff] to-[#f4eeff] rounded-t-[30px] sm:rounded-[30px] border-[1.5px] border-[#c8b2f2] shadow-[0_-10px_40px_rgba(52,35,82,0.22)] flex flex-col overflow-hidden cwiyo-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle mobile */}
        <div className="sm:hidden flex justify-center pt-2.5">
          <span className="w-11 h-1.5 rounded-full bg-[#d9cbf5]" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-3 border-b border-[#e5d8fb] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AppIcon
              productId={product.id}
              productName={product.name}
              imageUrl={product.imageUrl}
              size="md"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#68538f]">
                {product.category}
                {product.discountInfo ? ` · ${product.discountInfo}` : ''}
              </p>
              <h2
                id="product-modal-title"
                className="font-display text-xl font-bold text-[#342352] truncate"
              >
                {product.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] rounded-full bg-[#f0e6ff] hover:bg-[#e3d2fc] border border-[#c6adef] text-[#342352] flex items-center justify-center transition-colors shrink-0"
            aria-label="Tutup pilihan produk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: grouped variants */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {product.discountInfo && (
            <div className="rounded-2xl bg-[#fceaf5] border border-[#ebbad8] px-3.5 py-2.5 text-xs font-bold text-[#8c3168]">
              Info Discount: {product.discountInfo}
            </div>
          )}

          {groupedVariants.map(([typeName, variants]) => (
            <div key={typeName} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="inline-block text-xs font-extrabold text-[#5e3d9e] tracking-wide">
                  {typeName}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => handleSelectVariant(variant)}
                      className={`min-h-[60px] p-3 rounded-2xl border-2 text-left transition-all flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a580e8] ${
                        isSelected
                          ? 'bg-[#fceef7] border-[#cf6ea7] shadow-[0_3px_0_rgba(181,76,141,0.2)]'
                          : 'bg-white border-[#ddd0f8] hover:border-[#b08ee8] hover:bg-[#f8f3ff]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="text-xs sm:text-[13px] font-bold text-[#342352] leading-snug">
                          {variant.duration}
                        </span>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-[#cf6ea7] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span className="font-display text-sm sm:text-base font-bold text-[#8c3168] tabular-nums mt-1">
                        {formatRupiahFromK(variant.priceK)}{' '}
                        <span className="text-[11px] font-semibold text-[#6f5a91]">
                          ({formatShortK(variant.priceK)})
                        </span>
                      </span>
                      {variant.note && (
                        <span className="text-[10px] font-medium text-[#6f5a91] mt-0.5 leading-snug">
                          {variant.note}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Optional Addon (contoh: Canva Member -> Designer +2K) */}
          {availableAddons.length > 0 && (
            <div className="pt-1 space-y-2">
              <p className="text-xs font-bold text-[#5b5282]">
                Opsi Tambahan
              </p>
              {availableAddons.map((addon) => {
                const checked = selectedAddonId === addon.id;
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() =>
                      setSelectedAddonId(checked ? null : addon.id)
                    }
                    className={`w-full min-h-[48px] px-4 py-2.5 rounded-2xl border-2 flex items-center justify-between gap-3 transition-colors ${
                      checked
                        ? 'bg-[#f4eeff] border-[#7e5bef] text-[#2c2454]'
                        : 'bg-white border-dashed border-[#c7b8f5] text-[#453b73] hover:bg-[#faf7ff]'
                    }`}
                    aria-pressed={checked}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[#7e5bef] border-[#7e5bef] text-white'
                            : 'border-[#a78bfa] bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                      </span>
                      <span className="text-sm font-bold">
                        Tambah {addon.label}
                      </span>
                    </div>
                    <span className="font-display text-sm font-bold text-[#5b3fa6] tabular-nums">
                      +{formatRupiahFromK(addon.priceK)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quantity selector */}
          <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#d4e5f7]">
            <div>
              <p className="text-sm font-bold text-[#2c2454]">Jumlah</p>
              <p className="text-xs text-[#665c96]">
                {selectedVariant.type} · {selectedVariant.duration}
                {activeAddon ? ` + ${activeAddon.label}` : ''}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 bg-[#f3f0ff] p-1 rounded-2xl border border-[#d6ccfa]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#2c2454] flex items-center justify-center shadow-sm hover:bg-[#ffeef5] disabled:opacity-40"
                disabled={quantity <= 1}
                aria-label="Kurangi jumlah"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center font-display text-base font-bold text-[#2c2454] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white text-[#2c2454] flex items-center justify-center shadow-sm hover:bg-[#e6f4ff]"
                aria-label="Tambah jumlah"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom action bar */}
        <div className="px-5 py-4 bg-[#f9f5ff] border-t border-[#e5d8fb]">
          <button
            type="button"
            onClick={handleAdd}
            className="w-full min-h-[50px] px-5 rounded-full bg-gradient-to-r from-[#cf69a6] via-[#a667db] to-[#7476e0] hover:brightness-95 text-white font-display text-[15px] font-bold flex items-center justify-center gap-2 shadow-[0_4px_0_rgba(94,61,158,0.28)] active:translate-y-[1px] transition-all"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>
              Tambah ke Keranjang · {formatRupiahFromK(totalPriceK)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
