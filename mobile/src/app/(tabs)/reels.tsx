import { useCallback, useState } from 'react';
import { FlatList, Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { compact } from '@/format';
import { Avatar, Empty, Icon, T } from '@/components/ui';
import type { Post } from '@/types';

export default function ReelsScreen() {
  const { height } = useWindowDimensions();
  const { token, user } = useAuth();
  const [filter, setFilter] = useState<'foryou' | 'following'>('foryou');
  const [reels, setReels] = useState<Post[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async (next = filter) => {
    if (!token) return;
    try {
      const query = next === 'following' ? '?filter=following' : '';
      const result = await api<{ reels: Post[] }>(`/api/reels${query}`, { token });
      setReels(result.reels);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load reels.');
    }
  }, [token, filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function like(post: Post) {
    if (!token) return;
    const result = await api<{ liked: boolean; likeCount: number }>(`/api/posts/${post.id}/like`, { method: 'POST', token });
    setReels((current) => current.map((item) => item.id === post.id ? { ...item, liked: result.liked, likeCount: result.likeCount } : item));
  }

  async function follow(post: Post) {
    if (!token || post.author.isFollowing) return;
    await api(`/api/users/${post.author.username}/follow`, { method: 'POST', token });
    setReels((current) => current.map((item) => item.author.id === post.author.id ? { ...item, author: { ...item.author, isFollowing: true } } : item));
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      {error && !reels.length ? <Empty title="No reels" body={error} onRetry={() => load()} /> : null}
      <FlatList
        data={reels}
        keyExtractor={(item) => item.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={height}
        decelerationRate="fast"
        renderItem={({ item }) => (
          <View style={{ height, width: '100%' }}>
            <Image source={{ uri: item.mediaUrl }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
            <LinearGradient colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.72)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <View style={{ position: 'absolute', top: 54, left: 0, right: 56, flexDirection: 'row', justifyContent: 'center', gap: 22 }}>
              {(['following', 'foryou'] as const).map((key) => (
                <Pressable key={key} onPress={() => { setFilter(key); load(key); }}>
                  <T weight="bold" color="#fff" size={16} style={{ opacity: filter === key ? 1 : 0.6 }}>{key === 'foryou' ? 'For you' : 'Following'}</T>
                  {filter === key ? <View style={{ height: 2, backgroundColor: '#fff', marginTop: 4 }} /> : null}
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => router.push('/explore')} style={{ position: 'absolute', top: 52, right: 16 }}>
              <Icon name="search" size={24} color="#fff" />
            </Pressable>
            <View style={{ position: 'absolute', right: 10, bottom: 120, alignItems: 'center', gap: 16 }}>
              <Pressable onPress={() => follow(item)}>
                <Avatar user={item.author} size={44} />
                {!item.author.isFollowing && item.author.id !== user?.id ? (
                  <View style={{ position: 'absolute', bottom: -6, alignSelf: 'center', backgroundColor: '#14C4B4', borderRadius: 8, paddingHorizontal: 4 }}>
                    <Icon name="add" size={12} color="#fff" />
                  </View>
                ) : null}
              </Pressable>
              <Rail icon={item.liked ? 'heart' : 'heart-outline'} label={compact(item.likeCount)} color={item.liked ? '#F23B5C' : '#fff'} onPress={() => like(item)} />
              <Rail icon="chatbubble-outline" label={compact(item.commentCount)} onPress={() => router.push(`/post/${item.id}`)} />
              <Rail icon="paper-plane-outline" label={compact(item.shareCount)} onPress={() => router.push(`/post/${item.id}`)} />
              <Rail icon={item.bookmarked ? 'bookmark' : 'bookmark-outline'} label="Save" onPress={async () => {
                if (!token) return;
                const result = await api<{ bookmarked: boolean }>(`/api/posts/${item.id}/bookmark`, { method: 'POST', token });
                setReels((current) => current.map((reel) => reel.id === item.id ? { ...reel, bookmarked: result.bookmarked } : reel));
              }} />
            </View>
            <View style={{ position: 'absolute', left: 14, right: 84, bottom: 108 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T weight="bold" color="#fff">{item.author.username}</T>
                {item.author.id !== user?.id && !item.author.isFollowing ? (
                  <Pressable onPress={() => follow(item)} style={{ borderWidth: 1, borderColor: '#fff', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                    <T color="#fff" weight="bold" size={12}>Follow</T>
                  </Pressable>
                ) : null}
              </View>
              <T color="#fff" size={14} style={{ marginTop: 6 }}>{item.caption}</T>
              {item.audioTitle ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                  <Icon name="musical-notes" size={14} color="#fff" />
                  <T color="#fff" size={12}>{item.audioTitle}</T>
                </View>
              ) : null}
            </View>
          </View>
        )}
      />
    </View>
  );
}

function Rail({ icon, label, onPress, color = '#fff' }: { icon: 'heart' | 'heart-outline' | 'chatbubble-outline' | 'paper-plane-outline' | 'bookmark' | 'bookmark-outline'; label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', gap: 2 }}>
      <Icon name={icon} size={28} color={color} />
      <T color="#fff" size={12} weight="bold">{label}</T>
    </Pressable>
  );
}
