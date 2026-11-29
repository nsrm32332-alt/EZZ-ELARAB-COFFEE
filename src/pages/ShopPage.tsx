import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { CoffeeImage } from '../components/CoffeeImage';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export function ShopPage() {
  const { categories, products, loading } = useStore();
  const params = new URLSearchParams(window.location.search);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(params.get('category') || 'all');
  const [roastFilter, setRoastFilter] = useState<string>('all');
  const [onlyOffers, setOnlyOffers] = useState<boolean>(params.get('offers') === '1');
  const [maxPrice, setMaxPrice] = useState<number>(1500);
  const [sortBy, setSortBy] = useState<string>(params.get('sort') || 'featured');
  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.beanType.toLowerCase().includes(q) ||
          (p.categoryName || '').toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.categorySlug === selectedCategory || String(p.categoryId) === selectedCategory);
    }

    if (roastFilter !== 'all') {
      list = list.filter((p) => p.roastLevel === roastFilter);
    }

    if (onlyOffers) {
      list = list.filter((p) => p.originalPrice && p.originalPrice > p.price);
    }

    list = list.filter((p) => p.price <= maxPrice);

    if (sortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'bestseller') {
      list.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
    } else {
      list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder);
    }

    return list;
  }, [products, search, selectedCategory, roastFilter, onlyOffers, maxPrice, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setRoastFilter('all');
    setOnlyOffers(false);
    setMaxPrice(1500);
    setSortBy('featured');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-[#2B1712]/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display-ar text-3xl sm:text-4xl font-bold text-[#1A100D]">أقسام محمصة عز العرب</h1>
          <p className="mt-2 text-sm text-[#2B1712]/70">
            تصفح جميع أقسام البن المحمص ومشروبات السموزي والمكسرات الفاخرة مرتبة حسب القسم.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#2B1712]/45 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن بن محوج، سموزي، مكسرات..."
            className="w-full pr-10 pl-4 py-2.5 rounded-lg bg-white border border-[#2B1712]/15 text-sm focus:outline-none focus:border-[#C49A52]"
          />
        </div>
      </div>

      {/* Visual Category Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#1A100D] text-[#C49A52] border-[#1A100D] shadow-sm'
              : 'bg-white border-[#2B1712]/12 text-[#1A100D] hover:border-[#C49A52]'
          }`}
        >
          <span className="w-9 h-9 rounded-lg bg-[#C49A52]/20 text-[#C49A52] flex items-center justify-center text-xs font-extrabold shrink-0">
            الكل
          </span>
          <div className="min-w-0">
            <span className="block text-xs font-bold truncate">جميع الأقسام</span>
            <span className="block text-[11px] opacity-70 tabular-nums">{products.length} منتج</span>
          </div>
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-right transition-all cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-[#1A100D] text-[#C49A52] border-[#1A100D] shadow-sm'
                : 'bg-white border-[#2B1712]/12 text-[#1A100D] hover:border-[#C49A52]'
            }`}
          >
            <CoffeeImage
              src={cat.imageUrl}
              alt={cat.name}
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#2B1712]/10"
            />
            <div className="min-w-0">
              <span className="block text-xs font-bold truncate">{cat.name}</span>
              {typeof cat.productCount === 'number' && (
                <span className="block text-[11px] opacity-70 tabular-nums">{cat.productCount} منتج</span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Active Category Banner */}
      {activeCategoryObj && (
        <div className="relative rounded-2xl overflow-hidden bg-[#1A100D] text-[#F2E7D5] border border-[#C49A52]/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <CoffeeImage
              src={activeCategoryObj.imageUrl}
              alt={activeCategoryObj.name}
              className="w-16 h-16 rounded-xl object-cover border border-[#C49A52]/40 shrink-0"
            />
            <div>
              <h2 className="font-display-ar text-2xl font-bold text-[#C49A52]">{activeCategoryObj.name}</h2>
              {activeCategoryObj.description && (
                <p className="text-xs sm:text-sm text-[#F2E7D5]/80 mt-1">{activeCategoryObj.description}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="px-4 py-2 rounded-lg border border-[#F2E7D5]/25 text-xs font-bold hover:border-[#C49A52] hover:text-[#C49A52] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            عرض كل الأقسام
          </button>
        </div>
      )}

      {/* Secondary Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#2B1712]/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            <label className="font-bold text-[#2B1712]">التحميص:</label>
            <select
              value={roastFilter}
              onChange={(e) => setRoastFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs font-semibold"
            >
              <option value="all">الكل</option>
              <option value="فاتح">فاتح</option>
              <option value="وسط">وسط</option>
              <option value="غامق">غامق</option>
              <option value="مشروب بارد">مشروب بارد (سموزي)</option>
              <option value="تحميص مكسرات">مكسرات محمصة</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="font-bold text-[#2B1712]">السعر حتى:</label>
            <input
              type="range"
              min={100}
              max={1500}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="accent-[#C49A52]"
            />
            <span className="tabular-nums font-bold text-[#1A100D]">{maxPrice} ج.م</span>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOffers}
              onChange={(e) => setOnlyOffers(e.target.checked)}
              className="accent-[#C49A52] w-4 h-4"
            />
            <span>العروض والخصومات فقط</span>
          </label>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#2B1712]/15 text-xs font-bold"
          >
            <option value="featured">الترتيب المميز</option>
            <option value="bestseller">الأكثر مبيعًا</option>
            <option value="price_asc">السعر: من الأقل للأعلى</option>
            <option value="price_desc">السعر: من الأعلى للأقل</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#A67E38] hover:text-[#1A100D]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ضبط</span>
          </button>
        </div>
      </div>

      {/* Results: Grouped by Category when viewing all without active narrowing filters */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-xl bg-[#2B1712]/10 animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#2B1712]/10 py-16 px-4 text-center space-y-3">
          <p className="text-lg font-bold text-[#1A100D]">لا توجد منتجات مطابقة لبحثك حاليًا</p>
          <p className="text-sm text-[#2B1712]/70">جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر لعرض جميع الأقسام.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-sm font-bold"
          >
            عرض جميع الأقسام
          </button>
        </div>
      ) : selectedCategory === 'all' &&
        !search.trim() &&
        roastFilter === 'all' &&
        !onlyOffers &&
        maxPrice === 1500 &&
        sortBy === 'featured' ? (
        <div className="space-y-14">
          {categories.map((cat) => {
            const catProducts = filteredProducts.filter(
              (p) => p.categoryId === cat.id || p.categorySlug === cat.slug
            );
            if (catProducts.length === 0) return null;
            return (
              <section key={cat.id} className="space-y-6 pt-6 border-t border-[#2B1712]/10 first:border-t-0 first:pt-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <CoffeeImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-14 h-14 rounded-xl object-cover border border-[#C49A52]/40 shrink-0"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-display-ar text-2xl font-bold text-[#1A100D]">{cat.name}</h2>
                        <span className="text-xs font-bold text-[#A67E38] tabular-nums">
                          · {catProducts.length} منتج
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-xs sm:text-sm text-[#2B1712]/70 mt-0.5">{cat.description}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className="text-xs font-bold text-[#A67E38] hover:text-[#1A100D] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                  >
                    عرض هذا القسم فقط
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {catProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
