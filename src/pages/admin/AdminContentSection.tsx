import React, { useState } from 'react';
import type { SiteContent } from '../../types/store';
import { adminFetch } from './adminApi';
import { ImageUploader } from './ImageUploader';

interface AdminContentSectionProps {
  initialContent: SiteContent;
  token: string;
  onSaved: (next: SiteContent) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminContentSection({
  initialContent,
  token,
  onSaved,
  onNotify,
}: AdminContentSectionProps) {
  const [form, setForm] = useState<SiteContent>(initialContent);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminFetch<SiteContent>('/api/admin/content', token, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSaved(updated);
      onNotify('تم حفظ محتوى الموقع وتحديث الواجهة فورًا');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ المحتوى', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#1A100D]">إدارة محتوى الموقع</h2>
          <p className="text-xs text-[#2B1712]/65">عدّل الشعار، صور الصفحة الرئيسية، العناوين، الآراء، وإظهار الأقسام.</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
        </button>
      </div>

      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-5">
        <h3 className="font-bold text-sm text-[#A67E38]">الشعار والواجهة الرئيسية (Hero)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <ImageUploader
            label="شعار المحمصة (اختياري)"
            value={form.logoUrl}
            token={token}
            onChange={(url) => setForm({ ...form, logoUrl: url })}
          />
          <ImageUploader
            label="صورة خلفية الواجهة الرئيسية"
            value={form.heroImageUrl}
            token={token}
            onChange={(url) => setForm({ ...form, heroImageUrl: url })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">اسم العلامة في الواجهة</label>
            <input
              type="text"
              value={form.heroBrandLabel}
              onChange={(e) => setForm({ ...form, heroBrandLabel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">العنوان التسويقي الرئيسي</label>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">الوصف</label>
            <input
              type="text"
              value={form.heroDescription}
              onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">نص الزر الأساسي</label>
            <input
              type="text"
              value={form.heroPrimaryCta}
              onChange={(e) => setForm({ ...form, heroPrimaryCta: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">نص الزر الثانوي</label>
            <input
              type="text"
              value={form.heroSecondaryCta}
              onChange={(e) => setForm({ ...form, heroSecondaryCta: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Section Toggles & Titles */}
      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-4">
        <h3 className="font-bold text-sm text-[#A67E38]">عناوين وأقسام الصفحة الرئيسية</h3>
        <div className="flex flex-wrap gap-5 text-xs font-bold">
          {[
            ['showBestsellers', 'الأكثر مبيعًا'],
            ['showFeatured', 'منتجاتنا المميزة'],
            ['showCategories', 'أقسام المحمصة'],
            ['showOffers', 'العروض والخصومات'],
            ['showWhyChoose', 'لماذا عز العرب'],
            ['showRoastingStages', 'مراحل التحميص'],
            ['showTestimonials', 'آراء العملاء'],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form[key as keyof SiteContent])}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                className="accent-[#C49A52]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold mb-1">عنوان الأكثر مبيعًا</label>
            <input
              type="text"
              value={form.bestsellersTitle}
              onChange={(e) => setForm({ ...form, bestsellersTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">عنوان المنتجات المميزة</label>
            <input
              type="text"
              value={form.featuredTitle}
              onChange={(e) => setForm({ ...form, featuredTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">عنوان صفحة من نحن</label>
            <input
              type="text"
              value={form.aboutTitle}
              onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">نبذة صفحة من نحن</label>
            <input
              type="text"
              value={form.aboutLead}
              onChange={(e) => setForm({ ...form, aboutLead: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">نص قصة عز العرب (صفحة من نحن)</label>
          <textarea
            rows={3}
            value={form.aboutBody}
            onChange={(e) => setForm({ ...form, aboutBody: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <ImageUploader
          label="صورة مراحل التحميص ومن نحن"
          value={form.roastingImageUrl}
          token={token}
          onChange={(url) => setForm({ ...form, roastingImageUrl: url })}
        />
      </div>

      {/* Testimonials */}
      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#A67E38]">آراء العملاء</h3>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                testimonials: [
                  ...form.testimonials,
                  { name: 'عميل جديد', role: 'عميل', city: 'الجيزة', quote: 'قهوة ممتازة.', productBought: 'بن محوج' },
                ],
              })
            }
            className="text-xs font-bold text-[#2B1712] hover:text-[#C49A52]"
          >
            + إضافة رأي عميل
          </button>
        </div>
        <div className="space-y-3">
          {form.testimonials.map((t, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-[#FAF6EE] border border-[#2B1712]/10 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={t.name}
                  onChange={(e) => {
                    const next = [...form.testimonials];
                    next[idx] = { ...t, name: e.target.value };
                    setForm({ ...form, testimonials: next });
                  }}
                  placeholder="الاسم"
                  className="px-2.5 py-1.5 rounded bg-white border border-[#2B1712]/15 text-xs"
                />
                <input
                  type="text"
                  value={t.city}
                  onChange={(e) => {
                    const next = [...form.testimonials];
                    next[idx] = { ...t, city: e.target.value };
                    setForm({ ...form, testimonials: next });
                  }}
                  placeholder="المدينة"
                  className="px-2.5 py-1.5 rounded bg-white border border-[#2B1712]/15 text-xs"
                />
                <input
                  type="text"
                  value={t.productBought}
                  onChange={(e) => {
                    const next = [...form.testimonials];
                    next[idx] = { ...t, productBought: e.target.value };
                    setForm({ ...form, testimonials: next });
                  }}
                  placeholder="المنتج"
                  className="px-2.5 py-1.5 rounded bg-white border border-[#2B1712]/15 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, testimonials: form.testimonials.filter((_, i) => i !== idx) })
                  }
                  className="text-xs font-bold text-red-700 text-right sm:text-center"
                >
                  حذف
                </button>
              </div>
              <textarea
                rows={2}
                value={t.quote}
                onChange={(e) => {
                  const next = [...form.testimonials];
                  next[idx] = { ...t, quote: e.target.value };
                  setForm({ ...form, testimonials: next });
                }}
                className="w-full px-2.5 py-1.5 rounded bg-white border border-[#2B1712]/15 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
