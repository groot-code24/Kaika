import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, space } from './theme';

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      {scroll ? <ScrollView contentContainerStyle={s.content}>{children}</ScrollView> : <View style={s.content}>{children}</View>}
    </SafeAreaView>
  );
}

export function Wordmark({ size = 28 }: { size?: number }) {
  return <Text style={[s.wordmark, { fontSize: size }]} accessibilityRole="header">Kaika</Text>;
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={s.h1} accessibilityRole="header">{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  return <Text style={s.h2} accessibilityRole="header">{children}</Text>;
}

export function P({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.p, muted && { color: colors.muted }, style]}>{children}</Text>;
}

export function Small({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.small, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({ title, onPress, kind = 'primary', disabled }: { title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, kind === 'ghost' && s.btnGhost, kind === 'danger' && s.btnDanger, (pressed || disabled) && { opacity: 0.6 }]}
    >
      <Text style={[s.btnText, kind === 'ghost' && { color: colors.plum }, kind === 'danger' && { color: colors.warn }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[s.chip, on && s.chipOn]}>
      <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' }, style]}>{children}</View>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.m, paddingBottom: 120, gap: space.m },
  wordmark: { fontFamily: fonts.serif, color: colors.plum, letterSpacing: 0.5 },
  h1: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 36, color: colors.ink },
  h2: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26, color: colors.ink },
  p: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 23, color: colors.ink },
  small: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius.m, padding: space.m, gap: space.s, borderWidth: 1, borderColor: colors.line },
  btn: { backgroundColor: colors.plum, paddingVertical: 14, paddingHorizontal: 20, borderRadius: radius.pill, alignItems: 'center' },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.plum },
  btnDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.warn },
  btnText: { fontFamily: fonts.sansBold, fontSize: 16, color: '#fff' },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.rose, borderColor: colors.rose },
  chipText: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.ink },
});
