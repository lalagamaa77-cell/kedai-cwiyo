import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ExternalLink, KeyRound, MessageCircle, ShoppingBag } from 'lucide-react';
import {
  FLASH_SALES as DEFAULT_FLASH_SALES,
  PRODUCTS as DEFAULT_PRODUCTS,
  STORE_INFO,
  VOUCHERS as DEFAULT_VOUCHERS,
  type FlashSaleItem,
  type Product,
  type ProductCategory,
  type Voucher,
} from './data';
import {
  auth,
  checkIsAuthorizedAdmin,
  fetchPublicFlashSales,
  fetchPublicProducts,
  fetchPublicVouchers,
  subscribePublicFlashSales,
  subscribePublicProducts,
  subscribePublicVouchers,
  testConnection,
} from './firebase';
import {
  readStorage,
  STORAGE_KEYS,
  writeStorage,
  type CartItem,
  type LoyaltyState,
  type OrderFormData,
} from './utils';
import { FlowerRain } from './components/FlowerRain';
import { ProfileHeader, type ActiveTab } from './components/ProfileHeader';
import { CatalogSection } from './components/CatalogSection';
import { ProductModal } from './components/ProductModal';
import { VoucherSection } from './components/VoucherSection';
import { FlashSaleSection } from './components/FlashSaleSection';
import { LoyaltySection } from './components/LoyaltySection';
import { CartDrawer } from './components/CartDrawer';
import { AdminModal } from './components/AdminModal';
import { RulesCard } from './components/RulesCard';
import { TestimonialSection } from './components/TestimonialSection';
import { MusicWidget } from './components/MusicWidget';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>('Semua');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cartBadgeBump, setCartBadgeBump] = useState(false);

  // Firebase auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);

  // Live storefront data (Firestore real-time synced with fallback to src/data.ts)
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [vouchers, setVouchers] = useState<Voucher[]>(DEFAULT_VOUCHERS);
  const [flashSales, setFlashSales] =
    useState<FlashSaleItem[]>(DEFAULT_FLASH_SALES);

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, []),
  );
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string | null>(
    () => readStorage<string | null>(STORAGE_KEYS.voucher, null),
  );
  const [loyalty, setLoyalty] = useState<LoyaltyState>(() =>
    readStorage<LoyaltyState>(STORAGE_KEYS.loyalty, { stamps: [] }),
  );
  const [orderForm, setOrderForm] = useState<OrderFormData>(() =>
    readStorage<OrderFormData>(STORAGE_KEYS.orderForm, {
      whatsapp: '',
      deviceBrand: '',
      loginLocation: '',
    }),
  );

  const loadStorefrontData = useCallback(async () => {
    const [remoteProducts, remoteVouchers, remoteSales] = await Promise.all([
      fetchPublicProducts(),
      fetchPublicVouchers(),
      fetchPublicFlashSales(),
    ]);
    setProducts(
      remoteProducts && remoteProducts.length > 0
        ? remoteProducts
        : DEFAULT_PRODUCTS,
    );
    setVouchers(remoteVouchers !== null ? remoteVouchers : DEFAULT_VOUCHERS);
    setFlashSales(remoteSales !== null ? remoteSales : DEFAULT_FLASH_SALES);
  }, []);

  useEffect(() => {
    testConnection();
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    const unsubProducts = subscribePublicProducts((items) => {
      setProducts(items && items.length > 0 ? items : DEFAULT_PRODUCTS);
    });
    const unsubVouchers = subscribePublicVouchers((items) => {
      setVouchers(items !== null ? items : DEFAULT_VOUCHERS);
    });
    const unsubSales = subscribePublicFlashSales((items) => {
      setFlashSales(items !== null ? items : DEFAULT_FLASH_SALES);
    });
    return () => {
      unsubAuth();
      unsubProducts();
      unsubVouchers();
      unsubSales();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !currentUser) {
      setIsAuthorizedAdmin(false);
      return;
    }
    let active = true;
    checkIsAuthorizedAdmin(currentUser)
      .then((res) => {
        if (active) setIsAuthorizedAdmin(res.isAdmin);
      })
      .catch(() => {
        if (active) setIsAuthorizedAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, currentUser]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cart, cartItems);
  }, [cartItems]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.voucher, appliedVoucherCode);
  }, [appliedVoucherCode]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.loyalty, loyalty);
  }, [loyalty]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.orderForm, orderForm);
  }, [orderForm]);

  const showToast = (message: string) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const triggerBadgeBump = () => {
    setCartBadgeBump(false);
    window.requestAnimationFrame(() => setCartBadgeBump(true));
    window.setTimeout(() => setCartBadgeBump(false), 320);
  };

  const handleAddToCart = (newItem: CartItem) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((it) => it.key === newItem.key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(20, next[idx].quantity + newItem.quantity),
        };
        return next;
      }
      return [...prev, newItem];
    });
    triggerBadgeBump();
    showToast(`${newItem.productName} ditambahkan ke keranjang 💗`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((it) =>
          it.key === key ? { ...it, quantity: it.quantity + delta } : it,
        )
        .filter((it) => it.quantity > 0),
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((it) => it.key !== key));
  };

  const handleClearCart = () => {
    setCartItems([]);
    setAppliedVoucherCode(null);
  };

  const handleApplyVoucherFromTab = (code: string) => {
    setAppliedVoucherCode(code);
    setIsCartOpen(true);
    showToast(`Voucher ${code} dipilih di keranjang 🎟️`);
  };

  const handleConfirmStampSent = (payload: {
    totalK: number;
    itemsSummary: string;
    rewardClaimed?: '4th_10pct' | '8th_free';
  }) => {
    setLoyalty((prev) => ({
      stamps: [
        ...prev.stamps,
        {
          id: `st-${Date.now()}`,
          createdAt: new Date().toISOString(),
          totalK: payload.totalK,
          itemsSummary: payload.itemsSummary,
          status: 'pending',
          rewardClaimed: payload.rewardClaimed,
        },
      ],
    }));
    showToast('Stamp dicatat (menunggu verifikasi admin) 🌷');
  };

  const handleRemovePendingStamp = (id: string) => {
    setLoyalty((prev) => ({
      stamps: prev.stamps.filter((s) => s.id !== id),
    }));
    showToast('Stamp pending dibatalkan.');
  };

  const cartCount = cartItems.reduce((sum, it) => sum + it.quantity, 0);
  const pendingStampCount = loyalty.stamps.filter(
    (s) => s.status === 'pending',
  ).length;

  return (
    <div className="relative min-h-dvh flex flex-col pb-24">
      {/* Animasi hujan bunga pastel lembut */}
      <FlowerRain />

      {/* Header ala profil X */}
      <ProfileHeader
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        totalApps={products.length}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        stampCount={loyalty.stamps.length}
      />

      {/* Konten utama */}
      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-5 pb-8">
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            <CatalogSection
              products={products}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onSelectProduct={setSelectedProduct}
            />
            <RulesCard />
          </div>
        )}

        {activeTab === 'voucher' && (
          <VoucherSection
            vouchers={vouchers}
            onApplyVoucherToCart={handleApplyVoucherFromTab}
            onNavigateTab={setActiveTab}
            onNotify={showToast}
          />
        )}

        {activeTab === 'flashsale' && (
          <FlashSaleSection
            flashSales={flashSales}
            onAddToCart={handleAddToCart}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'loyalty' && (
          <LoyaltySection
            loyalty={loyalty}
            onRemovePendingStamp={handleRemovePendingStamp}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'testi' && (
          <TestimonialSection
            products={products}
            isAdmin={isAuthorizedAdmin}
            adminDisplayName={currentUser?.displayName || 'Admin Cwiyo'}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Footer + tombol akses admin Firebase */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2 pb-4 text-center">
        <div className="rounded-3xl bg-[#fffef4]/90 backdrop-blur-sm border-2 border-[#f0d677] px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5b5282]">
          <div className="flex items-center gap-2 font-semibold">
            <img
              src="/assets/aistudio/971e3b05-8888-42b4-b973-2b686da0b7cc_c47a060f.jpeg"
              alt="Logo Kedai Cwiyo"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover object-[58%_32%] ring-1 ring-[#ffbdd6] shrink-0"
            />
            <p>
              © {new Date().getFullYear()}{' '}
              <strong className="text-[#2c2454]">{STORE_INFO.brandName}</strong>{' '}
              · {STORE_INFO.paymentMethod}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 font-bold">
            <a
              href={STORE_INFO.twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3478b5] hover:underline inline-flex items-center gap-1"
            >
              <span>{STORE_INFO.username}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#c4366b] hover:underline inline-flex items-center gap-1"
            >
              <MessageCircle className="w-3 h-3" />
              <span className="tabular-nums">{STORE_INFO.whatsappDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="min-h-[40px] px-4 rounded-full bg-gradient-to-r from-[#faf7ff] to-[#f4eeff] hover:from-[#f2ebff] hover:to-[#e9dfff] border border-[#d6bdfb] text-[#2c2454] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
            >
              <KeyRound className="w-4 h-4 text-[#ec3d8f]" />
              <span>Panel Admin</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Pemutar musik trending (Spotify mini-player) */}
      <MusicWidget />

      {/* Tombol keranjang melayang */}
      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        className={`fixed bottom-5 right-4 sm:right-6 z-40 min-h-[54px] pl-4 pr-5 rounded-full bg-gradient-to-r from-[#e85d8f] to-[#7e5bef] hover:from-[#d94a7d] hover:to-[#6c48e0] text-white font-display font-bold text-sm flex items-center gap-2.5 shadow-[0_8px_24px_rgba(91,63,166,0.32)] border-2 border-[#fff3a6] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffe885] ${
          cartBadgeBump ? 'cwiyo-badge-pop' : ''
        }`}
        aria-label={`Buka keranjang belanja, ${cartCount} item`}
      >
        <span className="relative flex items-center justify-center">
          <ShoppingBag className="w-5 h-5" />
        </span>
        <span>Keranjang</span>
        <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-[#fff3a6] text-[#2c2454] text-xs font-extrabold inline-flex items-center justify-center tabular-nums">
          {cartCount}
        </span>
      </button>

      {/* Toast notifikasi halus */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-22 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#2c2454] text-white text-xs sm:text-sm font-bold shadow-lg whitespace-nowrap cwiyo-bounce-in"
        >
          {toast}
        </div>
      )}

      {/* Modal pilih varian produk */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Drawer keranjang belanja & checkout WhatsApp */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        vouchers={vouchers}
        appliedVoucherCode={appliedVoucherCode}
        onSetAppliedVoucherCode={setAppliedVoucherCode}
        orderForm={orderForm}
        onUpdateOrderForm={(patch) =>
          setOrderForm((prev) => ({ ...prev, ...patch }))
        }
        currentStampCount={loyalty.stamps.length}
        pendingStampCount={pendingStampCount}
        onConfirmStampSent={handleConfirmStampSent}
      />

      {/* Modal Akses Admin (Firebase UID + Auto-Save) */}
      <AdminModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        user={currentUser}
        authReady={authReady}
        onDataChanged={loadStorefrontData}
        onNotify={showToast}
      />
    </div>
  );
}
