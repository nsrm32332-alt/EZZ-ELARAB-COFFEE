import { ArrowUp, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';

export function FloatingActions() {
  const { settings, toasts, route } = useStore();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (route.startsWith('/admin')) {
    return (
      <div className="fixed bottom-4 left-4 z-50 space-y-2 max-w-xs">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-xs font-bold border ${
              t.type === 'error'
                ? 'bg-red-950 text-red-100 border-red-700'
                : 'bg-[#1A100D] text-[#F2E7D5] border-[#C49A52]/40'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    );
  }

  const waNum = settings?.whatsappNumber?.replace(/[^\d]/g, '') || '201141603808';

  return (
    <>
      {/* Toast Notifications */}
      <div className="fixed top-20 left-4 z-50 space-y-2 max-w-xs pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-xs font-bold border ${
              t.type === 'error'
                ? 'bg-red-950 text-red-100 border-red-700'
                : 'bg-[#1A100D] text-[#F2E7D5] border-[#C49A52]/40'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Compact Floating WhatsApp + Back to Top */}
      <div className="fixed bottom-5 left-5 z-40 flex flex-col gap-2.5 no-print">
        {showTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="العودة للأعلى"
            className="w-11 h-11 rounded-full bg-[#1A100D] text-[#C49A52] border border-[#C49A52]/40 shadow-lg flex items-center justify-center hover:bg-[#2B1712] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
        <a
          href={`https://wa.me/${waNum}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="تواصل عبر واتساب"
          className="w-12 h-12 rounded-full bg-emerald-700 text-white shadow-xl flex items-center justify-center hover:bg-emerald-600 transition-transform hover:scale-105"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
      </div>
    </>
  );
}
