import type { ImpactSummary, NotificationsResponse } from '@askida/shared';

import { Group, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import { ErrorText } from '@/components/form';
import { copy } from '@/constants/copy';
import { useApiData } from '@/lib/use-api';

/** Bağışçı: özet kartı + kısayollar. */
export function DonorAccount({ token }: { token: string }) {
  const donations = useApiData<{ items: { usedUnits: number }[]; totalUnits: number }>('/me/donations', token);
  const impact = useApiData<ImpactSummary>('/me/impact-summary', token);
  const notes = useApiData<NotificationsResponse>('/me/notifications', token);

  const reached = donations.data?.items.reduce((s, d) => s + d.usedUnits, 0);
  const dash = (n: number | undefined | null) => (n === undefined || n === null ? '—' : String(n));

  return (
    <>
      <StatGrid>
        <StatTile label="Toplam adet" value={dash(donations.data?.totalUnits)} />
        <StatTile label="Ulaşan" value={dash(reached)} tone="good" />
        <StatTile label="Bu ay ulaşan" value={dash(impact.data?.thisMonthUsed)} />
      </StatGrid>
      <ErrorText>{donations.error}</ErrorText>
      <Group>
        <ListRow label={copy.myDonations} href="/bagislarim" />
        <ListRow label="Rozetlerim" href="/rozetlerim" />
        <ListRow label="Gönüllülük sertifikası" href="/sertifika" />
        <ListRow label="Rezervasyonlarım" href="/rezervasyonlarim" />
        <ListRow label="Bildirimler" href="/bildirimler" badge={notes.data?.unread} />
      </Group>
    </>
  );
}
