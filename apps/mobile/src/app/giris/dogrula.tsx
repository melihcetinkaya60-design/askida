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
import { postJson, type MfaPurpose } from '@/lib/mfa';

const RESEND_SECONDS = 60;

const TITLES: Record<MfaPurpose, string> = {
  REGISTER: 'Telefonunu doğrula',
  LOGIN: 'Giriş için doğrulama',
  DISABLE_2FA: 'İki adımlı doğrulamayı kapat',
};

export default function Dogrula() {
  const { signIn, token } = useAuth();
  const params = useLocalSearchParams<{ challengeId?: string; phoneMasked?: string; purpose?: string; devCode?: string }>();
  const challengeId = params.challengeId ?? '';
  const purpose: MfaPurpose = params.purpose === 'LOGIN' || params.purpose === 'DISABLE_2FA' ? params.purpose : 'REGISTER';

  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(params.devCode ?? null);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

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
        purpose === 'DISABLE_2FA' ? token : undefined,
      );
      if (purpose === 'DISABLE_2FA') {
        Alert.alert('İki adımlı doğrulama kapatıldı', 'Girişte artık SMS kodu istenmeyecek.');
        router.back();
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

  async function resend() {
    setResending(true);
    setError(null);
    try {
      const r = await postJson<{ devCode?: string }>('/auth/resend', { challengeId });
      setDevCode(r.devCode ?? null);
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
      <Stack.Screen options={{ title: TITLES[purpose], gestureEnabled: false }} />
      <Text style={formStyles.title}>{TITLES[purpose]}</Text>
      <Text style={formStyles.text}>
        {params.phoneMasked ? `${params.phoneMasked} numarasına 6 haneli bir kod gönderdik.` : '6 haneli kodu gir.'}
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
        <Button title="Yeni kod iste" onPress={resend} busy={resending} />
      ) : (
        <Button
          title={secondsLeft > 0 ? `Kodu tekrar gönder (${secondsLeft} sn)` : 'Kodu tekrar gönder'}
          variant="outline"
          onPress={resend}
          disabled={secondsLeft > 0 || busy}
          busy={resending}
        />
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Vazgeç" onPress={() => router.back()} disabled={busy}>
        <Text style={formStyles.link}>Vazgeç</Text>
      </Pressable>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  dev: { backgroundColor: '#FFF3BF', borderRadius: 10, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  devText: { fontSize: 13, color: '#5c4a00', flexShrink: 1 },
  devLink: { fontSize: 13, fontWeight: '700', color: Brand.primary },
});
