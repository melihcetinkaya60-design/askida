import { Alert } from 'react-native';
import { Stack } from 'expo-router';

import { ErrorText, FormScreen, formStyles } from '@/components/form';
import { AdminGate, bizMeta } from '@/components/hesap/AdminGate';
import { Group, ListRow } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { api, errorMessage } from '@/lib/api';
import { toList, type AdminBusiness } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

export default function Isletmeler() {
  return (
    <>
      <Stack.Screen options={{ title: 'İşletmeler' }} />
      <AdminGate>{(token) => <Liste token={token} />}</AdminGate>
    </>
  );
}

function Liste({ token }: { token: string }) {
  const active = useApiData<unknown>('/admin/businesses?status=active', token);
  const inactive = useApiData<unknown>('/admin/businesses?status=inactive', token);
  const act = toList<AdminBusiness>(active.data);
  const off = toList<AdminBusiness>(inactive.data);

  const deactivate = (b: AdminBusiness) =>
    Alert.alert('İşletme pasife alınsın mı?', `${b.name} haritadan kalkar; bakiyesi ve geçmişi korunur.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Pasife al',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/admin/businesses/${encodeURIComponent(b.id)}/deactivate`, { method: 'POST' }, token);
            active.reload();
            inactive.reload();
          } catch (e) {
            Alert.alert('Pasife alınamadı', errorMessage(e));
          }
        },
      },
    ]);

  return (
    <FormScreen>
      <ErrorText>{active.error ?? inactive.error}</ErrorText>
      {act.length === 0 && !active.loading && <Text style={formStyles.text}>Aktif işletme yok.</Text>}
      {act.length > 0 && (
        <Group title={`Aktif (${act.length})`} footer="Pasife almak için işletmeye dokun.">
          {act.map((b) => (
            <ListRow key={b.id} label={b.name} value={b.district ?? undefined} onPress={() => deactivate(b)} />
          ))}
        </Group>
      )}
      {off.length > 0 && (
        <Group title={`Pasif (${off.length})`}>
          {off.map((b) => (
            <ListRow key={b.id} label={b.name} value={bizMeta(b) || undefined} />
          ))}
        </Group>
      )}
    </FormScreen>
  );
}
