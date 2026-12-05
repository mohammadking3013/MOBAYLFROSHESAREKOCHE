import { GitCompareArrows, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types';
import {
  CATEGORY_LABELS,
  formatCountdown,
  formatToman,
  getEffectivePrice,
  toPersianDigits,
} from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product | null;
  nowMs: number;
  inCompare: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string) => void;
  onToggleCompare: (productId: string) => void;
}

export function ProductDetailModal({
  product,
  nowMs,
  inCompare,
  onClose,
  onAddToCart,
  onToggleCompare,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<string>('');

  if (!product) return null;

  const activeVariant =
    selectedVariant && product.variants.includes(selectedVariant)
      ? selectedVariant
      : product.variants[0] || 'نسخه استاندارد';

  const pricing = getEffectivePrice(product, nowMs);

  const specRows: Array<{ label: string; value: string }> = [
    { label: 'پردازنده و کنترلر', value: product.specs.processor },
    { label: 'حافظه رم', value: product.specs.ram },
    { label: 'ظرفیت ذخیره‌سازی', value: product.specs.storage },
    { label: 'نمایشگر / پنل', value: product.specs.display },
    { label: 'باتری و توان شارژ', value: product.specs.batteryOrPower },
    { label: 'درگاه‌ها و اتصالات', value: product.specs.ports },
    { label: 'وزن و ساختار بدنه', value: product.specs.weight },
    { label: 'گارانتی و خدمات', value: product.specs.warranty },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]">
      <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <div className="text-xs text-zinc-500 flex items-center gap-2">
            <span>{CATEGORY_LABELS[product.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tech">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات"
            className="p-2 text-zinc-500 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 md:p-8 space-y-8">
          {/* Contiguous Purchase Module */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            <ProductVisual
              product={product}
              className="aspect-[4/3] md:aspect-auto md:min-h-[320px] rounded-xl border border-zinc-200"
            />

            <div className="flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="text-xs text-zinc-500 flex items-center gap-2">
                  <span>{product.condition}</span>
                  <span aria-hidden="true">·</span>
                  <span className={product.stock > 0 ? 'text-emerald-700 font-medium' : 'text-red-600 font-medium'}>
                    {product.stock > 0 ? `موجود در انبار (${toPersianDigits(product.stock)} عدد)` : 'ناموجود'}
                  </span>
                </div>

                <h2 className="text-2xl font-bold text-zinc-950 leading-snug">{product.name}</h2>
                <p className="text-sm text-zinc-600 leading-relaxed">{product.shortSummary}</p>

                {/* Variants */}
                {product.variants.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <span className="block text-xs font-semibold text-zinc-700">انتخاب پیکربندی و رنگ:</span>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((variant) => (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => setSelectedVariant(variant)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            activeVariant === variant
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-zinc-200 text-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          {variant}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Price & Actions */}
              <div className="pt-4 border-t border-zinc-200 space-y-4">
                {pricing.isFlashActive && (
                  <div className="flex items-center justify-between text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                    <span className="font-semibold">
                      {product.flashDeal?.label || 'تخفیف لحظه‌ای'} · {toPersianDigits(pricing.discountPercent)}٪ تخفیف
                    </span>
                    <span className="font-mono-tech font-semibold tabular-nums" dir="ltr">
                      {formatCountdown(pricing.remainingMs)}
                    </span>
                  </div>
                )}

                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-zinc-500">قیمت نهایی</span>
                  <div className="text-left">
                    {pricing.isFlashActive && (
                      <div className="text-xs text-zinc-400 line-through tabular-nums">
                        {formatToman(product.price)}
                      </div>
                    )}
                    <div className="text-xl font-extrabold text-zinc-950 tabular-nums">
                      {formatToman(pricing.effectivePrice)}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => {
                      onAddToCart(product, activeVariant);
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{product.stock > 0 ? 'افزودن به سبد خرید' : 'اتمام موجودی'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(product.id)}
                    className={`inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-lg border transition-colors cursor-pointer ${
                      inCompare
                        ? 'border-zinc-950 bg-zinc-950 text-white'
                        : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50'
                    }`}
                  >
                    <GitCompareArrows className="w-4 h-4" />
                    <span>{inCompare ? 'در لیست مقایسه' : 'مقایسه'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Technical Specifications Table */}
          <div className="space-y-3 pt-4 border-t border-zinc-200">
            <h3 className="text-base font-bold text-zinc-950">مشخصات فنی کامل</h3>
            <div className="border border-zinc-200 rounded-xl overflow-hidden divide-y divide-zinc-200">
              {specRows.map((row) => (
                <div key={row.label} className="grid grid-cols-1 sm:grid-cols-3 text-sm">
                  <div className="px-4 py-3 bg-zinc-50 text-zinc-600 font-medium">{row.label}</div>
                  <div className="px-4 py-3 sm:col-span-2 text-zinc-950 font-medium">{row.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
