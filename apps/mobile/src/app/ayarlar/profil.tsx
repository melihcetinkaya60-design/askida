import { useState } from 'react';
import { router } from 'expo-router';

import { Button, ErrorText, Field, FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function Profil() {
  const { user, token, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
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

  return (
    <FormScreen>
      <Field label="Ad" value={name} onChangeText={setName} autoCapitalize="words" maxLength={80} textContentType="name" returnKeyType="done" onSubmitEditing={() => valid && void save()} />
      <Text style={formStyles.text}>2 ile 80 karakter arasında olmalı.</Text>
      <ErrorText>{error}</ErrorText>
      <Button title="Kaydet" onPress={save} busy={busy} disabled={!valid || trimmed === user.name} />
    </FormScreen>
  );
}
