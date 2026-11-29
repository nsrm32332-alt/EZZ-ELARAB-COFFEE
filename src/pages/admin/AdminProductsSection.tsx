import React, { useState } from 'react';
import { Edit2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { CoffeeImage } from '../../components/CoffeeImage';
import type { Category, Product, ProductWeightOption } from '../../types/store';
import { adminFetch, uploadImageFile } from './adminApi';
import { ImageUploader } from './ImageUploader';

interface AdminProductsSectionProps {
  products: Product[];
  categories: Category[];
  token: string;
  onUpdated: (products: Product[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminProductsSection({
  products,
  categories,
  token,
  onUpdated,
  onNotify,
}: AdminProductsSectionProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(200);
  const [originalPrice, setOriginalPrice] = useState<string>('');
  const [weight, setWeight] = useState('250 جرام');
  const [weights, setWeights] = useState<ProductWeightOption[]>([
    { label: '100 جرام', price: 90, originalPrice: null },
    { label: '250 جرام', price: 200, originalPrice: null },
    { label: '500 جرام', price: 380, originalPrice: null },
    { label: '1 كيلو', price: 740, originalPrice: null },
  ]);
  const [beanType, setBeanType] = useState('أرابيكا مختارة');
  const [roastLevel, setRoastLevel] = useState('وسط');
  const [roastingNotes, setRoastingNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/product_spiced_turkish_1795874739994.jpg');
  const [gallery, setGallery] = useState<string[]>([]);
  const [stockQty, setStockQty] = useState(50);
  const [sortOrder, setSortOrder] = useState(1);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isBestseller, setIsBestseller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName('');
    setCategoryId(categories[0]?.id ?? 1);
    setDescription('');
    setPrice(200);
    setOriginalPrice('');
    setWeight('250 جرام');
    setWeights([
      { label: '100 جرام', price: 90, originalPrice: null },
      { label: '250 جرام', price: 200, originalPrice: null },
      { label: '500 جرام', price: 380, originalPrice: null },
      { label: '1 كيلو', price: 740, originalPrice: null },
    ]);
    setBeanType('أرابيكا برازيلي وكولومبي');
    setRoastLevel('وسط');
    setRoastingNotes('');
    setImageUrl('/src/assets/images/product_spiced_turkish_1795874739994.jpg');
    setGallery([]);
    setStockQty(50);
    setSortOrder(products.length + 1);
    setIsAvailable(true);
    setIsBestseller(false);
    setIsFeatured(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setCategoryId(p.categoryId);
    setDescription(p.description);
    setPrice(p.price);
    setOriginalPrice(p.originalPrice ? String(p.originalPrice) : '');
    setWeight(p.weight);
    setWeights(p.weights.length ? p.weights : [{ label: p.weight, price: p.price, originalPrice: p.originalPrice }]);
    setBeanType(p.beanType);
    setRoastLevel(p.roastLevel);
    setRoastingNotes(p.roastingNotes);
    setImageUrl(p.imageUrl);
    setGallery(p.gallery);
    setStockQty(p.stockQty);
    setSortOrder(p.sortOrder);
    setIsAvailable(p.isAvailable);
    setIsBestseller(p.isBestseller);
    setIsFeatured(p.isFeatured);
    setIsActive(p.isActive);
    setModalOpen(true);
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        const url = await uploadImageFile(file, token);
        setGallery((prev) => [...prev, url]);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'فشل رفع إحدى الصور', 'error');
      }
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanGallery = gallery.length > 0 ? gallery : [imageUrl];
      if (!cleanGallery.includes(imageUrl)) {
        cleanGallery.unshift(imageUrl);
      }
      const payload = {
        categoryId,
        name,
        description,
        price: Number(price),
        originalPrice: originalPrice.trim() ? Number(originalPrice) : null,
        weight,
        weights,
        beanType,
        roastLevel,
        roastingNotes,
        imageUrl,
        gallery: cleanGallery,
        stockQty: Number(stockQty),
        sortOrder: Number(sortOrder),
        isAvailable,
        isBestseller,
        isFeatured,
        isActive,
      };
      const data = editing
        ? await adminFetch<{ products: Product[] }>(`/api/admin/products/${editing.id}`, token, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await adminFetch<{ products: Product[] }>('/api/admin/products', token, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onUpdated(data.products);
      onNotify(editing ? 'تم تحديث المنتج بنجاح' : 'تمت إضافة المنتج بنجاح');
      setModalOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ المنتج', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    try {
      const data = await adminFetch<{ products: Product[] }>(`/api/admin/products/${p.id}`, token, {
        method: 'DELETE',
      });
      onUpdated(data.products);
      onNotify(`تم حذف "${p.name}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر حذف المنتج', 'error');
    }
  };

  const quickToggle = async (p: Product, field: 'isActive' | 'isBestseller' | 'isFeatured') => {
    try {
      const data = await adminFetch<{ products: Product[] }>(`/api/admin/products/${p.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ [field]: !p[field] }),
      });
      onUpdated(data.products);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر التحديث', 'error');
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.categoryName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1A100D]">إدارة المنتجات والخلطات</h2>
          <p className="text-xs text-[#2B1712]/65">تحكم كامل في الأسعار، الأوزان، المخزون، الصور، والخصومات.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#2B1712]/45 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في المنتجات..."
              className="pr-9 pl-3 py-2 rounded-lg bg-white border border-[#2B1712]/15 text-xs w-56"
            />
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة منتج</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#2B1712]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#FAF6EE] text-xs text-[#2B1712]/70">
              <tr>
                <th className="py-3 px-4">المنتج</th>
                <th className="py-3 px-4">القسم</th>
                <th className="py-3 px-4">السعر</th>
                <th className="py-3 px-4">المخزون</th>
                <th className="py-3 px-4">الأكثر مبيعًا</th>
                <th className="py-3 px-4">الظهور</th>
                <th className="py-3 px-4">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B1712]/10">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FAF6EE]/50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <CoffeeImage src={p.imageUrl} alt={p.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                      <div>
                        <p className="font-bold text-[#1A100D]">{p.name}</p>
                        <p className="text-xs text-[#2B1712]/60">
                          {p.weight} ·{' '}
                          {p.roastLevel === 'مشروب بارد'
                            ? 'مشروب بارد'
                            : p.roastLevel === 'تحميص مكسرات'
                              ? 'مكسرات محمصة'
                              : `تحميص ${p.roastLevel}`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold">{p.categoryName}</td>
                  <td className="py-3 px-4 tabular-nums">
                    <span className="font-bold">{p.price} ج.م</span>
                    {p.originalPrice && (
                      <span className="block text-[11px] text-[#2B1712]/45 line-through">{p.originalPrice} ج.م</span>
                    )}
                  </td>
                  <td className="py-3 px-4 tabular-nums font-bold">{p.stockQty}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'isBestseller')}
                      className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                        p.isBestseller ? 'bg-[#C49A52]/25 text-[#1A100D]' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {p.isBestseller ? 'نعم' : 'لا'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, 'isActive')}
                      className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                        p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {p.isActive ? 'ظاهر' : 'مخفي'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label="تعديل المنتج"
                        className="p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#C49A52]/20"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        aria-label="حذف المنتج"
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A100D]/70 overflow-y-auto">
          <div className="bg-[#FAF6EE] w-full max-w-2xl rounded-2xl border border-[#C49A52]/30 shadow-2xl my-8 overflow-hidden">
            <div className="px-6 py-4 bg-[#1A100D] text-[#F2E7D5] flex items-center justify-between">
              <h3 className="font-bold">{editing ? 'تعديل المنتج' : 'إضافة منتج جديد'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">اسم المنتج *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">القسم *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">الوصف التفصيلي</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">السعر الحالي (ج.م) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">السعر قبل الخصم</label>
                  <input
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder="اختياري"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">الوزن الافتراضي</label>
                  <input
                    type="text"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">المخزون</label>
                  <input
                    type="number"
                    min={0}
                    value={stockQty}
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
              </div>

              {/* Weight Options */}
              <div className="p-3.5 rounded-xl bg-white border border-[#2B1712]/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">خيارات الأوزان والأسعار</span>
                  <button
                    type="button"
                    onClick={() => setWeights((prev) => [...prev, { label: '500 جرام', price: price * 2 }])}
                    className="text-xs font-bold text-[#A67E38]"
                  >
                    + إضافة وزن
                  </button>
                </div>
                {weights.map((w, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={w.label}
                      onChange={(e) =>
                        setWeights((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                      }
                      placeholder="الوزن"
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
                    />
                    <input
                      type="number"
                      value={w.price}
                      onChange={(e) =>
                        setWeights((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x))
                        )
                      }
                      placeholder="السعر"
                      className="w-24 px-2.5 py-1.5 rounded bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setWeights((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-700 text-xs font-bold px-2"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">نوع البن</label>
                  <input
                    type="text"
                    value={beanType}
                    onChange={(e) => setBeanType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">درجة التحميص</label>
                  <select
                    value={roastLevel}
                    onChange={(e) => setRoastLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  >
                    <option value="فاتح">فاتح</option>
                    <option value="وسط">وسط</option>
                    <option value="غامق">غامق</option>
                    <option value="متنوع">متنوع</option>
                    <option value="مشروب بارد">مشروب بارد (سموزي)</option>
                    <option value="تحميص مكسرات">مكسرات محمصة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">الترتيب</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">تفاصيل التحميص والإيحاءات</label>
                <input
                  type="text"
                  value={roastingNotes}
                  onChange={(e) => setRoastingNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                />
              </div>

              <ImageUploader label="الصورة الرئيسية للمنتج" value={imageUrl} token={token} onChange={setImageUrl} />

              {/* Additional Gallery */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold">صور إضافية للمنتج</label>
                  <label className="inline-flex items-center gap-1 text-xs font-bold text-[#A67E38] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>إضافة صور من الجهاز</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleGalleryUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {gallery.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {gallery.map((g, i) => (
                      <div key={i} className="relative">
                        <CoffeeImage src={g} alt={`صورة ${i + 1}`} className="w-14 h-14 rounded-lg object-cover" />
                        <button
                          type="button"
                          onClick={() => setGallery((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-red-700 text-white text-[10px] flex items-center justify-center"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-5 pt-2 text-xs font-bold">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-[#C49A52]"
                  />
                  <span>متوفر للبيع</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isBestseller}
                    onChange={(e) => setIsBestseller(e.target.checked)}
                    className="accent-[#C49A52]"
                  />
                  <span>الأكثر مبيعًا</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[#C49A52]"
                  />
                  <span>منتج مميز</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#C49A52]"
                  />
                  <span>ظاهر في المتجر</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#2B1712]/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#2B1712]/20 text-xs font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ المنتج'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
