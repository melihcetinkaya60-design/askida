import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { NotificationsResponse } from '@askida/shared';

import { ErrorText, FormScreen, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateTimeLabel } from '@/lib/format';

export default function Bildirimler() {
  const { token } = useAuth();
  const [data, setData] = useState<NotificationsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      (async () => {
        try {
          const r = await api<NotificationsResponse>('/me/notifications', {}, token);
          if (!alive) return;
          setData(r); // okunmamışlar bu açılışta vurgulu kalır
          setError(null);
          if (r.unread > 0) await api('/me/notifications/read', { method: 'POST', body: JSON.stringify({}) }, token);
        } catch (e) {
          if (alive) setError(e instanceof Error ? e.message : 'Yüklenemedi');
        }
      })();
      return () => {
        alive = false;
      };
    }, [token]),
  );

  if (!data) {
    return error ? (
      <FormScreen>
        <ErrorText>{error}</ErrorText>
      </FormScreen>
    ) : (
      <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />
    );
  }

  return (
    <FormScreen>
      {data.items.length === 0 && <Text style={formStyles.text}>Henüz bildirimin yok.</Text>}
      {data.items.map((n) => (
        <View key={n.id} style={[styles.card, !n.readAt && styles.unread]}>
          <Text style={styles.title}>{n.title}</Text>
          <Text style={styles.body}>{n.body}</Text>
          <Text style={styles.meta}>{dateTimeLabel(n.createdAt)}</Text>
        </View>
      ))}
      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 4 },
  unread: { borderColor: Brand.primary, borderWidth: 2 },
  title: { fontSize: 15, fontWeight: '700', color: Brand.ink },
  body: { fontSize: 14, color: Brand.ink },
  meta: { fontSize: 12, color: Brand.muted },
});
