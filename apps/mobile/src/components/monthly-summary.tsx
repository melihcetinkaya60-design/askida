import { useCallback, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import MapView, { Circle } from 'react-native-maps';
import { useFocusEffect } from 'expo-router';
import { formatTRY, type MonthlySummary } from '@askida/shared';

import { Text } from '@/components/themed-text';
import { PrimaryButton } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';

function monthTitle(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return new Date(y, m - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
}

function shareText(s: MonthlySummary): string {
  const where = s.districts.length ? ` ${s.districts.join(', ')} bölgesinde` : '';
  return `${monthTitle(s.month)} ayında Askıda ile ${s.donatedUnits} askı bıraktım, ${s.usedUnits} tanesi${where} birilerine ulaştı. Sen de bir askı bırak!`;
}

/** Küçük ilçe haritası: ulaşan adede göre büyüyen daireler. */
function DistrictMap({ points }: { points: MonthlySummary['districtsMap'] }) {
  const lat = points.reduce((a, p) => a + p.lat, 0) / points.length;
  const lng = points.reduce((a, p) => a + p.lng, 0) / points.length;
  const spreadLat = Math.max(...points.map((p) => Math.abs(p.lat - lat)));
  const spreadLng = Math.max(...points.map((p) => Math.abs(p.lng - lng)));
  const delta = Math.max(0.06, Math.max(spreadLat, spreadLng) * 3);
  return (
    <MapView
      style={styles.map}
      accessibilityLabel={`Askılarının ulaştığı ilçeler: ${points.map((p) => p.district).join(', ')}`}
      initialRegion={{ latitude: lat, longitude: lng, latitudeDelta: delta, longitudeDelta: delta }}
      scrollEnabled={false}
      zoomEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
    >
      {points.map((p) => (
        <Circle
          key={p.district}
          center={{ latitude: p.lat, longitude: p.lng }}
          radius={500 + Math.min(p.units, 40) * 70}
          fillColor={Brand.primary + '55'}
          strokeColor={Brand.primary}
          strokeWidth={2}
        />
      ))}
    </MapView>
  );
}

/** Bağışlarım üst kartı: bu ayın özeti (paylaşılabilir) ve ilçe haritası. Veri yoksa görünmez. */
export function MonthlySummaryCard({ token }: { token: string }) {
  const [summary, setSummary] = useState<MonthlySummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      api<MonthlySummary>('/me/monthly-summary', {}, token)
        .then((s) => alive && setSummary(s))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [token]),
  );

  if (!summary) return null;
  const map = summary.districtsMap?.length ? summary.districtsMap : null;
  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{monthTitle(summary.month)} özetin</Text>
      <View style={styles.stats}>
        <Stat value={String(summary.donatedUnits)} label="askı bıraktın" />
        <Stat value={String(summary.usedUnits)} label="kişiye ulaştı" />
        <Stat value={formatTRY(summary.amountKurus)} label="toplam" />
      </View>
      {summary.districts.length > 0 && <Text style={styles.districts}>{summary.districts.join(' · ')}</Text>}
      {map && <DistrictMap points={map} />}
      <PrimaryButton
        title="Özetimi paylaş"
        variant="outline"
        onPress={() => {
          Share.share({ message: shareText(summary) }).catch(() => {});
        }}
      />
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 12 },
  kicker: { fontSize: 13, fontWeight: '700', color: Brand.primary, textTransform: 'capitalize' },
  stats: { flexDirection: 'row', gap: 8 },
  statValue: { fontSize: 22, fontWeight: '800', color: Brand.ink },
  statLabel: { fontSize: 12, color: Brand.muted, textAlign: 'center' },
  districts: { fontSize: 13, color: Brand.muted, textAlign: 'center' },
  map: { height: 170, borderRadius: 12, overflow: 'hidden' },
});
