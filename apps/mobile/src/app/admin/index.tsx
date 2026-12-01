import { Stack } from 'expo-router';
import { formatTRY } from '@askida/shared';

import { ErrorText, FormScreen } from '@/components/form';
import { AdminGate } from '@/components/hesap/AdminGate';
import { Group, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import type { AdminStats } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

export default function AdminAna() {
  return (
    <>
      <Stack.Screen options={{ title: 'Yönetim' }} />
      <AdminGate>{(token) => <Ana token={token} />}</AdminGate>
    </>
  );
}

function Ana({ token }: { token: string }) {
  const { data: s, error } = useApiData<AdminStats>('/admin/stats', token);
  return (
    <FormScreen>
      <StatGrid>
        <StatTile label="Aktif işletme" value={s ? String(s.businesses.active) : '—'} />
        <StatTile label="Bekleyen başvuru" value={s ? String(s.businesses.pending) : '—'} tone={s && s.businesses.pending > 0 ? 'warn' : undefined} />
        <StatTile label="Bağışçı" value={s ? String(s.donors) : '—'} />
        <StatTile label="Bugün ulaşan" value={s ? String(s.todayUsed) : '—'} tone="good" />
        <StatTile label="Bu ay tutar" value={s ? formatTRY(s.monthDonatedKurus) : '—'} />
        <StatTile label="Kurumsal başvuru" value={s ? String(s.pendingCorporate) : '—'} />
      </StatGrid>
      <ErrorText>{error}</ErrorText>
      <Group>
        <ListRow label="Onay bekleyen işletmeler" href="/admin/basvurular" badge={s?.businesses.pending} />
        <ListRow label="İşletmeler" href="/admin/isletmeler" />
        <ListRow label="Kurumsal başvurular" href="/admin/kurumsal" badge={s?.pendingCorporate} />
      </Group>
    </FormScreen>
  );
}
