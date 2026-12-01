import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';

import { Button, ErrorText, Field, FormScreen, formStyles } from '@/components/form';
import { AdminGate, bizMeta } from '@/components/hesap/AdminGate';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { toList, type AdminBusiness } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

export default function Basvurular() {
  return (
    <>
      <Stack.Screen options={{ title: 'Onay bekleyenler' }} />
      <AdminGate>{(token) => <Liste token={token} />}</AdminGate>
    </>
  );
}

function Liste({ token }: { token: string }) {
  const { data, error, loading, reload } = useApiData<unknown>('/admin/businesses?status=pending', token);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const items = toList<AdminBusiness>(data);

  async function act(id: string, kind: 'approve' | 'reject') {
    setBusy(id);
    try {
      await api(
        `/admin/businesses/${encodeURIComponent(id)}/${kind}`,
        { method: 'POST', ...(kind === 'reject' ? { body: JSON.stringify({ reason: reason.trim() }) } : {}) },
        token,
      );
      setRejecting(null);
      setReason('');
      reload();
    } catch (e) {
      Alert.alert(kind === 'approve' ? 'Onaylanamadı' : 'Reddedilemedi', errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <FormScreen>
      <ErrorText>{error}</ErrorText>
      {loading && <ActivityIndicator color={Brand.primary} />}
      {!loading && !error && items.length === 0 && <Text style={formStyles.text}>Onay bekleyen işletme yok.</Text>}
      {items.map((b) => (
        <View key={b.id} style={styles.card}>
          <Text style={styles.name}>{b.name}</Text>
          <Text style={styles.meta}>{bizMeta(b) || '—'}</Text>
          {rejecting === b.id ? (
            <>
              <Field label="Red sebebi (işletmeye iletilir)" value={reason} onChangeText={setReason} multiline maxLength={300} />
              <Button title="Reddet" variant="dark" onPress={() => act(b.id, 'reject')} busy={busy === b.id} disabled={reason.trim().length < 3} />
              <Button title="Vazgeç" variant="outline" onPress={() => setRejecting(null)} />
            </>
          ) : (
            <>
              <Button title="Onayla" onPress={() => act(b.id, 'approve')} busy={busy === b.id} />
              <Button title="Reddet…" variant="outline" onPress={() => { setRejecting(b.id); setReason(''); }} />
            </>
          )}
        </View>
      ))}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 10 },
  name: { fontSize: 17, fontWeight: '700', color: Brand.ink },
  meta: { fontSize: 13, color: Brand.muted },
});
