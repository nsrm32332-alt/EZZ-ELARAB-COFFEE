import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AdminRole,
  Category,
  CustomerUser,
  Product,
  PromoBanner,
  RoasterySettings,
  SiteContent,
  StorefrontPayload,
} from '../types/store';

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  imageUrl: string;
  weightLabel: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

export interface CustomerSession {
  token: string;
  customer: CustomerUser;
}

export interface AdminSession {
  token: string;
  user: {
    id: number;
    username: string;
    email?: string;
    fullName: string;
    role: AdminRole;
  };
}

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  loading: boolean;
  error: string | null;
  settings: RoasterySettings | null;
  content: SiteContent | null;
  categories: Category[];
  products: Product[];
  banners: PromoBanner[];
  refreshStorefront: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, weightLabel?: string, quantity?: number) => void;
  updateCartQuantity: (productId: number, weightLabel: string, quantity: number) => void;
  removeFromCart: (productId: number, weightLabel: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  checkoutOpen: boolean;
  setCheckoutOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  showToast: (text: string, type?: 'success' | 'error') => void;
  customerSession: CustomerSession | null;
  setCustomerSession: (session: CustomerSession | null) => void;
  logoutCustomer: () => void;
  adminSession: AdminSession | null;
  setAdminSession: (session: AdminSession | null) => void;
  logoutAdmin: () => void;
  isGuest: boolean;
  enterAsGuest: () => void;
  exitGuest: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_STORAGE_KEY = 'ezz_elarab_cart_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storeData, setStoreData] = useState<StorefrontPayload | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [customerSession, setCustomerSession] = useState<CustomerSession | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
    }
    setRoute(to.split('?')[0] || '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomerSession(null);
    showToast('تم تسجيل الخروج من حساب العميل');
  }, [showToast]);

  const logoutAdmin = useCallback(() => {
    setAdminSession(null);
    showToast('تم تسجيل الخروج من لوحة الإدارة');
  }, [showToast]);

  const enterAsGuest = useCallback(() => {
    setIsGuest(true);
    showToast('تم الدخول كزائر — يمكنك التسوق والطلب فورًا بدون تسجيل');
  }, [showToast]);

  const exitGuest = useCallback(() => {
    setIsGuest(false);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('تعذر الاتصال بالخادم');
      const data = (await res.json()) as StorefrontPayload;
      setStoreData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل المتجر');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  const addToCart = useCallback(
    (product: Product, weightLabel?: string, quantity = 1) => {
      if (!product.isAvailable || product.stockQty <= 0) {
        showToast('هذا المنتج غير متوفر حاليًا.', 'error');
        return;
      }
      const chosenWeight =
        product.weights.find((w) => w.label === weightLabel) ||
        product.weights[0] || {
          label: product.weight,
          price: product.price,
        };

      setCart((prev) => {
        const existingIdx = prev.findIndex(
          (i) => i.productId === product.id && i.weightLabel === chosenWeight.label
        );
        if (existingIdx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(product.stockQty, next[existingIdx].quantity + quantity);
          next[existingIdx] = {
            ...next[existingIdx],
            unitPrice: chosenWeight.price,
            quantity: updatedQty,
            maxStock: product.stockQty,
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            imageUrl: product.imageUrl,
            weightLabel: chosenWeight.label,
            unitPrice: chosenWeight.price,
            quantity: Math.min(product.stockQty, quantity),
            maxStock: product.stockQty,
          },
        ];
      });
      showToast(`تمت إضافة "${product.name}" (${chosenWeight.label}) إلى السلة`);
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((productId: number, weightLabel: string, quantity: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.weightLabel === weightLabel) {
            return { ...item, quantity: Math.min(item.maxStock, Math.max(0, quantity)) };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId: number, weightLabel: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.weightLabel === weightLabel))
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const value: StoreContextValue = {
    route,
    navigate,
    loading,
    error,
    settings: storeData?.settings ?? null,
    content: storeData?.content ?? null,
    categories: storeData?.categories ?? [],
    products: storeData?.products ?? [],
    banners: storeData?.banners ?? [],
    refreshStorefront,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartOpen,
    setCartOpen,
    checkoutOpen,
    setCheckoutOpen,
    toasts,
    showToast,
    customerSession,
    setCustomerSession,
    logoutCustomer,
    adminSession,
    setAdminSession,
    logoutAdmin,
    isGuest,
    enterAsGuest,
    exitGuest,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
