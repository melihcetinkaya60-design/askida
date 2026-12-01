import { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { router, Stack, useFocusEffect, type Href } from 'expo-router';

import { FormScreen } from '@/components/form';
import { DemoPanel } from '@/components/demo-panel';
import { AdminAccount } from '@/components/hesap/AdminAccount';
import { BeneficiaryAccount } from '@/components/hesap/BeneficiaryAccount';
import { CashierAccount } from '@/components/hesap/CashierAccount';
import { CorporateAccount } from '@/components/hesap/CorporateAccount';
import { DonorAccount } from '@/components/hesap/DonorAccount';
import { GuestAccount } from '@/components/hesap/GuestAccount';
import { OwnerAccount } from '@/components/hesap/OwnerAccount';
import { Text } from '@/components/themed-text';
import { Group, HesapHeader, ListRow } from '@/components/hesap/ui';
import { Brand } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

/** Hesabım: role göre ayrı bir hesap bileşeni gösterir. Genel ayarlar `ayarlar.tsx`'te. */
export default function Hesabim() {
  const { user, token, loading, refresh } = useAuth();

  // Ekran her odaklandığında onay durumunu (businessActive vb.) tazele.
  useFocusEffect(
    useCallback(() => {
      void refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]),
  );

  const settingsButton = (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ayarlar"
            hitSlop={8}
            onPress={() => router.push('/ayarlar' as Href)}
            style={styles.gear}
          >
            <Text style={styles.gearText}>⚙︎</Text>
          </Pressable>
        ),
      }}
    />
  );

  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  if (!user || !token) {
    return (
      <FormScreen>
        <GuestAccount />
        <DemoPanel />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      {settingsButton}
      <HesapHeader user={user} />
      {user.role === 'DONOR' && <DonorAccount token={token} />}
      {user.role === 'BENEFICIARY' && <BeneficiaryAccount token={token} />}
      {user.role === 'CORPORATE' && <CorporateAccount token={token} />}
      {user.role === 'BUSINESS_OWNER' && <OwnerAccount token={token} />}
      {user.role === 'CASHIER' && <CashierAccount token={token} />}
      {user.role === 'ADMIN' && <AdminAccount token={token} />}
      <Group>
        <ListRow label="Ayarlar" href="/ayarlar" />
      </Group>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  gear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  gearText: { fontSize: 24, color: Brand.primary },
});
