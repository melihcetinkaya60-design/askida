import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { dietLabel, businessDietTags, isDimmed, metaLine, nextOpenLine, tagOf } from '@/lib/business-ui';
import type { BusinessX } from '@/lib/types-demo';
import { KindIcon, StatusTag } from '@/components/ui';

/**
 * Liste kartı: tür ikonu, ad, tek satır meta, sağda durum etiketi.
 * Tükenen / kapalı kart soluk gösterilir ama dokunulabilir (bağışçı burada askı bırakabilir); bir sonraki adım metni gösterilir.
 */
export function BusinessCard({ b, onPress }: { b: BusinessX; onPress?: () => void }) {
  const dimmed = isDimmed(b);
  const diets = businessDietTags(b);
  const tag = tagOf(b);
  const go = onPress ?? (() => router.push(`/nokta/${b.id}`));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${b.name}, ${tag.label}, ${metaLine(b)}`}
      onPress={go}
      style={[styles.card, dimmed && { opacity: 0.55 }]}
    >
      <KindIcon b={b} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.name} numberOfLines={1}>
          {b.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {dimmed ? nextOpenLine(b) : metaLine(b)}
        </Text>
        {!dimmed && diets.length > 0 && (
          <Text style={styles.diet} numberOfLines={1}>
            {diets.map(dietLabel).join(' · ')}
          </Text>
        )}
      </View>
      <StatusTag tag={tag} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  name: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  meta: { fontSize: 13, color: Brand.muted },
  diet: { fontSize: 12, color: Brand.leaf, fontWeight: '600' },
});
