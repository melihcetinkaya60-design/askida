import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { Button, ErrorText, Field, FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { LoginMethods } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

export default function Sifre() {
  const { user, token } = useAuth();
  const methods = useApiData<LoginMethods>(user ? '/me/login-methods' : null, token);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!user) return <FormScreen><Text style={formStyles.text}>Oturum açık değil.</Text></FormScreen>;
  if (methods.loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (methods.data && !methods.data.password) {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Bu hesapta şifre yok; e-posta, telefon ya da Apple/Google ile giriş yapıyorsun.</Text>
      </FormScreen>
    );
  }

  const mismatch = again.length > 0 && next !== again;
  const valid = current.length > 0 && next.length >= 8 && next === again;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api('/me/password', { method: 'POST', body: JSON.stringify({ current, next }) }, token);
      setDone(true);
      setCurrent('');
      setNext('');
      setAgain('');
    } catch (e) {
      setError(errorMessage(e, 'Şifre değiştirilemedi'));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <FormScreen>
        <Text style={formStyles.title}>Şifren değişti</Text>
        <Button title="Tamam" onPress={() => router.back()} />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <Field label="Mevcut şifre" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" textContentType="password" />
      <Field label="Yeni şifre" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
      <Field label="Yeni şifre (tekrar)" value={again} onChangeText={setAgain} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
      <Text style={formStyles.text}>Yeni şifre en az 8 karakter olmalı.</Text>
      {mismatch ? <ErrorText>Yeni şifreler aynı değil</ErrorText> : null}
      <ErrorText>{error}</ErrorText>
      <Button title="Şifreyi değiştir" onPress={save} busy={busy} disabled={!valid} />
    </FormScreen>
  );
}
