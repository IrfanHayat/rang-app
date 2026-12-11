import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { getDraft, setDraft, type DraftKind } from '@/draft';
import { Icon, Screen, T } from '@/components/ui';
import { useTheme } from '@/theme';
import type { LibraryItem } from '@/types';

const modes: { id: DraftKind | 'live'; label: string }[] = [
  { id: 'post', label: 'POST' },
  { id: 'story', label: 'STORY' },
  { id: 'reel', label: 'REEL' },
  { id: 'live', label: 'LIVE' },
];

export default function CreateScreen() {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const { token } = useAuth();
  const params = useLocalSearchParams<{ kind?: string }>();
  const initial = params.kind === 'story' || params.kind === 'reel' || getDraft().kind === 'story' || getDraft().kind === 'reel' ? (params.kind === 'reel' || getDraft().kind === 'reel' ? 'reel' : 'story') : 'post';
  const [kind, setKind] = useState<DraftKind>(initial);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [selected, setSelected] = useState<LibraryItem | null>(null);

  useEffect(() => {
    if (!token) return;
    api<{ items: LibraryItem[] }>('/api/media/library', { token }).then((result) => {
      setItems(result.items);
      setSelected(result.items[0] ?? null);
    }).catch(() => undefined);
  }, [token]);

  const cell = (width - 6) / 4;

  function next() {
    if (!selected) return;
    setDraft({ mediaUrl: selected.url, kind, label: selected.label });
    router.push('/create/caption');
  }

  return (
    <Screen edges={['top']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 48 }}>
        <Pressable onPress={() => router.back()} hitSlop={8}><Icon name="close" size={26} color={c.ink} /></Pressable>
        <T weight="bold" size={17} style={{ flex: 1, textAlign: 'center' }}>{kind === 'story' ? 'New story' : kind === 'reel' ? 'New reel' : 'New post'}</T>
        <Pressable onPress={next} style={{ backgroundColor: c.teal, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 }}>
          <T color="#fff" weight="bold">Next</T>
        </Pressable>
      </View>
      {selected ? <Image source={{ uri: selected.url }} style={{ width: '100%', height: width * 0.72, backgroundColor: c.line }} contentFit="cover" /> : <View style={{ height: width * 0.72, backgroundColor: c.line }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 }}>
        <T weight="bold">Recents</T>
        <Icon name="chevron-down" size={14} color={c.ink} />
        <View style={{ flex: 1 }} />
        <T size={13} color={c.muted}>Select multiple</T>
        <Icon name="camera-outline" size={18} color={c.ink} />
      </View>
      <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', paddingBottom: 80 }}>
        {items.map((item) => {
          const on = selected?.id === item.id;
          return (
            <Pressable key={item.id} onPress={() => setSelected(item)} style={{ width: cell, height: cell, padding: 1 }}>
              <Image source={{ uri: item.url }} style={{ flex: 1 }} contentFit="cover" />
              {on ? <View style={{ position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: c.teal, alignItems: 'center', justifyContent: 'center' }}><Icon name="checkmark" size={12} color="#fff" /></View> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, borderTopWidth: 1, borderColor: c.line }}>
        {modes.map((mode) => (
          <Pressable key={mode.id} onPress={() => {
            if (mode.id === 'live') {
              Alert.alert('Live', 'Live video isn’t in this build yet.');
              return;
            }
            setKind(mode.id);
          }}>
            <T weight="bold" size={13} color={kind === mode.id ? c.teal : c.muted}>{mode.label}</T>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
