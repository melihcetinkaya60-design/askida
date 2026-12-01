import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { DAY_KEYS, DAY_LABELS_TR, type DayKey, type OpeningHours } from '@askida/shared';

import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';

export type HoursDraft = Record<DayKey, [string, string][]>;

export function toDraft(h: OpeningHours | null | undefined): HoursDraft {
  return Object.fromEntries(DAY_KEYS.map((d) => [d, (h?.[d] ?? []).map((r) => [...r] as [string, string])])) as HoursDraft;
}

export function fromDraft(draft: HoursDraft): OpeningHours {
  const out: OpeningHours = {};
  for (const d of DAY_KEYS) if (draft[d].length) out[d] = draft[d];
  return out;
}

/** "930" → "09:30" gibi yazarken iki nokta ekler. */
function maskTime(v: string): string {
  const digits = v.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** Çalışma saatleri düzenleyici (web OpeningHoursEditor'ün karşılığı). Boş gün = kapalı; kapanış < açılış gece yarısını geçer. */
export function HoursEditor({ value, onChange }: { value: HoursDraft; onChange: (v: HoursDraft) => void }) {
  const setRange = (d: DayKey, i: number, k: 0 | 1, v: string) =>
    onChange({ ...value, [d]: value[d].map((r, j) => (j === i ? (k === 0 ? [maskTime(v), r[1]] : [r[0], maskTime(v)]) : r) as [string, string]) });

  return (
    <View style={styles.card}>
      {DAY_KEYS.map((d, idx) => (
        <View key={d} style={[styles.day, idx > 0 && styles.sep]}>
          <View style={styles.dayHead}>
            <Text style={styles.dayName}>{DAY_LABELS_TR[d]}</Text>
            {value[d].length < 3 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${DAY_LABELS_TR[d]} aralık ekle`}
                hitSlop={8}
                onPress={() => onChange({ ...value, [d]: [...value[d], ['09:00', '18:00']] })}
              >
                <Text style={styles.add}>+ Aralık ekle</Text>
              </Pressable>
            )}
          </View>
          {value[d].length === 0 && <Text style={styles.closed}>Kapalı</Text>}
          {value[d].map((r, i) => (
            <View key={i} style={styles.range}>
              <TextInput
                value={r[0]}
                onChangeText={(t) => setRange(d, i, 0, t)}
                accessibilityLabel={`${DAY_LABELS_TR[d]} açılış`}
                keyboardType="number-pad"
                maxLength={5}
                style={styles.time}
              />
              <Text style={styles.dash}>–</Text>
              <TextInput
                value={r[1]}
                onChangeText={(t) => setRange(d, i, 1, t)}
                accessibilityLabel={`${DAY_LABELS_TR[d]} kapanış`}
                keyboardType="number-pad"
                maxLength={5}
                style={styles.time}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${DAY_LABELS_TR[d]} ${i + 1}. aralığı sil`}
                hitSlop={10}
                onPress={() => onChange({ ...value, [d]: value[d].filter((_, j) => j !== i) })}
              >
                <Text style={styles.remove}>Sil</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#eee', overflow: 'hidden' },
  day: { padding: 14, gap: 8 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#ddd' },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 },
  dayName: { fontSize: 16, fontWeight: '600', color: Brand.ink },
  add: { color: Brand.primary, fontSize: 14, fontWeight: '600' },
  closed: { fontSize: 13, color: Brand.muted },
  range: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  time: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16, color: Brand.ink, minWidth: 74, textAlign: 'center' },
  dash: { color: Brand.muted },
  remove: { color: '#c62828', fontSize: 14, fontWeight: '600', paddingHorizontal: 6 },
});
