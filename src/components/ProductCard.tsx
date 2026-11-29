import { ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import { CoffeeImage } from './CoffeeImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart } = useStore();
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const outOfStock = !product.isAvailable || product.stockQty <= 0;

  return (
    <article className="group bg-white rounded-xl border border-[#2B1712]/10 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#1A100D]/8">
      <button
        type="button"
        onClick={() => navigate(`/product/${encodeURIComponent(product.slug)}`)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2E7D5]/60 text-right cursor-pointer"
      >
        <CoffeeImage
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {hasDiscount && (
          <span className="absolute top-3 right-3 bg-[#1A100D]/90 text-[#C49A52] text-xs font-bold px-2.5 py-1 rounded">
            خصم {product.discountPercent}٪
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-0 bg-[#1A100D]/60 flex items-center justify-center text-[#F2E7D5] text-sm font-bold">
            نفذت الكمية مؤقتًا
          </span>
        )}
      </button>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#2B1712]/65 mb-1.5">
            <span>{product.categoryName || 'محمصة عز العرب'}</span>
            <span aria-hidden="true">·</span>
            <span>
              {product.roastLevel === 'مشروب بارد'
                ? 'مشروب بارد'
                : product.roastLevel === 'تحميص مكسرات'
                  ? 'مكسرات محمصة'
                  : `تحميص ${product.roastLevel}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.weight}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/product/${encodeURIComponent(product.slug)}`)}
            className="text-right block w-full cursor-pointer"
          >
            <h3 className="text-base sm:text-lg font-bold text-[#1A100D] group-hover:text-[#A67E38] transition-colors line-clamp-1">
              {product.name}
            </h3>
          </button>

          <p className="mt-1.5 text-sm text-[#2B1712]/75 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="pt-3 border-t border-[#2B1712]/10 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-extrabold text-[#1A100D] tabular-nums">
              {product.price} <span className="text-xs font-semibold">ج.م</span>
            </span>
            {hasDiscount && (
              <span className="text-xs text-[#2B1712]/50 line-through tabular-nums">
                {product.originalPrice} ج.م
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>أضف للسلة</span>
          </button>
        </div>
      </div>
    </article>
  );
}
