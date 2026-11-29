import { CartDrawer } from './components/CartDrawer';
import { FloatingActions } from './components/FloatingActions';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { StoreProvider, useStore } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ContactPage } from './pages/ContactPage';
import { CustomerAccountPage } from './pages/CustomerAccountPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function AppRouter() {
  const { route, navigate } = useStore();

  if (route.startsWith('/admin')) {
    return (
      <>
        <AdminDashboard />
        <FloatingActions />
      </>
    );
  }

  let page = <HomePage />;
  if (route === '/shop' || route === '/categories') {
    page = <ShopPage />;
  } else if (route === '/about') {
    page = <AboutPage />;
  } else if (route === '/contact') {
    page = <ContactPage />;
  } else if (route === '/login') {
    page = <LoginPage />;
  } else if (route === '/account') {
    page = <CustomerAccountPage />;
  } else if (route.startsWith('/product/')) {
    const slug = route.replace('/product/', '');
    page = <ProductDetailPage slug={slug} />;
  } else if (route !== '/') {
    page = (
      <div className="max-w-xl mx-auto px-4 py-28 text-center space-y-4">
        <p className="font-mono text-4xl font-bold text-[#C49A52]">404</p>
        <h1 className="font-display-ar text-3xl font-bold text-[#1A100D]">الصفحة غير موجودة</h1>
        <p className="text-sm text-[#2B1712]/70">الرابط الذي تبحث عنه غير متاح، يمكنك العودة للصفحة الرئيسية أو الأقسام.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-6 py-3 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold"
        >
          العودة للرئيسية
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE] text-[#1A100D]">
      <Navbar />
      <main className="flex-1">{page}</main>
      <Footer />
      <CartDrawer />
      <FloatingActions />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
