import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { router } from 'expo-router';

import { DemoPanel } from '@/components/demo-panel';
import { DriftingBlobs, PressableScale } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';

const ROLES = [
  { key: 'donor', emoji: '🤝', title: copy.loginChoice, text: 'Giriş yap ya da kayıt ol, askıya bırak.', href: '/giris/kullanici' as const, color: '#eee' },
  { key: 'business', emoji: '🏪', title: 'İşletmeyim', text: 'İşletme hesabınla giriş yap veya başvur.', href: '/giris/isletme' as const, color: Brand.primary },
];

export default function GirisSecim() {
  const reduce = useReducedMotion();
  const enter = (i: number) => (reduce ? undefined : FadeInDown.delay(120 + i * 140).duration(480).springify().damping(18));

  return (
    <View style={styles.root}>
      <DriftingBlobs />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <Animated.View entering={reduce ? undefined : FadeInDown.duration(420)}>
            <Text accessibilityRole="header" style={styles.title}>
              Hoş geldin
            </Text>
            <Text style={styles.sub}>Nasıl devam etmek istersin?</Text>
          </Animated.View>
          {ROLES.map((r, i) => (
            <Animated.View key={r.key} entering={enter(i)}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={r.title}
                style={[styles.card, { borderColor: r.color }]}
                onPress={() => router.push(r.href)}
              >
                <Text style={styles.emoji}>{r.emoji}</Text>
                <Text style={styles.cardTitle}>{r.title}</Text>
                <Text style={styles.cardText}>{r.text}</Text>
              </PressableScale>
            </Animated.View>
          ))}
          <Animated.View entering={enter(ROLES.length)}>
            <DemoPanel />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Brand.cream },
  wrap: { padding: 20, gap: 14, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '800', color: Brand.ink },
  sub: { fontSize: 15, color: Brand.muted, marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 2, padding: 24, gap: 6 },
  emoji: { fontSize: 36 },
  cardTitle: { fontSize: 20, fontWeight: '700', color: Brand.ink },
  cardText: { fontSize: 14, color: Brand.muted },
});
