import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PressableScale } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { useA11y } from '@/lib/a11y';
import { kindMeta, type Tag } from '@/lib/business-ui';
import type { BusinessX } from '@/lib/types-demo';

export function KindIcon({ b, size = 44 }: { b: Pick<BusinessX, 'kind' | 'category'>; size?: number }) {
  const k = kindMeta(b);
  return (
    <View
      accessibilityLabel={k.label}
      style={{ width: size, height: size, borderRadius: size * 0.27, backgroundColor: k.color, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.45 }}>{k.letter}</Text>
    </View>
  );
}

export function StatusTag({ tag }: { tag: Tag }) {
  return (
    <View style={[styles.tag, { backgroundColor: tag.bg }]}>
      <Text style={[styles.tagText, { color: tag.fg }, tag.strike && { textDecorationLine: 'line-through' }]}>{tag.label}</Text>
    </View>
  );
}

/** ≥44pt dokunma alanlı filtre çipi. */
export function FilterChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function PrimaryButton({
  title,
  onPress,
  variant = 'primary',
  disabled,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { simpleMode } = useA11y();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        simpleMode && { minHeight: 64 },
        variant === 'outline' && styles.btnOutline,
        variant === 'danger' && styles.btnDanger,
        disabled && { opacity: 0.55 },
      ]}
    >
      <Text style={[styles.btnText, variant !== 'primary' && { color: variant === 'danger' ? '#c92a2a' : Brand.ink }]}>{title}</Text>
    </PressableScale>
  );
}

/** Boş / hata / izin durumları: ne olduğunu söyler ve bir sonraki adımı gösterir. */
export function StateView({
  icon,
  title,
  text,
  action,
  secondary,
}: {
  icon: string;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void };
}) {
  return (
    <View style={styles.state} accessibilityRole="summary">
      <Text style={styles.stateIcon}>{icon}</Text>
      <Text style={styles.stateTitle}>{title}</Text>
      {text ? <Text style={styles.stateText}>{text}</Text> : null}
      {action && <PrimaryButton title={action.label} onPress={action.onPress} />}
      {secondary && <PrimaryButton title={secondary.label} onPress={secondary.onPress} variant="outline" />}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  tagText: { fontSize: 12, fontWeight: '700' },
  chip: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  btn: { backgroundColor: Brand.primary, borderRadius: 999, minHeight: 50, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  btnOutline: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc' },
  btnDanger: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#f0b4b4' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  state: { alignItems: 'center', gap: 10, paddingVertical: 32, paddingHorizontal: 24 },
  stateIcon: { fontSize: 40 },
  stateTitle: { fontSize: 18, fontWeight: '700', color: Brand.ink, textAlign: 'center' },
  stateText: { fontSize: 14, color: Brand.muted, textAlign: 'center', lineHeight: 20 },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16 },
});
