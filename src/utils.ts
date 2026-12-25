import { STORE_INFO, type Product, type Voucher } from './data';

export interface CartItem {
  key: string;
  productId: string;
  productName: string;
  type: string;
  duration: string;
  unitPriceK: number;
  basePriceK: number;
  addonLabel?: string;
  addonPriceK?: number;
  quantity: number;
  isFlashSale?: boolean;
}

export interface OrderFormData {
  whatsapp: string;
  deviceBrand: string;
  loginLocation: string;
}

export interface StampRecord {
  id: string;
  createdAt: string;
  totalK: number;
  itemsSummary: string;
  status: 'pending' | 'verified';
  rewardClaimed?: '4th_10pct' | '8th_free';
}

export interface LoyaltyState {
  stamps: StampRecord[];
}

export const STORAGE_KEYS = {
  cart: 'cwiyo_cart_v1',
  voucher: 'cwiyo_voucher_v1',
  loyalty: 'cwiyo_loyalty_v1',
  orderForm: 'cwiyo_order_form_v1',
} as const;

export function formatRupiahFromK(priceK: number): string {
  const value = Math.round(priceK * 1000);
  return `Rp${value.toLocaleString('id-ID')}`;
}

export function formatShortK(priceK: number): string {
  return Number.isInteger(priceK) ? `${priceK}K` : `${priceK.toFixed(1)}K`;
}

export function getMinPriceK(product: Product): number {
  return Math.min(...product.variants.map((v) => v.priceK));
}

export function calculateVoucherDiscountK(
  voucher: Voucher | null,
  subtotalK: number,
): { discountK: number; valid: boolean; reason?: string } {
  if (!voucher) {
    return { discountK: 0, valid: false };
  }
  if (!voucher.active) {
    return { discountK: 0, valid: false, reason: 'Voucher sudah tidak aktif.' };
  }
  if (subtotalK < voucher.minPurchaseK) {
    return {
      discountK: 0,
      valid: false,
      reason: `Minimal belanja ${formatRupiahFromK(voucher.minPurchaseK)} untuk voucher ini.`,
    };
  }
  let discountK =
    voucher.discountType === 'fixed'
      ? voucher.value
      : (subtotalK * voucher.value) / 100;

  if (voucher.maxDiscountK !== undefined) {
    discountK = Math.min(discountK, voucher.maxDiscountK);
  }
  discountK = Math.min(discountK, subtotalK);

  return { discountK, valid: true };
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

export function getEligibleReward(
  stampCount: number,
): '4th_10pct' | '8th_free' | null {
  if (stampCount >= 8) return '8th_free';
  if (stampCount === 4) return '4th_10pct';
  return null;
}

export function buildWhatsAppOrderUrl(params: {
  items: CartItem[];
  subtotalK: number;
  appliedVoucher: Voucher | null;
  discountK: number;
  totalK: number;
  form: OrderFormData;
  currentStampCount: number;
  pendingStampCount: number;
  qualifiesForStamp: boolean;
  claimReward: '4th_10pct' | '8th_free' | null;
}): string {
  const {
    items,
    subtotalK,
    appliedVoucher,
    discountK,
    totalK,
    form,
    currentStampCount,
    pendingStampCount,
    qualifiesForStamp,
    claimReward,
  } = params;

  const lines: string[] = [];
  lines.push(`Halo ${STORE_INFO.brandName}! 🧸💗`);
  lines.push('Saya mau order aplikasi premium berikut ya:');
  lines.push('');
  lines.push('--- DAFTAR ORDER ---');

  items.forEach((item, index) => {
    const addonText = item.addonLabel ? ` (+${item.addonLabel})` : '';
    const flashTag = item.isFlashSale ? ' [FLASH SALE]' : '';
    const lineTotalK = item.unitPriceK * item.quantity;
    lines.push(
      `${index + 1}. ${item.productName}${flashTag} — ${item.type} · ${item.duration}${addonText}`,
    );
    lines.push(
      `   Qty: ${item.quantity} × ${formatRupiahFromK(item.unitPriceK)} = ${formatRupiahFromK(lineTotalK)}`,
    );
  });

  lines.push('');
  lines.push(`Subtotal: ${formatRupiahFromK(subtotalK)}`);
  if (appliedVoucher && discountK > 0) {
    lines.push(
      `Voucher (${appliedVoucher.code}): -${formatRupiahFromK(discountK)}`,
    );
  }
  lines.push(`Total: ${formatRupiahFromK(totalK)}`);

  if (claimReward) {
    const rewardLabel =
      claimReward === '8th_free'
        ? 'Klaim Reward Stamp ke-8 (Free 1 app dari Cwiyo)'
        : 'Klaim Reward Stamp ke-4 (Diskon 10%)';
    lines.push(`Catatan Reward: ${rewardLabel} (mohon dicek admin, harga belum dipotong otomatis)`);
  }

  lines.push('');
  lines.push('--- DATA PEMESAN ---');
  lines.push(`Nomor WhatsApp: ${form.whatsapp.trim()}`);
  lines.push(`Merk Device: ${form.deviceBrand.trim()}`);
  lines.push(`Lokasi Login: ${form.loginLocation.trim()}`);

  lines.push('');
  lines.push('--- LOYALTY CARD ---');
  const totalShown = Math.min(STORE_INFO.loyaltyTotalStamps, currentStampCount);
  lines.push(
    `Progres Stamp Saat Ini: ${totalShown}/${STORE_INFO.loyaltyTotalStamps} stamp` +
      (pendingStampCount > 0 ? ` (${pendingStampCount} menunggu verifikasi admin)` : ''),
  );
  if (qualifiesForStamp) {
    lines.push(
      `Status Stamp Order Ini: Memenuhi syarat min. ${formatRupiahFromK(STORE_INFO.loyaltyMinPurchaseK)} (+1 stamp menunggu verifikasi admin)`,
    );
  } else {
    lines.push(
      `Status Stamp Order Ini: Belum memenuhi min. ${formatRupiahFromK(STORE_INFO.loyaltyMinPurchaseK)}`,
    );
  }
  lines.push('');
  lines.push('Pembayaran: QRIS Only');
  lines.push('');
  lines.push('Kak, boleh minta QRIS pembayarannya? 🧸');

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encoded}`;
}

export function buildWhatsAppLoyaltyClaimUrl(params: {
  stampCount: number;
  pendingCount: number;
  claimType: 'verify' | '4th_10pct' | '8th_free';
  stamps: StampRecord[];
}): string {
  const { stampCount, pendingCount, claimType, stamps } = params;
  const totalSlots = STORE_INFO.loyaltyTotalStamps;
  const shownCount = Math.min(totalSlots, stampCount);

  const lines: string[] = [];
  lines.push(`Halo ${STORE_INFO.brandName}! 🧸🍯`);
  if (claimType === '8th_free') {
    lines.push(
      `Saya mau *KLAIM REWARD STAMP KE-8 (${STORE_INFO.loyaltyReward8})* dari Loyalty Card ya! 🎁`,
    );
  } else if (claimType === '4th_10pct') {
    lines.push(
      `Saya mau *KLAIM REWARD STAMP KE-4 (${STORE_INFO.loyaltyReward4})* dari Loyalty Card ya! 🌷`,
    );
  } else {
    lines.push(
      'Saya mau *verifikasi / klaim progres Loyalty Card* saya ke admin ya! ✨',
    );
  }

  lines.push('');
  lines.push(`Progres Stamp: ${shownCount}/${totalSlots} stamp`);
  if (pendingCount > 0) {
    lines.push(`Menunggu verifikasi admin: ${pendingCount} stamp`);
  }

  if (stamps.length > 0) {
    lines.push('');
    lines.push('--- RIWAYAT STAMP ---');
    stamps.slice(0, totalSlots).forEach((s, idx) => {
      const dateStr = new Date(s.createdAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
      const statusLabel = s.status === 'verified' ? 'Terverifikasi' : 'Pending';
      lines.push(
        `${idx + 1}. ${formatRupiahFromK(s.totalK)} · ${s.itemsSummary} (${statusLabel}, ${dateStr})`,
      );
    });
  }

  lines.push('');
  lines.push('Mohon dibantu cek & konfirmasi ya Kak, terima kasih! 💗');

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encoded}`;
}

export function normalizeWhatsAppPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8') && digits.length >= 8 && digits.length <= 13) {
    digits = `62${digits}`;
  }
  return digits;
}

export function isValidWhatsAppPhone(normalized: string): boolean {
  return /^[0-9]{8,16}$/.test(normalized);
}

export function formatWhatsAppDisplay(normalized: string): string {
  if (normalized.startsWith('62')) {
    const local = `0${normalized.slice(2)}`;
    return local.replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3');
  }
  return normalized;
}

export const MAX_IMAGE_URL_LENGTH = 2000;

export interface NormalizedImageResult {
  url: string | null;
  fallbackUrl: string | null;
  isValidFormat: boolean;
  convertedReason?: string;
  errorHint?: string;
}

export function normalizeProductImageUrl(
  raw?: string | null,
): NormalizedImageResult {
  if (!raw) {
    return { url: null, fallbackUrl: null, isValidFormat: true };
  }

  // Strip surrounding whitespace and accidental quotes/angle brackets
  let candidate = raw.trim().replace(/^["'<]+|["'>]+$/g, '').trim();
  if (!candidate) {
    return { url: null, fallbackUrl: null, isValidFormat: true };
  }

  if (candidate.startsWith('/assets/')) {
    if (candidate.length > MAX_IMAGE_URL_LENGTH) {
      return {
        url: null,
        fallbackUrl: null,
        isValidFormat: false,
        errorHint: `Link terlalu panjang (maks. ${MAX_IMAGE_URL_LENGTH} karakter).`,
      };
    }
    return { url: candidate, fallbackUrl: null, isValidFormat: true };
  }

  if (/^data:image\//i.test(candidate)) {
    return {
      url: null,
      fallbackUrl: null,
      isValidFormat: false,
      errorHint:
        'Format data:image belum didukung. Gunakan link gambar (https://...) agar hemat & cepat dimuat.',
    };
  }

  let convertedReason: string | undefined;
  let fallbackUrl: string | null = null;
  let errorHint: string | undefined;

  if (/^http:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^http:\/\//i, 'https://');
    convertedReason = 'Link http:// otomatis diubah ke https://';
  } else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    if (!/\s/.test(candidate) && candidate.includes('.')) {
      candidate = `https://${candidate}`;
      convertedReason = 'Prefix https:// ditambahkan otomatis';
    } else {
      return {
        url: null,
        fallbackUrl: null,
        isValidFormat: false,
        errorHint:
          'Format link tidak valid. Pastikan diawali https:// atau /assets/.',
      };
    }
  }

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();

    // 1. Google Images redirect link (?imgurl=...)
    if (
      (host.includes('google.') || host.includes('bing.com')) &&
      parsed.pathname.includes('imgres')
    ) {
      const imgUrlParam = parsed.searchParams.get('imgurl');
      if (imgUrlParam) {
        candidate = imgUrlParam.replace(/^http:\/\//i, 'https://');
        convertedReason =
          'Link hasil Google Images otomatis diubah ke link gambar aslinya';
      }
    }

    // 2. Re-parse in case redirect extraction changed URL
    const finalParsed = new URL(candidate);
    const finalHost = finalParsed.hostname.toLowerCase();

    // 3. Google Drive share / open / uc links
    if (finalHost === 'drive.google.com') {
      const fileMatch = finalParsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = finalParsed.searchParams.get('id');
      const driveId = fileMatch?.[1] || idParam;
      if (driveId) {
        candidate = `https://lh3.googleusercontent.com/d/${driveId}`;
        fallbackUrl = `https://drive.google.com/thumbnail?id=${driveId}&sz=w512`;
        convertedReason =
          'Link Google Drive otomatis diubah ke format gambar langsung';
        errorHint =
          'Pastikan akses file Google Drive diset ke "Siapa saja yang memiliki link" (Viewer).';
      } else {
        errorHint =
          'Link Google Drive tidak dikenali. Gunakan link "Salin link" dari file gambarnya.';
      }
    } else if (
      finalHost === 'www.dropbox.com' ||
      finalHost === 'dropbox.com'
    ) {
      // 4. Dropbox share links
      finalParsed.searchParams.delete('dl');
      finalParsed.searchParams.set('raw', '1');
      candidate = finalParsed.toString();
      convertedReason = 'Link Dropbox otomatis diubah ke format gambar langsung';
    } else if (finalHost === 'imgur.com' || finalHost === 'www.imgur.com') {
      // 5. Imgur page link (single image)
      const imgurMatch = finalParsed.pathname.match(/^\/([a-zA-Z0-9]{5,12})$/);
      if (imgurMatch) {
        candidate = `https://i.imgur.com/${imgurMatch[1]}.png`;
        fallbackUrl = `https://i.imgur.com/${imgurMatch[1]}.jpg`;
        convertedReason =
          'Link halaman Imgur otomatis diubah ke link gambar langsung';
      }
    } else if (
      finalHost === 'ibb.co' ||
      finalHost === 'postimg.cc' ||
      finalHost.includes('pinterest.') ||
      finalHost === 'pin.it' ||
      finalHost.includes('instagram.com') ||
      finalHost.includes('tiktok.com')
    ) {
      // 6. Common page links that are HTML webpages, not direct image files
      errorHint =
        'Ini terlihat seperti link halaman web, bukan file gambar langsung. Buka gambarnya lalu pilih "Salin alamat gambar" (Copy image address).';
    }
  } catch {
    return {
      url: null,
      fallbackUrl: null,
      isValidFormat: false,
      errorHint: 'Format URL tidak valid. Cek kembali link yang ditempel.',
    };
  }

  if (!/^https:\/\/.+/.test(candidate)) {
    return {
      url: null,
      fallbackUrl: null,
      isValidFormat: false,
      errorHint: 'URL gambar harus diawali https:// atau /assets/.',
    };
  }

  if (candidate.length > MAX_IMAGE_URL_LENGTH) {
    return {
      url: null,
      fallbackUrl: null,
      isValidFormat: false,
      errorHint: `Link gambar terlalu panjang (maks. ${MAX_IMAGE_URL_LENGTH} karakter). Coba salin alamat gambar langsung atau pakai link yang lebih pendek.`,
    };
  }

  return {
    url: candidate,
    fallbackUrl,
    isValidFormat: true,
    convertedReason,
    errorHint,
  };
}

