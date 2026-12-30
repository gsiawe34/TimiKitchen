import React, { useCallback, useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Toast } from './components/Toast';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { menuService } from './services/menuService';
import type { CategorySlug, RoutePath } from './types/domain';

const VALID_CATEGORIES: CategorySlug[] = [
  'pepper-soup',
  'special-delicacies',
  'traditional-soups',
  'rice',
  'other-meals',
];

function parseHashRoute(): { path: RoutePath; category: CategorySlug | 'all' } {
  const rawHash = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = rawHash.split('?');

  const path: RoutePath =
    pathPart === '/menu' ||
    pathPart === '/about' ||
    pathPart === '/contact' ||
    pathPart === '/admin'
      ? pathPart
      : '/';

  let category: CategorySlug | 'all' = 'all';
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    const candidate = params.get('category') as CategorySlug | null;
    if (candidate && VALID_CATEGORIES.includes(candidate)) {
      category = candidate;
    }
  }

  return { path, category };
}

function AppShell() {
  const [route, setRoute] = useState<{ path: RoutePath; category: CategorySlug | 'all' }>(
    () => parseHashRoute()
  );
  const { syncWithMenu } = useCart();

  // Keep persisted cart synced with the latest backend menu & prices on boot
  useEffect(() => {
    let active = true;
    menuService
      .getMenuItems()
      .then((latest) => {
        if (active) syncWithMenu(latest);
      })
      .catch(() => {
        // Keep local cart intact if offline
      });
    return () => {
      active = false;
    };
  }, [syncWithMenu]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback(
    (path: RoutePath, category?: CategorySlug | 'all') => {
      const targetCategory = category ?? 'all';
      const nextHash =
        path === '/menu' && targetCategory !== 'all'
          ? `#/menu?category=${targetCategory}`
          : `#${path}`;

      if (window.location.hash === nextHash) {
        setRoute({ path, category: targetCategory });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      window.location.hash = nextHash;
      setRoute({ path, category: targetCategory });
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const isAdminRoute = route.path === '/admin';

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 text-espresso-900">
      <Header currentPath={route.path} onNavigate={(path) => navigate(path)} />

      <main className="flex-1">
        {route.path === '/' && <HomePage onNavigate={navigate} />}
        {route.path === '/menu' && <MenuPage initialCategory={route.category} />}
        {route.path === '/about' && <AboutPage onNavigate={(path) => navigate(path)} />}
        {route.path === '/contact' && <ContactPage />}
        {route.path === '/admin' && <AdminPage />}
      </main>

      <Footer onNavigate={navigate} />

      <CartDrawer onContinueShopping={() => navigate('/menu')} />
      <CheckoutModal />
      {!isAdminRoute && <FloatingWhatsApp />}
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <AdminAuthProvider>
      <CartProvider>
        <AppShell />
      </CartProvider>
    </AdminAuthProvider>
  );
}
