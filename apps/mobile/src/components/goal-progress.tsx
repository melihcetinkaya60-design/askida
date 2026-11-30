import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import type { NeighborhoodGoal } from '@askida/shared';

import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';

/** 0-1 oranında dolan, animasyonlu ilerleme çubuğu. */
export function ProgressBar({ ratio, color = Brand.leaf, height = 10 }: { ratio: number; color?: string; height?: number }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0);
  const target = Math.max(0, Math.min(1, ratio));
  useEffect(() => {
    p.set(reduce ? target : withTiming(target, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [target, reduce, p]);
  const fill = useAnimatedStyle(() => ({ width: `${p.get() * 100}%` }));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, fill]} />
    </View>
  );
}

export const getGoals = () => api<NeighborhoodGoal[]>('/public/goals');

/** Mahalle hedefleri: "Fatih'te bu ay 300 porsiyon" için ilerleme çubukları. Hedef yoksa ya da yüklenemezse hiçbir şey çizmez. */
export function GoalBars({ max = 2 }: { max?: number }) {
  const [goals, setGoals] = useState<NeighborhoodGoal[]>([]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      getGoals()
        .then((g) => alive && setGoals(Array.isArray(g) ? g : []))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  if (goals.length === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      {goals.slice(0, max).map((g) => {
        const ratio = g.target > 0 ? g.current / g.target : 0;
        return (
          <View
            key={g.id}
            style={styles.card}
            accessible
            accessibilityLabel={`${g.title}: ${g.current} / ${g.target} ${g.unit}`}
          >
            <Text style={styles.title}>{g.title}</Text>
            <ProgressBar ratio={ratio} />
            <Text style={styles.meta}>
              {g.current} / {g.target} {g.unit}
              {ratio >= 1 ? ' · hedefe ulaşıldı' : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: '#ece8e1', overflow: 'hidden', alignSelf: 'stretch' },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 14, gap: 8 },
  title: { fontSize: 14, fontWeight: '700', color: Brand.ink },
  meta: { fontSize: 12, color: Brand.muted },
});
