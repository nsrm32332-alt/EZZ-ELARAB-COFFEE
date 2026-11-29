import { CoffeeImage } from '../components/CoffeeImage';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { content, navigate } = useStore();

  if (!content) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-bold tracking-widest text-[#A67E38]">عز العرب | EZZ ELARAB COFFEE</p>
          <h1 className="font-display-ar text-4xl sm:text-5xl font-bold text-[#1A100D]">{content.aboutTitle}</h1>
          <p className="text-lg font-semibold text-[#2B1712] leading-relaxed">{content.aboutLead}</p>
          <p className="text-sm text-[#2B1712]/80 leading-loose">{content.aboutBody}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-3 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors cursor-pointer"
            >
              تصفح خلطاتنا الطازجة
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 aspect-[16/10] rounded-2xl overflow-hidden border border-[#2B1712]/10">
          <CoffeeImage
            src={content.roastingImageUrl}
            alt="تحميص القهوة في محمصة عز العرب"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {content.aboutPillars.map((pillar, idx) => (
          <div key={idx} className="p-7 rounded-2xl bg-white border border-[#2B1712]/10 space-y-2.5">
            <span className="text-xs font-mono font-bold text-[#A67E38]">0{idx + 1}</span>
            <h2 className="text-xl font-bold text-[#1A100D]">{pillar.title}</h2>
            <p className="text-sm text-[#2B1712]/75 leading-relaxed">{pillar.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
