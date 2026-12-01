import { Linking } from 'react-native';
import Constants from 'expo-constants';

import { FormScreen } from '@/components/form';
import { Group, ListRow } from '@/components/hesap/ui';
import { WEB_URL } from '@/lib/api';

const open = (url: string) => () => {
  Linking.openURL(url).catch(() => {});
};

export default function Hakkinda() {
  const version = Constants.expoConfig?.version ?? '—';
  return (
    <FormScreen>
      <Group title="Uygulama">
        <ListRow label="Nasıl çalışır?" href="/explore" />
        <ListRow label="Sürüm" value={version} />
      </Group>
      <Group title="Yasal">
        <ListRow label="KVKK aydınlatma metni" onPress={open(`${WEB_URL}/kvkk`)} />
        <ListRow label="Gizlilik politikası" onPress={open(`${WEB_URL}/gizlilik`)} />
        <ListRow label="Kullanım şartları" onPress={open(`${WEB_URL}/kullanim-sartlari`)} />
      </Group>
      <Group title="Destek ve kaynak">
        <ListRow label="Destek e-postası" value="destek@askida.app" onPress={open('mailto:destek@askida.app')} />
        <ListRow label="Açık kaynak (GitHub)" onPress={open('https://github.com/melihcetinkaya60-design/askida')} />
      </Group>
    </FormScreen>
  );
}
