import { useState } from 'react';
import { ActivityIndicator, Alert } from 'react-native';
import { Stack } from 'expo-router';

import { Button, ErrorText, Field, FormScreen, SectionTitle, formStyles } from '@/components/form';
import { Group, ListRow } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { toList, type StaffMember } from '@/lib/hesap-types';
import { useApiData } from '@/lib/use-api';

export default function Kasiyerler() {
  const { user, token, loading } = useAuth();
  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user || !token || user.role !== 'BUSINESS_OWNER') {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Kasiyerleri yalnızca işletme sahibi yönetebilir.</Text>
      </FormScreen>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: 'Kasiyerler' }} />
      <Staff token={token} selfId={user.id} />
    </>
  );
}

function Staff({ token, selfId }: { token: string; selfId: string }) {
  const { data, error, loading, reload } = useApiData<unknown>('/panel/staff', token);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const list = toList<StaffMember>(data);
  const valid = name.trim().length >= 2 && /^\S+@\S+\.\S+$/.test(email.trim()) && password.length >= 8;

  async function add() {
    setBusy(true);
    setFormError(null);
    try {
      await api('/panel/staff', { method: 'POST', body: JSON.stringify({ name: name.trim(), email: email.trim(), password }) }, token);
      setName('');
      setEmail('');
      setPassword('');
      reload();
    } catch (e) {
      setFormError(errorMessage(e, 'Kasiyer eklenemedi'));
    } finally {
      setBusy(false);
    }
  }

  const remove = (m: StaffMember) =>
    Alert.alert('Kasiyer kaldırılsın mı?', `${m.name} artık işletme ekranına giremez.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/panel/staff/${encodeURIComponent(m.id)}`, { method: 'DELETE' }, token);
            reload();
          } catch (e) {
            Alert.alert('Kaldırılamadı', errorMessage(e));
          }
        },
      },
    ]);

  return (
    <FormScreen>
      <ErrorText>{error}</ErrorText>
      {loading ? (
        <ActivityIndicator color={Brand.primary} />
      ) : list.length === 0 ? (
        <Text style={formStyles.text}>Henüz kasiyer yok. Aşağıdan ekleyebilirsin.</Text>
      ) : (
        <Group title="Kasiyerler">
          {list.map((m) => (
            <ListRow
              key={m.id}
              label={m.name}
              value={m.id === selfId ? 'Sen' : (m.email ?? undefined)}
              danger={false}
              onPress={m.id === selfId ? undefined : () => remove(m)}
            />
          ))}
        </Group>
      )}
      {list.length > 0 && <Text style={formStyles.text}>Kaldırmak için kasiyere dokun. Kendini kaldıramazsın.</Text>}

      <SectionTitle>Kasiyer ekle</SectionTitle>
      <Field label="Ad" value={name} onChangeText={setName} autoCapitalize="words" maxLength={80} />
      <Field label="E-posta" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} />
      <Field label="Şifre (en az 8 karakter)" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
      <ErrorText>{formError}</ErrorText>
      <Button title="Kasiyer ekle" onPress={add} busy={busy} disabled={!valid} />
    </FormScreen>
  );
}
