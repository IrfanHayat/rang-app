import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { compact } from '@/format';
import { Avatar, Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { User } from '@/types';

type Tab = 'followers' | 'following' | 'subscribers';

export default function FollowersScreen() {
  const params = useLocalSearchParams<{ username: string; tab?: string }>();
  const username = Array.isArray(params.username) ? params.username[0] : params.username;
  const initial = (Array.isArray(params.tab) ? params.tab[0] : params.tab) as Tab | undefined;
  const c = useTheme();
  const { token } = useAuth();
  const [tab, setTab] = useState<Tab>(initial === 'following' || initial === 'subscribers' ? initial : 'followers');
  const [query, setQuery] = useState('');
  const [counts, setCounts] = useState({ followers: 0, following: 0, subscribers: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [sort, setSort] = useState<'Default' | 'Name'>('Default');

  const load = useCallback(async (next: Tab) => {
    if (!token || !username) return;
    const [profile, list] = await Promise.all([
      api<{ user: User }>(`/api/users/${username}`, { token }),
      api<{ users: User[]; count: number }>(`/api/users/${username}/${next}`, { token }),
    ]);
    setCounts({
      followers: profile.user.followerCount,
      following: profile.user.followingCount,
      subscribers: profile.user.subscriberCount,
    });
    setUsers(list.users);
  }, [token, username]);

  useEffect(() => { load(tab); }, [load, tab]);

  const shown = users
    .filter((person) => person.username.includes(query.toLowerCase()) || person.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => sort === 'Name' ? a.name.localeCompare(b.name) : 0);

  async function act(person: User) {
    if (!token) return;
    if (tab === 'followers' && person.isFollowing) {
      await api(`/api/users/${person.username}/follower`, { method: 'DELETE', token });
    } else if (!person.isFollowing) {
      await api(`/api/users/${person.username}/follow`, { method: 'POST', token });
    } else {
      await api(`/api/users/${person.username}/follow`, { method: 'DELETE', token });
    }
    load(tab);
  }

  function label(person: User) {
    if (tab === 'subscribers') return 'Subscribed';
    if (tab === 'followers' && !person.isFollowing) return 'Follow back';
    if (tab === 'followers') return 'Remove';
    return person.isFollowing ? 'Following' : 'Follow';
  }

  return (
    <Screen edges={['top']}>
      <TopBar title={username} onBack={() => router.back()} />
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.line }}>
        {(['followers', 'following', 'subscribers'] as const).map((item) => (
          <Pressable key={item} onPress={() => { setTab(item); load(item); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: tab === item ? 2 : 0, borderColor: c.ink }}>
            <T weight="extra" size={15}>{compact(counts[item])}</T>
            <T size={12} color={c.muted}>{item[0]?.toUpperCase()}{item.slice(1)}</T>
          </Pressable>
        ))}
      </View>
      <View style={{ margin: 16, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: c.card }}>
        <Icon name="search" size={16} color={c.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder={`Search ${tab}`} placeholderTextColor={c.faint} style={{ flex: 1, paddingVertical: 10, marginLeft: 8, color: c.ink, fontFamily: 'Nunito_600SemiBold' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 6 }}>
        <T color={c.muted}>All {tab}</T>
        <Pressable onPress={() => setSort(sort === 'Default' ? 'Name' : 'Default')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T size={13}>{sort}</T>
          <Icon name="swap-vertical" size={14} color={c.ink} />
        </Pressable>
      </View>
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => {
          const action = label(item);
          const filled = action === 'Follow back' || action === 'Follow';
          return (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 12 }}>
              <Avatar user={item} size={48} />
              <View style={{ flex: 1 }}>
                <T weight="bold">{item.username}</T>
                <T size={12} color={c.muted}>{item.name}</T>
              </View>
              <Pressable onPress={() => act(item)} style={{ borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: filled ? c.teal : c.card, borderWidth: filled ? 0 : 1, borderColor: c.line }}>
                <T weight="bold" size={13} color={filled ? '#fff' : c.ink}>{action}</T>
              </Pressable>
            </View>
          );
        }}
      />
    </Screen>
  );
}
