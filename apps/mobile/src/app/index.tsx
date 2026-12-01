import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Link, router, useFocusEffect, type Href } from 'expo-router';
import * as Location from 'expo-location';
import { locativeTr, type NotificationsResponse } from '@askida/shared';

import { BusinessCard } from '@/components/business-card';
import { BusinessMap } from '@/components/business-map';
import { GoalBars } from '@/components/goal-progress';
import { PressableScale } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { FilterChip, StateView } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { api, errorMessage, getImpactSummary, getQuota, isNetworkError, listBusinesses } from '@/lib/api';
import { useA11y } from '@/lib/a11y';
import { useAuth } from '@/lib/auth';
import { businessDietTags, dietLabel, isDimmed, isOpenNow, kindOf, metaLine, nextOpenLine } from '@/lib/business-ui';
import { useOnboardingGate } from '@/lib/onboarding';
import { serverNow, syncServerClock } from '@/lib/server-time';
import {
  DIET_TAGS,
  isBeneficiary,
  type BusinessX,
  type DietTag,
  type ImpactSummary,
  type Quota,
} from '@/lib/types-demo';

type Coords = { lat: number; lng: number };
type Filter = 'ALL' | 'FOOD' | 'FIRIN' | 'CLOTHING';
type ViewMode = 'list' | 'map';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Tümü' },
  { key: 'FOOD', label: 'Yemek' },
  { key: 'FIRIN', label: 'Fırın' },
  { key: 'CLOTHING', label: 'Giyim' },
];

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

const istDay = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });

/** "Son askın bugün Fatih'te ulaştı · bu ay 14 kişiye" */
function impactLine(i: ImpactSummary): string {
  const month = i.thisMonthUsed;
  if (i.lastUsedAt && i.lastDistrict) {
    const t = new Date(i.lastUsedAt).getTime();
    const day =
      istDay(t) === istDay(serverNow())
        ? 'bugün'
        : istDay(t) === istDay(serverNow() - 86_400_000)
          ? 'dün'
          : new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' });
    return `Bıraktığın ${i.lastUsedUnits} askı ${day} ${locativeTr(i.lastDistrict)} ulaştı${month > 0 ? ` · bu ay ${month} kişi` : ''}`;
  }
  return month > 0 ? `Bu ay askıların ${month} kişiye ulaştı` : 'Henüz ulaşan askın yok; ilk askını bırakmaya ne dersin?';
}

function matches(b: BusinessX, f: Filter, diet: DietTag | null, openOnly: boolean): boolean {
  if (f === 'FOOD' && b.category !== 'FOOD') return false;
  if (f === 'FIRIN' && kindOf(b) !== 'FIRIN') return false;
  if (f === 'CLOTHING' && b.category !== 'CLOTHING') return false;
  if (diet && !businessDietTags(b).includes(diet)) return false;
  if (openOnly && !isOpenNow(b)) return false;
  return true;
}

export default function Home() {
  const { user, token } = useAuth();
  const ready = useOnboardingGate();
  const { simpleMode } = useA11y();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<BusinessX[] | null>(null);
  const [error, setError] = useState<{ text: string; offline: boolean } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [diet, setDiet] = useState<DietTag | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [userCoords, setUserCoords] = useState<Coords | null>(null);
  const [viewPref, setView] = useState<ViewMode>('list');
  const view: ViewMode = simpleMode ? 'list' : viewPref;
  const [locReason, setLocReason] = useState<'denied' | 'unavailable' | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);
  const triedRef = useRef(false);
  const coordsRef = useRef<Coords | null>(null);

  const beneficiary = isBeneficiary(user);

  const fetchList = useCallback(async (f: Filter, d: DietTag | null, refreshLocation: boolean) => {
    const load = async (coords: Coords | null) => {
      const list = await listBusinesses({
        category: f === 'FOOD' ? 'FOOD' : f === 'CLOTHING' ? 'CLOTHING' : undefined,
        kind: f === 'FIRIN' ? 'FIRIN' : undefined,
        diet: d ?? undefined,
        ...coords,
      });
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
        setLocReason(reason);
        if (c) await load(c);
      }
    } catch (e) {
      setError({ text: errorMessage(e, 'Bağlantı hatası'), offline: isNetworkError(e) });
    }
  }, []);

  // Ekran her odaklandığında listeyi yenile.
  useFocusEffect(
    useCallback(() => {
      void fetchList(filter, diet, false);
    }, [fetchList, filter, diet]),
  );

  // Demo saati açıksa geri sayımlar sunucuyla uyumlu olsun.
  useFocusEffect(
    useCallback(() => {
      syncServerClock();
    }, []),
  );

  // Girişliyken: okunmamış bildirim, etki satırı, kalan hak.
  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      api<NotificationsResponse>('/me/notifications', {}, token)
        .then((r) => alive && setUnread(r.unread))
        .catch(() => {});
      if (beneficiary) {
        getQuota(token)
          .then((q) => alive && setQuota(q))
          .catch(() => {});
      } else {
        getImpactSummary(token)
          .then((i) => alive && setImpact(i))
          .catch(() => {});
      }
      return () => {
        alive = false;
      };
    }, [token, beneficiary]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchList(filter, diet, true).finally(() => setRefreshing(false));
  };

  const visible = useMemo(() => (items ?? []).filter((b) => matches(b, filter, diet, openOnly)), [items, filter, diet, openOnly]);
  const filtersActive = filter !== 'ALL' || diet !== null || openOnly;
  const clearFilters = () => {
    setFilter('ALL');
    setDiet(null);
    setOpenOnly(false);
  };

  if (!ready || (!items && !error)) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  const firstName = user ? user.name.trim().split(/\s+/)[0] : null;

  const hero = (
    <View style={styles.hero}>
      <Text style={styles.heroTitle}>{firstName ? `Merhaba ${firstName}` : 'Yakınımda'}</Text>
      {user && impact && !beneficiary ? (
        <Text style={styles.impact} accessibilityLabel={impactLine(impact)}>
          {impactLine(impact)}
        </Text>
      ) : (
        <Text style={styles.heroText}>Yakındaki bir işletmeye askıda yemek ya da giyim bırak.</Text>
      )}
      <View style={styles.row}>
        <Link href="/explore" style={styles.link}>
          Nasıl çalışır? →
        </Link>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            style={[styles.scan, { backgroundColor: Brand.primary }]}
            accessibilityRole="button"
            accessibilityLabel={user ? (unread > 0 ? `Hesabım, ${unread} okunmamış bildirim` : 'Hesabım') : 'Giriş yap'}
            hitSlop={8}
            onPress={() => router.push(user ? '/hesabim' : '/giris')}
          >
            <Text style={styles.scanText}>{user ? 'Hesabım' : 'Giriş yap'}</Text>
            {user && token && unread > 0 && (
              <View style={styles.dot}>
                <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            )}
          </Pressable>
          <Pressable style={styles.scan} accessibilityRole="button" accessibilityLabel="QR okut" hitSlop={8} onPress={() => router.push('/tara')}>
            <Text style={styles.scanText}>QR okut</Text>
          </Pressable>
        </View>
      </View>

      {beneficiary && quota && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Kalan hakkın ${quota.remaining} / ${quota.dailyLimit}`}
          disabled={!quota.activeHold && quota.remaining > 0}
          onPress={() => router.push((quota.activeHold ? '/ayirma' : '/kota-doldu') as Href)}
          style={styles.quota}
        >
          <Text style={styles.quotaMain}>
            Kalan hakkın: {quota.remaining}/{quota.dailyLimit}
          </Text>
          <Text style={styles.quotaSub}>
            {quota.activeHold
              ? `Aktif ayırman var · kod ${quota.activeHold.code} →`
              : quota.remaining > 0
                ? 'Bir işletme seç ve "Bu işletmede ayır"a dokun.'
                : 'Bugünkü hakkın doldu · ayrıntı →'}
          </Text>
        </Pressable>
      )}

      {locReason && (
        <View style={styles.locBox}>
          <Text style={styles.note}>
            {locReason === 'denied'
              ? 'Konum izni verilmedi; mesafeleri gösteremiyoruz. İznini ayarlardan açabilirsin.'
              : 'Konum alınamadı; mesafeleri gösteremiyoruz.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={locReason === 'denied' ? 'Ayarları aç' : 'Konumu yeniden dene'}
            onPress={() => (locReason === 'denied' ? Linking.openSettings() : onRefresh())}
            style={styles.locBtn}
          >
            <Text style={styles.locBtnText}>{locReason === 'denied' ? 'Ayarları aç' : 'Yeniden dene'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  const controls = (
    <View style={{ gap: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {FILTERS.map((f) => (
          <FilterChip key={f.key} label={f.label} on={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
        <FilterChip label="Şu an açık" on={openOnly} onPress={() => setOpenOnly((v) => !v)} />
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {DIET_TAGS.map((d) => (
          <FilterChip key={d} label={dietLabel(d)} on={diet === d} onPress={() => setDiet(diet === d ? null : d)} />
        ))}
      </ScrollView>
      <View style={styles.seg}>
        {(['list', 'map'] as const).map((v) => (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityLabel={v === 'list' ? 'Liste görünümü' : 'Harita görünümü'}
            accessibilityState={{ selected: view === v }}
            onPress={() => setView(v)}
            style={[styles.segItem, view === v && styles.segOn]}
          >
            <Text style={[styles.chipText, view === v && { color: '#fff' }]}>{v === 'list' ? 'Liste' : 'Harita'}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const stateView = error ? (
    <StateView
      icon={error.offline ? '📡' : '⚠️'}
      title={error.offline ? 'İnternet bağlantısı yok' : 'Liste yüklenemedi'}
      text={error.offline ? 'Bağlantını kontrol edip yeniden dene.' : error.text}
      action={{ label: 'Yeniden dene', onPress: onRefresh }}
    />
  ) : null;

  if (view === 'map') {
    return (
      <View style={{ flex: 1 }}>
        <View style={styles.mapTop}>{controls}</View>
        {stateView ?? <BusinessMap items={visible} center={userCoords} />}
      </View>
    );
  }

  return (
    <FlatList
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.list}
      data={error ? [] : visible}
      keyExtractor={(b) => b.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View>
          {hero}
          <GoalBars max={simpleMode ? 1 : 2} />
          {simpleMode ? <Text style={styles.simpleTitle}>Yakınımdaki askılar</Text> : controls}
        </View>
      }
      ListEmptyComponent={
        stateView ??
        (filtersActive ? (
          <StateView
            icon="🔍"
            title="Bu filtreyle askı yok"
            text="Filtreleri kaldırınca yakındaki diğer noktalar görünür."
            action={{ label: 'Filtreleri temizle', onPress: clearFilters }}
          />
        ) : (
          <StateView
            icon="🧺"
            title="Yakında şu an askı yok"
            text="Askılar gün içinde değişir. Biraz sonra yeniden bak ya da sen ilk askıyı bırak."
            action={{ label: 'Yenile', onPress: onRefresh }}
            secondary={{ label: 'Nasıl çalışır?', onPress: () => router.push('/explore') }}
          />
        ))
      }
      renderItem={({ item: b }) => (simpleMode ? <BigBusinessButton b={b} /> : <BusinessCard b={b} />)}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
    />
  );
}

/** Sade mod: büyük, tek satırlık dokunma hedefi. */
function BigBusinessButton({ b }: { b: BusinessX }) {
  const dimmed = isDimmed(b);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${b.name}, ${metaLine(b)}`}
      onPress={() => router.push(`/nokta/${b.id}`)}
      style={[styles.big, dimmed && { opacity: 0.55 }]}
    >
      <Text style={styles.bigName}>{b.name}</Text>
      <Text style={styles.bigMeta}>{dimmed ? nextOpenLine(b) : metaLine(b)}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  simpleTitle: { fontSize: 22, fontWeight: '800', color: Brand.ink, marginTop: 12, marginBottom: 6 },
  big: { minHeight: 88, backgroundColor: '#fff', borderRadius: 20, borderWidth: 2, borderColor: Brand.primary, padding: 18, justifyContent: 'center', gap: 4 },
  bigName: { fontSize: 20, fontWeight: '800', color: Brand.ink },
  bigMeta: { fontSize: 15, color: Brand.muted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  scan: { backgroundColor: Brand.ink, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999 },
  dot: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#c92a2a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#fff' },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  scanText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  seg: { flexDirection: 'row', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#ddd', borderRadius: 999, overflow: 'hidden' },
  segItem: { minHeight: 44, paddingHorizontal: 22, justifyContent: 'center', backgroundColor: '#fff' },
  segOn: { backgroundColor: Brand.ink },
  list: { padding: 16 },
  mapTop: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  hero: { paddingVertical: 8, gap: 6 },
  heroTitle: { fontSize: 26, fontWeight: '800', color: Brand.ink },
  heroText: { fontSize: 15, color: Brand.muted },
  impact: { fontSize: 15, color: Brand.leaf, fontWeight: '600' },
  link: { color: Brand.primary, fontWeight: '600', paddingVertical: 12 },
  chipRow: { gap: 8, paddingRight: 8 },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  note: { fontSize: 13, color: Brand.muted, flex: 1 },
  locBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF7ED', borderRadius: 12, padding: 10, marginBottom: 6 },
  locBtn: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, backgroundColor: Brand.primary },
  locBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  quota: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 2, borderColor: Brand.leaf, padding: 16, marginVertical: 6, gap: 2 },
  quotaMain: { fontSize: 20, fontWeight: '800', color: Brand.ink },
  quotaSub: { fontSize: 14, color: Brand.muted },
});
