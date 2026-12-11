import { useEffect, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { timeAgo } from '@/format';
import { Icon, Loading, T, Verified } from '@/components/ui';
import type { StoryGroup } from '@/types';

export default function StoryScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const name = Array.isArray(username) ? username[0] : username;
  const { token } = useAuth();
  const [group, setGroup] = useState<StoryGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [reply, setReply] = useState('');

  useEffect(() => {
    if (!token || !name) return;
    api<{ stories: StoryGroup[] }>('/api/stories', { token }).then((result) => {
      setGroup(result.stories.find((item) => item.user.username === name) ?? null);
    }).catch(() => setGroup(null)).finally(() => setReady(true));
  }, [token, name]);

  const item = group?.items[index];

  useEffect(() => {
    if (!token || !item) return;
    api(`/api/stories/${item.id}/view`, { method: 'POST', token }).catch(() => undefined);
    const timer = setTimeout(() => advance(1), 6000);
    return () => clearTimeout(timer);
  }, [item?.id, token]);

  function advance(step: number) {
    if (!group) return;
    const next = index + step;
    if (next < 0) return;
    if (next >= group.items.length) router.back();
    else setIndex(next);
  }

  async function send() {
    if (!token || !name || !reply.trim()) return;
    const opened = await api<{ conversation: { id: string } }>('/api/conversations', { method: 'POST', token, body: { username: name } });
    await api(`/api/conversations/${opened.conversation.id}/messages`, { method: 'POST', token, body: { text: reply.trim() } });
    setReply('');
    Alert.alert('Sent', 'Your reply is in the chat.');
  }

  if (!ready) return <View style={{ flex: 1, backgroundColor: '#000' }}><Loading /></View>;
  if (!group || !item) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <T color="#fff">This story has expired.</T>
        <Pressable onPress={() => router.back()}><T color="#14C4B4" weight="bold">Close</T></Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar style="light" />
      <Image source={{ uri: item.mediaUrl }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
      <LinearGradient colors={['rgba(0,0,0,0.55)', 'transparent', 'rgba(0,0,0,0.65)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <Pressable style={{ position: 'absolute', left: 0, top: 120, bottom: 140, width: '35%' }} onPress={() => advance(-1)} />
      <Pressable style={{ position: 'absolute', right: 0, top: 120, bottom: 140, width: '65%' }} onPress={() => advance(1)} />
      <View style={{ position: 'absolute', top: 54, left: 10, right: 10 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {group.items.map((story, storyIndex) => (
            <View key={story.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: storyIndex <= index ? '#fff' : 'rgba(255,255,255,0.35)' }} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 }}>
          <T weight="bold" color="#fff">{group.user.username}</T>
          {group.user.isVerified ? <Verified /> : null}
          <T color="rgba(255,255,255,0.8)" size={12}>{timeAgo(item.createdAt, true)} · {group.user.location || ''}</T>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.back()} hitSlop={10}><Icon name="close" size={26} color="#fff" /></Pressable>
        </View>
      </View>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 120 }}>
        {item.caption ? <T weight="extra" color="#fff" size={32}>{item.caption}</T> : null}
        {item.location ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, backgroundColor: 'rgba(0,0,0,0.35)', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 }}>
            <Icon name="location" size={14} color="#fff" />
            <T color="#fff" weight="bold" size={13}>{item.location}</T>
          </View>
        ) : null}
      </View>
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: 36, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', borderRadius: 22, paddingHorizontal: 14 }}>
          <TextInput value={reply} onChangeText={setReply} placeholder="Send a message…" placeholderTextColor="rgba(255,255,255,0.8)" style={{ color: '#fff', paddingVertical: 10, fontFamily: 'Nunito_600SemiBold' }} />
        </View>
        <Pressable onPress={send}><Icon name="heart-outline" size={26} color="#fff" /></Pressable>
        <Pressable onPress={send}><Icon name="paper-plane-outline" size={24} color="#fff" /></Pressable>
      </View>
    </View>
  );
}
