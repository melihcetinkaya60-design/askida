import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, Stack, useFocusEffect, type Href } from 'expo-router';
import type { NotificationsResponse } from '@askida/shared';

import { PressableScale } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { PrimaryButton, StateView } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { api, errorMessage, getImpactSummary, getQuota, isNetworkError, listBusinesses } from '@/lib/api';
import { useA11y } from '@/lib/a11y';
import { useAuth } from '@/lib/auth';
import { isOpenNow, kindOf, statusOf, unitsOf } from '@/lib/business-ui';
import { useOnboardingGate } from '@/lib/onboarding';
import { syncServerClock } from '@/lib/server-time';
import { isBeneficiary, type BusinessX, type ImpactSummary, type Quota } from '@/lib/types-demo';

type Tile = { key: string; label: string; color: string; href: string; count: number };

export default function Home() {
  const { user, token } = useAuth();
  const ready = useOnboardingGate();
  const { simpleMode } = useA11y();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<BusinessX[] | null>(null);
  const [error, setError] = useState<{ text: string; offline: boolean } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [impact, setImpact] = useState<ImpactSummary | null>(null);

  const beneficiary = isBeneficiary(user);
  const role = user?.role;

  const load = useCallback(async () => {
    try {
      setItems(await listBusinesses());
      setError(null);
    } catch (e) {
      setError({ text: errorMessage(e, 'Bağlantı hatası'), offline: isNetworkError(e) });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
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
    load().finally(() => setRefreshing(false));
  };

  const counts = useMemo(() => {
    const list = items ?? [];
    return {
      total: list.length,
      open: list.filter(isOpenNow).length,
      lastHour: list.filter((b) => statusOf(b) === 'DISCOUNT').length,
      units: list.reduce((n, b) => n + Math.max(0, unitsOf(b)), 0),
      food: list.filter((b) => b.category === 'FOOD').length,
      firin: list.filter((b) => kindOf(b) === 'FIRIN').length,
      clothing: list.filter((b) => b.category === 'CLOTHING').length,
    };
  }, [items]);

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
      <Pressable style={styles.hBtn} accessibilityRole="button" accessibilityLabel="QR okut" onPress={() => router.push('/tara')}>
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
    </View>
  );

  const go = (href: string) => router.push(href as Href);
  const ctaTitle = beneficiary ? 'Bana yakın askıları gör' : 'Askıları gör →';

  const tiles: Tile[] = [
    { key: 'yemek', label: 'Yemek', color: '#E8590C', href: '/noktalar?kategori=YEMEK', count: counts.food },
    { key: 'firin', label: 'Fırın', color: '#B7791F', href: '/noktalar?kategori=FIRIN', count: counts.firin },
    { key: 'giyim', label: 'Giyim', color: '#C92A5B', href: '/noktalar?kategori=GIYIM', count: counts.clothing },
    { key: 'sonsaat', label: 'Son saat indirimli', color: '#F08C00', href: '/noktalar?filtre=sonsaat', count: counts.lastHour },
    { key: 'acik', label: 'Şu an açık', color: Brand.leaf, href: '/noktalar?filtre=acik', count: counts.open },
    { key: 'harita', label: 'Harita', color: Brand.ink, href: '/noktalar?gorunum=harita', count: counts.total },
  ];

  const actions: { key: string; label: string; href: string }[] = [{ key: 'qr', label: 'QR okut', href: '/tara' }];
  if (role === 'DONOR' || role === 'CORPORATE') actions.push({ key: 'bagis', label: 'Bağışlarım', href: '/bagislarim' });
  if (role === 'BUSINESS_OWNER' || role === 'CASHIER') actions.push({ key: 'isletme', label: 'İşletme modu', href: '/isletme' });
  if (role === 'ADMIN') actions.push({ key: 'admin', label: 'Yönetim', href: '/admin' });

  if (simpleMode) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Stack.Screen options={{ headerRight }} />
        {greet}
        <PrimaryButton title={beneficiary ? 'Bana yakın askıları gör' : 'Askıları gör'} onPress={() => go('/noktalar')} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Stack.Screen options={{ headerRight }} />
      {greet}

      {error ? (
        <StateView
          icon={error.offline ? '📡' : '⚠️'}
          title={error.offline ? 'İnternet bağlantısı yok' : 'Askılar yüklenemedi'}
          text={error.offline ? 'Bağlantını kontrol edip yeniden dene.' : error.text}
          action={{ label: 'Yeniden dene', onPress: onRefresh }}
        />
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={styles.summaryTitle} accessibilityRole="header">
              Yakınımdaki askılar
            </Text>
            <Text style={styles.summaryLine}>
              {counts.total} nokta · {counts.open} şu an açık · {counts.lastHour} son saat indirimli · {counts.units} askı
            </Text>
            <PrimaryButton title={ctaTitle} onPress={() => go('/noktalar')} />
          </View>

          <View style={styles.grid}>
            {tiles.map((t) => (
              <PressableScale
                key={t.key}
                accessibilityRole="button"
                accessibilityLabel={`${t.label}, ${t.count} nokta`}
                onPress={() => go(t.href)}
                style={styles.tile}
              >
                <View style={[styles.swatch, { backgroundColor: t.color }]} />
                <Text style={styles.tileLabel}>{t.label}</Text>
                <Text style={styles.tileCount}>{t.count}</Text>
              </PressableScale>
            ))}
          </View>
        </>
      )}

      <View style={styles.actions}>
        {actions.map((a) => (
          <PressableScale
            key={a.key}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            onPress={() => go(a.href)}
            style={styles.action}
          >
            <Text style={styles.actionText}>{a.label}</Text>
          </PressableScale>
        ))}
      </View>

      <Pressable accessibilityRole="link" accessibilityLabel="Nasıl çalışır?" onPress={() => router.push('/explore')} style={styles.how}>
        <Text style={styles.howText}>Nasıl çalışır?</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  hBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  qrPill: { backgroundColor: Brand.ink, borderRadius: 999, paddingHorizontal: 12, height: 32, justifyContent: 'center' },
  loginPill: { backgroundColor: Brand.primary, borderRadius: 999, paddingHorizontal: 14, height: 32, justifyContent: 'center' },
  qrText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  dot: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#c92a2a', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: '#fff' },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  scroll: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32, gap: 16 },
  greet: { gap: 8, alignItems: 'flex-start' },
  greetTitle: { fontSize: 24, fontWeight: '800', color: Brand.ink },
  pill: { borderWidth: 1, borderColor: Brand.leaf, borderRadius: 999, paddingHorizontal: 12, minHeight: 32, justifyContent: 'center', backgroundColor: '#fff' },
  pillText: { fontSize: 13, fontWeight: '700', color: Brand.leaf },
  summary: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 2, borderColor: Brand.primary, padding: 18, gap: 12 },
  summaryTitle: { fontSize: 20, fontWeight: '800', color: Brand.ink },
  summaryLine: { fontSize: 15, lineHeight: 22, color: Brand.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexBasis: '47%', flexGrow: 1, minHeight: 96, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 14, gap: 6, justifyContent: 'space-between' },
  swatch: { width: 20, height: 20, borderRadius: 6 },
  tileLabel: { fontSize: 15, fontWeight: '700', color: Brand.ink },
  tileCount: { fontSize: 13, fontWeight: '600', color: Brand.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  action: { minHeight: 48, paddingHorizontal: 20, justifyContent: 'center', borderRadius: 999, borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: '#fff' },
  actionText: { fontSize: 15, fontWeight: '700', color: Brand.ink },
  how: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  howText: { fontSize: 14, fontWeight: '600', color: Brand.primary, textDecorationLine: 'underline' },
});
