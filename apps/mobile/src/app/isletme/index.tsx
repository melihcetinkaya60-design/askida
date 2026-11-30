import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useFocusEffect } from 'expo-router';
import { formatTRY, type DaySummary } from '@askida/shared';

import { ListingPreview, StaffGate, Tile, istanbulHHMM, photoSrc, type PanelListing } from '@/components/isletme/parts';
import { Button, Chips, ErrorText, SectionTitle } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';

const CANCEL_REASONS = [
  { key: 'Tükendi', label: 'Tükendi' },
  { key: 'Bozuldu / kullanılamaz', label: 'Bozuldu' },
  { key: 'Yanlış girildi', label: 'Yanlış girildi' },
  { key: 'Diğer', label: 'Diğer' },
];

export default function IsletmeAna() {
  return (
    <>
      <Stack.Screen options={{ title: 'Kasiyer' }} />
      <StaffGate>{(token) => <Panel token={token} />}</StaffGate>
    </>
  );
}

function Panel({ token }: { token: string }) {
  const [balance, setBalance] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [day, setDay] = useState<DaySummary | null>(null);
  const [listings, setListings] = useState<PanelListing[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [s, d, l] = await Promise.allSettled([
      api<{ business: { name: string; balanceUnits: number } }>('/panel/summary', {}, token),
      api<DaySummary>('/panel/day-summary', {}, token),
      api<{ items: PanelListing[] }>('/panel/listings', {}, token),
    ]);
    if (s.status === 'fulfilled') {
      setBalance(s.value.business.balanceUnits);
      setName(s.value.business.name);
    }
    if (d.status === 'fulfilled') setDay(d.value);
    if (l.status === 'fulfilled') setListings(l.value.items);
    const failed = [s, l].find((r) => r.status === 'rejected');
    setError(failed && failed.status === 'rejected' ? errorMessage(failed.reason, 'Yüklenemedi') : null);
    setLoaded(true);
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const walkIn = () =>
    Alert.alert('Kodsuz 1 düş', 'Telefonu olmayan bir kişiye bağıştan 1 ürün verdiniz mi? Bakiyeden 1 düşülecek.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Evet, düş',
        onPress: async () => {
          try {
            const r = await api<{ balanceUnits: number }>('/panel/redeem', { method: 'POST', body: JSON.stringify({}) }, token);
            setBalance(r.balanceUnits);
            Alert.alert('Düşüldü', `Kalan bakiye: ${r.balanceUnits}`);
            void load();
          } catch (e) {
            Alert.alert('Düşülemedi', errorMessage(e));
          }
        },
      },
    ]);

  const confirmCancel = async () => {
    if (!cancelId || !reason) return;
    setBusy(true);
    try {
      await api<unknown>(`/panel/listings/${encodeURIComponent(cancelId)}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }, token);
      setCancelId(null);
      setReason(null);
      await load();
    } catch (e) {
      Alert.alert('İptal edilemedi', errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  const score = day?.responseScore ?? null;

  return (
    <ScrollView
      contentContainerStyle={styles.wrap}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <ErrorText>{error}</ErrorText>
      <View style={styles.balance} accessible accessibilityLabel={`Askıda bakiye ${balance ?? 0}`}>
        <Text style={styles.balanceLabel}>{name ? `${name} · askıda bakiye` : 'Askıda bakiye'}</Text>
        <Text style={styles.balanceValue}>{balance ?? '—'}</Text>
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel="Kod veya QR ile düş" onPress={() => router.push('/isletme/dus')} style={styles.big}>
        <Text style={styles.bigText}>Kod / QR ile düş</Text>
        <Text style={styles.bigSub}>Ayırma QR&apos;ını okut ya da 6 haneli kodu gir</Text>
      </Pressable>
      <Button title="Kodsuz 1 düş" variant="outline" onPress={walkIn} />

      <SectionTitle>Bugün</SectionTitle>
      {day ? (
        <View style={styles.tiles}>
          <Tile label="Teslim edilen" value={String(day.redeemedCount)} />
          <Tile label="Gelen bağış" value={String(day.donationsIn)} />
          <Tile label="Ayırma teslim / süresi doldu" value={`${day.holdsUsed} / ${day.holdsExpired}`} />
          <Tile label="Son saat geliri" value={formatTRY(day.discountRevenueKurus)} />
        </View>
      ) : (
        <Text style={styles.muted}>Bugünkü özet şu an alınamadı.</Text>
      )}

      <View style={styles.score}>
        <Text style={styles.scoreTitle}>Yanıt puanı</Text>
        <Text style={styles.scoreValue}>{score === null ? 'Henüz yok' : `%${score}`}</Text>
        <Text style={styles.muted}>
          Son 30 günde ayırmaların ne kadarını teslim ettiğin. Yüksek puan, ihtiyaç sahiplerinin sana güvenle gelmesini sağlar; ayırmaları süresi dolmadan teslim et.
        </Text>
      </View>

      <Button title="Fazla ürün ekle" onPress={() => router.push('/isletme/urun-ekle')} />
      <Button title="Gün sonu özeti" variant="dark" onPress={() => router.push('/isletme/gun-sonu')} />

      <SectionTitle>Askıdaki ürünler</SectionTitle>
      {listings.length === 0 && <Text style={styles.muted}>Şu an aktif ürün yok.</Text>}
      {listings.map((l) => (
        <View key={l.id} style={{ gap: 8 }}>
          <ListingPreview
            title={l.title}
            quantity={l.quantity}
            photoUri={l.photoUrl ? photoSrc(l.photoUrl) : null}
            endsAtLabel={l.availableUntil ? istanbulHHMM(l.availableUntil) : null}
            discountPriceKurus={l.discountPriceKurus}
            dietTags={l.dietTags}
            sizeInfo={l.sizeInfo}
          />
          {cancelId === l.id ? (
            <View style={styles.cancelBox}>
              <Text style={styles.scoreTitle}>İptal sebebi</Text>
              <Chips options={CANCEL_REASONS} value={reason} onChange={setReason} />
              <Button title="İlanı iptal et" busy={busy} disabled={!reason} onPress={confirmCancel} />
              <Button
                title="Vazgeç"
                variant="outline"
                onPress={() => {
                  setCancelId(null);
                  setReason(null);
                }}
              />
            </View>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel={`${l.title} ilanını iptal et`} onPress={() => setCancelId(l.id)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>İptal et</Text>
            </Pressable>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 14, paddingBottom: 48 },
  balance: { backgroundColor: Brand.ink, borderRadius: 20, padding: 20, alignItems: 'center', gap: 4 },
  balanceLabel: { color: '#e5e0d8', fontSize: 14 },
  balanceValue: { color: '#fff', fontSize: 64, fontWeight: '800', lineHeight: 72 },
  big: { backgroundColor: Brand.primary, borderRadius: 20, paddingVertical: 28, paddingHorizontal: 20, alignItems: 'center', gap: 4, minHeight: 100, justifyContent: 'center' },
  bigText: { color: '#fff', fontSize: 24, fontWeight: '800' },
  bigSub: { color: '#ffe8d6', fontSize: 13 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  muted: { fontSize: 13, color: Brand.muted, lineHeight: 19 },
  score: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 4 },
  scoreTitle: { fontSize: 14, fontWeight: '700', color: Brand.ink },
  scoreValue: { fontSize: 28, fontWeight: '800', color: Brand.leaf },
  cancelBtn: { alignSelf: 'flex-end', minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  cancelText: { color: '#c92a2a', fontWeight: '700' },
  cancelBox: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#f0b4b4', padding: 14, gap: 10 },
});
