import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CATEGORY_LABELS, formatTRY, totalAvailable, untilLabel, upperTr, type BusinessSummary } from '@askida/shared';

import { Brand } from '@/constants/theme';
import { api, getBusiness, uuid } from '@/lib/api';

export default function Nokta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [b, setB] = useState<BusinessSummary | null>(null);
  const [units, setUnits] = useState(1);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const key = useRef(uuid()); // tekrar denemede aynı anahtar → çift bağış yok

  useEffect(() => {
    getBusiness(id).then(setB).catch((e) => setStatus({ ok: false, text: e.message }));
  }, [id]);

  async function donate() {
    if (!b) return;
    setSending(true);
    try {
      // TODO: Girişli kullanıcıda Authorization başlığı eklenecek (bağış geçmişi, rozetler).
      await api('/donations', {
        method: 'POST',
        body: JSON.stringify({ businessId: b.id, units, idempotencyKey: key.current }),
      });
      key.current = uuid();
      setStatus({ ok: true, text: `Teşekkürler! ${units} adet askıya bırakıldı.` });
      setB(await getBusiness(b.id));
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : 'Bağış yapılamadı' });
    } finally {
      setSending(false);
    }
  }

  if (!b) return status ? <Text style={[styles.status, styles.err]}>{status.text}</Text> : <ActivityIndicator style={{ marginTop: 48 }} />;

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.category}>{upperTr(CATEGORY_LABELS[b.category])}</Text>
      <Text style={styles.name}>{b.name}</Text>
      <Text style={styles.meta}>{b.address}</Text>

      <View style={styles.balanceBox}>
        <Text style={styles.balance}>{totalAvailable(b)}</Text>
        <Text style={styles.meta}>şu an askıda</Text>
      </View>

      <View style={styles.listBox}>
        {b.listings.map((l) => (
          <View key={l.id} style={styles.listRow}>
            <Text style={styles.listTitle}>{l.title}</Text>
            <Text style={styles.meta}>
              {l.quantity} adet{l.availableUntil ? ` · ${untilLabel(l.availableUntil)}` : ''}
            </Text>
          </View>
        ))}
        <View style={styles.listRow}>
          <Text style={styles.listTitle}>Bağışla askıda</Text>
          <Text style={styles.meta}>{b.balanceUnits}</Text>
        </View>
      </View>

      <Text style={styles.section}>Askıya bırak · birim {formatTRY(b.unitPriceKurus)}</Text>
      <View style={styles.row}>
        {[1, 2, 3, 5].map((n) => (
          <Pressable key={n} onPress={() => setUnits(n)} style={[styles.pill, units === n && styles.pillOn]}>
            <Text style={[styles.pillText, units === n && { color: '#fff' }]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={donate} disabled={sending} style={[styles.button, sending && { opacity: 0.6 }]}>
        <Text style={styles.buttonText}>{sending ? 'Gönderiliyor…' : `${formatTRY(b.unitPriceKurus * units)} bağışla`}</Text>
      </Pressable>
      <Text style={styles.note}>Geliştirme modu: ödeme sahte sağlayıcıyla alınır.</Text>
      {status && <Text style={[styles.status, status.ok ? styles.ok : styles.err]}>{status.text}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 6 },
  category: { fontSize: 12, fontWeight: '700', color: Brand.primary },
  name: { fontSize: 26, fontWeight: '700', color: Brand.ink },
  meta: { fontSize: 14, color: Brand.muted },
  balanceBox: { backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', marginVertical: 16, borderWidth: 1, borderColor: '#eee' },
  balance: { fontSize: 52, fontWeight: '700', color: Brand.leaf },
  listBox: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', paddingHorizontal: 16 },
  listRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ddd' },
  listTitle: { fontSize: 15, fontWeight: '600', color: Brand.ink, flexShrink: 1, paddingRight: 8 },
  section: { fontSize: 16, fontWeight: '600', marginTop: 8, color: Brand.ink },
  row: { flexDirection: 'row', gap: 10, marginVertical: 12 },
  pill: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  pillOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  pillText: { fontSize: 17, fontWeight: '600', color: Brand.ink },
  button: { backgroundColor: Brand.primary, borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  note: { fontSize: 12, color: Brand.muted, marginTop: 6, textAlign: 'center' },
  status: { marginTop: 12, textAlign: 'center', fontSize: 15, padding: 20 },
  ok: { color: Brand.leaf },
  err: { color: '#c92a2a' },
});
