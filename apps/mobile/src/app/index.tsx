import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { CATEGORY_LABELS, formatTRY, type BusinessSummary } from '@askida/shared';

import { Brand } from '@/constants/theme';
import { listBusinesses } from '@/lib/api';

// TODO: Harita görünümü (react-native-maps) ve konuma göre sıralama (expo-location).
export default function Home() {
  const [items, setItems] = useState<BusinessSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await listBusinesses());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bağlantı hatası');
    }
  }, []);

  useEffect(() => {
    listBusinesses()
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : 'Bağlantı hatası'));
  }, []);

  if (!items && !error) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={items ?? []}
      keyExtractor={(b) => b.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
      ListHeaderComponent={
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Birini de doyur, birini de giydir.</Text>
          <Text style={styles.heroText}>Yakındaki bir işletmeye askıda yemek ya da giyim bırak.</Text>
          <Link href="/explore" style={styles.link}>Nasıl çalışır? →</Link>
          {error && <Text style={styles.error}>API’ye ulaşılamadı: {error}</Text>}
        </View>
      }
      renderItem={({ item: b }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/nokta/${b.id}`)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.category}>{CATEGORY_LABELS[b.category]}</Text>
            <Text style={styles.name}>{b.name}</Text>
            <Text style={styles.meta}>{b.district} · {formatTRY(b.unitPriceKurus)}</Text>
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.balance}>{b.balanceUnits}</Text>
            <Text style={styles.meta}>askıda</Text>
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  hero: { paddingVertical: 12, gap: 6 },
  heroTitle: { fontSize: 24, fontWeight: '700', color: Brand.ink },
  heroText: { fontSize: 15, color: Brand.muted },
  link: { color: Brand.primary, fontWeight: '600', marginTop: 4 },
  error: { color: '#c92a2a', marginTop: 8 },
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#eee' },
  category: { fontSize: 11, fontWeight: '700', color: Brand.primary, textTransform: 'uppercase' },
  name: { fontSize: 16, fontWeight: '600', marginTop: 2, color: Brand.ink },
  meta: { fontSize: 13, color: Brand.muted, marginTop: 2 },
  balance: { fontSize: 26, fontWeight: '700', color: Brand.leaf },
});
