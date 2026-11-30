import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { BusinessCard } from '@/components/business-card';
import { PrimaryButton, StateView } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { cancelHold, errorMessage, getAlternatives, getBusiness, getQuota } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { openDirections } from '@/lib/business-ui';
import { countdownLabel, useNow } from '@/lib/server-time';
import type { BusinessX, Hold } from '@/lib/types-demo';

/** Tam ekran ayırma: kalan süre + kasada söylenecek 6 haneli kod + Vazgeç. */
export default function Ayirma() {
  const { token } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [hold, setHold] = useState<Hold | null>(null);
  const [lastBusinessId, setLastBusinessId] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [biz, setBiz] = useState<BusinessX | null>(null);
  const [alts, setAlts] = useState<BusinessX[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hadHold = useRef(false);
  const now = useNow(1000, hold !== null);

  // Ayırmayı yokla: işletme iptal ettiyse ya da süre dolduysa sunucudan düşer.
  useEffect(() => {
    if (!token) return;
    let alive = true;
    const load = () =>
      getQuota(token)
        .then((q) => {
          if (!alive) return;
          setError(null);
          setLoaded(true);
          if (q.activeHold) {
            hadHold.current = true;
            setHold(q.activeHold);
            setLastBusinessId(q.activeHold.businessId);
            setEnded(false);
          } else {
            setHold(null);
            setEnded(hadHold.current);
          }
        })
        .catch((e) => {
          if (!alive) return;
          setLoaded(true);
          setError(errorMessage(e));
        });
    void load();
    const t = setInterval(load, 10_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [token]);

  useEffect(() => {
    if (!lastBusinessId) return;
    let alive = true;
    getBusiness(lastBusinessId)
      .then((b) => alive && setBiz(b))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [lastBusinessId]);

  useEffect(() => {
    if (!ended || !lastBusinessId) return;
    let alive = true;
    getAlternatives(lastBusinessId)
      .then((a) => alive && setAlts(a))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [ended, lastBusinessId]);

  if (!token) {
    return <StateView icon="🔒" title="Giriş yapman gerekiyor" action={{ label: 'Giriş yap', onPress: () => router.replace('/giris') }} />;
  }
  if (!loaded) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  if (!hold) {
    if (error) {
      return (
        <StateView
          icon={error.startsWith('İnternet') ? '📡' : '⚠️'}
          title={error.startsWith('İnternet') ? 'İnternet bağlantısı yok' : 'Ayırma yüklenemedi'}
          text={error.startsWith('İnternet') ? 'Bağlantını kontrol edip yeniden dene.' : error}
          action={{ label: 'Ana sayfaya dön', onPress: () => router.replace('/') }}
        />
      );
    }
    return (
      <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
        <StateView
          icon={ended ? '⏱️' : '🧺'}
          title={ended ? 'Ayırman sona erdi' : 'Aktif bir ayırman yok'}
          text={
            ended
              ? 'Süre dolmuş ya da işletme iptal etmiş olabilir. Hakkın duruyorsa yakındaki başka bir yerden yeniden ayırabilirsin.'
              : 'Bir işletme seçip "Bu işletmede ayır"a dokunarak 30 dakikalığına ürün ayırtabilirsin.'
          }
          action={{ label: 'Ana sayfaya dön', onPress: () => router.replace('/') }}
        />
        {ended && alts.length > 0 && <Text style={styles.altTitle}>Yakındaki diğer seçenekler</Text>}
        {ended && alts.map((a) => <BusinessCard key={a.id} b={a} />)}
      </ScrollView>
    );
  }

  const msLeft = new Date(hold.expiresAt).getTime() - now;
  const expired = msLeft <= 0;
  const code = hold.code.length === 6 ? `${hold.code.slice(0, 3)} ${hold.code.slice(3)}` : hold.code;
  const name = hold.businessName ?? biz?.name ?? 'işletme';

  function giveUp() {
    Alert.alert('Ayırmadan vazgeçilsin mi?', 'Ürün başkasına açılır; bugünkü hakkın geri verilip verilmeyeceği işletmeye göre değişir.', [
      { text: 'Hayır', style: 'cancel' },
      {
        text: 'Vazgeç',
        style: 'destructive',
        onPress: async () => {
          if (!token || !hold) return;
          setBusy(true);
          try {
            await cancelHold(token, hold.id);
            router.replace('/');
          } catch (e) {
            setError(errorMessage(e, 'Vazgeçilemedi'));
            setBusy(false);
          }
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap} style={{ backgroundColor: Brand.primary }}>
      <Text style={styles.title}>{expired ? 'Süre doldu' : 'Senin için 30 dk ayrıldı'}</Text>
      <Text style={styles.biz}>{name}</Text>

      <View style={styles.codeBox} accessibilityLabel={`Kasada söyleyeceğin kod ${hold.code.split('').join(' ')}`}>
        <Text style={styles.codeLabel}>Kasada bu kodu söyle</Text>
        <Text style={styles.code} selectable>
          {code}
        </Text>
      </View>

      <Text style={styles.count} accessibilityLiveRegion="polite">
        {expired ? '00:00' : countdownLabel(msLeft)}
      </Text>
      <Text style={styles.countLabel}>{expired ? 'Bu ayırma artık geçerli değil' : 'kaldı'}</Text>

      {error && <Text style={styles.err}>{error}</Text>}

      <View style={{ gap: 10, marginTop: 16 }}>
        {biz && <PrimaryButton title="Yol tarifi" variant="outline" onPress={() => openDirections(biz)} />}
        {expired ? (
          <PrimaryButton title="Ana sayfaya dön" variant="outline" onPress={() => router.replace('/')} />
        ) : (
          <PrimaryButton title="Vazgeç" variant="danger" disabled={busy} onPress={giveUp} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 24, paddingTop: 40, gap: 10, alignItems: 'stretch', flexGrow: 1 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' },
  biz: { color: '#fff', fontSize: 18, textAlign: 'center', opacity: 0.95 },
  codeBox: { backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', gap: 6, marginTop: 16 },
  codeLabel: { fontSize: 15, color: Brand.muted, fontWeight: '600' },
  code: { fontSize: 52, fontWeight: '800', letterSpacing: 6, color: Brand.primary },
  count: { color: '#fff', fontSize: 44, fontWeight: '800', textAlign: 'center', marginTop: 16, fontVariant: ['tabular-nums'] },
  countLabel: { color: '#fff', fontSize: 15, textAlign: 'center', opacity: 0.9 },
  err: { color: '#fff', backgroundColor: 'rgba(0,0,0,0.25)', padding: 10, borderRadius: 10, textAlign: 'center' },
  altTitle: { fontSize: 16, fontWeight: '700', color: Brand.ink, marginTop: 8 },
});
