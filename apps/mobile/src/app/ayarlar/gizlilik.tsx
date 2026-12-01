import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Share, Switch } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Camera } from 'expo-camera';
import * as Location from 'expo-location';

import { ErrorText, FormScreen } from '@/components/form';
import { Group, ListRow } from '@/components/hesap/ui';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type Perm = 'granted' | 'denied' | 'undetermined' | null;
const permText = (p: Perm) => (p === null ? '—' : p === 'granted' ? 'Açık' : p === 'denied' ? 'Kapalı' : 'Sorulmadı');

export default function Gizlilik() {
  const { user, token, refresh } = useAuth();
  const [loc, setLoc] = useState<Perm>(null);
  const [cam, setCam] = useState<Perm>(null);
  const [story, setStory] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ayarlar uygulamasından dönünce izin durumu değişmiş olabilir; her odaklanmada tazele.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Location.getForegroundPermissionsAsync()
        .then((p) => alive && setLoc(p.status))
        .catch(() => {});
      Camera.getCameraPermissionsAsync()
        .then((p) => alive && setCam(p.status))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  const storyValue = story ?? (user as { storyConsentDefault?: boolean } | null)?.storyConsentDefault ?? false;
  const openSettings = () => {
    Linking.openSettings().catch(() => setError('Ayarlar açılamadı'));
  };

  async function toggleStory(v: boolean) {
    const prev = storyValue;
    setStory(v);
    setError(null);
    try {
      await api('/me', { method: 'PATCH', body: JSON.stringify({ name: user?.name, storyConsentDefault: v }) }, token);
      void refresh();
    } catch (e) {
      setStory(prev);
      setError(errorMessage(e, 'Kaydedilemedi'));
    }
  }

  async function exportData() {
    setBusy(true);
    setError(null);
    try {
      const data = await api<unknown>('/me/export', {}, token);
      await Share.share({ title: 'Askıda verilerim', message: JSON.stringify(data, null, 2) });
    } catch (e) {
      setError(errorMessage(e, 'Veriler alınamadı'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Group title="İzinler" footer="İzinleri iPhone Ayarları'ndan değiştirebilirsin.">
        <ListRow label="Konum" value={permText(loc)} onPress={openSettings} />
        <ListRow label="Kamera" value={permText(cam)} onPress={openSettings} />
        <ListRow label="Ayarlarda aç" onPress={openSettings} />
      </Group>

      {user && (
        <Group title="Hikâye paylaşımı" footer="Askı bıraktığında “hikâyemi paylaş” kutusunun varsayılan hâli. Her seferinde değiştirebilirsin.">
          <ListRow
            label="Varsayılan olarak açık"
            right={
              <Switch
                accessibilityLabel="Hikâye paylaşımı varsayılanı"
                value={storyValue}
                onValueChange={toggleStory}
                trackColor={{ true: Brand.primary }}
              />
            }
          />
        </Group>
      )}

      {user && (
        <Group title="Verilerim (KVKK)" footer="Profilin, bağışların, bildirimlerin, rozetlerin ve tercihlerin JSON olarak hazırlanır; paylaş menüsünden kaydedebilirsin.">
          <ListRow label="Verilerimi indir" onPress={busy ? undefined : exportData} right={busy ? <ActivityIndicator color={Brand.primary} /> : undefined} />
        </Group>
      )}
      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}
