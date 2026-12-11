import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { Button, Field, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';

export default function PasswordScreen() {
  const c = useTheme();
  const { token } = useAuth();
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNext] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save() {
    if (!token) return;
    setError('');
    setMessage('');
    try {
      await api('/api/users/me/password', { method: 'POST', token, body: { currentPassword, newPassword } });
      setMessage('Password updated.');
      setCurrent('');
      setNext('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update password.');
    }
  }

  return (
    <Screen padded>
      <TopBar title="Password" onBack={() => router.back()} />
      <View style={{ gap: 12 }}>
        <Field value={currentPassword} onChangeText={setCurrent} secureTextEntry placeholder="Current password" />
        <Field value={newPassword} onChangeText={setNext} secureTextEntry placeholder="New password" />
        {error ? <T color={c.danger}>{error}</T> : null}
        {message ? <T color={c.teal} weight="bold">{message}</T> : null}
        <Button label="Update password" onPress={save} disabled={newPassword.length < 8 || !currentPassword} />
      </View>
    </Screen>
  );
}
