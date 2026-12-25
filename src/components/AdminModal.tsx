import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Copy,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Minus,
  Pencil,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  DEFAULT_DISCOUNT_INFO,
  PRODUCTS as DEFAULT_PRODUCTS,
  type CloudLoyaltyCard,
  type DiscountInfoSetting,
  type ProductAddon,
  type ProductCategory,
  type ProductVariant,
} from '../data';
import {
  addAuthorizedAdminUid,
  checkIsAuthorizedAdmin,
  deleteLoyaltyCardFromFirestore,
  deleteProductFromFirestore,
  fetchAdminsList,
  fetchAllLoyaltyCardsForAdmin,
  fetchAllProductsForAdmin,
  fetchDiscountInfo,
  formatFriendlyFirestoreError,
  isValidFirebaseUid,
  OWNER_ADMIN_EMAIL,
  registerAdminWithEmail,
  removeAuthorizedAdminUid,
  saveDiscountInfoToFirestore,
  saveProductToFirestore,
  seedInitialCatalogToFirestore,
  signInAdminWithEmail,
  signInAdminWithGoogle,
  signOutAdmin,
  slugifySafeId,
  subscribeOwnAdminStatus,
  swapProductsSortOrderInFirestore,
  toggleProductActiveInFirestore,
  upsertLoyaltyCardInFirestore,
  type AdminRecord,
  type StorefrontProduct,
} from '../firebase';
import {
  formatRupiahFromK,
  formatWhatsAppDisplay,
  MAX_IMAGE_URL_LENGTH,
  normalizeProductImageUrl,
  normalizeWhatsAppPhone,
} from '../utils';
import { AppIcon } from './AppIcon';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  onDataChanged: () => void;
  onNotify: (msg: string) => void;
}

type AdminTab = 'products' | 'discount' | 'loyalty' | 'admins';
const PRODUCT_CATS: Array<Exclude<ProductCategory, 'Semua'>> = [
  'Streaming',
  'AI Needs',
  'Music',
  'Editing',
  'Education',
];

function emptyProduct(sortOrder: number): StorefrontProduct {
  return {
    id: '',
    name: '',
    category: 'Streaming',
    subtitle: '',
    badge: '',
    discountInfo: '',
    imageUrl: '',
    active: true,
    sortOrder,
    variants: [
      { id: 'v-1', type: 'Sharing', duration: '1 Month', priceK: 15 },
    ],
  };
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  user,
  authReady,
  onDataChanged,
  onNotify,
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('products');
  const [adminSearch, setAdminSearch] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Login form state (supports Email/Password + one-click Google Sign-In)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  // Firestore data state
  const [products, setProducts] = useState<StorefrontProduct[]>([]);
  const [discountForm, setDiscountForm] = useState<DiscountInfoSetting>(
    DEFAULT_DISCOUNT_INFO,
  );
  const [loyaltyCards, setLoyaltyCards] = useState<CloudLoyaltyCard[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);

  // Active editor state
  const [editingProduct, setEditingProduct] = useState<{
    data: StorefrontProduct;
    isNew: boolean;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [imgPreviewStatus, setImgPreviewStatus] = useState<
    'idle' | 'loading' | 'loaded' | 'error'
  >('idle');
  const [imgPreviewSrc, setImgPreviewSrc] = useState<string | null>(null);

  // Loyalty customer form state
  const [loyaltySearch, setLoyaltySearch] = useState('');
  const [loyaltyPhoneInput, setLoyaltyPhoneInput] = useState('');
  const [loyaltyNameInput, setLoyaltyNameInput] = useState('');
  const [loyaltyNoteInput, setLoyaltyNoteInput] = useState('');
  const [loyaltyExactCount, setLoyaltyExactCount] = useState<string>('1');

  // New admin UID form (owner only)
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  useEffect(() => {
    if (!isOpen) return;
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

  useEffect(() => {
    if (!isOpen || !authReady) return;
    let active = true;
    let unsubRole: (() => void) | null = null;
    setErrorMsg(null);
    if (!user) {
      setIsAdmin(false);
      setIsOwner(false);
      return;
    }
    setCheckingRole(true);
    checkIsAuthorizedAdmin(user)
      .then((res) => {
        if (!active) return;
        setIsAdmin(res.isAdmin);
        setIsOwner(res.isOwner);
        if (!res.isOwner) {
          unsubRole = subscribeOwnAdminStatus(
            user.uid,
            (hasAdminDoc) => {
              if (!active) return;
              setIsAdmin((prev) => {
                if (!prev && hasAdminDoc) {
                  onNotify('Akses Admin aktif! Selamat datang 🎉');
                }
                return hasAdminDoc;
              });
            },
            (err) => {
              if (!active) return;
              console.warn('Admin status listener warning:', err);
            },
          );
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : 'Gagal memeriksa akses admin.',
        );
      })
      .finally(() => {
        if (active) setCheckingRole(false);
      });
    return () => {
      active = false;
      unsubRole?.();
    };
  }, [isOpen, authReady, user]);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [p, d, l] = await Promise.all([
        fetchAllProductsForAdmin(),
        fetchDiscountInfo(),
        fetchAllLoyaltyCardsForAdmin(),
      ]);
      setProducts(p);
      if (d) setDiscountForm(d);
      setLoyaltyCards(l);
      if (isOwner) {
        const adm = await fetchAdminsList();
        setAdmins(adm);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat data Firestore.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAdmin) {
      loadAdminData();
    }
  }, [isOpen, isAdmin, isOwner]);

  const editingImageInfo = useMemo(
    () => normalizeProductImageUrl(editingProduct?.data.imageUrl),
    [editingProduct?.data.imageUrl],
  );

  useEffect(() => {
    if (!editingProduct?.data.imageUrl?.trim()) {
      setImgPreviewStatus('idle');
      setImgPreviewSrc(null);
      return;
    }
    if (!editingImageInfo.isValidFormat || !editingImageInfo.url) {
      setImgPreviewStatus('error');
      setImgPreviewSrc(null);
      return;
    }
    let cancelled = false;
    setImgPreviewStatus('loading');
    setImgPreviewSrc(editingImageInfo.url);

    const tryLoad = (src: string, fallback: string | null) => {
      const tester = new Image();
      tester.referrerPolicy = 'no-referrer';
      tester.onload = () => {
        if (cancelled) return;
        setImgPreviewSrc(src);
        setImgPreviewStatus('loaded');
      };
      tester.onerror = () => {
        if (cancelled) return;
        if (fallback) {
          tryLoad(fallback, null);
        } else {
          setImgPreviewStatus('error');
        }
      };
      tester.src = src;
    };

    tryLoad(editingImageInfo.url, editingImageInfo.fallbackUrl);
    return () => {
      cancelled = true;
    };
  }, [
    editingProduct?.data.imageUrl,
    editingImageInfo.isValidFormat,
    editingImageInfo.url,
    editingImageInfo.fallbackUrl,
  ]);

  const filteredProducts = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.subtitle ?? '').toLowerCase().includes(q),
    );
  }, [products, adminSearch]);

  const filteredLoyaltyCards = useMemo(() => {
    const q = loyaltySearch.trim().toLowerCase();
    if (!q) return loyaltyCards;
    const digits = normalizeWhatsAppPhone(q);
    return loyaltyCards.filter(
      (c) =>
        c.phone.includes(digits || q) ||
        formatWhatsAppDisplay(c.phone).toLowerCase().includes(q) ||
        (c.customerName ?? '').toLowerCase().includes(q),
    );
  }, [loyaltyCards, loyaltySearch]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInAdminWithGoogle();
      onNotify('Berhasil masuk dengan akun Google! 🔐');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Login Google dibatalkan atau gagal.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!emailInput.trim() || passwordInput.length < 6) {
      setErrorMsg('Masukkan email valid & password minimal 6 karakter.');
      return;
    }
    setLoading(true);
    try {
      if (authMode === 'login') {
        await signInAdminWithEmail(emailInput, passwordInput);
        onNotify('Berhasil login admin! 🔐');
      } else {
        await registerAdminWithEmail(
          displayNameInput,
          emailInput,
          passwordInput,
        );
        onNotify(
          'Akun dibuat! Minta owner mendaftarkan UID kamu di tab Admin UID.',
        );
      }
      setPasswordInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Provider Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method). Gunakan tombol "Masuk dengan Google" di atas untuk akses instan sekarang!',
        );
      } else if (
        msg.includes('invalid-credential') ||
        msg.includes('wrong-password')
      ) {
        setErrorMsg(
          'Email atau password tidak sesuai. Pastikan akun sudah dibuat di Firebase Authentication atau gunakan tab "Daftar Akun Admin".',
        );
      } else if (msg.includes('user-not-found')) {
        setErrorMsg(
          'Akun belum terdaftar di Firebase Authentication. Pilih tab "Daftar Akun Admin" untuk membuat akun terlebih dahulu.',
        );
      } else if (msg.includes('email-already-in-use')) {
        setErrorMsg(
          'Email ini sudah terdaftar di Firebase Authentication. Silakan pindah ke tab "Masuk".',
        );
      } else if (msg.includes('weak-password')) {
        setErrorMsg('Password terlalu lemah (minimal 6 karakter).');
      } else if (msg.includes('unauthorized-domain')) {
        setErrorMsg(
          'Domain ini belum diizinkan di Firebase Console (Authentication → Settings → Authorized domains).',
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSeedCatalog = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await seedInitialCatalogToFirestore(DEFAULT_PRODUCTS, []);
      if (res.addedProducts > 0) {
        onNotify(
          `${res.addedProducts} produk awal tersimpan permanen ke Firebase!${
            res.skippedProducts > 0
              ? ` (${res.skippedProducts} sudah ada, tidak ditimpa)`
              : ''
          }`,
        );
      } else {
        onNotify('Semua data produk awal sudah ada di Firebase.');
      }
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        formatFriendlyFirestoreError(err, 'Gagal sinkron data awal.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.data.name.trim()) {
      setErrorMsg('Nama aplikasi wajib diisi.');
      return;
    }
    if (editingProduct.data.variants.length === 0) {
      setErrorMsg('Minimal tambahkan 1 varian harga.');
      return;
    }
    if (
      editingProduct.data.imageUrl?.trim() &&
      !editingImageInfo.isValidFormat
    ) {
      setErrorMsg(
        editingImageInfo.errorHint ||
          `URL foto produk harus diawali https:// atau /assets/ (maks. ${MAX_IMAGE_URL_LENGTH} karakter).`,
      );
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const productToSave: StorefrontProduct = {
        ...editingProduct.data,
        imageUrl: editingImageInfo.url ?? '',
      };
      await saveProductToFirestore(productToSave, editingProduct.isNew);
      onNotify(`${editingProduct.data.name} tersimpan permanen ke Firebase! ✨`);
      setEditingProduct(null);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        formatFriendlyFirestoreError(err, 'Gagal menyimpan produk.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await deleteProductFromFirestore(id);
      setConfirmDeleteId(null);
      onNotify(`${name} dihapus permanen dari Firebase.`);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        formatFriendlyFirestoreError(err, 'Gagal menghapus produk.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleProductActive = async (p: StorefrontProduct) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const nextActive = !p.active;
      await toggleProductActiveInFirestore(p.id, nextActive);
      onNotify(
        nextActive
          ? `${p.name} ditampilkan di katalog publik.`
          : `${p.name} disembunyikan dari katalog publik.`,
      );
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        formatFriendlyFirestoreError(err, 'Gagal mengubah status produk.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleMoveProduct = async (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= products.length) return;
    const first = products[idx];
    const second = products[targetIdx];
    const firstOrder = first.sortOrder;
    const secondOrder =
      second.sortOrder === firstOrder
        ? firstOrder + direction
        : second.sortOrder;
    setLoading(true);
    setErrorMsg(null);
    try {
      await swapProductsSortOrderInFirestore(
        { id: first.id, sortOrder: firstOrder },
        { id: second.id, sortOrder: secondOrder },
      );
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        formatFriendlyFirestoreError(err, 'Gagal mengubah urutan katalog.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDiscountInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountForm.title.trim()) {
      setErrorMsg('Judul info discount wajib diisi.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await saveDiscountInfoToFirestore(discountForm);
      onNotify('Info discount tersimpan permanen di katalog!');
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        formatFriendlyFirestoreError(err, 'Gagal menyimpan info discount.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUid = newAdminUid.trim();
    if (!cleanedUid || !newAdminName.trim()) {
      setErrorMsg('Isi UID Firebase dan Nama admin.');
      return;
    }
    if (!isValidFirebaseUid(cleanedUid)) {
      setErrorMsg(
        'Format UID Firebase tidak valid. Salin UID persis (huruf besar/kecil harus sama, tanpa spasi).',
      );
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await addAuthorizedAdminUid(cleanedUid, newAdminName, newAdminEmail);
      onNotify(`Admin ${newAdminName} berhasil diizinkan!`);
      setNewAdminUid('');
      setNewAdminName('');
      setNewAdminEmail('');
      await loadAdminData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menambah UID admin.',
      );
    } finally {
      setLoading(false);
    }
  };

  const updateVariantField = (
    idx: number,
    patch: Partial<ProductVariant>,
  ) => {
    if (!editingProduct) return;
    const next = [...editingProduct.data.variants];
    next[idx] = { ...next[idx], ...patch };
    setEditingProduct({
      ...editingProduct,
      data: { ...editingProduct.data, variants: next },
    });
  };

  const updateVariantAddon = (
    variantIdx: number,
    addonIdx: number,
    patch: Partial<ProductAddon>,
  ) => {
    if (!editingProduct) return;
    const nextVariants = [...editingProduct.data.variants];
    const currentAddons = [...(nextVariants[variantIdx].addons ?? [])];
    currentAddons[addonIdx] = { ...currentAddons[addonIdx], ...patch };
    nextVariants[variantIdx] = {
      ...nextVariants[variantIdx],
      addons: currentAddons,
    };
    setEditingProduct({
      ...editingProduct,
      data: { ...editingProduct.data, variants: nextVariants },
    });
  };

  const addVariantAddon = (variantIdx: number) => {
    if (!editingProduct) return;
    const nextVariants = [...editingProduct.data.variants];
    const currentAddons = [...(nextVariants[variantIdx].addons ?? [])];
    if (currentAddons.length >= 5) return;
    currentAddons.push({
      id: `addon-${Date.now()}`,
      label: '',
      priceK: 2,
    });
    nextVariants[variantIdx] = {
      ...nextVariants[variantIdx],
      addons: currentAddons,
    };
    setEditingProduct({
      ...editingProduct,
      data: { ...editingProduct.data, variants: nextVariants },
    });
  };

  const removeVariantAddon = (variantIdx: number, addonIdx: number) => {
    if (!editingProduct) return;
    const nextVariants = [...editingProduct.data.variants];
    const nextAddons = (nextVariants[variantIdx].addons ?? []).filter(
      (_, i) => i !== addonIdx,
    );
    nextVariants[variantIdx] = {
      ...nextVariants[variantIdx],
      addons: nextAddons.length > 0 ? nextAddons : undefined,
    };
    setEditingProduct({
      ...editingProduct,
      data: { ...editingProduct.data, variants: nextVariants },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#231a47]/50 backdrop-blur-[3px] cwiyo-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cwiyo-admin-title"
    >
      <div
        className="w-full sm:max-w-xl max-h-[92dvh] bg-white rounded-t-[30px] sm:rounded-[30px] border border-[#e3d4fc] shadow-[0_18px_50px_rgba(44,36,84,0.28)] flex flex-col overflow-hidden cwiyo-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean header matching IMG_0029 reference */}
        <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-dashed border-[#e5d8fb]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] flex items-center justify-center text-white shadow-sm shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="cwiyo-admin-title"
                className="font-display text-lg sm:text-xl font-bold text-[#2c2454] leading-tight truncate"
              >
                Panel Admin Kedai Cwiyo
              </h2>
              <p className="text-xs font-bold text-[#7c3aed]">
                ✨ ADMIN · Kelola Pricelist
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-2xl bg-[#f3efff] hover:bg-[#e7dfff] text-[#42327a] flex items-center justify-center transition-colors shrink-0"
            aria-label="Tutup panel admin"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-[#fff0f4] border border-[#f5a9c0] text-xs font-bold text-[#a32555] leading-relaxed">
              {errorMsg}
            </div>
          )}

          {!authReady || checkingRole ? (
            <p className="text-center py-10 text-sm font-bold text-[#665c96]">
              Memeriksa sesi Firebase...
            </p>
          ) : !user ? (
            /* Login Screen */
            <div className="space-y-4 max-w-md mx-auto py-3">
              <div className="text-center space-y-1">
                <ShieldCheck className="w-10 h-10 text-[#7c3aed] mx-auto" />
                <h3 className="font-display text-xl font-bold text-[#2c2454]">
                  Login Admin Kedai Cwiyo
                </h3>
                <p className="text-xs text-[#5b5282] leading-relaxed">
                  Kelola pricelist, info discount, & loyalty card tersimpan
                  otomatis di Firebase UID. Pemilik utama:{' '}
                  <strong>{OWNER_ADMIN_EMAIL}</strong>.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] hover:brightness-95 text-white font-display text-sm font-bold shadow-[0_6px_18px_rgba(141,92,246,0.28)] transition-all disabled:opacity-60"
              >
                {loading
                  ? 'Memproses...'
                  : 'Masuk dengan Google (Admin Instan)'}
              </button>

              <div className="flex items-center gap-3 text-[11px] font-bold text-[#8a80b8]">
                <span className="flex-1 h-px bg-[#ebe3fb]" />
                <span>atau masuk dengan Email & Password</span>
                <span className="flex-1 h-px bg-[#ebe3fb]" />
              </div>

              <form onSubmit={handleEmailAuth} className="space-y-2.5">
                <div className="flex rounded-2xl bg-[#f4f0ff] p-1 border border-[#e3d7fb]">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      authMode === 'login'
                        ? 'bg-white text-[#2c2454] shadow-sm'
                        : 'text-[#6a5c96]'
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      authMode === 'register'
                        ? 'bg-white text-[#2c2454] shadow-sm'
                        : 'text-[#6a5c96]'
                    }`}
                  >
                    Daftar Akun Admin
                  </button>
                </div>

                {authMode === 'register' && (
                  <input
                    type="text"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    placeholder="Nama tampilan admin"
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-white border border-[#d9ccf7] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                    required
                  />
                )}
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Email admin (contoh: admin@cwiyo.com)"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-white border border-[#d9ccf7] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                />
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Password (minimal 6 karakter)"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-white border border-[#d9ccf7] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] rounded-2xl bg-[#ffe055] hover:bg-[#ffd62b] border border-[#dfc14c] text-[#2c2454] font-display text-sm font-bold disabled:opacity-60"
                >
                  {authMode === 'login' ? 'Masuk dengan Password' : 'Buat Akun'}
                </button>
              </form>
            </div>
          ) : !isAdmin ? (
            /* Signed in but not authorized as admin UID yet */
            <div className="bg-[#fff8d6] rounded-2xl border border-[#ebd065] p-5 text-center space-y-3">
              <h3 className="font-display text-lg font-bold text-[#2c2454]">
                Akun belum terdaftar sebagai Admin
              </h3>
              <p className="text-xs text-[#5b5282] leading-relaxed">
                Akun <strong>{user.email}</strong> (UID di bawah) belum diberi
                izin admin. Kirimkan UID ini ke pemilik utama (
                <strong>{OWNER_ADMIN_EMAIL}</strong>) untuk ditambahkan di tab{' '}
                <strong>Admin UID</strong>, atau pastikan dokumen Firestore ada
                persis di path berikut:
              </p>
              <div className="space-y-1.5">
                <div className="p-2.5 rounded-xl bg-white border border-[#ebd065] font-mono text-xs font-bold text-[#2c2454] break-all select-all">
                  {user.uid}
                </div>
                <p className="text-[11px] text-[#6d5b20] font-mono break-all">
                  Path Firestore: <strong>admins/{user.uid}</strong>
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(user.uid);
                      onNotify('UID berhasil disalin! 📋');
                    } catch {
                      setErrorMsg('Gagal menyalin otomatis, blok teks UID lalu salin manual.');
                    }
                  }}
                  className="min-h-[40px] px-4 rounded-full bg-white hover:bg-[#faf5ff] border border-[#d6bdfb] text-[#4c3f7a] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin UID</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    setErrorMsg(null);
                    setCheckingRole(true);
                    try {
                      const res = await checkIsAuthorizedAdmin(user);
                      setIsAdmin(res.isAdmin);
                      setIsOwner(res.isOwner);
                      if (res.isAdmin) {
                        onNotify('Akses Admin aktif! Selamat datang 🎉');
                      } else {
                        setErrorMsg(
                          `Dokumen admins/${user.uid} belum ditemukan di Firestore. Pastikan nama collection paling atas adalah "admins" dan huruf besar/kecil UID sama persis.`,
                        );
                      }
                    } catch (err) {
                      setErrorMsg(
                        err instanceof Error
                          ? err.message
                          : 'Gagal memeriksa akses admin.',
                      );
                    } finally {
                      setCheckingRole(false);
                    }
                  }}
                  className="min-h-[40px] px-4 rounded-full bg-[#ffe055] hover:bg-[#ffd62b] border border-[#dfc14c] text-[#2c2454] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Cek Ulang Akses</span>
                </button>
                <button
                  type="button"
                  onClick={signOutAdmin}
                  className="min-h-[40px] px-5 rounded-full bg-[#e85d8f] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          ) : (
            /* Authorized Admin Dashboard matching IMG_0029 */
            <div className="space-y-4">
              {/* Green session status box matching IMG_0029 */}
              <div className="rounded-2xl bg-[#ecfdf5] border border-[#86efac] p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1 text-xs sm:text-[13px] text-[#14532d] leading-snug">
                    <p className="font-bold truncate">
                      Login: {user.email || user.displayName} (Firebase UID ✓)
                    </p>
                    <p className="text-[11px] font-semibold text-[#166534] truncate">
                      Role: {isOwner ? 'OWNER ADMIN' : 'ADMIN'} · UID:{' '}
                      <span className="font-mono">{user.uid}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={loadAdminData}
                    className="p-1.5 rounded-lg text-[#15803d] hover:bg-[#d1fae5] shrink-0"
                    title="Muat ulang data Firebase"
                    aria-label="Muat ulang data Firebase"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={signOutAdmin}
                  className="w-full min-h-[42px] rounded-xl bg-white hover:bg-[#f0fdf4] border border-[#86efac] text-[#166534] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>

              {/* Admin pill tab bar matching IMG_0029 */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {(
                  [
                    {
                      id: 'products',
                      label: `Kelola Pricelist (${products.length})`,
                      icon: <Tag className="w-3.5 h-3.5" />,
                    },
                    {
                      id: 'discount',
                      label: 'Info Discount',
                      icon: <Percent className="w-3.5 h-3.5" />,
                    },
                    {
                      id: 'loyalty',
                      label: `Loyalty (${loyaltyCards.length})`,
                      icon: <Award className="w-3.5 h-3.5" />,
                    },
                    ...(isOwner
                      ? [{ id: 'admins' as AdminTab, label: 'Admin UID' }]
                      : []),
                  ] as Array<{
                    id: AdminTab;
                    label: string;
                    icon?: React.ReactNode;
                  }>
                ).map((t) => {
                  const active = adminTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setAdminTab(t.id);
                        setEditingProduct(null);
                      }}
                      className={`min-h-[40px] px-4 rounded-full text-xs sm:text-[13px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#ff4d9e] to-[#8d5cf6] text-white shadow-[0_4px_12px_rgba(141,92,246,0.28)]'
                          : 'bg-[#f4f0ff] text-[#4c3f7a] border border-[#e3d7fb] hover:bg-[#ebe3ff]'
                      }`}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-dashed border-[#e5d8fb]" />

              {/* One-click seed banner if Firestore products empty */}
              {adminTab === 'products' &&
                products.length === 0 &&
                !editingProduct && (
                  <div className="rounded-2xl bg-[#fff9db] border-2 border-dashed border-[#f0c94f] p-4 text-center space-y-2.5">
                    <Database className="w-7 h-7 text-[#9c6b12] mx-auto" />
                    <p className="text-sm font-bold text-[#2c2454]">
                      Database Firebase masih kosong
                    </p>
                    <p className="text-xs text-[#5b5282]">
                      Klik sekali untuk menyalin 15 aplikasi awal ke Firebase
                      agar bisa diedit otomatis.
                    </p>
                    <button
                      type="button"
                      onClick={handleSeedCatalog}
                      disabled={loading}
                      className="min-h-[42px] px-5 rounded-full bg-[#ffe055] hover:bg-[#ffd62b] border border-[#d6b23e] text-[#2c2454] text-xs font-bold disabled:opacity-60"
                    >
                      {loading
                        ? 'Menyimpan...'
                        : 'Sinkronkan Data Awal ke Firebase'}
                    </button>
                  </div>
                )}

              {/* === TAB 1: PRODUCTS LIST === */}
              {adminTab === 'products' && !editingProduct && (
                <div className="space-y-3">
                  {/* Info permanent save status */}
                  {products.length > 0 && (
                    <div className="rounded-2xl bg-[#f5f0ff] border border-[#ddd0f8] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#4c3a78]">
                      <span>
                        Semua edit & tambah APK tersimpan permanen di Firebase
                        dan langsung tampil ke semua pengunjung.
                      </span>
                      {products.length < DEFAULT_PRODUCTS.length && (
                        <button
                          type="button"
                          onClick={handleSeedCatalog}
                          disabled={loading}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-[#cbb4f2] text-[#5e3d9e] font-bold hover:bg-[#efe6ff] disabled:opacity-60"
                        >
                          + Data awal
                        </button>
                      )}
                    </div>
                  )}

                  {/* Search input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#7c3aed] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      placeholder="Cari APK yang mau diedit..."
                      className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl bg-white border border-[#d9ccf7] text-sm font-semibold text-[#2c2454] placeholder:text-[#9085b8] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                    />
                  </div>

                  {/* Full-width gradient + Tambah APK Baru CTA */}
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      const maxSort = products.reduce(
                        (max, item) => Math.max(max, item.sortOrder),
                        -1,
                      );
                      setEditingProduct({
                        data: emptyProduct(maxSort + 1),
                        isNew: true,
                      });
                    }}
                    className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] hover:brightness-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(198,86,242,0.28)] transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah APK Baru</span>
                  </button>

                  {/* Product cards */}
                  <div className="space-y-2.5">
                    {filteredProducts.map((p, idx) => {
                      const minPrice =
                        p.variants.length > 0
                          ? Math.min(...p.variants.map((v) => v.priceK))
                          : 0;
                      const isConfirmingDelete = confirmDeleteId === p.id;
                      const canReorder = !adminSearch.trim();
                      return (
                        <div
                          key={p.id}
                          className="rounded-2xl bg-white border border-[#e3d7fb] p-3 flex items-center justify-between gap-2.5 hover:border-[#c3aef5] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AppIcon
                              productId={p.id}
                              productName={p.name}
                              imageUrl={p.imageUrl}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="font-display text-sm sm:text-[15px] font-bold text-[#2c2454] truncate">
                                  {p.name}
                                </p>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                                    p.active
                                      ? 'bg-[#dcfce7] text-[#15803d]'
                                      : 'bg-[#fef3c7] text-[#92400e]'
                                  }`}
                                >
                                  {p.active ? 'Live' : 'Hidden'}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-[#6d3fc4] truncate tabular-nums">
                                {p.category} · {formatRupiahFromK(minPrice)} ·{' '}
                                {p.variants.length} varian
                                {p.discountInfo ? ` · ${p.discountInfo}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {canReorder && (
                              <div className="flex flex-col gap-0.5 mr-0.5">
                                <button
                                  type="button"
                                  disabled={loading || idx === 0}
                                  onClick={() => handleMoveProduct(idx, -1)}
                                  className="w-6 h-5 rounded-md bg-[#f5f0ff] hover:bg-[#e5d8fb] text-[#5b3fa6] flex items-center justify-center disabled:opacity-30"
                                  aria-label={`Naikkan urutan ${p.name}`}
                                  title="Geser ke atas"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    loading || idx === products.length - 1
                                  }
                                  onClick={() => handleMoveProduct(idx, 1)}
                                  className="w-6 h-5 rounded-md bg-[#f5f0ff] hover:bg-[#e5d8fb] text-[#5b3fa6] flex items-center justify-center disabled:opacity-30"
                                  aria-label={`Turunkan urutan ${p.name}`}
                                  title="Geser ke bawah"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => handleToggleProductActive(p)}
                              className="min-w-[34px] min-h-[36px] rounded-xl bg-[#f7f4ff] hover:bg-[#ece4ff] text-[#5b3fa6] flex items-center justify-center transition-colors disabled:opacity-50"
                              aria-label={
                                p.active
                                  ? `Sembunyikan ${p.name}`
                                  : `Tampilkan ${p.name}`
                              }
                              title={
                                p.active
                                  ? 'Sembunyikan dari katalog'
                                  : 'Tampilkan di katalog'
                              }
                            >
                              {p.active ? (
                                <Eye className="w-3.5 h-3.5" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                setEditingProduct({
                                  data: {
                                    ...p,
                                    variants: p.variants.map((v) => ({
                                      ...v,
                                      addons: v.addons
                                        ? v.addons.map((a) => ({ ...a }))
                                        : undefined,
                                    })),
                                  },
                                  isNew: false,
                                });
                              }}
                              className="min-w-[34px] min-h-[36px] rounded-xl bg-[#f3efff] hover:bg-[#e7dfff] text-[#5b3fa6] flex items-center justify-center transition-colors"
                              aria-label={`Edit ${p.name}`}
                              title={`Edit ${p.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {isConfirmingDelete ? (
                              <button
                                type="button"
                                disabled={loading}
                                onClick={() => handleDeleteProduct(p.id, p.name)}
                                className="min-h-[36px] px-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[11px] font-bold transition-colors disabled:opacity-60"
                              >
                                Yakin?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="min-w-[34px] min-h-[36px] rounded-xl bg-[#fff0f3] hover:bg-[#ffe1e8] text-[#dc2626] flex items-center justify-center transition-colors"
                                aria-label={`Hapus ${p.name}`}
                                title={`Hapus ${p.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Product Editor Form */}
              {adminTab === 'products' && editingProduct && (
                <form
                  onSubmit={handleSaveProduct}
                  className="space-y-3 bg-[#faf8ff] rounded-2xl border border-[#d9ccf7] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AppIcon
                        productId={editingProduct.data.id || editingProduct.data.name}
                        productName={editingProduct.data.name}
                        imageUrl={editingProduct.data.imageUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#2c2454] truncate">
                          {editingProduct.isNew
                            ? 'Tambah APK Baru'
                            : `Edit ${editingProduct.data.name || 'APK'}`}
                        </h3>
                        <p className="text-[11px] font-semibold text-[#6f5a91] truncate">
                          {editingProduct.isNew
                            ? 'Akan disimpan permanen ke katalog Firebase'
                            : 'Perubahan otomatis tersimpan permanen di Firebase'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-xs font-bold text-[#c4366b] hover:underline shrink-0"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      maxLength={60}
                      value={editingProduct.data.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            name,
                            id: editingProduct.isNew
                              ? slugifySafeId(name)
                              : editingProduct.data.id,
                          },
                        });
                      }}
                      placeholder="Nama APK (mis. SPOTIFY)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                      required
                    />
                    <select
                      value={editingProduct.data.category}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            category: e.target.value as Exclude<
                              ProductCategory,
                              'Semua'
                            >,
                          },
                        })
                      }
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    >
                      {PRODUCT_CATS.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      maxLength={100}
                      value={editingProduct.data.subtitle ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            subtitle: e.target.value,
                          },
                        })
                      }
                      placeholder="Subjudul singkat (opsional)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                    <input
                      type="text"
                      maxLength={24}
                      value={editingProduct.data.badge ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            badge: e.target.value,
                          },
                        })
                      }
                      placeholder="Badge (opsional, mis. Terlaris)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-[11px] font-bold text-[#5b5282]">
                        Info Discount Produk (opsional, ganti manual)
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={editingProduct.data.discountInfo ?? ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            data: {
                              ...editingProduct.data,
                              discountInfo: e.target.value,
                            },
                          })
                        }
                        placeholder="Contoh: Diskon 10% / Hemat 5K"
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-[#5b5282]">
                        Urutan Tampil
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={editingProduct.data.sortOrder}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            data: {
                              ...editingProduct.data,
                              sortOrder: Math.max(
                                0,
                                Math.round(Number(e.target.value) || 0),
                              ),
                            },
                          })
                        }
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-bold tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-[#5b5282]">
                      Link Foto / Logo Produk (opsional)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="url"
                        maxLength={MAX_IMAGE_URL_LENGTH}
                        value={editingProduct.data.imageUrl ?? ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            data: {
                              ...editingProduct.data,
                              imageUrl: e.target.value,
                            },
                          })
                        }
                        placeholder="Tempel link gambar (https://..., Google Drive, Dropbox, Imgur, atau /assets/...)"
                        className="w-full min-h-[40px] pl-3 pr-9 rounded-xl bg-white border border-[#d9ccf7] text-xs font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
                      />
                      {editingProduct.data.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct({
                              ...editingProduct,
                              data: {
                                ...editingProduct.data,
                                imageUrl: '',
                              },
                            })
                          }
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#7c3aed] hover:bg-[#f3ebff] flex items-center justify-center"
                          aria-label="Hapus link gambar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {editingProduct.data.imageUrl?.trim() ? (
                      <div
                        className={`rounded-xl border px-3 py-2 text-[11px] leading-snug space-y-1 ${
                          imgPreviewStatus === 'loaded'
                            ? 'bg-[#ecfdf5] border-[#86efac] text-[#14532d]'
                            : imgPreviewStatus === 'error'
                              ? 'bg-[#fff7ed] border-[#fdba74] text-[#9a3412]'
                              : 'bg-white border-[#ddd0f8] text-[#5b5282]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {imgPreviewStatus === 'loaded' && imgPreviewSrc && (
                            <img
                              src={imgPreviewSrc}
                              alt="Preview logo"
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-lg object-cover bg-white ring-1 ring-black/10 shrink-0"
                            />
                          )}
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="font-bold">
                              {imgPreviewStatus === 'loading' &&
                                'Sedang mengecek link gambar...'}
                              {imgPreviewStatus === 'loaded' &&
                                'Gambar berhasil dimuat ✓'}
                              {imgPreviewStatus === 'error' &&
                                'Gambar belum bisa ditampilkan dari link ini.'}
                            </p>
                            {editingImageInfo.convertedReason && (
                              <p className="font-semibold opacity-90">
                                {editingImageInfo.convertedReason}.
                              </p>
                            )}
                            {imgPreviewStatus === 'error' && (
                              <p className="font-medium opacity-95">
                                {editingImageInfo.errorHint ||
                                  'Pastikan yang ditempel adalah link langsung ke file gambar (buka gambar → klik kanan/tekan tahan → "Salin alamat gambar") dan tidak dikunci/privat.'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#7a6b9e]">
                        Kosongkan jika ingin pakai logo otomatis (Netflix, HBO,
                        Canva, CapCut, Disney+, Spotify, dll.).
                      </p>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#2c2454]">
                    <input
                      type="checkbox"
                      checked={editingProduct.data.active}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          data: {
                            ...editingProduct.data,
                            active: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-[#8d5cf6]"
                    />
                    Tampilkan (Live) di katalog publik
                  </label>

                  <div className="space-y-2.5 border-t border-dashed border-[#d9ccf7] pt-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#2c2454]">
                        Varian Paket (harga dalam ribuan K)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            data: {
                              ...editingProduct.data,
                              variants: [
                                ...editingProduct.data.variants,
                                {
                                  id: `v-${Date.now()}`,
                                  type: 'Sharing',
                                  duration: '1 Month',
                                  priceK: 20,
                                },
                              ],
                            },
                          })
                        }
                        className="text-xs font-bold text-[#7c3aed] hover:underline"
                      >
                        + Tambah Varian
                      </button>
                    </div>

                    {editingProduct.data.variants.map((v, idx) => (
                      <div
                        key={v.id || idx}
                        className="rounded-xl bg-white border border-[#e3d7fb] p-2.5 space-y-2"
                      >
                        <div className="grid grid-cols-12 gap-1.5 items-center">
                          <input
                            type="text"
                            maxLength={40}
                            value={v.type}
                            onChange={(e) =>
                              updateVariantField(idx, { type: e.target.value })
                            }
                            placeholder="Tipe (Sharing)"
                            className="col-span-4 min-h-[36px] px-2 rounded-lg bg-[#faf8ff] border border-[#d9ccf7] text-xs font-semibold"
                          />
                          <input
                            type="text"
                            maxLength={40}
                            value={v.duration}
                            onChange={(e) =>
                              updateVariantField(idx, {
                                duration: e.target.value,
                              })
                            }
                            placeholder="Durasi (1 Month)"
                            className="col-span-4 min-h-[36px] px-2 rounded-lg bg-[#faf8ff] border border-[#d9ccf7] text-xs font-semibold"
                          />
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={v.priceK}
                            onChange={(e) =>
                              updateVariantField(idx, {
                                priceK:
                                  e.target.value === ''
                                    ? 0
                                    : Number(e.target.value),
                              })
                            }
                            placeholder="K"
                            className="col-span-3 min-h-[36px] px-2 rounded-lg bg-[#faf8ff] border border-[#d9ccf7] text-xs font-bold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...editingProduct,
                                data: {
                                  ...editingProduct.data,
                                  variants: editingProduct.data.variants.filter(
                                    (_, i) => i !== idx,
                                  ),
                                },
                              })
                            }
                            className="col-span-1 min-h-[36px] rounded-lg text-[#dc2626] hover:bg-[#ffeef5] flex items-center justify-center"
                            aria-label="Hapus varian"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={80}
                            value={v.note ?? ''}
                            onChange={(e) =>
                              updateVariantField(idx, { note: e.target.value })
                            }
                            placeholder="Catatan varian (opsional)"
                            className="flex-1 min-h-[32px] px-2.5 rounded-lg bg-[#faf8ff] border border-[#e6dcfa] text-[11px] font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => addVariantAddon(idx)}
                            className="text-[11px] font-bold text-[#7c3aed] hover:underline whitespace-nowrap shrink-0"
                          >
                            + Add-on
                          </button>
                        </div>

                        {v.addons && v.addons.length > 0 && (
                          <div className="space-y-1.5 pl-2 border-l-2 border-[#e3d7fb]">
                            {v.addons.map((addon, addonIdx) => (
                              <div
                                key={addon.id || addonIdx}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  maxLength={30}
                                  value={addon.label}
                                  onChange={(e) =>
                                    updateVariantAddon(idx, addonIdx, {
                                      label: e.target.value,
                                    })
                                  }
                                  placeholder="Nama add-on (mis. Designer)"
                                  className="flex-1 min-h-[30px] px-2 rounded-lg bg-white border border-[#d9ccf7] text-[11px] font-semibold"
                                />
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  value={addon.priceK}
                                  onChange={(e) =>
                                    updateVariantAddon(idx, addonIdx, {
                                      priceK: Number(e.target.value) || 0,
                                    })
                                  }
                                  placeholder="+K"
                                  className="w-16 min-h-[30px] px-2 rounded-lg bg-white border border-[#d9ccf7] text-[11px] font-bold tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeVariantAddon(idx, addonIdx)
                                  }
                                  className="min-w-[26px] min-h-[30px] rounded-lg text-[#dc2626] hover:bg-[#ffeef5] flex items-center justify-center"
                                  aria-label="Hapus add-on"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] text-white font-display text-sm font-bold disabled:opacity-60"
                  >
                    {loading
                      ? 'Menyimpan permanen...'
                      : 'Simpan Permanen ke Firebase'}
                  </button>
                </form>
              )}

              {/* === TAB 2: INFO DISCOUNT MANUAL === */}
              {adminTab === 'discount' && (
                <form
                  onSubmit={handleSaveDiscountInfo}
                  className="space-y-3 bg-[#faf8ff] rounded-2xl border border-[#d9ccf7] p-4"
                >
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-bold text-[#2c2454] flex items-center gap-1.5">
                      <Percent className="w-4 h-4 text-[#9c3870]" />
                      <span>Informasi Discount Pricelist</span>
                    </h3>
                    <p className="text-xs text-[#5b5282] leading-relaxed">
                      Teks ini tampil di bagian atas katalog. Ganti kapan saja
                      secara manual, lalu tekan Simpan.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#5b5282]">
                      Judul Info Discount
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={discountForm.title}
                      onChange={(e) =>
                        setDiscountForm({
                          ...discountForm,
                          title: e.target.value,
                        })
                      }
                      placeholder="Contoh: Info Discount Pricelist"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#5b5282]">
                      Sorotan Singkat (opsional)
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={discountForm.highlight ?? ''}
                      onChange={(e) =>
                        setDiscountForm({
                          ...discountForm,
                          highlight: e.target.value,
                        })
                      }
                      placeholder="Contoh: Diskon s/d 15% / Akhir Bulan"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#5b5282]">
                      Detail Pesan Diskon
                    </label>
                    <textarea
                      rows={4}
                      maxLength={300}
                      value={discountForm.message}
                      onChange={(e) =>
                        setDiscountForm({
                          ...discountForm,
                          message: e.target.value,
                        })
                      }
                      placeholder="Tulis info diskon manual di sini (mis. Netflix 1M diskon 3K, pembelian bundle 2 APK hemat 5K, dst.)..."
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold resize-none"
                    />
                    <p className="text-[11px] text-[#7a6b9e] text-right tabular-nums">
                      {discountForm.message.length}/300
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#2c2454]">
                    <input
                      type="checkbox"
                      checked={discountForm.enabled}
                      onChange={(e) =>
                        setDiscountForm({
                          ...discountForm,
                          enabled: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[#8d5cf6]"
                    />
                    Tampilkan kartu Info Discount di halaman katalog
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#cf69a6] via-[#a667db] to-[#7476e0] text-white font-display text-sm font-bold disabled:opacity-60"
                  >
                    {loading ? 'Menyimpan...' : 'Simpan Info Discount'}
                  </button>
                </form>
              )}

              {/* === TAB: LOYALTY CARD CUSTOMER MANAGER === */}
              {adminTab === 'loyalty' && (
                <div className="space-y-3">
                  <div className="bg-[#fffce8] rounded-2xl border-2 border-[#ebd065] p-4 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#2c2454] flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-[#c4366b]" />
                      <span>Tambah / Edit Stamp Loyalty Customer</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="tel"
                        value={loyaltyPhoneInput}
                        onChange={(e) => setLoyaltyPhoneInput(e.target.value)}
                        placeholder="No. WA Customer (0812...)"
                        className="min-h-[40px] px-3 rounded-xl bg-white border border-[#ebd065] text-xs sm:text-sm font-bold"
                        inputMode="tel"
                      />
                      <input
                        type="text"
                        value={loyaltyNameInput}
                        onChange={(e) => setLoyaltyNameInput(e.target.value)}
                        placeholder="Nama Customer (opsional)"
                        maxLength={50}
                        className="min-h-[40px] px-3 rounded-xl bg-white border border-[#ebd065] text-xs sm:text-sm font-semibold"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={loyaltyNoteInput}
                        onChange={(e) => setLoyaltyNoteInput(e.target.value)}
                        placeholder="Catatan (mis. Order HBO Max)"
                        maxLength={120}
                        className="col-span-2 min-h-[40px] px-3 rounded-xl bg-white border border-[#ebd065] text-xs font-semibold"
                      />
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={loyaltyExactCount}
                        onChange={(e) => setLoyaltyExactCount(e.target.value)}
                        placeholder="Set stamp"
                        className="min-h-[40px] px-3 rounded-xl bg-white border border-[#ebd065] text-xs font-bold tabular-nums"
                        aria-label="Jumlah stamp manual"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={async () => {
                          if (!loyaltyPhoneInput.trim()) {
                            setErrorMsg('Masukkan nomor WA customer terlebih dahulu.');
                            return;
                          }
                          setLoading(true);
                          setErrorMsg(null);
                          try {
                            const updated = await upsertLoyaltyCardInFirestore({
                              rawPhone: loyaltyPhoneInput,
                              customerName: loyaltyNameInput || undefined,
                              stampCount: 0,
                              note: loyaltyNoteInput || undefined,
                              delta: 1,
                              mode: 'delta',
                            });
                            onNotify(
                              `+1 stamp untuk ${formatWhatsAppDisplay(updated.phone)} (Total: ${updated.stampCount}/8) 🍯`,
                            );
                            setLoyaltyNoteInput('');
                            await loadAdminData();
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error
                                ? err.message
                                : 'Gagal menambah stamp.',
                            );
                          } finally {
                            setLoading(false);
                          }
                        }}
                        className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#ff4d9e] to-[#8d5cf6] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+1 Stamp</span>
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={async () => {
                          if (!loyaltyPhoneInput.trim()) {
                            setErrorMsg('Masukkan nomor WA customer terlebih dahulu.');
                            return;
                          }
                          setLoading(true);
                          setErrorMsg(null);
                          try {
                            const count = Math.max(
                              0,
                              Math.min(20, Number(loyaltyExactCount) || 0),
                            );
                            const updated = await upsertLoyaltyCardInFirestore({
                              rawPhone: loyaltyPhoneInput,
                              customerName: loyaltyNameInput,
                              stampCount: count,
                              note: loyaltyNoteInput || undefined,
                              mode: 'set',
                            });
                            onNotify(
                              `Stamp ${formatWhatsAppDisplay(updated.phone)} diset ke ${updated.stampCount}/8 ✨`,
                            );
                            setLoyaltyNoteInput('');
                            await loadAdminData();
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error
                                ? err.message
                                : 'Gagal menyimpan loyalty card.',
                            );
                          } finally {
                            setLoading(false);
                          }
                        }}
                        className="min-h-[42px] rounded-xl bg-[#ffe055] hover:bg-[#ffd62b] border border-[#dfc14c] text-[#2c2454] text-xs font-bold disabled:opacity-60"
                      >
                        Set Stamp ({loyaltyExactCount || 0})
                      </button>
                    </div>
                  </div>

                  {/* Search existing customer loyalty cards */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#7c3aed] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={loyaltySearch}
                      onChange={(e) => setLoyaltySearch(e.target.value)}
                      placeholder="Cari WA atau nama customer..."
                      className="w-full min-h-[42px] pl-11 pr-4 rounded-2xl bg-white border border-[#d9ccf7] text-xs sm:text-sm font-semibold text-[#2c2454]"
                    />
                  </div>

                  {filteredLoyaltyCards.length === 0 ? (
                    <p className="text-center text-xs text-[#665c96] py-6">
                      Belum ada data loyalty customer tersimpan.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredLoyaltyCards.map((card) => (
                        <div
                          key={card.phone}
                          className="rounded-2xl bg-white border border-[#e3d7fb] p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-display text-sm font-bold text-[#2c2454] flex items-center gap-2 flex-wrap">
                                <span>{card.customerName || 'Customer'}</span>
                                <span className="px-2 py-0.5 rounded-full bg-[#fff3a6] border border-[#e8bc35] text-[11px] font-extrabold text-[#5e3b09] tabular-nums">
                                  {card.stampCount} / 8 Stamp
                                </span>
                              </p>
                              <p className="font-mono text-xs font-bold text-[#6d3fc4]">
                                {formatWhatsAppDisplay(card.phone)}
                              </p>
                              {card.lastNote && (
                                <p className="text-[11px] text-[#665c96] truncate">
                                  Terakhir: {card.lastNote}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              disabled={loading}
                              onClick={() => {
                                setLoyaltyPhoneInput(
                                  formatWhatsAppDisplay(card.phone),
                                );
                                setLoyaltyNameInput(card.customerName ?? '');
                                setLoyaltyExactCount(String(card.stampCount));
                                setLoyaltyNoteInput('');
                              }}
                              className="min-w-[34px] min-h-[34px] rounded-xl bg-[#f3efff] text-[#5b3fa6] flex items-center justify-center shrink-0"
                              aria-label={`Edit loyalty ${card.phone}`}
                              title="Edit di form atas"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              disabled={loading}
                              onClick={async () => {
                                setLoading(true);
                                setErrorMsg(null);
                                try {
                                  const updated =
                                    await upsertLoyaltyCardInFirestore({
                                      rawPhone: card.phone,
                                      stampCount: card.stampCount,
                                      delta: 1,
                                      mode: 'delta',
                                    });
                                  onNotify(
                                    `+1 stamp → ${updated.stampCount}/8 🍯`,
                                  );
                                  await loadAdminData();
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal update stamp.',
                                  );
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              className="min-h-[32px] px-3 rounded-lg bg-[#dcfce7] hover:bg-[#bbf7d0] text-[#15803d] text-xs font-extrabold inline-flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>1 Stamp</span>
                            </button>
                            <button
                              type="button"
                              disabled={loading || card.stampCount <= 0}
                              onClick={async () => {
                                setLoading(true);
                                setErrorMsg(null);
                                try {
                                  const updated =
                                    await upsertLoyaltyCardInFirestore({
                                      rawPhone: card.phone,
                                      stampCount: card.stampCount,
                                      delta: -1,
                                      mode: 'delta',
                                    });
                                  onNotify(
                                    `-1 stamp → ${updated.stampCount}/8`,
                                  );
                                  await loadAdminData();
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal update stamp.',
                                  );
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              className="min-h-[32px] px-2.5 rounded-lg bg-[#f3efff] hover:bg-[#e7dfff] text-[#5b3fa6] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                            >
                              <Minus className="w-3.5 h-3.5" />
                              <span>1</span>
                            </button>
                            <button
                              type="button"
                              disabled={loading || card.stampCount === 0}
                              onClick={async () => {
                                setLoading(true);
                                setErrorMsg(null);
                                try {
                                  await upsertLoyaltyCardInFirestore({
                                    rawPhone: card.phone,
                                    stampCount: 0,
                                    note: 'Reset stamp setelah klaim reward',
                                    mode: 'set',
                                  });
                                  onNotify('Stamp direset ke 0.');
                                  await loadAdminData();
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal reset stamp.',
                                  );
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              className="min-h-[32px] px-2.5 rounded-lg bg-[#fff3c7] hover:bg-[#ffe899] text-[#7c5206] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset 0</span>
                            </button>
                            <button
                              type="button"
                              disabled={loading}
                              onClick={async () => {
                                setLoading(true);
                                setErrorMsg(null);
                                try {
                                  await deleteLoyaltyCardFromFirestore(
                                    card.phone,
                                  );
                                  onNotify('Data loyalty customer dihapus.');
                                  await loadAdminData();
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal menghapus data loyalty.',
                                  );
                                } finally {
                                  setLoading(false);
                                }
                              }}
                              className="ml-auto min-w-[32px] min-h-[32px] rounded-lg bg-[#fff0f3] text-[#dc2626] flex items-center justify-center"
                              aria-label={`Hapus loyalty ${card.phone}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* === TAB 4: OWNER MANAGE ADMIN UIDs === */}
              {adminTab === 'admins' && isOwner && (
                <div className="space-y-3">
                  <form
                    onSubmit={handleAddAdmin}
                    className="bg-[#faf8ff] rounded-2xl border border-[#d9ccf7] p-4 space-y-2.5"
                  >
                    <h3 className="font-display text-sm font-bold text-[#2c2454] flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-[#7c3aed]" />
                      <span>Tambah UID Admin Baru</span>
                    </h3>
                    <input
                      type="text"
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder="Firebase UID admin"
                      className="w-full min-h-[38px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-mono"
                      required
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="Nama admin"
                        className="min-h-[38px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-semibold"
                        required
                      />
                      <input
                        type="email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Email (opsional)"
                        className="min-h-[38px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-semibold"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-[#ff4d9e] to-[#8d5cf6] text-white text-xs font-bold"
                    >
                      Izinkan UID Admin
                    </button>
                  </form>

                  <div className="space-y-2">
                    {admins.map((adm) => (
                      <div
                        key={adm.uid}
                        className="rounded-2xl bg-white border border-[#e3d7fb] p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#2c2454]">
                            {adm.displayName}
                          </p>
                          <p className="font-mono text-[10px] text-[#665c96] truncate">
                            {adm.uid}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={async () => {
                            setLoading(true);
                            setErrorMsg(null);
                            try {
                              await removeAuthorizedAdminUid(adm.uid);
                              onNotify(`Admin ${adm.displayName} dihapus.`);
                              await loadAdminData();
                            } catch (err) {
                              setErrorMsg(
                                err instanceof Error
                                  ? err.message
                                  : 'Gagal menghapus UID admin.',
                              );
                            } finally {
                              setLoading(false);
                            }
                          }}
                          className="min-w-[34px] min-h-[34px] rounded-xl bg-[#fff0f3] text-[#dc2626] flex items-center justify-center shrink-0 disabled:opacity-50"
                          aria-label={`Hapus admin ${adm.displayName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
