import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CATEGORY_LABELS,
  businessNowLine,
  commissionText,
  formatTRY,
  statsLine,
  totalAvailable,
  untilLabel,
  upperTr,
  type BusinessSummary,
  type ListingSummary,
  type ReserveResponse,
} from '@askida/shared';

import { Brand } from '@/constants/theme';
import { api, getBusiness, uuid } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { copy } from '@/constants/copy';

export default function Nokta() {
  const { token, user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [b, setB] = useState<BusinessSummary | null>(null);
  const [units, setUnits] = useState(1);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [poolConsent, setPoolConsent] = useState(true);
  const [donated, setDonated] = useState(false);
  const key = useRef(uuid()); // tekrar denemede aynı anahtar → çift bağış yok
  const [reserving, setReserving] = useState<string | null>(null); // açık rezervasyon formu: ilan id
  const [resQty, setResQty] = useState(1);
  const [resBusy, setResBusy] = useState(false);
  const [resError, setResError] = useState<string | null>(null);
  const [pickup, setPickup] = useState<{ code: string; title: string } | null>(null);
  const resKey = useRef(uuid());

  async function reserve(l: ListingSummary) {
    setResBusy(true);
    setResError(null);
    try {
      const r = await api<ReserveResponse>(
        `/listings/${encodeURIComponent(l.id)}/reserve`,
        { method: 'POST', body: JSON.stringify({ quantity: resQty, idempotencyKey: resKey.current }) },
        token,
      );
      resKey.current = uuid();
      setPickup({ code: r.pickupCode, title: l.title });
      setReserving(null);
      if (b) setB(await getBusiness(b.id));
    } catch (e) {
      setResError(e instanceof Error ? e.message : 'Rezervasyon yapılamadı');
    } finally {
      setResBusy(false);
    }
  }

  useEffect(() => {
    getBusiness(id).then(setB).catch((e) => setStatus({ ok: false, text: e.message }));
  }, [id]);

  async function donate() {
    if (!b) return;
    setSending(true);
    try {
      await api('/donations', {
        method: 'POST',
        body: JSON.stringify({ businessId: b.id, units, idempotencyKey: key.current, poolConsent }),
      }, token);
      key.current = uuid();
      setDonated(true);
      setStatus({ ok: true, text: `Teşekkürler! ${units} adet askıya bırakıldı.` });
      setB(await getBusiness(b.id));
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error ? e.message : copy.failed });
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
        <Text style={[styles.meta, { marginTop: 8, textAlign: 'center' }]}>{statsLine(b.stats)}</Text>
        <Text style={[styles.meta, { textAlign: 'center' }]}>{businessNowLine(b.stats)}</Text>
      </View>

      {pickup && (
        <View style={styles.pickupBox}>
          <Text style={styles.meta}>{pickup.title} rezerve edildi</Text>
          <Text style={styles.pickupLabel}>Teslim kodun</Text>
          <Text style={styles.pickupCode} selectable>{pickup.code}</Text>
          <Text style={styles.meta}>Kasada bu kodu söyle.</Text>
          <Pressable onPress={() => router.push('/rezervasyonlarim')}>
            <Text style={styles.linkText}>Rezervasyonlarım →</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.listBox}>
        {b.listings.map((l) => (
          <View key={l.id} style={styles.listItem}>
            <View style={styles.listRowInner}>
              <Text style={styles.listTitle}>{l.title}</Text>
              <Text style={styles.meta}>
                {l.quantity} adet{l.availableUntil ? ` · ${untilLabel(l.availableUntil)}` : ''}
              </Text>
            </View>
            {l.phase === 'DISCOUNT' ? (
              <View style={[styles.badge, styles.badgeDiscount]}>
                <Text style={[styles.badgeText, { color: '#c2410c' }]}>
                  Son saat indirimli{l.discountPriceKurus != null ? ` · ${formatTRY(l.discountPriceKurus)}` : ''}
                </Text>
              </View>
            ) : (
              <View style={[styles.badge, styles.badgeFree]}>
                <Text style={[styles.badgeText, { color: Brand.leaf }]}>Ücretsiz askıda</Text>
              </View>
            )}
            {l.phase === 'DISCOUNT' && (
              <>
                {reserving === l.id ? (
                  <View style={{ gap: 8, marginTop: 8 }}>
                    <Text style={styles.meta}>Kaç adet?</Text>
                    <View style={styles.row}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Pressable key={n} onPress={() => setResQty(n)} style={[styles.pillSm, resQty === n && styles.pillOn]}>
                          <Text style={[styles.pillText, resQty === n && { color: '#fff' }]}>{n}</Text>
                        </Pressable>
                      ))}
                    </View>
                    <Pressable
                      disabled={resBusy}
                      onPress={() => reserve(l)}
                      style={[styles.button, resBusy && { opacity: 0.6 }]}
                    >
                      <Text style={styles.buttonText}>
                        {resBusy ? 'Gönderiliyor…' : `${formatTRY((l.discountPriceKurus ?? 0) * resQty)} öde ve rezerve et`}
                      </Text>
                    </Pressable>
                    {resError && <Text style={[styles.status, styles.err, { padding: 0 }]}>{resError}</Text>}
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (!user) return router.push('/giris/kullanici');
                      setResQty(1);
                      setResError(null);
                      setReserving(l.id);
                    }}
                    style={styles.reserveBtn}
                  >
                    <Text style={styles.reserveText}>Rezerve et</Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        ))}
        <View style={styles.listRow}>
          <Text style={styles.listTitle}>{copy.poolRow}</Text>
          <Text style={styles.meta}>{b.balanceUnits}</Text>
        </View>
      </View>

      <Text style={styles.section}>{copy.buyHeadingWithPrice(b.category, formatTRY(b.unitPriceKurus))}</Text>
      {copy.explanation(b.category) && <Text style={styles.note}>{copy.explanation(b.category)}</Text>}
      <View style={styles.row}>
        {[1, 2, 3, 5].map((n) => (
          <Pressable key={n} onPress={() => setUnits(n)} style={[styles.pill, units === n && styles.pillOn]}>
            <Text style={[styles.pillText, units === n && { color: '#fff' }]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={donate} disabled={sending} style={[styles.button, sending && { opacity: 0.6 }]}>
        <Text style={styles.buttonText}>{sending ? 'Gönderiliyor…' : copy.payButton(formatTRY(b.unitPriceKurus * units))}</Text>
      </Pressable>
      <Text style={styles.note}>{commissionText(b.unitPriceKurus * units)}</Text>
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
      <Text style={styles.note}>Geliştirme modu: ödeme sahte sağlayıcıyla alınır.</Text>
      {status && <Text style={[styles.status, status.ok ? styles.ok : styles.err]}>{status.text}</Text>}
      {donated && user && (
        <Pressable onPress={() => router.push('/bagislarim')}>
          <Text style={styles.linkText}>{copy.track}</Text>
        </Pressable>
      )}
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
  listItem: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ddd', gap: 6 },
  listRowInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeFree: { backgroundColor: '#e6f6ea' },
  badgeDiscount: { backgroundColor: '#ffedd5' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  reserveBtn: { alignSelf: 'flex-start', backgroundColor: Brand.primary, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 8 },
  reserveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  pillSm: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  pickupBox: { backgroundColor: '#fff', borderRadius: 20, padding: 20, alignItems: 'center', gap: 4, borderWidth: 2, borderColor: Brand.primary, marginBottom: 12 },
  pickupLabel: { fontSize: 14, fontWeight: '600', color: Brand.ink, marginTop: 4 },
  pickupCode: { fontSize: 44, fontWeight: '800', letterSpacing: 6, color: Brand.primary },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 8 },
  consentText: { flex: 1, fontSize: 13, color: Brand.ink },
  linkText: { color: Brand.primary, fontWeight: '600', textAlign: 'center', paddingVertical: 8 },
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
