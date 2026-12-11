import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { PostCard } from '@/components/PostCard';
import { Avatar, Empty, Icon, Loading, Screen, T, TopBar } from '@/components/ui';
import { compact, timeAgo } from '@/format';
import { useTheme } from '@/theme';
import type { Comment, Post } from '@/types';

const reactions = ['❤️', '🙌', '🔥', '😍', '😮', '😂'];

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Array.isArray(id) ? id[0] : id;
  const c = useTheme();
  const { token, user } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sort, setSort] = useState<'Top' | 'Newest'>('Top');

  const load = useCallback(async () => {
    if (!token || !postId) return;
    try {
      const result = await api<{ post: Post; comments: Comment[] }>(`/api/posts/${postId}`, { token });
      setPost(result.post);
      setComments(result.comments);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Post not found.');
    }
  }, [token, postId]);

  useEffect(() => { load(); }, [load]);

  async function send() {
    if (!token || !postId || !text.trim()) return;
    const result = await api<{ comment: Comment }>(`/api/posts/${postId}/comments`, { method: 'POST', token, body: { text: text.trim() } });
    setComments((current) => [...current, result.comment]);
    setPost((current) => current ? { ...current, commentCount: current.commentCount + 1 } : current);
    setText('');
  }

  async function likeComment(comment: Comment) {
    if (!token) return;
    const result = await api<{ liked: boolean; likeCount: number }>(`/api/comments/${comment.id}/like`, { method: 'POST', token });
    setComments((current) => current.map((item) => item.id === comment.id ? { ...item, liked: result.liked, likeCount: result.likeCount } : item));
  }

  const ordered = [...comments].sort((a, b) => sort === 'Top' ? b.likeCount - a.likeCount : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (!post && !error) return <Screen><Loading /></Screen>;
  if (!post) return <Screen padded><Empty title="Post unavailable" body={error} onRetry={load} /></Screen>;

  return (
    <Screen edges={['top']}>
      <TopBar
        title="Post"
        onBack={() => router.back()}
        right={<Pressable onPress={() => {
          if (post.author.isMe) router.push(`/boost/${post.id}`);
          else Alert.alert(post.author.username, post.caption);
        }}><Icon name="ellipsis-horizontal" size={22} color={c.ink} /></Pressable>}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <PostCard post={post} onChange={setPost} />
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginTop: 4 }}>
          <T weight="bold">Comments · {compact(post.commentCount)}</T>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => setSort(sort === 'Top' ? 'Newest' : 'Top')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <T color={c.muted}>{sort}</T>
            <Icon name="chevron-down" size={14} color={c.muted} />
          </Pressable>
        </View>
        {ordered.map((comment) => (
          <View key={comment.id} style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 14 }}>
            <Avatar user={comment.author} size={34} />
            <View style={{ flex: 1 }}>
              <T size={14}><T weight="bold" size={14}>{comment.author.username}</T> {comment.text}</T>
              <View style={{ flexDirection: 'row', gap: 14, marginTop: 4 }}>
                <T size={12} color={c.muted}>{timeAgo(comment.createdAt)}</T>
                <T size={12} color={c.muted} weight="bold">{compact(comment.likeCount)} likes</T>
                <Pressable onPress={() => setText(`@${comment.author.username} `)}><T size={12} color={c.muted} weight="bold">Reply</T></Pressable>
              </View>
            </View>
            <Pressable onPress={() => likeComment(comment)}><Icon name={comment.liked ? 'heart' : 'heart-outline'} size={16} color={comment.liked ? c.heart : c.muted} /></Pressable>
          </View>
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderColor: c.line, paddingBottom: 12 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}>
          {reactions.map((emoji) => (
            <Pressable key={emoji} onPress={() => setText((current) => `${current}${emoji}`)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
              <T>{emoji}</T>
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 }}>
          <Avatar user={user} size={32} />
          <TextInput value={text} onChangeText={setText} placeholder="Add a comment…" placeholderTextColor={c.faint} style={{ flex: 1, color: c.ink, fontFamily: 'Nunito_600SemiBold', paddingVertical: 8 }} />
          <Pressable onPress={send}><T weight="bold" color={c.teal}>Post</T></Pressable>
        </View>
      </View>
    </Screen>
  );
}
