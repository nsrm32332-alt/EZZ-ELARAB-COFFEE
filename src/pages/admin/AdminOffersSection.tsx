import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CoffeeImage } from '../../components/CoffeeImage';
import type { Category, Coupon, Product, PromoBanner } from '../../types/store';
import { adminFetch } from './adminApi';
import { ImageUploader } from './ImageUploader';

interface AdminOffersSectionProps {
  coupons: Coupon[];
  banners: PromoBanner[];
  categories: Category[];
  products: Product[];
  token: string;
  onCouponsUpdated: (coupons: Coupon[]) => void;
  onBannersUpdated: (banners: PromoBanner[]) => void;
  onProductsUpdated: (products: Product[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminOffersSection({
  coupons,
  banners,
  categories,
  products,
  token,
  onCouponsUpdated,
  onBannersUpdated,
  onProductsUpdated,
  onNotify,
}: AdminOffersSectionProps) {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(200);
  const [expiresAt, setExpiresAt] = useState('2027-12-31');

  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bBadge, setBBadge] = useState('عرض خاص');
  const [bImage, setBImage] = useState('/src/assets/images/story_roasting_craft_1795874741860.jpg');
  const [bCategoryId, setBCategoryId] = useState<string>('');

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await adminFetch<Coupon[]>('/api/admin/coupons', token, {
        method: 'POST',
        body: JSON.stringify({ code, discountType, discountValue, minOrderAmount, expiresAt, isActive: true }),
      });
      onCouponsUpdated(data);
      setCode('');
      onNotify('تم إنشاء كود الخصم');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل إنشاء الكوبون', 'error');
    }
  };

  const toggleCoupon = async (c: Coupon) => {
    try {
      const data = await adminFetch<Coupon[]>(`/api/admin/coupons/${c.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !c.isActive }),
      });
      onCouponsUpdated(data);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحديث الكوبون', 'error');
    }
  };

  const deleteCoupon = async (id: number) => {
    try {
      const data = await adminFetch<Coupon[]>(`/api/admin/coupons/${id}`, token, { method: 'DELETE' });
      onCouponsUpdated(data);
      onNotify('تم حذف الكوبون');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الحذف', 'error');
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await adminFetch<PromoBanner[]>('/api/admin/banners', token, {
        method: 'POST',
        body: JSON.stringify({
          title: bTitle,
          subtitle: bSubtitle,
          discountBadge: bBadge,
          imageUrl: bImage,
          linkCategoryId: bCategoryId ? Number(bCategoryId) : null,
          isActive: true,
        }),
      });
      onBannersUpdated(data);
      setBTitle('');
      setBSubtitle('');
      onNotify('تمت إضافة بانر العرض');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل إضافة البانر', 'error');
    }
  };

  const toggleBanner = async (b: PromoBanner) => {
    try {
      const data = await adminFetch<PromoBanner[]>(`/api/admin/banners/${b.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !b.isActive }),
      });
      onBannersUpdated(data);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحديث البانر', 'error');
    }
  };

  const deleteBanner = async (id: number) => {
    try {
      const data = await adminFetch<PromoBanner[]>(`/api/admin/banners/${id}`, token, { method: 'DELETE' });
      onBannersUpdated(data);
      onNotify('تم حذف البانر');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الحذف', 'error');
    }
  };

  const discountedProducts = products.filter((p) => p.originalPrice && p.originalPrice > p.price);

  const removeProductDiscount = async (p: Product) => {
    try {
      const data = await adminFetch<{ products: Product[] }>(`/api/admin/products/${p.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ originalPrice: null }),
      });
      onProductsUpdated(data.products);
      onNotify('تم إزالة الخصم عن المنتج');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر التحديث', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Coupons */}
      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-5">
        <h2 className="text-lg font-bold text-[#1A100D]">كوبونات الخصم</h2>
        <form onSubmit={handleAddCoupon} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold mb-1">الكود</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="COFFEE20"
              dir="ltr"
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">النوع</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            >
              <option value="percent">نسبة مئوية %</option>
              <option value="fixed">مبلغ ثابت ج.م</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">قيمة الخصم</label>
            <input
              type="number"
              required
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">حد أدنى للطلب</label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">تاريخ الانتهاء</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 py-2.5 px-4 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#FAF6EE] text-[#2B1712]/70">
              <tr>
                <th className="py-2.5 px-3">الكود</th>
                <th className="py-2.5 px-3">الخصم</th>
                <th className="py-2.5 px-3">الحد الأدنى</th>
                <th className="py-2.5 px-3">الانتهاء</th>
                <th className="py-2.5 px-3">الاستخدام</th>
                <th className="py-2.5 px-3">الحالة</th>
                <th className="py-2.5 px-3">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B1712]/10">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 px-3 font-mono font-bold">{c.code}</td>
                  <td className="py-2.5 px-3 tabular-nums font-bold">
                    {c.discountValue} {c.discountType === 'percent' ? '%' : 'ج.م'}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">{c.minOrderAmount} ج.م</td>
                  <td className="py-2.5 px-3 font-mono">{c.expiresAt || 'غير محدد'}</td>
                  <td className="py-2.5 px-3 tabular-nums">{c.usageCount}</td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleCoupon(c)}
                      className={`px-2 py-0.5 rounded font-bold ${
                        c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {c.isActive ? 'مفعل' : 'معطل'}
                    </button>
                  </td>
                  <td className="py-2.5 px-3">
                    <button type="button" onClick={() => deleteCoupon(c.id)} className="text-red-700">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Promo Banners */}
      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-5">
        <h2 className="text-lg font-bold text-[#1A100D]">بانرات العروض في الصفحة الرئيسية</h2>
        <form onSubmit={handleAddBanner} className="space-y-4 border-b border-[#2B1712]/10 pb-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              placeholder="عنوان البانر"
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            />
            <input
              type="text"
              value={bSubtitle}
              onChange={(e) => setBSubtitle(e.target.value)}
              placeholder="وصف مختصر للعرض"
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={bBadge}
                onChange={(e) => setBBadge(e.target.value)}
                placeholder="شارة الخصم"
                className="flex-1 px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
              />
              <select
                value={bCategoryId}
                onChange={(e) => setBCategoryId(e.target.value)}
                className="px-2 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
              >
                <option value="">كل الأقسام</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ImageUploader label="صورة البانر" value={bImage} token={token} onChange={setBImage} />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
          >
            إضافة بانر عرض
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((b) => (
            <div key={b.id} className="flex items-center gap-3 p-3 rounded-xl border border-[#2B1712]/10 bg-[#FAF6EE]">
              <CoffeeImage src={b.imageUrl} alt={b.title} className="w-16 h-16 rounded-lg object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{b.title}</p>
                <p className="text-xs text-[#2B1712]/65 truncate">{b.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleBanner(b)}
                className={`px-2 py-1 rounded text-xs font-bold ${
                  b.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {b.isActive ? 'ظاهر' : 'مخفي'}
              </button>
              <button type="button" onClick={() => deleteBanner(b.id)} className="text-red-700 p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Discounted Products Overview */}
      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-3">
        <h3 className="text-base font-bold text-[#1A100D]">المنتجات المخفضة حاليًا ({discountedProducts.length})</h3>
        {discountedProducts.length === 0 ? (
          <p className="text-xs text-[#2B1712]/60">لا توجد منتجات بخصومات مفعلة حاليًا.</p>
        ) : (
          <div className="divide-y divide-[#2B1712]/10 text-xs">
            {discountedProducts.map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between">
                <span className="font-bold">{p.name}</span>
                <div className="flex items-center gap-4">
                  <span className="tabular-nums">
                    {p.price} ج.م <span className="line-through text-gray-400">{p.originalPrice}</span> ({p.discountPercent}٪)
                  </span>
                  <button
                    type="button"
                    onClick={() => removeProductDiscount(p)}
                    className="text-red-700 font-bold hover:underline"
                  >
                    إلغاء الخصم
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
