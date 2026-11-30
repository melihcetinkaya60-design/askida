import { StyleSheet, Switch, View } from 'react-native';

import { FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { useA11y, type A11ySettings } from '@/lib/a11y';

const OPTIONS: { key: keyof A11ySettings; title: string; text: string }[] = [
  { key: 'largeText', title: 'Büyük yazı', text: 'Uygulamadaki yazıları ×1,25 büyütür.' },
  { key: 'highContrast', title: 'Yüksek kontrast', text: 'Soluk gri yazıları ve çizgileri koyulaştırır.' },
  { key: 'simpleMode', title: 'Sade mod', text: 'Büyük butonlar, harita gizli; ana sayfada yalnızca "Yakınımdaki askılar" listesi.' },
];

export default function Gorunum() {
  const a11y = useA11y();
  return (
    <FormScreen>
      <Text style={formStyles.text}>Bu ayarlar bu telefonda saklanır.</Text>
      <View style={[styles.card, { borderColor: a11y.border }]}>
        {OPTIONS.map((o, i) => (
          <View key={o.key} style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: a11y.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.title}>{o.title}</Text>
              <Text style={styles.text}>{o.text}</Text>
            </View>
            <Switch
              accessibilityLabel={o.title}
              value={a11y[o.key]}
              onValueChange={(v) => a11y.setSetting(o.key, v)}
              trackColor={{ true: Brand.primary }}
            />
          </View>
        ))}
      </View>
      <View style={[styles.card, { borderColor: a11y.border, padding: 16, gap: 6 }]}>
        <Text style={styles.title}>Önizleme</Text>
        <Text style={styles.text}>Yakınındaki işletmelerde askıda yemek ve giyim seni bekliyor.</Text>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, minHeight: 64 },
  title: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  text: { fontSize: 13, color: Brand.muted, lineHeight: 18 },
});
