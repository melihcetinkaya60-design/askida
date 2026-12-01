import { Linking } from 'react-native';
import { Stack } from 'expo-router';

import { ErrorText, FormScreen, formStyles } from '@/components/form';
import { AdminGate } from '@/components/hesap/AdminGate';
import { Group, ListRow } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { toList, type CorporateInquiryItem } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

export default function Kurumsal() {
  return (
    <>
      <Stack.Screen options={{ title: 'Kurumsal başvurular' }} />
      <AdminGate>{(token) => <Liste token={token} />}</AdminGate>
    </>
  );
}

const dateTr = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul' }) : undefined);

function Liste({ token }: { token: string }) {
  const { data, error, loading } = useApiData<unknown>('/admin/corporate-inquiries', token);
  const items = toList<CorporateInquiryItem>(data);
  return (
    <FormScreen>
      <ErrorText>{error}</ErrorText>
      {!loading && !error && items.length === 0 && <Text style={formStyles.text}>Kurumsal başvuru yok.</Text>}
      {items.length > 0 && (
        <Group footer="E-posta ile yanıtlamak için satıra dokun.">
          {items.map((i) => {
            const title = i.companyName;
            const who = [i.contactName, i.email, i.phone].filter(Boolean).join(' · ');
            return (
              <ListRow
                key={i.id}
                label={title}
                value={dateTr(i.createdAt) ?? (who || undefined)}
                onPress={() => { Linking.openURL(`mailto:${i.email}`).catch(() => {}); }}
              />
            );
          })}
        </Group>
      )}
    </FormScreen>
  );
}
