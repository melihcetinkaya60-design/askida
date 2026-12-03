import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';

/** Klavyenin girişleri örtmediği, kaydırılabilir form sayfası. */
export function FormScreen({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#9a938a"
        {...props}
        style={[styles.input, props.style]}
      />
    </View>
  );
}

export function Button({
  title,
  onPress,
  busy,
  disabled,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline' | 'dark';
}) {
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={[styles.btn, variant === 'outline' && styles.btnOutline, variant === 'dark' && styles.btnDark, off && { opacity: 0.55 }]}
    >
      {busy ? (
        <ActivityIndicator color={variant === 'outline' ? Brand.ink : '#fff'} />
      ) : (
        <Text style={[styles.btnText, variant === 'outline' && { color: Brand.ink }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T | null;
  onChange: (k: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          accessibilityRole="button"
          accessibilityLabel={o.label}
          accessibilityState={{ selected: value === o.key }}
          onPress={() => onChange(o.key)}
          style={[styles.chip, value === o.key && styles.chipOn]}
        >
          <Text style={[styles.chipText, value === o.key && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (k: T) => void;
}) {
  return (
    <View style={styles.seg}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          accessibilityRole="tab"
          accessibilityLabel={o.label}
          accessibilityState={{ selected: value === o.key, disabled: o.disabled }}
          disabled={o.disabled}
          onPress={() => onChange(o.key)}
          style={[styles.segItem, value === o.key && styles.segOn, o.disabled && { opacity: 0.4 }]}
        >
          <Text style={[styles.chipText, value === o.key && { color: '#fff' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  return children ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  ) : null;
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.section}>{children}</Text>;
}

export const formStyles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700', color: Brand.ink },
  text: { fontSize: 15, color: Brand.muted },
  link: { color: Brand.primary, fontWeight: '600', textAlign: 'center', paddingVertical: 8 },
});

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 14, paddingBottom: 48 },
  label: { fontSize: 13, fontWeight: '600', color: Brand.ink },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: Brand.ink,
  },
  btn: { backgroundColor: Brand.primary, borderRadius: 999, paddingVertical: 15, alignItems: 'center', minHeight: 50, justifyContent: 'center' },
  btnOutline: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc' },
  btnDark: { backgroundColor: Brand.ink },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  seg: { flexDirection: 'row', borderWidth: 1, borderColor: '#ddd', borderRadius: 999, overflow: 'hidden', backgroundColor: '#fff' },
  segItem: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  segOn: { backgroundColor: Brand.ink },
  error: { color: '#c92a2a', fontSize: 14 },
  section: { fontSize: 18, fontWeight: '700', color: Brand.ink, marginTop: 10 },
});
