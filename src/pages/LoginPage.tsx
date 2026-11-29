import React, { useEffect, useState } from 'react';
import { Coffee, Search, ShieldCheck, User, UserPlus } from 'lucide-react';
import { CoffeeImage } from '../components/CoffeeImage';
import { useStore } from '../context/StoreContext';

type LoginTab = 'guest' | 'customer' | 'admin';
type CustomerMode = 'login' | 'register';

const STATUS_LABELS: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  preparing: 'قيد التجهيز',
  shipped: 'تم الشحن',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export function LoginPage() {
  const { navigate, content, setCustomerSession, setAdminSession, enterAsGuest, exitGuest, showToast } =
    useStore();
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab');
  const initialTab: LoginTab =
    tabParam === 'admin' ? 'admin' : tabParam === 'customer' ? 'customer' : 'guest';

  const [tab, setTab] = useState<LoginTab>(initialTab);
  const [customerMode, setCustomerMode] = useState<CustomerMode>('login');

  // Guest order track fields
  const [trackOrderNumber, setTrackOrderNumber] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackResult, setTrackResult] = useState<{
    orderNumber: string;
    status: string;
    total: number;
    itemsCount: number;
    createdAt: string;
  } | null>(null);

  // Customer fields
  const [custIdentifier, setCustIdentifier] = useState('');
  const [custPassword, setCustPassword] = useState('');
  const [custFullName, setCustFullName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custArea, setCustArea] = useState('');
  const [custAddress, setCustAddress] = useState('');

  // Admin fields
  const [hasAdmin, setHasAdmin] = useState(true);
  const [adminStatusLoading, setAdminStatusLoading] = useState(true);
  const [adminIdentifier, setAdminIdentifier] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d: { hasAdmin: boolean }) => setHasAdmin(d.hasAdmin))
      .catch(() => setHasAdmin(true))
      .finally(() => setAdminStatusLoading(false));
  }, []);

  const handleGuestEnter = () => {
    enterAsGuest();
    navigate('/shop');
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTrackResult(null);
    setTrackLoading(true);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: trackOrderNumber, customerPhone: trackPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر العثور على الطلب');
        return;
      }
      setTrackResult(data);
    } catch {
      setError('حدث خطأ أثناء البحث عن الطلب');
    } finally {
      setTrackLoading(false);
    }
  };

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint =
        customerMode === 'login' ? '/api/customer/auth/login' : '/api/customer/auth/register';
      const body =
        customerMode === 'login'
          ? { identifier: custIdentifier, password: custPassword }
          : {
              fullName: custFullName,
              phone: custPhone,
              email: custEmail,
              area: custArea,
              addressDetails: custAddress,
              password: custPassword,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر تسجيل الدخول');
        return;
      }

      exitGuest();
      setCustomerSession({ token: data.token, customer: data.customer });
      showToast(`أهلاً بك يا ${data.customer.fullName}`);
      navigate('/account');
    } catch {
      setError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = hasAdmin ? '/api/admin/auth/login' : '/api/admin/auth/setup';
      const body = hasAdmin
        ? { identifier: adminIdentifier, password: adminPassword }
        : {
            username: adminIdentifier,
            email: adminEmail,
            fullName: adminFullName,
            password: adminPassword,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'بيانات الدخول غير صحيحة');
        return;
      }

      exitGuest();
      setAdminSession({ token: data.token, user: data.user });
      showToast('تم تسجيل الدخول إلى لوحة الإدارة بنجاح');
      navigate('/admin');
    } catch {
      setError('حدث خطأ في الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-14">
      <div className="bg-white rounded-2xl border border-[#2B1712]/15 shadow-xl overflow-hidden">
        <div className="bg-[#1A100D] text-[#F2E7D5] p-6 text-center space-y-2">
          {content?.logoUrl ? (
            <CoffeeImage
              src={content.logoUrl}
              alt="شعار عز العرب"
              className="w-16 h-16 mx-auto rounded-full object-contain bg-[#FAF6EE] p-1 border border-[#C49A52]/60"
            />
          ) : null}
          <h1 className="font-display-ar text-3xl font-bold text-[#C49A52]">تسجيل الدخول</h1>
          <p className="text-xs text-[#F2E7D5]/75">
            ادخل فورًا كزائر بدون تسجيل، أو سجّل الدخول كعميل أو كإدارة
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 bg-[#F2E7D5]/60 p-1.5 gap-1.5 border-b border-[#2B1712]/10">
          <button
            type="button"
            onClick={() => {
              setTab('guest');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'guest'
                ? 'bg-[#1A100D] text-[#C49A52] shadow-sm'
                : 'text-[#2B1712]/75 hover:text-[#1A100D]'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>دخول كزائر</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('customer');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'customer'
                ? 'bg-[#1A100D] text-[#C49A52] shadow-sm'
                : 'text-[#2B1712]/75 hover:text-[#1A100D]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>دخول كعميل</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('admin');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              tab === 'admin'
                ? 'bg-[#1A100D] text-[#C49A52] shadow-sm'
                : 'text-[#2B1712]/75 hover:text-[#1A100D]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>دخول كإدارة</span>
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
              {error}
            </div>
          )}

          {tab === 'guest' ? (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-[#FAF6EE] border border-[#C49A52]/30 text-center space-y-3">
                <h2 className="text-lg font-bold text-[#1A100D]">تسوق فورًا بدون إنشاء حساب</h2>
                <p className="text-xs text-[#2B1712]/75 leading-relaxed">
                  يمكنك الدخول كزائر لتصفح جميع خلطات عز العرب، إضافة المنتجات إلى السلة، وإرسال طلبك مباشرة عبر واتساب بدون كلمة مرور.
                </p>
                <button
                  type="button"
                  onClick={handleGuestEnter}
                  className="w-full py-3.5 rounded-lg bg-[#C49A52] text-[#1A100D] font-extrabold text-sm hover:bg-[#D5AE68] transition-colors cursor-pointer"
                >
                  المتابعة كزائر والتسوق الآن
                </button>
              </div>

              <div className="pt-4 border-t border-[#2B1712]/10 space-y-3">
                <h3 className="text-sm font-bold text-[#1A100D] flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#A67E38]" />
                  <span>تتبع حالة طلب سابق (للزوار)</span>
                </h3>
                <form onSubmit={handleTrackOrder} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={trackOrderNumber}
                    onChange={(e) => setTrackOrderNumber(e.target.value)}
                    placeholder="رقم الطلب (EZZ-...)"
                    className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs text-left"
                  />
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={trackPhone}
                    onChange={(e) => setTrackPhone(e.target.value)}
                    placeholder="رقم الهاتف"
                    className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs text-left"
                  />
                  <button
                    type="submit"
                    disabled={trackLoading}
                    className="py-2 px-4 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] cursor-pointer"
                  >
                    {trackLoading ? 'جاري البحث...' : 'استعلام'}
                  </button>
                </form>

                {trackResult && (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1 text-emerald-950">
                    <div className="flex justify-between font-bold">
                      <span>رقم الطلب: {trackResult.orderNumber}</span>
                      <span>الحالة: {STATUS_LABELS[trackResult.status] || trackResult.status}</span>
                    </div>
                    <div className="flex justify-between text-emerald-800">
                      <span>عدد القطع: {trackResult.itemsCount}</span>
                      <span className="tabular-nums font-bold">الإجمالي: {trackResult.total} ج.م</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'customer' ? (
            <>
              <div className="flex items-center justify-center gap-2 border-b border-[#2B1712]/10 pb-4">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('login');
                    setError(null);
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    customerMode === 'login'
                      ? 'bg-[#C49A52] text-[#1A100D]'
                      : 'bg-[#FAF6EE] text-[#2B1712]/70'
                  }`}
                >
                  لدي حساب بالفعل
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('register');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    customerMode === 'register'
                      ? 'bg-[#C49A52] text-[#1A100D]'
                      : 'bg-[#FAF6EE] text-[#2B1712]/70'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إنشاء حساب عميل جديد</span>
                </button>
              </div>

              <form onSubmit={handleCustomerSubmit} className="space-y-4">
                {customerMode === 'login' ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">رقم الهاتف أو البريد الإلكتروني</label>
                      <input
                        type="text"
                        required
                        dir="ltr"
                        value={custIdentifier}
                        onChange={(e) => setCustIdentifier(e.target.value)}
                        placeholder="01141603808"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">كلمة المرور</label>
                      <input
                        type="password"
                        required
                        dir="ltr"
                        value={custPassword}
                        onChange={(e) => setCustPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">الاسم بالكامل *</label>
                      <input
                        type="text"
                        required
                        value={custFullName}
                        onChange={(e) => setCustFullName(e.target.value)}
                        placeholder="الاسم ثلاثي"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1.5">رقم الهاتف *</label>
                        <input
                          type="tel"
                          required
                          dir="ltr"
                          value={custPhone}
                          onChange={(e) => setCustPhone(e.target.value)}
                          placeholder="01141603808"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">البريد الإلكتروني (اختياري)</label>
                        <input
                          type="email"
                          dir="ltr"
                          value={custEmail}
                          onChange={(e) => setCustEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1.5">المنطقة (اختياري)</label>
                        <input
                          type="text"
                          value={custArea}
                          onChange={(e) => setCustArea(e.target.value)}
                          placeholder="مثال: المنصورية"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">العنوان التفصيلي (اختياري)</label>
                        <input
                          type="text"
                          value={custAddress}
                          onChange={(e) => setCustAddress(e.target.value)}
                          placeholder="الشارع والعقار"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">كلمة المرور (٦ أحرف على الأقل) *</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        dir="ltr"
                        value={custPassword}
                        onChange={(e) => setCustPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-lg bg-[#2B1712] text-[#F2E7D5] font-bold text-sm hover:bg-[#C49A52] hover:text-[#1A100D] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'جاري التنفيذ...'
                    : customerMode === 'login'
                      ? 'تسجيل الدخول كعميل'
                      : 'إنشاء الحساب والدخول'}
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              {adminStatusLoading ? (
                <p className="text-center text-xs text-[#2B1712]/60 py-6">جاري التحقق من حالة الإدارة...</p>
              ) : (
                <>
                  <p className="text-xs text-[#2B1712]/70 bg-[#FAF6EE] p-3 rounded-lg border border-[#2B1712]/10">
                    {hasAdmin
                      ? 'سجّل الدخول بحساب الإدارة للوصول إلى لوحة التحكم والمنتجات والطلبات.'
                      : 'لم يتم إنشاء حساب المدير الرئيسي بعد — أنشئ حساب الإدارة الأول الآن.'}
                  </p>

                  {!hasAdmin && (
                    <>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">الاسم بالكامل</label>
                        <input
                          type="text"
                          required
                          value={adminFullName}
                          onChange={(e) => setAdminFullName(e.target.value)}
                          placeholder="المدير العام"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1.5">البريد الإلكتروني</label>
                        <input
                          type="email"
                          required
                          dir="ltr"
                          value={adminEmail}
                          onChange={(e) => setAdminEmail(e.target.value)}
                          placeholder="admin@ezzelarab.coffee"
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-bold mb-1.5">
                      {hasAdmin ? 'اسم المستخدم أو البريد الإلكتروني' : 'اسم المستخدم (بالإنجليزية)'}
                    </label>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={adminIdentifier}
                      onChange={(e) => setAdminIdentifier(e.target.value)}
                      placeholder="admin"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5">كلمة المرور</label>
                    <input
                      type="password"
                      required
                      minLength={hasAdmin ? 1 : 8}
                      dir="ltr"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-lg bg-[#C49A52] text-[#1A100D] font-extrabold text-sm hover:bg-[#D5AE68] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting
                      ? 'جاري الدخول...'
                      : hasAdmin
                        ? 'دخول إلى لوحة الإدارة'
                        : 'إنشاء حساب المدير والدخول'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
