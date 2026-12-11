import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { useVerifiedEntitlement } from '@/purchases';
import { compact } from '@/format';
import { useTheme } from '@/theme';
import type { Post, User } from '@/types';
import { Avatar, Button, Empty, Icon, Loading, Screen, T, Verified } from './ui';

export function ProfileView({ username }: { username: string }) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const { token, user: me } = useAuth();
  const entitled = useVerifiedEntitlement();
  const [profile, setProfile] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [followedBy, setFollowedBy] = useState<{ username: string }[]>([]);
  const [tab, setTab] = useState<'grid' | 'reels' | 'tagged'>('grid');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const target = username === 'me' ? me?.username : username;

  const load = useCallback(async () => {
    if (!token || !target) return;
    try {
      const result = await api<{ user: User; posts: Post[]; followedBy: { username: string }[] }>(`/api/users/${target}`, { token });
      setProfile(result.user);
      setPosts(result.posts);
      setFollowedBy(result.followedBy);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this profile.');
    }
  }, [token, target]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!profile && !error) return <Screen><Loading /></Screen>;
  if (!profile) return <Screen padded><Empty title="Profile unavailable" body={error} onRetry={load} /></Screen>;

  const verified = profile.isVerified || (profile.isMe && entitled);
  const cell = (width - 4) / 3;
  const grid = tab === 'reels' ? posts.filter((post) => post.type === 'reel') : tab === 'grid' ? posts.filter((post) => post.type !== 'reel') : [];

  async function toggleFollow() {
    if (!token || !profile) return;
    setBusy(true);
    try {
      if (profile.isFollowing) await api(`/api/users/${profile.username}/follow`, { method: 'DELETE', token });
      else await api(`/api/users/${profile.username}/follow`, { method: 'POST', token });
      await load();
    } catch (err) {
      Alert.alert('Follow', err instanceof ApiError ? err.message : 'Could not update follow.');
    } finally {
      setBusy(false);
    }
  }

  async function message() {
    if (!token || !profile) return;
    const opened = await api<{ conversation: { id: string } }>('/api/conversations', { method: 'POST', token, body: { username: profile.username } });
    router.push(`/messages/${opened.conversation.id}`);
  }

  async function subscribe() {
    if (!token || !profile) return;
    await api(`/api/users/${profile.username}/subscribe`, { method: 'POST', token });
    await load();
  }

  return (
    <Screen edges={profile.isMe ? ['top'] : ['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 48 }}>
        {profile.isMe ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <T weight="extra" size={20}>{profile.username}</T>
            <Icon name="chevron-down" size={16} color={c.ink} />
          </View>
        ) : (
          <Pressable onPress={() => router.back()} hitSlop={8}><Icon name="chevron-back" size={26} color={c.ink} /></Pressable>
        )}
        {!profile.isMe ? (
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
            <T weight="bold" size={16}>{profile.username}</T>
            {verified ? <Verified /> : null}
          </View>
        ) : <View style={{ flex: 1 }} />}
        {profile.isMe ? (
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Pressable onPress={() => router.push('/create')}><Icon name="add" size={26} color={c.ink} /></Pressable>
            <Pressable onPress={() => router.push('/settings')}><Icon name="menu" size={26} color={c.ink} /></Pressable>
          </View>
        ) : (
          <Icon name="ellipsis-horizontal" size={22} color={c.ink} />
        )}
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingTop: 8 }}>
          <Avatar user={profile} size={86} />
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around' }}>
            <Stat value={compact(profile.postCount)} label="Posts" />
            <Stat value={compact(profile.followerCount)} label="Followers" onPress={() => router.push(`/followers/${profile.username}?tab=followers`)} />
            <Stat value={compact(profile.followingCount)} label="Following" onPress={() => router.push(`/followers/${profile.username}?tab=following`)} />
          </View>
        </View>
        <View style={{ paddingHorizontal: 18, paddingTop: 12 }}>
          <T weight="bold">{profile.name}</T>
          {profile.category ? <T color={c.muted} size={13}>{profile.category}</T> : null}
          {profile.bio ? <T size={14} style={{ marginTop: 4 }}>{profile.bio}</T> : null}
          {profile.website ? <T color={c.teal} weight="bold" size={14} style={{ marginTop: 4 }}>{profile.website}</T> : null}
          {followedBy.length ? (
            <T color={c.muted} size={13} style={{ marginTop: 6 }}>
              Followed by {followedBy.map((person) => person.username).join(', ')}
            </T>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 14 }}>
          {profile.isMe ? (
            <>
              <View style={{ flex: 1 }}><Button label="Edit profile" variant="outline" onPress={() => router.push('/edit-profile')} /></View>
              <View style={{ flex: 1 }}><Button label="Share profile" variant="outline" onPress={() => Share.share({ message: `https://rang.app/${profile.username}` })} /></View>
            </>
          ) : (
            <>
              <View style={{ flex: 1 }}>
                <Button label={busy ? '…' : profile.isFollowing ? 'Following' : profile.followRequestPending ? 'Requested' : 'Follow'} variant={profile.isFollowing ? 'outline' : 'primary'} onPress={toggleFollow} disabled={busy} />
              </View>
              <View style={{ flex: 1 }}><Button label="Message" variant="outline" onPress={message} /></View>
              {profile.isCreator ? (
                <Pressable onPress={subscribe} style={{ backgroundColor: profile.isSubscribed ? c.card : c.teal, borderRadius: 16, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: profile.isSubscribed ? 1 : 0, borderColor: c.line }}>
                  <T weight="bold" color={profile.isSubscribed ? c.ink : '#fff'} size={13}>{profile.isSubscribed ? 'Subscribed' : 'Subscribe'}</T>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16, gap: 16 }}>
          {profile.highlights.map((item) => (
            <View key={item.title} style={{ width: 68, alignItems: 'center' }}>
              <Image source={{ uri: item.coverUrl }} style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: c.line }} contentFit="cover" />
              <T size={11} numberOfLines={1} style={{ marginTop: 4 }}>{item.title}</T>
            </View>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line }}>
          {(['grid', 'reels', 'tagged'] as const).map((item) => (
            <Pressable key={item} onPress={() => setTab(item)} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: tab === item ? 2 : 0, borderColor: c.ink }}>
              <Icon name={item === 'grid' ? 'grid-outline' : item === 'reels' ? 'film-outline' : 'person-outline'} size={22} color={tab === item ? c.ink : c.muted} />
            </Pressable>
          ))}
        </View>
        {tab === 'tagged' ? <Empty title="No tags yet" body="Photos you’re tagged in will show up here." /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {grid.map((post) => (
            <Pressable key={post.id} onPress={() => router.push(`/post/${post.id}`)} style={{ width: cell, height: cell, padding: 1 }}>
              <Image source={{ uri: post.mediaUrl }} style={{ flex: 1, backgroundColor: c.line }} contentFit="cover" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

function Stat({ value, label, onPress }: { value: string; label: string; onPress?: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center' }}>
      <T weight="extra" size={18}>{value}</T>
      <T size={12} color={c.muted}>{label}</T>
    </Pressable>
  );
}
