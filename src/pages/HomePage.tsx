import { ArrowLeft, Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { CoffeeImage } from '../components/CoffeeImage';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export function HomePage() {
  const { loading, error, content, settings, categories, products, banners, navigate, refreshStorefront } =
    useStore();

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="h-[460px] rounded-2xl bg-[#2B1712]/10 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-xl bg-[#2B1712]/10 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !content || !settings) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="text-2xl font-bold text-[#1A100D]">تعذر تحميل بيانات المحمصة</h2>
        <p className="text-sm text-[#2B1712]/70">{error || 'حدث خطأ غير متوقع'}</p>
        <button
          type="button"
          onClick={refreshStorefront}
          className="px-5 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 6);
  const featured = products.filter((p) => p.isFeatured).slice(0, 6);
  const discounted = products.filter((p) => p.originalPrice && p.originalPrice > p.price).slice(0, 3);
  const smoothieCategory = categories.find((c) => c.slug === 'smoothie-drinks');
  const allSmoothieProducts = products.filter((p) => p.categorySlug === 'smoothie-drinks');
  const smoothieProducts = allSmoothieProducts.slice(0, 3);
  const nutsCategory = categories.find((c) => c.slug === 'luxury-nuts');
  const allNutsProducts = products.filter((p) => p.categorySlug === 'luxury-nuts');
  const nutsProducts = allNutsProducts.slice(0, 3);
  const waNum = settings.whatsappNumber.replace(/[^\d]/g, '') || '201141603808';

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#1A100D] text-[#F2E7D5] overflow-hidden">
        <div className="absolute inset-0">
          <CoffeeImage
            src={content.heroImageUrl}
            alt="محمصة عز العرب للبن الفاخر"
            className="w-full h-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#1A100D]/95 via-[#1A100D]/70 to-[#1A100D]/20" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-2xl space-y-6">
            <div className="flex items-center gap-4">
              {content.logoUrl ? (
                <CoffeeImage
                  src={content.logoUrl}
                  alt={content.heroBrandLabel}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-contain bg-[#FAF6EE] p-1 border-2 border-[#C49A52]/65 shadow-xl shrink-0"
                />
              ) : null}
              <div className="space-y-1">
                <p className="font-serif-en text-xs sm:text-sm tracking-[0.22em] text-[#C49A52] uppercase">
                  {settings.brandEn}
                </p>
                <p className="font-display-ar text-3xl sm:text-4xl font-bold text-[#C49A52]">
                  {content.heroBrandLabel}
                </p>
              </div>
            </div>

            <h1 className="font-display-ar text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-white">
              {content.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-[#F2E7D5]/85 leading-relaxed max-w-xl">
              {content.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-7 py-3.5 rounded-lg bg-[#C49A52] text-[#1A100D] text-sm font-extrabold hover:bg-[#D5AE68] transition-colors cursor-pointer whitespace-nowrap"
              >
                {content.heroPrimaryCta}
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('categories-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else navigate('/shop');
                }}
                className="px-7 py-3.5 rounded-lg border border-[#F2E7D5]/35 text-[#F2E7D5] text-sm font-bold hover:border-[#C49A52] hover:text-[#C49A52] transition-colors cursor-pointer whitespace-nowrap"
              >
                {content.heroSecondaryCta}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Bestsellers */}
      {content.showBestsellers && bestsellers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{content.bestsellersTitle}</h2>
              <p className="mt-2 text-sm text-[#2B1712]/70 max-w-2xl">{content.bestsellersSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop?sort=bestseller')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A67E38] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bestsellers.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 2. Featured Products */}
      {content.showFeatured && featured.length > 0 && (
        <section className="bg-[#F2E7D5]/60 border-y border-[#2B1712]/10 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{content.featuredTitle}</h2>
                <p className="mt-2 text-sm text-[#2B1712]/70 max-w-2xl">{content.featuredSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A67E38] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>تصفح الأقسام</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featured.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Roastery Categories */}
      {content.showCategories && categories.length > 0 && (
        <section id="categories-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#A67E38] mb-1 tabular-nums">
                {categories.length} قسم متخصص
              </p>
              <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{content.categoriesTitle}</h2>
              <p className="mt-2 text-sm text-[#2B1712]/70 max-w-2xl">{content.categoriesSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A67E38] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>عرض جميع المنتجات</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat, idx) => {
              const mod3 = categories.length % 3;
              const mod2 = categories.length % 2;
              const spanLg =
                idx === 0 && mod3 === 2
                  ? 'lg:col-span-2'
                  : idx === 0 && mod3 === 1
                    ? 'lg:col-span-3'
                    : 'lg:col-span-1';
              const spanSm = idx === 0 && mod2 === 1 ? 'sm:col-span-2' : 'sm:col-span-1';
              const isHeroTile = idx === 0 && (mod3 !== 0 || mod2 !== 0);

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate(`/shop?category=${encodeURIComponent(cat.slug)}`)}
                  className={`group relative ${isHeroTile ? 'h-60 sm:h-64' : 'h-56 sm:h-60'} ${spanSm} ${spanLg} rounded-2xl overflow-hidden text-right bg-[#1A100D] border border-[#2B1712]/12 shadow-sm hover:shadow-xl hover:shadow-[#1A100D]/12 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer`}
                >
                  <CoffeeImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A100D] via-[#1A100D]/50 to-[#1A100D]/10" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-[#F2E7D5] space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display-ar text-xl sm:text-2xl font-bold text-white group-hover:text-[#C49A52] transition-colors">
                        {cat.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#C49A52] tabular-nums whitespace-nowrap shrink-0">
                        {typeof cat.productCount === 'number' && <span>{cat.productCount} منتج</span>}
                        <ArrowLeft className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                      </span>
                    </div>
                    {cat.description && (
                      <p className="text-xs text-[#F2E7D5]/80 line-clamp-2 leading-relaxed max-w-xl">
                        {cat.description}
                      </p>
                    )}
                    <div className="pt-1">
                      <div className="h-0.5 w-0 group-hover:w-full bg-[#C49A52] transition-all duration-300 rounded-full" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 3.5. Smoothie Drinks Section */}
      {smoothieCategory && smoothieProducts.length > 0 && (
        <section className="bg-[#F2E7D5]/60 border-y border-[#2B1712]/10 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-extrabold tracking-wide text-[#A67E38] mb-1">مشروبات باردة ومنعشة</p>
                <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{smoothieCategory.name}</h2>
                {smoothieCategory.description && (
                  <p className="mt-2 text-sm text-[#2B1712]/70 max-w-2xl">{smoothieCategory.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => navigate(`/shop?category=${encodeURIComponent(smoothieCategory.slug)}`)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A67E38] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="tabular-nums">عرض جميع مشروبات سموزي ({allSmoothieProducts.length})</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {smoothieProducts.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3.6. Luxury Nuts Section */}
      {nutsCategory && nutsProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#A67E38] mb-1">تحميص يومي طازج</p>
              <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{nutsCategory.name}</h2>
              {nutsCategory.description && (
                <p className="mt-2 text-sm text-[#2B1712]/70 max-w-2xl">{nutsCategory.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate(`/shop?category=${encodeURIComponent(nutsCategory.slug)}`)}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A67E38] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="tabular-nums">عرض جميع المكسرات ({allNutsProducts.length})</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {nutsProducts.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Offers & Discounts */}
      {content.showOffers && (banners.length > 0 || discounted.length > 0) && (
        <section className="bg-[#1A100D] text-[#F2E7D5] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div>
              <h2 className="font-display-ar text-3xl font-bold text-[#C49A52]">{content.offersTitle}</h2>
              <p className="mt-2 text-sm text-[#F2E7D5]/75 max-w-2xl">{content.offersSubtitle}</p>
            </div>

            {banners.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {banners.map((banner) => (
                  <div
                    key={banner.id}
                    className="relative rounded-2xl overflow-hidden border border-[#C49A52]/25 min-h-[220px] flex items-end"
                  >
                    <CoffeeImage
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1A100D] via-[#1A100D]/75 to-transparent" />
                    <div className="relative p-6 space-y-2.5">
                      {banner.discountBadge && (
                        <span className="inline-block text-xs font-extrabold text-[#1A100D] bg-[#C49A52] px-2.5 py-1 rounded">
                          {banner.discountBadge}
                        </span>
                      )}
                      <h3 className="text-xl font-bold text-white">{banner.title}</h3>
                      <p className="text-sm text-[#F2E7D5]/80">{banner.subtitle}</p>
                      <button
                        type="button"
                        onClick={() => navigate('/shop?offers=1')}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C49A52] hover:underline pt-1 cursor-pointer"
                      >
                        <span>استفد من العرض</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {discounted.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {discounted.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Why Choose Ezz ElArab */}
      {content.showWhyChoose && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{content.whyChooseTitle}</h2>
            <p className="mt-2 text-sm text-[#2B1712]/70">{content.whyChooseSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {content.whyChooseItems.map((item, idx) => (
              <div
                key={idx}
                className="p-6 rounded-xl bg-white border border-[#2B1712]/10 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-bold text-[#A67E38] mb-2">{item.metric}</p>
                  <h3 className="text-lg font-bold text-[#1A100D]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#2B1712]/75 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. Roasting Stages */}
      {content.showRoastingStages && (
        <section className="bg-[#F2E7D5]/65 border-y border-[#2B1712]/10 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#2B1712]/10 min-h-[300px]">
              <CoffeeImage
                src={content.roastingImageUrl}
                alt={content.roastingTitle}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div>
                <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{content.roastingTitle}</h2>
                <p className="mt-2 text-sm text-[#2B1712]/75">{content.roastingSubtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {content.roastingStages.map((stage, idx) => (
                  <div key={idx} className="p-5 rounded-xl bg-white border border-[#2B1712]/10">
                    <div className="flex items-center justify-between text-xs text-[#A67E38] font-bold mb-1.5">
                      <span>المرحلة {stage.step}</span>
                      <span className="tabular-nums font-mono">{stage.temperature}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#1A100D]">{stage.title}</h3>
                    <p className="mt-1.5 text-xs text-[#2B1712]/75 leading-relaxed">{stage.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. Customer Testimonials */}
      {content.showTestimonials && content.testimonials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display-ar text-3xl font-bold text-[#1A100D]">{content.testimonialsTitle}</h2>
            <p className="mt-2 text-sm text-[#2B1712]/70">{content.testimonialsSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {content.testimonials.map((t, idx) => (
              <blockquote
                key={idx}
                className="p-6 rounded-xl bg-white border border-[#2B1712]/10 flex flex-col justify-between gap-4"
              >
                <p className="text-sm text-[#1A100D] leading-relaxed">«{t.quote}»</p>
                <footer className="pt-3 border-t border-[#2B1712]/10">
                  <p className="text-sm font-bold text-[#1A100D]">{t.name}</p>
                  <div className="flex items-center gap-2 text-xs text-[#2B1712]/65 mt-0.5">
                    <span>{t.role}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.city}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#A67E38]">{t.productBought}</span>
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* 8. Contact & Location Summary */}
      <section className="bg-[#2B1712] text-[#F2E7D5] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h2 className="font-display-ar text-3xl font-bold text-[#C49A52]">زوروا محمصة عز العرب</h2>
            <p className="text-sm text-[#F2E7D5]/80 leading-relaxed">
              نستقبلكم يوميًا في فرعنا بالمنصورية لاختيار خلطتكم الطازجة وطحنها أمامكم بالدرجة المناسبة، أو اطلبوا الآن ويصلكم الطلب أينما كنتم.
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C49A52] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-[#C49A52] shrink-0" />
                <span className="tabular-nums" dir="ltr">
                  {settings.phone}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#C49A52] shrink-0" />
                <span>{settings.workingHours}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`https://wa.me/${waNum}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C49A52] text-[#1A100D] text-sm font-extrabold hover:bg-[#D5AE68] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>تواصل عبر واتساب</span>
              </a>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-5 py-3 rounded-lg border border-[#F2E7D5]/30 text-sm font-bold hover:border-[#C49A52] hover:text-[#C49A52] transition-colors cursor-pointer"
              >
                خريطة الموقع والتفاصيل
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 h-72 rounded-2xl overflow-hidden border border-[#C49A52]/25 bg-[#1A100D]">
            {settings.mapEmbedUrl ? (
              <iframe
                title="موقع محمصة عز العرب"
                src={settings.mapEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-[#F2E7D5]/60">
                {settings.address}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
