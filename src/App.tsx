import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ExternalLink, KeyRound, MessageCircle, ShoppingBag } from 'lucide-react';
import {
  DEFAULT_DISCOUNT_INFO,
  PRODUCTS as DEFAULT_PRODUCTS,
  STORE_INFO,
  type DiscountInfoSetting,
  type Product,
  type ProductCategory,
} from './data';
import {
  auth,
  checkIsAuthorizedAdmin,
  fetchDiscountInfo,
  fetchPublicProducts,
  subscribeDiscountInfo,
  subscribePublicProducts,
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
import { LoyaltySection } from './components/LoyaltySection';
import { CartDrawer } from './components/CartDrawer';
import { AdminModal } from './components/AdminModal';
import { RulesCard } from './components/RulesCard';
import { TestimonialSection } from './components/TestimonialSection';
import { MusicWidget } from './components/MusicWidget';

const SWAN_WALLPAPER_URL =
  '/assets/aistudio/4271e4ef-39da-4efb-8884-a1a3afacf21d_f2049586.jpeg';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>('Semua');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [editTargetProduct, setEditTargetProduct] = useState<Product | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [cartBadgeBump, setCartBadgeBump] = useState(false);

  // Firebase auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);

  // Live storefront data (Firestore real-time synced with fallback to src/data.ts)
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [discountInfo, setDiscountInfo] = useState<DiscountInfoSetting>(
    DEFAULT_DISCOUNT_INFO,
  );

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, []),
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
    const [remoteProducts, remoteDiscount] = await Promise.all([
      fetchPublicProducts(),
      fetchDiscountInfo(),
    ]);
    setProducts(
      remoteProducts && remoteProducts.length > 0
        ? remoteProducts
        : DEFAULT_PRODUCTS,
    );
    setDiscountInfo(remoteDiscount ?? DEFAULT_DISCOUNT_INFO);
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
    const unsubDiscount = subscribeDiscountInfo((info) => {
      setDiscountInfo(info ?? DEFAULT_DISCOUNT_INFO);
    });
    return () => {
      unsubAuth();
      unsubProducts();
      unsubDiscount();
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
    showToast(`${newItem.productName} ditambahkan ke keranjang`);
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
    showToast('Stamp dicatat (menunggu verifikasi admin)');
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
      {/* Background wallpaper angsa ungu pastel */}
      <div className="cwiyo-wallpaper-layer" aria-hidden="true">
        <img
          src={SWAN_WALLPAPER_URL}
          alt=""
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="cwiyo-wallpaper-veil" aria-hidden="true" />

      {/* Animasi angsa bergerak, kelopak wisteria & kupu-kupu */}
      <FlowerRain />

      {/* Header ala profil X bertema Swan Lake */}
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
              discountInfo={discountInfo}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onSelectProduct={setSelectedProduct}
              isAdmin={isAuthorizedAdmin}
              onAdminManage={() => {
                setEditTargetProduct(null);
                setIsAdminOpen(true);
              }}
              onAdminEditProduct={(product) => {
                setEditTargetProduct(product);
                setIsAdminOpen(true);
              }}
            />
            <RulesCard />
          </div>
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
        <div className="cwiyo-swan-panel rounded-3xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5f4d80]">
          <div className="flex items-center gap-2 font-semibold">
            <img
              src="/assets/aistudio/971e3b05-8888-42b4-b973-2b686da0b7cc_c47a060f.jpeg"
              alt="Logo Kedai Cwiyo"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover object-[58%_32%] ring-1 ring-[#cfb5f2] shrink-0"
            />
            <p>
              © {new Date().getFullYear()}{' '}
              <strong className="text-[#342352]">{STORE_INFO.brandName}</strong>{' '}
              · {STORE_INFO.paymentMethod}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 font-bold">
            <a
              href={STORE_INFO.twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#5e3d9e] hover:underline inline-flex items-center gap-1"
            >
              <span>{STORE_INFO.username}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#9c3870] hover:underline inline-flex items-center gap-1"
            >
              <MessageCircle className="w-3 h-3" />
              <span className="tabular-nums">{STORE_INFO.whatsappDisplay}</span>
            </a>
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="min-h-[40px] px-4 rounded-full bg-gradient-to-r from-[#f8f3ff] to-[#f1e6ff] hover:from-[#efe4ff] hover:to-[#e4d3ff] border border-[#c7aef2] text-[#342352] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
            >
              <KeyRound className="w-4 h-4 text-[#b54c8d]" />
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
        className={`fixed bottom-5 right-4 sm:right-6 z-40 min-h-[54px] pl-4 pr-5 rounded-full bg-gradient-to-r from-[#c863a4] via-[#a368dc] to-[#7a6ee0] hover:brightness-95 text-white font-display font-bold text-sm flex items-center gap-2.5 shadow-[0_8px_24px_rgba(94,61,158,0.34)] border-2 border-[#f4eaff] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d6c2f5] ${
          cartBadgeBump ? 'cwiyo-badge-pop' : ''
        }`}
        aria-label={`Buka keranjang belanja, ${cartCount} item`}
      >
        <span className="relative flex items-center justify-center">
          <ShoppingBag className="w-5 h-5" />
        </span>
        <span>Keranjang</span>
        <span className="min-w-[24px] h-6 px-1.5 rounded-full bg-[#fff5fe] text-[#4b2d80] text-xs font-extrabold inline-flex items-center justify-center tabular-nums">
          {cartCount}
        </span>
      </button>

      {/* Toast notifikasi halus */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-22 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#342352] text-white text-xs sm:text-sm font-bold shadow-lg whitespace-nowrap cwiyo-bounce-in"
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
        onClose={() => {
          setIsAdminOpen(false);
          setEditTargetProduct(null);
        }}
        user={currentUser}
        authReady={authReady}
        initialEditProduct={editTargetProduct}
        onClearInitialEdit={() => setEditTargetProduct(null)}
        onDataChanged={loadStorefrontData}
        onNotify={showToast}
      />
    </div>
  );
}
