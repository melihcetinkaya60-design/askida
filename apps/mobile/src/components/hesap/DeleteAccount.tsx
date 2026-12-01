import { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { PressableScale } from '@/components/motion';
import { ErrorText } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';

/** "Hesabı sil" satırının açılan onay paneli (SİL yazarak). İşletme hesapları destek üzerinden silinir. */
export function DeleteAccountPanel({ isBusiness }: { isBusiness: boolean }) {
  const { token, signOut } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <View style={styles.card}>
      <Text style={styles.info}>
        {isBusiness
          ? 'İşletme hesapları destek üzerinden silinir: destek@askida.app'
          : 'Kişisel bilgilerin ve bildirimlerin silinir, sertifikaların iptal edilir. Satın alma kayıtları muhasebe gereği kimliksiz saklanır. Bu işlem geri alınamaz. Onaylamak için aşağıya SİL yaz.'}
      </Text>
      {!isBusiness && (
        <>
          <TextInput
            value={text}
            onChangeText={setText}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="SİL"
            accessibilityLabel="Silme onayı"
            style={styles.input}
          />
          <ErrorText>{error}</ErrorText>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Hesabı kalıcı olarak sil"
            disabled={text !== 'SİL' || busy}
            onPress={() =>
              Alert.alert('Hesabın silinsin mi?', 'Bu işlem geri alınamaz.', [
                { text: 'Vazgeç', style: 'cancel' },
                {
                  text: 'Hesabı sil',
                  style: 'destructive',
                  onPress: async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      await api('/me', { method: 'DELETE', body: JSON.stringify({ confirm: 'SİL' }) }, token);
                      await signOut();
                      router.replace('/');
                    } catch (e) {
                      setError(errorMessage(e, 'Hesap silinemedi'));
                      setBusy(false);
                    }
                  },
                },
              ])
            }
            style={[styles.btn, (text !== 'SİL' || busy) && { opacity: 0.5 }]}
          >
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Hesabı kalıcı olarak sil</Text>}
          </PressableScale>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#f3c4c4', padding: 16, gap: 10 },
  info: { fontSize: 14, color: Brand.muted, lineHeight: 20 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, fontSize: 16, color: Brand.ink },
  btn: { backgroundColor: '#c62828', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
