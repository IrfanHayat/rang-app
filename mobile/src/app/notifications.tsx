import { useCallback, useState } from 'react';
import { Pressable, SectionList, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { dayBucket, timeAgo } from '@/format';
import { Avatar, Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { NotificationItem, User } from '@/types';

const filters = ['All', 'Likes', 'Comments', 'Follows'] as const;

function matches(note: NotificationItem, filter: (typeof filters)[number]) {
  if (filter === 'All') return note.type !== 'follow_request';
  if (filter === 'Likes') return note.type === 'like';
  if (filter === 'Comments') return note.type === 'comment';
  return note.type === 'follow' || note.type === 'follow_request';
}

function copy(note: NotificationItem) {
  const name = note.actor?.username ?? 'rang';
  if (note.type === 'like' && note.groupCount > 1) return `${name} and ${note.groupCount - 1} others liked your reel`;
  if (note.type === 'like') return `${name} liked your photo`;
  if (note.type === 'comment') return `${name} commented: “${note.text}”`;
  if (note.type === 'follow') return `${name} started following you`;
  if (note.type === 'share') return `${name} shared your post`;
  return note.text;
}

export default function NotificationsScreen() {
  const c = useTheme();
  const { token } = useAuth();
  const [notes, setNotes] = useState<NotificationItem[]>([]);
  const [requests, setRequests] = useState<User[]>([]);
  const [requestText, setRequestText] = useState('');
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const [openRequests, setOpenRequests] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    const result = await api<{ notifications: NotificationItem[]; followRequests: User[] }>('/api/notifications', { token });
    setNotes(result.notifications);
    setRequests(result.followRequests);
    setRequestText(result.notifications.find((note) => note.type === 'follow_request')?.text || '');
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const visible = notes.filter((note) => matches(note, filter));
  const sections = (['Today', 'This week', 'Earlier'] as const)
    .map((title) => ({ title, data: visible.filter((note) => dayBucket(note.createdAt) === title) }))
    .filter((section) => section.data.length);

  async function followBack(username: string) {
    if (!token) return;
    await api(`/api/users/${username}/follow`, { method: 'POST', token });
    load();
  }

  async function accept(username: string) {
    if (!token) return;
    await api(`/api/users/${username}/accept`, { method: 'POST', token });
    load();
  }

  return (
    <Screen edges={['top']}>
      <TopBar title="Activity" onBack={() => router.back()} right={<Pressable onPress={() => router.push('/settings')}><Icon name="settings-outline" size={22} color={c.ink} /></Pressable>} />
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 8, paddingBottom: 8 }}>
        {filters.map((item) => (
          <Pressable key={item} onPress={() => setFilter(item)} style={{ backgroundColor: filter === item ? c.ink : c.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: filter === item ? c.ink : c.line }}>
            <T size={13} weight="bold" color={filter === item ? c.cream : c.ink}>{item}</T>
          </Pressable>
        ))}
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListHeaderComponent={filter === 'All' || filter === 'Follows' ? (
          <Pressable onPress={() => setOpenRequests((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="person-add-outline" size={20} color={c.teal} />
            </View>
            <View style={{ flex: 1 }}>
              <T weight="bold">Follow requests</T>
              <T size={13} color={c.muted}>{requestText || `${requests.length} pending`}</T>
            </View>
            <Icon name="chevron-forward" size={18} color={c.muted} />
          </Pressable>
        ) : undefined}
        renderSectionHeader={({ section }) => <T weight="bold" style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>{section.title}</T>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => item.postId ? router.push(`/post/${item.postId}`) : item.actor ? router.push(`/user/${item.actor.username}`) : undefined}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8 }}
          >
            {item.actor ? <Avatar user={item.actor} size={44} /> : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.tealSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="trending-up" size={18} color={c.teal} /></View>}
            <T size={14} style={{ flex: 1 }}>{copy(item)} <T size={12} color={c.muted}>{timeAgo(item.createdAt)}</T></T>
            {item.type === 'follow' && item.actor && !item.actor.isFollowing ? (
              <Pressable onPress={() => followBack(item.actor!.username)} style={{ backgroundColor: c.teal, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
                <T color="#fff" weight="bold" size={12}>Follow back</T>
              </Pressable>
            ) : null}
            {item.previewUrl ? <Image source={{ uri: item.previewUrl }} style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: c.line }} contentFit="cover" /> : null}
          </Pressable>
        )}
        ListFooterComponent={openRequests ? (
          <View style={{ padding: 16, gap: 10 }}>
            {requests.map((person) => (
              <View key={person.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <T weight="bold" style={{ flex: 1 }}>{person.username}</T>
                <Pressable onPress={() => accept(person.username)}><T color={c.teal} weight="bold">Confirm</T></Pressable>
                <Pressable onPress={async () => { if (token) { await api(`/api/users/${person.username}/request`, { method: 'DELETE', token }); load(); } }}><T color={c.muted}>Delete</T></Pressable>
              </View>
            ))}
          </View>
        ) : undefined}
      />
    </Screen>
  );
}
