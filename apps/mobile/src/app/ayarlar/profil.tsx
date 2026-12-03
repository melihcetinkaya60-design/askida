import { useState } from 'react';
import { router } from 'expo-router';

import { Button, ErrorText, Field, FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { postJson, pushVerify, type MfaChallenge } from '@/lib/mfa';

export default function Profil() {
  const { user, token, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return <FormScreen><Text style={formStyles.text}>Oturum açık değil.</Text></FormScreen>;

  const trimmed = name.trim();
  const valid = trimmed.length >= 2 && trimmed.length <= 80;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api('/me', { method: 'PATCH', body: JSON.stringify({ name: trimmed }) }, token);
      await refresh();
      router.back();
    } catch (e) {
      setError(errorMessage(e, 'Kaydedilemedi'));
    } finally {
      setBusy(false);
    }
  }

  const newEmail = email.trim().toLowerCase();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) && newEmail !== (user.email ?? '').toLowerCase();

  async function changeEmail() {
    setEmailBusy(true);
    setEmailError(null);
    try {
      const r = await postJson<MfaChallenge>('/me/email/change', { email: newEmail }, token);
      pushVerify(r, 'ADD_EMAIL');
    } catch (e) {
      setEmailError(errorMessage(e, 'Kod gönderilemedi'));
    } finally {
      setEmailBusy(false);
    }
  }

  return (
    <FormScreen>
      <Field label="Ad" value={name} onChangeText={setName} autoCapitalize="words" maxLength={80} textContentType="name" returnKeyType="done" onSubmitEditing={() => valid && void save()} />
      <Text style={formStyles.text}>2 ile 80 karakter arasında olmalı.</Text>
      <ErrorText>{error}</ErrorText>
      <Button title="Kaydet" onPress={save} busy={busy} disabled={!valid || trimmed === user.name} />

      <Text style={formStyles.title}>E-posta</Text>
      <Text style={formStyles.text}>Mevcut: {user.email ?? 'Eklenmemiş'}. Yeni adrese 6 haneli kod göndeririz; doğrulayınca güncellenir.</Text>
      <Field label="Yeni e-posta" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" returnKeyType="done" />
      <ErrorText>{emailError}</ErrorText>
      <Button title="Kod gönder" onPress={changeEmail} busy={emailBusy} disabled={!emailValid} />
    </FormScreen>
  );
}
