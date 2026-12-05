import { Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Product } from '../types';
import { CATEGORY_LABELS, formatToman, getEffectivePrice, toPersianDigits } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface CompareViewProps {
  products: Product[];
  compareIds: string[];
  nowMs: number;
  onSetCompareIds: (ids: string[]) => void;
  onAddToCart: (product: Product, variant: string) => void;
}

type SpecExtractor = (p: Product) => string;

const SPEC_ROWS: Array<{
  key: string;
  label: string;
  extract: SpecExtractor;
  numericCompare?: (p: Product) => number | undefined;
  prefer?: 'higher' | 'lower';
  winLabel?: string;
}> = [
  { key: 'brand', label: 'برند سازنده', extract: (p) => p.brand },
  { key: 'category', label: 'دسته‌بندی', extract: (p) => CATEGORY_LABELS[p.category] },
  { key: 'processor', label: 'پردازنده و کنترلر', extract: (p) => p.specs.processor },
  { key: 'ram', label: 'حافظه رم / معماری', extract: (p) => p.specs.ram },
  { key: 'storage', label: 'ظرفیت ذخیره‌سازی', extract: (p) => p.specs.storage },
  {
    key: 'display',
    label: 'نمایشگر و نرخ نوسازی',
    extract: (p) => p.specs.display,
    numericCompare: (p) => p.specs.refreshRateHz,
    prefer: 'higher',
    winLabel: 'نرخ نوسازی بالا',
  },
  {
    key: 'power',
    label: 'باتری و توان شارژ',
    extract: (p) => p.specs.batteryOrPower,
    numericCompare: (p) => p.specs.powerWatts,
    prefer: 'higher',
    winLabel: 'توان بالاتر',
  },
  { key: 'ports', label: 'درگاه‌ها و ارتباطات', extract: (p) => p.specs.ports },
  {
    key: 'weight',
    label: 'وزن و متریال بدنه',
    extract: (p) => p.specs.weight,
    numericCompare: (p) => p.specs.weightGrams,
    prefer: 'lower',
    winLabel: 'سبک‌تر',
  },
  { key: 'warranty', label: 'گارانتی و خدمات', extract: (p) => p.specs.warranty },
];

export function CompareView({
  products,
  compareIds,
  nowMs,
  onSetCompareIds,
  onAddToCart,
}: CompareViewProps) {
  const [highlightDiffs, setHighlightDiffs] = useState(true);
  const [onlyDiffs, setOnlyDiffs] = useState(false);

  const selectedProducts = useMemo(
    () =>
      compareIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [compareIds, products]
  );

  const availableToAdd = useMemo(
    () => products.filter((p) => !compareIds.includes(p.id)),
    [products, compareIds]
  );

  const applyPreset = (category: Product['category']) => {
    const matching = products.filter((p) => p.category === category).slice(0, 3).map((p) => p.id);
    if (matching.length > 0) {
      onSetCompareIds(matching);
    }
  };

  const handleAddProduct = (id: string) => {
    if (!id || compareIds.includes(id) || compareIds.length >= 4) return;
    onSetCompareIds([...compareIds, id]);
  };

  const handleSwapProduct = (oldId: string, newId: string) => {
    if (!newId) return;
    onSetCompareIds(compareIds.map((id) => (id === oldId ? newId : id)));
  };

  const handleRemoveProduct = (id: string) => {
    onSetCompareIds(compareIds.filter((item) => item !== id));
  };

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">مقایسه فنی و سخت‌افزاری محصولات</h1>
          <p className="text-sm text-zinc-600">
            تا ۴ دستگاه را کنار هم قرار دهید و مشخصات پردازنده، نمایشگر، توان شارژ و قیمت لحظه‌ای آن‌ها را بررسی کنید.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset('mobile')}
            className="px-3 py-1.5 text-xs font-medium border border-zinc-200 bg-white hover:bg-zinc-50 rounded-lg cursor-pointer"
          >
            مقایسه موبایل‌ها
          </button>
          <button
            type="button"
            onClick={() => applyPreset('laptop')}
            className="px-3 py-1.5 text-xs font-medium border border-zinc-200 bg-white hover:bg-zinc-50 rounded-lg cursor-pointer"
          >
            مقایسه لپ‌تاپ‌ها
          </button>
          <button
            type="button"
            onClick={() => applyPreset('charger')}
            className="px-3 py-1.5 text-xs font-medium border border-zinc-200 bg-white hover:bg-zinc-50 rounded-lg cursor-pointer"
          >
            مقایسه شارژر و پاوربانک
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={highlightDiffs}
              onChange={(e) => setHighlightDiffs(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
            />
            <span>برجسته‌سازی ردیف‌های متفاوت</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyDiffs}
              onChange={(e) => setOnlyDiffs(e.target.checked)}
              className="rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
            />
            <span>فقط نمایش تفاوت‌ها</span>
          </label>
        </div>

        {compareIds.length < 4 && availableToAdd.length > 0 && (
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-600" />
            <select
              value=""
              onChange={(e) => handleAddProduct(e.target.value)}
              aria-label="افزودن کالا به مقایسه"
              className="px-3 py-2 text-xs font-medium border border-zinc-200 rounded-lg bg-zinc-50 focus:outline-none focus:border-blue-600 cursor-pointer"
            >
              <option value="">+ افزودن دستگاه به جدول مقایسه ({toPersianDigits(4 - compareIds.length)} ظرفیت باقی‌مانده)</option>
              {availableToAdd.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.brand})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {selectedProducts.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-4">
          <p className="text-lg font-bold text-zinc-950">هنوز محصولی برای مقایسه انتخاب نشده است</p>
          <p className="text-sm text-zinc-500 max-w-md mx-auto">
            از منوی بالا دستگاه‌ها را اضافه کنید یا یکی از مقایسه‌های آماده موبایل، لپ‌تاپ یا شارژرها را انتخاب نمایید.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-zinc-200 rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-right">
            <thead>
              <tr className="border-b border-zinc-200 align-top">
                <th className="w-48 p-5 text-xs font-semibold text-zinc-500 bg-zinc-50/70">
                  مشخصات دستگاه ({toPersianDigits(selectedProducts.length)} مورد)
                </th>
                {selectedProducts.map((product) => {
                  const pricing = getEffectivePrice(product, nowMs);
                  return (
                    <th key={product.id} className="p-5 border-r border-zinc-200 min-w-[220px] font-normal">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={product.id}
                            onChange={(e) => handleSwapProduct(product.id, e.target.value)}
                            aria-label="تغییر دستگاه"
                            className="text-xs text-zinc-600 border border-zinc-200 rounded-md px-2 py-1 max-w-[165px] truncate bg-white cursor-pointer"
                          >
                            <option value={product.id}>{product.name}</option>
                            {availableToAdd.map((alt) => (
                              <option key={alt.id} value={alt.id}>
                                {alt.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRemoveProduct(product.id)}
                            aria-label="حذف از مقایسه"
                            className="p-1.5 text-zinc-400 hover:text-red-600 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <ProductVisual product={product} className="aspect-[4/3] rounded-lg border border-zinc-200" />

                        <div className="space-y-1">
                          <h3 className="text-sm font-bold text-zinc-950 line-clamp-2">{product.name}</h3>
                          <div className="text-sm font-extrabold text-zinc-950 tabular-nums">
                            {formatToman(pricing.effectivePrice)}
                          </div>
                          {pricing.isFlashActive && (
                            <div className="text-[11px] text-red-600 font-medium">
                              تخفیف لحظه‌ای {toPersianDigits(pricing.discountPercent)}٪ فعال
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => onAddToCart(product, product.variants[0] || 'استاندارد')}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-200 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{product.stock > 0 ? 'افزودن به سبد' : 'ناموجود'}</span>
                        </button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-zinc-200 text-sm">
              {SPEC_ROWS.map((row) => {
                const values = selectedProducts.map((p) => row.extract(p));
                const allSame = new Set(values).size <= 1;
                if (onlyDiffs && allSame && selectedProducts.length > 1) return null;

                // Determine numeric leader if applicable
                let bestVal: number | undefined;
                if (row.numericCompare && selectedProducts.length > 1) {
                  const nums = selectedProducts
                    .map((p) => row.numericCompare!(p))
                    .filter((n): n is number => typeof n === 'number' && n > 0);
                  if (nums.length >= 2 && new Set(nums).size > 1) {
                    bestVal = row.prefer === 'lower' ? Math.min(...nums) : Math.max(...nums);
                  }
                }

                return (
                  <tr
                    key={row.key}
                    className={
                      highlightDiffs && !allSame && selectedProducts.length > 1
                        ? 'bg-blue-50/35'
                        : 'bg-white'
                    }
                  >
                    <td className="p-4 text-xs font-semibold text-zinc-600 bg-zinc-50/70">{row.label}</td>
                    {selectedProducts.map((p) => {
                      const val = row.extract(p);
                      const num = row.numericCompare ? row.numericCompare(p) : undefined;
                      const isWinner = bestVal !== undefined && num === bestVal;
                      return (
                        <td key={p.id} className="p-4 border-r border-zinc-200 text-zinc-900 align-top">
                          <div className="font-medium leading-relaxed">{val}</div>
                          {isWinner && row.winLabel && (
                            <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                              {row.winLabel}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
