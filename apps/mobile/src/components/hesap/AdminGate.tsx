import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';

import { FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

/** Yalnızca yönetici (ADMIN) görebilir. */
export function AdminGate({ children }: { children: (token: string) => ReactNode }) {
  const { user, token, loading } = useAuth();
  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user || !token || user.role !== 'ADMIN') {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Bu bölüm yalnızca yönetici hesabına açık.</Text>
      </FormScreen>
    );
  }
  return <>{children(token)}</>;
}

/** İşletme/başvuru satırlarında ortak alt metin. */
export function bizMeta(b: { district?: string | null; address?: string | null; owner?: { name?: string | null; email?: string | null } | null }): string {
  return [b.district, b.address, b.owner?.name, b.owner?.email].filter(Boolean).join(' · ');
}
