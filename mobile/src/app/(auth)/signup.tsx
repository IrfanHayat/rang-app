import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { api, ApiError } from '@/api';
import { useAuth } from '@/auth';
import { Button, Field, Icon, Screen, T, TopBar } from '@/components/ui';
import { useTheme } from '@/theme';
import type { User } from '@/types';

const interests = ['Food', 'Travel', 'Art', 'Photography', 'Pets', 'Streets', 'Music', 'Fashion'];

function strength(password: string) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  const labels = ['Weak', 'Fair', 'Good', 'Strong'] as const;
  return { score, label: labels[Math.min(3, Math.max(0, score - 1))] ?? 'Weak' };
}

export default function SignupScreen() {
  const c = useTheme();
  const { signup, finishOnboarding } = useAuth();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('Hira Malik');
  const [email, setEmail] = useState('hira@example.com');
  const [username, setUsername] = useState('hira.malik');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [agree, setAgree] = useState(true);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>(['Photography', 'Travel']);
  const [people, setPeople] = useState<User[]>([]);
  const [follows, setFollows] = useState<string[]>([]);
  const meter = strength(password);

  useEffect(() => {
    const handle = setTimeout(async () => {
      if (username.trim().length < 3) {
        setAvailable(null);
        return;
      }
      try {
        const result = await api<{ available: boolean; reason?: string }>(`/api/auth/username/${encodeURIComponent(username.trim())}`);
        setAvailable(result.available);
        setReason(result.reason || '');
      } catch {
        setAvailable(null);
      }
    }, 250);
    return () => clearTimeout(handle);
  }, [username]);

  async function continueAccount() {
    setError('');
    if (!agree) {
      setError('Please agree to the terms to continue.');
      return;
    }
    if (available === false) {
      setError(reason || 'That username is taken.');
      return;
    }
    setBusy(true);
    try {
      const result = await signup({ name: name.trim(), email: email.trim(), username: username.trim(), password });
      setSessionToken(result.token);
      const suggested = await api<{ users: User[] }>('/api/users/suggested', { token: result.token });
      setPeople(suggested.users);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  }

  async function finish(selected: string[]) {
    if (!sessionToken) return;
    setBusy(true);
    try {
      await api('/api/users/me', { method: 'PATCH', token: sessionToken, body: { interests: picked } });
      await Promise.all(selected.map((person) => api(`/api/users/${person}/follow`, { method: 'POST', token: sessionToken })));
      finishOnboarding();
      router.replace('/home');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not finish setup.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen padded>
      <TopBar title="" onBack={() => (step === 1 ? router.back() : setStep(step - 1))} right={<T color={c.muted} size={13}>Step {step} of 3</T>} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        {step === 1 ? (
          <>
            <T weight="extra" size={28}>Create your account</T>
            <T color={c.muted} style={{ marginTop: 4, marginBottom: 18 }}>Join 2 million people sharing their world.</T>
            <View style={{ gap: 12 }}>
              <Field icon="person-outline" value={name} onChangeText={setName} placeholder="Name" />
              <Field icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" />
              <Field
                icon="at"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Username"
                accent={available === true}
                right={available === true ? <Icon name="checkmark-circle" size={18} color={c.teal} /> : null}
              />
              {available === true ? <T color={c.teal} size={12} style={{ marginTop: -6 }}>Username is available</T> : null}
              {available === false ? <T color={c.danger} size={12} style={{ marginTop: -6 }}>{reason || 'That username is taken.'}</T> : null}
              <Field
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!show}
                placeholder="Password"
                right={<Pressable onPress={() => setShow((value) => !value)}><Icon name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={c.muted} /></Pressable>}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
              {[0, 1, 2, 3].map((bar) => (
                <View key={bar} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: bar < meter.score ? c.teal : c.line }} />
              ))}
              <T size={12} color={c.teal} weight="bold">{password ? meter.label : ''}</T>
            </View>
            <Pressable onPress={() => setAgree((value) => !value)} style={{ flexDirection: 'row', gap: 10, marginTop: 16, alignItems: 'flex-start' }}>
              <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: agree ? c.teal : c.card, borderWidth: 1, borderColor: agree ? c.teal : c.line, alignItems: 'center', justifyContent: 'center' }}>
                {agree ? <Icon name="checkmark" size={14} color="#fff" /> : null}
              </View>
              <T size={13} color={c.muted} style={{ flex: 1 }}>I agree to the Terms and Privacy Policy, and I’m 13 or older.</T>
            </Pressable>
            {error ? <T color={c.danger} size={13} style={{ marginTop: 10 }}>{error}</T> : null}
            <View style={{ marginTop: 16 }}>
              <Button label={busy ? 'Creating…' : 'Continue'} onPress={continueAccount} disabled={busy} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
              <T color={c.faint} size={12}>OR SIGN UP WITH</T>
              <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Button label="Google" variant="outline" onPress={() => Alert.alert('Google', 'Google sign-up isn’t configured in this build.')} /></View>
              <View style={{ flex: 1 }}><Button label="Phone" variant="outline" onPress={() => Alert.alert('Phone', 'Phone sign-up isn’t configured in this build.')} /></View>
            </View>
            <Pressable onPress={() => router.replace('/login')} style={{ marginTop: 18, alignItems: 'center' }}>
              <T color={c.muted}>Already have an account? <T color={c.teal} weight="bold">Log in</T></T>
            </Pressable>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <T weight="extra" size={28}>What do you love?</T>
            <T color={c.muted} style={{ marginTop: 4, marginBottom: 18 }}>Pick a few. We’ll tune your explore page around them.</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {interests.map((item) => {
                const on = picked.includes(item);
                return (
                  <Pressable key={item} onPress={() => setPicked((current) => on ? current.filter((entry) => entry !== item) : [...current, item])} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: on ? c.teal : c.card, borderWidth: 1, borderColor: on ? c.teal : c.line }}>
                    <T weight="bold" color={on ? '#fff' : c.ink}>{item}</T>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ marginTop: 24 }}>
              <Button label="Continue" onPress={() => setStep(3)} />
            </View>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <T weight="extra" size={28}>Find your people</T>
            <T color={c.muted} style={{ marginTop: 4, marginBottom: 18 }}>Follow a few accounts so your feed isn’t empty.</T>
            <View style={{ gap: 12 }}>
              {people.map((person) => {
                const on = follows.includes(person.username);
                return (
                  <View key={person.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <T weight="bold" style={{ flex: 1 }}>{person.username}</T>
                    <Pressable onPress={() => setFollows((current) => on ? current.filter((entry) => entry !== person.username) : [...current, person.username])} style={{ backgroundColor: on ? c.card : c.teal, borderWidth: 1, borderColor: on ? c.line : c.teal, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
                      <T weight="bold" color={on ? c.ink : '#fff'} size={13}>{on ? 'Following' : 'Follow'}</T>
                    </Pressable>
                  </View>
                );
              })}
            </View>
            {error ? <T color={c.danger} size={13} style={{ marginTop: 10 }}>{error}</T> : null}
            <View style={{ marginTop: 24 }}>
              <Button label={busy ? 'Finishing…' : 'Enter rang'} onPress={() => finish(follows)} disabled={busy} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
