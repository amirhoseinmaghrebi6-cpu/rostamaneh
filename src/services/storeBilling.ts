import { Capacitor, registerPlugin } from '@capacitor/core';
import { isCloudApiConfigured, verifyStorePurchase } from './cloudApi';
import { StoreProduct } from './monetization';

interface IranStoreBillingNative {
  getStoreInfo(): Promise<{ store: 'cafebazaar' | 'myket'; packageName: string }>;
  purchaseProduct(options: { sku: string }): Promise<{
    store: 'cafebazaar' | 'myket';
    sku: string;
    purchaseToken: string;
    orderId?: string;
  }>;
}

const IranStoreBilling = registerPlugin<IranStoreBillingNative>('IranStoreBilling');

export interface PurchaseOutcome {
  ok: boolean;
  simulated: boolean;
  message: string;
  granted?: {
    coins: number;
    noshdaru: number;
    simorghFeathers: number;
    unlockHeroId?: string;
    grantGearIds?: string[];
  };
}

/**
 * Unified Store Billing service:
 * - On native Android (Capacitor APK/AAB): invokes Cafe Bazaar Poolakey / Myket IAB
 *   and verifies the receipt server-side via the isolated Iran VPS (/api/purchases/verify).
 * - On Web PWA: performs a clean simulated purchase for local testing.
 */
export async function purchaseStoreProduct(product: StoreProduct): Promise<PurchaseOutcome> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: true,
      simulated: true,
      message: `خرید تستی انجام شد: ${product.title} ✅`,
      granted: {
        coins: product.coins,
        noshdaru: product.noshdaru || 0,
        simorghFeathers: product.simorghFeathers || 0,
        unlockHeroId: product.unlockHeroId,
        grantGearIds: product.grantGearIds,
      },
    };
  }

  try {
    const res = await IranStoreBilling.purchaseProduct({ sku: product.sku });
    if (isCloudApiConfigured) {
      const verified = await verifyStorePurchase(res.store, res.sku, res.purchaseToken);
      if (!verified.ok || !verified.granted) {
        return {
          ok: false,
          simulated: false,
          message: verified.error || 'تأیید رسید خرید از سرور ناموفق بود.',
        };
      }
      return {
        ok: true,
        simulated: false,
        message: `خرید تأیید شد: ${product.title} ✅`,
        granted: verified.granted,
      };
    }

    return {
      ok: true,
      simulated: false,
      message: `خرید انجام شد: ${product.title} ✅`,
      granted: {
        coins: product.coins,
        noshdaru: product.noshdaru || 0,
        simorghFeathers: product.simorghFeathers || 0,
        unlockHeroId: product.unlockHeroId,
        grantGearIds: product.grantGearIds,
      },
    };
  } catch (err) {
    return {
      ok: false,
      simulated: false,
      message: err instanceof Error ? err.message : 'پرداخت لغو یا ناموفق بود.',
    };
  }
}
