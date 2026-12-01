import type { DaySummary } from '@askida/shared';

import { ErrorText } from '@/components/form';
import { Group, InfoCard, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useApiData } from '@/lib/use-api';

export type PanelSummary = { business: { name: string; balanceUnits: number; district?: string | null } };

/** İşletme sahibi: işletme kartı + yönetim kısayolları. */
export function OwnerAccount({ token }: { token: string }) {
  const { user } = useAuth();
  const panel = useApiData<PanelSummary>('/panel/summary', token);
  const day = useApiData<DaySummary>('/panel/day-summary', token);
  const b = panel.data?.business;
  const active = user?.businessActive;
  const score = day.data?.responseScore ?? null;

  return (
    <>
      <InfoCard title={b?.name ?? 'İşletmem'}>
        <Text style={{ fontSize: 14, color: Brand.muted }}>
          {b?.district ? `${b.district} · ` : ''}
          {active ? 'Onaylı' : 'Onay bekliyor'}
        </Text>
        {!active ? <Text style={{ fontSize: 13, color: '#c2410c' }}>Başvurun incelendikten sonra haritada görünürsün.</Text> : null}
      </InfoCard>
      <StatGrid>
        <StatTile label="Askıda bakiye" value={b ? `${b.balanceUnits} adet` : '—'} />
        <StatTile label="Yanıt puanı" value={score === null ? '—' : `${Math.round(score)}`} tone="good" />
      </StatGrid>
      <ErrorText>{panel.error}</ErrorText>
      <Group>
        <ListRow label="İşletme modu" href="/isletme" />
        <ListRow label="İşletme bilgileri" href="/isletme/bilgiler" />
        <ListRow label="Kasiyerler" href="/isletme/kasiyerler" />
      </Group>
    </>
  );
}
