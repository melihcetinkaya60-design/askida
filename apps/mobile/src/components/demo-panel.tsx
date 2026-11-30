import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';

import { Brand } from '@/constants/theme';
import { demoLogin, errorMessage, getDemoClock, getDemoRoles, setDemoClock } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { serverNow, setServerOffsetMinutes, useNow } from '@/lib/server-time';
import type { DemoRoleInfo, DemoRoleKey } from '@/lib/types-demo';
import { ErrorText } from '@/components/form';
import { resetOnboarding } from '@/lib/onboarding';

const MAX_OFFSET = 60 * 24 * 7; // sunucu sınırı

const STEPS = [
  { label: '+30 dk', delta: 30 },
  { label: '+1 sa', delta: 60 },
  { label: '+3 sa', delta: 180 },
] as const;

const timeLabel = (ms: number) =>
  new Date(ms).toLocaleString('tr-TR', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

/**
 * Demo bölümü: yalnızca GET /demo/roles 200 dönerse görünür (DEMO_MODE kapalıyken 404 → hiçbir şey çizilmez).
 * Rol seçimi tek dokunuşla POST /demo/login → signIn; saat düğmeleri sunucunun "şimdi"sini ileri alır.
 */
export function DemoPanel() {
  const { user, signIn } = useAuth();
  const [roles, setRoles] = useState<DemoRoleInfo[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useNow(15_000, roles !== null); // dakikada bir saati tazelemek için yeniden çizdirir

  useEffect(() => {
    let alive = true;
    getDemoRoles()
      .then((r) => {
        if (alive) setRoles(r);
      })
      .catch(() => {}); // 404 / ağ yok → panel hiç görünmez
    getDemoClock()
      .then((c) => {
        setServerOffsetMinutes(c.offsetMinutes);
        if (alive) setOffset(c.offsetMinutes);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (!roles || roles.length === 0) return null;

  async function pick(role: DemoRoleKey) {
    setBusy(role);
    setError(null);
    try {
      const r = await demoLogin(role);
      if (r.token && r.user) {
        await signIn({ token: r.token, user: r.user });
        router.replace('/');
      } else if (r.beneficiaryCode) {
        // Ayşe teyze: hesap yok; oturumsuz "QR kartım" ekranı.
        router.push({ pathname: '/qr-kart', params: { code: r.beneficiaryCode } } as unknown as Href);
      }
    } catch (e) {
      setError(errorMessage(e, 'Demo girişi yapılamadı'));
    } finally {
      setBusy(null);
    }
  }

  async function shift(delta: number | 'reset') {
    setBusy('clock');
    setError(null);
    try {
      const c = await setDemoClock(delta === 'reset' ? 0 : Math.min(offset + delta, MAX_OFFSET));
      setServerOffsetMinutes(c.offsetMinutes);
      setOffset(c.offsetMinutes);
    } catch (e) {
      setError(errorMessage(e, 'Saat değiştirilemedi'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Demo</Text>
      <Text style={styles.sub}>Roller arasında tek dokunuşla geç. Hesapların şifresi yoktur.</Text>
      {roles.map((r) => {
        const active = !!user && user.name === r.name;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="button"
            accessibilityLabel={`${r.name} olarak giriş yap`}
            accessibilityState={{ selected: active, busy: busy === r.key }}
            disabled={busy !== null}
            onPress={() => pick(r.key)}
            style={[styles.role, active && styles.roleOn]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.roleName}>{r.name}</Text>
              <Text style={styles.roleDesc}>{r.description}</Text>
            </View>
            {busy === r.key ? <ActivityIndicator color={Brand.primary} /> : <Text style={styles.go}>{active ? '✓' : 'Geç'}</Text>}
          </Pressable>
        );
      })}

      <Text style={[styles.title, { marginTop: 8 }]}>Demo saati</Text>
      <Text style={styles.clock}>
        {timeLabel(serverNow())}
        {offset ? `  (+${offset} dk)` : ''}
      </Text>
      <View style={styles.clockRow}>
        {STEPS.map((s) => (
          <Pressable
            key={s.label}
            accessibilityRole="button"
            accessibilityLabel={`Demo saatini ${s.label} ileri al`}
            disabled={busy !== null}
            onPress={() => shift(s.delta)}
            style={styles.clockBtn}
          >
            <Text style={styles.clockBtnText}>{s.label}</Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Demo saatini sıfırla"
          disabled={busy !== null}
          onPress={() => shift('reset')}
          style={[styles.clockBtn, { borderColor: '#f0b4b4' }]}
        >
          <Text style={[styles.clockBtnText, { color: '#c92a2a' }]}>Sıfırla</Text>
        </Pressable>
      </View>
      <ErrorText>{error}</ErrorText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Karşılamayı tekrar göster"
        onPress={async () => {
          await resetOnboarding();
          router.replace('/karsilama' as Href);
        }}
        style={{ minHeight: 44, justifyContent: 'center' }}
      >
        <Text style={{ color: Brand.primary, fontWeight: '600' }}>Karşılamayı tekrar göster</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#FFF7ED', borderRadius: 16, borderWidth: 1, borderColor: '#FDD9B5', padding: 16, gap: 8 },
  title: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  sub: { fontSize: 13, color: Brand.muted },
  role: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee', paddingHorizontal: 14, paddingVertical: 8 },
  roleOn: { borderColor: Brand.primary },
  roleName: { fontSize: 15, fontWeight: '700', color: Brand.ink },
  roleDesc: { fontSize: 12, color: Brand.muted },
  go: { color: Brand.primary, fontWeight: '700', fontSize: 14 },
  clock: { fontSize: 15, color: Brand.ink, fontWeight: '600' },
  clockRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  clockBtn: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  clockBtnText: { fontSize: 14, fontWeight: '700', color: Brand.ink },
});
