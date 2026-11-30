import { Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';

import { FormScreen, formStyles } from '@/components/form';
import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';
import { DemoPanel } from '@/components/demo-panel';

export default function GirisSecim() {
  return (
    <FormScreen>
      <Text style={formStyles.title}>Hoş geldin</Text>
      <Text style={formStyles.text}>Nasıl devam etmek istersin?</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copy.loginChoice}
        style={styles.card}
        onPress={() => router.push('/giris/kullanici')}
      >
        <Text style={styles.emoji}>🤝</Text>
        <Text style={styles.cardTitle}>{copy.loginChoice}</Text>
        <Text style={styles.cardText}>Giriş yap ya da kayıt ol, askıya bırak.</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="İşletmeyim"
        style={[styles.card, { borderColor: Brand.primary }]}
        onPress={() => router.push('/giris/isletme')}
      >
        <Text style={styles.emoji}>🏪</Text>
        <Text style={styles.cardTitle}>İşletmeyim</Text>
        <Text style={styles.cardText}>İşletme hesabınla giriş yap veya başvur.</Text>
      </Pressable>
      <DemoPanel />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 2, borderColor: '#eee', padding: 24, gap: 6 },
  emoji: { fontSize: 36 },
  cardTitle: { fontSize: 20, fontWeight: '700', color: Brand.ink },
  cardText: { fontSize: 14, color: Brand.muted },
});
