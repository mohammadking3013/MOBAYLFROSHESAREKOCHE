import type { Order, Product, ProductCategory } from '../types';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatToman(amount: number): string {
  const formatted = Math.round(amount).toLocaleString('en-US');
  return `${toPersianDigits(formatted)} تومان`;
}

export function formatNumberFa(num: number): string {
  return toPersianDigits(num.toLocaleString('en-US'));
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  mobile: 'موبایل',
  laptop: 'لپ‌تاپ',
  charger: 'شارژر و کابل',
  audio: 'تجهیزات صوتی',
  tablet: 'تبلت و حافظه',
};

export const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  processing: 'در حال پردازش',
  shipped: 'ارسال شده',
  delivered: 'تحویل شده',
  cancelled: 'لغو شده',
};

export function getEffectivePrice(
  product: Product,
  nowMs: number = Date.now()
): {
  isFlashActive: boolean;
  discountPercent: number;
  effectivePrice: number;
  remainingMs: number;
} {
  const deal = product.flashDeal;
  if (deal && deal.active && deal.endsAt > nowMs && deal.discountPercent > 0) {
    const effectivePrice = Math.round(product.price * (1 - deal.discountPercent / 100));
    return {
      isFlashActive: true,
      discountPercent: deal.discountPercent,
      effectivePrice,
      remainingMs: deal.endsAt - nowMs,
    };
  }
  return {
    isFlashActive: false,
    discountPercent: 0,
    effectivePrice: product.price,
    remainingMs: 0,
  };
}

export function formatCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return '00:00:00';
  const totalSec = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

export const STUDIO_IMAGE_OPTIONS = [
  { label: 'گوشی پرچمدار تیتانیوم', url: '/src/assets/images/product_flagship_phone_1796479735064.jpg' },
  { label: 'لپ‌تاپ آلومینیومی پرو', url: '/src/assets/images/product_pro_laptop_1796479735967.jpg' },
  { label: 'شارژر ۱۴۰ وات GaN + کابل', url: '/src/assets/images/product_gan_charger_1796479736422.jpg' },
  { label: 'هدفون استودیویی بی‌سیم', url: '/src/assets/images/product_wireless_headphones_1796479736578.jpg' },
  { label: 'تبلت پرو و قلم مغناطیسی', url: '/src/assets/images/product_tablet_stylus_1796479737186.jpg' },
];
