import { useEffect, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthView } from './components/AuthView';
import { CartDrawer, type CartEntry } from './components/CartDrawer';
import { CompareView } from './components/CompareView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SellDeviceView } from './components/SellDeviceView';
import { StorefrontView } from './components/StorefrontView';
import { TopBar, type AppView } from './components/TopBar';
import type { Order, Product, UserPublic } from './types';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('store');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Session held strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [adminClaimed, setAdminClaimed] = useState<boolean>(true);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([
    'prd-iphone-16-pro',
    'prd-samsung-s25-ultra',
  ]);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      fetch('/api/products').then((r) => r.json()),
      fetch('/api/auth/admin-status').then((r) => r.json()),
    ])
      .then(([prodData, adminData]) => {
        setProducts(prodData.products || []);
        setAdminClaimed(Boolean(adminData.claimed));
      })
      .catch(() => {})
      .finally(() => setLoadingProducts(false));
  }, []);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product: Product, variant: string) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id && item.variant === variant);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id && item.variant === variant
            ? { ...item, quantity: Math.min(product.stock, item.quantity + 1) }
            : item
        );
      }
      return [...prev, { productId: product.id, variant, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, variant: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId || item.variant !== variant) return item;
          const next = item.quantity + delta;
          return next <= 0 ? null : { ...item, quantity: next };
        })
        .filter((x): x is CartEntry => Boolean(x))
    );
  };

  const handleRemoveCartItem = (productId: string, variant: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.variant === variant)));
  };

  const handleOrderSuccess = (_order: Order, updatedProducts: Product[]) => {
    setProducts(updatedProducts);
    setCart([]);
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= 4) return [...prev.slice(1), productId];
      return [...prev, productId];
    });
  };

  const handleAuthSuccess = (token: string, user: UserPublic, claimedAdminNow?: boolean) => {
    setAuthToken(token);
    setCurrentUser(user);
    if (claimedAdminNow) setAdminClaimed(true);
    if (user.role === 'admin') {
      setActiveView('admin');
    } else {
      setActiveView('store');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setActiveView('store');
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-zinc-950">
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={totalCartItems}
        onOpenCart={() => setCartOpen(true)}
        currentUser={currentUser}
      />

      <main className="flex-1">
        {loadingProducts ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 bg-white border border-zinc-200 rounded-xl animate-pulse" />
              ))}
            </div>
          </div>
        ) : activeView === 'store' ? (
          <StorefrontView
            products={products}
            nowMs={nowMs}
            compareIds={compareIds}
            onAddToCart={handleAddToCart}
            onSelectProduct={setSelectedProduct}
            onToggleCompare={handleToggleCompare}
            onNavigate={handleNavigate}
          />
        ) : activeView === 'compare' ? (
          <CompareView
            products={products}
            compareIds={compareIds}
            nowMs={nowMs}
            onSetCompareIds={setCompareIds}
            onAddToCart={handleAddToCart}
          />
        ) : activeView === 'sell' ? (
          <SellDeviceView currentUser={currentUser} authToken={authToken} />
        ) : activeView === 'admin' && currentUser?.role === 'admin' && authToken ? (
          <AdminDashboardView
            products={products}
            nowMs={nowMs}
            authToken={authToken}
            onProductsChanged={setProducts}
          />
        ) : (
          <AuthView
            currentUser={currentUser}
            authToken={authToken}
            adminClaimed={adminClaimed}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-8 mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="font-semibold text-zinc-900">مدار شاپ · فروشگاه تخصصی موبایل، لپ‌تاپ و تجهیزات شارژ</div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => handleNavigate('store', 'catalog')} className="hover:text-zinc-900 cursor-pointer">
              فروشگاه
            </button>
            <button type="button" onClick={() => handleNavigate('compare')} className="hover:text-zinc-900 cursor-pointer">
              مقایسه فنی
            </button>
            <button type="button" onClick={() => handleNavigate('sell')} className="hover:text-zinc-900 cursor-pointer">
              فروش دستگاه
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(currentUser?.role === 'admin' ? 'admin' : 'auth')}
              className="hover:text-zinc-900 cursor-pointer"
            >
              پنل مدیریت
            </button>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={selectedProduct}
        nowMs={nowMs}
        inCompare={selectedProduct ? compareIds.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onToggleCompare={handleToggleCompare}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        nowMs={nowMs}
        currentUser={currentUser}
        authToken={authToken}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderSuccess={handleOrderSuccess}
      />
    </div>
  );
}
