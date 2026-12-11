import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { PostCard } from '@/components/PostCard';
import { StoriesRow } from '@/components/StoriesRow';
import { Empty, Icon, Logo, Screen, T, Wordmark } from '@/components/ui';
import { useTheme } from '@/theme';
import type { NotificationItem, Post, StoryGroup } from '@/types';

export default function HomeScreen() {
  const c = useTheme();
  const { token, user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [feed, storyRes, notes] = await Promise.all([
        api<{ posts: Post[] }>('/api/feed', { token }),
        api<{ stories: StoryGroup[] }>('/api/stories', { token }),
        api<{ unreadCount: number; notifications: NotificationItem[] }>('/api/notifications', { token }),
      ]);
      setPosts(feed.posts);
      setStories(storyRes.stories);
      setUnread(notes.unreadCount);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the feed.');
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <Screen edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 6 }}>
        <Logo size={32} />
        <View style={{ width: 8 }} />
        <Wordmark size={26} />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => router.push('/notifications')} hitSlop={8}>
          <Icon name="notifications-outline" size={24} color={c.ink} />
          {unread > 0 ? <View style={{ position: 'absolute', top: -2, right: -2, width: 8, height: 8, borderRadius: 4, backgroundColor: c.heart }} /> : null}
        </Pressable>
        <Pressable onPress={() => router.push('/messages')} hitSlop={8} style={{ marginLeft: 16 }}>
          <Icon name="chatbubble-ellipses-outline" size={24} color={c.ink} />
        </Pressable>
      </View>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.teal} />}
        ListHeaderComponent={<StoriesRow groups={stories} me={user} />}
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onChange={(next) => setPosts((current) => current.map((post) => (post.id === next.id ? next : post)))}
          />
        )}
        ListEmptyComponent={error ? <Empty title="Feed is quiet" body={error} onRetry={load} /> : <T color={c.muted} style={{ textAlign: 'center', marginTop: 40 }}>Pull to refresh.</T>}
      />
    </Screen>
  );
}
