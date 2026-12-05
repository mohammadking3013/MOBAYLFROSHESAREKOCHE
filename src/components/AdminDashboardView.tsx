import {
  Check,
  Edit3,
  LayoutDashboard,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Order, Product, ProductCategory, SellSubmission, VisualPreset } from '../types';
import {
  CATEGORY_LABELS,
  formatCountdown,
  formatToman,
  getEffectivePrice,
  ORDER_STATUS_LABELS,
  STUDIO_IMAGE_OPTIONS,
  toPersianDigits,
} from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface AdminDashboardViewProps {
  products: Product[];
  nowMs: number;
  authToken: string;
  onProductsChanged: (products: Product[]) => void;
}

type AdminTab = 'overview' | 'products' | 'flash-deals' | 'orders';

interface ProductFormState {
  id?: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  condition: 'نو آکبند' | 'در حد نو';
  price: string;
  stock: string;
  imageUrl: string;
  visualPreset: VisualPreset;
  shortSummary: string;
  variantsText: string;
  featured: boolean;
  processor: string;
  ram: string;
  storage: string;
  display: string;
  batteryOrPower: string;
  ports: string;
  weight: string;
  warranty: string;
  powerWatts: string;
  refreshRateHz: string;
  weightGrams: string;
}

function emptyProductForm(): ProductFormState {
  return {
    sku: '',
    name: '',
    brand: '',
    category: 'mobile',
    condition: 'نو آکبند',
    price: '',
    stock: '10',
    imageUrl: STUDIO_IMAGE_OPTIONS[0].url,
    visualPreset: 'image',
    shortSummary: '',
    variantsText: 'نسخه استاندارد',
    featured: false,
    processor: '',
    ram: '',
    storage: '',
    display: '',
    batteryOrPower: '',
    ports: '',
    weight: '',
    warranty: '۱۸ ماه گارانتی مدار شاپ',
    powerWatts: '',
    refreshRateHz: '',
    weightGrams: '',
  };
}

function productToForm(p: Product): ProductFormState {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    category: p.category,
    condition: p.condition,
    price: String(p.price),
    stock: String(p.stock),
    imageUrl: p.imageUrl || '',
    visualPreset: p.visualPreset,
    shortSummary: p.shortSummary,
    variantsText: p.variants.join(' | '),
    featured: Boolean(p.featured),
    processor: p.specs.processor,
    ram: p.specs.ram,
    storage: p.specs.storage,
    display: p.specs.display,
    batteryOrPower: p.specs.batteryOrPower,
    ports: p.specs.ports,
    weight: p.specs.weight,
    warranty: p.specs.warranty,
    powerWatts: p.specs.powerWatts ? String(p.specs.powerWatts) : '',
    refreshRateHz: p.specs.refreshRateHz ? String(p.specs.refreshRateHz) : '',
    weightGrams: p.specs.weightGrams ? String(p.specs.weightGrams) : '',
  };
}

export function AdminDashboardView({
  products,
  nowMs,
  authToken,
  onProductsChanged,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [formState, setFormState] = useState<ProductFormState>(emptyProductForm());
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Flash deal config per product row
  const [flashInputs, setFlashInputs] = useState<Record<string, { discount: number; minutes: number; label: string }>>({});

  // Orders & Sell submissions
  const [orders, setOrders] = useState<Order[]>([]);
  const [sellSubmissions, setSellSubmissions] = useState<SellSubmission[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const loadOrdersAndSubmissions = async () => {
    setLoadingAdminData(true);
    try {
      const [ordRes, sellRes] = await Promise.all([
        fetch('/api/admin/orders', { headers: { Authorization: `Bearer ${authToken}` } }),
        fetch('/api/admin/sell-requests', { headers: { Authorization: `Bearer ${authToken}` } }),
      ]);
      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(d.orders || []);
      }
      if (sellRes.ok) {
        const d = await sellRes.json();
        setSellSubmissions(d.submissions || []);
      }
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    loadOrdersAndSubmissions();
  }, [authToken]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, categoryFilter]);

  const stats = useMemo(() => {
    const activeFlashCount = products.filter((p) => getEffectivePrice(p, nowMs).isFlashActive).length;
    const lowStockCount = products.filter((p) => p.stock <= 5).length;
    const totalSales = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    return {
      totalProducts: products.length,
      activeFlashCount,
      lowStockCount,
      totalOrders: orders.length,
      totalSales,
      pendingSellCount: sellSubmissions.filter((s) => s.status === 'pending').length,
    };
  }, [products, nowMs, orders, sellSubmissions]);

  const openCreateModal = () => {
    setFormState(emptyProductForm());
    setEditorOpen(true);
  };

  const openEditModal = (product: Product) => {
    setFormState(productToForm(product));
    setEditorOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        sku: formState.sku,
        name: formState.name,
        brand: formState.brand,
        category: formState.category,
        condition: formState.condition,
        price: Number(formState.price),
        stock: Number(formState.stock),
        imageUrl: formState.imageUrl.trim() || undefined,
        visualPreset: formState.imageUrl.trim() ? 'image' : formState.visualPreset,
        shortSummary: formState.shortSummary,
        variants: formState.variantsText
          .split('|')
          .map((s) => s.trim())
          .filter(Boolean),
        featured: formState.featured,
        specs: {
          processor: formState.processor || '—',
          ram: formState.ram || '—',
          storage: formState.storage || '—',
          display: formState.display || '—',
          batteryOrPower: formState.batteryOrPower || '—',
          ports: formState.ports || '—',
          weight: formState.weight || '—',
          warranty: formState.warranty || '۱۸ ماه گارانتی مدار شاپ',
          powerWatts: Number(formState.powerWatts) || undefined,
          refreshRateHz: Number(formState.refreshRateHz) || undefined,
          weightGrams: Number(formState.weightGrams) || undefined,
        },
      };

      const isEdit = Boolean(formState.id);
      const url = isEdit ? `/api/products/${formState.id}` : '/api/products';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'خطا در ذخیره محصول.' });
        return;
      }

      if (isEdit) {
        onProductsChanged(products.map((p) => (p.id === data.product.id ? data.product : p)));
        setFeedback({ type: 'ok', text: `تغییرات کالای «${data.product.name}» با موفقیت ذخیره شد.` });
      } else {
        onProductsChanged([data.product, ...products]);
        setFeedback({ type: 'ok', text: `کالای جدید «${data.product.name}» به فروشگاه اضافه شد.` });
      }
      setEditorOpen(false);
    } catch {
      setFeedback({ type: 'err', text: 'خطا در برقراری ارتباط با سرور.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        onProductsChanged(products.filter((p) => p.id !== product.id));
        setFeedback({ type: 'ok', text: `محصول «${product.name}» حذف شد.` });
      }
    } catch {
      setFeedback({ type: 'err', text: 'حذف محصول با خطا مواجه شد.' });
    }
  };

  const handleToggleFlashDeal = async (product: Product, activate: boolean) => {
    const cfg = flashInputs[product.id] || {
      discount: product.flashDeal?.discountPercent || 12,
      minutes: 60,
      label: product.flashDeal?.label || 'تخفیف لحظه‌ای ویژه',
    };

    try {
      const res = await fetch(`/api/products/${product.id}/flash-deal`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          active: activate,
          discountPercent: cfg.discount,
          durationMinutes: cfg.minutes,
          label: cfg.label,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onProductsChanged(products.map((p) => (p.id === data.product.id ? data.product : p)));
        setFeedback({
          type: 'ok',
          text: activate
            ? `تخفیف لحظه‌ای ${toPersianDigits(cfg.discount)}٪ روی «${product.name}» فعال شد.`
            : `تخفیف لحظه‌ای «${product.name}» متوقف شد.`,
        });
      } else {
        setFeedback({ type: 'err', text: data.error || 'خطا در بروزرسانی تخفیف.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'خطا در ارتباط با سرور.' });
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    }
  };

  const handleSubmissionDecision = async (id: string, status: 'approved' | 'rejected') => {
    const res = await fetch(`/api/admin/sell-requests/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setSellSubmissions((prev) => prev.map((s) => (s.id === id ? data.submission : s)));
      if (data.products) {
        onProductsChanged(data.products);
      }
      setFeedback({
        type: 'ok',
        text: status === 'approved' ? 'دستگاه تأیید و در فروشگاه منتشر شد.' : 'آگهی فروش رد شد.',
      });
    }
  };

  const tabTitles: Record<AdminTab, string> = {
    overview: 'نمای کلی فروشگاه',
    products: 'مدیریت و ویرایش محصولات',
    'flash-deals': 'کنترل تخفیف‌های لحظه‌ای',
    orders: 'سفارش‌ها و آگهی‌های فروش',
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar (240px desktop feel) */}
        <aside className="lg:col-span-3 bg-white border border-zinc-200 rounded-2xl p-4 space-y-1.5">
          <div className="px-3 py-2 text-xs font-semibold text-zinc-500">پنل مدیریت مدار شاپ</div>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'overview' ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>نمای کلی و آمار</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'products' ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>مدیریت و ویرایش کالاها</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('flash-deals')}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'flash-deals' ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" />
            <span>تخفیف‌های لحظه‌ای</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              activeTab === 'orders' ? 'bg-zinc-950 text-white' : 'text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShoppingCart className="w-4 h-4 shrink-0" />
              <span>سفارش‌ها و فروشندگان</span>
            </span>
            {stats.pendingSellCount > 0 && (
              <span className="text-xs font-mono-tech tabular-nums bg-blue-600 text-white px-1.5 py-0.5 rounded">
                {toPersianDigits(stats.pendingSellCount)}
              </span>
            )}
          </button>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {/* Top Breadcrumb Bar */}
          <div className="bg-white border border-zinc-200 rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <span className="text-zinc-400">مدیریت</span>
              <span className="mx-2 text-zinc-300">/</span>
              <span className="font-bold text-zinc-950">{tabTitles[activeTab]}</span>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن محصول جدید</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`p-4 text-xs font-semibold rounded-xl border ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1">
                <p className="text-xs text-zinc-500">تعداد کل کالاهای کاتالوگ</p>
                <p className="text-2xl font-extrabold text-zinc-950 tabular-nums">
                  {toPersianDigits(stats.totalProducts)} کالا
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1">
                <p className="text-xs text-zinc-500">تخفیف‌های لحظه‌ای فعال</p>
                <p className="text-2xl font-extrabold text-red-600 tabular-nums">
                  {toPersianDigits(stats.activeFlashCount)} مورد
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1">
                <p className="text-xs text-zinc-500">مجموع فروش ثبت‌شده</p>
                <p className="text-2xl font-extrabold text-zinc-950 tabular-nums">
                  {formatToman(stats.totalSales)}
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1">
                <p className="text-xs text-zinc-500">تعداد سفارش‌های مشتریان</p>
                <p className="text-2xl font-extrabold text-zinc-950 tabular-nums">
                  {toPersianDigits(stats.totalOrders)} سفارش
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1">
                <p className="text-xs text-zinc-500">کالاهای با موجودی کم (≤ ۵)</p>
                <p className="text-2xl font-extrabold text-amber-600 tabular-nums">
                  {toPersianDigits(stats.lowStockCount)} کالا
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-1">
                <p className="text-xs text-zinc-500">آگهی‌های فروش در انتظار بررسی</p>
                <p className="text-2xl font-extrabold text-blue-600 tabular-nums">
                  {toPersianDigits(stats.pendingSellCount)} درخواست
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS & EDITING */}
          {activeTab === 'products' && (
            <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجو بر اساس نام، برند یا کد SKU..."
                    className="w-full pr-9 pl-3 py-2 text-xs border border-zinc-200 rounded-lg bg-zinc-50 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
                  className="px-3 py-2 text-xs border border-zinc-200 rounded-lg bg-white cursor-pointer"
                >
                  <option value="all">همه دسته‌ها</option>
                  {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((k) => (
                    <option key={k} value={k}>
                      {CATEGORY_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
                      <th className="py-3 px-4 font-semibold">کالا</th>
                      <th className="py-3 px-4 font-semibold">دسته</th>
                      <th className="py-3 px-4 font-semibold">قیمت پایه</th>
                      <th className="py-3 px-4 font-semibold">موجودی</th>
                      <th className="py-3 px-4 font-semibold">عملیات ویرایش</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-sm">
                    {filteredProducts.map((product) => {
                      const pricing = getEffectivePrice(product, nowMs);
                      return (
                        <tr key={product.id} className="hover:bg-zinc-50/70">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <ProductVisual
                                product={product}
                                className="w-12 h-12 rounded-lg border border-zinc-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-zinc-950 truncate max-w-[240px]">{product.name}</p>
                                <p className="text-xs text-zinc-500">
                                  {product.brand} · <span className="font-mono-tech">{product.sku}</span>
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-zinc-700 whitespace-nowrap">
                            {CATEGORY_LABELS[product.category]}
                          </td>
                          <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                            <div className="font-semibold text-zinc-950">{formatToman(product.price)}</div>
                            {pricing.isFlashActive && (
                              <div className="text-[11px] text-red-600">
                                تخفیف {toPersianDigits(pricing.discountPercent)}٪ فعال
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 tabular-nums text-xs font-semibold">
                            <span className={product.stock <= 5 ? 'text-amber-700' : 'text-emerald-700'}>
                              {toPersianDigits(product.stock)} عدد
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(product)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-zinc-900 border border-zinc-300 bg-white hover:bg-zinc-100 rounded-lg cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>ویرایش</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                aria-label={`حذف ${product.name}`}
                                className="p-1.5 text-zinc-400 hover:text-red-600 border border-transparent hover:border-red-200 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE FLASH DEAL CONTROLLER */}
          {activeTab === 'flash-deals' && (
            <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-200">
              <div className="p-5">
                <h2 className="text-base font-bold text-zinc-950">مدیریت سیستم تخفیف لحظه‌ای</h2>
                <p className="text-xs text-zinc-500 mt-1">
                  برای هر دستگاه درصد تخفیف و مدت‌زمان دلخواه را تنظیم و بلافاصله روی فروشگاه فعال یا متوقف کنید.
                </p>
              </div>

              {products.map((product) => {
                const pricing = getEffectivePrice(product, nowMs);
                const cfg = flashInputs[product.id] || {
                  discount: product.flashDeal?.discountPercent || 15,
                  minutes: 60,
                  label: product.flashDeal?.label || 'تخفیف لحظه‌ای ویژه',
                };
                const setCfg = (patch: Partial<typeof cfg>) =>
                  setFlashInputs((prev) => ({ ...prev, [product.id]: { ...cfg, ...patch } }));

                return (
                  <div key={product.id} className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductVisual product={product} className="w-12 h-12 rounded-lg border border-zinc-200 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-zinc-950 truncate">{product.name}</p>
                        <p className="text-xs text-zinc-500 tabular-nums">
                          قیمت پایه: {formatToman(product.price)}
                          {pricing.isFlashActive && (
                            <>
                              {' '}
                              · <span className="text-red-600 font-semibold">فعال ({formatCountdown(pricing.remainingMs)})</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5 border border-zinc-200 rounded-lg px-2.5 py-1.5">
                        <span className="text-xs text-zinc-500">درصد:</span>
                        <input
                          type="number"
                          min={1}
                          max={80}
                          dir="ltr"
                          value={cfg.discount}
                          onChange={(e) => setCfg({ discount: Number(e.target.value) })}
                          className="w-12 text-xs font-mono-tech font-semibold text-zinc-950 focus:outline-none"
                        />
                      </div>

                      <select
                        value={cfg.minutes}
                        onChange={(e) => setCfg({ minutes: Number(e.target.value) })}
                        className="px-2.5 py-1.5 text-xs border border-zinc-200 rounded-lg bg-white cursor-pointer"
                      >
                        <option value={15}>۱۵ دقیقه</option>
                        <option value={60}>۱ ساعت</option>
                        <option value={360}>۶ ساعت</option>
                        <option value={1440}>۲۴ ساعت</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleToggleFlashDeal(product, true)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        {pricing.isFlashActive ? 'بروزرسانی زمان' : 'فعال‌سازی'}
                      </button>

                      {pricing.isFlashActive && (
                        <button
                          type="button"
                          onClick={() => handleToggleFlashDeal(product, false)}
                          className="px-3 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          توقف
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: ORDERS & SELL SUBMISSIONS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              {/* Orders */}
              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-zinc-200">
                  <h2 className="text-base font-bold text-zinc-950">سفارش‌های ثبت‌شده مشتریان</h2>
                </div>
                {loadingAdminData ? (
                  <p className="p-5 text-sm text-zinc-500">در حال بارگذاری...</p>
                ) : orders.length === 0 ? (
                  <p className="p-5 text-sm text-zinc-500">هنوز سفارشی ثبت نشده است.</p>
                ) : (
                  <div className="divide-y divide-zinc-200">
                    {orders.map((order) => (
                      <div key={order.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-zinc-950">
                            <span className="font-mono-tech">{order.trackingCode}</span> · {order.customerName}
                          </div>
                          <div className="text-xs text-zinc-500">
                            <span className="font-mono-tech" dir="ltr">
                              {order.customerMobile}
                            </span>{' '}
                            · {order.city} · {toPersianDigits(order.items.length)} کالا ·{' '}
                            <span className="font-semibold text-zinc-900 tabular-nums">
                              {formatToman(order.totalAmount)}
                            </span>
                          </div>
                        </div>

                        <select
                          value={order.status}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as Order['status'])}
                          className="px-3 py-2 text-xs font-semibold border border-zinc-300 rounded-lg bg-white cursor-pointer"
                        >
                          {(Object.keys(ORDER_STATUS_LABELS) as Order['status'][]).map((s) => (
                            <option key={s} value={s}>
                              {ORDER_STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* User Sell Submissions */}
              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-zinc-200">
                  <h2 className="text-base font-bold text-zinc-950">درخواست‌های فروش دستگاه کاربران</h2>
                </div>
                {sellSubmissions.length === 0 ? (
                  <p className="p-5 text-sm text-zinc-500">درخواست فروشی ثبت نشده است.</p>
                ) : (
                  <div className="divide-y divide-zinc-200">
                    {sellSubmissions.map((sub) => (
                      <div key={sub.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-sm font-bold text-zinc-950">
                            {sub.deviceName} ({sub.brand})
                          </div>
                          <div className="text-xs text-zinc-500">
                            فروشنده: {sub.sellerName} (<span className="font-mono-tech">{sub.sellerMobile}</span>) ·{' '}
                            {CATEGORY_LABELS[sub.category]} · {sub.condition} · قیمت پیشنهادی:{' '}
                            <span className="font-semibold text-zinc-900 tabular-nums">
                              {formatToman(sub.askingPrice)}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600">{sub.specsSummary}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {sub.status === 'pending' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSubmissionDecision(sub.id, 'approved')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>تأیید و انتشار در فروشگاه</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSubmissionDecision(sub.id, 'rejected')}
                                className="px-3 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-lg cursor-pointer"
                              >
                                رد
                              </button>
                            </>
                          ) : (
                            <span
                              className={`text-xs font-semibold ${
                                sub.status === 'approved' ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {sub.status === 'approved' ? 'تأیید و منتشر شده' : 'رد شده'}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Product Create / Edit Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-[2px]">
          <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-950">
                {formState.id ? 'ویرایش کامل کالا و مشخصات فنی' : 'افزودن کالای جدید به فروشگاه'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 text-zinc-500 hover:text-zinc-950 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">نام محصول</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">برند</label>
                  <input
                    type="text"
                    required
                    value={formState.brand}
                    onChange={(e) => setFormState({ ...formState, brand: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">کد SKU</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={formState.sku}
                    onChange={(e) => setFormState({ ...formState, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tech border border-zinc-300 rounded-lg"
                    placeholder="MDR-101"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">دسته‌بندی</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value as ProductCategory })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">قیمت (تومان)</label>
                  <input
                    type="number"
                    min={1000}
                    required
                    dir="ltr"
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tech border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">موجودی انبار</label>
                  <input
                    type="number"
                    min={0}
                    required
                    dir="ltr"
                    value={formState.stock}
                    onChange={(e) => setFormState({ ...formState, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tech border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">انتخاب تصویر استودیویی</label>
                  <select
                    value={formState.imageUrl}
                    onChange={(e) => setFormState({ ...formState, imageUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="">استفاده از شماتیک فنی SVG</option>
                    {STUDIO_IMAGE_OPTIONS.map((opt) => (
                      <option key={opt.url} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">نوع ظاهر (در نبود تصویر)</label>
                  <select
                    value={formState.visualPreset}
                    onChange={(e) => setFormState({ ...formState, visualPreset: e.target.value as VisualPreset })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white"
                  >
                    <option value="svg-mobile">شماتیک موبایل</option>
                    <option value="svg-laptop">شماتیک لپ‌تاپ</option>
                    <option value="svg-charger">شماتیک شارژر GaN</option>
                    <option value="svg-powerbank">شماتیک پاوربانک</option>
                    <option value="svg-ssd">شماتیک حافظه SSD</option>
                    <option value="svg-watch">شماتیک گجت پوشیدنی</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">توضیح کوتاه معرفی محصول</label>
                <textarea
                  rows={2}
                  value={formState.shortSummary}
                  onChange={(e) => setFormState({ ...formState, shortSummary: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  مدل‌ها / رنگ‌های قابل انتخاب (با | جدا کنید)
                </label>
                <input
                  type="text"
                  value={formState.variantsText}
                  onChange={(e) => setFormState({ ...formState, variantsText: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-zinc-200 space-y-3">
                <h4 className="text-sm font-bold text-zinc-950">مشخصات فنی (برای صفحه کالا و موتور مقایسه)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="پردازنده (مثلاً Apple A18 Pro)"
                    value={formState.processor}
                    onChange={(e) => setFormState({ ...formState, processor: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="رم (مثلاً ۱۶ گیگابایت LPDDR5X)"
                    value={formState.ram}
                    onChange={(e) => setFormState({ ...formState, ram: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="حافظه داخلی"
                    value={formState.storage}
                    onChange={(e) => setFormState({ ...formState, storage: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="نمایشگر و نرخ نوسازی"
                    value={formState.display}
                    onChange={(e) => setFormState({ ...formState, display: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="باتری و توان شارژ"
                    value={formState.batteryOrPower}
                    onChange={(e) => setFormState({ ...formState, batteryOrPower: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="درگاه‌ها و اتصالات"
                    value={formState.ports}
                    onChange={(e) => setFormState({ ...formState, ports: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="وزن و بدنه"
                    value={formState.weight}
                    onChange={(e) => setFormState({ ...formState, weight: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="گارانتی"
                    value={formState.warranty}
                    onChange={(e) => setFormState({ ...formState, warranty: e.target.value })}
                    className="px-3 py-2 text-xs border border-zinc-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="number"
                    dir="ltr"
                    placeholder="توان شارژ عددی (وات)"
                    value={formState.powerWatts}
                    onChange={(e) => setFormState({ ...formState, powerWatts: e.target.value })}
                    className="px-3 py-2 text-xs font-mono-tech border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="number"
                    dir="ltr"
                    placeholder="نرخ نوسازی (Hz)"
                    value={formState.refreshRateHz}
                    onChange={(e) => setFormState({ ...formState, refreshRateHz: e.target.value })}
                    className="px-3 py-2 text-xs font-mono-tech border border-zinc-300 rounded-lg"
                  />
                  <input
                    type="number"
                    dir="ltr"
                    placeholder="وزن عددی (گرم)"
                    value={formState.weightGrams}
                    onChange={(e) => setFormState({ ...formState, weightGrams: e.target.value })}
                    className="px-3 py-2 text-xs font-mono-tech border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-zinc-200">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.featured}
                    onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                  />
                  <span>نمایش به عنوان کالای برگزیده</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="px-4 py-2 text-xs font-semibold border border-zinc-300 rounded-lg cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {saving ? 'در حال ذخیره...' : 'ذخیره اطلاعات کالا'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
