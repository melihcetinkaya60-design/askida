import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Brand } from '@/constants/theme';

const steps = [
  ['Bağışçı', 'Uygulamadan ya da kasadaki QR\'ı okutarak tek tıkla bir porsiyon yemek veya bir giyim kalemi askıya bırakırsın.'],
  ['İşletme', 'Bağışın işletmenin askıda bakiyesine eklenir. Camdaki Askıda rozeti, o işletmenin bir bağış noktası olduğunu gösterir.'],
  ['İhtiyaç sahibi', 'Telefona, kayda, belgeye gerek yok. Tabelayı görür, kasiyere söyler; kasiyer tek tuşla bakiyeden düşer.'],
];

export default function Explore() {
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>Bağış yapmak bu kadar kolay olmamıştı, yardım almak bu kadar onurlu olmamıştı.</Text>
      {steps.map(([t, d], i) => (
        <View key={t} style={styles.card}>
          <Text style={styles.num}>{i + 1}</Text>
          <Text style={styles.cardTitle}>{t}</Text>
          <Text style={styles.text}>{d}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: Brand.ink, marginBottom: 8 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: '#eee' },
  num: { color: Brand.primary, fontWeight: '700' },
  cardTitle: { fontSize: 17, fontWeight: '600', marginTop: 4, color: Brand.ink },
  text: { fontSize: 14, color: Brand.muted, marginTop: 4, lineHeight: 20 },
});
