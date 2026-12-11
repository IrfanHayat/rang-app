import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type StyleProp,
  type TextStyle,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme, type Palette } from '@/theme';
import type { User } from '@/types';

type IconName = keyof typeof Ionicons.glyphMap;

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

const families = {
  regular: 'Nunito_400Regular',
  semi: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extra: 'Nunito_800ExtraBold',
} as const;

export function T({
  children,
  size = 16,
  weight = 'regular',
  color,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  size?: number;
  weight?: keyof typeof families;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const c = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: families[weight], fontSize: size, color: color ?? c.ink }, style]}
    >
      {children}
    </Text>
  );
}

export function Screen({
  children,
  edges = ['top'],
  style,
  padded,
}: {
  children: ReactNode;
  edges?: Edge[];
  style?: ViewStyle;
  padded?: boolean;
}) {
  const c = useTheme();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.cream }}>
      <View style={[{ flex: 1, backgroundColor: c.cream }, padded && { paddingHorizontal: 20 }, style]}>{children}</View>
    </SafeAreaView>
  );
}

export function Logo({ size = 84 }: { size?: number }) {
  const ring = size * 0.46;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: '#14C4B4',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          borderWidth: Math.max(3, size * 0.075),
          borderColor: '#fff',
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: size * 0.16,
          height: size * 0.16,
          borderRadius: size,
          backgroundColor: '#F5B423',
          top: size * 0.24,
          right: size * 0.22,
        }}
      />
    </View>
  );
}

export function Wordmark({ light, size = 34 }: { light?: boolean; size?: number }) {
  return (
    <T weight="extra" size={size} color={light ? '#fff' : undefined} style={{ letterSpacing: -0.8 }}>
      rang
    </T>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  icon,
  variant = 'primary',
  small,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: ReactNode;
  variant?: 'primary' | 'outline' | 'ghost';
  small?: boolean;
}) {
  const c = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        small && { height: 36, paddingHorizontal: 12, borderRadius: 12 },
        primary ? { backgroundColor: pressed ? c.tealDark : c.teal } : { backgroundColor: c.card, borderWidth: 1, borderColor: c.line },
        disabled && { opacity: 0.55 },
      ]}
    >
      {icon}
      <T weight="bold" size={small ? 13 : 16} color={primary ? '#fff' : c.ink}>
        {label}
      </T>
    </Pressable>
  );
}

export function Field({
  icon,
  right,
  style,
  accent,
  ...props
}: TextInputProps & { icon?: IconName; right?: ReactNode; accent?: boolean }) {
  const c = useTheme();
  return (
    <View
      style={[
        styles.field,
        { backgroundColor: c.input, borderColor: accent ? c.teal : c.line },
        props.multiline && { height: undefined, minHeight: 96, alignItems: 'flex-start', paddingTop: 12 },
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={c.muted} /> : null}
      <TextInput
        placeholderTextColor={c.faint}
        style={[styles.input, { color: c.ink }, props.multiline && { textAlignVertical: 'top' }, style]}
        {...props}
      />
      {right}
    </View>
  );
}

export function Avatar({
  user,
  size = 44,
  ring,
}: {
  user?: Pick<User, 'avatarUrl' | 'name'> | null;
  size?: number;
  ring?: boolean;
}) {
  const c = useTheme();
  const inner = (
    <Image
      source={user?.avatarUrl ? { uri: user.avatarUrl } : undefined}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.line }}
      contentFit="cover"
    />
  );
  if (!ring) return inner;
  return (
    <View style={{ padding: 2, borderRadius: size, borderWidth: 2, borderColor: c.teal }}>{inner}</View>
  );
}

export function Verified({ size = 14 }: { size?: number }) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: c.teal,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="checkmark" size={size - 4} color="#fff" />
    </View>
  );
}

export function NameRow({ user, size = 15 }: { user: Pick<User, 'name' | 'username' | 'isVerified'>; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <T weight="bold" size={size}>
        {user.username}
      </T>
      {user.isVerified ? <Verified size={size - 1} /> : null}
    </View>
  );
}

export function TopBar({
  title,
  onBack,
  right,
  light,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  light?: boolean;
}) {
  const c = useTheme();
  return (
    <View style={styles.top}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10} style={styles.iconHit}>
          <Icon name="chevron-back" size={26} color={light ? '#fff' : c.ink} />
        </Pressable>
      ) : (
        <View style={styles.iconHit} />
      )}
      <T weight="bold" size={17} color={light ? '#fff' : c.ink}>
        {title}
      </T>
      <View style={[styles.iconHit, { alignItems: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function Toggle({ value, onChange }: { value: boolean; onChange: (next: boolean) => void }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      style={{
        width: 48,
        height: 28,
        borderRadius: 16,
        backgroundColor: value ? c.teal : c.line,
        justifyContent: 'center',
        paddingHorizontal: 3,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: '#fff',
          alignSelf: value ? 'flex-end' : 'flex-start',
        }}
      />
    </Pressable>
  );
}

export function Empty({ title, body, onRetry }: { title: string; body?: string; onRetry?: () => void }) {
  const c = useTheme();
  return (
    <View style={{ padding: 28, alignItems: 'center', gap: 8 }}>
      <T weight="bold" size={18} style={{ textAlign: 'center' }}>
        {title}
      </T>
      {body ? (
        <T color={c.muted} size={14} style={{ textAlign: 'center' }}>
          {body}
        </T>
      ) : null}
      {onRetry ? <Button label="Try again" onPress={onRetry} small /> : null}
    </View>
  );
}

export function Loading() {
  const c = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={c.teal} />
    </View>
  );
}

export function usePalette(): Palette {
  return useTheme();
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  field: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: { flex: 1, fontFamily: 'Nunito_600SemiBold', fontSize: 15, paddingVertical: 12 },
  top: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  iconHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
