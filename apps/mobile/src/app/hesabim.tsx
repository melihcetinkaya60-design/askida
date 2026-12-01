import { useCallback } from 'react';
import { ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { FormScreen } from '@/components/form';
import { DemoPanel } from '@/components/demo-panel';
import { AdminAccount } from '@/components/hesap/AdminAccount';
import { BeneficiaryAccount } from '@/components/hesap/BeneficiaryAccount';
import { CashierAccount } from '@/components/hesap/CashierAccount';
import { CorporateAccount } from '@/components/hesap/CorporateAccount';
import { DonorAccount } from '@/components/hesap/DonorAccount';
import { GuestAccount } from '@/components/hesap/GuestAccount';
import { OwnerAccount } from '@/components/hesap/OwnerAccount';
import { HesapHeader } from '@/components/hesap/ui';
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
      <HesapHeader user={user} />
      {user.role === 'DONOR' && <DonorAccount token={token} />}
      {user.role === 'BENEFICIARY' && <BeneficiaryAccount token={token} />}
      {user.role === 'CORPORATE' && <CorporateAccount token={token} />}
      {user.role === 'BUSINESS_OWNER' && <OwnerAccount token={token} />}
      {user.role === 'CASHIER' && <CashierAccount token={token} />}
      {user.role === 'ADMIN' && <AdminAccount token={token} />}
    </FormScreen>
  );
}
