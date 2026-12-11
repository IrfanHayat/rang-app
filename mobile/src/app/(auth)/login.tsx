import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/auth';
import { ApiError } from '@/api';
import { Button, Field, Icon, Logo, Screen, T, Wordmark } from '@/components/ui';
import { useTheme } from '@/theme';

const languages = ['English (Pakistan)', 'English (UK)', 'Urdu'];

export default function LoginScreen() {
  const c = useTheme();
  const { login } = useAuth();
  const [username, setUsername] = useState('hira.malik');
  const [password, setPassword] = useState('RangDemo123');
  const [show, setShow] = useState(false);
  const [language, setLanguage] = useState(languages[0]);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await login(username.trim(), password);
      router.replace('/home');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log in.');
    } finally {
      setBusy(false);
    }
  }

  function soon(which: string) {
    Alert.alert(`${which} sign-in`, `${which} sign-in isn’t configured in this build. Use your rang username for now.`);
  }

  return (
    <Screen padded>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
        <Pressable onPress={() => setPicking(true)} style={{ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 }}>
          <T size={13} color={c.muted}>{language}</T>
          <Icon name="chevron-down" size={14} color={c.muted} />
        </Pressable>
        <View style={{ alignItems: 'center', marginTop: 12, gap: 8 }}>
          <Logo size={72} />
          <Wordmark size={32} />
        </View>
        <T weight="extra" size={28} style={{ marginTop: 28 }}>Welcome back</T>
        <T color={c.muted} style={{ marginTop: 4, marginBottom: 22 }}>Log in to see what your people are up to.</T>
        <View style={{ gap: 12 }}>
          <Field icon="person-outline" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} placeholder="Username" />
          <Field
            icon="lock-closed-outline"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!show}
            placeholder="Password"
            right={<Pressable onPress={() => setShow((value) => !value)}><Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={c.muted} /></Pressable>}
          />
        </View>
        <Pressable onPress={() => router.push('/forgot')} style={{ alignSelf: 'flex-end', marginTop: 10 }}>
          <T color={c.teal} weight="bold" size={13}>Forgot password?</T>
        </Pressable>
        {error ? <T color={c.danger} size={13} style={{ marginTop: 8 }}>{error}</T> : null}
        <View style={{ marginTop: 16 }}>
          <Button label={busy ? 'Logging in…' : 'Log in'} onPress={submit} disabled={busy} />
        </View>
        <T color={c.faint} size={12} style={{ textAlign: 'center', marginTop: 10 }}>Demo · hira.malik / RangDemo123</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          <T color={c.faint} size={12}>OR</T>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        </View>
        <View style={{ gap: 10 }}>
          <Button label="Continue with Google" variant="outline" onPress={() => soon('Google')} icon={<T weight="extra" color="#4285F4">G</T>} />
          <Button label="Continue with phone number" variant="outline" onPress={() => soon('Phone')} icon={<Icon name="call-outline" size={18} color={c.ink} />} />
        </View>
        <Pressable onPress={() => router.push('/signup')} style={{ marginTop: 22, alignItems: 'center' }}>
          <T color={c.muted}>New to rang? <T color={c.teal} weight="bold">Create account</T></T>
        </Pressable>
      </ScrollView>
      <Modal visible={picking} transparent animationType="fade" onRequestClose={() => setPicking(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }} onPress={() => setPicking(false)}>
          <View style={{ backgroundColor: c.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 8 }}>
            {languages.map((item) => (
              <Pressable key={item} onPress={() => { setLanguage(item); setPicking(false); }} style={{ paddingVertical: 12 }}>
                <T weight={item === language ? 'bold' : 'regular'} color={item === language ? c.teal : c.ink}>{item}</T>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}
