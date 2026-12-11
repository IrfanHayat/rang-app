import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { setDraft } from '@/draft';
import { useTheme } from '@/theme';
import type { StoryGroup, User } from '@/types';
import { Avatar, Icon, T } from './ui';

export function StoriesRow({ groups, me }: { groups: StoryGroup[]; me: User | null }) {
  const c = useTheme();
  const others = groups.filter((group) => group.user.id !== me?.id);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 8, gap: 14 }}>
      <Pressable
        onPress={() => {
          setDraft({ mediaUrl: '', kind: 'story', label: '' });
          router.push('/create');
        }}
        style={{ width: 72, alignItems: 'center' }}
      >
        <View>
          <Avatar user={me} size={64} />
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: c.teal, borderWidth: 2, borderColor: c.cream, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="add" size={14} color="#fff" />
          </View>
        </View>
        <T size={11} numberOfLines={1} style={{ marginTop: 6 }}>Your story</T>
      </Pressable>
      {others.map((group) => {
        const seen = group.items.every((item) => item.viewed);
        return (
          <Pressable key={group.user.id} onPress={() => router.push(`/story/${group.user.username}`)} style={{ width: 72, alignItems: 'center' }}>
            <View style={{ padding: 2, borderRadius: 40, borderWidth: 2, borderColor: seen ? c.line : c.teal }}>
              <Avatar user={group.user} size={60} />
            </View>
            <T size={11} numberOfLines={1} style={{ marginTop: 6, maxWidth: 72 }}>{group.user.username}</T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
