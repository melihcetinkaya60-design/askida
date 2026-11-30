import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { router, type Href } from 'expo-router';

import { PrimaryButton, StateView } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { getQuota } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Quota } from '@/lib/types-demo';

/** Günlük hak dolunca (POST /holds → 429) açıklayıcı ekran. */
export default function KotaDoldu() {
  const { token } = useAuth();
  const [quota, setQuota] = useState<Quota | null>(null);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    getQuota(token)
      .then((q) => alive && setQuota(q))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [token]);

  const limit = quota?.dailyLimit ?? 1;
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <StateView
        icon="🌙"
        title={`Bugünkü hakkın doldu (${quota?.usedToday ?? limit}/${limit})`}
        text="Herkese adil davranmak için kişi başı günde sınırlı sayıda ayırma yapılır. Hakkın yarın sabah yenilenir; o zamana kadar işletmelere kasadan da başvurabilirsin."
      />
      {quota?.activeHold && (
        <PrimaryButton title="Aktif ayırmana git" onPress={() => router.push('/ayirma' as Href)} />
      )}
      <PrimaryButton title="Ana sayfaya dön" variant="outline" onPress={() => router.replace('/')} />
      <Text style={styles.note}>Kayıt olmadan, kasada QR kartınla ya da kasiyere söyleyerek de teslim alabilirsin.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12 },
  note: { fontSize: 13, color: Brand.muted, textAlign: 'center', marginTop: 4 },
});
