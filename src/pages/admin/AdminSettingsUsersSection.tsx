import React, { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import type { AdminRole, AdminUser, RoasterySettings } from '../../types/store';
import { adminFetch } from './adminApi';

interface SettingsSectionProps {
  initialSettings: RoasterySettings;
  token: string;
  onSaved: (next: RoasterySettings) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminSettingsSection({ initialSettings, token, onSaved, onNotify }: SettingsSectionProps) {
  const [form, setForm] = useState<RoasterySettings>(initialSettings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminFetch<RoasterySettings>('/api/admin/settings', token, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onSaved(updated);
      onNotify('تم حفظ إعدادات المحمصة بنجاح');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل حفظ الإعدادات', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#1A100D]">إعدادات المحمصة</h2>
          <p className="text-xs text-[#2B1712]/65">بيانات التواصل، الواتساب، العنوان، الشحن، والحد الأدنى للطلب.</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] cursor-pointer"
        >
          {saving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>

      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold mb-1">اسم النشاط</label>
          <input
            type="text"
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">الاسم بالإنجليزية</label>
          <input
            type="text"
            dir="ltr"
            value={form.brandEn}
            onChange={(e) => setForm({ ...form, brandEn: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">رقم الهاتف المعروض</label>
          <input
            type="text"
            dir="ltr"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">رقم الواتساب الدولي (بدون +)</label>
          <input
            type="text"
            dir="ltr"
            value={form.whatsappNumber}
            onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">العنوان</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">مواعيد العمل</label>
          <input
            type="text"
            value={form.workingHours}
            onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">تكلفة الشحن (ج.م)</label>
          <input
            type="number"
            min={0}
            value={form.shippingCost}
            onChange={(e) => setForm({ ...form, shippingCost: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">حد الشحن المجاني (ج.م)</label>
          <input
            type="number"
            min={0}
            value={form.freeShippingThreshold}
            onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">الحد الأدنى للطلب (ج.م)</label>
          <input
            type="number"
            min={0}
            value={form.minOrderAmount}
            onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">رابط تضمين خريطة Google</label>
          <input
            type="text"
            dir="ltr"
            value={form.mapEmbedUrl}
            onChange={(e) => setForm({ ...form, mapEmbedUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">رابط فيسبوك</label>
          <input
            type="text"
            dir="ltr"
            value={form.facebookUrl}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">رابط إنستغرام</label>
          <input
            type="text"
            dir="ltr"
            value={form.instagramUrl}
            onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">رابط تيك توك</label>
          <input
            type="text"
            dir="ltr"
            value={form.tiktokUrl}
            onChange={(e) => setForm({ ...form, tiktokUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
          />
        </div>
      </div>
    </form>
  );
}

interface UsersSectionProps {
  users: AdminUser[];
  currentUserId: number;
  currentUserRole: AdminRole;
  token: string;
  onUsersUpdated: (users: AdminUser[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminUsersSection({
  users,
  currentUserId,
  currentUserRole,
  token,
  onUsersUpdated,
  onNotify,
}: UsersSectionProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AdminRole>('manager');
  const [password, setPassword] = useState('');

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/auth/change-password', token, {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('تم تحديث كلمة المرور بنجاح');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تغيير كلمة المرور', 'error');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const next = await adminFetch<AdminUser[]>('/api/admin/users', token, {
        method: 'POST',
        body: JSON.stringify({ username, email, fullName, role, password }),
      });
      onUsersUpdated(next);
      setUsername('');
      setEmail('');
      setFullName('');
      setPassword('');
      onNotify('تمت إضافة المستخدم الإداري بنجاح');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل إضافة المستخدم', 'error');
    }
  };

  const handleToggleUser = async (u: AdminUser) => {
    try {
      const next = await adminFetch<AdminUser[]>(`/api/admin/users/${u.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ active: !u.active }),
      });
      onUsersUpdated(next);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل تحديث الحالة', 'error');
    }
  };

  const handleDeleteUser = async (id: number) => {
    try {
      const next = await adminFetch<AdminUser[]>(`/api/admin/users/${id}`, token, { method: 'DELETE' });
      onUsersUpdated(next);
      onNotify('تم حذف المستخدم');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'فشل الحذف', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Change Own Password */}
      <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-4">
        <h2 className="text-lg font-bold text-[#1A100D]">تغيير كلمة المرور الخاصة بك</h2>
        <form onSubmit={handleChangeOwnPassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold mb-1">كلمة المرور الحالية</label>
            <input
              type="password"
              required
              dir="ltr"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">كلمة المرور الجديدة (٨ أحرف+)</label>
            <input
              type="password"
              required
              minLength={8}
              dir="ltr"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-sm text-left"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 px-5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
          >
            تحديث كلمة المرور
          </button>
        </form>
      </div>

      {/* Super Admin User Management */}
      {currentUserRole === 'super_admin' && (
        <div className="bg-white p-6 rounded-xl border border-[#2B1712]/10 space-y-5">
          <h2 className="text-lg font-bold text-[#1A100D]">إدارة حسابات وصلاحيات الإدارة</h2>

          <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="الاسم الكامل"
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs"
            />
            <input
              type="text"
              required
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs text-left"
            />
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@ezzelarab.coffee"
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs text-left"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs font-bold"
            >
              <option value="super_admin">مدير عام (صلاحيات كاملة)</option>
              <option value="manager">مدير تشغيل (الطلبات والمنتجات والإعدادات)</option>
              <option value="editor">محرر محتوى (المنتجات والأقسام والمحتوى)</option>
            </select>
            <input
              type="password"
              required
              minLength={8}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="كلمة المرور (8+)"
              className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs text-left"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D]"
            >
              <UserPlus className="w-4 h-4" />
              <span>إضافة حساب إداري</span>
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#FAF6EE] text-[#2B1712]/70">
                <tr>
                  <th className="py-2.5 px-3">الاسم</th>
                  <th className="py-2.5 px-3">اسم المستخدم</th>
                  <th className="py-2.5 px-3">الصلاحية</th>
                  <th className="py-2.5 px-3">الحالة</th>
                  <th className="py-2.5 px-3">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B1712]/10">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 px-3 font-bold">{u.fullName}</td>
                    <td className="py-2.5 px-3 font-mono">{u.username}</td>
                    <td className="py-2.5 px-3">
                      {u.role === 'super_admin' ? 'مدير عام' : u.role === 'manager' ? 'مدير تشغيل' : 'محرر محتوى'}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        disabled={u.id === currentUserId}
                        onClick={() => handleToggleUser(u)}
                        className={`px-2 py-0.5 rounded font-bold disabled:opacity-50 ${
                          u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {u.active ? 'نشط' : 'معطل'}
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      {u.id !== currentUserId && (
                        <button type="button" onClick={() => handleDeleteUser(u.id)} className="text-red-700">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
