import type { DaySummary } from '@askida/shared';

import { ErrorText } from '@/components/form';
import { Group, InfoCard, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import type { PanelSummary } from '@/components/hesap/OwnerAccount';
import { useApiData } from '@/lib/use-api';

/** Kasiyer: işletme adı, İşletme modu, bugünkü özet. Düzenleme yetkisi yok. */
export function CashierAccount({ token }: { token: string }) {
  const panel = useApiData<PanelSummary>('/panel/summary', token);
  const day = useApiData<DaySummary>('/panel/day-summary', token);
  const d = day.data;

  return (
    <>
      <InfoCard title={panel.data?.business.name ?? 'İşletme'}>
        <Text style={{ fontSize: 14, color: Brand.muted }}>Kasiyer olarak giriş yaptın. İşletme bilgilerini yalnızca işletme sahibi düzenleyebilir.</Text>
      </InfoCard>
      <StatGrid>
        <StatTile label="Bugün düşülen" value={d ? String(d.redeemedCount) : '—'} tone="good" />
        <StatTile label="Askıda bakiye" value={panel.data ? `${panel.data.business.balanceUnits}` : '—'} />
      </StatGrid>
      <ErrorText>{panel.error}</ErrorText>
      <Group>
        <ListRow label="İşletme modu" href="/isletme" />
      </Group>
    </>
  );
}
