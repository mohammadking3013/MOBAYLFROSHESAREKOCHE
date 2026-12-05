import fs from 'fs';
import path from 'path';
import type { Order, Product, SellSubmission } from '../src/types.ts';

export interface StoredUser {
  id: string;
  fullName: string;
  mobile: string;
  passwordHash: string;
  role: 'admin' | 'customer';
  createdAt: number;
}

export interface StoreData {
  products: Product[];
  users: StoredUser[];
  orders: Order[];
  sellSubmissions: SellSubmission[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function buildInitialProducts(): Product[] {
  const now = Date.now();
  return [
    {
      id: 'prd-iphone-16-pro',
      sku: 'MDR-MOB-16P',
      name: 'آیفون ۱۶ پرو مکس تیتانیوم',
      brand: 'اپل',
      category: 'mobile',
      price: 94500000,
      stock: 7,
      condition: 'نو آکبند',
      imageUrl: '/src/assets/images/product_flagship_phone_1796479735064.jpg',
      visualPreset: 'image',
      shortSummary: 'بدنه تیتانیوم گرید ۵، تراشه A18 Pro، نمایشگر ۱۲۰ هرتز Super Retina XDR و فیلم‌برداری 4K 120fps.',
      variants: ['۲۵۶ گیگابایت · تیتانیوم طبیعی', '۵۱۲ گیگابایت · تیتانیوم مشکی', '۱ ترابایت · تیتانیوم صحرایی'],
      specs: {
        processor: 'Apple A18 Pro (3nm)',
        ram: '۸ گیگابایت LPDDR5X',
        storage: '۲۵۶ گیگابایت NVMe',
        display: '۶.۹ اینچ LTPO OLED · ۱۲۰ هرتز',
        batteryOrPower: '۴۶۸۵ میلی‌آمپرساعت · شارژ ۴۵ وات',
        ports: 'USB-C 3.2 Gen 2 · MagSafe 25W',
        weight: '۲۲۷ گرم · تیتانیوم',
        warranty: '۱۸ ماه گارانتی شرکتی + رجیستری',
        powerWatts: 45,
        refreshRateHz: 120,
        weightGrams: 227,
      },
      flashDeal: {
        active: true,
        discountPercent: 8,
        endsAt: now + 4 * 60 * 60 * 1000,
        label: 'پیشنهاد ویژه لحظه‌ای',
      },
      featured: true,
      updatedAt: now,
    },
    {
      id: 'prd-macbook-pro-m4',
      sku: 'MDR-LAP-M4P',
      name: 'مک‌بوک پرو ۱۴ اینچ M4 Pro',
      brand: 'اپل',
      category: 'laptop',
      price: 128900000,
      stock: 4,
      condition: 'نو آکبند',
      imageUrl: '/src/assets/images/product_pro_laptop_1796479735967.jpg',
      visualPreset: 'image',
      shortSummary: 'تراشه ۱۲ هسته‌ای M4 Pro، رم ۲۴ گیگابایت یکپارچه، نمایشگر Liquid Retina XDR با روشنایی ۱۶۰۰ نیت.',
      variants: ['۲۴ گیگ / ۵۱۲ گیگ · نقره‌ای', '۲۴ گیگ / ۱ ترابایت · مشکی فضایی'],
      specs: {
        processor: 'Apple M4 Pro · ۱۲ هسته CPU / ۱۶ هسته GPU',
        ram: '۲۴ گیگابایت Unified Memory',
        storage: '۵۱۲ گیگابایت SSD پرسرعت',
        display: '۱۴.۲ اینچ Mini-LED XDR · ۱۲۰ هرتز',
        batteryOrPower: '۷۲.۴ وات‌ساعت · تا ۲۲ ساعت · آداپتور ۹۶ وات',
        ports: '۳× Thunderbolt 5 · HDMI 2.1 · SDXC · MagSafe 3',
        weight: '۱۶۰۰ گرم · آلومینیوم یکپارچه',
        warranty: '۲۴ ماه گارانتی تخصصی مدار',
        powerWatts: 96,
        refreshRateHz: 120,
        weightGrams: 1600,
      },
      flashDeal: {
        active: true,
        discountPercent: 6,
        endsAt: now + 2 * 60 * 60 * 1000 + 35 * 60 * 1000,
        label: 'فروش لحظه‌ای',
      },
      featured: true,
      updatedAt: now,
    },
    {
      id: 'prd-gan-charger-140w',
      sku: 'MDR-CHG-140G',
      name: 'شارژر دیواری ۱۴۰ وات GaN چهار پورت + کابل بافته',
      brand: 'انکر',
      category: 'charger',
      price: 4850000,
      stock: 28,
      condition: 'نو آکبند',
      imageUrl: '/src/assets/images/product_gan_charger_1796479736422.jpg',
      visualPreset: 'image',
      shortSummary: 'تکنولوژی GaNPrime نسل سوم، پشتیبانی از PD 3.1 برای شارژ هم‌زمان لپ‌تاپ، موبایل و تبلت با کنترل دمای هوشمند.',
      variants: ['مشکی مات + کابل ۱۴۰W دو سر تایپ‌سی', 'خاکستری گرافیتی · بدنه تنها'],
      specs: {
        processor: 'کنترلر هوشمند ActiveShield 2.0',
        ram: 'توزیع توان پویا PowerIQ 4.0',
        storage: '۳ پورت USB-C + ۱ پورت USB-A',
        display: 'نشانگر وضعیت حرارتی LED',
        batteryOrPower: 'خروجی کل ۱۴۰ وات · PD 3.1 / PPS',
        ports: 'USB-C1 (140W) · USB-C2 (100W) · USB-C3 (30W) · USB-A',
        weight: '۲۳۵ گرم · ابعاد جیبی',
        warranty: '۱۸ ماه تعویض بی‌قید و شرط',
        powerWatts: 140,
        weightGrams: 235,
      },
      flashDeal: {
        active: true,
        discountPercent: 18,
        endsAt: now + 55 * 60 * 1000,
        label: 'تخفیف ساعتی شارژر',
      },
      featured: true,
      updatedAt: now,
    },
    {
      id: 'prd-studio-anc-headphones',
      sku: 'MDR-AUD-XM6',
      name: 'هدفون استودیویی بی‌سیم حذف نویز Studio ANC',
      brand: 'سونی',
      category: 'audio',
      price: 19400000,
      stock: 11,
      condition: 'نو آکبند',
      imageUrl: '/src/assets/images/product_wireless_headphones_1796479736578.jpg',
      visualPreset: 'image',
      shortSummary: 'حذف نویز فعال تطبیقی ۸ میکروفونه، کدک LDAC با کیفیت Hi-Res و شارژدهی ۴۰ ساعته.',
      variants: ['گرافیتی مات', 'نقره‌ای پلاتینیوم'],
      specs: {
        processor: 'پردازنده صوتی QN2e + V2',
        ram: 'درایور ۴۰ میلی‌متری فیبر کربن',
        storage: 'بلوتوث ۵.۴ · اتصال هم‌زمان ۲ دستگاه',
        display: 'کنترل لمسی روی کاپ',
        batteryOrPower: '۴۰ ساعت پخش · شارژ سریع USB-C (۳ دقیقه = ۳ ساعت)',
        ports: 'USB-C Audio · جک ۳.۵ میلی‌متری',
        weight: '۲۵۲ گرم · لولای فلزی',
        warranty: '۱۲ ماه گارانتی معتبر',
        powerWatts: 15,
        weightGrams: 252,
      },
      featured: true,
      updatedAt: now,
    },
    {
      id: 'prd-slate-pro-tablet',
      sku: 'MDR-TAB-P13',
      name: 'تبلت حرفه‌ای OLED ۱۳ اینچ + قلم مغناطیسی',
      brand: 'اپل',
      category: 'tablet',
      price: 67200000,
      stock: 6,
      condition: 'نو آکبند',
      imageUrl: '/src/assets/images/product_tablet_stylus_1796479737186.jpg',
      visualPreset: 'image',
      shortSummary: 'ضخامت فوق‌باریک ۵.۱ میلی‌متر، پنل Tandem OLED با نرخ ۱۲۰ هرتز و قلم حساس به فشار و زاویه.',
      variants: ['۲۵۶ گیگ Wi-Fi + قلم', '۵۱۲ گیگ 5G + قلم'],
      specs: {
        processor: 'Apple M4 (9-Core CPU / 10-Core GPU)',
        ram: '۸ گیگابایت LPDDR5',
        storage: '۲۵۶ گیگابایت',
        display: '۱۳ اینچ Tandem OLED · ۱۲۰ هرتز',
        batteryOrPower: '۱۰۳۰۰ میلی‌آمپرساعت · شارژ ۳۵ وات',
        ports: 'Thunderbolt / USB 4 · Smart Connector',
        weight: '۵۷۹ گرم · بدنه آلومینیوم',
        warranty: '۱۸ ماه گارانتی اصلی',
        powerWatts: 35,
        refreshRateHz: 120,
        weightGrams: 579,
      },
      featured: true,
      updatedAt: now,
    },
    {
      id: 'prd-samsung-s25-ultra',
      sku: 'MDR-MOB-S25U',
      name: 'گلکسی S25 اولترا ۵۱۲ گیگابایت',
      brand: 'سامسونگ',
      category: 'mobile',
      price: 76800000,
      stock: 9,
      condition: 'نو آکبند',
      visualPreset: 'svg-mobile',
      shortSummary: 'تراشه Snapdragon 8 Elite، دوربین ۲۰۰ مگاپیکسلی با زوم اپتیکال ۵ برابری و قلم S-Pen یکپارچه.',
      variants: ['۲۵۶ گیگ · تیتانیوم خاکستری', '۵۱۲ گیگ · تیتانیوم مشکی'],
      specs: {
        processor: 'Snapdragon 8 Elite for Galaxy (3nm)',
        ram: '۱۲ گیگابایت LPDDR5X',
        storage: '۵۱۲ گیگابایت UFS 4.0',
        display: '۶.۸ اینچ Dynamic AMOLED 2X · ۱۲۰ هرتز',
        batteryOrPower: '۵۰۰۰ میلی‌آمپرساعت · شارژ سریع ۴۵ وات',
        ports: 'USB-C 3.2 · Wi-Fi 7 · قلم S-Pen',
        weight: '۲۱۸ گرم · فریم تیتانیوم',
        warranty: '۱۸ ماه گارانتی داریا همراه',
        powerWatts: 45,
        refreshRateHz: 120,
        weightGrams: 218,
      },
      updatedAt: now,
    },
    {
      id: 'prd-asus-zenbook-oled',
      sku: 'MDR-LAP-ZB14',
      name: 'لپ‌تاپ ایسوس زنبوک ۱۴ OLED Ultra 7',
      brand: 'ایسوس',
      category: 'laptop',
      price: 69400000,
      stock: 5,
      condition: 'نو آکبند',
      visualPreset: 'svg-laptop',
      shortSummary: 'الترابوک فوق‌سبک ۱.۲ کیلویی با پردازنده Intel Core Ultra 7، نمایشگر ۳K OLED ۱۲۰ هرتز و باتری ۷۵ وات‌ساعت.',
      variants: ['۱۶ گیگ / ۱ ترابایت · آبی تیره', '۳۲ گیگ / ۱ ترابایت · نقره‌ای'],
      specs: {
        processor: 'Intel Core Ultra 7 155H (16 Cores)',
        ram: '۱۶ گیگابایت LPDDR5X',
        storage: '۱ ترابایت NVMe PCIe 4.0',
        display: '۱۴ اینچ 3K Lumina OLED · ۱۲۰ هرتز',
        batteryOrPower: '۷۵ وات‌ساعت · آداپتور ۶۵ وات USB-C',
        ports: '۲× Thunderbolt 4 · USB-A 3.2 · HDMI 2.1',
        weight: '۱۲۰۰ گرم · استاندارد نظامی MIL-STD',
        warranty: '۲۴ ماه گارانتی سازگار',
        powerWatts: 65,
        refreshRateHz: 120,
        weightGrams: 1200,
      },
      updatedAt: now,
    },
    {
      id: 'prd-ugreen-powerbank-25k',
      sku: 'MDR-CHG-PB145',
      name: 'پاوربانک ۱۴۵ وات ۲۵۰۰۰ میلی‌آمپر Nexode',
      brand: 'یوگرین',
      category: 'charger',
      price: 5900000,
      stock: 19,
      condition: 'نو آکبند',
      visualPreset: 'svg-powerbank',
      shortSummary: 'مناسب شارژ کامل مک‌بوک و گوشی در سفر با نمایشگر دیجیتال درصد باتری و توان خروجی ۱۴۵ وات.',
      variants: ['۲۵۰۰۰mAh · ۱۴۰W مشکی مات'],
      specs: {
        processor: 'مدار حفاظتی ThermalGuard چندلایه',
        ram: 'پشتیبانی از PD 3.0 / QC 4+ / PPS',
        storage: 'ظرفیت واقعی ۲۵۰۰۰ میلی‌آمپرساعت',
        display: 'نمایشگر دیجیتال عددی دقیق',
        batteryOrPower: 'حداکثر توان ۱۴۵ وات · ورودی ۶۵ وات',
        ports: '۲× USB-C (100W + 45W) · ۱× USB-A (18W)',
        weight: '۵۰۵ گرم · مجاز برای پرواز هوایی',
        warranty: '۱۲ ماه گارانتی تعویض',
        powerWatts: 145,
        weightGrams: 505,
      },
      flashDeal: {
        active: true,
        discountPercent: 12,
        endsAt: now + 3 * 60 * 60 * 1000,
        label: 'تخفیف تجهیزات شارژ',
      },
      updatedAt: now,
    },
    {
      id: 'prd-ssd-t9-2tb',
      sku: 'MDR-ACC-T92T',
      name: 'حافظه SSD اکسترنال پرسرعت ۲ ترابایت ۲۰۰۰MB/s',
      brand: 'سامسونگ',
      category: 'tablet',
      price: 13600000,
      stock: 14,
      condition: 'نو آکبند',
      visualPreset: 'svg-ssd',
      shortSummary: 'سرعت خواندن و نوشتن ۲۰۰۰ مگابایت بر ثانیه از طریق USB 3.2 Gen 2x2، مقاوم در برابر سقوط تا ۳ متر.',
      variants: ['۲ ترابایت · مشکی کربنی', '۱ ترابایت · مشکی کربنی'],
      specs: {
        processor: 'کنترلر NVMe با رمزنگاری سخت‌افزاری AES 256',
        ram: 'تکنولوژی Dynamic Thermal Guard',
        storage: '۲ ترابایت NAND Flash',
        display: 'نشانگر انتقال داده LED',
        batteryOrPower: 'تغذیه مستقیم از درگاه USB-C',
        ports: 'USB 3.2 Gen 2x2 (20Gbps) · کابل C-to-C و C-to-A',
        weight: '۱۲۲ گرم · بدنه ضد ضربه',
        warranty: '۳۶ ماه گارانتی تعویض',
        weightGrams: 122,
      },
      updatedAt: now,
    },
  ];
}

function ensureStoreFile(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      products: buildInitialProducts(),
      users: [],
      orders: [],
      sellSubmissions: [
        {
          id: 'sell-sample-1',
          sellerName: 'آرش محمدی',
          sellerMobile: '09123456789',
          deviceName: 'مک‌بوک ایر M2 ۲۵۶ گیگابایت',
          brand: 'اپل',
          category: 'laptop',
          condition: 'در حد نو',
          askingPrice: 54000000,
          specsSummary: 'سایکل باتری ۴۸، بدون خط و خش، جعبه و شارژر اصلی مگ‌سیف موجود است.',
          status: 'pending',
          createdAt: Date.now() - 3600 * 1000,
        },
      ],
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(STORE_FILE, 'utf8');
  return JSON.parse(raw) as StoreData;
}

let cachedStore: StoreData | null = null;

export function getStore(): StoreData {
  if (!cachedStore) {
    cachedStore = ensureStoreFile();
  }
  return cachedStore;
}

export function saveStore(data: StoreData): void {
  cachedStore = data;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}
