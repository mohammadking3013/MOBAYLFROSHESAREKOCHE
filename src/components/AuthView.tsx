import { Eye, EyeOff, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { CaptchaChallenge, Order, UserPublic } from '../types';
import { formatToman, ORDER_STATUS_LABELS, toPersianDigits } from '../utils/format';
import type { AppView } from './TopBar';

interface AuthViewProps {
  currentUser: UserPublic | null;
  authToken: string | null;
  adminClaimed: boolean;
  onAuthSuccess: (token: string, user: UserPublic, claimedAdminNow?: boolean) => void;
  onLogout: () => void;
  onNavigate: (view: AppView) => void;
}

export function AuthView({
  currentUser,
  authToken,
  adminClaimed,
  onAuthSuccess,
  onLogout,
  onNavigate,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'setup-admin'>(
    !adminClaimed ? 'setup-admin' : 'login'
  );
  const [mobile, setMobile] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadCaptcha = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/captcha');
      if (res.ok) {
        const data = (await res.json()) as CaptchaChallenge;
        setCaptcha(data);
        setCaptchaAnswer('');
      }
    } catch {
      // Ignore network hiccup
    }
  }, []);

  useEffect(() => {
    if (!currentUser) {
      loadCaptcha();
    }
  }, [currentUser, mode, loadCaptcha]);

  useEffect(() => {
    if (!currentUser || !authToken) return;
    setOrdersLoading(true);
    fetch('/api/my-orders', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setMyOrders(d.orders || []))
      .catch(() => {})
      .finally(() => setOrdersLoading(false));
  }, [currentUser, authToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!captcha) return;
    setError('');
    setLoading(true);
    try {
      const endpoint =
        mode === 'login'
          ? '/api/auth/login'
          : mode === 'register'
            ? '/api/auth/register'
            : '/api/auth/setup-admin';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile,
          fullName: mode === 'login' ? undefined : fullName,
          password,
          captchaId: captcha.captchaId,
          captchaAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'خطا در احراز هویت.');
        loadCaptcha();
        return;
      }
      onAuthSuccess(data.token, data.user, mode === 'setup-admin');
    } catch {
      setError('خطا در برقراری ارتباط با سرور.');
      loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  if (currentUser) {
    return (
      <section className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-zinc-500 flex items-center gap-2">
              <span>{currentUser.role === 'admin' ? 'مدیر فروشگاه' : 'حساب کاربری خریدار'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tech" dir="ltr">
                {currentUser.mobile}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-zinc-950">{currentUser.fullName}</h1>
          </div>

          <div className="flex items-center gap-3">
            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                ورود به پنل مدیریت
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-zinc-300 text-zinc-800 hover:bg-zinc-50 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از حساب</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-zinc-950">سفارش‌های من</h2>
          {ordersLoading ? (
            <p className="text-sm text-zinc-500">در حال بارگذاری سفارش‌ها...</p>
          ) : myOrders.length === 0 ? (
            <p className="text-sm text-zinc-500">هنوز سفارشی با این حساب ثبت نشده است.</p>
          ) : (
            <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl">
              {myOrders.map((order) => (
                <div key={order.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                  <div className="space-y-1">
                    <div className="font-bold text-zinc-950">
                      کد پیگیری: <span className="font-mono-tech">{order.trackingCode}</span>
                    </div>
                    <div className="text-xs text-zinc-500">
                      {toPersianDigits(order.items.length)} قلم کالا · {order.city} ·{' '}
                      {ORDER_STATUS_LABELS[order.status]}
                    </div>
                  </div>
                  <div className="font-bold text-zinc-950 tabular-nums">{formatToman(order.totalAmount)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[520px] mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-zinc-950">ورود و احراز هویت امن</h1>
          <p className="text-xs text-zinc-500 leading-relaxed">
            ورود به پنل مدیریت و حساب کاربری از طریق شماره موبایل، رمز عبور و کد امنیتی انجام می‌شود.
          </p>
        </div>

        {/* Segmented Mode Selector */}
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            ورود با موبایل
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            ثبت‌نام خریدار
          </button>
          {!adminClaimed && (
            <button
              type="button"
              onClick={() => {
                setMode('setup-admin');
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'setup-admin'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              تنظیم حساب مدیر
            </button>
          )}
        </div>

        {mode === 'setup-admin' && !adminClaimed && (
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 leading-relaxed flex gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              اولین راه‌اندازی: هنوز مدیر فروشگاه ثبت نشده است. با تکمیل فرم زیر، حساب مدیر کل را ایجاد کرده و بلافاصله به پنل مدیریت و ویرایش کالاها دسترسی داشته باشید.
            </span>
          </div>
        )}

        {error && (
          <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'login' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                {mode === 'setup-admin' ? 'نام مدیر فروشگاه' : 'نام و نام خانوادگی'}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                placeholder="مثلاً: علیرضا کریمی"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">شماره موبایل</label>
            <input
              type="tel"
              dir="ltr"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tech border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="09123456789"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              رمز عبور {mode !== 'login' && '(حداقل ۸ کاراکتر)'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                required
                minLength={mode === 'login' ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tech border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
                placeholder="••••••••"
              />
              <button
                type="button"
                aria-label="نمایش یا مخفی کردن رمز"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Security Code (SVG Captcha) */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-semibold text-zinc-700">کد امنیتی تصویری</label>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-12 bg-zinc-100 border border-zinc-300 rounded-lg overflow-hidden flex items-center justify-center select-none">
                {captcha ? (
                  <svg viewBox="0 0 190 52" className="w-full h-full max-w-[190px]" aria-label="کد امنیتی">
                    {captcha.lines.map((ln, idx) => (
                      <line
                        key={idx}
                        x1={ln.x1}
                        y1={ln.y1}
                        x2={ln.x2}
                        y2={ln.y2}
                        stroke="#A1A1AA"
                        strokeWidth="1.2"
                        opacity="0.7"
                      />
                    ))}
                    {captcha.glyphs.map((g, idx) => (
                      <text
                        key={idx}
                        x={g.x}
                        y={g.y}
                        fill="#18181B"
                        fontSize="24"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                        transform={`rotate(${g.rotate} ${g.x} ${g.y}) scale(${g.scale})`}
                      >
                        {g.char}
                      </text>
                    ))}
                  </svg>
                ) : (
                  <span className="text-xs text-zinc-400">در حال بارگذاری...</span>
                )}
              </div>

              <button
                type="button"
                onClick={loadCaptcha}
                aria-label="تولید کد امنیتی جدید"
                className="h-12 px-3 border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              dir="ltr"
              required
              autoComplete="off"
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-tech uppercase tracking-widest border border-zinc-300 rounded-lg focus:outline-none focus:border-blue-600"
              placeholder="کد ۵ کاراکتری تصویر را وارد کنید"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {loading
              ? 'در حال بررسی...'
              : mode === 'login'
                ? 'ورود به حساب'
                : mode === 'register'
                  ? 'ایجاد حساب خریدار'
                  : 'ثبت مدیر و ورود به پنل مدیریت'}
          </button>
        </form>
      </div>
    </section>
  );
}
