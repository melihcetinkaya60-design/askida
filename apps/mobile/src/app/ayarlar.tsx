import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';

import { DemoPanel } from '@/components/demo-panel';
import { FormScreen } from '@/components/form';
import { DeleteAccountPanel } from '@/components/hesap/DeleteAccount';
import { Group, ListRow } from '@/components/hesap/ui';
import { useAuth } from '@/lib/auth';
import type { LoginMethods } from '@/lib/hesap-types';
import { resetOnboarding } from '@/lib/onboarding';
import { useApiData } from '@/lib/use-api';

/** Ayarlar: 7 bölüm, iOS tarzı gruplanmış liste. */
export default function Ayarlar() {
  const { user, token, signOut } = useAuth();
  const [delOpen, setDelOpen] = useState(false);
  const methods = useApiData<LoginMethods>(user ? '/me/login-methods' : null, token);
  const m = methods.data;
  const yn = (v: boolean | undefined) => (m ? (v ? 'Bağlı' : 'Bağlı değil') : '—');
  const isBusiness = user?.role === 'BUSINESS_OWNER' || user?.role === 'CASHIER';

  const clearCache = async () => {
    try {
      await Image.clearDiskCache();
      await Image.clearMemoryCache();
      Alert.alert('Önbellek temizlendi', 'Görsel önbelleği silindi. Ayarların ve oturumun korundu.');
    } catch {
      Alert.alert('Temizlenemedi', 'Önbellek şu an temizlenemedi.');
    }
  };

  return (
    <FormScreen>
      {user && (
        <Group title="Hesap">
          <ListRow label="Profil" value={user.name} href="/ayarlar/profil" />
          {m?.password ? <ListRow label="Şifre değiştir" href="/ayarlar/sifre" /> : null}
          <ListRow label="Güvenlik" href="/ayarlar/guvenlik" />
          <ListRow label="E-posta" value={yn(m?.email)} />
          <ListRow label="Telefon" value={yn(m?.phone)} />
          <ListRow label="Apple" value={yn(m?.apple)} />
          <ListRow label="Google" value={yn(m?.google)} />
        </Group>
      )}

      {user && (
        <Group title="Bildirimler">
          <ListRow label="Bildirim ayarları" href="/bildirim-ayarlari" />
        </Group>
      )}

      <Group title="Görünüm">
        <ListRow label="Yazı boyutu, kontrast, sade mod" href="/gorunum" />
      </Group>

      <Group title="Gizlilik ve izinler">
        <ListRow label="İzinler, hikâye paylaşımı, verilerim" href="/ayarlar/gizlilik" />
      </Group>

      <Group title="Uygulama">
        <ListRow
          label="Karşılamayı tekrar göster"
          onPress={async () => {
            await resetOnboarding();
            router.replace('/karsilama');
          }}
        />
        <ListRow label="Önbelleği temizle" onPress={clearCache} />
      </Group>
      <DemoPanel />

      <Group title="Hakkında">
        <ListRow label="Sürüm, yasal metinler, destek" href="/ayarlar/hakkinda" />
      </Group>

      {user && (
        <Group title="Oturum">
          <ListRow
            label="Çıkış yap"
            onPress={async () => {
              await signOut();
              router.replace('/');
            }}
          />
          <ListRow label="Hesabımı sil" danger onPress={() => setDelOpen((v) => !v)} />
        </Group>
      )}
      {user && delOpen && <DeleteAccountPanel isBusiness={!!isBusiness} />}
    </FormScreen>
  );
}
