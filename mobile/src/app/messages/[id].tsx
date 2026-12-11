import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { getSocket } from '@/socket';
import { clock, dayLabel } from '@/format';
import { Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Conversation, Message } from '@/types';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const conversationId = Array.isArray(id) ? id[0] : id;
  const c = useTheme();
  const { token, user } = useAuth();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const list = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (!token || !conversationId) return;
    api<{ conversation: Conversation; messages: Message[] }>(`/api/conversations/${conversationId}/messages`, { token }).then((result) => {
      setConversation(result.conversation);
      setMessages(result.messages);
    }).catch(() => undefined);
  }, [token, conversationId]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !conversationId) return;
    const join = () => socket.emit('conversation:join', conversationId);
    socket.on('connect', join);
    if (socket.connected) join();
    const onMessage = (message: Message) => {
      if (message.conversationId !== conversationId) return;
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    };
    const onTyping = (payload: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (payload.conversationId === conversationId && payload.userId !== user?.id) setTyping(payload.isTyping);
    };
    socket.on('message:new', onMessage);
    socket.on('typing', onTyping);
    return () => {
      socket.off('connect', join);
      socket.off('message:new', onMessage);
      socket.off('typing', onTyping);
    };
  }, [conversationId, user?.id]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !conversationId) return;
    socket.emit('typing', { conversationId, isTyping: text.length > 0 });
  }, [text, conversationId]);

  async function send(body: Record<string, unknown>) {
    if (!token || !conversationId) return;
    const result = await api<{ message: Message }>(`/api/conversations/${conversationId}/messages`, { method: 'POST', token, body });
    setMessages((current) => current.some((item) => item.id === result.message.id) ? current : [...current, result.message]);
    setText('');
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (result.canceled || !result.assets[0]) return;
    await send({ type: 'image', mediaUrl: result.assets[0].uri, text: '' });
  }

  const other = conversation?.other;
  const lastMine = [...messages].reverse().find((message) => message.senderId === user?.id);

  return (
    <Screen edges={['top']}>
      <TopBar
        title=""
        onBack={() => router.back()}
        right={
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Pressable onPress={() => Alert.alert('Calls', 'Voice calls aren’t in this build yet.')}><Icon name="call-outline" size={20} color={c.ink} /></Pressable>
            <Pressable onPress={() => Alert.alert('Video', 'Video calls aren’t in this build yet.')}><Icon name="videocam-outline" size={22} color={c.ink} /></Pressable>
          </View>
        }
      />
      <Pressable onPress={() => other && router.push(`/user/${other.username}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 56, marginTop: -36, marginBottom: 8 }}>
        <View>
          <T weight="bold">{other?.username}</T>
          <T size={12} color={c.teal}>{typing ? 'Typing…' : other?.activeNow ? 'Active now' : ' '}</T>
        </View>
      </Pressable>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(item) => item.id}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          renderItem={({ item, index }) => {
            const mine = item.senderId === user?.id;
            const previous = messages[index - 1];
            const showDay = !previous || dayLabel(previous.createdAt) !== dayLabel(item.createdAt);
            return (
              <View>
                {showDay ? <T color={c.muted} size={12} style={{ textAlign: 'center', marginVertical: 8 }}>{dayLabel(item.createdAt)} · {clock(item.createdAt)}</T> : null}
                <View style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
                  {item.type === 'post' && item.postPreview ? (
                    <View style={{ width: 180, borderRadius: 16, overflow: 'hidden', backgroundColor: c.card }}>
                      <Image source={{ uri: item.postPreview.mediaUrl }} style={{ width: 180, height: 140 }} contentFit="cover" />
                      <T size={12} style={{ padding: 8 }}>{item.postPreview.title}</T>
                    </View>
                  ) : item.type === 'image' ? (
                    <Image source={{ uri: item.mediaUrl }} style={{ width: 180, height: 180, borderRadius: 16 }} contentFit="cover" />
                  ) : item.type === 'voice' ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: mine ? c.teal : c.card, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 }}>
                      <Icon name="play" size={16} color={mine ? '#fff' : c.teal} />
                      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
                        {Array.from({ length: 16 }).map((_, bar) => (
                          <View key={bar} style={{ width: 3, height: 6 + ((bar * 7) % 14), borderRadius: 2, backgroundColor: mine ? '#fff' : c.teal }} />
                        ))}
                      </View>
                      <T color={mine ? '#fff' : c.ink} size={12}>{item.duration || '0:04'}</T>
                    </View>
                  ) : (
                    <View style={{ maxWidth: '80%', backgroundColor: mine ? c.teal : c.card, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 }}>
                      <T color={mine ? '#fff' : c.ink}>{item.text}</T>
                    </View>
                  )}
                </View>
              </View>
            );
          }}
        />
        {lastMine?.seenAt ? <T size={11} color={c.muted} style={{ textAlign: 'right', paddingRight: 16 }}>Seen {clock(lastMine.seenAt)}</T> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 1, borderColor: c.line }}>
          <Pressable onPress={pickImage}><Icon name="camera-outline" size={24} color={c.ink} /></Pressable>
          <TextInput value={text} onChangeText={setText} placeholder="Message…" placeholderTextColor={c.faint} style={{ flex: 1, color: c.ink, fontFamily: 'Nunito_600SemiBold', paddingVertical: 8 }} />
          <Pressable onPress={() => setText((current) => `${current}😊`)}><Icon name="happy-outline" size={22} color={c.muted} /></Pressable>
          {text.trim() ? (
            <Pressable onPress={() => send({ type: 'text', text: text.trim() })}><Icon name="send" size={22} color={c.teal} /></Pressable>
          ) : (
            <Pressable onPress={() => Alert.alert('Voice notes', 'Microphone capture ships with a development build. You can still send text and photos.')}>
              <Icon name="mic-outline" size={22} color={c.ink} />
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
