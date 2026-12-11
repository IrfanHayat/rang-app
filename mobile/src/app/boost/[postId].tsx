import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { money, reach } from '@/format';
import { Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Post } from '@/types';

const budgets = [300, 500, 800, 1200, 2000];
const dayOptions = [3, 5, 7, 14];
const audiences = ['Pakistan · 18–35', 'Lahore · 18–30', 'Pakistan · 25–44'];

export default function BoostScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const id = Array.isArray(postId) ? postId[0] : postId;
  const c = useTheme();
  const { token } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [goal, setGoal] = useState<'profile_visits' | 'messages'>('profile_visits');
  const [budgetIndex, setBudgetIndex] = useState(1);
  const [days, setDays] = useState(5);
  const [audience, setAudience] = useState(audiences[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token || !id) return;
    api<{ post: Post }>(`/api/posts/${id}`, { token }).then((result) => setPost(result.post)).catch(() => undefined);
  }, [token, id]);

  const budget = budgets[budgetIndex] ?? 500;
  const total = budget * days;
  const estimate = reach(Math.round(total * 2.4), Math.round(total * 6));

  async function pay() {
    if (!token || !id) return;
    setBusy(true);
    try {
      const result = await api<{ post: Post }>(`/api/posts/${id}/boost`, {
        method: 'POST',
        token,
        body: { goal, budgetPerDay: budget, days, audience },
      });
      Alert.alert('Boost is on', `${result.post.author.username}, this post is boosted for ${days} days. Demo checkout — no card was charged.`);
      router.replace('/home');
    } catch (err) {
      Alert.alert('Boost', err instanceof ApiError ? err.message : 'Could not boost this post.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top']}>
      <TopBar title="Boost post" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
        {post ? (
          <View style={{ flexDirection: 'row', gap: 12, backgroundColor: c.card, borderRadius: 16, padding: 10 }}>
            <Image source={{ uri: post.mediaUrl }} style={{ width: 64, height: 64, borderRadius: 10 }} contentFit="cover" />
            <View style={{ flex: 1 }}>
              <T weight="bold" numberOfLines={1}>{post.caption || 'Your post'}</T>
              <T size={12} color={c.muted}>Reach so far: {post.likeCount.toLocaleString('en-US')}</T>
            </View>
          </View>
        ) : null}
        <T weight="bold">What is your goal?</T>
        <Goal on={goal === 'profile_visits'} icon="person-outline" title="More profile visits" body="Grow your followers" onPress={() => setGoal('profile_visits')} />
        <Goal on={goal === 'messages'} icon="chatbubble-outline" title="More messages" body="People chat with you" onPress={() => setGoal('messages')} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <T weight="bold">Budget and duration</T>
          <T weight="bold">{money(budget)} / day</T>
        </View>
        <View style={{ height: 28, justifyContent: 'center' }}>
          <View style={{ height: 4, backgroundColor: c.line, borderRadius: 2 }} />
          <View style={{ position: 'absolute', left: 0, width: `${(budgetIndex / (budgets.length - 1)) * 100}%`, height: 4, backgroundColor: c.teal, borderRadius: 2 }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {budgets.map((amount, index) => (
            <Pressable key={amount} onPress={() => setBudgetIndex(index)} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: index === budgetIndex ? c.teal : c.card, borderWidth: 1, borderColor: index === budgetIndex ? c.teal : c.line, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: index === budgetIndex ? '#fff' : c.teal }} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {dayOptions.map((option) => (
            <Pressable key={option} onPress={() => setDays(option)} style={{ flex: 1, borderWidth: 1, borderColor: days === option ? c.teal : c.line, borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: c.card }}>
              <T weight="bold" size={13} color={days === option ? c.teal : c.ink}>{option} days</T>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setAudience(audiences[(audiences.indexOf(audience ?? '') + 1) % audiences.length] ?? audiences[0])} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.card, borderRadius: 12, padding: 12 }}>
          <Icon name="location-outline" size={16} color={c.ink} />
          <T style={{ flex: 1 }}>{audience}</T>
          <Icon name="chevron-forward" size={16} color={c.muted} />
        </Pressable>
        <View style={{ backgroundColor: '#FBF3D8', borderRadius: 14, padding: 12 }}>
          <T size={13}>Estimated reach: {estimate} people over {days} days</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          <T>Total ({days} days)</T>
          <T weight="extra">{money(total)}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="card-outline" size={18} color={c.ink} />
          <T style={{ flex: 1 }}>Visa ···· 4242</T>
          <T color={c.teal} weight="bold" size={13}>Demo</T>
        </View>
        <T size={12} color={c.muted}>Demo checkout records the boost on your post. No card is charged.</T>
        <Pressable onPress={pay} disabled={busy} style={{ backgroundColor: c.teal, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 8, opacity: busy ? 0.6 : 1 }}>
          <T weight="bold" color="#fff">{busy ? 'Boosting…' : 'Pay and boost'}</T>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Goal({ on, icon, title, body, onPress }: { on: boolean; icon: 'person-outline' | 'chatbubble-outline'; title: string; body: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: on ? c.teal : c.line, backgroundColor: on ? c.tealSoft : c.card, borderRadius: 14, padding: 12 }}>
      <Icon name={icon} size={20} color={c.teal} />
      <View style={{ flex: 1 }}>
        <T weight="bold">{title}</T>
        <T size={12} color={c.muted}>{body}</T>
      </View>
      <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: on ? c.teal : c.line, alignItems: 'center', justifyContent: 'center' }}>
        {on ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.teal }} /> : null}
      </View>
    </Pressable>
  );
}
