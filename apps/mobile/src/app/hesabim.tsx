import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect, type Href } from 'expo-router';
import type { NotificationsResponse, Role } from '@askida/shared';

import { Button, ErrorText, FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { resetOnboarding } from '@/lib/onboarding';
import { DemoPanel } from '@/components/demo-panel';

const ROLE_LABELS = (): Record<Role | 'BENEFICIARY' | 'CORPORATE', string> => ({
  BENEFICIARY: 'İhtiyaç sahibi',
  CORPORATE: 'Kurumsal',
  DONOR: copy.donorRole,
  BUSINESS_OWNER: 'İşletme sahibi',
  CASHIER: 'Kasiyer',
  ADMIN: 'Yönetici',
});

type PanelSummary = { business: { name: string; balanceUnits: number } };

export default function Hesabim() {
  const { user, token, loading, signOut, refresh } = useAuth();
  const [panel, setPanel] = useState<PanelSummary | null>(null);
  const [donationCount, setDonationCount] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  const [delText, setDelText] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);

  const isBusiness = user?.role === 'BUSINESS_OWNER' || user?.role === 'CASHIER';
  const isDonor = user?.role === 'DONOR';

  // Ekran her odaklandığında onay durumunu ve verileri tazele.
  useFocusEffect(
    useCallback(() => {
      if (!token || !user) return;
      let alive = true;
      void refresh();
      if (isBusiness) {
        api<PanelSummary>('/panel/summary', {}, token)
          .then((p) => alive && (setPanel(p), setNote(null)))
          // Onay bekleyen işletmede panel henüz kapalı olabilir; hata değil, bilgi olarak göster.
          .catch((e) => alive && setNote(e instanceof Error ? e.message : null));
      } else if (isDonor) {
        api<{ items: unknown[]; totalUnits: number }>('/me/donations', {}, token)
          .then((d) => alive && setDonationCount(d.items.length))
          .catch((e) => alive && setNote(e instanceof Error ? e.message : null));
        api<NotificationsResponse>('/me/notifications', {}, token)
          .then((n) => alive && setUnread(n.unread))
          .catch(() => {});
      }
      return () => {
        alive = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, user?.id, isBusiness, isDonor]),
  );

  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user) {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Oturum açık değil.</Text>
        <Button title="Giriş yap" onPress={() => router.replace('/giris')} />
        <View style={styles.card}>
          <NavRow label="Görünüm" href="/gorunum" />
          <ReplayRow />
        </View>
        <DemoPanel />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <Text style={formStyles.title}>{user.name}</Text>
      <View style={styles.card}>
        {user.email && <Row k="E-posta" v={user.email} />}
        {user.phone && <Row k="Telefon" v={user.phone} />}
        <Row k="Rol" v={ROLE_LABELS()[user.role as keyof ReturnType<typeof ROLE_LABELS>] ?? user.role} />
        {isDonor && donationCount !== null && <Row k={copy.countRow} v={String(donationCount)} />}
      </View>

      {isDonor && (
        <View style={styles.card}>
          <NavRow label={copy.myDonations} href="/bagislarim" />
          <NavRow label="Bildirimler" href="/bildirimler" badge={unread} />
          <NavRow label="Rezervasyonlarım" href="/rezervasyonlarim" />
          <NavRow label="Gönüllülük sertifikası" href="/sertifika" />
          <NavRow label="Rozetlerim" href="/rozetlerim" />
          <NavRow label="Bildirim ayarları" href="/bildirim-ayarlari" />
        </View>
      )}

      {isBusiness && (
        <View style={styles.card}>
          <NavRow label="İşletme modu" href="/isletme" />
        </View>
      )}

      <View style={styles.card}>
        <NavRow label="Görünüm (yazı boyutu, kontrast, sade mod)" href="/gorunum" />
        <ReplayRow />
      </View>

      {isBusiness && (
        <View style={styles.card}>
          <Row k="İşletme" v={panel?.business.name ?? '—'} />
          <Row k="Durum" v={user.businessActive ? 'Aktif' : 'Onay bekliyor'} />
          {panel && <Row k="Askıda bakiye" v={`${panel.business.balanceUnits} adet`} />}
          <Text style={formStyles.text}>Askıdan düşme ve ürün ekleme için web panelini kullanın.</Text>
        </View>
      )}
      {note && <Text style={formStyles.text}>{note}</Text>}

      <DemoPanel />

      <Button
        title="Çıkış yap"
        variant="dark"
        onPress={async () => {
          await signOut();
          router.back();
        }}
      />

      <Pressable accessibilityRole="button" accessibilityLabel="Hesabımı sil" onPress={() => { setDelOpen((v) => !v); setDelText(''); setDelError(null); }}>
        <Text style={styles.danger}>Hesabımı sil</Text>
      </Pressable>
      {delOpen && (
        <View style={[styles.card, { borderColor: '#f3c4c4' }]}>
          <Text style={formStyles.text}>
            {isBusiness
              ? 'İşletme hesapları destek üzerinden silinir: destek@askida.app'
              : 'Kişisel bilgilerin ve bildirimlerin silinir, sertifikaların iptal edilir. Satın alma kayıtları muhasebe gereği kimliksiz saklanır. Bu işlem geri alınamaz. Onaylamak için aşağıya SİL yaz.'}
          </Text>
          {!isBusiness && (
            <>
              <TextInput
                value={delText}
                onChangeText={setDelText}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder="SİL"
                accessibilityLabel="Silme onayı"
                style={styles.input}
              />
              <ErrorText>{delError}</ErrorText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Hesabı kalıcı olarak sil"
                disabled={delText !== 'SİL' || delBusy}
                onPress={() =>
                  Alert.alert('Hesabın silinsin mi?', 'Bu işlem geri alınamaz.', [
                    { text: 'Vazgeç', style: 'cancel' },
                    {
                      text: 'Hesabı sil',
                      style: 'destructive',
                      onPress: async () => {
                        setDelBusy(true);
                        setDelError(null);
                        try {
                          await api('/me', { method: 'DELETE', body: JSON.stringify({ confirm: 'SİL' }) }, token);
                          await signOut();
                          router.back();
                        } catch (e) {
                          setDelError(e instanceof Error ? e.message : 'Hesap silinemedi');
                          setDelBusy(false);
                        }
                      },
                    },
                  ])
                }
                style={[styles.delBtn, (delText !== 'SİL' || delBusy) && { opacity: 0.5 }]}
              >
                {delBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.delText}>Hesabı kalıcı olarak sil</Text>}
              </Pressable>
            </>
          )}
        </View>
      )}
    </FormScreen>
  );
}

function NavRow({ label, href, badge }: { label: string; href: string; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push(href as Href)} style={[styles.row, styles.navRow]}>
      <Text style={styles.nav}>
        {label}
        {badge ? `  (${badge})` : ''}
      </Text>
      <Text style={styles.nav}>→</Text>
    </Pressable>
  );
}

function ReplayRow() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Karşılamayı tekrar göster"
      onPress={async () => {
        await resetOnboarding();
        router.replace('/karsilama' as Href);
      }}
      style={[styles.row, styles.navRow]}
    >
      <Text style={styles.nav}>Karşılamayı tekrar göster</Text>
      <Text style={styles.nav}>→</Text>
    </Pressable>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  navRow: { minHeight: 44, alignItems: 'center' },
  nav: { color: Brand.primary, fontSize: 15, fontWeight: '600', paddingVertical: 4 },
  danger: { color: '#c62828', fontSize: 15, fontWeight: '600', textAlign: 'center', paddingVertical: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, color: Brand.ink },
  delBtn: { backgroundColor: '#c62828', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  delText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  k: { color: Brand.muted, fontSize: 14 },
  v: { color: Brand.ink, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
