import { useState } from 'react';
import { router } from 'expo-router';
import { loginSchema, type AuthResponse } from '@askida/shared';

import { Button, ErrorText, Field, FormScreen, formStyles } from '@/components/form';
import { Text } from 'react-native';
import { firstIssue } from '@/lib/forms';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isMfaChallenge, pushVerify, type MfaChallengeResponse } from '@/lib/mfa';

export default function IsletmeGiris() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setBusy(true);
    setError(null);
    try {
      const resp = await api<AuthResponse | MfaChallengeResponse>('/auth/login', { method: 'POST', body: JSON.stringify(parsed.data) });
      if (isMfaChallenge(resp)) {
        pushVerify(resp, 'LOGIN');
        return;
      }
      await signIn(resp);
      router.dismissAll();
      router.replace('/hesabim');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Giriş yapılamadı');
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Text style={formStyles.title}>İşletme girişi</Text>
      <Field label="E-posta" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" />
      <Field label="Şifre" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" textContentType="password" autoComplete="password" />
      <ErrorText>{error}</ErrorText>
      <Button title="Giriş yap" onPress={submit} busy={busy} />
      <Button title="İşletmemi kaydet" variant="outline" onPress={() => router.push('/giris/isletme-kayit')} disabled={busy} />
    </FormScreen>
  );
}
