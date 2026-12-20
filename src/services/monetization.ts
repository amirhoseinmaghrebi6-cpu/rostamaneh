import { StoreProductSku } from '../types/game';

export interface StoreProduct {
  sku: StoreProductSku;
  title: string;
  description: string;
  priceToman: string;
  coins: number;
  noshdaru?: number;
  simorghFeathers?: number;
  unlockHeroId?: string;
  grantGearIds?: string[];
  category?: 'special' | 'coins';
  badge?: string;
}

/**
 * Ad-free Storefront ready for Cafe Bazaar (Poolakey) & Myket IAB integration.
 */
export const STORE_PRODUCTS: StoreProduct[] = [
  {
    sku: 'rescue_pack',
    title: 'بستهٔ نجات سریع',
    description: '۲ نوشدارو + ۲ پَرِ سیمرغ + ۱۵۰ سکه برای بازگشت فوری به نبرد!',
    priceToman: '۱۲,۰۰۰ تومان',
    coins: 150,
    noshdaru: 2,
    simorghFeathers: 2,
    badge: 'پرطرفدار در نبرد',
    category: 'special',
  },
  {
    sku: 'khan_welcome_pack',
    title: 'پیشنهاد ویژهٔ ورود به خوان',
    description: 'تخفیف محدود همین خوان: ۴۵۰ سکه + ۲ نوشدارو + ۱ پَرِ سیمرغ (۱ بار در هر خوان)',
    priceToman: '۱۹,۰۰۰ تومان',
    coins: 450,
    noshdaru: 2,
    simorghFeathers: 1,
    badge: '۴۰٪ تخفیف ویژه',
    category: 'special',
  },
  {
    sku: 'khan_armory_chest',
    title: 'صندوق ویژهٔ فتحِ خوان',
    description:
      'تجهیز کامل سطح ۲ همین خوان (تیغ آذرگشسب، سپر برنزی، تاج شاخ‌دار، جوشن پولادین، چکمه بادپا) + ۲۵۰ سکه + ۲ نوشدارو + ۲ پَرِ سیمرغ',
    priceToman: '۳۹,۰۰۰ تومان',
    coins: 250,
    noshdaru: 2,
    simorghFeathers: 2,
    grantGearIds: ['blade_azar', 'shield_bronze', 'helm_horned', 'armor_steel', 'boots_wind'],
    badge: 'مخصوص همین خوان',
    category: 'special',
  },
  {
    sku: 'hero_unlock_esfandiar',
    title: 'پکیج مستقیم اسفندیار رویین‌تن',
    description: 'بازکردن فوری و دائمی قهرمان اسفندیار (۱۵۰ جان و ۲۵٪ کاهش آسیب) + ۳۰۰ سکه + ۳ نوشدارو',
    priceToman: '۷۹,۰۰۰ تومان',
    coins: 300,
    noshdaru: 3,
    unlockHeroId: 'esfandiar',
    badge: 'بازکردن مستقیم',
    category: 'special',
  },
  {
    sku: 'hero_unlock_zal',
    title: 'پکیج افسانه‌ای زال و سیمرغ',
    description: 'بازکردن فوری و دائمی قهرمان زال و سیمرغ (+۱ برش، سپر و سپرشکن ذاتی) + ۴۰۰ سکه + ۴ پَرِ سیمرغ',
    priceToman: '۹۹,۰۰۰ تومان',
    coins: 400,
    simorghFeathers: 4,
    unlockHeroId: 'zal_simorgh',
    badge: 'قهرمان افسانه‌ای',
    category: 'special',
  },
  {
    sku: 'hero_pack',
    title: 'صندوقِ پهلوان',
    description: '۱,۲۰۰ سکه + ۵ نوشدارو + ۵ پَرِ سیمرغ برای فتح سریع‌تر خوان‌ها',
    priceToman: '۴۹,۰۰۰ تومان',
    coins: 1200,
    noshdaru: 5,
    simorghFeathers: 5,
    badge: 'پرفروش‌ترین',
    category: 'special',
  },
  {
    sku: 'coins_small',
    title: 'کیسهٔ ۶۰۰ سکه',
    description: 'مناسب برای خرید سپر برنزی، تاج شاخ‌دار یا تیغ آذرگشسب',
    priceToman: '۲۵,۰۰۰ تومان',
    coins: 600,
    category: 'coins',
  },
  {
    sku: 'coins_medium',
    title: 'صندوق ۱,۸۰۰ سکه',
    description: 'برای تجهیز سریع شمشیر اسفندیار یا ببر بیان',
    priceToman: '۵۹,۰۰۰ تومان',
    coins: 1800,
    badge: 'محبوب',
    category: 'coins',
  },
  {
    sku: 'coins_mega',
    title: 'گنجینهٔ ۲,۲۰۰ سکه',
    description: 'مناسب برای ارتقای سریع تجهیزات یک خوان و تأمین نوشدارو',
    priceToman: '۷۵,۰۰۰ تومان',
    coins: 2200,
    badge: 'بستهٔ بزرگ',
    category: 'coins',
  },
];

export function getStoreProductBySku(sku: StoreProductSku): StoreProduct | undefined {
  return STORE_PRODUCTS.find((p) => p.sku === sku);
}

export interface NativeBridgeStatus {
  isNativeAndroid: boolean;
  storeName: 'web-pwa' | 'cafebazaar' | 'myket';
}

export function detectNativeBridge(): NativeBridgeStatus {
  const win = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
  const isNative = Boolean(win.Capacitor?.isNativePlatform?.());
  return {
    isNativeAndroid: isNative,
    storeName: isNative ? 'cafebazaar' : 'web-pwa',
  };
}
