import { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { CoffeeImage } from '../components/CoffeeImage';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';

export function ProductDetailPage({ slug }: { slug: string }) {
  const { navigate, addToCart, settings } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [selectedWeight, setSelectedWeight] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('المنتج غير موجود');
        return res.json();
      })
      .then((data: { product: Product; related: Product[] }) => {
        if (!active) return;
        setProduct(data.product);
        setRelated(data.related);
        setActiveImage(data.product.imageUrl);
        setSelectedWeight(data.product.weights[0]?.label || data.product.weight);
        setQuantity(1);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذر تحميل المنتج');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-[4/3] rounded-2xl bg-[#2B1712]/10 animate-pulse" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 rounded bg-[#2B1712]/10 animate-pulse" />
          <div className="h-24 rounded bg-[#2B1712]/10 animate-pulse" />
          <div className="h-12 w-1/2 rounded bg-[#2B1712]/10 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="text-2xl font-bold">{error || 'المنتج غير موجود'}</h2>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-5 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold"
        >
          العودة للمتجر
        </button>
      </div>
    );
  }

  const gallery = product.gallery.length > 0 ? product.gallery : [product.imageUrl];
  const weightOption =
    product.weights.find((w) => w.label === selectedWeight) || {
      label: product.weight,
      price: product.price,
      originalPrice: product.originalPrice,
    };

  const activePrice = weightOption.price;
  const activeOriginalPrice = weightOption.originalPrice ?? product.originalPrice;
  const hasDiscount = Boolean(activeOriginalPrice && activeOriginalPrice > activePrice);
  const outOfStock = !product.isAvailable || product.stockQty <= 0;

  const waNum = settings?.whatsappNumber?.replace(/[^\d]/g, '') || '201141603808';
  const directWhatsappMsg = `مرحبًا عز العرب، أود طلب المنتج التالي:\n- ${product.name}\n- الوزن: ${weightOption.label}\n- الكمية: ${quantity}\n- السعر: ${activePrice * quantity} ج.م`;
  const directWhatsappUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(directWhatsappMsg)}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#2B1712]/75 hover:text-[#1A100D] cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى الأقسام</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-[#2B1712]/10">
            <CoffeeImage src={activeImage} alt={product.name} className="w-full h-full object-cover" />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    activeImage === imgUrl ? 'border-[#C49A52]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <CoffeeImage src={imgUrl} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="lg:col-span-6 bg-white p-6 sm:p-8 rounded-2xl border border-[#2B1712]/10 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#A67E38] mb-2">
              <span>{product.categoryName || 'عز العرب'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {product.roastLevel === 'مشروب بارد'
                  ? 'مشروب بارد'
                  : product.roastLevel === 'تحميص مكسرات'
                    ? 'مكسرات محمصة'
                    : `تحميص ${product.roastLevel}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{outOfStock ? 'غير متوفر حاليًا' : `متوفر (${product.stockQty})`}</span>
            </div>
            <h1 className="font-display-ar text-3xl sm:text-4xl font-bold text-[#1A100D]">{product.name}</h1>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-[#1A100D] tabular-nums">
              {activePrice} <span className="text-base font-bold">ج.م</span>
            </span>
            {hasDiscount && (
              <span className="text-base text-[#2B1712]/45 line-through tabular-nums">
                {activeOriginalPrice} ج.م
              </span>
            )}
          </div>

          <p className="text-sm text-[#2B1712]/80 leading-relaxed">{product.description}</p>

          {/* Weight / Size Selector */}
          {product.weights.length > 0 && (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-[#1A100D]">اختر الحجم / الوزن:</label>
              <div className="flex flex-wrap gap-2.5">
                {product.weights.map((w) => (
                  <button
                    key={w.label}
                    type="button"
                    onClick={() => setSelectedWeight(w.label)}
                    className={`px-4 py-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      weightOption.label === w.label
                        ? 'bg-[#1A100D] text-[#C49A52] border-[#1A100D]'
                        : 'bg-[#FAF6EE] text-[#1A100D] border-[#2B1712]/15 hover:border-[#C49A52]'
                    }`}
                  >
                    {w.label} — {w.price} ج.م
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex items-center border border-[#2B1712]/20 rounded-lg bg-[#FAF6EE]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="تقليل الكمية"
                className="p-3 hover:text-[#C49A52]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockQty || 1, q + 1))}
                aria-label="زيادة الكمية"
                className="p-3 hover:text-[#C49A52]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, weightOption.label, quantity)}
              className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg bg-[#C49A52] text-[#1A100D] text-sm font-extrabold hover:bg-[#D5AE68] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>أضف إلى السلة</span>
            </button>
          </div>

          <a
            href={directWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-lg border border-emerald-700 text-emerald-800 text-sm font-bold hover:bg-emerald-700 hover:text-white transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>اطلب مباشرة عبر واتساب</span>
          </a>

          {/* Roasting / Drink / Nuts Specs */}
          <div className="pt-5 border-t border-[#2B1712]/10 space-y-3 text-sm">
            <h2 className="font-bold text-[#1A100D]">
              {product.roastLevel === 'مشروب بارد'
                ? 'تفاصيل المشروب والمكونات'
                : product.roastLevel === 'تحميص مكسرات'
                  ? 'تفاصيل المكسرات والتحميص'
                  : 'تفاصيل البن والتحميص'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#FAF6EE]">
                <span className="text-[#2B1712]/60 block">
                  {product.roastLevel === 'مشروب بارد'
                    ? 'المكونات الأساسية'
                    : product.roastLevel === 'تحميص مكسرات'
                      ? 'نوع المكسرات'
                      : 'نوع البن'}
                </span>
                <span className="font-bold text-[#1A100D] mt-0.5 block">{product.beanType}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF6EE]">
                <span className="text-[#2B1712]/60 block">
                  {product.roastLevel === 'مشروب بارد'
                    ? 'التقديم'
                    : product.roastLevel === 'تحميص مكسرات'
                      ? 'طريقة التحضير'
                      : 'درجة التحميص'}
                </span>
                <span className="font-bold text-[#1A100D] mt-0.5 block">{product.roastLevel}</span>
              </div>
            </div>
            {product.roastingNotes && (
              <p className="text-xs text-[#2B1712]/75 leading-relaxed bg-[#FAF6EE] p-3.5 rounded-lg">
                {product.roastingNotes}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Similar Products */}
      {related.length > 0 && (
        <section className="space-y-6 pt-8 border-t border-[#2B1712]/10">
          <h2 className="font-display-ar text-2xl font-bold text-[#1A100D]">منتجات مشابهة قد تعجبك</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
