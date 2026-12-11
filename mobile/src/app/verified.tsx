import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { PurchasesPackage } from 'react-native-purchases';
import { useAuth } from '@/auth';
import { buyPackage, loadPackages, restorePurchases, useVerifiedEntitlement, type PurchaseOutcome } from '@/purchases';
import { Avatar, Icon, Screen, T, Verified } from '@/components/ui';
import { useTheme } from '@/theme';

const fallback = [
  { id: 'monthly', title: 'Monthly', price: 'Rs 999', per: 'per month', note: 'Cancel anytime', save: false },
  { id: 'yearly', title: 'Yearly', price: 'Rs 8,999', per: 'per year', note: 'Rs 750 / month', save: true },
];

const benefits = [
  { icon: 'checkmark-circle' as const, title: 'Verified badge', body: 'Shown next to your name everywhere' },
  { icon: 'trending-up' as const, title: 'Priority reach', body: 'Boosted in comments, search and Explore' },
  { icon: 'chatbubbles-outline' as const, title: 'Priority support', body: 'Replies within 24 hours' },
];

export default function VerifiedScreen() {
  const c = useTheme();
  const { user, refresh } = useAuth();
  const entitled = useVerifiedEntitlement();
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [selected, setSelected] = useState(1);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadPackages().then((list) => {
      setPackages(list);
      if (!list.length) {
        setNotice('RevenueCat keys are not configured yet, or this build can’t reach the store. Add EXPO_PUBLIC_REVENUECAT_ANDROID_KEY and EXPO_PUBLIC_REVENUECAT_IOS_KEY. You can still review the plans — nothing here will crash.');
      }
    }).catch(() => {
      setNotice('Plans are shown from the rang price list. The store isn’t available in this build.');
    });
  }, []);

  const verified = Boolean(user?.isVerified || entitled);
  const live = packages.length > 0;

  async function handle(outcome: PurchaseOutcome) {
    if (outcome.kind === 'cancelled') return;
    if (outcome.kind === 'unavailable') {
      setNotice(outcome.reason === 'missing-key'
        ? 'Add your RevenueCat API keys to subscribe. The plans stay visible so you can review them.'
        : 'Purchases need a development or preview build. Expo Go doesn’t include the store module.');
      return;
    }
    if (outcome.kind === 'failed') {
      const message = outcome.error instanceof Error ? outcome.error.message : 'The store couldn’t complete that.';
      Alert.alert('Purchase failed', message);
      return;
    }
    await refresh();
    setNotice('Purchase sent. Your teal tick updates when RevenueCat confirms the verified entitlement.');
  }

  async function subscribe() {
    if (!live) {
      setNotice('Subscriptions aren’t live until RevenueCat keys are set. No charge was attempted.');
      return;
    }
    const pkg = packages[selected] ?? packages[0];
    if (!pkg) return;
    setBusy(true);
    try {
      await handle(await buyPackage(pkg));
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    setBusy(true);
    try {
      await handle(await restorePurchases());
    } finally {
      setBusy(false);
    }
  }

  const priceLabel = live
    ? packages[Math.min(selected, packages.length - 1)]?.product.priceString
    : fallback[selected]?.price;

  return (
    <Screen edges={[]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }} bounces={false}>
        <LinearGradient colors={['#14C4B4', '#0E9E8E', '#F3EEE4']} style={{ paddingTop: 54, paddingHorizontal: 20, paddingBottom: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pressable onPress={() => router.back()} hitSlop={10}><Icon name="close" size={26} color="#fff" /></Pressable>
            <Pressable onPress={restore} disabled={busy}><T color="#fff" weight="bold">Restore purchase</T></Pressable>
          </View>
          <View style={{ alignItems: 'center', marginTop: 12 }}>
            <View>
              <Avatar user={user} size={84} />
              <View style={{ position: 'absolute', right: 0, bottom: 0 }}><Verified size={22} /></View>
            </View>
            <T weight="extra" size={26} color="#fff" style={{ marginTop: 12, textAlign: 'center' }}>{verified ? 'You’re verified on rang' : 'Get verified on rang'}</T>
            <T color="rgba(255,255,255,0.9)" style={{ textAlign: 'center', marginTop: 4 }}>Stand out, grow faster, get real support.</T>
          </View>
        </LinearGradient>
        <View style={{ padding: 20, gap: 14, marginTop: -12 }}>
          {notice ? (
            <View style={{ backgroundColor: c.tealSoft, borderRadius: 14, padding: 12 }}>
              <T size={13} color={c.ink}>{notice}</T>
            </View>
          ) : null}
          {benefits.map((item) => (
            <View key={item.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Icon name={item.icon} size={22} color={c.teal} />
              <View style={{ flex: 1 }}>
                <T weight="bold">{item.title}</T>
                <T size={13} color={c.muted}>{item.body}</T>
              </View>
              <Icon name="checkmark" size={16} color={c.teal} />
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
            {(live ? packages.map((pkg, index) => ({
              id: pkg.identifier,
              title: pkg.packageType === 'ANNUAL' ? 'Yearly' : 'Monthly',
              price: pkg.product.priceString,
              per: pkg.packageType === 'ANNUAL' ? 'per year' : 'per month',
              note: pkg.packageType === 'ANNUAL' ? 'Best value' : 'Cancel anytime',
              save: pkg.packageType === 'ANNUAL',
              index,
            })) : fallback.map((plan, index) => ({ ...plan, index }))).map((plan) => {
              const on = selected === plan.index;
              return (
                <Pressable key={plan.id} onPress={() => setSelected(plan.index)} style={{ flex: 1, borderWidth: 1.5, borderColor: on ? c.teal : c.line, borderRadius: 16, padding: 12, backgroundColor: c.card }}>
                  {plan.save ? <T size={11} weight="bold" color={c.teal}>SAVE 25%</T> : null}
                  <T weight="bold">{plan.title}</T>
                  <T weight="extra" size={20}>{plan.price}</T>
                  <T size={12} color={c.muted}>{plan.per}</T>
                  <T size={12} color={c.muted}>{plan.note}</T>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={subscribe} disabled={busy} style={{ backgroundColor: c.teal, borderRadius: 16, paddingVertical: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
            <T weight="bold" color="#fff">{busy ? 'Working…' : verified ? 'You’re verified' : `Subscribe · ${priceLabel ?? ''}`}</T>
          </Pressable>
          <T size={11} color={c.muted} style={{ textAlign: 'center' }}>
            Renews automatically when the store subscription is active. Cancel anytime in Settings. Verification is checked by our team and confirmed by the RevenueCat webhook.
          </T>
        </View>
      </ScrollView>
    </Screen>
  );
}
