import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';

import { Button, ErrorText, FormScreen, Segmented, formStyles } from '@/components/form';
import { Group, ListRow } from '@/components/hesap/ui';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isMfaChallenge, postJson, pushVerify, type MfaChallenge, type MfaChannel, type SecurityInfo } from '@/lib/mfa';
import { useApiData } from '@/lib/use-api';

type SecurityEx = SecurityInfo & { email?: string | null; emailVerified?: boolean; twoFactorChannel?: MfaChannel };

export default function Guvenlik() {
  const { user, token } = useAuth();
  const sec = useApiData<SecurityEx>(user ? '/me/security' : null, token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [override, setOverride] = useState<boolean | null>(null);
  const [channelOverride, setChannelOverride] = useState<MfaChannel | null>(null);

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
  const channel: MfaChannel = channelOverride ?? info.twoFactorChannel ?? 'SMS';
  const emailVerified = !!info.emailVerified;

  async function toggle(next: boolean) {
    if (next && !info.phoneVerified) {
      setError('İki adımlı doğrulamayı açmak için önce telefon numaranı doğrulamalısın.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await postJson<{ twoFactorEnabled?: boolean } | MfaChallenge>('/me/2fa', { enabled: next, channel }, token);
      if (isMfaChallenge(r)) {
        pushVerify(r as MfaChallenge, 'DISABLE_2FA');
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

  async function changeChannel(next: MfaChannel) {
    if (next === channel) return;
    setBusy(true);
    setError(null);
    try {
      await postJson('/me/2fa', { enabled: enabled, channel: next }, token);
      setChannelOverride(next);
      sec.reload();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : errorMessage(e, 'Ayar değiştirilemedi'));
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmail() {
    setBusy(true);
    setError(null);
    try {
      const r = await postJson<MfaChallenge>('/me/email/verify-start', {}, token);
      pushVerify(r, 'ADD_EMAIL');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : errorMessage(e, 'Kod gönderilemedi'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Group title="E-posta">
        <ListRow
          label="E-posta"
          value={info.email ?? user.email ?? 'Eklenmemiş'}
          right={
            (info.email ?? user.email) ? (
              <View style={[styles.badge, emailVerified ? styles.ok : styles.warn]}>
                <Text style={[styles.badgeText, { color: emailVerified ? Brand.leaf : '#c2410c' }]}>
                  {emailVerified ? 'Doğrulandı' : 'Doğrulanmadı'}
                </Text>
              </View>
            ) : null
          }
        />
      </Group>
      {!emailVerified && (info.email ?? user.email) && <Button title="E-postanı doğrula" onPress={verifyEmail} busy={busy} />}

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
        footer="Açıkken e-posta ve şifreyle girişte seçtiğin kanala gelen kod da istenir. Kapatmak için de kod gerekir."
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
      <Text style={formStyles.text}>Kod nereye gelsin?</Text>
      <Segmented<MfaChannel>
        options={[
          { key: 'SMS', label: 'SMS', disabled: busy || !info.phoneVerified },
          { key: 'EMAIL', label: 'E-posta', disabled: busy || !emailVerified },
        ]}
        value={channel}
        onChange={changeChannel}
      />
      {!emailVerified && <Text style={formStyles.text}>E-posta ile kod almak için önce e-postanı doğrula.</Text>}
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
