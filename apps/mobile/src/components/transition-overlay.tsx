import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as SplashScreen from 'expo-splash-screen';
import { router } from 'expo-router';

import { DriftingBlobs, useEntrance } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { tapLight } from '@/lib/haptics';

const ROLE_CHIPS: Record<string, string> = {
  DONOR: 'Bağışçı',
  BENEFICIARY: 'İhtiyaç sahibi',
  CORPORATE: 'Kurumsal',
  BUSINESS_OWNER: 'İşletme sahibi',
  CASHIER: 'Kasiyer',
  ADMIN: 'Yönetici',
};

/** Turuncu zeminde askı + kalp işareti. */
function Mark() {
  return (
    <View style={styles.mark}>
      <View style={styles.hook} />
      <View style={styles.bar} />
      <View style={styles.heart}>
        <View style={[styles.lobe, { left: -14, top: 0 }]} />
        <View style={[styles.lobe, { left: 0, top: -14 }]} />
        <View style={styles.square} />
      </View>
    </View>
  );
}

/** Soğuk açılışta native splash'ten sonra kısa marka tanıtımı; dokununca geçilir. */
function Intro() {
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const pm = useSharedValue(reduce ? 1 : 0);
  const mark = useAnimatedStyle(() => ({
    opacity: Math.min(1, pm.get() * 2),
    transform: [{ scale: 0.4 + 0.6 * pm.get() }, { rotate: `${(1 - pm.get()) * -25}deg` }],
  }));
  const word = useEntrance(true, 350, reduce, 16);
  const tag = useEntrance(true, 650, reduce, 12);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    if (!reduce) pm.set(withSpring(1, { damping: 9, stiffness: 120, mass: 0.8 }));
    const t = setTimeout(() => setVisible(false), reduce ? 900 : 1600);
    return () => clearTimeout(t);
  }, [reduce, pm]);

  if (!visible) return null;
  return (
    <Animated.View exiting={FadeOut.duration(reduce ? 150 : 350)} style={[StyleSheet.absoluteFill, styles.intro]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tanıtımı geç" style={styles.center} onPress={() => {
          tapLight();
          setVisible(false);
        }}>
        <Animated.View style={mark}>
          <Mark />
        </Animated.View>
        <Animated.View style={word}>
          <Text style={styles.wordmark}>Askıda</Text>
        </Animated.View>
        <Animated.View style={tag}>
          <Text style={styles.tagline}>Birini de doyur, birini de giydir.</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Giriş ("Hoş geldin") ve çıkış ("Görüşmek üzere") anlarında tam ekran geçiş. */
function AuthMoment() {
  const { transition, clearTransition } = useAuth();
  const reduce = useReducedMotion();
  const kind = transition?.kind ?? null;
  const active = kind !== null;
  const title = useEntrance(active, 120, reduce, 22);
  const chip = useEntrance(active, 300, reduce, 14);

  useEffect(() => {
    if (!kind) return;
    const t = setTimeout(
      () => {
        if (kind === 'goodbye') {
          try {
            router.dismissAll();
          } catch {
            // zaten kökte
          }
          router.push('/giris');
        }
        clearTransition();
      },
      reduce ? 600 : kind === 'welcome' ? 1200 : 1000,
    );
    return () => clearTimeout(t);
  }, [kind, reduce, clearTransition]);

  if (!transition) return null;
  const welcome = transition.kind === 'welcome';
  return (
    <Animated.View
      entering={FadeIn.duration(reduce ? 120 : 260)}
      exiting={FadeOut.duration(reduce ? 120 : 300)}
      style={[StyleSheet.absoluteFill, styles.moment]}
      accessibilityViewIsModal
    >
      <DriftingBlobs />
      <Animated.View style={[title, styles.center]}>
        <Text accessibilityRole="header" style={styles.momentTitle}>
          {welcome ? `Hoş geldin, ${transition.name.trim().split(/\s+/)[0]}` : 'Görüşmek üzere'}
        </Text>
      </Animated.View>
      {welcome && (
        <Animated.View style={[chip, styles.chipWrap]}>
          <View style={styles.chip}>
            <Text style={styles.chipText}>{ROLE_CHIPS[transition.role] ?? transition.role}</Text>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

export function TransitionOverlays() {
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <AuthMoment />
      <Intro />
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { backgroundColor: Brand.primary, zIndex: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  wordmark: { fontSize: 44, fontWeight: '800', color: '#fff' },
  tagline: { fontSize: 16, color: '#ffffffe6', textAlign: 'center', paddingHorizontal: 32 },
  mark: { width: 96, height: 96, alignItems: 'center', marginBottom: 6 },
  hook: { width: 18, height: 18, borderRadius: 9, borderWidth: 4, borderColor: '#fff', marginTop: 0 },
  bar: { width: 84, height: 8, borderRadius: 4, backgroundColor: '#fff', marginTop: 2 },
  heart: { width: 28, height: 28, marginTop: 28 },
  lobe: { position: 'absolute', width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff' },
  square: { position: 'absolute', width: 28, height: 28, backgroundColor: '#fff', transform: [{ rotate: '45deg' }] },
  moment: { backgroundColor: Brand.cream, zIndex: 90, alignItems: 'center', justifyContent: 'center' },
  momentTitle: { fontSize: 32, fontWeight: '800', color: Brand.ink, textAlign: 'center', paddingHorizontal: 24 },
  chipWrap: { position: 'absolute', top: '56%' },
  chip: { backgroundColor: Brand.primary, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  chipText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
