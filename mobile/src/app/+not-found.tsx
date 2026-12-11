import { router } from 'expo-router';
import { Button, Screen, T } from '@/components/ui';

export default function NotFound() {
  return (
    <Screen padded>
      <T weight="extra" size={28}>That page isn’t on rang.</T>
      <T style={{ marginVertical: 12 }}>Head back to the feed.</T>
      <Button label="Go home" onPress={() => router.replace('/home')} />
    </Screen>
  );
}
