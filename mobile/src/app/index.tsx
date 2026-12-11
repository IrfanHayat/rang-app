import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/auth';
import { Logo, T, Wordmark } from '@/components/ui';

const slides = [
  { title: 'rang', line: 'See the world in colour.' },
  { title: 'rang', line: 'Stories from your streets, in full colour.' },
  { title: 'rang', line: 'A calmer feed for the people you actually know.' },
];

export default function SplashScreen() {
  const { ready, user } = useAuth();
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (ready && user) {
      const timer = setTimeout(() => router.replace('/home'), 700);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [ready, user]);

  function next() {
    if (page < slides.length - 1) setPage(page + 1);
    else router.replace('/login');
  }

  return (
    <Pressable style={{ flex: 1 }} onPress={next}>
      <StatusBar style="light" />
      <LinearGradient colors={['#06262C', '#0C3C38', '#082E32']} style={{ flex: 1 }}>
        <View style={{ position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: '#1FA38A', opacity: 0.28, top: 70, left: -60 }} />
        <View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#C9A227', opacity: 0.22, bottom: 140, right: -40 }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          <Logo size={108} />
          <View style={{ height: 22 }} />
          <Wordmark light size={42} />
          <T color="rgba(255,255,255,0.82)" size={16} style={{ marginTop: 8, textAlign: 'center' }}>
            {slides[page]?.line}
          </T>
        </View>
        <View style={{ alignItems: 'center', paddingBottom: 28, gap: 18 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {slides.map((slide, index) => (
              <View
                key={slide.line}
                style={{ width: index === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: index === page ? '#fff' : 'rgba(255,255,255,0.35)' }}
              />
            ))}
          </View>
          <T color="rgba(255,255,255,0.7)" size={13}>
            Version 1.0
          </T>
        </View>
      </LinearGradient>
    </Pressable>
  );
}
