import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { NOTIFICATION_PREF_KEYS, type NotificationPrefKey, type NotificationPrefs } from '@askida/shared';

import { Button, ErrorText, FormScreen, SectionTitle, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const TYPE_LABELS: Record<NotificationPrefKey, { title: string; text: string }> = {
  DONATION_USED: { title: 'Askın ulaştığında', text: 'Bıraktığın askılardan biri birine ulaşınca.' },
  POOL: { title: 'Havuz aktarımları', text: 'Askın ortak havuza aktarılınca.' },
  DISCOUNT_NEARBY: { title: 'Yakında indirim', text: 'Yakınındaki işletmeler indirimli ürün eklediğinde.' },
  BADGE: { title: 'Yeni rozet', text: 'Bir rozet kazandığında.' },
  GOAL: { title: 'Mahalle hedefleri', text: 'Mahalle hedefinde önemli bir eşik geçildiğinde.' },
};

const START_OPTIONS = ['20:00', '21:00', '22:00', '23:00'];
const END_OPTIONS = ['06:00', '07:00', '08:00', '09:00'];

export default function BildirimAyarlari() {
  const { token, user, loading } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let alive = true;
      api<NotificationPrefs>('/me/notification-prefs', {}, token)
        .then((p) => alive && (setPrefs(p), setError(null)))
        .catch((e) => alive && setError(errorMessage(e, 'Ayarlar yüklenemedi')));
      return () => {
        alive = false;
      };
    }, [token]),
  );

  /** Değişikliği hemen göster, sunucuya kaydet; olmazsa eski hâle dön. */
  async function update(next: NotificationPrefs) {
    const prev = prefs;
    setPrefs(next);
    setSaving(true);
    setError(null);
    try {
      const saved = await api<NotificationPrefs>('/me/notification-prefs', { method: 'PUT', body: JSON.stringify(next) }, token);
      setPrefs(saved);
    } catch (e) {
      setPrefs(prev);
      setError(errorMessage(e, 'Kaydedilemedi'));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user) {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Bildirim ayarları için giriş yapmalısın.</Text>
        <Button title="Giriş yap" onPress={() => router.replace('/giris/kullanici')} />
      </FormScreen>
    );
  }
  if (!prefs) {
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
      <SectionTitle>Hangi bildirimleri alayım?</SectionTitle>
      <View style={styles.card}>
        {NOTIFICATION_PREF_KEYS.map((k, i) => (
          <SwitchRow
            key={k}
            first={i === 0}
            title={TYPE_LABELS[k].title}
            text={TYPE_LABELS[k].text}
            value={prefs.types[k]}
            onChange={(v) => update({ ...prefs, types: { ...prefs.types, [k]: v } })}
          />
        ))}
      </View>

      <SectionTitle>Günlük özet</SectionTitle>
      <View style={styles.card}>
        <SwitchRow
          first
          title="Günde tek özet"
          text={'Ulaşan askılar tek tek değil, günde bir kez "Bugün N askın ulaştı" olarak gelir.'}
          value={prefs.dailyDigest}
          onChange={(v) => update({ ...prefs, dailyDigest: v })}
        />
      </View>

      <SectionTitle>Sessiz saatler</SectionTitle>
      <View style={styles.card}>
        <SwitchRow
          first
          title="Sessiz saatleri aç"
          text="Bu saatlerde anlık bildirim göndermeyiz. Şimdilik yalnızca kaydedilir."
          value={prefs.quietHours.enabled}
          onChange={(v) => update({ ...prefs, quietHours: { ...prefs.quietHours, enabled: v } })}
        />
        {prefs.quietHours.enabled && (
          <View style={styles.hours}>
            <Text style={styles.hoursLabel}>Başlangıç</Text>
            <TimeChips
              label="Sessiz saat başlangıcı"
              options={START_OPTIONS}
              value={prefs.quietHours.start}
              onChange={(t) => update({ ...prefs, quietHours: { ...prefs.quietHours, start: t } })}
            />
            <Text style={styles.hoursLabel}>Bitiş</Text>
            <TimeChips
              label="Sessiz saat bitişi"
              options={END_OPTIONS}
              value={prefs.quietHours.end}
              onChange={(t) => update({ ...prefs, quietHours: { ...prefs.quietHours, end: t } })}
            />
          </View>
        )}
      </View>

      {saving && <Text style={formStyles.text}>Kaydediliyor…</Text>}
      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}

function SwitchRow({ title, text, value, onChange, first }: { title: string; text: string; value: boolean; onChange: (v: boolean) => void; first?: boolean }) {
  return (
    <View style={[styles.row, !first && styles.rowBorder]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
      <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ true: Brand.primary }} />
    </View>
  );
}

function TimeChips({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((t) => (
        <Pressable
          key={t}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${t}`}
          accessibilityState={{ selected: value === t }}
          onPress={() => onChange(t)}
          style={[styles.chip, value === t && styles.chipOn]}
        >
          <Text style={[styles.chipText, value === t && { color: '#fff' }]}>{t}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, minHeight: 64 },
  rowBorder: { borderTopWidth: 1, borderTopColor: '#eee' },
  title: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  text: { fontSize: 13, color: Brand.muted, lineHeight: 18 },
  hours: { padding: 16, paddingTop: 4, gap: 8, borderTopWidth: 1, borderTopColor: '#eee' },
  hoursLabel: { fontSize: 13, fontWeight: '600', color: Brand.ink, marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
});
