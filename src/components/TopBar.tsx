import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import type { UserPublic } from '../types';
import { toPersianDigits } from '../utils/format';

export type AppView = 'store' | 'compare' | 'sell' | 'auth' | 'admin';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  currentUser: UserPublic | null;
}

export function TopBar({ activeView, onNavigate, cartCount, onOpenCart, currentUser }: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ label: string; view: AppView; sectionId?: string }> = [
    { label: 'فروشگاه', view: 'store', sectionId: 'catalog' },
    { label: 'تخفیف لحظه‌ای', view: 'store', sectionId: 'flash-deals' },
    { label: 'مقایسه فنی', view: 'compare' },
    { label: 'فروش دستگاه', view: 'sell' },
    {
      label: currentUser?.role === 'admin' ? 'پنل مدیریت' : currentUser ? 'حساب کاربری' : 'ورود / پنل',
      view: currentUser?.role === 'admin' ? 'admin' : 'auth',
    },
  ];

  const handleLinkClick = (item: { view: AppView; sectionId?: string }) => {
    setMobileMenuOpen(false);
    onNavigate(item.view, item.sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('store')}
          className="text-xl font-extrabold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          مدار شاپ
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
          {navItems.map((item) => {
            const isActive =
              (item.view === activeView && !item.sectionId) ||
              (item.view === 'store' && activeView === 'store' && item.sectionId === 'catalog');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLinkClick(item)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'border-blue-600 text-zinc-950 font-semibold'
                    : 'border-transparent hover:text-zinc-950 hover:border-zinc-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>سبد خرید</span>
            <span className="tabular-nums font-mono-tech text-xs bg-blue-600 text-white px-1.5 py-0.5 rounded">
              {toPersianDigits(cartCount)}
            </span>
          </button>

          <button
            type="button"
            aria-label="منو"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2.5 text-zinc-700 hover:text-zinc-950 border border-zinc-200 rounded-lg"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleLinkClick(item)}
              className="block w-full text-right px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 rounded-lg"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
