import React, { useMemo } from 'react';
import { Search, X } from 'lucide-react';
import {
  CATEGORIES,
  type Product,
  type ProductCategory,
} from '../data';
import { formatRupiahFromK, getMinPriceK } from '../utils';
import { AppIcon } from './AppIcon';

interface CatalogSectionProps {
  products: Product[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: ProductCategory;
  onCategoryChange: (cat: ProductCategory) => void;
  onSelectProduct: (product: Product) => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onSelectProduct,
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
        ...product.variants.map((v) => `${v.type} ${v.duration}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [products, searchQuery, selectedCategory]);

  return (
    <section aria-label="Catalog Order" className="space-y-4">
      {/* Search input */}
      <div className="relative">
        <label htmlFor="cwiyo-search" className="sr-only">
          Cari aplikasi premium
        </label>
        <Search
          className="w-4 h-4 text-[#6d63a1] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="cwiyo-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari Netflix, Canva, ChatGPT, CapCut..."
          className="w-full min-h-[46px] pl-11 pr-11 rounded-2xl bg-white/95 border-2 border-[#a8d1f2] text-sm font-semibold text-[#2c2454] placeholder:text-[#7c73a6] shadow-sm focus:outline-none focus:border-[#6bb9f0] focus:ring-2 focus:ring-[#cfe9ff]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#6d63a1] hover:bg-[#edf5ff] transition-colors"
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
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a78bfa] ${
                isActive
                  ? 'bg-[#fff3b0] border-[#5b3fa6] text-[#2c2454] shadow-[0_3px_0_rgba(91,63,166,0.2)]'
                  : 'bg-white/95 border-[#a8d1f2] text-[#453b73] hover:bg-[#eef6ff]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Product count line */}
      <div className="flex items-center justify-between gap-2 px-1">
        <p className="text-xs sm:text-sm font-bold text-[#493f78] tabular-nums">
          {filteredProducts.length} apps available 🌸
        </p>
        <p className="text-[11px] sm:text-xs font-semibold text-[#665c96]">
          Ketuk produk untuk pilih paket
        </p>
      </div>

      {/* Strict 2-column grid on mobile, expanding cleanly on desktop */}
      {filteredProducts.length === 0 ? (
        <div className="cwiyo-ticket rounded-3xl p-8 text-center space-y-2">
          <div className="text-3xl" aria-hidden="true">
            🧸
          </div>
          <h3 className="font-display text-lg font-bold text-[#2c2454]">
            Aplikasi tidak ditemukan
          </h3>
          <p className="text-sm text-[#5b5282]">
            Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onCategoryChange('Semua');
            }}
            className="mt-2 min-h-[42px] px-5 rounded-full bg-[#ffe6f0] hover:bg-[#ffd4e5] text-[#a32555] font-bold text-sm transition-colors"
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
                className="cwiyo-ticket rounded-[22px] p-3 sm:p-4 flex flex-col justify-between cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f25f92] group"
              >
                <div>
                  {/* Top row: Icon + clean category metadata */}
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <AppIcon
                      productId={product.id}
                      productName={product.name}
                      imageUrl={product.imageUrl}
                      size="md"
                    />
                    <div className="text-right min-w-0">
                      <span className="block text-[11px] font-bold text-[#665c96] truncate">
                        {product.category}
                      </span>
                      {product.badge && (
                        <span className="block text-[10px] font-extrabold text-[#c4366b] truncate">
                          {product.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & quiet subtitle */}
                  <h3 className="font-display text-[15px] sm:text-base font-bold text-[#2c2454] leading-snug group-hover:text-[#3478b5] transition-colors">
                    {product.name}
                  </h3>
                  {product.subtitle && (
                    <p className="text-[11px] text-[#665c96] mt-0.5 line-clamp-1">
                      {product.subtitle}
                    </p>
                  )}
                </div>

                {/* Dashed ticket divider with notch hints */}
                <div className="relative my-3 border-t-2 border-dashed border-[#f2d677]">
                  <span
                    className="hidden sm:block absolute -left-[22px] -top-[7px] w-3 h-3 rounded-full bg-[#fff3bd]"
                    aria-hidden="true"
                  />
                  <span
                    className="hidden sm:block absolute -right-[22px] -top-[7px] w-3 h-3 rounded-full bg-[#fff3bd]"
                    aria-hidden="true"
                  />
                </div>

                {/* Price + CTA matching Image 3 + Cwiyo Pricelist yellow vibe */}
                <div className="space-y-2">
                  <div className="text-center">
                    <span className="block text-[11px] font-semibold text-[#755a1c]">
                      Mulai dari
                    </span>
                    <div className="mt-1 py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#fff3a6] via-[#ffe6f0] to-[#e6f4ff] border border-[#f2cb57] font-display text-sm sm:text-base font-bold text-[#c4366b] tabular-nums">
                      {formatRupiahFromK(minPriceK)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectProduct(product);
                    }}
                    className="w-full min-h-[40px] rounded-full bg-[#e85d8f] hover:bg-[#d6457a] text-white text-xs sm:text-[13px] font-bold shadow-[0_3px_0_#b63063] active:translate-y-[1px] active:shadow-[0_2px_0_#b63063] transition-all whitespace-nowrap"
                  >
                    Lihat varian
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
