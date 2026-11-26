import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { possessiveTr, type CertificatePublic } from '@askida/shared';

import { Button, ErrorText, FormScreen, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api, WEB_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateLabel } from '@/lib/format';

export default function Sertifika() {
  const { token } = useAuth();
  const [items, setItems] = useState<CertificatePublic[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      api<{ items: CertificatePublic[] }>('/me/certificates', {}, token)
        .then((r) => alive && (setItems(r.items), setError(null)))
        .catch((e) => alive && setError(e instanceof Error ? e.message : 'Yüklenemedi'));
      return () => {
        alive = false;
      };
    }, [token]),
  );

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const c = await api<CertificatePublic>('/me/certificates', { method: 'POST', body: JSON.stringify({}) }, token);
      setItems((prev) => [c, ...(prev ?? [])]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Oluşturulamadı');
    } finally {
      setBusy(false);
    }
  }

  if (!items && !error) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  return (
    <FormScreen>
      <Text style={formStyles.text}>
        Bağışlarının anlık durumuyla bir gönüllülük sertifikası oluştur. Yalnızca adının kısaltması ve sayılar yer alır.
      </Text>
      <Button title="Sertifika oluştur" onPress={create} busy={busy} />
      <ErrorText>{error}</ErrorText>
      {(items ?? []).map((c) => (
        <View key={c.code} style={styles.card}>
          <Text style={styles.name}>{c.displayName}</Text>
          <Text style={styles.line}>
            {c.totalUnits} askı bıraktı, {possessiveTr(c.usedUnits)} ulaştı
          </Text>
          {c.districts.length > 0 && <Text style={styles.meta}>{c.districts.join(', ')}</Text>}
          <Text style={styles.meta}>{dateLabel(c.issuedAt)}</Text>
          <Text style={styles.code} selectable>{c.code}</Text>
          <Button title="Web'de aç" variant="outline" onPress={() => Linking.openURL(`${WEB_URL}/sertifika/${c.code}`).catch(() => setError('Bağlantı açılamadı'))} />
        </View>
      ))}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 6 },
  name: { fontSize: 20, fontWeight: '700', color: Brand.ink },
  line: { fontSize: 15, color: Brand.leaf, fontWeight: '600' },
  meta: { fontSize: 13, color: Brand.muted },
  code: { fontSize: 20, fontWeight: '800', letterSpacing: 3, color: Brand.primary, marginVertical: 6 },
});
