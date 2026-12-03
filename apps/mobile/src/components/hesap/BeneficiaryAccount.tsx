import { router, type Href } from 'expo-router';
import type { QuotaResponse } from '@askida/shared';

import { Group, InfoCard, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { useApiData } from '@/lib/use-api';

/** İhtiyaç sahibi: günlük hak, aktif ayırma ve kasada gösterilecek kod. */
export function BeneficiaryAccount({ token }: { token: string }) {
  const quota = useApiData<QuotaResponse>('/me/quota', token);
  const q = quota.data;
  const hold = q?.activeHold ?? null;

  return (
    <>
      <StatGrid>
        <StatTile label="Kalan günlük hak" value={q ? `${q.remaining} / ${q.dailyLimit}` : '—'} tone="good" />
        <StatTile label="Bugün alınan" value={q ? String(q.usedToday) : '—'} />
      </StatGrid>

      {hold ? (
        <InfoCard title="Aktif ayırmanın var">
          <Text style={{ fontSize: 14, color: Brand.muted }}>{hold.businessName} · {hold.district}</Text>
          <Text
            accessibilityLabel={`Kasada söyleyeceğin kod ${hold.code.split('').join(' ')}`}
            style={{ fontSize: 34, fontWeight: '800', letterSpacing: 4, color: Brand.primary }}
            selectable
          >
            {hold.code}
          </Text>
        </InfoCard>
      ) : (
        <InfoCard>
          <Text style={{ fontSize: 15, color: Brand.muted }}>Şu an aktif bir ayırman yok. Yakındaki açık askılara bakabilirsin.</Text>
        </InfoCard>
      )}

      <Group>
        <ListRow
          label="Kasada göstereceğim kod / QR kart"
          onPress={() => router.push((hold ? { pathname: '/qr-kart', params: { code: hold.code } } : '/qr-kart') as unknown as Href)}
        />
        <ListRow label="En yakın açık askılar" href="/noktalar?filtre=acik" />
      </Group>
    </>
  );
}
