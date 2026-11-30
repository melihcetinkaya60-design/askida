import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import * as Location from 'expo-location';

import { DriftingBlobs, useEntrance } from '@/components/motion';
import { OnboardingArt, type ArtKind } from '@/components/onboarding-art';
import { Text } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui';
import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { useA11y } from '@/lib/a11y';
import { markOnboarded } from '@/lib/onboarding';

type Slide = { art: ArtKind; title: string; text: string; points: string[] };

const SLIDES: Slide[] = [
  {
    art: 'donate',
    title: copy.onboardDonateTitle,
    text: copy.onboardDonateText,
    points: ['Birkaç dokunuşta tamamlanır', 'Ne kadarının işletmeye gittiğini görürsün', 'Askın ulaşınca haberin olur'],
  },
  {
    art: 'take',
    title: 'Askıdan al',
    text: 'İhtiyacın varsa yakındaki bir işletmenin kasasına git ve söyle; kimse sana neden sormaz.',
    points: [
      'Kayıt olmadan da kullanabilirsin',
      'Telefonun yoksa QR kartınla kasada teslim alırsın',
      'Uygulamayla istersen 30 dakikalığına ürünü ayırtırsın',
    ],
  },
  {
    art: 'business',
    title: 'İşletmeyim',
    text: 'Fazlanı askıya ekle, bağışları kasadan tek tuşla düş. Neyin kime ulaştığı herkese açık.',
    points: ['Konum izni: yakınındaki askı noktalarını ve mesafeyi göstermek için', 'Bildirimler: askın ulaştığında haber vermek için (ilk bildirimde sorarız)'],
  },
];

function Page({ slide, index, active, x, width, reduce }: { slide: Slide; index: number; active: boolean; x: SharedValue<number>; width: number; reduce: boolean }) {
  const { largeText } = useA11y();
  const art = useEntrance(active, 0, reduce, 24);
  const title = useEntrance(active, 130, reduce);
  const body = useEntrance(active, 260, reduce);
  const points = useEntrance(active, 390, reduce);

  // Kaydırırken sayfa hafifçe solar; görsel biraz ters yönde kayarak derinlik verir.
  const pageStyle = useAnimatedStyle(() => {
    const p = x.get() / width - index;
    return { opacity: interpolate(p, [-1, 0, 1], [0.15, 1, 0.15], Extrapolation.CLAMP) };
  });
  const parallax = useAnimatedStyle(() => {
    const p = x.get() / width - index;
    return { transform: [{ translateX: p * width * 0.18 }] };
  });

  return (
    <Animated.View style={[{ width }, styles.pageWrap, pageStyle]}>
     <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      <Animated.View style={[parallax, art]}>
       <View style={largeText && styles.artSmall}>
        <OnboardingArt kind={slide.art} />
       </View>
      </Animated.View>
      <Animated.View style={title}>
        <Text accessibilityRole="header" style={styles.title}>
          {slide.title}
        </Text>
      </Animated.View>
      <Animated.View style={body}>
        <Text style={styles.text}>{slide.text}</Text>
      </Animated.View>
      <Animated.View style={[styles.points, points]}>
        {slide.points.map((p) => (
          <View key={p} style={styles.pointRow}>
            <Text style={styles.check}>✓</Text>
            <Text style={styles.point}>{p}</Text>
          </View>
        ))}
      </Animated.View>
     </ScrollView>
    </Animated.View>
  );
}

function Dot({ index, x, width }: { index: number; x: SharedValue<number>; width: number }) {
  const style = useAnimatedStyle(() => {
    const p = x.get() / width;
    const range = [index - 1, index, index + 1];
    return {
      width: interpolate(p, range, [8, 24, 8], Extrapolation.CLAMP),
      opacity: interpolate(p, range, [0.35, 1, 0.35], Extrapolation.CLAMP),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

export default function Karsilama() {
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const x = useSharedValue(0);
  const listRef = useRef<Animated.FlatList<Slide>>(null);
  const last = i === SLIDES.length - 1;

  const onScroll = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x);
  });

  async function finish(askLocation: boolean) {
    if (askLocation) {
      try {
        await Location.requestForegroundPermissionsAsync();
      } catch {
        // izin penceresi açılamadıysa ana sayfa kendi uyarısını gösterir
      }
    }
    await markOnboarded();
    router.replace('/');
  }

  function next() {
    const n = Math.min(i + 1, SLIDES.length - 1);
    listRef.current?.scrollToIndex({ index: n, animated: !reduce });
    setI(n);
  }

  function onMomentumEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setI(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={styles.root}>
      <DriftingBlobs />
      <View style={styles.top}>
        {reduce && i === 0 && (
          <Text style={styles.note}>{"Telefonunda 'Hareketi azalt' açık olduğu için animasyonlar kapalı."}</Text>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel="Karşılamayı atla" onPress={() => finish(false)} style={styles.skip}>
          <Text style={styles.skipText}>Atla</Text>
        </Pressable>
      </View>
      <Animated.FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onMomentumEnd}
        getItemLayout={(_, n) => ({ length: width, offset: width * n, index: n })}
        renderItem={({ item, index }) => <Page slide={item} index={index} active={index === i} x={x} width={width} reduce={reduce} />}
      />
      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`${i + 1} / ${SLIDES.length}`}>
          {SLIDES.map((s, n) => (
            <Dot key={s.title} index={n} x={x} width={width} />
          ))}
        </View>
        {last ? (
          <>
            <PrimaryButton title="Konuma izin ver ve başla" onPress={() => finish(true)} />
            <PrimaryButton title="Şimdi değil" variant="outline" onPress={() => finish(false)} />
          </>
        ) : (
          <PrimaryButton title="İleri" onPress={next} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Brand.cream },
  top: { paddingTop: 56, paddingHorizontal: 20, alignItems: 'flex-end' },
  note: { alignSelf: 'stretch', fontSize: 12, color: Brand.muted, marginBottom: 4 },
  skip: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
  skipText: { color: Brand.muted, fontSize: 16, fontWeight: '600' },
  pageWrap: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 14 },
  artSmall: { height: 130, marginVertical: -10, transform: [{ scale: 0.6 }] },
  title: { fontSize: 30, fontWeight: '800', color: Brand.ink },
  text: { fontSize: 16, color: Brand.muted, lineHeight: 24 },
  points: { gap: 10, marginTop: 4 },
  pointRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  check: { color: Brand.leaf, fontWeight: '800', fontSize: 16 },
  point: { flex: 1, fontSize: 15, color: Brand.ink, lineHeight: 21 },
  footer: { padding: 20, paddingBottom: 36, gap: 10 },
  dots: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 6, height: 12 },
  dot: { height: 8, borderRadius: 4, backgroundColor: Brand.primary },
});
