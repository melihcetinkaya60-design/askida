import { useState } from 'react';
import { Share } from 'react-native';
import { formatTRY, type MonthlyReport } from '@askida/shared';

import { Button, ErrorText } from '@/components/form';
import { Group, InfoCard, ListRow, StatGrid, StatTile } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { useApiData } from '@/lib/use-api';

const thisMonth = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }).slice(0, 7);

function monthTitle(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return y && m ? new Date(y, m - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : ym;
}

/** Kurumsal: şirket özeti, aylık etki raporu ve paylaşım. */
export function CorporateAccount({ token }: { token: string }) {
  const [month] = useState(thisMonth);
  const report = useApiData<MonthlyReport>(`/me/report?month=${month}`, token);
  const r = report.data;

  const share = () => {
    if (!r) return;
    const where = r.districts.length ? ` ${r.districts.join(', ')} bölgesinde` : '';
    void Share.share({
      message: `${monthTitle(r.month)} ayında Askıda ile ${r.donatedUnits} adet ${copy.countRow.includes('Askı') ? 'askı' : 'bağış'} bıraktık, ${r.usedUnits} tanesi${where} ihtiyacı olanlara ulaştı. askida.app`,
    });
  };

  return (
    <>
      <StatGrid>
        <StatTile label="Bu ay (adet)" value={r ? String(r.donatedUnits) : '—'} />
        <StatTile label="Ulaşan" value={r ? String(r.usedUnits) : '—'} tone="good" />
        <StatTile label="Harcama" value={r ? formatTRY(r.amountKurus) : '—'} />
      </StatGrid>
      <ErrorText>{report.error}</ErrorText>

      <InfoCard title={`${monthTitle(month)} etki raporu`}>
        {r && r.businesses.length > 0 ? (
          r.businesses.slice(0, 5).map((b) => (
            <Text key={`${b.name}-${b.district}`} style={{ fontSize: 14, color: Brand.muted }}>
              {b.name} · {b.district} · {b.units} adet
            </Text>
          ))
        ) : (
          <Text style={{ fontSize: 14, color: Brand.muted }}>Bu ay için henüz kayıt yok.</Text>
        )}
      </InfoCard>
      <Button title="Raporu paylaş" onPress={share} disabled={!r} />

      <Group>
        <ListRow label={copy.myDonations} href="/bagislarim" />
        <ListRow label="Gönüllülük sertifikası" href="/sertifika" />
        <ListRow label="Bildirimler" href="/bildirimler" />
      </Group>
    </>
  );
}
