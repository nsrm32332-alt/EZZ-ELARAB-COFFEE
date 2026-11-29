import React, { useEffect, useState } from 'react';
import { LogOut, Package, Save, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order, OrderStatus } from '../types/store';

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  preparing: 'قيد التجهيز',
  shipped: 'تم الشحن',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export function CustomerAccountPage() {
  const { customerSession, setCustomerSession, logoutCustomer, navigate, showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState(customerSession?.customer.fullName || '');
  const [governorate, setGovernorate] = useState(customerSession?.customer.governorate || 'الجيزة');
  const [area, setArea] = useState(customerSession?.customer.area || '');
  const [addressDetails, setAddressDetails] = useState(customerSession?.customer.addressDetails || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!customerSession) {
      navigate('/login');
      return;
    }
    setLoading(true);
    fetch('/api/customer/auth/me', {
      headers: { Authorization: `Bearer ${customerSession.token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.orders) setOrders(data.orders);
        if (data.customer) {
          setFullName(data.customer.fullName);
          setGovernorate(data.customer.governorate);
          setArea(data.customer.area);
          setAddressDetails(data.customer.addressDetails);
        }
      })
      .finally(() => setLoading(false));
  }, [customerSession, navigate]);

  if (!customerSession) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/customer/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerSession.token}`,
        },
        body: JSON.stringify({ fullName, governorate, area, addressDetails }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل تحديث البيانات');
      setCustomerSession({ ...customerSession, customer: data.customer });
      showToast('تم حفظ بيانات التوصيل بنجاح');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر الحفظ', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2B1712]/10 pb-6">
        <div>
          <h1 className="font-display-ar text-3xl font-bold text-[#1A100D]">
            مرحبًا، {customerSession.customer.fullName}
          </h1>
          <p className="text-xs text-[#2B1712]/65 mt-1 font-mono" dir="ltr">
            {customerSession.customer.phone}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C49A52] text-[#1A100D] text-xs font-bold cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>تسوق الآن</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logoutCustomer();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-300 text-red-700 text-xs font-bold hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Saved Profile & Address */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-[#2B1712]/10 space-y-4 h-fit">
          <h2 className="text-lg font-bold text-[#1A100D]">بياناتي وعنوان التوصيل</h2>
          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">الاسم بالكامل</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">المحافظة</label>
              <input
                type="text"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">المنطقة</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">العنوان بالتفصيل</label>
              <input
                type="text"
                value={addressDetails}
                onChange={(e) => setAddressDetails(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ البيانات'}</span>
            </button>
          </form>
        </div>

        {/* Customer Order History */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-[#2B1712]/10 space-y-4">
          <h2 className="text-lg font-bold text-[#1A100D]">طلباتي السابقة ({orders.length})</h2>
          {loading ? (
            <div className="h-32 rounded-xl bg-[#FAF6EE] animate-pulse" />
          ) : orders.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Package className="w-10 h-10 mx-auto text-[#C49A52]/70" />
              <p className="text-sm text-[#2B1712]/70">لم تقم بأي طلبات بعد.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => (
                <div key={ord.id} className="p-4 rounded-xl bg-[#FAF6EE] border border-[#2B1712]/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#1A100D]">{ord.orderNumber}</span>
                    <span className="text-xs font-bold text-[#A67E38]">
                      {STATUS_LABELS[ord.status] || ord.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#2B1712]/75 space-y-1">
                    {ord.items.map((item, i) => (
                      <div key={i} className="flex justify-between">
                        <span>
                          {item.productName} ({item.weightLabel}) × {item.quantity}
                        </span>
                        <span className="tabular-nums font-semibold">{item.lineTotal} ج.م</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[#2B1712]/10 flex items-center justify-between text-xs">
                    <span className="text-[#2B1712]/60">{ord.createdAt}</span>
                    <span className="font-extrabold text-sm tabular-nums">{ord.total} ج.م</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
