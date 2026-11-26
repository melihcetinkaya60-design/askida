import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { Link, router, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import {
  CATEGORY_LABELS,
  formatTRY,
  totalAvailable,
  untilLabel,
  upperTr,
  type BusinessSummary,
  type Category,
  type NotificationsResponse,
} from '@askida/shared';

import { Brand } from '@/constants/theme';
import { api, listBusinesses } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type Coords = { lat: number; lng: number };
type Filter = Category | 'ALL';
type View_ = 'list' | 'map';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Tümü' },
  { key: 'FOOD', label: 'Yemek' },
  { key: 'CLOTHING', label: 'Giyim' },
];

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

const hasDiscount = (b: BusinessSummary) => b.listings.some((l) => l.phase === 'DISCOUNT');

const LOCATION_TIMEOUT_MS = 5000;

type LocationResult = { coords: Coords | null; reason: 'denied' | 'unavailable' | null };

/** Konum alır; alamazsa nedenini söyler (liste mesafesiz gösterilir). Asla sonsuza kadar beklemez. */
async function getCoords(): Promise<LocationResult> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return { coords: null, reason: 'denied' };
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 });
    if (last) return { coords: { lat: last.coords.latitude, lng: last.coords.longitude }, reason: null };
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS)),
    ]);
    return pos
      ? { coords: { lat: pos.coords.latitude, lng: pos.coords.longitude }, reason: null }
      : { coords: null, reason: 'unavailable' };
  } catch {
    return { coords: null, reason: 'unavailable' };
  }
}

export default function Home() {
  const { user, token } = useAuth();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<BusinessSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [userCoords, setUserCoords] = useState<Coords | null>(null);
  const [view, setView] = useState<View_>('list');
  const [locNote, setLocNote] = useState<string | null>(null);
  const triedRef = useRef(false);
  const coordsRef = useRef<Coords | null>(null);

  const fetchList = useCallback(async (f: Filter, refreshLocation: boolean) => {
    const load = async (coords: Coords | null) => {
      const list = await listBusinesses({ category: f === 'ALL' ? undefined : f, ...coords });
      setItems(list);
      setError(null);
    };
    try {
      // Önce konumu beklemeden listeyi göster; koordinat gelince mesafeli olarak yenile.
      await load(coordsRef.current);
      if (refreshLocation || (!coordsRef.current && !triedRef.current)) {
        triedRef.current = true;
        const { coords: c, reason } = await getCoords();
        coordsRef.current = c;
        setUserCoords(c);
        setLocNote(
          reason === 'denied'
            ? 'Konum izni verilmedi; mesafe gösterilemiyor.'
            : reason === 'unavailable'
              ? 'Konum alınamadı; mesafe gösterilemiyor.'
              : null,
        );
        if (c) await load(c);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Bağlantı hatası');
    }
  }, []);

  // Ekran her odaklandığında listeyi yenile.
  useFocusEffect(
    useCallback(() => {
      void fetchList(filter, false);
    }, [fetchList, filter]),
  );

  // Okunmamış bildirim sayısı (yalnızca girişliyken).
  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      api<NotificationsResponse>('/me/notifications', {}, token)
        .then((r) => alive && setUnread(r.unread))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [token]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchList(filter, true).finally(() => setRefreshing(false));
  };

  if (!items && !error) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  const header = (
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Yakınımda</Text>
          <Text style={styles.heroText}>Yakındaki bir işletmeye askıda yemek ya da giyim bırak.</Text>
          <View style={styles.row}>
            <Link href="/explore" style={styles.link}>Nasıl çalışır? →</Link>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                style={[styles.scan, { backgroundColor: Brand.primary }]}
                accessibilityRole="button"
                accessibilityLabel={user ? 'Hesabım' : 'Giriş yap'}
                onPress={() => router.push(user ? '/hesabim' : '/giris')}
              >
                <Text style={styles.scanText}>{user ? user.name.trim().split(/\s+/)[0] : 'Giriş yap'}</Text>
                {user && token && unread > 0 && (
                  <View style={styles.dot}>
                    <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
                  </View>
                )}
              </Pressable>
              <Pressable style={styles.scan} onPress={() => router.push('/tara')}>
                <Text style={styles.scanText}>QR okut</Text>
              </Pressable>
            </View>
          </View>
          <View style={styles.chips}>
            {FILTERS.map((f) => (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.chip, filter === f.key && styles.chipOn]}
              >
                <Text style={[styles.chipText, filter === f.key && { color: '#fff' }]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.seg}>
            {(['list', 'map'] as const).map((v) => (
              <Pressable key={v} onPress={() => setView(v)} style={[styles.segItem, view === v && styles.segOn]}>
                <Text style={[styles.chipText, view === v && { color: '#fff' }]}>{v === 'list' ? 'Liste' : 'Harita'}</Text>
              </Pressable>
            ))}
          </View>
          {locNote && <Text style={styles.note}>{locNote}</Text>}
          {error && <Text style={styles.error}>API’ye ulaşılamadı: {error}</Text>}
        </View>
  );

  if (view === 'map') {
    const c = userCoords;
    return (
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 16 }}>{header}</View>
        <MapView
          style={{ flex: 1 }}
          initialRegion={{
            latitude: c?.lat ?? 41.02,
            longitude: c?.lng ?? 28.96,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {(items ?? []).map((b) => (
            <Marker
              key={b.id}
              coordinate={{ latitude: b.lat, longitude: b.lng }}
              pinColor={b.category === 'FOOD' ? Brand.primary : Brand.leaf}
            >
              <Callout onPress={() => router.push(`/nokta/${b.id}`)}>
                <View style={{ padding: 4 }}>
                  <Text style={styles.name}>{b.name}</Text>
                  <Text style={styles.meta}>{totalAvailable(b)} askıda · Detay →</Text>
                  {hasDiscount(b) && <Text style={[styles.meta, { color: '#c2410c' }]}>Son saat indirimli</Text>}
                </View>
              </Callout>
            </Marker>
          ))}
        </MapView>
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={items ?? []}
      keyExtractor={(b) => b.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListEmptyComponent={!error ? <Text style={styles.empty}>Bu kategoride henüz askıda bir şey yok.</Text> : undefined}
      ListHeaderComponent={header}
      renderItem={({ item: b }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/nokta/${b.id}`)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.category}>{upperTr(CATEGORY_LABELS[b.category])}</Text>
            <Text style={styles.name}>{b.name}</Text>
            {hasDiscount(b) && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>Son saat indirimli</Text>
              </View>
            )}
            <Text style={styles.meta}>
              {b.district} · {formatTRY(b.unitPriceKurus)}
              {b.distanceKm !== undefined ? ` · 📍 ${formatDistance(b.distanceKm)}` : ''}
            </Text>
            {b.listings.slice(0, 2).map((l) => (
              <Text key={l.id} style={styles.listing}>
                • {l.title} ×{l.quantity}
                {l.availableUntil ? ` · ${untilLabel(l.availableUntil)}` : ''}
              </Text>
            ))}
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.balance}>{totalAvailable(b)}</Text>
            <Text style={styles.meta}>askıda</Text>
            {(b.stats.nowFood > 0 || b.stats.nowClothing > 0) && (
              <Text style={styles.statsMini}>
                {[b.stats.nowFood > 0 && `${b.stats.nowFood} yemek`, b.stats.nowClothing > 0 && `${b.stats.nowClothing} giyim`]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            )}
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  scan: { backgroundColor: Brand.ink, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  dot: { position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#c92a2a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#fff' },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  discountBadge: { alignSelf: 'flex-start', backgroundColor: '#ffedd5', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
  discountText: { color: '#c2410c', fontSize: 11, fontWeight: '700' },
  statsMini: { fontSize: 11, color: Brand.muted, marginTop: 2 },
  scanText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  seg: { flexDirection: 'row', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#ddd', borderRadius: 999, overflow: 'hidden', marginTop: 8 },
  segItem: { paddingHorizontal: 18, paddingVertical: 7, backgroundColor: '#fff' },
  segOn: { backgroundColor: Brand.ink },
  list: { padding: 16, gap: 12 },
  hero: { paddingVertical: 12, gap: 6 },
  heroTitle: { fontSize: 24, fontWeight: '700', color: Brand.ink },
  heroText: { fontSize: 15, color: Brand.muted },
  link: { color: Brand.primary, fontWeight: '600', marginTop: 4 },
  chips: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  note: { fontSize: 12, color: Brand.muted, marginTop: 4 },
  empty: { textAlign: 'center', color: Brand.muted, marginTop: 24 },
  error: { color: '#c92a2a', marginTop: 8 },
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#eee' },
  category: { fontSize: 11, fontWeight: '700', color: Brand.primary },
  name: { fontSize: 16, fontWeight: '600', marginTop: 2, color: Brand.ink },
  meta: { fontSize: 13, color: Brand.muted, marginTop: 2 },
  listing: { fontSize: 13, color: Brand.ink, marginTop: 2 },
  balance: { fontSize: 26, fontWeight: '700', color: Brand.leaf },
});
