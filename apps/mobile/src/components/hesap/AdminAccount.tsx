import { formatTRY } from '@askida/shared';

import { ErrorText } from '@/components/form';
import { Group, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import type { AdminStats } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

/** Yönetici: platform özeti + yönetim listeleri. */
export function AdminAccount({ token }: { token: string }) {
  const stats = useApiData<AdminStats>('/admin/stats', token);
  const s = stats.data;
  return (
    <>
      <StatGrid>
        <StatTile label="Aktif işletme" value={s ? String(s.businesses.active) : '—'} />
        <StatTile label="Bağışçı" value={s ? String(s.donors) : '—'} />
        <StatTile label="Bugün ulaşan" value={s ? String(s.todayUsed) : '—'} tone="good" />
        <StatTile label="Bekleyen başvuru" value={s ? String(s.businesses.pending) : '—'} tone={s && s.businesses.pending > 0 ? 'warn' : undefined} />
      </StatGrid>
      <ErrorText>{stats.error}</ErrorText>
      <Group>
        <ListRow label="Yönetim paneli" href="/admin" value={s ? formatTRY(s.monthDonatedKurus) + ' bu ay' : undefined} />
        <ListRow label="Onay bekleyen işletmeler" href="/admin/basvurular" badge={s?.businesses.pending} />
        <ListRow label="Kurumsal başvurular" href="/admin/kurumsal" badge={s?.pendingCorporate} />
        <ListRow label="İşletmeler" href="/admin/isletmeler" />
      </Group>
    </>
  );
}
