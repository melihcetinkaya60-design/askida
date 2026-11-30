import { useRef, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { commissionBreakdown, commissionPercentLabel, formatTRY } from '@askida/shared';

import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { api, errorMessage, uuid } from '@/lib/api';
import { quickAmounts } from '@/lib/business-ui';
import type { BusinessX } from '@/lib/types-demo';
import { ErrorText } from '@/components/form';
import { Card, FilterChip, PrimaryButton } from '@/components/ui';

/** Bağış akışı: hızlı tutarlar (işletme türüne göre), komisyon dökümü, bakiye aktarım izni, ödeme. */
export function DonationSection({ b, token }: { b: BusinessX; token: string | null }) {
  const quick = quickAmounts(b);
  const [units, setUnits] = useState(1);
  const [poolConsent, setPoolConsent] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = useRef(uuid()); // tekrar denemede aynı anahtar → çift bağış yok

  const amount = b.unitPriceKurus * units;
  const split = commissionBreakdown(amount);
  const label = `${units} ${quick.noun}`;

  async function donate() {
    setSending(true);
    setError(null);
    try {
      const r = await api<{ id?: string }>(
        '/donations',
        { method: 'POST', body: JSON.stringify({ businessId: b.id, units, idempotencyKey: key.current, poolConsent }) },
        token,
      );
      key.current = uuid();
      router.replace({
        pathname: '/bagis-tamam',
        params: { name: b.name, label, amount: String(amount), ...(r?.id ? { id: r.id } : {}) },
      } as unknown as Href);
    } catch (e) {
      setError(errorMessage(e, copy.failed)); // internet yoksa aynı anahtarla tekrar denenebilir
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.section}>{copy.quickHeading}</Text>
      {copy.explanation(b.category) && <Text style={styles.note}>{copy.explanation(b.category)}</Text>}
      <View style={styles.chips}>
        {quick.options.map((o) => (
          <FilterChip key={o.units} label={o.label} on={units === o.units} onPress={() => setUnits(o.units)} />
        ))}
      </View>

      <Card style={{ gap: 8 }}>
        <Row k={`${label} · birim ${formatTRY(b.unitPriceKurus)}`} v={formatTRY(split.amountKurus)} bold />
        <Row k="İşletmeye doğrudan gider" v={formatTRY(split.toBusinessKurus)} />
        <Row k={`Platform işletim gideri (%${commissionPercentLabel()})`} v={formatTRY(split.commissionKurus)} />
      </Card>

      <View style={styles.consentRow}>
        <Switch
          value={poolConsent}
          onValueChange={setPoolConsent}
          trackColor={{ true: Brand.primary }}
          accessibilityLabel="Kullanılmazsa aktarılsın"
        />
        <Text style={styles.consentText}>
          30 gün kullanılmazsa yakındaki, ihtiyacın yoğun olduğu bir işletmeye aktarılsın
        </Text>
      </View>

      <PrimaryButton title={sending ? 'Gönderiliyor…' : copy.payButton(formatTRY(amount))} disabled={sending} onPress={donate} />
      <ErrorText>{error}</ErrorText>
      {error === 'İnternet bağlantısı yok' && <Text style={styles.note}>Bağlantı gelince aynı düğmeye tekrar dokun; çift ödeme olmaz.</Text>}
      <Text style={styles.note}>Geliştirme modu: ödeme sahte sağlayıcıyla alınır.</Text>
    </View>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.k, bold && { fontWeight: '700', color: Brand.ink }]}>{k}</Text>
      <Text style={[styles.v, bold && { fontWeight: '800' }]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 18, fontWeight: '700', color: Brand.ink, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  k: { flex: 1, fontSize: 14, color: Brand.muted },
  v: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  consentText: { flex: 1, fontSize: 13, color: Brand.ink },
  note: { fontSize: 12, color: Brand.muted, textAlign: 'center' },
});
