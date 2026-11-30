import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { formatTRY } from '@askida/shared';

import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { PrimaryButton } from '@/components/ui';

/** Bağış sonrası onay: paylaşılabilir kart + sonraki adımlar. */
export default function BagisTamam() {
  const { user } = useAuth();
  const p = useLocalSearchParams<{ name?: string; label?: string; amount?: string; id?: string }>();
  const name = p.name ?? 'işletme';
  const label = p.label ?? 'bir askı';
  const amount = Number(p.amount);

  async function share() {
    try {
      await Share.share({ message: copy.shareLine(label, name) });
    } catch {
      // paylaşım penceresi kapatıldı / açılamadı
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.check}>✓</Text>
      <Text style={styles.title}>{copy.doneTitle}</Text>
      <Text style={styles.sub}>Teşekkürler! Askın ulaşınca sana haber veririz.</Text>

      {/* Paylaşılan kartın görünümü */}
      <View style={styles.share} accessibilityLabel={`${label}, ${name}`}>
        <Text style={styles.brand}>Askıda</Text>
        <Text style={styles.big}>{label}</Text>
        <Text style={styles.at}>{name}</Text>
        {Number.isFinite(amount) && amount > 0 && <Text style={styles.amount}>{formatTRY(amount)}</Text>}
        <Text style={styles.tag}>Bir askı da sen bırak</Text>
      </View>

      <PrimaryButton title="Paylaş" onPress={share} />
      {p.id && user && <PrimaryButton title="Makbuzu gör" variant="outline" onPress={() => router.push(`/makbuz/${p.id}`)} />}
      {user && <PrimaryButton title={copy.track.replace(' →', '')} variant="outline" onPress={() => router.push('/bagislarim' as Href)} />}
      <PrimaryButton title="Ana sayfaya dön" variant="outline" onPress={() => router.replace('/')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 12, alignItems: 'stretch' },
  check: { alignSelf: 'center', width: 72, height: 72, borderRadius: 36, backgroundColor: Brand.leaf, color: '#fff', fontSize: 40, fontWeight: '800', textAlign: 'center', lineHeight: 72, overflow: 'hidden' },
  title: { fontSize: 26, fontWeight: '800', color: Brand.ink, textAlign: 'center' },
  sub: { fontSize: 15, color: Brand.muted, textAlign: 'center' },
  share: { backgroundColor: Brand.primary, borderRadius: 24, padding: 24, alignItems: 'center', gap: 6, marginVertical: 8 },
  brand: { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 1 },
  big: { color: '#fff', fontWeight: '800', fontSize: 32, textAlign: 'center', marginTop: 8 },
  at: { color: '#fff', fontSize: 16, opacity: 0.95, textAlign: 'center' },
  amount: { color: '#fff', fontSize: 14, opacity: 0.9, marginTop: 4 },
  tag: { color: '#fff', fontSize: 13, fontWeight: '700', marginTop: 12, opacity: 0.95 },
});
