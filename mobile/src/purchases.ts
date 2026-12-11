import { Platform } from 'react-native';
import { useEffect, useState } from 'react';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';

export const VERIFIED_ENTITLEMENT = 'verified';

/** Public Android SDK key for the live rang project. An env value overrides it. */
const DEFAULT_ANDROID_REVENUECAT_KEY = 'goog_FTTdwXFukjjoMaiwXNubPQdLWmP';

export type PurchaseOutcome =
  | { kind: 'purchased' }
  | { kind: 'cancelled' }
  | { kind: 'failed'; error: unknown }
  | { kind: 'unavailable'; reason: 'missing-key' | 'native' };

type PurchasesModule = typeof import('react-native-purchases').default;

let configured = false;

export function revenueCatApiKey(): string | null {
  const fromEnv = Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
    : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
  const override = fromEnv?.trim() ?? '';
  if (override) return override;
  if (Platform.OS === 'android') return DEFAULT_ANDROID_REVENUECAT_KEY;
  return null;
}

async function loadPurchases(): Promise<PurchasesModule | null> {
  try {
    const mod = await import('react-native-purchases');
    return mod.default;
  } catch {
    return null;
  }
}

export async function configureRevenueCat(): Promise<{ configured: boolean; reason?: 'missing-key' | 'native' }> {
  const key = revenueCatApiKey();
  if (!key) return { configured: false, reason: 'missing-key' };
  const Purchases = await loadPurchases();
  if (!Purchases) return { configured: false, reason: 'native' };
  try {
    if (!configured) {
      Purchases.configure({ apiKey: key });
      configured = true;
    }
    return { configured: true };
  } catch (error) {
    console.warn('RevenueCat configure failed', error);
    return { configured: false, reason: 'native' };
  }
}

export function hasVerified(info: CustomerInfo): boolean {
  return info.entitlements.active[VERIFIED_ENTITLEMENT] != null;
}

export async function syncRevenueCatUser(appUserId: string): Promise<void> {
  const status = await configureRevenueCat();
  if (!status.configured) return;
  const Purchases = await loadPurchases();
  if (!Purchases) return;
  try {
    await Purchases.logIn(appUserId);
  } catch (error) {
    console.warn('RevenueCat logIn failed', error);
  }
}

export async function signOutRevenueCat(): Promise<void> {
  if (!configured) return;
  const Purchases = await loadPurchases();
  if (!Purchases) return;
  try {
    const info = await Purchases.getCustomerInfo();
    if (info.originalAppUserId.startsWith('$RCAnonymousID:')) return;
    await Purchases.logOut();
  } catch (error) {
    console.warn('RevenueCat logOut failed', error);
  }
}

function isCancelled(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { userCancelled?: boolean; code?: string | number };
  return record.userCancelled === true || record.code === 1 || record.code === '1' || record.code === 'PURCHASE_CANCELLED_ERROR';
}

export async function buyPackage(pkg: PurchasesPackage): Promise<PurchaseOutcome> {
  const status = await configureRevenueCat();
  if (!status.configured) return { kind: 'unavailable', reason: status.reason ?? 'native' };
  const Purchases = await loadPurchases();
  if (!Purchases) return { kind: 'unavailable', reason: 'native' };
  try {
    await Purchases.purchasePackage(pkg);
    return { kind: 'purchased' };
  } catch (error) {
    if (isCancelled(error)) return { kind: 'cancelled' };
    return { kind: 'failed', error };
  }
}

export async function restorePurchases(): Promise<PurchaseOutcome> {
  const status = await configureRevenueCat();
  if (!status.configured) return { kind: 'unavailable', reason: status.reason ?? 'native' };
  const Purchases = await loadPurchases();
  if (!Purchases) return { kind: 'unavailable', reason: 'native' };
  try {
    await Purchases.restorePurchases();
    return { kind: 'purchased' };
  } catch (error) {
    return { kind: 'failed', error };
  }
}

export async function loadPackages(): Promise<PurchasesPackage[]> {
  const status = await configureRevenueCat();
  if (!status.configured) return [];
  const Purchases = await loadPurchases();
  if (!Purchases) return [];
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current?.availablePackages ?? [];
  } catch (error) {
    console.warn('RevenueCat getOfferings failed', error);
    return [];
  }
}

export function useVerifiedEntitlement(): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let detach = () => {};

    (async () => {
      const status = await configureRevenueCat();
      if (!status.configured || cancelled) return;
      const Purchases = await loadPurchases();
      if (!Purchases || cancelled) return;
      const apply = (info: CustomerInfo) => {
        if (!cancelled) setActive(hasVerified(info));
      };
      Purchases.addCustomerInfoUpdateListener(apply);
      detach = () => {
        Purchases.removeCustomerInfoUpdateListener(apply);
      };
      try {
        apply(await Purchases.getCustomerInfo());
      } catch {
        /* treat as no access */
      }
    })();

    return () => {
      cancelled = true;
      detach();
    };
  }, []);

  return active;
}
