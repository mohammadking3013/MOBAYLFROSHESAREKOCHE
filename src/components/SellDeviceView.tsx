import { CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ProductCategory, SellSubmission, UserPublic } from '../types';
import { CATEGORY_LABELS, formatToman } from '../utils/format';

interface SellDeviceViewProps {
  currentUser: UserPublic | null;
  authToken: string | null;
}

export function SellDeviceView({ currentUser, authToken }: SellDeviceViewProps) {
  const [sellerName, setSellerName] = useState(currentUser?.fullName || '');
  const [sellerMobile, setSellerMobile] = useState(currentUser?.mobile || '');
  const [deviceName, setDeviceName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('mobile');
  const [condition, setCondition] = useState<'نو آکبند' | 'در حد نو'>('در حد نو');
  const [askingPrice, setAskingPrice] = useState('');
  const [specsSummary, setSpecsSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<SellSubmission | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;

      const res = await fetch('/api/sell-requests', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sellerName,
          sellerMobile,
          deviceName,
          brand,
          category,
          condition,
          askingPrice: Number(askingPrice),
          specsSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در ثبت آگهی فروش.');
        return;
      }
      setSubmitted(data.submission);
      setDeviceName('');
      setBrand('');
      setAskingPrice('');
      setSpecsSummary('');
    } catch {
      setError('خطا در ارتباط با سرور.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">فروش دستگاه و تجهیزات به مدار شاپ</h1>
        <p className="text-sm text-zinc-600 leading-relaxed">
          موبایل، لپ‌تاپ یا تجهیزات الکترونیکی خود را برای فروش ثبت کنید. پس از بررسی و تأیید کارشناسان در پنل مدیریت، دستگاه با ضمانت مدار شاپ در فروشگاه منتشر می‌شود.
        </p>
      </div>

      {submitted && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>آگهی فروش شما با موفقیت ثبت شد و در صف بررسی مدیر قرار گرفت</span>
          </div>
          <p className="text-xs text-zinc-700">
            کد درخواست: <span className="font-mono-tech font-semibold">{submitted.id}</span> · دستگاه: {submitted.deviceName} · قیمت پیشنهادی: {formatToman(submitted.askingPrice)}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
        {error && (
          <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">نام و نام خانوادگی فروشنده</label>
            <input
              type="text"
              required
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="نام کامل شما"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">شماره موبایل تماس</label>
            <input
              type="tel"
              dir="ltr"
              required
              value={sellerMobile}
              onChange={(e) => setSellerMobile(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tech border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="09123456789"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">نام و مدل دقیق دستگاه</label>
            <input
              type="text"
              required
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="مثلاً: آیفون ۱۵ پرو ۲۵۶ گیگابایت"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">برند</label>
            <input
              type="text"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="اپل / سامسونگ / ایسوس"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">دسته‌بندی</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
            >
              {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((k) => (
                <option key={k} value={k}>
                  {CATEGORY_LABELS[k]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">وضعیت سلامت</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as 'نو آکبند' | 'در حد نو')}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
            >
              <option value="در حد نو">در حد نو (کارکرده سالم)</option>
              <option value="نو آکبند">نو آکبند</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">قیمت پیشنهادی (تومان)</label>
            <input
              type="number"
              min={100000}
              required
              dir="ltr"
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tech border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="45000000"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1.5">توضیحات فنی، سلامت باتری و اقلام همراه</label>
          <textarea
            rows={4}
            required
            value={specsSummary}
            onChange={(e) => setSpecsSummary(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
            placeholder="سلامت باتری، وضعیت جعبه و شارژر اصلی، بدون بازشدگی یا تعمیر..."
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          {submitting ? 'در حال ارسال...' : 'ثبت آگهی برای بررسی و انتشار'}
        </button>
      </form>
    </section>
  );
}
