import { type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/auth';
import { Icon, Screen, T, Toggle, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { User } from '@/types';

export default function SettingsScreen() {
  const c = useTheme();
  const { user, patchUser, logout } = useAuth();
  if (!user) return null;

  async function save(body: Partial<User>) {
    await patchUser(body);
  }

  return (
    <Screen edges={['top']}>
      <TopBar title="Settings" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ margin: 16, backgroundColor: c.card, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 }}>
          <T color={c.faint}>Search settings</T>
        </View>
        <Section label="ACCOUNT" />
        <Row icon="person-outline" label="Personal information" onPress={() => router.push('/edit-profile')} />
        <Row icon="lock-closed-outline" label="Password and security" onPress={() => router.push('/password')} />
        <Row icon="shield-checkmark-outline" label="Verified badge" hint="Get the teal tick" onPress={() => router.push('/verified')} trailing={<View style={{ backgroundColor: c.teal, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}><T color="#fff" weight="bold" size={13}>Get</T></View>} />
        <Section label="PRIVACY" />
        <Row icon="lock-closed-outline" label="Private account" trailing={<Toggle value={user.isPrivate} onChange={(value) => save({ isPrivate: value })} />} />
        <Row icon="eye-outline" label="Activity status" trailing={<Toggle value={user.showActivityStatus !== false} onChange={(value) => save({ showActivityStatus: value })} />} />
        <Section label="APP" />
        <Row icon="notifications-outline" label="Notifications" onPress={() => router.push('/notifications')} />
        <Row icon="moon-outline" label="Dark mode" trailing={<Toggle value={Boolean(user.darkMode)} onChange={(value) => save({ darkMode: value })} />} />
        <Row icon="globe-outline" label="Language" value={user.language || 'English (Pakistan)'} valueColor={c.danger} onPress={() => {
          const next = user.language === 'Urdu' ? 'English (Pakistan)' : 'Urdu';
          save({ language: next });
        }} />
        <Pressable
          onPress={() => Alert.alert('Log out', 'Log out of rang on this device?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log out', style: 'destructive', onPress: () => logout().then(() => router.replace('/login')) },
          ])}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 16 }}
        >
          <Icon name="log-out-outline" size={20} color={c.danger} />
          <T color={c.danger} weight="bold">Log out</T>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Section({ label }: { label: string }) {
  const c = useTheme();
  return <T size={12} weight="bold" color={c.muted} style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 6 }}>{label}</T>;
}

function Row({ icon, label, hint, value, valueColor, onPress, trailing }: { icon: 'person-outline' | 'lock-closed-outline' | 'shield-checkmark-outline' | 'eye-outline' | 'notifications-outline' | 'moon-outline' | 'globe-outline'; label: string; hint?: string; value?: string; valueColor?: string; onPress?: () => void; trailing?: ReactNode }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12 }}>
      <Icon name={icon} size={20} color={c.ink} />
      <View style={{ flex: 1 }}>
        <T weight="semi">{label}</T>
        {hint ? <T size={12} color={c.muted}>{hint}</T> : null}
      </View>
      {value ? <T color={valueColor || c.muted} size={13}>{value}</T> : null}
      {trailing || (onPress ? <Icon name="chevron-forward" size={16} color={c.faint} /> : null)}
    </Pressable>
  );
}
