import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, X } from 'lucide-react';
import { CoffeeImage } from '../../components/CoffeeImage';
import type { Category } from '../../types/store';
import { adminFetch } from './adminApi';
import { ImageUploader } from './ImageUploader';

interface AdminCategoriesSectionProps {
  categories: Category[];
  token: string;
  onUpdated: (categories: Category[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminCategoriesSection({
  categories,
  token,
  onUpdated,
  onNotify,
}: AdminCategoriesSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setImageUrl('/src/assets/images/product_spiced_turkish_1795874739994.jpg');
    setSortOrder(categories.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setImageUrl(cat.imageUrl);
    setSortOrder(cat.sortOrder);
    setIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name, description, imageUrl, sortOrder, isActive };
      const data = editing
        ? await adminFetch<{ categories: Category[] }>(`/api/admin/categories/${editing.id}`, token, {
            method: 'PUT',
            body: JSON.stringify(payload),
          })
        : await adminFetch<{ categories: Category[] }>('/api/admin/categories', token, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      onUpdated(data.categories);
      onNotify(editing ? 'تم تحديث القسم بنجاح' : 'تمت إضافة القسم بنجاح');
      setModalOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ القسم', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      const data = await adminFetch<{ categories: Category[] }>(`/api/admin/categories/${cat.id}`, token, {
        method: 'DELETE',
      });
      onUpdated(data.categories);
      onNotify(`تم حذف قسم "${cat.name}"`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر حذف القسم', 'error');
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const reordered = [...categories];
    const [item] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, item);
    try {
      const data = await adminFetch<{ categories: Category[] }>('/api/admin/categories/reorder', token, {
        method: 'POST',
        body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
      });
      onUpdated(data.categories);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تعذر إعادة الترتيب', 'error');
    }
  };

  const toggleActive = async (cat: Category) => {
    try {
      const data = await adminFetch<{ categories: Category[] }>(`/api/admin/categories/${cat.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ ...cat, isActive: !cat.isActive }),
      });
      onUpdated(data.categories);
      onNotify(cat.isActive ? 'تم إخفاء القسم' : 'تم تفعيل القسم');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحديث الحالة', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#1A100D]">إدارة أقسام المحمصة</h2>
          <p className="text-xs text-[#2B1712]/65">أضف أو عدّل الأقسام ورتّب ظهورها في المتجر.</p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة قسم جديد</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#2B1712]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-[#FAF6EE] text-xs text-[#2B1712]/70">
              <tr>
                <th className="py-3 px-4">الترتيب</th>
                <th className="py-3 px-4">الصورة</th>
                <th className="py-3 px-4">اسم القسم</th>
                <th className="py-3 px-4">المنتجات</th>
                <th className="py-3 px-4">الحالة</th>
                <th className="py-3 px-4">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B1712]/10">
              {categories.map((cat, idx) => (
                <tr key={cat.id} className="hover:bg-[#FAF6EE]/50">
                  <td className="py-3 px-4">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        aria-label="تحريك لأعلى"
                        className="p-1 rounded hover:bg-[#F2E7D5] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        aria-label="تحريك لأسفل"
                        className="p-1 rounded hover:bg-[#F2E7D5] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-xs px-1">{cat.sortOrder}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <CoffeeImage src={cat.imageUrl} alt={cat.name} className="w-12 h-12 rounded-lg object-cover" />
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#1A100D]">{cat.name}</p>
                    <p className="text-xs text-[#2B1712]/60 line-clamp-1">{cat.description}</p>
                  </td>
                  <td className="py-3 px-4 tabular-nums font-bold">{cat.productCount ?? 0}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(cat)}
                      className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                        cat.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {cat.isActive ? 'مفعل' : 'مخفي'}
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        aria-label="تعديل القسم"
                        className="p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#C49A52]/20 text-[#2B1712]"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        aria-label="حذف القسم"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A100D]/70">
          <div className="bg-[#FAF6EE] w-full max-w-lg rounded-2xl border border-[#C49A52]/30 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 bg-[#1A100D] text-[#F2E7D5] flex items-center justify-between">
              <h3 className="font-bold">{editing ? 'تعديل القسم' : 'إضافة قسم جديد'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">اسم القسم *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">وصف القسم</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                />
              </div>
              <ImageUploader label="صورة القسم" value={imageUrl} token={token} onChange={setImageUrl} />
              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold mb-1">ترتيب الظهور</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#2B1712]/20 text-sm"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-bold pt-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#C49A52]"
                  />
                  <span>مفعل وظاهر للعملاء</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
                  className="px-5 py-2 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ القسم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
