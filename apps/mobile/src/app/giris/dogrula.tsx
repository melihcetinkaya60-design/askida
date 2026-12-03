import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import type { AuthResponse } from '@askida/shared';

import { CodeInput } from '@/components/code-input';
import { Button, ErrorText, FormScreen, formStyles } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { ApiError, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { isMfaChallenge, postJson, replaceVerifyParams, type MfaChallenge, type MfaChannel, type MfaPurpose, type MfaStep } from '@/lib/mfa';

const RESEND_SECONDS = 60;

const TITLES: Record<MfaPurpose, string> = {
  REGISTER: 'Telefonunu doğrula',
  LOGIN: 'Giriş için doğrulama',
  DISABLE_2FA: 'İki adımlı doğrulamayı kapat',
  ADD_EMAIL: 'E-postanı doğrula',
};

type Dest = { challengeId: string; channel: MfaChannel; destination: string };

export default function Dogrula() {
  const { signIn, token, refresh } = useAuth();
  const params = useLocalSearchParams<{ challengeId?: string; destination?: string; channel?: string; step?: string; purpose?: string; devCode?: string }>();
  const challengeId = params.challengeId ?? '';
  const purpose: MfaPurpose =
    params.purpose === 'LOGIN' || params.purpose === 'DISABLE_2FA' || params.purpose === 'ADD_EMAIL' ? params.purpose : 'REGISTER';
  const paramChannel: MfaChannel = params.channel === 'EMAIL' ? 'EMAIL' : 'SMS';
  const step: MfaStep = params.step === 'EMAIL' ? 'EMAIL' : params.step === 'LOGIN' ? 'LOGIN' : 'PHONE';

  const [code, setCode] = useState('');
  const [devCodeState, setDevCodeState] = useState<{ id: string; value: string | null } | null>(null);
  // Yeniden gönderimde kanal/hedef değişebilir; yalnızca aynı challenge için geçerli.
  const [resent, setResent] = useState<Dest | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const view: Dest = resent && resent.challengeId === challengeId ? resent : { challengeId, channel: paramChannel, destination: params.destination ?? '' };
  const devCode = devCodeState && devCodeState.id === challengeId ? devCodeState.value : params.devCode || null;
  const isEmail = view.channel === 'EMAIL';
  const emailStep = step === 'EMAIL' || purpose === 'ADD_EMAIL';
  const title = emailStep ? 'E-postanı doğrula' : TITLES[purpose];
  const needsToken = purpose === 'DISABLE_2FA' || purpose === 'ADD_EMAIL';

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  function fail(msg: string) {
    setError(msg);
    setCode('');
    setShakeKey((k) => k + 1);
  }

  async function verify(value: string) {
    if (busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      const resp = await postJson<AuthResponse | Record<string, unknown>>(
        '/auth/verify',
        { challengeId, code: value },
        needsToken ? token : undefined,
      );
      if (purpose === 'DISABLE_2FA') {
        Alert.alert('İki adımlı doğrulama kapatıldı', 'Girişte artık doğrulama kodu istenmeyecek.');
        router.back();
        return;
      }
      if (purpose === 'ADD_EMAIL') {
        await refresh();
        setBusy(false);
        Alert.alert('E-posta doğrulandı', 'E-posta adresin doğrulandı.');
        router.back();
        return;
      }
      if (isMfaChallenge(resp)) {
        // Kayıtta sıradaki adım (E-posta): aynı ekranı yeni challenge ile yenile.
        const next = resp as unknown as MfaChallenge;
        setCode('');
        setExpired(false);
        setSecondsLeft(RESEND_SECONDS);
        setResent(null);
        setBusy(false);
        replaceVerifyParams(next, purpose);
        return;
      }
      const auth = resp as AuthResponse;
      await signIn(auth);
      router.dismissAll();
      if (auth.user.role === 'BUSINESS_OWNER' || auth.user.role === 'CASHIER') router.replace('/hesabim');
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.status === 410) {
        setExpired(true);
        fail('Kodun süresi doldu. Yeni bir kod iste.');
      } else if (e instanceof ApiError && e.status === 429) {
        fail('Çok fazla hatalı deneme. Yeni bir kod isteyip tekrar dene.');
        setExpired(true);
      } else if (e instanceof ApiError && e.status === 400) {
        fail(e.message && e.message !== 'Beklenmeyen hata' ? e.message : 'Kod hatalı, tekrar dene.');
      } else {
        setError(errorMessage(e, 'Doğrulanamadı'));
      }
    }
  }

  async function resend(channel?: MfaChannel) {
    setResending(true);
    setError(null);
    try {
      const r = await postJson<MfaChallenge>('/auth/resend', channel ? { challengeId, channel } : { challengeId });
      setDevCodeState({ id: challengeId, value: r.devCode ?? null });
      setResent({
        challengeId,
        channel: r.channel ?? channel ?? view.channel,
        destination: r.destinationMasked ?? r.phoneMasked ?? view.destination,
      });
      setCode('');
      setExpired(false);
      setSecondsLeft(RESEND_SECONDS);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        setError('Çok sık kod istedin. Biraz bekleyip tekrar dene.');
        setSecondsLeft(RESEND_SECONDS);
      } else if (e instanceof ApiError && e.status === 410) {
        setError('Bu doğrulama geçersiz hale geldi. Geri dönüp işlemi baştan başlat.');
      } else {
        setError(errorMessage(e, 'Kod gönderilemedi'));
      }
    } finally {
      setResending(false);
    }
  }

  if (!challengeId) {
    return (
      <FormScreen>
        <Text style={formStyles.text}>Doğrulama oturumu bulunamadı. Lütfen işlemi baştan başlat.</Text>
        <Button title="Geri dön" onPress={() => router.back()} />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <Stack.Screen options={{ title, gestureEnabled: false }} />
      {purpose === 'REGISTER' && (
        <View style={styles.progress} accessibilityLabel={`Adım ${emailStep ? 2 : 1} / 2`}>
          {(['Telefon', 'E-posta'] as const).map((label, i) => {
            const active = (i === 1) === emailStep;
            const done = i === 0 && emailStep;
            return (
              <View key={label} style={styles.progressItem}>
                <View style={[styles.bar, (active || done) && styles.barOn]} />
                <Text style={[styles.progressText, active && { color: Brand.primary, fontWeight: '700' }]}>
                  {`${i + 1}/2 ${label}`}
                </Text>
              </View>
            );
          })}
        </View>
      )}
      <Text style={formStyles.title}>{title}</Text>
      <Text style={formStyles.text}>
        {isEmail ? '✉️ ' : '📱 '}
        {view.destination
          ? `${view.destination} ${isEmail ? 'adresine' : 'numarasına'} 6 haneli kod gönderdik`
          : '6 haneli kodu gir.'}
      </Text>

      {devCode && (
        <View style={styles.dev}>
          <Text style={styles.devText}>Geliştirme modu: kodunuz {devCode}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kodu doldur"
            onPress={() => {
              setCode(devCode);
              void verify(devCode);
            }}
          >
            <Text style={styles.devLink}>Kodu doldur</Text>
          </Pressable>
        </View>
      )}

      <View style={{ marginVertical: 8 }}>
        <CodeInput value={code} onChange={setCode} onComplete={verify} shakeKey={shakeKey} hasError={!!error} editable={!busy} />
      </View>

      <ErrorText>{error}</ErrorText>
      <Button title="Doğrula" onPress={() => verify(code)} busy={busy} disabled={code.length !== 6} />
      {expired ? (
        <Button title="Yeni kod iste" onPress={() => resend()} busy={resending} />
      ) : (
        <Button
          title={secondsLeft > 0 ? `Kodu tekrar gönder (${secondsLeft} sn)` : 'Kodu tekrar gönder'}
          variant="outline"
          onPress={() => resend()}
          disabled={secondsLeft > 0 || busy}
          busy={resending}
        />
      )}
      {purpose === 'LOGIN' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isEmail ? 'Kodu SMS ile gönder' : 'Kodu e-postayla gönder'}
          onPress={() => resend(isEmail ? 'SMS' : 'EMAIL')}
          disabled={resending || busy}
        >
          <Text style={formStyles.link}>{isEmail ? 'Kodu SMS ile gönder' : 'Kodu e-postayla gönder'}</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Vazgeç" onPress={() => router.back()} disabled={busy}>
        <Text style={formStyles.link}>Vazgeç</Text>
      </Pressable>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 8 },
  progressItem: { flex: 1, gap: 4 },
  bar: { height: 4, borderRadius: 2, backgroundColor: '#d9d9d9' },
  barOn: { backgroundColor: Brand.primary },
  progressText: { fontSize: 12, color: '#777' },
  dev: { backgroundColor: '#FFF3BF', borderRadius: 10, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  devText: { fontSize: 13, color: '#5c4a00', flexShrink: 1 },
  devLink: { fontSize: 13, fontWeight: '700', color: Brand.primary },
});
