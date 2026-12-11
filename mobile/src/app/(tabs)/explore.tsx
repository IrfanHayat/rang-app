import { useCallback, useState } from 'react';
import { Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { compact } from '@/format';
import { Empty, Icon, Screen, T } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Post, User } from '@/types';

const topics = ['For you', 'Food', 'Travel', 'Art', 'Pets'];

export default function ExploreScreen() {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const { token } = useAuth();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('For you');
  const [posts, setPosts] = useState<Post[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async (nextQuery = query, nextTopic = topic) => {
    if (!token) return;
    try {
      const params = new URLSearchParams();
      if (nextQuery.trim()) params.set('q', nextQuery.trim());
      if (nextTopic !== 'For you') params.set('topic', nextTopic.toLowerCase());
      const result = await api<{ posts: Post[]; users: User[] }>(`/api/explore?${params.toString()}`, { token });
      setPosts(result.posts);
      setUsers(result.users);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    }
  }, [token, query, topic]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const column = (width - 16 - 6) / 2;

  return (
    <Screen edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', margin: 16, marginBottom: 8, backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, paddingHorizontal: 12 }}>
        <Icon name="search" size={18} color={c.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => load(query, topic)}
          placeholder="Search people, places, tags"
          placeholderTextColor={c.faint}
          style={{ flex: 1, paddingVertical: 12, marginLeft: 8, color: c.ink, fontFamily: 'Nunito_600SemiBold' }}
        />
        <Pressable onPress={() => load(query, topic)}><Icon name="options-outline" size={18} color={c.ink} /></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 10 }}>
        {topics.map((item) => {
          const on = item === topic;
          return (
            <Pressable key={item} onPress={() => { setTopic(item); load(query, item); }} style={{ backgroundColor: on ? c.ink : c.card, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: on ? c.ink : c.line }}>
              <T weight="bold" size={13} color={on ? c.cream : c.ink}>{item}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      <ScrollView contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 8 }}>
        {users.length ? (
          <View style={{ gap: 8, marginBottom: 12, paddingHorizontal: 8 }}>
            {users.map((person) => (
              <Pressable key={person.id} onPress={() => router.push(`/user/${person.username}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <T weight="bold">{person.username}</T>
                <T color={c.muted} size={13}>{person.name}</T>
              </Pressable>
            ))}
          </View>
        ) : null}
        {error ? <Empty title="Couldn’t search" body={error} onRetry={() => load()} /> : null}
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[0, 1].map((columnIndex) => (
            <View key={columnIndex} style={{ width: column, gap: 6 }}>
              {posts.filter((_, index) => index % 2 === columnIndex).map((post, index) => {
                const tall = (index + columnIndex) % 3 === 0;
                return (
                  <Pressable key={post.id} onPress={() => router.push(post.type === 'reel' ? '/reels' : `/post/${post.id}`)}>
                    <Image source={{ uri: post.mediaUrl }} style={{ width: column, height: tall ? column * 1.35 : column * 0.85, borderRadius: 12, backgroundColor: c.line }} contentFit="cover" />
                    {post.type === 'reel' ? (
                      <View style={{ position: 'absolute', left: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Icon name="play" size={12} color="#fff" />
                        <T color="#fff" weight="bold" size={12}>{compact(post.viewCount || post.likeCount)}</T>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
