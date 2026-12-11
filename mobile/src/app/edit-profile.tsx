import { useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { Avatar, Button, Field, Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';

const presets = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=70',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=70',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=70',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=70',
];

export default function EditProfileScreen() {
  const c = useTheme();
  const { user, patchUser, token } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [website, setWebsite] = useState(user?.website ?? '');
  const [category, setCategory] = useState(user?.category ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [available, setAvailable] = useState<string>('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  async function check(next: string) {
    setUsername(next);
    if (!token || next.trim().length < 3) return;
    const result = await api<{ available: boolean }>(`/api/auth/username/${encodeURIComponent(next.trim())}`, { token });
    setAvailable(result.available ? 'Available' : 'Taken');
  }

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled && result.assets[0]) setAvatarUrl(result.assets[0].uri);
  }

  async function save() {
    setBusy(true);
    try {
      await patchUser({ name, username, bio, website, category, avatarUrl });
      router.back();
    } catch (err) {
      Alert.alert('Profile', err instanceof Error ? err.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top']}>
      <TopBar title="Edit profile" onBack={() => router.back()} right={<Pressable onPress={save} disabled={busy}><T weight="bold" color={c.teal}>{busy ? 'Saving' : 'Done'}</T></Pressable>} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <Pressable onPress={choosePhoto}>
            <Avatar user={{ ...user, avatarUrl }} size={96} />
            <View style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: c.teal, borderRadius: 12, padding: 4 }}>
              <Icon name="camera" size={14} color="#fff" />
            </View>
          </Pressable>
          <Pressable onPress={choosePhoto}><T color={c.teal} weight="bold" style={{ marginTop: 8 }}>Change photo</T></Pressable>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {presets.map((uri) => (
            <Pressable key={uri} onPress={() => setAvatarUrl(uri)}>
              <Avatar user={{ name, avatarUrl: uri }} size={36} />
            </Pressable>
          ))}
        </View>
        <Label text="Name" />
        <Field value={name} onChangeText={setName} />
        <Label text="Username" />
        <Field value={username} onChangeText={check} autoCapitalize="none" accent={available === 'Available'} right={available === 'Available' ? <Icon name="checkmark-circle" size={16} color={c.teal} /> : null} />
        {available ? <T size={12} color={available === 'Available' ? c.teal : c.danger}>{available}</T> : null}
        <Label text="Bio" />
        <Field value={bio} onChangeText={setBio} multiline />
        <Label text="Website" />
        <Field value={website} onChangeText={setWebsite} autoCapitalize="none" />
        <Label text="Category" />
        <Field value={category} onChangeText={setCategory} placeholder="Photographer" />
        <Pressable onPress={() => patchUser({ isCreator: !user.isCreator })} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
          <T color={c.teal} weight="bold" style={{ flex: 1 }}>{user.isCreator ? 'Creator account is on' : 'Switch to creator account'}</T>
          <Icon name="chevron-forward" size={16} color={c.teal} />
        </Pressable>
        <Button label="Save profile" onPress={save} disabled={busy} />
      </ScrollView>
    </Screen>
  );
}

function Label({ text }: { text: string }) {
  const c = useTheme();
  return <T size={12} color={c.muted} weight="bold">{text}</T>;
}
