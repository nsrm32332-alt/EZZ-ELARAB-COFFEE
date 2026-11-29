import { Menu, ShieldCheck, ShoppingBag, User, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { CoffeeImage } from './CoffeeImage';

export function Navbar() {
  const {
    route,
    navigate,
    cartCount,
    setCartOpen,
    settings,
    content,
    customerSession,
    adminSession,
    isGuest,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { label: 'الرئيسية', path: '/' },
    { label: 'الأقسام', path: '/shop' },
    { label: 'العروض', path: '/offers' },
    { label: 'من نحن', path: '/about' },
    { label: 'تواصل معنا', path: '/contact' },
  ];

  const handleNav = (path: string) => {
    setMobileOpen(false);
    if (path === '/offers') {
      navigate('/shop?offers=1');
      return;
    }
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#1A100D]/95 backdrop-blur-md border-b border-[#C49A52]/20 text-[#F2E7D5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="flex items-center gap-3 text-right whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C49A52] rounded cursor-pointer"
        >
          {content?.logoUrl ? (
            <CoffeeImage
              src={content.logoUrl}
              alt={settings?.brandName || 'عز العرب'}
              className="w-10 h-10 rounded-full object-contain bg-[#FAF6EE] p-0.5 border border-[#C49A52]/60 shrink-0"
            />
          ) : null}
          <span className="font-display-ar text-xl sm:text-2xl font-bold tracking-wide text-[#F2E7D5]">
            {settings?.brandName || 'عز العرب'}
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {links.map((link) => {
            const isActive =
              link.path === '/'
                ? route === '/'
                : link.path === '/offers'
                  ? false
                  : route.startsWith(link.path);
            return (
              <button
                key={link.path}
                type="button"
                onClick={() => handleNav(link.path)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#C49A52] border-[#C49A52]'
                    : 'text-[#F2E7D5]/85 border-transparent hover:text-[#C49A52]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Login / Account + Cart */}
        <div className="flex items-center gap-2.5 shrink-0">
          {adminSession ? (
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C49A52]/40 text-[#C49A52] text-xs font-bold hover:bg-[#2B1712] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>لوحة الإدارة</span>
            </button>
          ) : customerSession ? (
            <button
              type="button"
              onClick={() => handleNav('/account')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#F2E7D5]/25 text-[#F2E7D5] text-xs font-bold hover:border-[#C49A52] hover:text-[#C49A52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>حسابي</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/login')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#F2E7D5]/25 text-[#F2E7D5] text-xs font-bold hover:border-[#C49A52] hover:text-[#C49A52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>{isGuest ? 'زائر (تبديل)' : 'تسجيل الدخول'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="سلة المشتريات"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C49A52] text-[#1A100D] text-sm font-bold hover:bg-[#D5AE68] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>السلة</span>
            <span className="tabular-nums font-mono text-xs bg-[#1A100D] text-[#F2E7D5] px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            className="md:hidden p-2 rounded-lg text-[#F2E7D5] hover:bg-[#2B1712] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#1A100D] border-t border-[#C49A52]/20 px-4 py-4 space-y-2">
          {links.map((link) => (
            <button
              key={link.path}
              type="button"
              onClick={() => handleNav(link.path)}
              className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#F2E7D5] hover:bg-[#2B1712] hover:text-[#C49A52] transition-colors"
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 border-t border-[#F2E7D5]/10">
            {adminSession ? (
              <button
                type="button"
                onClick={() => handleNav('/admin')}
                className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-bold text-[#C49A52]"
              >
                لوحة الإدارة
              </button>
            ) : customerSession ? (
              <button
                type="button"
                onClick={() => handleNav('/account')}
                className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-bold text-[#C49A52]"
              >
                حسابي وطلباتي ({customerSession.customer.fullName})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('/login')}
                className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-bold text-[#C49A52]"
              >
                تسجيل الدخول (عميل / إدارة)
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
