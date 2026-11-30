import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import type { Badge } from '@askida/shared';

import { Button, ErrorText, FormScreen, formStyles } from '@/components/form';
import { ProgressBar } from '@/components/goal-progress';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateLabel } from '@/lib/format';

const BADGE_COLORS: Record<string, string> = {
  FIRST: Brand.primary,
  REACHED_10: Brand.leaf,
  REACHED_50: '#F59F00',
  WINTER_COAT: '#1c7ed6',
  NEIGHBOR_FRIEND: '#9c36b5',
  LOYAL_DONOR: '#d6336c',
  POOL_HERO: Brand.ink,
};

export default function Rozetlerim() {
  const { token, user, loading } = useAuth();
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      api<Badge[]>('/me/badges', {}, token)
        .then((b) => alive && (setBadges(b), setError(null)))
        .catch((e) => alive && setError(errorMessage(e, 'Rozetler yüklenemedi')));
      return () => {
        alive = false;
      };
    }, [token]),
  );

  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user) {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Rozetlerini görmek için giriş yapmalısın.</Text>
        <Button title="Giriş yap" onPress={() => router.replace('/giris/kullanici')} />
      </FormScreen>
    );
  }
  if (!badges) {
    return error ? (
      <FormScreen>
        <ErrorText>{error}</ErrorText>
      </FormScreen>
    ) : (
      <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />
    );
  }

  const earned = badges.filter((b) => b.earned).length;
  return (
    <FormScreen>
      <Text style={formStyles.text}>
        {earned} / {badges.length} rozet kazandın
      </Text>
      {badges.map((b) => {
        const color = b.earned ? (BADGE_COLORS[b.key] ?? Brand.primary) : '#b9b3aa';
        const ratio = b.progress.target > 0 ? b.progress.current / b.progress.target : 0;
        return (
          <View
            key={b.key}
            style={[styles.card, !b.earned && styles.cardOff]}
            accessible
            accessibilityLabel={
              b.earned
                ? `${b.title}, kazanıldı. ${b.description}`
                : `${b.title}, kazanılmadı, ${b.progress.current} / ${b.progress.target}. ${b.description}`
            }
          >
            <View style={[styles.medal, { backgroundColor: color }]}>
              <Text style={styles.medalText}>{b.earned ? '✓' : `${b.progress.current}/${b.progress.target}`}</Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.title, !b.earned && { color: Brand.muted }]}>{b.title}</Text>
              <Text style={styles.text}>{b.description}</Text>
              {b.earned ? (
                b.earnedAt ? <Text style={[styles.text, { color: Brand.leaf, fontWeight: '600' }]}>{dateLabel(b.earnedAt)} tarihinde kazanıldı</Text> : null
              ) : (
                <>
                  <ProgressBar ratio={ratio} color={Brand.primary} height={8} />
                  <Text style={styles.text}>
                    {b.progress.current} / {b.progress.target}
                  </Text>
                </>
              )}
            </View>
          </View>
        );
      })}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 14 },
  cardOff: { backgroundColor: '#f6f4f0' },
  medal: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  medalText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  title: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  text: { fontSize: 13, color: Brand.muted, lineHeight: 18 },
});
