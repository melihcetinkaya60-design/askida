import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, Stack, useFocusEffect, type Href } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import type { NotificationsResponse } from '@askida/shared';

import { BusinessCard } from '@/components/business-card';
import { BusinessMap } from '@/components/business-map';
import { PressableScale } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { FilterChip, PrimaryButton, StateView } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { api, errorMessage, getImpactSummary, getQuota, isNetworkError, listBusinesses } from '@/lib/api';
import { useA11y } from '@/lib/a11y';
import { useAuth } from '@/lib/auth';
import { businessDietTags, dietLabel, isDimmed, isOpenNow, kindOf, metaLine, nextOpenLine, statusOf } from '@/lib/business-ui';
import { useOnboardingGate } from '@/lib/onboarding';
import { syncServerClock } from '@/lib/server-time';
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

function matches(b: BusinessX, f: Filter, diet: DietTag | null, openOnly: boolean, lastHour: boolean): boolean {
  if (f === 'FOOD' && b.category !== 'FOOD') return false;
  if (f === 'FIRIN' && kindOf(b) !== 'FIRIN') return false;
  if (f === 'CLOTHING' && b.category !== 'CLOTHING') return false;
  if (diet && !businessDietTags(b).includes(diet)) return false;
  if (openOnly && !isOpenNow(b)) return false;
  if (lastHour && statusOf(b) !== 'DISCOUNT') return false;
  return true;
}

type Row =
  | { k: 'greet' }
  | { k: 'chips' }
  | { k: 'label' }
  | { k: 'biz'; b: BusinessX };

export default function Home() {
  const { user, token } = useAuth();
  const ready = useOnboardingGate();
  const { simpleMode } = useA11y();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<BusinessX[] | null>(null);
  const [error, setError] = useState<{ text: string; offline: boolean } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filterPref, setFilter] = useState<Filter>('ALL');
  const [dietPref, setDiet] = useState<DietTag | null>(null);
  const [openPref, setOpenOnly] = useState(false);
  const [lastHourPref, setLastHour] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [userCoords, setUserCoords] = useState<Coords | null>(null);
  const [viewPref, setView] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locReason, setLocReason] = useState<'denied' | 'unavailable' | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);
  const triedRef = useRef(false);
  const coordsRef = useRef<Coords | null>(null);

  // Sade mod: filtre/harita yok.
  const filter: Filter = simpleMode ? 'ALL' : filterPref;
  const diet = simpleMode ? null : dietPref;
  const openOnly = simpleMode ? false : openPref;
  const lastHour = simpleMode ? false : lastHourPref;
  const view: ViewMode = simpleMode ? 'list' : viewPref;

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

  const visible = useMemo(
    () => (items ?? []).filter((b) => matches(b, filter, diet, openOnly, lastHour)),
    [items, filter, diet, openOnly, lastHour],
  );
  const extraCount = (diet ? 1 : 0) + (openOnly ? 1 : 0) + (lastHour ? 1 : 0);
  const filtersActive = filter !== 'ALL' || extraCount > 0;
  const clearFilters = () => {
    setFilter('ALL');
    setDiet(null);
    setOpenOnly(false);
    setLastHour(false);
  };

  const rows = useMemo<Row[]>(() => {
    const head: Row[] = simpleMode ? [{ k: 'greet' }, { k: 'label' }] : [{ k: 'greet' }, { k: 'chips' }, { k: 'label' }];
    return error ? head.filter((r) => r.k === 'greet' || r.k === 'chips') : [...head, ...visible.map((b) => ({ k: 'biz' as const, b }))];
  }, [simpleMode, error, visible]);
  const stickyIdx = useMemo(() => (simpleMode ? undefined : [1]), [simpleMode]);

  if (!ready || (!items && !error)) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  const firstName = user ? user.name.trim().split(/\s+/)[0] : null;
  const initials = user
    ? user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p.charAt(0).toLocaleUpperCase('tr-TR'))
        .join('')
    : '';

  const headerRight = () => (
    <View style={styles.headerRight}>
      <Pressable
        style={styles.hBtn}
        accessibilityRole="button"
        accessibilityLabel="QR okut"
        onPress={() => router.push('/tara')}
      >
        <View style={styles.qrPill}>
          <Text style={styles.qrText}>QR</Text>
        </View>
      </Pressable>
      <Pressable
        style={styles.hBtn}
        accessibilityRole="button"
        accessibilityLabel={user ? (unread > 0 ? `Hesabım, ${unread} okunmamış bildirim` : 'Hesabım') : 'Giriş yap'}
        onPress={() => router.push(user ? '/hesabim' : '/giris')}
      >
        {user ? (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials || '?'}</Text>
          </View>
        ) : (
          <View style={styles.loginPill}>
            <Text style={styles.qrText}>Giriş</Text>
          </View>
        )}
        {user && token && unread > 0 && (
          <View style={styles.dot}>
            <Text style={styles.dotText}>{unread > 9 ? '9+' : unread}</Text>
          </View>
        )}
      </Pressable>
    </View>
  );

  const pill = beneficiary ? (
    quota ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Kalan hakkın ${quota.remaining} / ${quota.dailyLimit}${quota.activeHold ? `, aktif ayırman var, kod ${quota.activeHold.code}` : ''}`}
        disabled={!quota.activeHold && quota.remaining > 0}
        onPress={() => router.push((quota.activeHold ? '/ayirma' : '/kota-doldu') as Href)}
        hitSlop={6}
        style={[styles.pill, { borderColor: Brand.leaf }]}
      >
        <Text style={styles.pillText}>
          {quota.activeHold
            ? `Aktif ayırman · kod ${quota.activeHold.code} →`
            : quota.remaining > 0
              ? `Kalan hakkın: ${quota.remaining}/${quota.dailyLimit}`
              : 'Bugünkü hakkın doldu →'}
        </Text>
      </Pressable>
    ) : null
  ) : user && impact && impact.thisMonthUsed > 0 ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Bu ay ${impact.thisMonthUsed} kişiye ulaştı. Bağışlarım'a git`}
      onPress={() => router.push('/bagislarim')}
      hitSlop={6}
      style={styles.pill}
    >
      <Text style={styles.pillText}>Bu ay {impact.thisMonthUsed} kişiye ulaştı →</Text>
    </Pressable>
  ) : null;

  const greet = (
    <View style={styles.greet}>
      <Text style={styles.greetTitle} accessibilityRole="header">
        {firstName ? `Merhaba ${firstName}` : 'Hoş geldin'}
      </Text>
      {pill}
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

  const chips = (
    <View style={styles.chipBar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {FILTERS.map((f) => (
          <FilterChip key={f.key} label={f.label} on={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
        <FilterChip
          label={extraCount > 0 ? `Filtre · ${extraCount}` : 'Filtre'}
          on={extraCount > 0}
          onPress={() => setSheetOpen(true)}
        />
      </ScrollView>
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

  const sheet = (
    <Modal
      visible={sheetOpen}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={() => setSheetOpen(false)}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => setSheetOpen(false)}
        accessibilityRole="button"
        accessibilityLabel="Filtreleri kapat"
      />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]} accessibilityViewIsModal>
        <View style={styles.sheetHead}>
          <Text style={styles.sheetTitle} accessibilityRole="header">
            Filtre
          </Text>
          {(extraCount > 0 || filter !== 'ALL') && (
            <Pressable accessibilityRole="button" accessibilityLabel="Filtreleri temizle" onPress={clearFilters} style={styles.clearBtn}>
              <Text style={styles.clearText}>Temizle</Text>
            </Pressable>
          )}
        </View>
        <Text style={styles.sheetLabel}>Beslenme</Text>
        <View style={styles.wrap}>
          {DIET_TAGS.map((d) => (
            <FilterChip key={d} label={dietLabel(d)} on={dietPref === d} onPress={() => setDiet(dietPref === d ? null : d)} />
          ))}
        </View>
        <Text style={styles.sheetLabel}>Durum</Text>
        <View style={styles.wrap}>
          <FilterChip label="Şu an açık" on={openPref} onPress={() => setOpenOnly((v) => !v)} />
          <FilterChip label="Son saat indirimli" on={lastHourPref} onPress={() => setLastHour((v) => !v)} />
        </View>
        <Text style={styles.sheetLabel}>Görünüm</Text>
        <View style={styles.seg}>
          {(['list', 'map'] as const).map((v) => (
            <Pressable
              key={v}
              accessibilityRole="tab"
              accessibilityLabel={v === 'list' ? 'Liste görünümü' : 'Harita görünümü'}
              accessibilityState={{ selected: viewPref === v }}
              onPress={() => setView(v)}
              style={[styles.segItem, viewPref === v && styles.segOn]}
            >
              <Text style={[styles.chipText, viewPref === v && { color: '#fff' }]}>{v === 'list' ? 'Liste' : 'Harita'}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ marginTop: 16 }}>
          <PrimaryButton title={`${visible.length} askıyı göster`} onPress={() => setSheetOpen(false)} />
        </View>
      </View>
    </Modal>
  );

  const floatStyle = [styles.floatPill, { bottom: Math.max(insets.bottom, 12) + 12 }];

  if (view === 'map') {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Screen options={{ headerRight }} />
        {chips}
        {stateView ?? <BusinessMap items={visible} center={userCoords} selectedId={selectedId} onSelect={setSelectedId} />}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Liste görünümüne geç"
          onPress={() => setView('list')}
          style={floatStyle}
        >
          <Text style={styles.floatText}>Liste</Text>
        </PressableScale>
        {sheet}
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ headerRight }} />
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.list, !simpleMode && { paddingBottom: 96 }]}
        data={rows}
        keyExtractor={(r) => (r.k === 'biz' ? r.b.id : r.k)}
        stickyHeaderIndices={stickyIdx}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListFooterComponent={
          <>{stateView ??
          (visible.length === 0 ? (
            filtersActive ? (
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
            )
          ) : null)}</>
        }
        renderItem={({ item: r }) => {
          if (r.k === 'greet') return greet;
          if (r.k === 'chips') return chips;
          if (r.k === 'label')
            return simpleMode ? (
              <Text style={styles.simpleTitle}>Yakınımdaki askılar</Text>
            ) : (
              <Text style={styles.sectionLabel} accessibilityRole="header">
                Yakınındaki askılar · {visible.length}
              </Text>
            );
          return <View style={styles.rowGap}>{simpleMode ? <BigBusinessButton b={r.b} /> : <BusinessCard b={r.b} />}</View>;
        }}
      />
      {!simpleMode && !error && (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Harita görünümüne geç"
          onPress={() => setView('map')}
          style={floatStyle}
        >
          <Text style={styles.floatText}>Harita</Text>
        </PressableScale>
      )}
      {sheet}
    </View>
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
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  hBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  qrPill: { backgroundColor: Brand.ink, borderRadius: 999, paddingHorizontal: 12, height: 32, justifyContent: 'center' },
  loginPill: { backgroundColor: Brand.primary, borderRadius: 999, paddingHorizontal: 14, height: 32, justifyContent: 'center' },
  qrText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  dot: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#c92a2a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#fff' },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  list: { paddingHorizontal: 16, paddingBottom: 16 },
  rowGap: { paddingBottom: 8 },
  greet: { paddingTop: 4, paddingBottom: 6, gap: 6, alignItems: 'flex-start' },
  greetTitle: { fontSize: 20, fontWeight: '800', color: Brand.ink },
  pill: { borderWidth: 1, borderColor: Brand.leaf, borderRadius: 999, paddingHorizontal: 12, minHeight: 32, justifyContent: 'center', backgroundColor: '#fff' },
  pillText: { fontSize: 13, fontWeight: '700', color: Brand.leaf },
  chipBar: { backgroundColor: Brand.cream, marginHorizontal: -16, paddingHorizontal: 16, paddingVertical: 4 },
  chipRow: { gap: 8, paddingRight: 8 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: Brand.muted, marginTop: 6, marginBottom: 6 },
  floatPill: { position: 'absolute', alignSelf: 'center', backgroundColor: Brand.ink, borderRadius: 999, minHeight: 48, paddingHorizontal: 28, justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 6 },
  floatText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: Brand.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 16, gap: 8 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: Brand.ink },
  clearBtn: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  clearText: { color: Brand.primary, fontWeight: '700', fontSize: 15 },
  sheetLabel: { fontSize: 13, fontWeight: '700', color: Brand.muted, marginTop: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  seg: { flexDirection: 'row', alignSelf: 'flex-start', borderWidth: 1, borderColor: '#ddd', borderRadius: 999, overflow: 'hidden' },
  segItem: { minHeight: 44, paddingHorizontal: 22, justifyContent: 'center', backgroundColor: '#fff' },
  segOn: { backgroundColor: Brand.ink },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  note: { fontSize: 13, color: Brand.muted, flex: 1 },
  locBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF7ED', borderRadius: 12, padding: 10, marginTop: 2, alignSelf: 'stretch' },
  locBtn: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, backgroundColor: Brand.primary },
  locBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
