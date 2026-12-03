import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';

import { ErrorText, FormScreen, formStyles } from '@/components/form';
import { Group, ListRow } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isMfaChallenge, postJson, pushVerify, type MfaChallengeResponse, type SecurityInfo } from '@/lib/mfa';
import { useApiData } from '@/lib/use-api';

export default function Guvenlik() {
  const { user, token } = useAuth();
  const sec = useApiData<SecurityInfo>(user ? '/me/security' : null, token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [override, setOverride] = useState<boolean | null>(null);

  if (!user) return <FormScreen><Text style={formStyles.text}>Oturum açık değil.</Text></FormScreen>;
  if (sec.error && !sec.data) {
    return (
      <FormScreen>
        <ErrorText>{sec.error}</ErrorText>
      </FormScreen>
    );
  }
  if (!sec.data) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;

  const info = sec.data;
  const enabled = override ?? info.twoFactorEnabled;

  async function toggle(next: boolean) {
    if (next && !info.phoneVerified) {
      setError('İki adımlı doğrulamayı açmak için önce telefon numaranı doğrulamalısın.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await postJson<{ twoFactorEnabled?: boolean } | MfaChallengeResponse>('/me/2fa', { enabled: next }, token);
      if (isMfaChallenge(r)) {
        pushVerify(r, 'DISABLE_2FA');
      } else {
        setOverride(next);
        sec.reload();
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : errorMessage(e, 'Ayar değiştirilemedi'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Group title="Telefon">
        <ListRow
          label="Telefon"
          value={info.phone ?? 'Eklenmemiş'}
          right={
            info.phone ? (
              <View style={[styles.badge, info.phoneVerified ? styles.ok : styles.warn]}>
                <Text style={[styles.badgeText, { color: info.phoneVerified ? Brand.leaf : '#c2410c' }]}>
                  {info.phoneVerified ? 'Doğrulandı' : 'Doğrulanmadı'}
                </Text>
              </View>
            ) : null
          }
        />
      </Group>

      <Group
        title="İki adımlı doğrulama"
        footer="Açıkken e-posta ve şifreyle girişte telefonuna SMS ile gelen kod da istenir. Kapatmak için de SMS kodu gerekir."
      >
        <ListRow
          label="İki adımlı doğrulama"
          right={
            <Switch
              value={enabled}
              onValueChange={toggle}
              disabled={busy}
              accessibilityLabel="İki adımlı doğrulama"
              trackColor={{ true: Brand.primary }}
            />
          }
        />
      </Group>
      {!info.phoneVerified && <Text style={formStyles.text}>Telefonun doğrulanmadığı için iki adımlı doğrulamayı açamazsın.</Text>}
      <ErrorText>{error}</ErrorText>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  ok: { backgroundColor: '#e6f4ea' },
  warn: { backgroundColor: '#fff1e6' },
  badgeText: { fontSize: 12, fontWeight: '700' },
});
