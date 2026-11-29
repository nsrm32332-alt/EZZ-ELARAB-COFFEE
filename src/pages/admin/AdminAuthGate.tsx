import React, { useEffect, useState } from 'react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import type { AdminRole } from '../../types/store';

export interface AuthSession {
  token: string;
  user: {
    id: number;
    username: string;
    email?: string;
    fullName: string;
    role: AdminRole;
  };
}

interface AdminAuthGateProps {
  onAuthenticated: (session: AuthSession) => void;
  onExitToStore: () => void;
}

export function AdminAuthGate({ onAuthenticated, onExitToStore }: AdminAuthGateProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth/status')
      .then((r) => r.json())
      .then((d: { hasAdmin: boolean }) => {
        setHasAdmin(d.hasAdmin);
      })
      .catch(() => setHasAdmin(true))
      .finally(() => setStatusLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = hasAdmin ? '/api/admin/auth/login' : '/api/admin/auth/setup';
      const body = hasAdmin
        ? { identifier, password }
        : { username: identifier, email, fullName, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'فشل تسجيل الدخول');
        return;
      }
      onAuthenticated({ token: data.token, user: data.user });
    } catch {
      setError('تعذر الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1A100D] text-[#F2E7D5] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#2B1712] border border-[#C49A52]/30 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/assets/aistudio/logo-enhanced-dark-brown-cream-gold_10d421dc.png"
            alt="شعار عز العرب"
            className="w-16 h-16 mx-auto rounded-full object-contain bg-[#FAF6EE] p-1 border border-[#C49A52]/60"
          />
          <div className="inline-flex items-center gap-1.5 text-xs text-[#C49A52]/80">
            {hasAdmin ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>بوابة الإدارة المحمية</span>
          </div>
          <h1 className="font-display-ar text-2xl font-bold text-[#C49A52]">
            {statusLoading
              ? 'جاري التحقق...'
              : hasAdmin
                ? 'لوحة تحكم محمصة عز العرب'
                : 'إعداد حساب المدير الرئيسي'}
          </h1>
          <p className="text-xs text-[#F2E7D5]/70">
            {hasAdmin
              ? 'منطقة مخصصة لإدارة المحمصة فقط — يرجى تسجيل الدخول للمتابعة'
              : 'لم يتم إنشاء حساب مدير بعد. أنشئ حساب المدير الأول لتأمين لوحة التحكم.'}
          </p>
        </div>

        {!statusLoading && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-950/70 border border-red-500/40 text-red-200 text-xs font-semibold">
                {error}
              </div>
            )}

            {!hasAdmin && (
              <>
                <div>
                  <label className="block text-xs font-bold mb-1.5">الاسم بالكامل</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="المدير العام"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#1A100D] border border-[#C49A52]/25 text-sm focus:outline-none focus:border-[#C49A52]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1.5">البريد الإلكتروني</label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@ezzelarab.coffee"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#1A100D] border border-[#C49A52]/25 text-sm text-left focus:outline-none focus:border-[#C49A52]"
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
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#1A100D] border border-[#C49A52]/25 text-sm text-left focus:outline-none focus:border-[#C49A52]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">كلمة المرور (8 أحرف على الأقل)</label>
              <input
                type="password"
                required
                minLength={hasAdmin ? 1 : 8}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#1A100D] border border-[#C49A52]/25 text-sm text-left focus:outline-none focus:border-[#C49A52]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg bg-[#C49A52] text-[#1A100D] font-extrabold text-sm hover:bg-[#D5AE68] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'جاري التحقق...'
                : hasAdmin
                  ? 'دخول إلى لوحة التحكم'
                  : 'إنشاء حساب المدير والدخول'}
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-[#F2E7D5]/10 text-center">
          <button
            type="button"
            onClick={onExitToStore}
            className="inline-flex items-center gap-1.5 text-xs text-[#F2E7D5]/70 hover:text-[#C49A52] cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة إلى الموقع</span>
          </button>
        </div>
      </div>
    </div>
  );
}
