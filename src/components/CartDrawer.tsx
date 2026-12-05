import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Order, Product, UserPublic } from '../types';
import { formatToman, getEffectivePrice, toPersianDigits } from '../utils/format';
import { ProductVisual } from './ProductVisual';

export interface CartEntry {
  productId: string;
  variant: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  products: Product[];
  nowMs: number;
  currentUser: UserPublic | null;
  authToken: string | null;
  onUpdateQty: (productId: string, variant: string, delta: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onOrderSuccess: (order: Order, updatedProducts: Product[]) => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  nowMs,
  currentUser,
  authToken,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: CartDrawerProps) {
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'shipping' | 'receipt'>('cart');
  const [customerName, setCustomerName] = useState(currentUser?.fullName || '');
  const [customerMobile, setCustomerMobile] = useState(currentUser?.mobile || '');
  const [city, setCity] = useState('تهران');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const detailedItems = cart
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      if (!product) return null;
      const pricing = getEffectivePrice(product, nowMs);
      return { entry, product, pricing };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = detailedItems.reduce((sum, item) => sum + item.product.price * item.entry.quantity, 0);
  const totalAmount = detailedItems.reduce(
    (sum, item) => sum + item.pricing.effectivePrice * item.entry.quantity,
    0
  );
  const totalSavings = subtotal - totalAmount;

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerMobile,
          city,
          address,
          postalCode,
          paymentMethod,
          items: cart,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در ثبت سفارش.');
        return;
      }
      setConfirmedOrder(data.order);
      setCheckoutStep('receipt');
      onOrderSuccess(data.order, data.products);
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setCheckoutStep('cart');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-950/40 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-white h-full border-r border-zinc-200 flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-950">
            {checkoutStep === 'cart'
              ? 'سبد خرید'
              : checkoutStep === 'shipping'
                ? 'تکمیل نشانی و پرداخت'
                : 'رسید ثبت سفارش'}
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="بستن"
            className="p-2 text-zinc-500 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {checkoutStep === 'receipt' && confirmedOrder ? (
            <div className="space-y-5">
              <div className="p-5 border border-emerald-200 bg-emerald-50/70 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-700 font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>سفارش شما با موفقیت ثبت شد</span>
                </div>
                <p className="text-sm text-zinc-700">
                  کد پیگیری: <span className="font-mono-tech font-semibold text-zinc-950">{confirmedOrder.trackingCode}</span>
                </p>
                <p className="text-xs text-zinc-600">
                  تحویل‌گیرنده: {confirmedOrder.customerName} · {confirmedOrder.city}
                </p>
              </div>

              <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200">
                {confirmedOrder.items.map((item) => (
                  <div key={`${item.productId}-${item.variant}`} className="p-4 flex justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-zinc-900">{item.name}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {item.variant} · تعداد: {toPersianDigits(item.quantity)}
                      </p>
                    </div>
                    <div className="text-left tabular-nums font-medium text-zinc-900 whitespace-nowrap">
                      {formatToman(item.unitPrice * item.quantity)}
                    </div>
                  </div>
                ))}
                <div className="p-4 bg-zinc-50 flex justify-between font-bold text-zinc-950">
                  <span>مبلغ نهایی پرداختی</span>
                  <span className="tabular-nums">{formatToman(confirmedOrder.totalAmount)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full py-3 px-4 bg-zinc-950 text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer"
              >
                بازگشت به فروشگاه
              </button>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <p className="text-base font-semibold text-zinc-900">سبد خرید شما خالی است</p>
              <p className="text-sm text-zinc-500 max-w-xs">
                می‌توانید از بخش فروشگاه، موبایل، لپ‌تاپ یا شارژرهای GaN را به سبد خرید اضافه کنید.
              </p>
            </div>
          ) : checkoutStep === 'cart' ? (
            <div className="space-y-4">
              {detailedItems.map(({ entry, product, pricing }) => (
                <div
                  key={`${entry.productId}-${entry.variant}`}
                  className="flex gap-4 pb-4 border-b border-zinc-200 last:border-b-0"
                >
                  <ProductVisual product={product} className="w-20 h-20 rounded-lg shrink-0 border border-zinc-200" />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950 truncate">{product.name}</h3>
                      <button
                        type="button"
                        aria-label="حذف کالا"
                        onClick={() => onRemoveItem(entry.productId, entry.variant)}
                        className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 truncate">{entry.variant}</p>
                    <div className="flex items-center justify-between pt-1">
                      <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.productId, entry.variant, 1)}
                          disabled={entry.quantity >= product.stock}
                          className="p-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">
                          {toPersianDigits(entry.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.productId, entry.variant, -1)}
                          className="p-1.5 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-left">
                        {pricing.isFlashActive && (
                          <div className="text-[11px] text-zinc-400 line-through tabular-nums">
                            {formatToman(product.price * entry.quantity)}
                          </div>
                        )}
                        <div className="text-sm font-bold text-zinc-950 tabular-nums">
                          {formatToman(pricing.effectivePrice * entry.quantity)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {error && (
                <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">نام و نام خانوادگی تحویل‌گیرنده</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                  placeholder="مثلاً: سهراب راد"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">شماره موبایل هماهنگی</label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono-tech border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                  placeholder="09123456789"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">شهر</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">کد پستی (اختیاری)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono-tech border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                    placeholder="1439912345"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">نشانی دقیق پستی</label>
                <textarea
                  rows={3}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                  placeholder="خیابان، کوچه، پلاک، واحد"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">روش تسویه</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`py-2.5 px-3 text-xs font-semibold border rounded-lg cursor-pointer ${
                      paymentMethod === 'online'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-zinc-200 text-zinc-700'
                    }`}
                  >
                    پرداخت اینترنتی آنی
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`py-2.5 px-3 text-xs font-semibold border rounded-lg cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-zinc-200 text-zinc-700'
                    }`}
                  >
                    پرداخت در محل (تحویل)
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {detailedItems.length > 0 && checkoutStep !== 'receipt' && (
          <div className="p-6 border-t border-zinc-200 bg-zinc-50 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>جمع کل کالاها</span>
                <span className="tabular-nums">{formatToman(subtotal)}</span>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-red-600 font-medium">
                  <span>سود شما از تخفیف لحظه‌ای</span>
                  <span className="tabular-nums">- {formatToman(totalSavings)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-zinc-950 pt-1.5 border-t border-zinc-200">
                <span>مبلغ قابل پرداخت</span>
                <span className="tabular-nums">{formatToman(totalAmount)}</span>
              </div>
            </div>

            {checkoutStep === 'cart' ? (
              <button
                type="button"
                onClick={() => {
                  if (currentUser) {
                    if (!customerName) setCustomerName(currentUser.fullName);
                    if (!customerMobile) setCustomerMobile(currentUser.mobile);
                  }
                  setCheckoutStep('shipping');
                }}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                ادامه و ثبت نشانی ارسال
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('cart')}
                  className="px-4 py-3 text-sm font-semibold text-zinc-700 border border-zinc-300 bg-white rounded-lg hover:bg-zinc-100 cursor-pointer"
                >
                  بازگشت
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {submitting ? 'در حال ثبت...' : 'تأیید و ثبت نهایی سفارش'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
