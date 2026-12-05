export type ProductCategory = 'mobile' | 'laptop' | 'charger' | 'audio' | 'tablet';

export type VisualPreset =
  | 'image'
  | 'svg-mobile'
  | 'svg-laptop'
  | 'svg-charger'
  | 'svg-powerbank'
  | 'svg-watch'
  | 'svg-ssd';

export interface FlashDeal {
  active: boolean;
  discountPercent: number;
  endsAt: number;
  label?: string;
}

export interface ProductSpecs {
  processor: string;
  ram: string;
  storage: string;
  display: string;
  batteryOrPower: string;
  ports: string;
  weight: string;
  warranty: string;
  powerWatts?: number;
  refreshRateHz?: number;
  weightGrams?: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  price: number;
  stock: number;
  condition: 'نو آکبند' | 'در حد نو';
  imageUrl?: string;
  visualPreset: VisualPreset;
  shortSummary: string;
  variants: string[];
  specs: ProductSpecs;
  flashDeal?: FlashDeal;
  featured?: boolean;
  updatedAt: number;
}

export interface UserPublic {
  id: string;
  fullName: string;
  mobile: string;
  role: 'admin' | 'customer';
  createdAt: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  variant: string;
  quantity: number;
  unitPrice: number;
  discountAppliedPercent: number;
}

export interface Order {
  id: string;
  trackingCode: string;
  userId?: string;
  customerName: string;
  customerMobile: string;
  city: string;
  address: string;
  postalCode: string;
  paymentMethod: 'online' | 'cod';
  items: OrderItem[];
  subtotal: number;
  discountSavings: number;
  totalAmount: number;
  status: 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: number;
}

export interface SellSubmission {
  id: string;
  userId?: string;
  sellerName: string;
  sellerMobile: string;
  deviceName: string;
  brand: string;
  category: ProductCategory;
  condition: 'نو آکبند' | 'در حد نو';
  askingPrice: number;
  specsSummary: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}

export interface CaptchaChallenge {
  captchaId: string;
  glyphs: Array<{
    char: string;
    x: number;
    y: number;
    rotate: number;
    scale: number;
  }>;
  lines: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }>;
}
