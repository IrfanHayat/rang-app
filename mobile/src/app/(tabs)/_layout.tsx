import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth';
import { setDraft } from '@/draft';
import { useTheme } from '@/theme';
import { Avatar, Icon } from '@/components/ui';

function Bar({ state, navigateToTab }: BottomTabBarProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const current = state.routes[state.index]?.name;
  const onReels = current === 'reels';
  const ink = onReels ? '#fff' : c.ink;
  const active = c.teal;

  function open(name: string) {
    const route = state.routes.find((item) => item.name === name);
    if (route) navigateToTab(route.key);
  }

  const items: { name: string; icon: 'home' | 'home-outline' | 'compass' | 'compass-outline' | 'film' | 'film-outline' }[] = [
    { name: 'home', icon: current === 'home' ? 'home' : 'home-outline' },
    { name: 'explore', icon: current === 'explore' ? 'compass' : 'compass-outline' },
  ];
  const trailing: typeof items = [
    { name: 'reels', icon: current === 'reels' ? 'film' : 'film-outline' },
  ];

  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: onReels ? 'rgba(0,0,0,0.28)' : c.bar,
          borderTopColor: onReels ? 'transparent' : c.line,
        },
      ]}
    >
      {items.map((item) => (
        <Pressable key={item.name} onPress={() => open(item.name)} style={styles.hit}>
          <Icon name={item.icon} size={26} color={current === item.name ? active : ink} />
        </Pressable>
      ))}
      <Pressable
        onPress={() => {
          setDraft({ mediaUrl: '', kind: 'post', label: '' });
          router.push('/create');
        }}
        style={[styles.plus, { backgroundColor: c.teal }]}
      >
        <Icon name="add" size={28} color="#fff" />
      </Pressable>
      {trailing.map((item) => (
        <Pressable key={item.name} onPress={() => open(item.name)} style={styles.hit}>
          <Icon name={item.icon} size={26} color={current === item.name ? active : ink} />
        </Pressable>
      ))}
      <Pressable onPress={() => open('profile')} style={styles.hit}>
        <View style={{ borderWidth: current === 'profile' ? 2 : 0, borderColor: active, borderRadius: 16 }}>
          <Avatar user={user} size={26} />
        </View>
      </Pressable>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarStyle: { position: 'absolute', backgroundColor: 'transparent', borderTopWidth: 0, elevation: 0 } }}
      tabBar={(props) => <Bar {...props} />}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="reels" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  hit: { width: 52, height: 44, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginTop: -18 },
});
