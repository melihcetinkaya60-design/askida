import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import type { NotificationsResponse, Role } from '@askida/shared';

import { Button, FormScreen, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const ROLE_LABELS: Record<Role, string> = {
  DONOR: 'Bağışçı',
  BUSINESS_OWNER: 'İşletme sahibi',
  CASHIER: 'Kasiyer',
  ADMIN: 'Yönetici',
};

type PanelSummary = { business: { name: string; balanceUnits: number } };

export default function Hesabim() {
  const { user, token, loading, signOut, refresh } = useAuth();
  const [panel, setPanel] = useState<PanelSummary | null>(null);
  const [donationCount, setDonationCount] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);
  const [note, setNote] = useState<string | null>(null);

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
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <Text style={formStyles.title}>{user.name}</Text>
      <View style={styles.card}>
        {user.email && <Row k="E-posta" v={user.email} />}
        {user.phone && <Row k="Telefon" v={user.phone} />}
        <Row k="Rol" v={ROLE_LABELS[user.role]} />
        {isDonor && donationCount !== null && <Row k="Bağış sayısı" v={String(donationCount)} />}
      </View>

      {isDonor && (
        <View style={styles.card}>
          <NavRow label="Bağışlarım" href="/bagislarim" />
          <NavRow label="Bildirimler" href="/bildirimler" badge={unread} />
          <NavRow label="Rezervasyonlarım" href="/rezervasyonlarim" />
          <NavRow label="Gönüllülük sertifikası" href="/sertifika" />
        </View>
      )}

      {isBusiness && (
        <View style={styles.card}>
          <Row k="İşletme" v={panel?.business.name ?? '—'} />
          <Row k="Durum" v={user.businessActive ? 'Aktif' : 'Onay bekliyor'} />
          {panel && <Row k="Askıda bakiye" v={`${panel.business.balanceUnits} adet`} />}
          <Text style={formStyles.text}>Askıdan düşme ve ürün ekleme için web panelini kullanın.</Text>
        </View>
      )}
      {note && <Text style={formStyles.text}>{note}</Text>}

      <Button
        title="Çıkış yap"
        variant="dark"
        onPress={async () => {
          await signOut();
          router.back();
        }}
      />
    </FormScreen>
  );
}

function NavRow({ label, href, badge }: { label: string; href: '/bagislarim' | '/bildirimler' | '/rezervasyonlarim' | '/sertifika'; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push(href)} style={styles.row}>
      <Text style={styles.nav}>
        {label}
        {badge ? `  (${badge})` : ''}
      </Text>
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
  nav: { color: Brand.primary, fontSize: 15, fontWeight: '600', paddingVertical: 4 },
  k: { color: Brand.muted, fontSize: 14 },
  v: { color: Brand.ink, fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
