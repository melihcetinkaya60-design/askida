import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { formatTRY, statsLine, businessNowLine, untilLabel, type ReserveResponse } from '@askida/shared';

import { BusinessCard } from '@/components/business-card';
import { DonationSection } from '@/components/donation-section';
import { Card, KindIcon, PrimaryButton, StateView, StatusTag } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { copy } from '@/constants/copy';
import { api, ApiError, createHold, errorMessage, getAlternatives, getBusiness, isNetworkError, uuid } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  activeListings,
  businessDietTags,
  cancelledListings,
  dietLabel,
  isClosed,
  isSoldOut,
  kindMeta,
  nextOpenLine,
  openDirections,
  tagOf,
  unitsOf,
} from '@/lib/business-ui';
import { countdownLabel, useNow } from '@/lib/server-time';
import { isBeneficiary, type BusinessX, type ListingX } from '@/lib/types-demo';
import { ErrorText } from '@/components/form';

const POLL_MS = 20_000;

export default function Nokta() {
  const { token, user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [b, setB] = useState<BusinessX | null>(null);
  const [loadError, setLoadError] = useState<{ text: string; offline: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [alts, setAlts] = useState<BusinessX[]>([]);
  const [noStock, setNoStock] = useState(false);
  const [holdBusy, setHoldBusy] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);

  const [reserving, setReserving] = useState<string | null>(null);
  const [resQty, setResQty] = useState(1);
  const [resBusy, setResBusy] = useState(false);
  const [resError, setResError] = useState<string | null>(null);
  const [pickup, setPickup] = useState<{ code: string; title: string } | null>(null);
  const resKey = useRef(uuid());

  const hasCountdown = !!b?.listings.some((l) => l.phase === 'DISCOUNT' && l.availableUntil && !l.cancelled);
  const now = useNow(1000, hasCountdown);

  // Canlı stok: açıkken düzenli yenile.
  useEffect(() => {
    let alive = true;
    const load = () =>
      getBusiness(id)
        .then((x) => {
          if (!alive) return;
          setB(x);
          setLoadError(null);
        })
        .catch((e) => {
          if (alive) setLoadError({ text: errorMessage(e), offline: isNetworkError(e) });
        });
    void load();
    const t = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [id, attempt]);

  const needAlternatives = !!b && (cancelledListings(b).length > 0 || isSoldOut(b) || isClosed(b) || noStock);
  const businessId = b?.id;
  useEffect(() => {
    if (!businessId || !needAlternatives) return;
    let alive = true;
    getAlternatives(businessId)
      .then((a) => alive && setAlts(a))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [businessId, needAlternatives]);

  async function reserve(l: ListingX) {
    setResBusy(true);
    setResError(null);
    try {
      const r = await api<ReserveResponse>(
        `/listings/${encodeURIComponent(l.id)}/reserve`,
        { method: 'POST', body: JSON.stringify({ quantity: resQty, idempotencyKey: resKey.current }) },
        token,
      );
      resKey.current = uuid();
      setPickup({ code: r.pickupCode, title: l.title });
      setReserving(null);
      if (b) setB(await getBusiness(b.id));
    } catch (e) {
      setResError(errorMessage(e, 'Rezervasyon yapılamadı'));
    } finally {
      setResBusy(false);
    }
  }

  async function hold() {
    if (!b || !token) return;
    setHoldBusy(true);
    setHoldError(null);
    try {
      await createHold(token, b.id);
      router.replace('/ayirma' as Href);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) router.push('/kota-doldu' as Href);
      else if (e instanceof ApiError && e.status === 409) {
        setNoStock(true); // stok yok → alternatifler gösterilir
        const given = (e.data as { alternatives?: BusinessX[] } | undefined)?.alternatives;
        if (Array.isArray(given) && given.length > 0) setAlts(given);
        setHoldError(e.message);
      } else setHoldError(errorMessage(e, 'Ayırma yapılamadı'));
    } finally {
      setHoldBusy(false);
    }
  }

  if (!b) {
    if (loadError) {
      return (
        <StateView
          icon={loadError.offline ? '📡' : '⚠️'}
          title={loadError.offline ? 'İnternet bağlantısı yok' : 'İşletme yüklenemedi'}
          text={loadError.offline ? 'Bağlantını kontrol edip yeniden dene.' : loadError.text}
          action={{ label: 'Yeniden dene', onPress: () => setAttempt((n) => n + 1) }}
        />
      );
    }
    return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  }

  const meta = kindMeta(b);
  const diets = businessDietTags(b);
  const active = activeListings(b);
  const cancelled = cancelledListings(b);
  const soldOut = isSoldOut(b);
  const closed = isClosed(b);
  const unavailable = soldOut || closed;
  const used = b.everUsedUnits ?? b.stats.usedUnits;
  const beneficiary = isBeneficiary(user);

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={styles.head}>
        <KindIcon b={b} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.name}>{b.name}</Text>
          <Text style={styles.meta}>
            {meta.label} · {b.address}
          </Text>
        </View>
      </View>
      <View style={styles.headRow}>
        <StatusTag tag={tagOf(b)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${b.name} için yol tarifi`}
          onPress={() => openDirections(b)}
          style={styles.dirBtn}
        >
          <Text style={styles.dirText}>Yol tarifi</Text>
        </Pressable>
      </View>

      {diets.length > 0 && (
        <View style={styles.dietRow}>
          {diets.map((d) => (
            <View key={d} style={styles.diet}>
              <Text style={styles.dietText}>{dietLabel(d)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Canlı stok sayacı */}
      <Card style={styles.stockBox}>
        <View style={styles.live}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Canlı</Text>
        </View>
        <Text style={[styles.stock, unavailable && { color: Brand.muted }]} accessibilityLabel={`Şu an askıda ${unitsOf(b)} ${meta.unit}`}>
          {unitsOf(b)}
        </Text>
        <Text style={styles.meta}>{meta.unit} şu an askıda</Text>
        <Text style={styles.trans}>
          Bu işletmede bugüne kadar {used} {meta.unit} ulaştı
        </Text>
        <Text style={[styles.meta, { textAlign: 'center' }]}>{statsLine(b.stats)}</Text>
        <Text style={[styles.meta, { textAlign: 'center' }]}>{businessNowLine(b.stats)}</Text>
      </Card>

      {unavailable && (
        <StateView
          icon={closed ? '🌙' : '🧺'}
          title={closed ? 'Şu an kapalı' : 'Burada şu an askı yok'}
          text={
            closed
              ? `${nextOpenLine(b)}${beneficiary ? '' : '\nİşletme şu an kapalı; bıraktığın askı açılınca kullanılabilir.'}`
              : beneficiary
                ? nextOpenLine(b)
                : `${nextOpenLine(b)}\nBurada şu an askı yok — ilk bırakan sen ol.`
          }
        />
      )}

      {pickup && (
        <View style={styles.pickupBox}>
          <Text style={styles.meta}>{pickup.title} rezerve edildi</Text>
          <Text style={styles.pickupLabel}>Teslim kodun</Text>
          <Text style={styles.pickupCode} selectable>
            {pickup.code}
          </Text>
          <Text style={styles.meta}>Kasada bu kodu söyle.</Text>
          <Pressable onPress={() => router.push('/rezervasyonlarim')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <Text style={styles.linkText}>Rezervasyonlarım →</Text>
          </Pressable>
        </View>
      )}

      {/* İptal edilen ilanlar */}
      {cancelled.map((l) => (
        <View key={l.id} style={styles.cancelBox} accessibilityRole="alert">
          <Text style={styles.cancelTitle}>İptal edildi</Text>
          <Text style={styles.cancelText}>
            <Text style={{ textDecorationLine: 'line-through' }}>{l.title}</Text>
            {l.cancelReason ? ` · ${l.cancelReason}` : ''}
          </Text>
        </View>
      ))}

      {active.length > 0 && (
        <View style={styles.listBox}>
          {active.map((l) => {
            const msLeft = l.phase === 'DISCOUNT' && l.availableUntil ? new Date(l.availableUntil).getTime() - now : null;
            return (
              <View key={l.id} style={styles.listItem}>
                <View style={styles.listRowInner}>
                  <Text style={styles.listTitle}>{l.title}</Text>
                  <Text style={styles.meta}>
                    {l.quantity} adet{l.availableUntil ? ` · ${untilLabel(l.availableUntil)}` : ''}
                  </Text>
                </View>
                {(l.sizeInfo || (l.dietTags && l.dietTags.length > 0)) && (
                  <Text style={styles.meta}>
                    {[l.sizeInfo, ...(l.dietTags ?? []).map(dietLabel)].filter(Boolean).join(' · ')}
                  </Text>
                )}
                {l.phase === 'DISCOUNT' ? (
                  <View style={[styles.badge, styles.badgeDiscount]}>
                    <Text style={[styles.badgeText, { color: '#7A5700' }]}>
                      Son saat indirimli{l.discountPriceKurus != null ? ` · ${formatTRY(l.discountPriceKurus)}` : ''}
                      {msLeft !== null && msLeft > 0 ? ` · ${countdownLabel(msLeft)} kaldı` : ''}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.badge, styles.badgeFree]}>
                    <Text style={[styles.badgeText, { color: '#237A35' }]}>Ücretsiz askıda</Text>
                  </View>
                )}
                {l.phase === 'DISCOUNT' && (
                  <>
                    {reserving === l.id ? (
                      <View style={{ gap: 8, marginTop: 8 }}>
                        <Text style={styles.meta}>Kaç adet?</Text>
                        <View style={styles.row}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Pressable
                              key={n}
                              accessibilityRole="button"
                              accessibilityLabel={`${n} adet`}
                              onPress={() => setResQty(n)}
                              style={[styles.pillSm, resQty === n && styles.pillOn]}
                            >
                              <Text style={[styles.pillText, resQty === n && { color: '#fff' }]}>{n}</Text>
                            </Pressable>
                          ))}
                        </View>
                        <PrimaryButton
                          disabled={resBusy}
                          onPress={() => reserve(l)}
                          title={resBusy ? 'Gönderiliyor…' : `${formatTRY((l.discountPriceKurus ?? 0) * resQty)} öde ve rezerve et`}
                        />
                        <ErrorText>{resError}</ErrorText>
                      </View>
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${l.title} için rezerve et`}
                        onPress={() => {
                          if (!user) return router.push('/giris/kullanici');
                          setResQty(1);
                          setResError(null);
                          setReserving(l.id);
                        }}
                        style={styles.reserveBtn}
                      >
                        <Text style={styles.reserveText}>Rezerve et</Text>
                      </Pressable>
                    )}
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* Askıdan alma (ihtiyaç sahibi) ya da bağış */}
      {beneficiary ? (
        <View style={{ gap: 10, marginTop: 8 }}>
          <PrimaryButton
            title={holdBusy ? 'Ayrılıyor…' : 'Bu işletmede ayır'}
            disabled={holdBusy || unavailable}
            onPress={hold}
          />
          <Text style={styles.note}>30 dakikalığına senin için ayrılır; kasada 6 haneli kodu söylersin.</Text>
          <ErrorText>{holdError}</ErrorText>
        </View>
      ) : (
        <DonationSection b={b} token={token} />
      )}
      {beneficiary && !token && <Text style={styles.note}>Ayırmak için giriş yapmalısın.</Text>}
      {!beneficiary && holdError && <ErrorText>{holdError}</ErrorText>}

      {loadError && <Text style={styles.stale}>Güncel durum alınamadı ({loadError.text}); son bilinen bilgi gösteriliyor.</Text>}

      {needAlternatives && alts.length > 0 && (
        <View style={{ gap: 10, marginTop: 8 }}>
          <Text style={styles.section}>
            {cancelled.length > 0 ? 'İlan iptal edildi; yakındaki diğer seçenekler' : 'Yakındaki diğer seçenekler'}
          </Text>
          {alts.map((a) => (
            <BusinessCard key={a.id} b={a} onPress={() => router.push(`/nokta/${a.id}`)} />
          ))}
        </View>
      )}

      {user && (
        <Pressable onPress={() => router.push('/bagislarim')} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={styles.linkText}>{copy.track}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 10, paddingBottom: 48 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 24, fontWeight: '800', color: Brand.ink },
  meta: { fontSize: 14, color: Brand.muted },
  dirBtn: { minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 999, backgroundColor: Brand.ink },
  dirText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  dietRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  diet: { backgroundColor: '#E6F6EA', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  dietText: { color: '#237A35', fontWeight: '700', fontSize: 13 },
  stockBox: { alignItems: 'center', paddingVertical: 20, gap: 2 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end' },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Brand.leaf },
  liveText: { fontSize: 12, color: Brand.leaf, fontWeight: '700' },
  stock: { fontSize: 56, fontWeight: '800', color: Brand.leaf },
  trans: { fontSize: 14, fontWeight: '600', color: Brand.ink, marginTop: 8, textAlign: 'center' },
  cancelBox: { backgroundColor: '#FDE8E8', borderRadius: 14, padding: 14, gap: 2 },
  cancelTitle: { color: '#B42323', fontWeight: '800', fontSize: 15 },
  cancelText: { color: '#7a1d1d', fontSize: 14 },
  listBox: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', paddingHorizontal: 16 },
  listItem: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#ddd', gap: 6 },
  listRowInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  listTitle: { fontSize: 15, fontWeight: '600', color: Brand.ink, flexShrink: 1, paddingRight: 8 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeFree: { backgroundColor: '#E6F6EA' },
  badgeDiscount: { backgroundColor: '#FBEFC2' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  reserveBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', backgroundColor: Brand.primary, borderRadius: 999, paddingHorizontal: 18 },
  reserveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', gap: 10 },
  pillSm: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  pillOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  pillText: { fontSize: 17, fontWeight: '600', color: Brand.ink },
  pickupBox: { backgroundColor: '#fff', borderRadius: 20, padding: 20, alignItems: 'center', gap: 4, borderWidth: 2, borderColor: Brand.primary },
  pickupLabel: { fontSize: 14, fontWeight: '600', color: Brand.ink, marginTop: 4 },
  pickupCode: { fontSize: 44, fontWeight: '800', letterSpacing: 6, color: Brand.primary },
  linkText: { color: Brand.primary, fontWeight: '600', textAlign: 'center' },
  section: { fontSize: 17, fontWeight: '700', color: Brand.ink },
  note: { fontSize: 12, color: Brand.muted, textAlign: 'center' },
  stale: { fontSize: 12, color: '#B42323', textAlign: 'center' },
});
