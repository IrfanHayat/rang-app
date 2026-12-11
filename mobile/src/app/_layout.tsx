import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/auth';
import { ThemeProvider, useTheme } from '@/theme';

function Gate() {
  const { ready, user, onboarding } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const c = useTheme();
  const top = segments[0];
  const onSplash = !top || top === 'index';
  const inAuth = top === '(auth)';

  useEffect(() => {
    if (!ready || onSplash) return;
    if (!user && !inAuth) router.replace('/login');
    if (user && inAuth && !onboarding) router.replace('/home');
  }, [ready, user, onboarding, onSplash, inAuth, router]);

  return (
    <>
      <StatusBar style={onSplash ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.cream }, animation: 'slide_from_right' }} />
    </>
  );
}

function Bridge() {
  const { user } = useAuth();
  return (
    <ThemeProvider darkMode={Boolean(user?.darkMode)}>
      <Gate />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  if (!loaded && !error) {
    return <View style={{ flex: 1, backgroundColor: '#071F24' }} />;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Bridge />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
