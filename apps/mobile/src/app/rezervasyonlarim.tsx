import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { formatTRY, type ReservationItem, type ReservationStatus } from '@askida/shared';

import { ErrorText, FormScreen, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateTimeLabel } from '@/lib/format';

const STATUS: Record<ReservationStatus, { label: string; bg: string; fg: string }> = {
  PAID: { label: 'Teslim bekliyor', bg: '#ffedd5', fg: '#c2410c' },
  PICKED_UP: { label: 'Teslim alındı', bg: '#e6f6ea', fg: Brand.leaf },
  CANCELLED: { label: 'İptal', bg: '#e7e5e4', fg: Brand.muted },
};

export default function Rezervasyonlarim() {
  const { token } = useAuth();
  const [items, setItems] = useState<ReservationItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      api<{ items: ReservationItem[] }>('/me/reservations', {}, token)
        .then((r) => alive && (setItems(r.items), setError(null)))
        .catch((e) => alive && setError(e instanceof Error ? e.message : 'Yüklenemedi'));
      return () => {
        alive = false;
      };
    }, [token]),
  );

  if (!items) {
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
      {items.length === 0 && <Text style={formStyles.text}>Henüz rezervasyonun yok.</Text>}
      {items.map((r) => {
        const s = STATUS[r.status];
        return (
          <View key={r.id} style={styles.card}>
            <View style={styles.top}>
              <Text style={styles.name}>{r.listingTitle} ×{r.quantity}</Text>
              <View style={[styles.badge, { backgroundColor: s.bg }]}>
                <Text style={[styles.badgeText, { color: s.fg }]}>{s.label}</Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {r.businessName} · {r.district}
            </Text>
            <Text style={styles.meta}>
              {formatTRY(r.amountKurus)} · {dateTimeLabel(r.createdAt)}
            </Text>
            {r.status === 'PAID' && (
              <View style={styles.codeBox}>
                <Text style={styles.meta}>Teslim kodun</Text>
                <Text style={styles.code} selectable>{r.pickupCode}</Text>
              </View>
            )}
            {r.status !== 'PAID' && <Text style={styles.meta}>Kod: {r.pickupCode}</Text>}
          </View>
        );
      })}
      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 4 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 16, fontWeight: '600', color: Brand.ink, flexShrink: 1 },
  meta: { fontSize: 13, color: Brand.muted },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  codeBox: { alignItems: 'center', marginTop: 8 },
  code: { fontSize: 34, fontWeight: '800', letterSpacing: 5, color: Brand.primary },
});
