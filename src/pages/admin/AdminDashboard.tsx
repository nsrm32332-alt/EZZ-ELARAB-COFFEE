import { useCallback, useEffect, useState } from 'react';
import {
  Coffee,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  Percent,
  Settings,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type {
  AdminUser,
  Category,
  Coupon,
  DashboardStats,
  Order,
  Product,
  PromoBanner,
  RoasterySettings,
  SiteContent,
} from '../../types/store';
import { adminFetch } from './adminApi';
import { AdminAuthGate, type AuthSession } from './AdminAuthGate';
import { AdminCategoriesSection } from './AdminCategoriesSection';
import { AdminContentSection } from './AdminContentSection';
import { AdminOffersSection } from './AdminOffersSection';
import { AdminOrdersSection } from './AdminOrdersSection';
import { AdminOverviewSection } from './AdminOverviewSection';
import { AdminProductsSection } from './AdminProductsSection';
import { AdminSettingsSection, AdminUsersSection } from './AdminSettingsUsersSection';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'offers'
  | 'content'
  | 'settings'
  | 'users';

export function AdminDashboard() {
  const { navigate, refreshStorefront, showToast, adminSession: session, setAdminSession } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent | null>(null);
  const [settings, setSettings] = useState<RoasterySettings | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);

  const loadAdminData = useCallback(async (authSession: AuthSession) => {
    const token = authSession.token;
    try {
      const [ov, prods, cats, ords, coups, bans, cont, sett] = await Promise.all([
        adminFetch<DashboardStats>('/api/admin/overview', token),
        adminFetch<Product[]>('/api/admin/products', token),
        adminFetch<Category[]>('/api/admin/categories', token),
        adminFetch<Order[]>('/api/admin/orders', token),
        adminFetch<Coupon[]>('/api/admin/coupons', token),
        adminFetch<PromoBanner[]>('/api/admin/banners', token),
        adminFetch<SiteContent>('/api/admin/content', token),
        adminFetch<RoasterySettings>('/api/admin/settings', token),
      ]);
      setStats(ov);
      setProducts(prods);
      setCategories(cats);
      setOrders(ords);
      setCoupons(coups);
      setBanners(bans);
      setSiteContent(cont);
      setSettings(sett);

      if (authSession.user.role === 'super_admin') {
        const usr = await adminFetch<AdminUser[]>('/api/admin/users', token);
        setUsers(usr);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تحميل بيانات لوحة التحكم', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (session) {
      loadAdminData(session);
    }
  }, [session, loadAdminData]);

  if (!session) {
    return (
      <AdminAuthGate
        onAuthenticated={(auth) => setAdminSession(auth)}
        onExitToStore={() => navigate('/')}
      />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; hidden?: boolean }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'products', label: 'إدارة المنتجات', icon: Coffee },
    { id: 'categories', label: 'إدارة الأقسام', icon: FolderTree },
    { id: 'orders', label: 'إدارة الطلبات', icon: ShoppingCart },
    { id: 'offers', label: 'العروض والكوبونات', icon: Percent },
    { id: 'content', label: 'محتوى الموقع', icon: FileText },
    {
      id: 'settings',
      label: 'إعدادات المحمصة',
      icon: Settings,
      hidden: session.user.role === 'editor',
    },
    { id: 'users', label: 'المستخدمون والأمان', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1A100D] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-68 bg-[#1A100D] text-[#F2E7D5] flex flex-col shrink-0 no-print">
        <div className="p-5 border-b border-[#C49A52]/20">
          <p className="font-display-ar text-xl font-bold text-[#C49A52]">عز العرب | الإدارة</p>
          <p className="text-xs text-[#F2E7D5]/65 mt-0.5">
            {session.user.fullName} ·{' '}
            {session.user.role === 'super_admin'
              ? 'مدير عام'
              : session.user.role === 'manager'
                ? 'مدير تشغيل'
                : 'محرر'}
          </p>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto flex-1">
          {navItems
            .filter((i) => !i.hidden)
            .map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C49A52] text-[#1A100D]'
                      : 'text-[#F2E7D5]/80 hover:bg-[#2B1712] hover:text-[#C49A52]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>

        <div className="p-4 border-t border-[#C49A52]/20 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#2B1712] text-xs font-bold hover:text-[#C49A52] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>معاينة المتجر</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminSession(null)}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-red-400/30 text-red-300 text-xs font-bold hover:bg-red-950/50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 overflow-x-hidden">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'overview' && <AdminOverviewSection stats={stats} />}

          {activeTab === 'products' && (
            <AdminProductsSection
              products={products}
              categories={categories}
              token={session.token}
              onUpdated={(next) => {
                setProducts(next);
                refreshStorefront();
                loadAdminData(session);
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesSection
              categories={categories}
              token={session.token}
              onUpdated={(next) => {
                setCategories(next);
                refreshStorefront();
                loadAdminData(session);
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersSection
              orders={orders}
              token={session.token}
              onUpdated={(next) => {
                setOrders(next);
                loadAdminData(session);
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'offers' && (
            <AdminOffersSection
              coupons={coupons}
              banners={banners}
              categories={categories}
              products={products}
              token={session.token}
              onCouponsUpdated={setCoupons}
              onBannersUpdated={(next) => {
                setBanners(next);
                refreshStorefront();
              }}
              onProductsUpdated={(next) => {
                setProducts(next);
                refreshStorefront();
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'content' && siteContent && (
            <AdminContentSection
              initialContent={siteContent}
              token={session.token}
              onSaved={(next) => {
                setSiteContent(next);
                refreshStorefront();
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'settings' && settings && (
            <AdminSettingsSection
              initialSettings={settings}
              token={session.token}
              onSaved={(next) => {
                setSettings(next);
                refreshStorefront();
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'users' && (
            <AdminUsersSection
              users={users}
              currentUserId={session.user.id}
              currentUserRole={session.user.role}
              token={session.token}
              onUsersUpdated={setUsers}
              onNotify={showToast}
            />
          )}

          {!stats && activeTab !== 'overview' && (
            <div className="p-12 text-center text-sm text-[#2B1712]/60 flex flex-col items-center gap-2">
              <Package className="w-8 h-8 text-[#C49A52]" />
              <span>جاري تحميل البيانات...</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
