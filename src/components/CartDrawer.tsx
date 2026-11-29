import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types/store';
import { CoffeeImage } from './CoffeeImage';

const EGYPT_GOVERNORATES = [
  'الجيزة',
  'القاهرة',
  'القليوبية',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'المنوفية',
  'الغربية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
  'الوادي الجديد',
];

export function CartDrawer() {
  const {
    cart,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    checkoutOpen,
    setCheckoutOpen,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    settings,
    showToast,
    navigate,
    customerSession,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [governorate, setGovernorate] = useState('الجيزة');
  const [area, setArea] = useState('');
  const [addressDetails, setAddressDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmedOrder, setConfirmedOrder] = useState<{
    order: Order;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    if (customerSession?.customer) {
      setCustomerName((prev) => prev || customerSession.customer.fullName);
      setCustomerPhone((prev) => prev || customerSession.customer.phone);
      setGovernorate((prev) => prev || customerSession.customer.governorate || 'الجيزة');
      setArea((prev) => prev || customerSession.customer.area);
      setAddressDetails((prev) => prev || customerSession.customer.addressDetails);
    }
  }, [customerSession]);

  const discountAmount = appliedCoupon ? Math.min(cartSubtotal, appliedCoupon.discountAmount) : 0;
  const netAfterDiscount = Math.max(0, cartSubtotal - discountAmount);
  const freeThreshold = settings?.freeShippingThreshold ?? 800;
  const baseShipping = settings?.shippingCost ?? 50;
  const shippingCost =
    cart.length === 0 ? 0 : freeThreshold > 0 && netAfterDiscount >= freeThreshold ? 0 : baseShipping;
  const finalTotal = netAfterDiscount + shippingCost;
  const minOrder = settings?.minOrderAmount ?? 100;

  const freeShippingRemaining = useMemo(() => {
    if (freeThreshold <= 0 || netAfterDiscount >= freeThreshold) return 0;
    return freeThreshold - netAfterDiscount;
  }, [freeThreshold, netAfterDiscount]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponLoading(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      const data = await res.json();
      if (!data.valid) {
        setAppliedCoupon(null);
        showToast(data.message || 'كود الخصم غير صالح', 'error');
      } else {
        setAppliedCoupon({ code: data.coupon.code, discountAmount: data.discountAmount });
        showToast(data.message || 'تم تفعيل كود الخصم');
      }
    } catch {
      showToast('تعذر التحقق من كود الخصم', 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (cart.length === 0) {
      setFormError('سلة المشتريات فارغة.');
      return;
    }
    if (cartSubtotal < minOrder) {
      setFormError(`الحد الأدنى للطلب هو ${minOrder} ج.م.`);
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError('يرجى كتابة الاسم بالكامل.');
      return;
    }
    if (!/^(\+?20|0)?1[0125][0-9]{8}$/.test(customerPhone.replace(/\s+/g, ''))) {
      setFormError('يرجى إدخال رقم هاتف مصري صحيح (مثال: 01141603808).');
      return;
    }
    if (area.trim().length < 2 || addressDetails.trim().length < 5) {
      setFormError('يرجى كتابة المنطقة والعنوان بالتفصيل.');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerSession?.token) {
        headers.Authorization = `Bearer ${customerSession.token}`;
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          governorate,
          area: area.trim(),
          addressDetails: addressDetails.trim(),
          notes: notes.trim(),
          couponCode: appliedCoupon?.code ?? null,
          items: cart.map((item) => ({
            productId: item.productId,
            weightLabel: item.weightLabel,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'تعذر حفظ الطلب، يرجى التحقق من البيانات.');
        return;
      }

      // Saved to DB first! Now show confirmation and open WhatsApp safely
      setConfirmedOrder({ order: data.order, whatsappUrl: data.whatsappUrl });
      clearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setCheckoutOpen(false);
      setCartOpen(false);
      showToast(`تم تسجيل طلبك رقم ${data.order.orderNumber} بنجاح`);

      // Attempt opening WhatsApp in a new tab; user also has direct button in confirmation modal
      const win = window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        // Popup blocked in preview iframe — confirmation screen provides direct <a> link
      }
    } catch {
      setFormError('حدث خطأ في الاتصال بالخادم، يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Cart Slide-over Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#1A100D]/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setCartOpen(false)} />
          <aside className="relative z-10 w-full max-w-md bg-[#FAF6EE] text-[#1A100D] h-full flex flex-col shadow-2xl border-r border-[#2B1712]/15">
            <div className="p-5 bg-[#1A100D] text-[#F2E7D5] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#C49A52]" />
                <h2 className="text-lg font-bold">سلة المشتريات</h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="إغلاق السلة"
                className="p-1.5 rounded-lg hover:bg-[#2B1712] text-[#F2E7D5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <ShoppingBag className="w-12 h-12 mx-auto text-[#C49A52]/70" />
                  <p className="text-base font-semibold text-[#2B1712]">سلة المشتريات فارغة حاليًا</p>
                  <p className="text-sm text-[#2B1712]/65">
                    تصفح أجود خلطات البن المحوج والسادة والقهوة المختارة بعناية.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/shop');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors"
                  >
                    استكشف المنتجات
                  </button>
                </div>
              ) : (
                <>
                  {freeShippingRemaining > 0 && (
                    <div className="p-3 rounded-lg bg-[#F2E7D5] border border-[#C49A52]/30 text-xs text-[#2B1712]">
                      أضف منتجات بقيمة{' '}
                      <span className="font-bold tabular-nums">{freeShippingRemaining} ج.م</span> للحصول على شحن مجاني.
                    </div>
                  )}

                  {cart.map((item) => (
                    <div
                      key={`${item.productId}-${item.weightLabel}`}
                      className="flex gap-3.5 p-3.5 rounded-xl bg-white border border-[#2B1712]/10"
                    >
                      <CoffeeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-20 h-20 rounded-lg object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-[#1A100D] line-clamp-1">{item.name}</h3>
                            <p className="text-xs text-[#2B1712]/65 mt-0.5">{item.weightLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.productId, item.weightLabel)}
                            aria-label="حذف المنتج"
                            className="p-1 text-[#2B1712]/45 hover:text-red-700 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center border border-[#2B1712]/20 rounded-lg bg-[#FAF6EE]">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.productId, item.weightLabel, item.quantity - 1)
                              }
                              aria-label="تقليل الكمية"
                              className="p-1.5 hover:text-[#C49A52]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(item.productId, item.weightLabel, item.quantity + 1)
                              }
                              aria-label="زيادة الكمية"
                              className="p-1.5 hover:text-[#C49A52]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-extrabold text-[#1A100D] tabular-nums">
                            {item.unitPrice * item.quantity} ج.م
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Coupon Box */}
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-[#2B1712] mb-1.5">كود الخصم</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-4 h-4 text-[#2B1712]/45 absolute right-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="مثال: EZZ10"
                          className="w-full pr-9 pl-3 py-2 text-sm bg-white border border-[#2B1712]/20 rounded-lg focus:outline-none focus:border-[#C49A52]"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={couponLoading}
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0"
                      >
                        {couponLoading ? 'جاري التحقق...' : 'تطبيق'}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 bg-white border-t border-[#2B1712]/15 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#2B1712]/75">
                    <span>المجموع الفرعي</span>
                    <span className="tabular-nums font-semibold">{cartSubtotal} ج.م</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>الخصم ({appliedCoupon?.code})</span>
                      <span className="tabular-nums">-{discountAmount} ج.م</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#2B1712]/75">
                    <span>تكلفة الشحن</span>
                    <span className="tabular-nums font-semibold">
                      {shippingCost === 0 ? 'مجاني' : `${shippingCost} ج.م`}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#1A100D] pt-2 border-t border-[#2B1712]/10">
                    <span>إجمالي الفاتورة</span>
                    <span className="tabular-nums">{finalTotal} ج.م</span>
                  </div>
                </div>

                {cartSubtotal < minOrder && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    الحد الأدنى لإتمام الطلب هو {minOrder} ج.م.
                  </p>
                )}

                <button
                  type="button"
                  disabled={cartSubtotal < minOrder}
                  onClick={() => {
                    setCartOpen(false);
                    setCheckoutOpen(true);
                  }}
                  className="w-full py-3 rounded-lg bg-[#C49A52] text-[#1A100D] font-extrabold text-sm hover:bg-[#D5AE68] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  إتمام الطلب
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A100D]/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[#FAF6EE] text-[#1A100D] w-full max-w-lg rounded-2xl border border-[#C49A52]/30 shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 bg-[#1A100D] text-[#F2E7D5] flex items-center justify-between">
              <h2 className="text-lg font-bold">بيانات توصيل الطلب</h2>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="إغلاق نموذج الطلب"
                className="p-1.5 rounded-lg hover:bg-[#2B1712]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="p-6 space-y-4">
              {!customerSession && (
                <div className="p-3 rounded-lg bg-[#F2E7D5] border border-[#C49A52]/30 flex items-center justify-between text-xs">
                  <span>تطلب الآن كزائر بدون تسجيل — أو سجّل الدخول لحفظ بياناتك.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false);
                      navigate('/login?tab=customer');
                    }}
                    className="font-bold text-[#1A100D] underline shrink-0 mr-2 cursor-pointer"
                  >
                    دخول كعميل
                  </button>
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1.5">الاسم بالكامل *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="الاسم ثلاثي"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#2B1712]/20 text-sm focus:outline-none focus:border-[#C49A52]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1.5">رقم الهاتف (واتساب) *</label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01141603808"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#2B1712]/20 text-sm text-right focus:outline-none focus:border-[#C49A52]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1.5">المحافظة *</label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#2B1712]/20 text-sm focus:outline-none focus:border-[#C49A52]"
                  >
                    {EGYPT_GOVERNORATES.map((gov) => (
                      <option key={gov} value={gov}>
                        {gov}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">المنطقة / المركز *</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="مثال: المنصورية / المهندسين / مدينة نصر"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#2B1712]/20 text-sm focus:outline-none focus:border-[#C49A52]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">العنوان بالتفصيل *</label>
                <input
                  type="text"
                  required
                  value={addressDetails}
                  onChange={(e) => setAddressDetails(e.target.value)}
                  placeholder="اسم الشارع، رقم العقار، الدور، علامة مميزة"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#2B1712]/20 text-sm focus:outline-none focus:border-[#C49A52]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">ملاحظات إضافية (اختياري)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: درجة الطحن المطلوبة أو ميعاد التوصيل المناسب"
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm focus:outline-none focus:border-[#C49A52]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#F2E7D5] border border-[#C49A52]/30 flex items-center justify-between text-sm font-bold">
                <span>الإجمالي المستحق عند الاستلام</span>
                <span className="text-lg font-extrabold tabular-nums text-[#1A100D]">{finalTotal} ج.م</span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] font-bold text-sm hover:bg-[#C49A52] hover:text-[#1A100D] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'جاري حفظ الطلب...' : 'تأكيد الطلب وإرساله عبر واتساب'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Order Saved & WhatsApp Redirect Confirmation Modal */}
      {confirmedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A100D]/75 backdrop-blur-xs">
          <div className="bg-[#FAF6EE] text-[#1A100D] w-full max-w-md rounded-2xl border border-[#C49A52]/40 shadow-2xl p-6 space-y-5 text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#1A100D]">تم تسجيل طلبك في النظام بنجاح</h2>
              <p className="text-sm text-[#2B1712]/75 mt-1">
                رقم الطلب:{' '}
                <span className="font-mono font-bold text-[#1A100D]">{confirmedOrder.order.orderNumber}</span>
              </p>
              <p className="text-xs text-[#2B1712]/65 mt-1">
                الحالة الحالية: <span className="font-bold text-[#A67E38]">جديد (بانتظار تأكيد واتساب)</span>
              </p>
            </div>

            <div className="bg-white rounded-xl border border-[#2B1712]/10 p-4 text-right text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#2B1712]/65">العميل:</span>
                <span className="font-bold">{confirmedOrder.order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#2B1712]/65">العنوان:</span>
                <span className="font-semibold">
                  {confirmedOrder.order.governorate} - {confirmedOrder.order.area}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#2B1712]/10">
                <span className="text-[#2B1712]/65">الإجمالي:</span>
                <span className="font-extrabold tabular-nums text-sm">
                  {confirmedOrder.order.total} ج.م
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <a
                href={confirmedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                <span>إرسال تفاصيل الطلب على واتساب الآن</span>
              </a>

              <button
                type="button"
                onClick={() => setConfirmedOrder(null)}
                className="w-full py-2.5 rounded-lg border border-[#2B1712]/20 text-xs font-bold text-[#2B1712] hover:bg-[#F2E7D5] transition-colors"
              >
                متابعة التسوق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
