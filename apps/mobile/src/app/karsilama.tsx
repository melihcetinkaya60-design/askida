import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';

import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { markOnboarded } from '@/lib/onboarding';
import { PrimaryButton } from '@/components/ui';

type Slide = { icon: string; title: string; text: string; points: string[] };

const SLIDES: Slide[] = [
  {
    icon: '🤝',
    title: copy.onboardDonateTitle,
    text: copy.onboardDonateText,
    points: ['Birkaç dokunuşta tamamlanır', 'Ne kadarının işletmeye gittiğini görürsün', 'Askın ulaşınca haberin olur'],
  },
  {
    icon: '🧥',
    title: 'Askıdan al',
    text: 'İhtiyacın varsa yakındaki bir işletmenin kasasına git ve söyle; kimse sana neden sormaz.',
    points: [
      'Kayıt olmadan da kullanabilirsin',
      'Telefonun yoksa QR kartınla kasada teslim alırsın',
      'Uygulamayla istersen 30 dakikalığına ürünü ayırtırsın',
    ],
  },
  {
    icon: '🏪',
    title: 'İşletmeyim',
    text: 'Fazlanı askıya ekle, bağışları kasadan tek tuşla düş. Neyin kime ulaştığı herkese açık.',
    points: ['Konum izni: yakınındaki askı noktalarını ve mesafeyi göstermek için', 'Bildirimler: askın ulaştığında haber vermek için (ilk bildirimde sorarız)'],
  },
];

export default function Karsilama() {
  const [i, setI] = useState(0);
  const s = SLIDES[i]!;
  const last = i === SLIDES.length - 1;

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

  return (
    <View style={styles.root}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Karşılamayı atla" onPress={() => finish(false)} style={styles.skip}>
          <Text style={styles.skipText}>Atla</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.icon}>{s.icon}</Text>
        <Text style={styles.title}>{s.title}</Text>
        <Text style={styles.text}>{s.text}</Text>
        <View style={styles.points}>
          {s.points.map((p) => (
            <View key={p} style={styles.pointRow}>
              <Text style={styles.check}>✓</Text>
              <Text style={styles.point}>{p}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`${i + 1} / ${SLIDES.length}`}>
          {SLIDES.map((_, n) => (
            <View key={n} style={[styles.dot, n === i && styles.dotOn]} />
          ))}
        </View>
        {last ? (
          <>
            <PrimaryButton title="Konuma izin ver ve başla" onPress={() => finish(true)} />
            <PrimaryButton title="Şimdi değil" variant="outline" onPress={() => finish(false)} />
          </>
        ) : (
          <PrimaryButton title="İleri" onPress={() => setI(i + 1)} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Brand.cream },
  top: { paddingTop: 56, paddingHorizontal: 20, alignItems: 'flex-end' },
  skip: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
  skipText: { color: Brand.muted, fontSize: 16, fontWeight: '600' },
  body: { flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14 },
  icon: { fontSize: 64 },
  title: { fontSize: 30, fontWeight: '800', color: Brand.ink },
  text: { fontSize: 16, color: Brand.muted, lineHeight: 24 },
  points: { gap: 10, marginTop: 8 },
  pointRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  check: { color: Brand.leaf, fontWeight: '800', fontSize: 16 },
  point: { flex: 1, fontSize: 15, color: Brand.ink, lineHeight: 21 },
  footer: { padding: 20, paddingBottom: 36, gap: 10 },
  dots: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginBottom: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ddd' },
  dotOn: { backgroundColor: Brand.primary, width: 22 },
});
