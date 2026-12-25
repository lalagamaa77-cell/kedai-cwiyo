import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  CloudLoyaltyCard,
  DiscountInfoSetting,
  FlashSaleItem,
  LoyaltyHistoryEntry,
  Product,
  ProductCategory,
  Testimonial,
  TestimonialComment,
  Voucher,
} from './data';
import {
  isValidWhatsAppPhone,
  normalizeProductImageUrl,
  normalizeWhatsAppPhone,
} from './utils';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const OWNER_ADMIN_EMAIL = 'lalagamaa77@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function slugifySafeId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `item-${Date.now()}`;
}

export function sanitizeFirebaseUid(raw: string): string {
  return raw.trim();
}

export function isValidFirebaseUid(uid: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(uid.trim());
}

export function sanitizeExistingDocId(raw: string): string {
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9_-]{1,128}$/.test(trimmed)) return trimmed;
  return slugifySafeId(trimmed);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInAdminWithEmail(
  email: string,
  password: string,
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function registerAdminWithEmail(
  displayName: string,
  email: string,
  password: string,
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 60) });
  }
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function checkIsAuthorizedAdmin(user: User | null): Promise<{
  isAdmin: boolean;
  isOwner: boolean;
}> {
  if (!user) return { isAdmin: false, isOwner: false };
  const isOwner =
    user.emailVerified === true &&
    (user.email ?? '').toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase();
  if (isOwner) return { isAdmin: true, isOwner: true };

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return { isAdmin: snap.exists(), isOwner: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }
}

export function subscribeOwnAdminStatus(
  uid: string,
  onStatus: (isAdmin: boolean) => void,
  onError?: (error: unknown) => void,
): () => void {
  const safeUid = sanitizeFirebaseUid(uid);
  if (!isValidFirebaseUid(safeUid)) {
    onStatus(false);
    return () => {};
  }
  const ref = doc(db, 'admins', safeUid);
  return onSnapshot(
    ref,
    (snap) => {
      onStatus(snap.exists());
    },
    (error) => {
      onError?.(error);
    },
  );
}

export interface StorefrontProduct extends Product {
  active: boolean;
  sortOrder: number;
}

export interface StorefrontVoucher extends Voucher {
  id: string;
}

export interface StorefrontFlashSale extends FlashSaleItem {
  active: boolean;
}

export interface AdminRecord {
  uid: string;
  displayName: string;
  email?: string;
}

export async function fetchPublicProducts(): Promise<StorefrontProduct[] | null> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(100),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const items: StorefrontProduct[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        category: (data.category ?? 'Streaming') as Exclude<ProductCategory, 'Semua'>,
        subtitle: typeof data.subtitle === 'string' ? data.subtitle : undefined,
        badge: typeof data.badge === 'string' ? data.badge : undefined,
        discountInfo:
          typeof data.discountInfo === 'string' ? data.discountInfo : undefined,
        imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
        active: Boolean(data.active),
        sortOrder: Number(data.sortOrder ?? 999),
        variants: Array.isArray(data.variants) ? data.variants : [],
      };
    });
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    // Public catalog gracefully falls back to bundled src/data.ts if empty or offline
    return null;
  }
}

export async function fetchAllProductsForAdmin(): Promise<StorefrontProduct[]> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    const items: StorefrontProduct[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        category: (data.category ?? 'Streaming') as Exclude<ProductCategory, 'Semua'>,
        subtitle: typeof data.subtitle === 'string' ? data.subtitle : undefined,
        badge: typeof data.badge === 'string' ? data.badge : undefined,
        discountInfo:
          typeof data.discountInfo === 'string' ? data.discountInfo : undefined,
        imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
        active: Boolean(data.active),
        sortOrder: Number(data.sortOrder ?? 999),
        variants: Array.isArray(data.variants) ? data.variants : [],
      };
    });
    return items.sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function formatFriendlyFirestoreError(
  error: unknown,
  fallback: string,
): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  try {
    const parsed = JSON.parse(raw) as { error?: string; path?: string | null };
    if (parsed && typeof parsed.error === 'string') {
      const msg = parsed.error.toLowerCase();
      if (msg.includes('permission') || msg.includes('insufficient')) {
        return `Akses ditolak saat menyimpan ke ${parsed.path || 'database'}. Pastikan akunmu terdaftar sebagai Admin di Firebase dan login ulang.`;
      }
      if (msg.includes('quota')) {
        return 'Kuota harian database sedang penuh. Coba lagi nanti ya.';
      }
      if (msg.includes('offline') || msg.includes('network')) {
        return 'Koneksi sedang terputus. Periksa internet lalu coba simpan lagi.';
      }
      return parsed.error;
    }
  } catch {
    // raw is already a human-readable message
  }
  const lower = raw.toLowerCase();
  if (lower.includes('permission') || lower.includes('insufficient')) {
    return 'Akses ditolak. Pastikan akunmu sudah terdaftar sebagai Admin.';
  }
  if (lower.includes('offline') || lower.includes('network')) {
    return 'Koneksi sedang terputus. Periksa internet lalu coba lagi.';
  }
  return raw || fallback;
}

export async function saveProductToFirestore(
  product: StorefrontProduct,
  isNew: boolean,
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan login sebagai admin terlebih dahulu.');
  let safeId = isNew
    ? slugifySafeId(product.id || product.name)
    : sanitizeExistingDocId(product.id || product.name);

  const cleanVariants = product.variants.slice(0, 25).map((v, i) => {
    const cleanNote = v.note?.trim().slice(0, 80);
    const cleanAddons =
      v.addons && v.addons.length > 0
        ? v.addons
            .filter((a) => a.label.trim().length > 0)
            .slice(0, 5)
            .map((a) => ({
              id: slugifySafeId(a.id || a.label),
              label: a.label.trim().slice(0, 30),
              priceK: Math.max(0, Number(a.priceK) || 0),
            }))
        : [];
    return {
      id: slugifySafeId(v.id || `${safeId}-v-${i + 1}`),
      type: v.type.trim().slice(0, 40) || 'Regular',
      duration: v.duration.trim().slice(0, 40) || '1 Month',
      priceK: Math.max(0, Number(v.priceK) || 0),
      ...(cleanNote ? { note: cleanNote } : {}),
      ...(cleanAddons.length > 0 ? { addons: cleanAddons } : {}),
    };
  });

  if (cleanVariants.length === 0) {
    throw new Error('Minimal tambahkan 1 varian paket.');
  }

  const basePayload: Record<string, unknown> = {
    name: product.name.trim().slice(0, 60),
    category: product.category,
    active: Boolean(product.active),
    sortOrder: Math.min(10000, Math.max(0, Math.round(Number(product.sortOrder) || 0))),
    variants: cleanVariants,
    updatedAt: serverTimestamp(),
  };

  const normalizedImage = normalizeProductImageUrl(product.imageUrl);
  if (!normalizedImage.isValidFormat) {
    throw new Error(
      normalizedImage.errorHint ||
        'URL foto produk harus diawali https:// atau /assets/ (maks. 2000 karakter).',
    );
  }
  const cleanImageUrl = normalizedImage.url;

  let ref = doc(db, 'products', safeId);
  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
    if (isNew && exists) {
      // Avoid overwriting an existing product or hitting immutable ownerId/createdAt rule
      safeId = `${safeId.slice(0, 56)}-${Date.now().toString(36).slice(-4)}`;
      ref = doc(db, 'products', safeId);
      exists = false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${safeId}`);
  }

  const path = `products/${safeId}`;
  const payload: Record<string, unknown> = { ...basePayload };

  if (product.subtitle?.trim()) {
    payload.subtitle = product.subtitle.trim().slice(0, 100);
  } else if (exists) {
    payload.subtitle = deleteField();
  }
  if (product.badge?.trim()) {
    payload.badge = product.badge.trim().slice(0, 24);
  } else if (exists) {
    payload.badge = deleteField();
  }
  if (product.discountInfo?.trim()) {
    payload.discountInfo = product.discountInfo.trim().slice(0, 60);
  } else if (exists) {
    payload.discountInfo = deleteField();
  }
  if (cleanImageUrl) {
    payload.imageUrl = cleanImageUrl;
  } else if (exists) {
    payload.imageUrl = deleteField();
  }

  try {
    if (!exists) {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(
      error,
      !exists ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function toggleProductActiveInFirestore(
  productId: string,
  active: boolean,
): Promise<void> {
  const safeId = sanitizeExistingDocId(productId);
  const path = `products/${safeId}`;
  try {
    await updateDoc(doc(db, 'products', safeId), {
      active: Boolean(active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function swapProductsSortOrderInFirestore(
  first: { id: string; sortOrder: number },
  second: { id: string; sortOrder: number },
): Promise<void> {
  const firstId = sanitizeExistingDocId(first.id);
  const secondId = sanitizeExistingDocId(second.id);
  const nextFirstOrder = Math.min(10000, Math.max(0, Math.round(second.sortOrder)));
  const nextSecondOrder = Math.min(10000, Math.max(0, Math.round(first.sortOrder)));
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'products', firstId), {
      sortOrder: nextFirstOrder,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'products', secondId), {
      sortOrder: nextSecondOrder,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${firstId}`);
  }
}

export function subscribePublicProducts(
  onData: (items: StorefrontProduct[] | null) => void,
): () => void {
  const path = 'products';
  const q = query(
    collection(db, path),
    where('active', '==', true),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(null);
        return;
      }
      const items: StorefrontProduct[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          category: (data.category ?? 'Streaming') as Exclude<
            ProductCategory,
            'Semua'
          >,
          subtitle: typeof data.subtitle === 'string' ? data.subtitle : undefined,
          badge: typeof data.badge === 'string' ? data.badge : undefined,
          discountInfo:
            typeof data.discountInfo === 'string'
              ? data.discountInfo
              : undefined,
          imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
          active: Boolean(data.active),
          sortOrder: Number(data.sortOrder ?? 999),
          variants: Array.isArray(data.variants) ? data.variants : [],
        };
      });
      onData(items.sort((a, b) => a.sortOrder - b.sortOrder));
    },
    (error) => {
      console.warn('Products snapshot fallback:', error.message);
      onData(null);
    },
  );
}

export function subscribePublicVouchers(
  onData: (items: StorefrontVoucher[] | null) => void,
): () => void {
  const path = 'vouchers';
  const q = query(
    collection(db, path),
    where('active', '==', true),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(null);
        return;
      }
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            code: String(data.code ?? '').toUpperCase(),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            discountType: data.discountType === 'percent' ? 'percent' : 'fixed',
            value: Number(data.value ?? 0),
            minPurchaseK: Number(data.minPurchaseK ?? 0),
            maxDiscountK:
              typeof data.maxDiscountK === 'number'
                ? data.maxDiscountK
                : undefined,
            stubLabel:
              typeof data.stubLabel === 'string' ? data.stubLabel : undefined,
            active: Boolean(data.active),
          };
        }),
      );
    },
    (error) => {
      console.warn('Vouchers snapshot fallback:', error.message);
      onData(null);
    },
  );
}

export function subscribePublicFlashSales(
  onData: (items: StorefrontFlashSale[] | null) => void,
): () => void {
  const path = 'flash_sales';
  const q = query(
    collection(db, path),
    where('active', '==', true),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onData(null);
        return;
      }
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            productId: String(data.productId ?? ''),
            productName: String(data.productName ?? ''),
            type: String(data.type ?? ''),
            duration: String(data.duration ?? ''),
            originalPriceK: Number(data.originalPriceK ?? 0),
            salePriceK: Number(data.salePriceK ?? 0),
            quota: Number(data.quota ?? 0),
            endsAt: String(data.endsAt ?? ''),
            active: Boolean(data.active),
          };
        }),
      );
    },
    (error) => {
      console.warn('Flash sales snapshot fallback:', error.message);
      onData(null);
    },
  );
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const safeId = sanitizeExistingDocId(productId);
  const path = `products/${safeId}`;
  try {
    await deleteDoc(doc(db, 'products', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicVouchers(): Promise<StorefrontVoucher[] | null> {
  const path = 'vouchers';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code ?? '').toUpperCase(),
        title: String(data.title ?? ''),
        description: String(data.description ?? ''),
        discountType: data.discountType === 'percent' ? 'percent' : 'fixed',
        value: Number(data.value ?? 0),
        minPurchaseK: Number(data.minPurchaseK ?? 0),
        maxDiscountK:
          typeof data.maxDiscountK === 'number' ? data.maxDiscountK : undefined,
        stubLabel: typeof data.stubLabel === 'string' ? data.stubLabel : undefined,
        active: Boolean(data.active),
      };
    });
  } catch {
    return null;
  }
}

export async function fetchAllVouchersForAdmin(): Promise<StorefrontVoucher[]> {
  const path = 'vouchers';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code ?? '').toUpperCase(),
        title: String(data.title ?? ''),
        description: String(data.description ?? ''),
        discountType: data.discountType === 'percent' ? 'percent' : 'fixed',
        value: Number(data.value ?? 0),
        minPurchaseK: Number(data.minPurchaseK ?? 0),
        maxDiscountK:
          typeof data.maxDiscountK === 'number' ? data.maxDiscountK : undefined,
        stubLabel: typeof data.stubLabel === 'string' ? data.stubLabel : undefined,
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVoucherToFirestore(
  voucher: StorefrontVoucher,
  isNew: boolean,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan login sebagai admin terlebih dahulu.');
  const cleanCode = voucher.code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  const safeId = isNew
    ? slugifySafeId(voucher.id || cleanCode)
    : sanitizeExistingDocId(voucher.id || cleanCode);
  const path = `vouchers/${safeId}`;

  const payload: Record<string, unknown> = {
    code: cleanCode,
    title: voucher.title.trim().slice(0, 60),
    description: voucher.description.trim().slice(0, 140),
    discountType: voucher.discountType,
    value: Math.max(0.1, Number(voucher.value) || 1),
    minPurchaseK: Math.max(0, Number(voucher.minPurchaseK) || 0),
    active: Boolean(voucher.active),
    updatedAt: serverTimestamp(),
  };
  if (voucher.maxDiscountK !== undefined && voucher.maxDiscountK > 0) {
    payload.maxDiscountK = Number(voucher.maxDiscountK);
  } else if (!isNew) {
    payload.maxDiscountK = deleteField();
  }
  if (voucher.stubLabel?.trim()) {
    payload.stubLabel = voucher.stubLabel.trim().slice(0, 20);
  } else if (!isNew) {
    payload.stubLabel = deleteField();
  }

  try {
    const ref = doc(db, 'vouchers', safeId);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteVoucherFromFirestore(voucherId: string): Promise<void> {
  const safeId = sanitizeExistingDocId(voucherId);
  const path = `vouchers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'vouchers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicFlashSales(): Promise<StorefrontFlashSale[] | null> {
  const path = 'flash_sales';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId ?? ''),
        productName: String(data.productName ?? ''),
        type: String(data.type ?? ''),
        duration: String(data.duration ?? ''),
        originalPriceK: Number(data.originalPriceK ?? 0),
        salePriceK: Number(data.salePriceK ?? 0),
        quota: Number(data.quota ?? 0),
        endsAt: String(data.endsAt ?? ''),
        active: Boolean(data.active),
      };
    });
  } catch {
    return null;
  }
}

export async function fetchAllFlashSalesForAdmin(): Promise<StorefrontFlashSale[]> {
  const path = 'flash_sales';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId ?? ''),
        productName: String(data.productName ?? ''),
        type: String(data.type ?? ''),
        duration: String(data.duration ?? ''),
        originalPriceK: Number(data.originalPriceK ?? 0),
        salePriceK: Number(data.salePriceK ?? 0),
        quota: Number(data.quota ?? 0),
        endsAt: String(data.endsAt ?? ''),
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveFlashSaleToFirestore(
  sale: StorefrontFlashSale,
  isNew: boolean,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan login sebagai admin terlebih dahulu.');
  const safeId = isNew
    ? slugifySafeId(sale.id || `fs-${sale.productId}-${Date.now()}`)
    : sanitizeExistingDocId(sale.id || `fs-${sale.productId}-${Date.now()}`);
  const path = `flash_sales/${safeId}`;

  const payload: Record<string, unknown> = {
    productId: slugifySafeId(sale.productId || sale.productName),
    productName: sale.productName.trim().slice(0, 60),
    type: sale.type.trim().slice(0, 40),
    duration: sale.duration.trim().slice(0, 40),
    originalPriceK: Math.max(0.5, Number(sale.originalPriceK) || 1),
    salePriceK: Math.max(0.5, Number(sale.salePriceK) || 1),
    quota: Math.max(0, Math.round(Number(sale.quota) || 0)),
    endsAt: sale.endsAt.trim().slice(0, 40),
    active: Boolean(sale.active),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'flash_sales', safeId);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path,
    );
  }
}

export async function deleteFlashSaleFromFirestore(saleId: string): Promise<void> {
  const safeId = sanitizeExistingDocId(saleId);
  const path = `flash_sales/${safeId}`;
  try {
    await deleteDoc(doc(db, 'flash_sales', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedInitialCatalogToFirestore(
  products: Product[],
  vouchers: Voucher[],
): Promise<{ addedProducts: number; skippedProducts: number }> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan login sebagai admin terlebih dahulu.');

  try {
    const existingSnap = await getDocs(
      query(collection(db, 'products'), limit(100)),
    );
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let addedProducts = 0;
    let skippedProducts = 0;

    products.forEach((p, idx) => {
      const safeId = slugifySafeId(p.id);
      if (existingIds.has(safeId)) {
        skippedProducts += 1;
        return;
      }
      const ref = doc(db, 'products', safeId);
      const data: Record<string, unknown> = {
        name: p.name.trim().slice(0, 60),
        category: p.category,
        active: true,
        sortOrder: idx,
        variants: p.variants,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (p.subtitle) data.subtitle = p.subtitle.slice(0, 100);
      if (p.badge) data.badge = p.badge.slice(0, 24);
      batch.set(ref, data);
      addedProducts += 1;
    });

    if (vouchers.length > 0) {
      const existingVouchersSnap = await getDocs(
        query(collection(db, 'vouchers'), limit(50)),
      );
      const existingVoucherIds = new Set(
        existingVouchersSnap.docs.map((d) => d.id),
      );
      vouchers.forEach((v) => {
        const safeId = slugifySafeId(v.code);
        if (existingVoucherIds.has(safeId)) return;
        const ref = doc(db, 'vouchers', safeId);
        const data: Record<string, unknown> = {
          code: v.code.toUpperCase(),
          title: v.title.slice(0, 60),
          description: v.description.slice(0, 140),
          discountType: v.discountType,
          value: v.value,
          minPurchaseK: v.minPurchaseK,
          active: v.active,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (v.maxDiscountK !== undefined) data.maxDiscountK = v.maxDiscountK;
        if (v.stubLabel) data.stubLabel = v.stubLabel.slice(0, 20);
        batch.set(ref, data);
      });
    }

    if (addedProducts > 0 || vouchers.length > 0) {
      await batch.commit();
    }
    return { addedProducts, skippedProducts };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function fetchAdminsList(): Promise<AdminRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(25)));
    return snap.docs.map((d) => {
      const data = d.data();
      const email = typeof data.email === 'string' ? data.email : undefined;
      return {
        uid: d.id,
        displayName: String(data.displayName || email || d.id),
        email,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAuthorizedAdminUid(
  targetUid: string,
  displayName: string,
  email?: string,
): Promise<void> {
  const creatorUid = auth.currentUser?.uid;
  if (!creatorUid) throw new Error('Login owner diperlukan.');
  const safeUid = sanitizeFirebaseUid(targetUid);
  if (!isValidFirebaseUid(safeUid)) {
    throw new Error(
      'Format UID Firebase tidak valid (hanya huruf, angka, _ atau -, tanpa spasi).',
    );
  }
  const path = `admins/${safeUid}`;
  const payload: Record<string, unknown> = {
    uid: safeUid,
    displayName: displayName.trim().slice(0, 60) || 'Admin Cwiyo',
    createdBy: creatorUid,
    createdAt: serverTimestamp(),
  };
  if (email?.trim()) payload.email = email.trim().slice(0, 120);
  try {
    await setDoc(doc(db, 'admins', safeUid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAuthorizedAdminUid(targetUid: string): Promise<void> {
  const safeUid = sanitizeFirebaseUid(targetUid);
  if (!isValidFirebaseUid(safeUid)) {
    throw new Error('Format UID Firebase tidak valid.');
  }
  const path = `admins/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'admins', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function subscribeTestimonials(
  onData: (items: Testimonial[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const q = query(
    collection(db, 'testimonials'),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorName: String(data.authorName ?? 'Pembeli Cwiyo'),
            productName:
              typeof data.productName === 'string' && data.productName.trim()
                ? data.productName
                : undefined,
            rating: Math.min(5, Math.max(1, Number(data.rating ?? 5))),
            message: String(data.message ?? ''),
            displayDate:
              typeof data.displayDate === 'string' &&
              /^\d{4}-\d{2}-\d{2}$/.test(data.displayDate)
                ? data.displayDate
                : undefined,
            createdAt: timestampToIso(data.createdAt),
          };
        }),
      );
    },
    (error) => {
      console.warn('Testimonials snapshot error:', error.message);
      onError?.(error);
    },
  );
}

export async function addTestimonial(input: {
  authorName: string;
  productName?: string;
  rating: number;
  message: string;
  displayDate?: string;
}): Promise<string> {
  const authorName = input.authorName.trim().slice(0, 40);
  const message = input.message.trim().slice(0, 400);
  const productName = input.productName?.trim().slice(0, 50);
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const displayDate = input.displayDate?.trim();

  if (!authorName) throw new Error('Nama wajib diisi.');
  if (message.length < 2) throw new Error('Isi testimoni minimal 2 karakter.');

  const safeId = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `testimonials/${safeId}`;
  const payload: Record<string, unknown> = {
    authorName,
    rating,
    message,
    createdAt: serverTimestamp(),
  };
  if (productName) payload.productName = productName;
  if (displayDate && /^\d{4}-\d{2}-\d{2}$/.test(displayDate)) {
    payload.displayDate = displayDate;
  }

  try {
    await setDoc(doc(db, 'testimonials', safeId), payload);
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTestimonial(testimonialId: string): Promise<void> {
  const safeId = sanitizeExistingDocId(testimonialId);
  const path = `testimonials/${safeId}`;
  try {
    await deleteDoc(doc(db, 'testimonials', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeTestimonialComments(
  testimonialId: string,
  onData: (items: TestimonialComment[]) => void,
  onError?: (error: unknown) => void,
): () => void {
  const safeTid = sanitizeExistingDocId(testimonialId);
  const q = query(
    collection(db, 'testimonials', safeTid, 'comments'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorName: String(data.authorName ?? 'Pengunjung'),
            isAdmin: Boolean(data.isAdmin),
            message: String(data.message ?? ''),
            createdAt: timestampToIso(data.createdAt),
          };
        }),
      );
    },
    (error) => {
      console.warn('Comments snapshot error:', error.message);
      onError?.(error);
    },
  );
}

export async function addTestimonialComment(input: {
  testimonialId: string;
  authorName: string;
  message: string;
  isAdmin: boolean;
}): Promise<string> {
  const safeTid = sanitizeExistingDocId(input.testimonialId);
  const authorName = input.authorName.trim().slice(0, 40);
  const message = input.message.trim().slice(0, 300);

  if (!authorName) throw new Error('Nama wajib diisi.');
  if (!message) throw new Error('Komentar tidak boleh kosong.');

  const safeCid = `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `testimonials/${safeTid}/comments/${safeCid}`;
  try {
    await setDoc(doc(db, 'testimonials', safeTid, 'comments', safeCid), {
      authorName,
      isAdmin: Boolean(input.isAdmin),
      message,
      createdAt: serverTimestamp(),
    });
    return safeCid;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTestimonialComment(
  testimonialId: string,
  commentId: string,
): Promise<void> {
  const safeTid = sanitizeExistingDocId(testimonialId);
  const safeCid = sanitizeExistingDocId(commentId);
  const path = `testimonials/${safeTid}/comments/${safeCid}`;
  try {
    await deleteDoc(doc(db, 'testimonials', safeTid, 'comments', safeCid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapLoyaltyCardDoc(id: string, data: Record<string, unknown>): CloudLoyaltyCard {
  const rawHistory = Array.isArray(data.history) ? data.history : [];
  const history: LoyaltyHistoryEntry[] = rawHistory
    .slice(0, 20)
    .map((entry) => {
      const obj = (entry ?? {}) as Record<string, unknown>;
      return {
        date: typeof obj.date === 'string' ? obj.date : new Date().toISOString(),
        note: String(obj.note ?? 'Update stamp').slice(0, 120),
        delta: Number(obj.delta ?? 0),
      };
    });

  return {
    phone: String(data.phone ?? id),
    customerName:
      typeof data.customerName === 'string' && data.customerName.trim()
        ? data.customerName
        : undefined,
    stampCount: Math.max(0, Math.min(20, Math.round(Number(data.stampCount ?? 0)))),
    lastNote:
      typeof data.lastNote === 'string' && data.lastNote.trim()
        ? data.lastNote
        : undefined,
    history,
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export function subscribeLoyaltyCardByPhone(
  rawPhone: string,
  onData: (card: CloudLoyaltyCard | null) => void,
  onError?: (error: unknown) => void,
): () => void {
  const phone = normalizeWhatsAppPhone(rawPhone);
  if (!isValidWhatsAppPhone(phone)) {
    onData(null);
    return () => {};
  }
  const ref = doc(db, 'loyalty_cards', phone);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapLoyaltyCardDoc(snap.id, snap.data()));
    },
    (error) => {
      console.warn('Loyalty card lookup error:', error.message);
      onError?.(error);
    },
  );
}

export async function fetchAllLoyaltyCardsForAdmin(): Promise<CloudLoyaltyCard[]> {
  const path = 'loyalty_cards';
  try {
    const snap = await getDocs(
      query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100)),
    );
    return snap.docs.map((d) => mapLoyaltyCardDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertLoyaltyCardInFirestore(input: {
  rawPhone: string;
  customerName?: string;
  stampCount: number;
  note?: string;
  delta?: number;
  mode: 'set' | 'delta';
}): Promise<CloudLoyaltyCard> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan login sebagai admin terlebih dahulu.');
  const phone = normalizeWhatsAppPhone(input.rawPhone);
  if (!isValidWhatsAppPhone(phone)) {
    throw new Error('Nomor WhatsApp tidak valid (contoh: 081234567890).');
  }

  const ref = doc(db, 'loyalty_cards', phone);
  const path = `loyalty_cards/${phone}`;
  const cleanName = input.customerName?.trim().slice(0, 50);
  const cleanNote = input.note?.trim().slice(0, 120);

  try {
    const existingSnap = await getDoc(ref);
    const exists = existingSnap.exists();
    const existingData = exists
      ? mapLoyaltyCardDoc(existingSnap.id, existingSnap.data())
      : null;

    const currentCount = existingData?.stampCount ?? 0;
    const rawNextCount =
      input.mode === 'delta'
        ? currentCount + (input.delta ?? 1)
        : input.stampCount;
    const nextCount = Math.max(0, Math.min(20, Math.round(rawNextCount)));
    const actualDelta = nextCount - currentCount;

    const defaultNote =
      actualDelta > 0
        ? `+${actualDelta} stamp dari admin`
        : actualDelta < 0
          ? nextCount === 0
            ? 'Reset stamp ke 0'
            : `${actualDelta} stamp dikoreksi admin`
          : 'Data loyalty diperbarui';

    const newEntry: LoyaltyHistoryEntry = {
      date: new Date().toISOString(),
      note: cleanNote || defaultNote,
      delta: actualDelta,
    };

    const nextHistory = [
      newEntry,
      ...(existingData?.history ?? []),
    ].slice(0, 20);

    const payload: Record<string, unknown> = {
      stampCount: nextCount,
      lastNote: cleanNote || defaultNote,
      history: nextHistory,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };

    if (cleanName) {
      payload.customerName = cleanName;
    } else if (exists && input.customerName !== undefined) {
      payload.customerName = deleteField();
    }

    if (exists) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        phone,
        createdAt: serverTimestamp(),
      });
    }

    return {
      phone,
      customerName: cleanName ?? existingData?.customerName,
      stampCount: nextCount,
      lastNote: cleanNote || defaultNote,
      history: nextHistory,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLoyaltyCardFromFirestore(
  rawPhone: string,
): Promise<void> {
  const phone = normalizeWhatsAppPhone(rawPhone);
  if (!isValidWhatsAppPhone(phone)) {
    throw new Error('Nomor WhatsApp tidak valid.');
  }
  const path = `loyalty_cards/${phone}`;
  try {
    await deleteDoc(doc(db, 'loyalty_cards', phone));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapDiscountInfoDoc(data: Record<string, unknown>): DiscountInfoSetting {
  return {
    title: String(data.title ?? 'Info Discount Pricelist').slice(0, 80),
    message: String(data.message ?? '').slice(0, 300),
    highlight:
      typeof data.highlight === 'string' && data.highlight.trim()
        ? data.highlight.trim().slice(0, 40)
        : undefined,
    enabled: Boolean(data.enabled),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export function subscribeDiscountInfo(
  onData: (info: DiscountInfoSetting | null) => void,
): () => void {
  const ref = doc(db, 'store_settings', 'discount');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapDiscountInfoDoc(snap.data()));
    },
    (error) => {
      console.warn('Discount info snapshot fallback:', error.message);
      onData(null);
    },
  );
}

export async function fetchDiscountInfo(): Promise<DiscountInfoSetting | null> {
  try {
    const snap = await getDoc(doc(db, 'store_settings', 'discount'));
    if (!snap.exists()) return null;
    return mapDiscountInfoDoc(snap.data());
  } catch {
    return null;
  }
}

export async function saveDiscountInfoToFirestore(
  info: DiscountInfoSetting,
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Silakan login sebagai admin terlebih dahulu.');
  const path = 'store_settings/discount';
  const ref = doc(db, 'store_settings', 'discount');

  const title = info.title.trim().slice(0, 80) || 'Info Discount Pricelist';
  const message = info.message.trim().slice(0, 300);
  const highlight = info.highlight?.trim().slice(0, 40);

  try {
    const snap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      title,
      message,
      enabled: Boolean(info.enabled),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (highlight) {
      payload.highlight = highlight;
    } else if (snap.exists()) {
      payload.highlight = deleteField();
    }

    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
