import { useState } from 'react';
import { Alert, Pressable, Share, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { compact } from '@/format';
import { useTheme } from '@/theme';
import type { Post } from '@/types';
import { Avatar, Icon, NameRow, T } from './ui';

export function PostCard({ post, onChange }: { post: Post; onChange?: (post: Post) => void }) {
  const c = useTheme();
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);

  async function like() {
    if (!token || busy) return;
    const snapshot = post;
    const next = { ...post, liked: !post.liked, likeCount: post.likeCount + (post.liked ? -1 : 1) };
    onChange?.(next);
    setBusy(true);
    try {
      const result = await api<{ liked: boolean; likeCount: number }>(`/api/posts/${post.id}/like`, { method: 'POST', token });
      onChange?.({ ...snapshot, liked: result.liked, likeCount: result.likeCount });
    } catch {
      onChange?.(snapshot);
    } finally {
      setBusy(false);
    }
  }

  async function bookmark() {
    if (!token) return;
    const snapshot = post;
    onChange?.({ ...post, bookmarked: !post.bookmarked });
    try {
      const result = await api<{ bookmarked: boolean }>(`/api/posts/${post.id}/bookmark`, { method: 'POST', token });
      onChange?.({ ...snapshot, bookmarked: result.bookmarked });
    } catch {
      onChange?.(snapshot);
    }
  }

  async function share() {
    if (!token) return;
    const result = await Share.share({ message: `${post.author.username} on rang\n${post.caption}` });
    if (result.action === Share.sharedAction) {
      const updated = await api<{ shareCount: number }>(`/api/posts/${post.id}/share`, { method: 'POST', token });
      onChange?.({ ...post, shareCount: updated.shareCount });
    }
  }

  function shop() {
    Alert.alert(post.sponsorHeadline || post.author.username, `${post.caption}\n\nCheckout isn’t connected in this build.`);
  }

  return (
    <View style={{ paddingBottom: 18 }}>
      <Pressable onPress={() => router.push(`/user/${post.author.username}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 10 }}>
        <Avatar user={post.author} size={38} />
        <View style={{ flex: 1 }}>
          <NameRow user={post.author} />
          {post.isSponsored ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="flash" size={12} color={c.orange} />
              <T size={12} color={c.orange} weight="bold">
                Sponsored
              </T>
            </View>
          ) : post.location ? (
            <T size={12} color={c.muted}>
              {post.location}
            </T>
          ) : null}
        </View>
      </Pressable>

      <Pressable onPress={() => router.push(`/post/${post.id}`)}>
        <Image source={{ uri: post.mediaUrl }} style={{ width: '100%', aspectRatio: post.isSponsored ? 1.35 : 1.05, backgroundColor: c.line }} contentFit="cover" />
      </Pressable>

      {post.isSponsored ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T weight="bold" size={16}>
              {post.sponsorHeadline}
            </T>
            <T size={13} color={c.muted}>
              {post.sponsorSubline}
            </T>
          </View>
          <Pressable onPress={shop} style={{ borderWidth: 1.5, borderColor: c.teal, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8 }}>
            <T weight="bold" color={c.teal} size={14}>
              {post.sponsorCta || 'Shop now'}
            </T>
          </Pressable>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 8 }}>
        <Pressable onPress={like} style={styles.action}>
          <Icon name={post.liked ? 'heart' : 'heart-outline'} size={24} color={post.liked ? c.heart : c.ink} />
          {post.showLikeCount ? <T weight="bold" size={13}>{compact(post.likeCount)}</T> : null}
        </Pressable>
        <Pressable onPress={() => router.push(`/post/${post.id}`)} style={styles.action}>
          <Icon name="chatbubble-outline" size={22} color={c.ink} />
          <T weight="bold" size={13}>{compact(post.commentCount)}</T>
        </Pressable>
        <Pressable onPress={share} style={styles.action}>
          <Icon name="paper-plane-outline" size={22} color={c.ink} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={bookmark} hitSlop={8}>
          <Icon name={post.bookmarked ? 'bookmark' : 'bookmark-outline'} size={22} color={c.ink} />
        </Pressable>
      </View>

      {post.caption ? (
        <T size={14} style={{ paddingHorizontal: 16, paddingTop: 6 }}>
          <T weight="bold" size={14}>{post.author.username} </T>
          {post.caption}
        </T>
      ) : null}
    </View>
  );
}

const styles = { action: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 6, paddingHorizontal: 6, paddingVertical: 4 } };
