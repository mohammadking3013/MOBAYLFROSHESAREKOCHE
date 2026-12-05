import { ArrowLeft, GitCompareArrows, Search, ShoppingBag, SlidersHorizontal, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Product, ProductCategory } from '../types';
import {
  CATEGORY_LABELS,
  formatCountdown,
  formatToman,
  getEffectivePrice,
  toPersianDigits,
} from '../utils/format';
import type { AppView } from './TopBar';
import { ProductVisual } from './ProductVisual';

interface StorefrontViewProps {
  products: Product[];
  nowMs: number;
  compareIds: string[];
  onAddToCart: (product: Product, variant: string) => void;
  onSelectProduct: (product: Product) => void;
  onToggleCompare: (productId: string) => void;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | ProductCategory; label: string }> = [
  { id: 'all', label: 'همه کالاها' },
  { id: 'mobile', label: 'موبایل' },
  { id: 'laptop', label: 'لپ‌تاپ' },
  { id: 'charger', label: 'شارژر و پاوربانک' },
  { id: 'audio', label: 'تجهیزات صوتی' },
  { id: 'tablet', label: 'تبلت و حافظه' },
];

export function StorefrontView({
  products,
  nowMs,
  compareIds,
  onAddToCart,
  onSelectProduct,
  onToggleCompare,
  onNavigate,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount'>('featured');

  const flashProducts = useMemo(
    () =>
      products.filter((p) => {
        const pricing = getEffectivePrice(p, nowMs);
        return pricing.isFlashActive && p.stock > 0;
      }),
    [products, nowMs]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.specs.processor.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const pa = getEffectivePrice(a, nowMs);
      const pb = getEffectivePrice(b, nowMs);
      if (sortBy === 'price-asc') return pa.effectivePrice - pb.effectivePrice;
      if (sortBy === 'price-desc') return pb.effectivePrice - pa.effectivePrice;
      if (sortBy === 'discount') return pb.discountPercent - pa.discountPercent;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [products, selectedCategory, searchQuery, sortBy, nowMs]);

  return (
    <div className="space-y-16 pb-20">
      {/* Section 1: Hero Split + 4-Column Trust Strip */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Text Side */}
          <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-8 lg:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="text-xs font-medium text-zinc-500 flex items-center gap-2">
                <span>تخصصی موبایل، لپ‌تاپ و شارژرهای GaN</span>
                <span aria-hidden="true">·</span>
                <span>ضمانت اصالت</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 leading-[1.25] [text-wrap:balance]">
                سخت‌افزار اصیل برای کار و زندگی مدرن
              </h1>
              <p className="text-base text-zinc-600 leading-relaxed max-w-md">
                جدیدترین گوشی‌های پرچمدار، لپ‌تاپ‌های مهندسی و آداپتورهای سریع با مشخصات فنی شفاف، مقایسه مستقیم و پیشنهادهای لحظه‌ای.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>مرور کاتالوگ محصولات</span>
                <ArrowLeft className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('compare')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white hover:bg-zinc-50 text-zinc-900 border border-zinc-300 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GitCompareArrows className="w-4 h-4" />
                <span>مقایسه فنی دستگاه‌ها</span>
              </button>
            </div>
          </div>

          {/* Studio Hero Photography */}
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-zinc-200 bg-[#F4F4F5] min-h-[280px] lg:min-h-[420px]">
            <img
              src="/src/assets/images/hero_electronics_studio_1796479735401.jpg"
              alt="نمایش استودیویی گوشی پرچمدار، لپ‌تاپ آلومینیومی و شارژر سریع GaN"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Full-Width 4-Column Trust Strip Below Hero */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-zinc-200 rounded-xl p-5">
          <div>
            <p className="text-sm font-bold text-zinc-950">تخفیف لحظه‌ای واقعی</p>
            <p className="text-xs text-zinc-500 mt-1">قیمت‌گذاری زمان‌دار با کنترل موجودی لحظه‌ای</p>
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-950">مقایسه دقیق آزمایشگاهی</p>
            <p className="text-xs text-zinc-500 mt-1">بررسی هم‌زمان پردازنده، نرخ نوسازی و توان شارژ</p>
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-950">خرید و فروش مطمئن</p>
            <p className="text-xs text-zinc-500 mt-1">امکان ثبت آگهی فروش دستگاه و کارشناسی فنی</p>
          </div>
          <div>
            <p className="text-sm font-bold text-zinc-950">ضمانت ۱۸ تا ۳۶ ماهه</p>
            <p className="text-xs text-zinc-500 mt-1">رجیستری قانونی و ۷ روز مهلت تست سلامت</p>
          </div>
        </div>
      </section>

      {/* Section 2: Live Flash Discounts Spotlight */}
      {flashProducts.length > 0 && (
        <section id="flash-deals" className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-200">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-red-600 text-xs font-semibold">
                  <Timer className="w-4 h-4" />
                  <span>فروش زمان‌دار محدود</span>
                </div>
                <h2 className="text-2xl font-bold text-zinc-950">تخفیف‌های لحظه‌ای فعال</h2>
              </div>
              <p className="text-xs text-zinc-500">
                زمان باقی‌مانده هر کالا به صورت مستقیم از سرور همگام‌سازی می‌شود
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {flashProducts.slice(0, 3).map((product) => {
                const pricing = getEffectivePrice(product, nowMs);
                return (
                  <article
                    key={product.id}
                    className="group border border-zinc-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="text-right block w-full cursor-pointer"
                    >
                      <ProductVisual product={product} className="aspect-[4/3] w-full border-b border-zinc-200" />
                    </button>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-zinc-500">
                          <span>
                            {product.brand} · {CATEGORY_LABELS[product.category]}
                          </span>
                          <span className="font-mono-tech font-semibold text-red-600 tabular-nums" dir="ltr">
                            {formatCountdown(pricing.remainingMs)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-right font-bold text-base text-zinc-950 hover:text-blue-600 transition-colors line-clamp-1 cursor-pointer"
                        >
                          {product.name}
                        </button>
                        <p className="text-xs text-zinc-600">
                          {toPersianDigits(pricing.discountPercent)}٪ تخفیف لحظه‌ای · باقی‌مانده در انبار: {toPersianDigits(product.stock)} عدد
                        </p>
                      </div>

                      <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-zinc-400 line-through tabular-nums">
                            {formatToman(product.price)}
                          </div>
                          <div className="text-base font-extrabold text-zinc-950 tabular-nums">
                            {formatToman(pricing.effectivePrice)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, product.variants[0] || 'استاندارد')}
                          className="px-4 py-2 bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          خرید سریع
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Main Filterable Catalog */}
      <section id="catalog" className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-zinc-950">کاتالوگ محصولات الکترونیک</h2>
            <p className="text-sm text-zinc-500">
              نمایش {toPersianDigits(filteredProducts.length)} کالا · انتخاب هر کالا برای بررسی مشخصات فنی و مقایسه
            </p>
          </div>

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('compare')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-950 text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GitCompareArrows className="w-4 h-4" />
              <span>مقایسه ({toPersianDigits(compareIds.length)} کالا)</span>
            </button>
          )}
        </div>

        {/* Storefront Toolbar: Search + Segmented Category Controls + Sort */}
        <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-white text-zinc-950 shadow-sm font-semibold'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو در نام، برند، پردازنده..."
                className="w-full pr-9 pl-3 py-2 text-sm border border-zinc-200 rounded-lg bg-zinc-50 focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="inline-flex items-center gap-2 border border-zinc-200 rounded-lg px-3 py-2 bg-white">
              <SlidersHorizontal className="w-4 h-4 text-zinc-500 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="مرتب‌سازی"
                className="text-xs font-medium text-zinc-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="featured">پیشنهادی</option>
                <option value="price-asc">ارزان‌ترین</option>
                <option value="price-desc">گران‌ترین</option>
                <option value="discount">بیشترین تخفیف لحظه‌ای</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3-Column Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center space-y-3">
            <p className="text-base font-bold text-zinc-900">کالایی مطابق فیلتر شما یافت نشد</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-semibold bg-zinc-950 text-white rounded-lg cursor-pointer"
            >
              نمایش همه محصولات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const pricing = getEffectivePrice(product, nowMs);
              const inCompare = compareIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="block w-full text-right cursor-pointer"
                  >
                    <ProductVisual product={product} className="aspect-[4/3] w-full border-b border-zinc-200" />
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      {/* Zero-Pill Metadata */}
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>
                          {product.brand} · {CATEGORY_LABELS[product.category]}
                        </span>
                        <span className={product.stock > 0 ? 'text-zinc-500' : 'text-red-600 font-medium'}>
                          {product.stock > 0 ? product.condition : 'ناموجود'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="block text-right text-base font-semibold text-zinc-950 hover:text-blue-600 transition-colors line-clamp-1 cursor-pointer"
                      >
                        {product.name}
                      </button>

                      <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">{product.shortSummary}</p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-zinc-100">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          {pricing.isFlashActive ? (
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-red-600 font-semibold">
                                {toPersianDigits(pricing.discountPercent)}٪ تخفیف
                              </span>
                              <span className="text-zinc-400 line-through tabular-nums">
                                {formatToman(product.price)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-400 font-mono-tech">{product.sku}</span>
                          )}
                        </div>
                        <div className="text-[15px] font-bold text-zinc-950 tabular-nums">
                          {formatToman(pricing.effectivePrice)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => onAddToCart(product, product.variants[0] || 'استاندارد')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{product.stock > 0 ? 'افزودن به سبد' : 'ناموجود'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleCompare(product.id)}
                          aria-label="افزودن به مقایسه فنی"
                          className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                            inCompare
                              ? 'border-zinc-950 bg-zinc-950 text-white'
                              : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <GitCompareArrows className="w-3.5 h-3.5" />
                          <span>{inCompare ? 'انتخاب شد' : 'مقایسه'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
