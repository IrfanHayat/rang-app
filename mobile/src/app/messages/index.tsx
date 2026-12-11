import { useCallback, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { timeAgo } from '@/format';
import { Avatar, Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Conversation } from '@/types';

const folders = ['primary', 'general', 'requests'] as const;

export default function MessagesScreen() {
  const c = useTheme();
  const { token } = useAuth();
  const [items, setItems] = useState<Conversation[]>([]);
  const [folder, setFolder] = useState<(typeof folders)[number]>('primary');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    const result = await api<{ conversations: Conversation[] }>('/api/conversations', { token });
    setItems(result.conversations);
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const requests = items.filter((item) => item.folder === 'requests').length;
  const visible = items.filter((item) => item.folder === folder && (
    !query.trim() || item.other?.username.includes(query.toLowerCase()) || item.other?.name.toLowerCase().includes(query.toLowerCase()) || item.lastMessageText.toLowerCase().includes(query.toLowerCase())
  ));
  const faces = items.filter((item) => item.folder === 'primary').slice(0, 8);

  return (
    <Screen edges={['top']}>
      <TopBar title="Messages" onBack={() => router.back()} right={<Icon name="create-outline" size={22} color={c.ink} />} />
      <View style={{ marginHorizontal: 16, marginBottom: 8, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: c.card }}>
        <Icon name="search" size={16} color={c.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search messages" placeholderTextColor={c.faint} style={{ flex: 1, marginLeft: 8, paddingVertical: 10, color: c.ink, fontFamily: 'Nunito_600SemiBold' }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 14, paddingBottom: 8 }}>
        {faces.map((item) => (
          <Pressable key={item.id} onPress={() => router.push(`/messages/${item.id}`)} style={{ alignItems: 'center', width: 64 }}>
            <Avatar user={item.other} size={56} ring />
            <T size={11} numberOfLines={1}>{item.other?.username.split('.')[0]}</T>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 16, paddingVertical: 8 }}>
        {folders.map((item) => (
          <Pressable key={item} onPress={() => setFolder(item)}>
            <T weight="bold" color={folder === item ? c.ink : c.muted}>
              {item[0]?.toUpperCase()}{item.slice(1)}{item === 'requests' ? ` (${requests})` : ''}
            </T>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/messages/${item.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Avatar user={item.other} size={52} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <T weight="bold">{item.other?.username}</T>
                {item.other?.isVerified ? <Icon name="checkmark-circle" size={14} color={c.teal} /> : null}
              </View>
              <T size={13} color={item.previewKind === 'typing' ? c.teal : c.muted} numberOfLines={1}>
                {item.lastFromMe ? 'You: ' : ''}{item.lastMessageText}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <T size={12} color={c.muted}>{item.lastMessageAt ? timeAgo(item.lastMessageAt) : ''}</T>
              {item.unreadCount > 0 ? (
                <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                  <T color="#fff" size={11} weight="bold">{item.unreadCount}</T>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}
