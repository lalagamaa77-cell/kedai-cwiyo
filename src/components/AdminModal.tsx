import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Copy,
  Database,
  KeyRound,
  LogOut,
  Minus,
  Pencil,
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
  PRODUCTS as DEFAULT_PRODUCTS,
  VOUCHERS as DEFAULT_VOUCHERS,
  type CloudLoyaltyCard,
  type ProductCategory,
  type ProductVariant,
} from '../data';
import {
  addAuthorizedAdminUid,
  checkIsAuthorizedAdmin,
  deleteFlashSaleFromFirestore,
  deleteLoyaltyCardFromFirestore,
  deleteProductFromFirestore,
  deleteVoucherFromFirestore,
  fetchAdminsList,
  fetchAllFlashSalesForAdmin,
  fetchAllLoyaltyCardsForAdmin,
  fetchAllProductsForAdmin,
  fetchAllVouchersForAdmin,
  isValidFirebaseUid,
  OWNER_ADMIN_EMAIL,
  registerAdminWithEmail,
  removeAuthorizedAdminUid,
  saveFlashSaleToFirestore,
  saveProductToFirestore,
  saveVoucherToFirestore,
  seedInitialCatalogToFirestore,
  signInAdminWithEmail,
  signInAdminWithGoogle,
  signOutAdmin,
  slugifySafeId,
  subscribeOwnAdminStatus,
  upsertLoyaltyCardInFirestore,
  type AdminRecord,
  type StorefrontFlashSale,
  type StorefrontProduct,
  type StorefrontVoucher,
} from '../firebase';
import {
  formatRupiahFromK,
  formatWhatsAppDisplay,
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

type AdminTab = 'products' | 'vouchers' | 'flashsales' | 'loyalty' | 'admins';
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
    imageUrl: '',
    active: true,
    sortOrder,
    variants: [
      { id: 'v-1', type: 'Sharing', duration: '1 Month', priceK: 15 },
    ],
  };
}

function emptyVoucher(): StorefrontVoucher {
  return {
    id: '',
    code: '',
    title: '',
    description: '',
    discountType: 'fixed',
    value: 2,
    minPurchaseK: 12,
    stubLabel: '2K OFF',
    active: true,
  };
}

function toLocalDatetimeInput(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function emptyFlashSale(): StorefrontFlashSale {
  const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
  return {
    id: '',
    productId: 'netflix',
    productName: 'NETFLIX',
    type: '1P2U',
    duration: '1 Month',
    originalPriceK: 30,
    salePriceK: 25,
    quota: 5,
    endsAt: toLocalDatetimeInput(tomorrow),
    active: true,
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
  const [vouchers, setVouchers] = useState<StorefrontVoucher[]>([]);
  const [flashSales, setFlashSales] = useState<StorefrontFlashSale[]>([]);
  const [loyaltyCards, setLoyaltyCards] = useState<CloudLoyaltyCard[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);

  // Active editor state
  const [editingProduct, setEditingProduct] = useState<{
    data: StorefrontProduct;
    isNew: boolean;
  } | null>(null);
  const [editingVoucher, setEditingVoucher] = useState<{
    data: StorefrontVoucher;
    isNew: boolean;
  } | null>(null);
  const [editingSale, setEditingSale] = useState<{
    data: StorefrontFlashSale;
    isNew: boolean;
  } | null>(null);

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
      const [p, v, f, l] = await Promise.all([
        fetchAllProductsForAdmin(),
        fetchAllVouchersForAdmin(),
        fetchAllFlashSalesForAdmin(),
        fetchAllLoyaltyCardsForAdmin(),
      ]);
      setProducts(p);
      setVouchers(v);
      setFlashSales(f);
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
      await seedInitialCatalogToFirestore(DEFAULT_PRODUCTS, DEFAULT_VOUCHERS);
      onNotify('15 produk & voucher awal berhasil disimpan ke Firebase! 🍯');
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal sinkron data awal.',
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
    setLoading(true);
    setErrorMsg(null);
    try {
      await saveProductToFirestore(editingProduct.data, editingProduct.isNew);
      onNotify(`${editingProduct.data.name} tersimpan otomatis ke Firebase! ✨`);
      setEditingProduct(null);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan produk.',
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
      onNotify(`${name} dihapus dari Firebase.`);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus produk.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVoucher) return;
    if (!editingVoucher.data.code.trim() || !editingVoucher.data.title.trim()) {
      setErrorMsg('Kode & judul voucher wajib diisi.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await saveVoucherToFirestore(editingVoucher.data, editingVoucher.isNew);
      onNotify(`Voucher ${editingVoucher.data.code.toUpperCase()} tersimpan! 🎟️`);
      setEditingVoucher(null);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan voucher.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVoucher = async (id: string, code: string) => {
    setLoading(true);
    try {
      await deleteVoucherFromFirestore(id);
      onNotify(`Voucher ${code} dihapus.`);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus voucher.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveFlashSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;
    if (!editingSale.data.productName.trim()) {
      setErrorMsg('Nama produk flash sale wajib diisi.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const endsAtIso = editingSale.data.endsAt.includes('Z')
        ? editingSale.data.endsAt
        : new Date(editingSale.data.endsAt).toISOString();
      await saveFlashSaleToFirestore(
        { ...editingSale.data, endsAt: endsAtIso },
        editingSale.isNew,
      );
      onNotify(`Flash sale ${editingSale.data.productName} tersimpan! ⚡`);
      setEditingSale(null);
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan flash sale.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFlashSale = async (id: string) => {
    setLoading(true);
    try {
      await deleteFlashSaleFromFirestore(id);
      onNotify('Item flash sale dihapus.');
      await loadAdminData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus flash sale.',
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
                  Kelola pricelist, voucher, & flash sale tersimpan otomatis di
                  Firebase UID. Pemilik utama:{' '}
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
                      id: 'vouchers',
                      label: `Voucher (${vouchers.length})`,
                    },
                    {
                      id: 'flashsales',
                      label: `Flash Sale (${flashSales.length})`,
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
                        setEditingVoucher(null);
                        setEditingSale(null);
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
                      Klik sekali untuk menyalin 15 aplikasi awal + voucher{' '}
                      <strong>CWIYO2K</strong> ke Firebase agar bisa diedit
                      otomatis.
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

              {/* === TAB 1: PRODUCTS LIST (matching IMG_0029) === */}
              {adminTab === 'products' && !editingProduct && (
                <div className="space-y-3">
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
                    onClick={() =>
                      setEditingProduct({
                        data: emptyProduct(products.length),
                        isNew: true,
                      })
                    }
                    className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] hover:brightness-95 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(198,86,242,0.28)] transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah APK Baru</span>
                  </button>

                  {/* Product cards */}
                  <div className="space-y-2.5">
                    {filteredProducts.map((p) => {
                      const minPrice =
                        p.variants.length > 0
                          ? Math.min(...p.variants.map((v) => v.priceK))
                          : 0;
                      return (
                        <div
                          key={p.id}
                          className="rounded-2xl bg-white border border-[#e3d7fb] p-3 flex items-center justify-between gap-3 hover:border-[#c3aef5] transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AppIcon
                              productId={p.id}
                              productName={p.name}
                              imageUrl={p.imageUrl}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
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
                                {p.category} · READY ·{' '}
                                {formatRupiahFromK(minPrice)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProduct({
                                  data: {
                                    ...p,
                                    variants: p.variants.map((v) => ({ ...v })),
                                  },
                                  isNew: false,
                                })
                              }
                              className="min-w-[38px] min-h-[38px] rounded-xl bg-[#f3efff] hover:bg-[#e7dfff] text-[#5b3fa6] flex items-center justify-center transition-colors"
                              aria-label={`Edit ${p.name}`}
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="min-w-[38px] min-h-[38px] rounded-xl bg-[#fff0f3] hover:bg-[#ffe1e8] text-[#dc2626] flex items-center justify-center transition-colors"
                              aria-label={`Hapus ${p.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
                      <h3 className="font-display text-base font-bold text-[#2c2454] truncate">
                        {editingProduct.isNew ? 'Tambah APK Baru' : 'Edit APK'}
                      </h3>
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

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-[#5b5282]">
                      URL Foto / Logo Produk (opsional)
                    </label>
                    <input
                      type="url"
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
                      placeholder="https://... (kosongkan untuk logo otomatis: Netflix, HBO, Canva, dll.)"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-semibold"
                    />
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

                  <div className="space-y-2 border-t border-dashed border-[#d9ccf7] pt-3">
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
                        className="grid grid-cols-12 gap-1.5 items-center"
                      >
                        <input
                          type="text"
                          value={v.type}
                          onChange={(e) =>
                            updateVariantField(idx, { type: e.target.value })
                          }
                          placeholder="Tipe"
                          className="col-span-4 min-h-[36px] px-2 rounded-lg bg-white border border-[#d9ccf7] text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={v.duration}
                          onChange={(e) =>
                            updateVariantField(idx, { duration: e.target.value })
                          }
                          placeholder="Durasi"
                          className="col-span-4 min-h-[36px] px-2 rounded-lg bg-white border border-[#d9ccf7] text-xs font-semibold"
                        />
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={v.priceK}
                          onChange={(e) =>
                            updateVariantField(idx, {
                              priceK: Number(e.target.value),
                            })
                          }
                          placeholder="K"
                          className="col-span-3 min-h-[36px] px-2 rounded-lg bg-white border border-[#d9ccf7] text-xs font-bold tabular-nums"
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
                    ))}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] text-white font-display text-sm font-bold disabled:opacity-60"
                  >
                    {loading ? 'Menyimpan...' : 'Simpan ke Firebase'}
                  </button>
                </form>
              )}

              {/* === TAB 2: VOUCHERS === */}
              {adminTab === 'vouchers' && !editingVoucher && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingVoucher({
                        data: emptyVoucher(),
                        isNew: true,
                      })
                    }
                    className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Voucher Baru</span>
                  </button>

                  {vouchers.length === 0 ? (
                    <p className="text-center text-xs text-[#665c96] py-6">
                      Belum ada voucher tersimpan di Firebase.
                    </p>
                  ) : (
                    vouchers.map((v) => (
                      <div
                        key={v.id}
                        className="rounded-2xl bg-white border border-[#e3d7fb] p-3 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-[#2c2454] flex items-center gap-2">
                            <span>
                              {v.code} · {v.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                v.active
                                  ? 'bg-[#dcfce7] text-[#15803d]'
                                  : 'bg-[#fef3c7] text-[#92400e]'
                              }`}
                            >
                              {v.active ? 'Live' : 'Off'}
                            </span>
                          </p>
                          <p className="text-xs text-[#6d3fc4]">
                            {v.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingVoucher({ data: { ...v }, isNew: false })
                            }
                            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#f3efff] text-[#5b3fa6] flex items-center justify-center"
                            aria-label={`Edit ${v.code}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVoucher(v.id, v.code)}
                            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#fff0f3] text-[#dc2626] flex items-center justify-center"
                            aria-label={`Hapus ${v.code}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {adminTab === 'vouchers' && editingVoucher && (
                <form
                  onSubmit={handleSaveVoucher}
                  className="space-y-2.5 bg-[#faf8ff] rounded-2xl border border-[#d9ccf7] p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#2c2454]">
                      {editingVoucher.isNew ? 'Tambah Voucher' : 'Edit Voucher'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingVoucher(null)}
                      className="text-xs font-bold text-[#c4366b]"
                    >
                      Batal
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={editingVoucher.data.code}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          data: {
                            ...editingVoucher.data,
                            code: e.target.value.toUpperCase(),
                          },
                        })
                      }
                      placeholder="KODE (mis. CWIYO2K)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-bold uppercase"
                      required
                    />
                    <input
                      type="text"
                      value={editingVoucher.data.stubLabel ?? ''}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          data: {
                            ...editingVoucher.data,
                            stubLabel: e.target.value,
                          },
                        })
                      }
                      placeholder="Label kanan (2K OFF)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                  </div>
                  <input
                    type="text"
                    value={editingVoucher.data.title}
                    onChange={(e) =>
                      setEditingVoucher({
                        ...editingVoucher,
                        data: { ...editingVoucher.data, title: e.target.value },
                      })
                    }
                    placeholder="Judul (mis. Potongan Rp2.000)"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    required
                  />
                  <input
                    type="text"
                    value={editingVoucher.data.description}
                    onChange={(e) =>
                      setEditingVoucher({
                        ...editingVoucher,
                        data: {
                          ...editingVoucher.data,
                          description: e.target.value,
                        },
                      })
                    }
                    placeholder="Deskripsi (mis. Min. belanja Rp12.000)"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={editingVoucher.data.discountType}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          data: {
                            ...editingVoucher.data,
                            discountType: e.target.value as 'fixed' | 'percent',
                          },
                        })
                      }
                      className="min-h-[40px] px-2 rounded-xl bg-white border border-[#d9ccf7] text-xs font-bold"
                    >
                      <option value="fixed">Nominal (K)</option>
                      <option value="percent">Persen (%)</option>
                    </select>
                    <input
                      type="number"
                      min="1"
                      value={editingVoucher.data.value}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          data: {
                            ...editingVoucher.data,
                            value: Number(e.target.value),
                          },
                        })
                      }
                      placeholder="Nilai"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-bold"
                    />
                    <input
                      type="number"
                      min="0"
                      value={editingVoucher.data.minPurchaseK}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          data: {
                            ...editingVoucher.data,
                            minPurchaseK: Number(e.target.value),
                          },
                        })
                      }
                      placeholder="Min (K)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-xs font-bold"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#2c2454]">
                    <input
                      type="checkbox"
                      checked={editingVoucher.data.active}
                      onChange={(e) =>
                        setEditingVoucher({
                          ...editingVoucher,
                          data: {
                            ...editingVoucher.data,
                            active: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-[#8d5cf6]"
                    />
                    Aktifkan voucher ini
                  </label>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] text-white font-display text-sm font-bold"
                  >
                    Simpan Voucher
                  </button>
                </form>
              )}

              {/* === TAB 3: FLASH SALES === */}
              {adminTab === 'flashsales' && !editingSale && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingSale({
                        data: emptyFlashSale(),
                        isNew: true,
                      })
                    }
                    className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Flash Sale</span>
                  </button>

                  {flashSales.length === 0 ? (
                    <p className="text-center text-xs text-[#665c96] py-6">
                      Belum ada promo flash sale tersimpan.
                    </p>
                  ) : (
                    flashSales.map((fs) => (
                      <div
                        key={fs.id}
                        className="rounded-2xl bg-white border border-[#e3d7fb] p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AppIcon productId={fs.productId} size="sm" />
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-[#2c2454] truncate flex items-center gap-1.5">
                              <span className="truncate">
                                {fs.productName} · {fs.salePriceK}K
                              </span>
                              <span className="text-xs line-through text-[#8c83b3] shrink-0">
                                {fs.originalPriceK}K
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                                  fs.active
                                    ? 'bg-[#dcfce7] text-[#15803d]'
                                    : 'bg-[#fef3c7] text-[#92400e]'
                                }`}
                              >
                                {fs.active ? 'Live' : 'Off'}
                              </span>
                            </p>
                            <p className="text-xs text-[#6d3fc4] truncate">
                              {fs.type} · {fs.duration} · Kuota {fs.quota}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingSale({
                                data: {
                                  ...fs,
                                  endsAt: toLocalDatetimeInput(fs.endsAt),
                                },
                                isNew: false,
                              })
                            }
                            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#f3efff] text-[#5b3fa6] flex items-center justify-center"
                            aria-label={`Edit flash sale ${fs.productName}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFlashSale(fs.id)}
                            className="min-w-[38px] min-h-[38px] rounded-xl bg-[#fff0f3] text-[#dc2626] flex items-center justify-center"
                            aria-label={`Hapus flash sale ${fs.productName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {adminTab === 'flashsales' && editingSale && (
                <form
                  onSubmit={handleSaveFlashSale}
                  className="space-y-2.5 bg-[#faf8ff] rounded-2xl border border-[#d9ccf7] p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#2c2454]">
                      {editingSale.isNew
                        ? 'Tambah Flash Sale'
                        : 'Edit Flash Sale'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingSale(null)}
                      className="text-xs font-bold text-[#c4366b]"
                    >
                      Batal
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#5b5282] mb-1">
                      Pilih cepat ikon & produk
                    </label>
                    <select
                      value={editingSale.data.productId}
                      onChange={(e) => {
                        const chosenId = e.target.value;
                        const catalogSource =
                          products.length > 0 ? products : DEFAULT_PRODUCTS;
                        const match = catalogSource.find(
                          (item) => item.id === chosenId,
                        );
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            productId: chosenId,
                            productName: match
                              ? match.name
                              : editingSale.data.productName,
                          },
                        });
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    >
                      {(products.length > 0 ? products : DEFAULT_PRODUCTS).map(
                        (item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.category})
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={editingSale.data.productName}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            productName: e.target.value,
                          },
                        })
                      }
                      placeholder="Nama produk"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                      required
                    />
                    <input
                      type="text"
                      value={editingSale.data.type}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: { ...editingSale.data, type: e.target.value },
                        })
                      }
                      placeholder="Tipe"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                      required
                    />
                    <input
                      type="text"
                      value={editingSale.data.duration}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            duration: e.target.value,
                          },
                        })
                      }
                      placeholder="Durasi"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                      required
                    />
                    <input
                      type="number"
                      min="1"
                      value={editingSale.data.quota}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            quota: Number(e.target.value),
                          },
                        })
                      }
                      placeholder="Kuota"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                    <input
                      type="number"
                      min="1"
                      value={editingSale.data.originalPriceK}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            originalPriceK: Number(e.target.value),
                          },
                        })
                      }
                      placeholder="Harga normal (K)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                    <input
                      type="number"
                      min="1"
                      value={editingSale.data.salePriceK}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            salePriceK: Number(e.target.value),
                          },
                        })
                      }
                      placeholder="Harga promo (K)"
                      className="min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    />
                  </div>
                  <input
                    type="datetime-local"
                    value={editingSale.data.endsAt}
                    onChange={(e) =>
                      setEditingSale({
                        ...editingSale,
                        data: { ...editingSale.data, endsAt: e.target.value },
                      })
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#d9ccf7] text-sm font-semibold"
                    required
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#2c2454]">
                    <input
                      type="checkbox"
                      checked={editingSale.data.active}
                      onChange={(e) =>
                        setEditingSale({
                          ...editingSale,
                          data: {
                            ...editingSale.data,
                            active: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-[#8d5cf6]"
                    />
                    Aktifkan (Live) flash sale ini
                  </label>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#ff4d9e] via-[#c656f2] to-[#8d5cf6] text-white font-display text-sm font-bold"
                  >
                    Simpan Flash Sale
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
