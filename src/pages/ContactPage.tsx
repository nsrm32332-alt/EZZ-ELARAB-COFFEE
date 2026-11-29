import { Clock, MapPin, MessageCircle, Phone, Share2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ContactPage() {
  const { settings } = useStore();
  if (!settings) return null;

  const waNum = settings.whatsappNumber.replace(/[^\d]/g, '') || '201141603808';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-[#A67E38]">تواصل معنا والموقع</p>
        <h1 className="font-display-ar text-4xl font-bold text-[#1A100D] mt-2">
          محمصة {settings.brandName} في خدمتكم يوميًا
        </h1>
        <p className="mt-3 text-sm text-[#2B1712]/75 leading-relaxed">
          يسعدنا تواصلكم عبر الهاتف أو الواتساب أو زيارتكم لفرعنا في المنصورية لتجربة التحميص الطازج مباشرة.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 bg-white p-7 rounded-2xl border border-[#2B1712]/10 space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#F2E7D5] text-[#2B1712] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1A100D]">عنوان المحمصة</h2>
                <p className="text-sm text-[#2B1712]/75 mt-1">{settings.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#F2E7D5] text-[#2B1712] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1A100D]">رقم الهاتف والواتساب</h2>
                <p className="text-sm font-bold text-[#2B1712] mt-1 tabular-nums" dir="ltr">
                  {settings.phone}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#F2E7D5] text-[#2B1712] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1A100D]">مواعيد العمل</h2>
                <p className="text-sm text-[#2B1712]/75 mt-1">{settings.workingHours}</p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-[#F2E7D5] text-[#2B1712] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1A100D]">حسابات التواصل الاجتماعي</h2>
                <div className="flex flex-wrap gap-2 mt-2">
                  {settings.facebookUrl && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs font-bold hover:border-[#C49A52]"
                    >
                      فيسبوك
                    </a>
                  )}
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs font-bold hover:border-[#C49A52]"
                    >
                      إنستغرام
                    </a>
                  )}
                  {settings.tiktokUrl && (
                    <a
                      href={settings.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs font-bold hover:border-[#C49A52]"
                    >
                      تيك توك
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#2B1712]/10 flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${waNum}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>محادثة واتساب مباشرة</span>
            </a>
            <a
              href={`tel:${settings.phone}`}
              className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>اتصال</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#2B1712]/15 bg-[#1A100D] min-h-[380px]">
          {settings.mapEmbedUrl ? (
            <iframe
              title="خريطة محمصة عز العرب"
              src={settings.mapEmbedUrl}
              className="w-full h-full min-h-[380px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#F2E7D5]/70 text-sm">
              {settings.address}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
