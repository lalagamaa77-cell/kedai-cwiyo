/**
 * ============================================================
 * DATA UTAMA KEDAI CWIYO (CWIYO PRICELIST)
 * ============================================================
 * Semua produk, voucher, dan flash sale disimpan di sini
 * supaya gampang kamu edit kapan saja tanpa menyentuh UI.
 *
 * Catatan harga:
 * Semua harga ditulis dalam RIBUAN RUPIAH (K).
 * Contoh: 30 berarti 30K = Rp30.000
 */

export type ProductCategory =
  | 'Semua'
  | 'Streaming'
  | 'AI Needs'
  | 'Music'
  | 'Editing'
  | 'Education';

export interface ProductAddon {
  id: string;
  label: string;
  /** Harga tambahan dalam ribuan rupiah (K). Contoh: 2 = +Rp2.000 */
  priceK: number;
}

export interface ProductVariant {
  id: string;
  type: string;
  duration: string;
  /** Harga dalam ribuan rupiah (K). Contoh: 30 = Rp30.000 */
  priceK: number;
  note?: string;
  addons?: ProductAddon[];
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<ProductCategory, 'Semua'>;
  subtitle?: string;
  /** Tampil sebagai label singkat pada kartu jika ingin highlight */
  badge?: string;
  /** Info diskon manual per produk (mis. "Diskon 10%", "Hemat 5K") */
  discountInfo?: string;
  /** Opsional URL foto/logo produk (https:// atau /assets/...) */
  imageUrl?: string;
  variants: ProductVariant[];
}

export interface DiscountInfoSetting {
  title: string;
  message: string;
  highlight?: string;
  enabled: boolean;
  updatedAt?: string;
}

export interface Voucher {
  code: string;
  title: string;
  description: string;
  /** 'fixed' = potongan nominal (dalam K), 'percent' = potongan persen */
  discountType: 'fixed' | 'percent';
  /** Jika fixed: dalam ribuan rupiah (contoh: 2 = Rp2.000). Jika percent: 1-100 */
  value: number;
  /** Minimal belanja dalam ribuan rupiah (contoh: 12 = Rp12.000) */
  minPurchaseK: number;
  /** Opsional maksimal potongan untuk voucher persen (dalam K) */
  maxDiscountK?: number;
  /** Opsional label kecil di sisi kanan tiket (contoh: '2K OFF') */
  stubLabel?: string;
  active: boolean;
}

export interface FlashSaleItem {
  id: string;
  productId: string;
  productName: string;
  type: string;
  duration: string;
  /** Harga normal sebelum promo (dalam K) */
  originalPriceK: number;
  /** Harga flash sale (dalam K) */
  salePriceK: number;
  /** Sisa kuota slot */
  quota: number;
  /** Waktu berakhir dalam format ISO string (contoh: '2026-12-31T23:59:59+07:00') */
  endsAt: string;
  note?: string;
}

export const STORE_INFO = {
  brandName: 'KEDAI CWIYO',
  pageTitle: 'Kedai Cwiyo',
  displayName: 'Cwiyo',
  username: '@thesleepybean',
  twitterUrl: 'https://x.com/thesleepybean',
  whatsappNumber: '6287898186078',
  whatsappDisplay: '0878-9818-6078',
  paymentMethod: 'QRIS Only',
  bio: `🍎 .. heyho ‹3 .ˊ 🛝 welcome to cwiyo
✧〜 tiny store 🍱 ₊⊹ sedia apipi yang ★ ⸝⸝
🍟 kmu cari 🥦 ˙ᵕ˙ tahan banting # josjis
🪁 gaspol jajank ६১ __ ⭐`,
  workHours: '08.00 – 23.00',
  loyaltyMinPurchaseK: 15,
  loyaltyTotalStamps: 8,
  loyaltyReward4: 'Diskon 10%',
  loyaltyReward8: 'Free 1 app dari Cwiyo',
} as const;

export const DEFAULT_DISCOUNT_INFO: DiscountInfoSetting = {
  title: 'Info Discount Pricelist',
  message:
    'Promo & potongan harga bisa berubah sewaktu-waktu. Cek label promo di tiap aplikasi atau chat admin sebelum checkout ya!',
  highlight: 'Diskon Manual',
  enabled: true,
};

export const ORDER_RULES = {
  title: 'read before ordering !',
  items: [
    'harap tanyakan stok terlebih dahulu',
    'harga yang tertera sudah fix (tidak ada tawar menawar)',
    'harga bisa berubah sewaktu-waktu (harap konfirmasi ke seller terlebih dahulu)',
    'proses order 5 - 30 menit setelah pembayaran',
    'no refund! pastikan sudah fix order',
    'proses garansi 1-3 hari, max 7 hari. jangan re-chat jika belum melebihi estimasi',
    'send bukti log in untuk claim garansi (no ss = no garansi)',
    "this is the black market, so don't have high expectations — be a smart buyer!",
  ],
  footerPrefix: 'Thank you, and happy shopping at',
  footerHighlight: 'kedai cwiyo',
  handle: '@CWIYOCHIP',
} as const;

export interface Testimonial {
  id: string;
  authorName: string;
  productName?: string;
  rating: number;
  message: string;
  displayDate?: string;
  createdAt: string;
}

export interface TestimonialComment {
  id: string;
  authorName: string;
  isAdmin: boolean;
  message: string;
  createdAt: string;
}

export interface LoyaltyHistoryEntry {
  date: string;
  note: string;
  delta: number;
}

export interface CloudLoyaltyCard {
  phone: string;
  customerName?: string;
  stampCount: number;
  lastNote?: string;
  history: LoyaltyHistoryEntry[];
  updatedAt: string;
}

export const CATEGORIES: ProductCategory[] = [
  'Semua',
  'Streaming',
  'AI Needs',
  'Music',
  'Editing',
  'Education',
];

/**
 * ============================================================
 * DAFTAR PRODUK (15 Aplikasi)
 * Semua harga dalam satuan K (ribuan rupiah).
 * ============================================================
 */
export const PRODUCTS: Product[] = [
  {
    id: 'vidio-platinum',
    name: 'VIDIO PLATINUM',
    category: 'Streaming',
    subtitle: 'Sharing & Private · 1 Month',
    variants: [
      { id: 'vidio-sh-mob', type: 'Sharing', duration: '1 Month · Mobile', priceK: 30 },
      { id: 'vidio-sh-all', type: 'Sharing', duration: '1 Month · All Device', priceK: 35 },
      { id: 'vidio-pr-mob', type: 'Private', duration: '1 Month · Mobile', priceK: 40 },
      { id: 'vidio-pr-all', type: 'Private', duration: '1 Month · All Device', priceK: 55 },
      { id: 'vidio-pr-tv', type: 'Private', duration: '1 Month · TV Only', priceK: 35 },
    ],
  },
  {
    id: 'prime',
    name: 'PRIME',
    category: 'Streaming',
    subtitle: 'Sharing 3U & Private',
    variants: [
      { id: 'prime-sh3u-7d', type: 'Sharing 3U', duration: '7 Day', priceK: 12 },
      { id: 'prime-sh3u-1m', type: 'Sharing 3U', duration: '1 Month', priceK: 20 },
      { id: 'prime-pr-1m', type: 'Private', duration: '1 Month', priceK: 35 },
    ],
  },
  {
    id: 'netflix',
    name: 'NETFLIX',
    category: 'Streaming',
    subtitle: '1P1U, 1P2U & Semi Private',
    badge: 'Terlaris',
    variants: [
      { id: 'nf-1p1u-1d', type: '1P1U', duration: '1 Day', priceK: 6 },
      { id: 'nf-1p1u-3d', type: '1P1U', duration: '3 Day', priceK: 12 },
      { id: 'nf-1p1u-7d', type: '1P1U', duration: '7 Day', priceK: 18 },
      { id: 'nf-1p1u-1m', type: '1P1U', duration: '1 Month', priceK: 45 },
      { id: 'nf-1p2u-1d', type: '1P2U', duration: '1 Day', priceK: 5 },
      { id: 'nf-1p2u-3d', type: '1P2U', duration: '3 Day', priceK: 8 },
      { id: 'nf-1p2u-7d', type: '1P2U', duration: '7 Day', priceK: 15 },
      { id: 'nf-1p2u-1m', type: '1P2U', duration: '1 Month', priceK: 30 },
      { id: 'nf-semi-1m', type: 'Semi Private', duration: '1 Month', priceK: 55 },
    ],
  },
  {
    id: 'gemini-ai',
    name: 'GEMINI AI',
    category: 'AI Needs',
    subtitle: '1 Month s/d 1 Tahun',
    variants: [
      { id: 'gem-1m', type: 'Gemini AI', duration: '1 Month', priceK: 25 },
      { id: 'gem-2m', type: 'Gemini AI', duration: '2 Month', priceK: 40 },
      { id: 'gem-3m', type: 'Gemini AI', duration: '3 Month', priceK: 55 },
      { id: 'gem-6m', type: 'Gemini AI', duration: '6 Month', priceK: 95 },
      { id: 'gem-1y', type: 'Gemini AI', duration: '1 Tahun', priceK: 120 },
    ],
  },
  {
    id: 'chatgpt-plus',
    name: 'CHATGPT PLUS',
    category: 'AI Needs',
    subtitle: 'Sharing 8U/5U/3U & GO',
    badge: 'Terlaris',
    variants: [
      { id: 'gpt-sh8u-7d', type: 'Sharing 8U', duration: '7 Day', priceK: 25 },
      { id: 'gpt-sh8u-1m', type: 'Sharing 8U', duration: '1 Month', priceK: 45 },
      { id: 'gpt-sh5u-1d', type: 'Sharing 5U', duration: '1 Day', priceK: 15 },
      { id: 'gpt-sh5u-3d', type: 'Sharing 5U', duration: '3 Day', priceK: 20 },
      { id: 'gpt-sh5u-7d', type: 'Sharing 5U', duration: '7 Day', priceK: 30 },
      { id: 'gpt-sh5u-1m', type: 'Sharing 5U', duration: '1 Month', priceK: 60 },
      { id: 'gpt-sh3u-3d', type: 'Sharing 3U', duration: '3 Day', priceK: 25 },
      { id: 'gpt-sh3u-7d', type: 'Sharing 3U', duration: '7 Day', priceK: 35 },
      { id: 'gpt-sh3u-1m', type: 'Sharing 3U', duration: '1 Month', priceK: 75 },
      { id: 'gpt-go5u-1m', type: 'GO Sharing 5U', duration: '1 Month', priceK: 35 },
    ],
  },
  {
    id: 'apple-music',
    name: 'APPLE MUSIC',
    category: 'Music',
    subtitle: 'Famplan · 1–2 Month',
    variants: [
      { id: 'am-fam-1m', type: 'Famplan', duration: '1 Month', priceK: 23 },
      { id: 'am-fam-2m', type: 'Famplan', duration: '2 Month', priceK: 30 },
    ],
  },
  {
    id: 'viu',
    name: 'VIU',
    category: 'Streaming',
    subtitle: 'Private Anlim',
    variants: [
      { id: 'viu-pr-1m', type: 'Private Anlim', duration: '1 Month', priceK: 15 },
      { id: 'viu-pr-3m', type: 'Private Anlim', duration: '3 Month', priceK: 20 },
      { id: 'viu-pr-6m', type: 'Private Anlim', duration: '6 Month', priceK: 40 },
      { id: 'viu-pr-1y', type: 'Private Anlim', duration: '1 Year', priceK: 50 },
    ],
  },
  {
    id: 'crunchyroll',
    name: 'CRUNCHYROLL',
    category: 'Streaming',
    subtitle: 'Sharing & Private',
    variants: [
      { id: 'cr-sh-1m', type: 'Sharing', duration: '1 Month', priceK: 20 },
      { id: 'cr-pr-1m', type: 'Private', duration: '1 Month', priceK: 35 },
    ],
  },
  {
    id: 'microsoft-365',
    name: 'MICROSOFT 365',
    category: 'Education',
    subtitle: 'Famplan & Head',
    variants: [
      { id: 'm365-fam-1m', type: 'Famplan', duration: '1 Month', priceK: 15 },
      { id: 'm365-fam-2m', type: 'Famplan', duration: '2 Month', priceK: 25 },
      { id: 'm365-fam-3m', type: 'Famplan', duration: '3 Month', priceK: 30 },
      { id: 'm365-head-1m', type: 'Head', duration: '1 Month', priceK: 45 },
    ],
  },
  {
    id: 'iqiyi',
    name: 'IQIYI',
    category: 'Streaming',
    subtitle: 'Standar & Premium',
    variants: [
      { id: 'iq-shs-1d', type: 'Sharing Standar', duration: '1 Day', priceK: 4 },
      { id: 'iq-shs-3d', type: 'Sharing Standar', duration: '3 Day', priceK: 8 },
      { id: 'iq-shs-1m', type: 'Sharing Standar', duration: '1 Month', priceK: 15 },
      { id: 'iq-shp-1d', type: 'Sharing Premium', duration: '1 Day', priceK: 6 },
      { id: 'iq-shp-3d', type: 'Sharing Premium', duration: '3 Day', priceK: 10 },
      { id: 'iq-shp-7d', type: 'Sharing Premium', duration: '7 Day', priceK: 15 },
      { id: 'iq-shp-1m', type: 'Sharing Premium', duration: '1 Month', priceK: 25 },
      { id: 'iq-pr-std-1m', type: 'Private 1 Month', duration: 'Standar', priceK: 40 },
      { id: 'iq-pr-prem-1m', type: 'Private 1 Month', duration: 'Premium', priceK: 45 },
    ],
  },
  {
    id: 'youtube',
    name: 'YOUTUBE',
    category: 'Streaming',
    subtitle: 'Famplan & Indplan',
    badge: 'Terlaris',
    variants: [
      { id: 'yt-fam-1m', type: 'Famplan', duration: '1 Month', priceK: 12 },
      { id: 'yt-fam-2m', type: 'Famplan', duration: '2 Month', priceK: 20 },
      { id: 'yt-ind-1m', type: 'Indplan', duration: '1 Month', priceK: 20 },
    ],
  },
  {
    id: 'disney-plus',
    name: 'DISNEY+',
    category: 'Streaming',
    subtitle: 'Sharing 6U & 3U',
    variants: [
      { id: 'dp-sh6u-1d', type: 'Sharing 6U', duration: '1 Day', priceK: 5 },
      { id: 'dp-sh6u-3d', type: 'Sharing 6U', duration: '3 Day', priceK: 12 },
      { id: 'dp-sh6u-7d', type: 'Sharing 6U', duration: '7 Day', priceK: 20 },
      { id: 'dp-sh6u-1m', type: 'Sharing 6U', duration: '1 Month', priceK: 35 },
      { id: 'dp-sh3u-1d', type: 'Sharing 3U', duration: '1 Day', priceK: 10 },
      { id: 'dp-sh3u-3d', type: 'Sharing 3U', duration: '3 Day', priceK: 15 },
      { id: 'dp-sh3u-7d', type: 'Sharing 3U', duration: '7 Day', priceK: 25 },
      { id: 'dp-sh3u-1m', type: 'Sharing 3U', duration: '1 Month', priceK: 60 },
    ],
  },
  {
    id: 'canva',
    name: 'CANVA',
    category: 'Editing',
    subtitle: 'Member (+Designer) & Edu',
    badge: 'Terlaris',
    variants: [
      {
        id: 'cv-mem-1d',
        type: 'Member',
        duration: '1 Day',
        priceK: 3,
        addons: [{ id: 'designer', label: 'Designer', priceK: 2 }],
      },
      {
        id: 'cv-mem-7d',
        type: 'Member',
        duration: '7 Day',
        priceK: 7,
        addons: [{ id: 'designer', label: 'Designer', priceK: 2 }],
      },
      {
        id: 'cv-mem-1m',
        type: 'Member',
        duration: '1 Month',
        priceK: 12,
        addons: [{ id: 'designer', label: 'Designer', priceK: 2 }],
      },
      {
        id: 'cv-mem-2m',
        type: 'Member',
        duration: '2 Month',
        priceK: 14,
        addons: [{ id: 'designer', label: 'Designer', priceK: 2 }],
      },
      {
        id: 'cv-mem-3m',
        type: 'Member',
        duration: '3 Month',
        priceK: 17,
        addons: [{ id: 'designer', label: 'Designer', priceK: 2 }],
      },
      {
        id: 'cv-edu-life',
        type: 'Lifetime Edu',
        duration: 'Lifetime',
        priceK: 40,
      },
    ],
  },
  {
    id: 'wetv',
    name: 'WETV',
    category: 'Streaming',
    subtitle: 'Sharing & Private',
    variants: [
      { id: 'wtv-sh-7d', type: 'Sharing', duration: '7 Day', priceK: 10 },
      { id: 'wtv-sh-1m', type: 'Sharing', duration: '1 Month', priceK: 15 },
      { id: 'wtv-sh-1m3u', type: 'Sharing', duration: '1 Month 3U', priceK: 25 },
      { id: 'wtv-pr-1m', type: 'Private', duration: '1 Month', priceK: 40 },
    ],
  },
  {
    id: 'capcut',
    name: 'CAPCUT',
    category: 'Editing',
    subtitle: 'Android Only & All Device',
    variants: [
      {
        id: 'cc-sh-7d',
        type: 'Sharing (Android only)',
        duration: '7 Day',
        priceK: 18,
      },
      {
        id: 'cc-sh-30d',
        type: 'Sharing (Android only)',
        duration: '30 Day',
        priceK: 35,
      },
      {
        id: 'cc-pr-7d',
        type: 'Private (All Device)',
        duration: '7 Day',
        priceK: 25,
      },
      {
        id: 'cc-pr-30d',
        type: 'Private (All Device)',
        duration: '30 Day',
        priceK: 60,
      },
    ],
  },
];

/**
 * ============================================================
 * VOUCHER PROMO
 * Dibiarkan kosong dulu agar tidak mengarang promo.
 * Hapus tanda komentar di bawah jika ingin mengaktifkan voucher.
 * ============================================================
 */
export const VOUCHERS: Voucher[] = [
  {
    code: 'CWIYO2K',
    title: 'Potongan Rp2.000',
    description: 'Min. belanja Rp12.000 (bisa diatur admin di panel bawah)',
    discountType: 'fixed',
    value: 2,
    minPurchaseK: 12,
    stubLabel: '2K OFF',
    active: true,
  },
];

/**
 * ============================================================
 * FLASH SALE
 * Dibiarkan kosong dulu agar tidak mengarang promo.
 * Hapus tanda komentar di bawah jika ingin mengaktifkan flash sale.
 * ============================================================
 */
export const FLASH_SALES: FlashSaleItem[] = [
  /*
  {
    id: 'fs-netflix-1p2u',
    productId: 'netflix',
    productName: 'NETFLIX',
    type: '1P2U',
    duration: '1 Month',
    originalPriceK: 30,
    salePriceK: 25,
    quota: 5,
    endsAt: '2026-12-31T23:59:59+07:00',
  },
  {
    id: 'fs-canva-1m',
    productId: 'canva',
    productName: 'CANVA',
    type: 'Member',
    duration: '1 Month',
    originalPriceK: 12,
    salePriceK: 10,
    quota: 10,
    endsAt: '2026-12-31T23:59:59+07:00',
  },
  */
];
