import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CATEGORY_LABELS, commissionPercentLabel, formatTRY, type Receipt } from '@askida/shared';

import { Button, ErrorText, FormScreen } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateTimeLabel } from '@/lib/format';
import { copy } from '@/constants/copy';

const STATUS_LABELS: Record<Receipt['status'], string> = { PENDING: 'Beklemede', PAID: 'Ödendi', FAILED: 'Başarısız' };

function receiptText(r: Receipt): string {
  return [
    copy.receiptText,
    `İşletme: ${r.businessName} (${r.district})`,
    `Kategori: ${CATEGORY_LABELS[r.category]}`,
    `Tarih: ${dateTimeLabel(r.paidAt ?? r.createdAt)}`,
    `Adet: ${r.units}`,
    `Tutar: ${formatTRY(r.amountKurus)}`,
    `İşletmeye: ${formatTRY(r.toBusinessKurus)}`,
    `Platform işletim gideri (%${commissionPercentLabel()}): ${formatTRY(r.commissionKurus)}`,
    `Ulaşan: ${r.usedUnits}/${r.units}`,
    `Makbuz no: ${r.id}`,
  ].join('\n');
}

export default function Makbuz() {
  const { token } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [r, setR] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api<Receipt>(`/me/donations/${encodeURIComponent(id)}/receipt`, {}, token)
      .then(setR)
      .catch((e) => setError(e instanceof Error ? e.message : 'Yüklenemedi'));
  }, [id, token]);

  if (!r) {
    return error ? (
      <FormScreen>
        <ErrorText>{error}</ErrorText>
      </FormScreen>
    ) : (
      <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />
    );
  }

  return (
    <FormScreen>
      <View style={styles.card}>
        <Row k="İşletme" v={r.businessName} />
        <Row k="İlçe" v={r.district} />
        <Row k="Kategori" v={CATEGORY_LABELS[r.category]} />
        <Row k="Tarih" v={dateTimeLabel(r.paidAt ?? r.createdAt)} />
        <Row k="Durum" v={STATUS_LABELS[r.status]} />
        <Row k="Adet" v={String(r.units)} />
        <Row k="Ulaşan" v={`${r.usedUnits}/${r.units}`} />
      </View>
      <View style={styles.card}>
        <Row k="Tutar" v={formatTRY(r.amountKurus)} />
        <Row k="İşletmeye doğrudan" v={formatTRY(r.toBusinessKurus)} />
        <Row k={`Platform işletim gideri (%${commissionPercentLabel()})`} v={formatTRY(r.commissionKurus)} />
      </View>
      <Text style={styles.id}>Makbuz no: {r.id}</Text>
      <Button title="Paylaş" onPress={() => Share.share({ message: receiptText(r) }).catch(() => {})} />
    </FormScreen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  k: { color: Brand.muted, fontSize: 14, flexShrink: 1 },
  v: { color: Brand.ink, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  id: { fontSize: 11, color: Brand.muted, textAlign: 'center' },
});
