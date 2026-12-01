import { router, type Href } from 'expo-router';

import { Button } from '@/components/form';
import { Group, ListRow } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { resetOnboarding } from '@/lib/onboarding';

/** Oturum açık değil: giriş çağrısı, Görünüm, karşılamayı tekrar göster. */
export function GuestAccount() {
  return (
    <>
      <Text style={{ fontSize: 15, color: Brand.muted }}>Oturum açık değil.</Text>
      <Button title="Giriş yap" onPress={() => router.replace('/giris')} />
      <Group>
        <ListRow label="Görünüm" href="/gorunum" />
        <ListRow
          label="Karşılamayı tekrar göster"
          onPress={async () => {
            await resetOnboarding();
            router.replace('/karsilama' as Href);
          }}
        />
      </Group>
    </>
  );
}
