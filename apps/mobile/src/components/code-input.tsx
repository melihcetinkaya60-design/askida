import { useEffect, useRef, type ElementRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';

const LENGTH = 6;

/**
 * 6 kutulu doğrulama kodu girişi; arkada tek bir gizli TextInput var (SMS'ten otomatik doldurma, yapıştırma).
 * `shakeKey` her artışında kutular sallanır (hatalı kod).
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  shakeKey = 0,
  hasError,
  editable = true,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  shakeKey?: number;
  hasError?: boolean;
  editable?: boolean;
}) {
  const inputRef = useRef<ElementRef<typeof TextInput>>(null);
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(0);

  useEffect(() => {
    if (shakeKey === 0 || reduceMotion) return;
    x.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 80 }),
      withTiming(-8, { duration: 80 }),
      withTiming(8, { duration: 80 }),
      withTiming(0, { duration: 50 }),
    );
  }, [shakeKey, reduceMotion, x]);

  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  function handle(t: string) {
    const digits = t.replace(/\D/g, '').slice(0, LENGTH);
    onChange(digits);
    if (digits.length === LENGTH) onComplete?.(digits);
  }

  return (
    <Pressable accessible={false} onPress={() => inputRef.current?.focus()}>
      <Animated.View style={[styles.row, shake]}>
        {Array.from({ length: LENGTH }, (_, i) => {
          const active = editable && i === Math.min(value.length, LENGTH - 1);
          return (
            <View key={i} style={[styles.box, active && styles.boxActive, hasError && styles.boxError]}>
              <Text style={styles.digit}>{value[i] ?? ''}</Text>
            </View>
          );
        })}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={handle}
          editable={editable}
          autoFocus
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={LENGTH + 4}
          caretHidden
          contextMenuHidden={false}
          accessibilityLabel="Doğrulama kodu"
          accessibilityHint="6 haneli kodu girin"
          style={styles.hidden}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  box: {
    width: 46,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { borderColor: Brand.primary },
  boxError: { borderColor: '#c92a2a' },
  digit: { fontSize: 24, fontWeight: '700', color: Brand.ink },
  hidden: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.015, color: 'transparent' },
});
