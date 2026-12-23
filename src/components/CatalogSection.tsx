import React, { useMemo } from 'react';
import { Pencil, Percent, Plus, Search, X } from 'lucide-react';
import {
  CATEGORIES,
  type DiscountInfoSetting,
  type Product,
  type ProductCategory,
} from '../data';
import { formatRupiahFromK, getMinPriceK } from '../utils';
import { AppIcon } from './AppIcon';
import {
  FairyCrownDivider,
  GardenCornerVine,
  PondWaveDivider,
} from './SwanOrnaments';

interface CatalogSectionProps {
  products: Product[];
  discountInfo: DiscountInfoSetting;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: ProductCategory;
  onCategoryChange: (cat: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
  isAdmin?: boolean;
  onAdminManage?: () => void;
  onAdminEditProduct?: (product: Product) => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  discountInfo,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onSelectProduct,
  isAdmin = false,
  onAdminManage,
  onAdminEditProduct,
}) => {
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchCategory =
        selectedCategory === 'Semua' || product.category === selectedCategory;
      if (!matchCategory) return false;
      if (!q) return true;
      const hay = [
        product.name,
        product.category,
        product.subtitle ?? '',
        product.discountInfo ?? '',
        ...product.variants.map((v) => `${v.type} ${v.duration}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [products, searchQuery, selectedCategory]);

  return (
    <section aria-label="Catalog Order" className="space-y-4">
      {/* Editable Manual Discount Info Card (Swan Garden Fairy style) */}
      {discountInfo.enabled && (
        <div className="cwiyo-swan-card rounded-[26px] px-4 py-4 sm:px-6 sm:py-5 overflow-hidden">
          <GardenCornerVine
            side="left"
            className="absolute top-0 left-0 opacity-85"
          />
          <GardenCornerVine
            side="right"
            className="absolute top-0 right-0 opacity-85"
          />
          <div className="relative flex items-start gap-3 sm:gap-4">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#e7d6ff] via-[#fcdff0] to-[#d9e7ff] border border-[#c7aee9] flex items-center justify-center text-[#6e42b5] shrink-0 shadow-xs">
              <Percent className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#342352] leading-snug">
                  {discountInfo.title}
                </h2>
                {discountInfo.highlight && (
                  <span className="text-xs font-extrabold text-[#9c3870]">
                    · {discountInfo.highlight}
                  </span>
                )}
              </div>
              {discountInfo.message && (
                <p className="text-xs sm:text-sm font-semibold text-[#564375] leading-relaxed whitespace-pre-line">
                  {discountInfo.message}
                </p>
              )}
            </div>
            <span
              className="hidden sm:inline-block text-2xl cwiyo-swan-swim shrink-0 pt-0.5"
              aria-hidden="true"
            >
              🦢
            </span>
          </div>
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <label htmlFor="cwiyo-search" className="sr-only">
          Cari aplikasi premium
        </label>
        <Search
          className="w-4 h-4 text-[#7859b8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="cwiyo-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari Netflix, HBO, Canva, ChatGPT, CapCut..."
          className="w-full min-h-[46px] pl-11 pr-11 rounded-2xl bg-white/92 backdrop-blur-md border-[1.5px] border-[#cbb4f2] text-sm font-semibold text-[#342352] placeholder:text-[#8472a6] shadow-[0_4px_14px_rgba(78,50,140,0.08)] focus:outline-none focus:border-[#8d63d9] focus:ring-2 focus:ring-[#e2d4fa]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#7859b8] hover:bg-[#f1e9ff] transition-colors"
            aria-label="Hapus pencarian"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Interactive category filter buttons */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 border-[1.5px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a580e8] ${
                isActive
                  ? 'bg-gradient-to-r from-[#8d63d9] to-[#d96ea8] border-[#7850c4] text-white shadow-[0_4px_12px_rgba(120,80,196,0.28)]'
                  : 'bg-white/90 backdrop-blur-sm border-[#cfb9f5] text-[#4b3870] hover:bg-[#f4eeff]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Swan Pond Section Divider + Product count */}
      <div className="space-y-1.5">
        <FairyCrownDivider
          label={`${filteredProducts.length} aplikasi tersedia`}
        />
        <p className="text-center text-[11px] sm:text-xs font-semibold text-[#5a4680]">
          Ketuk kartu aplikasi untuk lihat pilihan paket & info diskon
        </p>
        {isAdmin && onAdminManage && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onAdminManage}
              className="min-h-[38px] px-4 rounded-full bg-gradient-to-r from-[#d46ea7] via-[#b56cd1] to-[#8767db] hover:brightness-95 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(94,61,158,0.24)] transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Kelola / Tambah Katalog (Admin)</span>
            </button>
          </div>
        )}
      </div>

      {/* Outer Swan Pond / Garden Fairy Catalog Frame */}
      <div className="relative rounded-[30px] bg-gradient-to-b from-[#f6f0ff]/60 via-[#eef2ff]/55 to-[#fceef8]/60 backdrop-blur-[6px] border border-[#d6c2f5]/80 p-3 sm:p-4 shadow-[inset_0_2px_18px_rgba(255,255,255,0.72),0_10px_28px_rgba(78,50,140,0.12)]">
        {filteredProducts.length === 0 ? (
          <div className="cwiyo-swan-card rounded-3xl p-8 text-center space-y-2">
            <div className="text-3xl cwiyo-swan-swim" aria-hidden="true">
              🦢
            </div>
            <h3 className="font-display text-lg font-bold text-[#342352]">
              Aplikasi tidak ditemukan
            </h3>
            <p className="text-sm text-[#5f4d80]">
              Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('Semua');
              }}
              className="mt-2 min-h-[42px] px-5 rounded-full bg-gradient-to-r from-[#d96ea8] to-[#8d63d9] text-white font-bold text-sm transition-all hover:brightness-95"
            >
              Reset pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map((product) => {
              const minPriceK = getMinPriceK(product);
              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProduct(product);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="cwiyo-swan-card rounded-[24px] p-3 sm:p-4 flex flex-col justify-between cursor-pointer overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a580e8] group"
                >
                  {/* Delicate Garden Fairy corner wisteria filigree */}
                  <GardenCornerVine
                    side="left"
                    className="absolute top-0 left-0 opacity-75"
                  />
                  <GardenCornerVine
                    side="right"
                    className="absolute top-0 right-0 opacity-75"
                  />

                  <div className="relative pt-1">
                    {/* Top row: Icon + clean unboxed category / discount metadata */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <AppIcon
                        productId={product.id}
                        productName={product.name}
                        imageUrl={product.imageUrl}
                        size="md"
                      />
                      <div className="text-right min-w-0 leading-tight flex flex-col items-end gap-1">
                        {isAdmin && onAdminEditProduct && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdminEditProduct(product);
                            }}
                            className="min-w-[30px] min-h-[30px] rounded-xl bg-[#f3ebff] hover:bg-[#e4d3ff] border border-[#c9b0f2] text-[#5e3d9e] flex items-center justify-center transition-colors shadow-xs"
                            aria-label={`Edit ${product.name}`}
                            title={`Edit ${product.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span className="block text-[11px] font-bold text-[#66518a] truncate">
                          {product.category}
                        </span>
                        {product.badge && (
                          <span className="block text-[10px] font-extrabold text-[#9c3870] truncate">
                            {product.badge}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Title & quiet subtitle */}
                    <h3 className="font-display text-[15px] sm:text-base font-bold text-[#342352] leading-snug group-hover:text-[#6f42c1] transition-colors">
                      {product.name}
                    </h3>
                    {product.subtitle && (
                      <p className="text-[11px] text-[#66518a] mt-0.5 line-clamp-1">
                        {product.subtitle}
                      </p>
                    )}
                    {product.discountInfo && (
                      <p className="text-[11px] font-extrabold text-[#9c3870] mt-1 line-clamp-1">
                        Diskon: {product.discountInfo}
                      </p>
                    )}
                  </div>

                  {/* Swan pond ripple & floating lotus divider */}
                  <PondWaveDivider />

                  {/* Shimmering pond-water price box + fairy rose CTA */}
                  <div className="relative space-y-2">
                    <div className="text-center">
                      <span className="block text-[11px] font-semibold text-[#644e8c]">
                        Mulai dari
                      </span>
                      <div className="mt-1 py-1.5 px-2 rounded-xl cwiyo-swan-price font-display text-sm sm:text-base font-bold text-[#7c2d6e] tabular-nums">
                        {formatRupiahFromK(minPriceK)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct(product);
                      }}
                      className="w-full min-h-[40px] rounded-full bg-gradient-to-r from-[#d46ea7] via-[#b56cd1] to-[#8767db] hover:brightness-95 text-white text-xs sm:text-[13px] font-bold shadow-[0_3px_0_rgba(94,61,158,0.28)] active:translate-y-[1px] active:shadow-[0_2px_0_rgba(94,61,158,0.28)] transition-all whitespace-nowrap"
                    >
                      Lihat varian
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
