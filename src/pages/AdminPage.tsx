import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  LogOut,
  MessageSquareQuote,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { AdminOrderModal } from '../components/admin/AdminOrderModal';
import { DishFormModal } from '../components/admin/DishFormModal';
import { TestimonialFormModal } from '../components/admin/TestimonialFormModal';
import { BrandLogo } from '../components/BrandLogo';
import { FoodImage } from '../components/FoodImage';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useCart } from '../context/CartContext';
import { cn, formatNgn } from '../lib/format';
import { ApiError } from '../services/apiClient';
import {
  adminMenuService,
  adminTestimonialService,
  menuService,
} from '../services/menuService';
import { orderService } from '../services/orderService';
import type {
  Category,
  CategorySlug,
  MenuItem,
  Order,
  OrderStatus,
  Testimonial,
} from '../types/domain';

type AdminTab = 'orders' | 'dishes' | 'testimonials';
type OrderFilter = 'all' | 'active' | 'completed' | 'cancelled';

function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getStatusMeta(status: OrderStatus): { label: string; className: string; icon: React.ReactNode } {
  switch (status) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        className: 'text-[#1F6F4A]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'completed':
      return {
        label: 'Completed',
        className: 'text-burgundy-900',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        className: 'text-[#B91C1C]',
        icon: <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    default:
      return {
        label: 'Pending',
        className: 'text-[#A4680A]',
        icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
  }
}

function AdminAuthGate() {
  const { status, isCheckingStatus, refreshStatus, setupAdmin, loginAdmin } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const needsSetup = status?.mode === 'unconfigured';
  const needsEnvVars = status?.mode === 'env-required';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    if (needsSetup) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (needsSetup) {
        await setupAdmin(email.trim(), password);
      } else {
        await loginAdmin(email.trim(), password);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingStatus) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-cream-100">
        <div className="flex items-center gap-3 text-burgundy-900">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          <span className="text-sm font-medium">Checking admin session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] bg-cream-100 flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-cream-50 border border-cream-300 rounded-2xl shadow-sm p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo variant="dark" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-semibold text-burgundy-900">
              {needsSetup ? 'Admin First-Time Setup' : 'Admin Sign In'}
            </h1>
            <p className="text-sm text-espresso-600 leading-relaxed">
              {needsSetup
                ? 'Set your admin email and password once to lock the dashboard and manage dishes and customer orders.'
                : needsEnvVars
                ? 'Netlify has not detected your admin environment variables yet.'
                : 'Sign in to manage menu dishes, prices, images, testimonials, and customer orders.'}
            </p>
          </div>
        </div>

        {needsEnvVars && (
          <div className="rounded-xl border border-gold-600/40 bg-gold-100/60 p-4 space-y-3 text-xs text-espresso-800 leading-relaxed">
            <p className="font-semibold text-burgundy-900">
              Detected environment status
            </p>
            <ul className="space-y-1">
              <li>
                <span className="font-mono font-medium">ADMIN_EMAIL</span>:{' '}
                <span className={status?.hasEmail ? 'text-[#1F6F4A] font-semibold' : 'text-[#B91C1C] font-semibold'}>
                  {status?.hasEmail ? 'Detected' : 'Missing'}
                </span>
              </li>
              <li>
                <span className="font-mono font-medium">ADMIN_PASSWORD</span>:{' '}
                <span className={status?.hasPassword ? 'text-[#1F6F4A] font-semibold' : 'text-[#B91C1C] font-semibold'}>
                  {status?.hasPassword ? 'Detected' : 'Missing'}
                </span>
              </li>
            </ul>
            <ol className="list-decimal list-inside space-y-1 pt-1 text-espresso-700">
              <li>Open <strong>Site configuration → Environment variables</strong> on Netlify.</li>
              <li>Add exact names <code className="font-mono">ADMIN_EMAIL</code> and <code className="font-mono">ADMIN_PASSWORD</code> (no <code className="font-mono">VITE_</code> prefix).</li>
              <li>Set <strong>Scopes</strong> to <strong>All scopes</strong> (must include <strong>Functions</strong>).</li>
              <li>Click <strong>Deploys → Trigger deploy → Clear cache and deploy site</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => void refreshStatus()}
              className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg border border-cream-300 bg-white text-burgundy-900 text-xs font-semibold hover:bg-cream-200 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Recheck Status</span>
            </button>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="text-sm text-burgundy-900 bg-burgundy-50 border border-burgundy-100 rounded-lg px-4 py-2.5"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-espresso-900 mb-1.5"
            >
              Username / Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-espresso-900 mb-1.5"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              required
              minLength={needsSetup ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter your password'}
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
            />
          </div>

          {needsSetup && (
            <div>
              <label
                htmlFor="admin-password-confirm"
                className="block text-sm font-medium text-espresso-900 mb-1.5"
              >
                Confirm Password
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || needsEnvVars}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-burgundy-900 text-cream-50 text-sm font-semibold hover:bg-burgundy-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-gold-300" aria-hidden="true" />
            )}
            <span>{needsSetup ? 'Create Admin Access' : 'Sign In'}</span>
          </button>
        </form>

        <p className="text-xs text-center text-espresso-500 leading-relaxed pt-2 border-t border-cream-200">
          {needsSetup
            ? 'Credentials are hashed on the server and never stored in browser storage. For permanent secrets, set ADMIN_EMAIL and ADMIN_PASSWORD in your environment.'
            : 'Session tokens stay in memory only and expire automatically when you close this tab or sign out.'}
        </p>
      </div>
    </div>
  );
}

export function AdminPage() {
  const { isAuthenticated, adminEmail, logoutAdmin } = useAdminAuth();
  const { syncWithMenu } = useCart();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Order Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);

  // Dish Filters
  const [dishSearch, setDishSearch] = useState('');
  const [dishCategory, setDishCategory] = useState<CategorySlug | 'all'>('all');
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Testimonial State
  const [isTestimonialModalOpen, setIsTestimonialModalOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
  const [deleteTestimonialId, setDeleteTestimonialId] = useState<string | null>(null);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [cats, dishes, fetchedOrders, fetchedTestimonials] = await Promise.all([
        menuService.getCategories(),
        menuService.getMenuItems(),
        orderService.listAdminOrders(),
        menuService.getTestimonials(),
      ]);
      setCategories(cats);
      setMenuItems(dishes);
      setOrders(fetchedOrders);
      setTestimonials(fetchedTestimonials);
      syncWithMenu(dishes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logoutAdmin();
        return;
      }
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Unable to load dashboard data.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [logoutAdmin, showNotice, syncWithMenu]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadDashboardData();
    }
  }, [isAuthenticated, loadDashboardData]);

  // Derived KPI metrics (computed strictly from real orders & live menu)
  const metrics = useMemo(() => {
    const totalOrders = orders.length;
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled').length;
    const activeOrders = orders.filter(
      (o) => o.status === 'pending' || o.status === 'confirmed'
    ).length;
    const pricedRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.pricedTotalNgn, 0);

    return {
      totalOrders,
      activeOrders,
      cancelledOrders,
      totalDishes: menuItems.length,
      pricedRevenue,
    };
  }, [orders, menuItems]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (
        orderFilter === 'active' &&
        order.status !== 'pending' &&
        order.status !== 'confirmed'
      ) {
        return false;
      }
      if (orderFilter === 'completed' && order.status !== 'completed') return false;
      if (orderFilter === 'cancelled' && order.status !== 'cancelled') return false;

      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        const matches =
          order.id.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.phoneNumber.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredDishes = useMemo(() => {
    return menuItems.filter((dish) => {
      if (dishCategory !== 'all' && dish.categorySlug !== dishCategory) return false;
      if (dishSearch.trim()) {
        const q = dishSearch.trim().toLowerCase();
        const matches =
          dish.name.toLowerCase().includes(q) ||
          dish.description.toLowerCase().includes(q) ||
          dish.categoryName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [menuItems, dishCategory, dishSearch]);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const updated = await orderService.updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setCancelConfirmId(null);
      showNotice(
        'success',
        status === 'cancelled'
          ? `Order ${orderId} has been cancelled.`
          : `Order ${orderId} updated to ${status}.`
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logoutAdmin();
        return;
      }
      showNotice('error', err instanceof Error ? err.message : 'Failed to update order.');
    }
  };

  const handleDishSaved = (savedDish: MenuItem, isNew: boolean) => {
    setMenuItems((prev) => {
      const next = isNew
        ? [...prev, savedDish]
        : prev.map((item) => (item.id === savedDish.id ? savedDish : item));
      syncWithMenu(next);
      return next;
    });
    showNotice('success', isNew ? `Added "${savedDish.name}" to the menu.` : `Updated "${savedDish.name}".`);
  };

  const handleDeleteDish = async (dish: MenuItem) => {
    try {
      await adminMenuService.deleteDish(dish.id);
      setMenuItems((prev) => {
        const next = prev.filter((item) => item.id !== dish.id);
        syncWithMenu(next);
        return next;
      });
      setDeleteConfirmId(null);
      showNotice('success', `Deleted "${dish.name}" from the menu.`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logoutAdmin();
        return;
      }
      showNotice('error', err instanceof Error ? err.message : 'Failed to delete dish.');
    }
  };

  const handleTestimonialSaved = (saved: Testimonial, isNew: boolean) => {
    setTestimonials((prev) =>
      isNew ? [saved, ...prev] : prev.map((item) => (item.id === saved.id ? saved : item))
    );
    showNotice(
      'success',
      isNew
        ? `Added testimonial from "${saved.authorLabel}".`
        : `Updated testimonial from "${saved.authorLabel}".`
    );
  };

  const handleDeleteTestimonial = async (entry: Testimonial) => {
    try {
      await adminTestimonialService.deleteTestimonial(entry.id);
      setTestimonials((prev) => prev.filter((item) => item.id !== entry.id));
      setDeleteTestimonialId(null);
      showNotice('success', `Deleted testimonial from "${entry.authorLabel}".`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logoutAdmin();
        return;
      }
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Failed to delete testimonial.'
      );
    }
  };

  if (!isAuthenticated) {
    return <AdminAuthGate />;
  }

  return (
    <div className="min-h-[80vh] bg-cream-100 pb-20">
      {/* Top Console Header */}
      <section className="bg-burgundy-900 text-cream-50 border-b border-gold-600/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-gold-300 tracking-wide">
              Admin Console · {adminEmail}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Kitchen Management
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadDashboardData()}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg border border-cream-200/25 bg-burgundy-800/60 text-cream-50 text-sm font-medium hover:bg-burgundy-800 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={cn('w-4 h-4', isLoading && 'animate-spin')}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void logoutAdmin()}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-cream-50 text-burgundy-900 text-sm font-medium hover:bg-cream-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={cn(
              'rounded-lg border px-4 py-3 text-sm font-medium',
              feedback.type === 'success'
                ? 'bg-[#EDF7F1] border-[#B6DFC7] text-[#1A5C3D]'
                : 'bg-burgundy-50 border-burgundy-100 text-burgundy-900'
            )}
          >
            {feedback.text}
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-cream-50 border border-cream-300 rounded-xl p-5 space-y-1">
            <span className="text-xs font-medium text-espresso-500">Total Orders</span>
            <p className="font-display text-3xl font-semibold text-burgundy-900 tabular-nums">
              {metrics.totalOrders}
            </p>
          </div>
          <div className="bg-cream-50 border border-cream-300 rounded-xl p-5 space-y-1">
            <span className="text-xs font-medium text-espresso-500">Active Orders</span>
            <p className="font-display text-3xl font-semibold text-spice-700 tabular-nums">
              {metrics.activeOrders}
            </p>
          </div>
          <div className="bg-cream-50 border border-cream-300 rounded-xl p-5 space-y-1">
            <span className="text-xs font-medium text-espresso-500">Cancelled Orders</span>
            <p className="font-display text-3xl font-semibold text-[#B91C1C] tabular-nums">
              {metrics.cancelledOrders}
            </p>
          </div>
          <div className="bg-cream-50 border border-cream-300 rounded-xl p-5 space-y-1">
            <span className="text-xs font-medium text-espresso-500">Menu Dishes</span>
            <p className="font-display text-3xl font-semibold text-burgundy-900 tabular-nums">
              {metrics.totalDishes}
            </p>
          </div>
          <div className="col-span-2 lg:col-span-1 bg-cream-50 border border-cream-300 rounded-xl p-5 space-y-1">
            <span className="text-xs font-medium text-espresso-500">
              Priced Revenue
            </span>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-burgundy-900 tabular-nums truncate">
              {formatNgn(metrics.pricedRevenue)}
            </p>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cream-300 pb-4">
          <div
            role="tablist"
            aria-label="Admin sections"
            className="inline-flex items-center gap-1 p-1 bg-cream-200 rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={cn(
                'inline-flex items-center gap-2 min-h-[40px] px-4 rounded-md text-sm font-medium transition-colors cursor-pointer',
                activeTab === 'orders'
                  ? 'bg-cream-50 text-burgundy-900 shadow-sm'
                  : 'text-espresso-700 hover:text-burgundy-900'
              )}
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Orders ({orders.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'dishes'}
              onClick={() => setActiveTab('dishes')}
              className={cn(
                'inline-flex items-center gap-2 min-h-[40px] px-4 rounded-md text-sm font-medium transition-colors cursor-pointer',
                activeTab === 'dishes'
                  ? 'bg-cream-50 text-burgundy-900 shadow-sm'
                  : 'text-espresso-700 hover:text-burgundy-900'
              )}
            >
              <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
              <span>Dishes ({menuItems.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'testimonials'}
              onClick={() => setActiveTab('testimonials')}
              className={cn(
                'inline-flex items-center gap-2 min-h-[40px] px-4 rounded-md text-sm font-medium transition-colors cursor-pointer',
                activeTab === 'testimonials'
                  ? 'bg-cream-50 text-burgundy-900 shadow-sm'
                  : 'text-espresso-700 hover:text-burgundy-900'
              )}
            >
              <MessageSquareQuote className="w-4 h-4" aria-hidden="true" />
              <span>Testimonials ({testimonials.length})</span>
            </button>
          </div>

          {activeTab === 'orders' && (
            <button
              type="button"
              onClick={() => setIsOrderModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Place Order</span>
            </button>
          )}
          {activeTab === 'dishes' && (
            <button
              type="button"
              onClick={() => {
                setEditingDish(null);
                setIsDishModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Dish</span>
            </button>
          )}
          {activeTab === 'testimonials' && (
            <button
              type="button"
              onClick={() => {
                setEditingTestimonial(null);
                setIsTestimonialModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Testimonial</span>
            </button>
          )}
        </div>

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-espresso-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by order ID, customer, or phone..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'active', label: 'Active' },
                    { key: 'completed', label: 'Completed' },
                    { key: 'cancelled', label: 'Cancelled' },
                  ] as Array<{ key: OrderFilter; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setOrderFilter(tab.key)}
                    className={cn(
                      'min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                      orderFilter === tab.key
                        ? 'bg-burgundy-900 text-cream-50'
                        : 'bg-cream-50 border border-cream-300 text-espresso-700 hover:bg-cream-200'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="bg-cream-50 border border-cream-300 rounded-2xl px-6 py-16 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-cream-200 text-burgundy-900 flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="font-display text-2xl font-semibold text-burgundy-900">
                    No Orders Yet
                  </h2>
                  <p className="text-sm text-espresso-600 leading-relaxed">
                    Customer orders placed from the website will appear here automatically. You can also record a phone or walk-in order right now.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(true)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Place First Order</span>
                </button>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-cream-50 border border-cream-300 rounded-2xl px-6 py-12 text-center text-sm text-espresso-600">
                No orders match your current filter.
              </div>
            ) : (
              <div className="bg-cream-50 border border-cream-300 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[820px]">
                    <thead>
                      <tr className="border-b border-cream-300 bg-cream-100/80 text-xs font-semibold text-espresso-600">
                        <th className="py-3.5 px-4">Order</th>
                        <th className="py-3.5 px-4">Customer</th>
                        <th className="py-3.5 px-4">Dishes</th>
                        <th className="py-3.5 px-4 text-right">Total</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-200 text-sm">
                      {filteredOrders.map((order) => {
                        const meta = getStatusMeta(order.status);
                        const isConfirmingCancel = cancelConfirmId === order.id;

                        return (
                          <tr
                            key={order.id}
                            className="hover:bg-cream-100/50 transition-colors align-top"
                          >
                            <td className="py-4 px-4 whitespace-nowrap">
                              <span className="block font-semibold text-burgundy-900 tabular-nums">
                                {order.id}
                              </span>
                              <span className="block text-xs text-espresso-500 mt-0.5 tabular-nums">
                                {formatOrderDate(order.createdAt)}
                              </span>
                              <span className="block text-xs text-espresso-500 mt-0.5 capitalize">
                                Source: {order.source}
                              </span>
                            </td>

                            <td className="py-4 px-4">
                              <span className="block font-semibold text-espresso-900">
                                {order.customerName}
                              </span>
                              <span className="block text-xs text-espresso-600 tabular-nums mt-0.5">
                                {order.phoneNumber}
                              </span>
                              <span className="block text-xs text-espresso-500 mt-0.5 capitalize">
                                {order.fulfillmentType}
                                {order.deliveryAddress ? ` · ${order.deliveryAddress}` : ''}
                              </span>
                            </td>

                            <td className="py-4 px-4 max-w-[260px]">
                              <ul className="space-y-0.5 text-xs text-espresso-700">
                                {order.items.map((line) => (
                                  <li key={`${order.id}-${line.itemId}`}>
                                    <span className="font-medium text-espresso-900">
                                      {line.name}
                                    </span>{' '}
                                    × <span className="tabular-nums">{line.quantity}</span>
                                  </li>
                                ))}
                              </ul>
                              {order.orderNote && (
                                <p className="text-xs text-espresso-500 italic mt-1.5">
                                  Note: {order.orderNote}
                                </p>
                              )}
                            </td>

                            <td className="py-4 px-4 text-right whitespace-nowrap">
                              <span className="font-semibold text-burgundy-900 tabular-nums">
                                {order.allUnpriced
                                  ? 'To be confirmed'
                                  : formatNgn(order.pricedTotalNgn)}
                              </span>
                              {order.hasUnpricedItems && !order.allUnpriced && (
                                <span className="block text-[11px] text-gold-600 mt-0.5">
                                  + unpriced item(s)
                                </span>
                              )}
                            </td>

                            <td className="py-4 px-4 whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 text-xs font-semibold',
                                  meta.className
                                )}
                              >
                                {meta.icon}
                                <span>{meta.label}</span>
                              </span>
                            </td>

                            <td className="py-4 px-4 text-right whitespace-nowrap">
                              {order.status === 'cancelled' ? (
                                <span className="text-xs text-espresso-400">
                                  Order cancelled
                                </span>
                              ) : isConfirmingCancel ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleStatusChange(order.id, 'cancelled')}
                                    className="px-2.5 py-1.5 rounded-md bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#991B1B] cursor-pointer"
                                  >
                                    Confirm Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setCancelConfirmId(null)}
                                    className="px-2.5 py-1.5 rounded-md border border-cream-300 text-espresso-700 text-xs font-medium hover:bg-cream-200 cursor-pointer"
                                  >
                                    Keep
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <select
                                    aria-label={`Update status for ${order.id}`}
                                    value={order.status}
                                    onChange={(e) =>
                                      void handleStatusChange(
                                        order.id,
                                        e.target.value as OrderStatus
                                      )
                                    }
                                    className="h-9 px-2.5 rounded-md border border-cream-300 bg-white text-xs text-espresso-800 focus:border-spice-600 focus:outline-none"
                                  >
                                    <option value="pending">Pending</option>
                                    <option value="confirmed">Confirmed</option>
                                    <option value="completed">Completed</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => setCancelConfirmId(order.id)}
                                    className="h-9 px-3 rounded-md border border-[#F2C7C7] bg-[#FDF3F3] text-[#B91C1C] text-xs font-medium hover:bg-[#FCE6E6] transition-colors cursor-pointer"
                                  >
                                    Cancel Order
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MANAGE DISHES TAB */}
        {activeTab === 'dishes' && (
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-espresso-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Search menu dishes..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-lg border border-cream-300 bg-white text-sm text-espresso-900 placeholder:text-espresso-400 focus:border-spice-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setDishCategory('all')}
                  className={cn(
                    'min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer',
                    dishCategory === 'all'
                      ? 'bg-burgundy-900 text-cream-50'
                      : 'bg-cream-50 border border-cream-300 text-espresso-700 hover:bg-cream-200'
                  )}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setDishCategory(cat.slug)}
                    className={cn(
                      'min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer',
                      dishCategory === cat.slug
                        ? 'bg-burgundy-900 text-cream-50'
                        : 'bg-cream-50 border border-cream-300 text-espresso-700 hover:bg-cream-200'
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-cream-50 border border-cream-300 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="border-b border-cream-300 bg-cream-100/80 text-xs font-semibold text-espresso-600">
                      <th className="py-3.5 px-4">Dish</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4 text-right">Price</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200 text-sm">
                    {filteredDishes.map((dish) => {
                      const isConfirmingDelete = deleteConfirmId === dish.id;
                      return (
                        <tr
                          key={dish.id}
                          className="hover:bg-cream-100/50 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3.5">
                              <div className="w-16 h-12 rounded-lg overflow-hidden bg-cream-200 shrink-0 border border-cream-300">
                                <FoodImage
                                  src={dish.imageUrl}
                                  alt={dish.imageAlt}
                                  objectPosition={dish.imagePosition}
                                  fallbackTitle={dish.name}
                                />
                              </div>
                              <div className="min-w-0 max-w-sm">
                                <p className="font-semibold text-espresso-900 truncate">
                                  {dish.name}
                                </p>
                                <p className="text-xs text-espresso-600 line-clamp-1 mt-0.5">
                                  {dish.description}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-espresso-700 whitespace-nowrap">
                            {dish.categoryName}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <span
                              className={cn(
                                'text-sm font-semibold tabular-nums',
                                dish.priceNgn === null
                                  ? 'text-gold-600'
                                  : 'text-burgundy-900'
                              )}
                            >
                              {formatNgn(dish.priceNgn)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                            <span
                              className={cn(
                                'font-medium',
                                dish.isAvailable
                                  ? 'text-[#1F6F4A]'
                                  : 'text-espresso-400'
                              )}
                            >
                              {dish.isAvailable ? 'Available' : 'Unavailable'}
                            </span>
                            {dish.isFeatured && (
                              <span className="text-gold-600 font-medium">
                                {' '}
                                · Featured
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {isConfirmingDelete ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteDish(dish)}
                                  className="px-2.5 py-1.5 rounded-md bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#991B1B] cursor-pointer"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(null)}
                                  className="px-2.5 py-1.5 rounded-md border border-cream-300 text-espresso-700 text-xs font-medium hover:bg-cream-200 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDish(dish);
                                    setIsDishModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-cream-300 bg-white text-burgundy-900 text-xs font-medium hover:bg-cream-200 transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteConfirmId(dish.id)}
                                  className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-[#F2C7C7] bg-[#FDF3F3] text-[#B91C1C] text-xs font-medium hover:bg-[#FCE6E6] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredDishes.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-12 px-4 text-center text-sm text-espresso-500"
                        >
                          No dishes match your filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TESTIMONIALS TAB */}
        {activeTab === 'testimonials' && (
          <div className="space-y-5">
            {testimonials.length === 0 ? (
              <div className="bg-cream-50 border border-cream-300 rounded-2xl px-6 py-16 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-cream-200 text-burgundy-900 flex items-center justify-center mx-auto">
                  <MessageSquareQuote className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="font-display text-2xl font-semibold text-burgundy-900">
                    No Testimonials Yet
                  </h2>
                  <p className="text-sm text-espresso-600 leading-relaxed">
                    Add verified customer reviews here and they will display live on the Timi&apos;s Kitchen homepage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTestimonial(null);
                    setIsTestimonialModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-lg bg-spice-600 text-cream-50 text-sm font-semibold hover:bg-spice-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add First Testimonial</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {testimonials.map((entry) => {
                  const isConfirmingDelete = deleteTestimonialId === entry.id;
                  return (
                    <article
                      key={entry.id}
                      className={cn(
                        'flex flex-col justify-between bg-cream-50 rounded-2xl p-6 gap-5 border',
                        entry.isPlaceholder
                          ? 'border-dashed border-gold-600/55'
                          : 'border-cream-300'
                      )}
                    >
                      <div className="space-y-3">
                        <p
                          className={cn(
                            'text-xs font-semibold',
                            entry.isPlaceholder ? 'text-gold-600' : 'text-[#1F6F4A]'
                          )}
                        >
                          {entry.isPlaceholder ? 'Sample Placeholder' : 'Verified Review'}
                        </p>
                        <blockquote className="text-sm text-espresso-800 leading-relaxed italic">
                          &ldquo;{entry.quote}&rdquo;
                        </blockquote>
                      </div>

                      <div className="pt-4 border-t border-cream-200 space-y-4">
                        <div className="text-xs">
                          <p className="font-semibold text-espresso-900">
                            {entry.authorLabel}
                          </p>
                          <p className="text-espresso-500 mt-0.5">{entry.locationLabel}</p>
                        </div>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDeleteTestimonial(entry)}
                              className="flex-1 min-h-[36px] px-3 rounded-md bg-[#B91C1C] text-white text-xs font-medium hover:bg-[#991B1B] cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTestimonialId(null)}
                              className="min-h-[36px] px-3 rounded-md border border-cream-300 text-espresso-700 text-xs font-medium hover:bg-cream-200 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTestimonial(entry);
                                setIsTestimonialModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 flex-1 h-9 px-3 rounded-md border border-cream-300 bg-white text-burgundy-900 text-xs font-medium hover:bg-cream-200 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTestimonialId(entry.id)}
                              className="inline-flex items-center justify-center gap-1.5 flex-1 h-9 px-3 rounded-md border border-[#F2C7C7] bg-[#FDF3F3] text-[#B91C1C] text-xs font-medium hover:bg-[#FCE6E6] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <DishFormModal
        isOpen={isDishModalOpen}
        editingDish={editingDish}
        categories={categories}
        onClose={() => setIsDishModalOpen(false)}
        onSaved={handleDishSaved}
      />

      <AdminOrderModal
        isOpen={isOrderModalOpen}
        menuItems={menuItems}
        onClose={() => setIsOrderModalOpen(false)}
        onOrderCreated={(newOrder) => {
          setOrders((prev) => [newOrder, ...prev]);
          showNotice('success', `Order ${newOrder.id} placed for ${newOrder.customerName}.`);
        }}
      />

      <TestimonialFormModal
        isOpen={isTestimonialModalOpen}
        editingTestimonial={editingTestimonial}
        onClose={() => setIsTestimonialModalOpen(false)}
        onSaved={handleTestimonialSaved}
      />
    </div>
  );
}
