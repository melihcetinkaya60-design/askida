import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect } from 'expo-router';
import { formatTRY, type DaySummary } from '@askida/shared';

import { StaffGate, Tile } from '@/components/isletme/parts';
import { Button, ErrorText } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';

export default function GunSonu() {
  return (
    <>
      <Stack.Screen options={{ title: 'Gün sonu özeti' }} />
      <StaffGate>{(token) => <Summary token={token} />}</StaffGate>
    </>
  );
}

const dateTr = (ymd: string) =>
  new Date(`${ymd}T12:00:00+03:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'Europe/Istanbul' });

function Summary({ token }: { token: string }) {
  const [d, setD] = useState<DaySummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      api<DaySummary>('/panel/day-summary', {}, token)
        .then((r) => alive && (setD(r), setError(null)))
        .catch((e) => alive && setError(errorMessage(e, 'Yüklenemedi')));
      return () => {
        alive = false;
      };
    }, [token]),
  );

  if (!d) return error ? <View style={{ padding: 20 }}><ErrorText>{error}</ErrorText></View> : <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  const text = [
    `Askıda · Gün sonu özeti · ${dateTr(d.date)}`,
    `Teslim edilen: ${d.redeemedCount}`,
    `Gelen bağış: ${d.donationsIn}`,
    `Ayırma: ${d.holdsUsed} teslim, ${d.holdsExpired} süresi doldu`,
    `Son saat geliri: ${formatTRY(d.discountRevenueKurus)}`,
    `Kalan bakiye: ${d.balanceNow}`,
    `Aktif ürün: ${d.listingsActive}`,
    d.responseScore === null ? null : `Yanıt puanı: %${d.responseScore}`,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={styles.card}>
        <Text style={styles.date}>{dateTr(d.date)}</Text>
        <Text style={styles.heading}>{d.redeemedCount} kişiye ulaştık</Text>
        <Text style={styles.sub}>Bugün askıdan {d.redeemedCount} ürün teslim edildi.</Text>
      </View>
      <View style={styles.tiles}>
        <Tile label="Gelen bağış" value={String(d.donationsIn)} />
        <Tile label="Kalan bakiye" value={String(d.balanceNow)} />
        <Tile label="Ayırma teslim" value={String(d.holdsUsed)} tone="good" />
        <Tile label="Ayırma süresi doldu" value={String(d.holdsExpired)} tone={d.holdsExpired > 0 ? 'warn' : undefined} />
        <Tile label="Son saat geliri" value={formatTRY(d.discountRevenueKurus)} />
        <Tile label="Aktif ürün" value={String(d.listingsActive)} />
      </View>
      <Tile label="Yanıt puanı (son 30 gün)" value={d.responseScore === null ? 'Henüz yok' : `%${d.responseScore}`} tone="good" />
      <Button title="Paylaş" onPress={() => Share.share({ message: text })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 14, paddingBottom: 48 },
  card: { backgroundColor: Brand.primary, borderRadius: 20, padding: 20, gap: 4 },
  date: { color: '#ffe8d6', fontSize: 13, fontWeight: '600' },
  heading: { color: '#fff', fontSize: 28, fontWeight: '800' },
  sub: { color: '#fff', fontSize: 14 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
