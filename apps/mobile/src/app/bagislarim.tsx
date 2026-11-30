import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  CATEGORY_LABELS,
  DONATION_STATE_LABELS,
  formatTRY,
  possessiveTr,
  type DonationsResponse,
  type DonationState,
  type ImpactResponse,
} from '@askida/shared';

import { Button, ErrorText, FormScreen, SectionTitle, formStyles } from '@/components/form';
import { GoalBars } from '@/components/goal-progress';
import { MonthlySummaryCard } from '@/components/monthly-summary';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateLabel, dateTimeLabel } from '@/lib/format';
import { copy } from '@/constants/copy';

const STATE_COLORS: Record<DonationState, { bg: string; fg: string }> = {
  ASKIDA: { bg: '#fff3bf', fg: '#8a6d00' },
  KISMEN: { bg: '#ffedd5', fg: '#c2410c' },
  ULASTI: { bg: '#e6f6ea', fg: Brand.leaf },
  AKTARILDI: { bg: '#e7e5e4', fg: Brand.muted },
};

export default function Bagislarim() {
  const { token, user, loading } = useAuth();
  const [impact, setImpact] = useState<ImpactResponse | null>(null);
  const [donations, setDonations] = useState<DonationsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      Promise.all([api<ImpactResponse>('/me/impact', {}, token), api<DonationsResponse>('/me/donations', {}, token)])
        .then(([i, d]) => {
          if (!alive) return;
          setImpact(i);
          setDonations(d);
          setError(null);
        })
        .catch((e) => alive && setError(e instanceof Error ? e.message : 'Yüklenemedi'));
      return () => {
        alive = false;
      };
    }, [token]),
  );

  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user) {
    return (
      <FormScreen>
        <Text style={formStyles.text}>{copy.myDonationsLoggedOut}</Text>
        <Button title="Giriş yap" onPress={() => router.replace('/giris/kullanici')} />
      </FormScreen>
    );
  }
  if (!impact || !donations) {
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
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          Toplam {impact.totalUnits} askı bıraktın, {possessiveTr(impact.usedUnits)} ulaştı
        </Text>
      </View>

      {token && <MonthlySummaryCard token={token} />}
      <GoalBars />

      <SectionTitle>{copy.whereIsIt}</SectionTitle>
      {impact.items.length === 0 ? (
        <Text style={formStyles.text}>Henüz ulaşan bir askın yok. Ulaştığında burada görünür.</Text>
      ) : (
        <View style={styles.timeline}>
          {impact.items.map((it, i) => (
            <View key={`${it.at}-${i}`} style={styles.tlRow}>
              <View style={styles.tlDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.tlTitle}>
                  {it.businessName} · {it.district}
                </Text>
                <Text style={styles.meta}>
                  1 {it.category === 'FOOD' ? 'porsiyon' : 'giyim ürünü'} bir kişiye ulaştı · {dateTimeLabel(it.at)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      <SectionTitle>{copy.myDonations}</SectionTitle>
      {donations.items.length === 0 && <Text style={formStyles.text}>{copy.noDonations}</Text>}
      {donations.items.map((d) => {
        const c = STATE_COLORS[d.state];
        return (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            accessibilityLabel={`${d.businessName} makbuzu`}
            style={styles.card}
            onPress={() => router.push(`/makbuz/${d.id}`)}
          >
            <View style={styles.cardTop}>
              <Text style={styles.name}>{d.businessName}</Text>
              <View style={[styles.badge, { backgroundColor: c.bg }]}>
                <Text style={[styles.badgeText, { color: c.fg }]}>{DONATION_STATE_LABELS[d.state]}</Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {d.district} · {CATEGORY_LABELS[d.category]} · {dateLabel(d.paidAt ?? d.createdAt)}
            </Text>
            {d.pooledTo && <Text style={styles.meta}>Aktarıldı: {d.pooledTo}</Text>}
            <View style={styles.cardTop}>
              <Text style={styles.meta}>
                {d.usedUnits}/{d.units} ulaştı
              </Text>
              <Text style={styles.amount}>{formatTRY(d.amountKurus)}</Text>
            </View>
          </Pressable>
        );
      })}
      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  summary: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 20 },
  summaryText: { fontSize: 18, fontWeight: '700', color: Brand.leaf, textAlign: 'center' },
  timeline: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 14 },
  tlRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tlDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Brand.leaf, marginTop: 5 },
  tlTitle: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 4 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 16, fontWeight: '600', color: Brand.ink, flexShrink: 1 },
  meta: { fontSize: 13, color: Brand.muted },
  amount: { fontSize: 15, fontWeight: '700', color: Brand.ink },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '700' },
});
