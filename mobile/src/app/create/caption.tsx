import { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { getDraft } from '@/draft';
import { Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';

const audiences = ['Everyone', 'Followers', 'Close friends'];

export default function CaptionScreen() {
  const c = useTheme();
  const { token } = useAuth();
  const draft = getDraft();
  const [caption, setCaption] = useState(draft.label ? `${draft.label}. ` : '');
  const [location, setLocation] = useState('');
  const [editingLocation, setEditingLocation] = useState(false);
  const [audience, setAudience] = useState(audiences[0]);
  const [allowComments, setAllowComments] = useState(true);
  const [showLikeCount, setShowLikeCount] = useState(true);
  const [boost, setBoost] = useState(false);
  const [busy, setBusy] = useState(false);

  async function share() {
    if (!token || !draft.mediaUrl) {
      Alert.alert('Choose a photo first');
      router.back();
      return;
    }
    setBusy(true);
    try {
      if (draft.kind === 'story') {
        await api('/api/stories', { method: 'POST', token, body: { mediaUrl: draft.mediaUrl, caption, location } });
        router.replace('/home');
        return;
      }
      const created = await api<{ post: { id: string } }>('/api/posts', {
        method: 'POST',
        token,
        body: {
          type: draft.kind === 'reel' ? 'reel' : 'photo',
          mediaUrl: draft.mediaUrl,
          caption,
          location,
          allowComments,
          showLikeCount,
          audience,
          audioTitle: draft.kind === 'reel' ? 'Original audio' : '',
        },
      });
      if (boost) router.replace(`/boost/${created.post.id}`);
      else router.replace(draft.kind === 'reel' ? '/reels' : '/home');
    } catch (err) {
      Alert.alert('Could not share', err instanceof ApiError ? err.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top']}>
      <TopBar title={draft.kind === 'story' ? 'Your story' : 'New post'} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Image source={{ uri: draft.mediaUrl }} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: c.line }} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <ScrollView style={{ maxHeight: 90 }}>
              <T>{caption || 'Write a caption…'}</T>
            </ScrollView>
            <Pressable onPress={() => setCaption(caption ? '' : 'Golden hour in Hunza. Worth every kilometre of the drive up. #hunza #pakistan')}>
              <T size={12} color={c.teal} weight="bold">{caption ? 'Clear' : 'Use a sample caption'}</T>
            </Pressable>
          </View>
        </View>
        <CaptionEditor value={caption} onChange={setCaption} />
        <T size={12} color={c.muted} style={{ alignSelf: 'flex-end' }}>{caption.length} / 2,200</T>
        <Row icon="person-outline" label="Tag people" onPress={() => setCaption((current) => `${current}${current.endsWith(' ') || !current ? '' : ' '}@sana.eats `)} />
        <Row icon="location-outline" label={location || 'Add location'} onPress={() => setEditingLocation(true)} />
        {editingLocation ? (
          <CaptionEditor value={location} onChange={setLocation} placeholder="Hunza Valley" />
        ) : null}
        <Row icon="musical-notes-outline" label="Add music" onPress={() => Alert.alert('Music', 'A music library isn’t connected in this build.')} />
        <Row icon="people-outline" label="Audience" value={audience} onPress={() => setAudience(audiences[(audiences.indexOf(audience) + 1) % audiences.length] ?? 'Everyone')} />
        {draft.kind !== 'story' ? (
          <>
            <ToggleRow icon="chatbubble-outline" label="Allow comments" value={allowComments} onChange={setAllowComments} />
            <ToggleRow icon="heart-outline" label="Show like count" value={showLikeCount} onChange={setShowLikeCount} />
            <Pressable onPress={() => setBoost((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: boost ? '#F8E7B2' : '#FBF3D8', borderRadius: 14, padding: 12, marginTop: 8 }}>
              <Icon name="megaphone-outline" size={18} color="#A16207" />
              <View style={{ flex: 1 }}>
                <T weight="bold">Boost this post</T>
                <T size={12} color={c.muted}>Reach more people from Rs 500</T>
              </View>
              <Icon name={boost ? 'checkmark-circle' : 'chevron-forward'} size={18} color="#A16207" />
            </Pressable>
          </>
        ) : null}
        <Pressable onPress={share} disabled={busy} style={{ marginTop: 18, backgroundColor: c.teal, borderRadius: 16, paddingVertical: 16, alignItems: 'center', opacity: busy ? 0.6 : 1 }}>
          <T weight="bold" color="#fff">{busy ? 'Sharing…' : 'Share'}</T>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function CaptionEditor({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  const c = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder || 'Write a caption…'}
      placeholderTextColor={c.faint}
      multiline
      style={{ color: c.ink, fontFamily: 'Nunito_600SemiBold', minHeight: 40 }}
    />
  );
}

function Row({ icon, label, value, onPress }: { icon: 'person-outline' | 'location-outline' | 'musical-notes-outline' | 'people-outline'; label: string; value?: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line }}>
      <Icon name={icon} size={20} color={c.ink} />
      <T style={{ flex: 1 }}>{label}</T>
      {value ? <T color={c.muted}>{value}</T> : null}
      <Icon name="chevron-forward" size={16} color={c.faint} />
    </Pressable>
  );
}

function ToggleRow({ icon, label, value, onChange }: { icon: 'chatbubble-outline' | 'heart-outline'; label: string; value: boolean; onChange: (value: boolean) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
      <Icon name={icon} size={20} color={c.ink} />
      <T style={{ flex: 1 }}>{label}</T>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: c.teal, false: c.line }} />
    </View>
  );
}
