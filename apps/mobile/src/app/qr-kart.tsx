import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { PrimaryButton } from '@/components/ui';
import { Brand } from '@/constants/theme';

/**
 * Oturumsuz ihtiyaç sahibi "QR kartım": hesap/telefon gerekmez, kasada kod söylenir ya da okutulur.
 * (Demo: Ayşe teyze.) QR çizimi için ek kütüphane eklenmedi; kod büyük ve okunur gösterilir.
 */
export default function QrKart() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>QR kartım</Text>
      <Text style={styles.text}>Telefon ya da kayıt gerekmez. Kasada bu kodu söyle ya da kartını göster.</Text>
      <View style={styles.card} accessibilityLabel={`Kart kodun ${(code ?? '').split('').join(' ')}`}>
        <Text style={styles.label}>Kart kodu</Text>
        <Text style={styles.code} selectable>
          {code ?? '—'}
        </Text>
      </View>
      <PrimaryButton title="Ana sayfaya dön" variant="outline" onPress={() => router.replace('/')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 14 },
  title: { fontSize: 26, fontWeight: '800', color: Brand.ink },
  text: { fontSize: 15, color: Brand.muted, lineHeight: 22 },
  card: { backgroundColor: '#fff', borderRadius: 24, borderWidth: 2, borderColor: Brand.primary, padding: 28, alignItems: 'center', gap: 8 },
  label: { fontSize: 14, color: Brand.muted, fontWeight: '600' },
  code: { fontSize: 38, fontWeight: '800', letterSpacing: 3, color: Brand.primary, textAlign: 'center' },
});
