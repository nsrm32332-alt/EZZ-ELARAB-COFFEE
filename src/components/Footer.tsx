import { MapPin, Phone, Clock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CoffeeImage } from './CoffeeImage';

export function Footer() {
  const { navigate, settings, content } = useStore();
  const waNum = settings?.whatsappNumber?.replace(/[^\d]/g, '') || '201141603808';

  return (
    <footer className="bg-[#1A100D] text-[#F2E7D5] border-t border-[#C49A52]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-3">
            {content?.logoUrl ? (
              <CoffeeImage
                src={content.logoUrl}
                alt={settings?.brandName || 'عز العرب'}
                className="w-14 h-14 rounded-full object-contain bg-[#FAF6EE] p-1 border border-[#C49A52]/50 shrink-0"
              />
            ) : null}
            <div>
              <h3 className="font-display-ar text-2xl font-bold text-[#C49A52]">
                {settings?.brandName || 'عز العرب'}
              </h3>
              <p className="font-serif-en text-xs tracking-widest text-[#F2E7D5]/60 mt-1">
                {settings?.brandEn || 'EZZ ELARAB COFFEE'}
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-[#F2E7D5]/75 leading-relaxed">
            محمصة بن مصرية متخصصة في تحميص وطحن أجود أنواع البن المحوج والسادة والتركي والفرنساوي والإسبريسو يوميًا.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold text-[#C49A52] mb-4">روابط سريعة</h4>
          <ul className="space-y-2.5 text-sm text-[#F2E7D5]/80">
            <li>
              <button type="button" onClick={() => navigate('/')} className="hover:text-[#C49A52] transition-colors">
                الرئيسية
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/shop')} className="hover:text-[#C49A52] transition-colors">
                أقسام المحمصة
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/about')} className="hover:text-[#C49A52] transition-colors">
                من نحن وحكاية التحميص
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#C49A52] transition-colors">
                التواصل والموقع
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold text-[#C49A52] mb-4">بيانات المحمصة</h4>
          <ul className="space-y-3 text-sm text-[#F2E7D5]/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#C49A52] shrink-0 mt-1" />
              <span>{settings?.address || 'المنصورية، الطريق العمومي، أمام سامي عنبر'}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#C49A52] shrink-0" />
              <a
                href={`https://wa.me/${waNum}`}
                target="_blank"
                rel="noopener noreferrer"
                className="tabular-nums hover:text-[#C49A52]"
                dir="ltr"
              >
                {settings?.phone || '01141603808'}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#C49A52] shrink-0 mt-1" />
              <span>{settings?.workingHours || 'يومياً من ٩ صباحاً حتى ١٢ منتصف الليل'}</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold text-[#C49A52] mb-4">تابعنا وتواصل معنا</h4>
          <div className="flex flex-wrap gap-3">
            {settings?.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg border border-[#C49A52]/30 text-xs font-medium hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors"
              >
                فيسبوك
              </a>
            )}
            {settings?.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg border border-[#C49A52]/30 text-xs font-medium hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors"
              >
                إنستغرام
              </a>
            )}
            {settings?.tiktokUrl && (
              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg border border-[#C49A52]/30 text-xs font-medium hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors"
              >
                تيك توك
              </a>
            )}
          </div>
          <div className="mt-6 pt-4 border-t border-[#F2E7D5]/10">
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-1.5 text-xs text-[#F2E7D5]/55 hover:text-[#C49A52] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>بوابة إدارة المحمصة</span>
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#F2E7D5]/10 py-5 px-4 text-center text-xs text-[#F2E7D5]/55">
        جميع الحقوق محفوظة © {new Date().getFullYear()} {settings?.brandName || 'عز العرب'} — {settings?.brandEn || 'EZZ ELARAB COFFEE'}
      </div>
    </footer>
  );
}
