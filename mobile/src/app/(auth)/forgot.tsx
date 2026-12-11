import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/api';
import { Button, Field, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';

export default function ForgotScreen() {
  const c = useTheme();
  const [email, setEmail] = useState('hira@example.com');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const result = await api<{ message: string }>('/api/auth/forgot', { body: { email } });
      setMessage(result.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen padded>
      <TopBar title="Reset password" onBack={() => router.back()} />
      <T color={c.muted} style={{ marginBottom: 16 }}>We’ll send a reset link if an account uses this email. Mail delivery isn’t connected in this build, so the confirmation stays on this screen.</T>
      <Field icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" />
      <View style={{ marginTop: 16 }}>
        <Button label={busy ? 'Sending…' : 'Send reset link'} onPress={submit} disabled={busy || !email.includes('@')} />
      </View>
      {message ? <T color={c.teal} weight="bold" style={{ marginTop: 16 }}>{message}</T> : null}
    </Screen>
  );
}
