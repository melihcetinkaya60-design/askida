import { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { router } from 'expo-router';
import {
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  type AuthResponse,
  type OtpRequestResponse,
  type SocialProvider,
} from '@askida/shared';

import { Button, ErrorText, Field, FormScreen, Segmented, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { firstIssue } from '@/lib/forms';
import { isMfaChallenge, pushVerify, type MfaChallengeResponse } from '@/lib/mfa';

type Tab = 'email' | 'phone';
const RESEND_SECONDS = 60;

const post = <T,>(path: string, body: unknown) => api<T>(path, { method: 'POST', body: JSON.stringify(body) });

export default function KullaniciGiris() {
  const { signIn } = useAuth();
  const [tab, setTab] = useState<Tab>('email');

  async function done(resp: AuthResponse) {
    await signIn(resp);
    router.dismissAll();
  }

  return (
    <FormScreen>
      <Segmented
        options={[
          { key: 'email', label: 'E-posta' },
          { key: 'phone', label: 'Telefon' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'email' ? <EmailForm onDone={done} /> : <PhoneForm onDone={done} />}
      <View style={styles.divider}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>veya</Text>
        <View style={styles.line} />
      </View>
      <SocialButtons onDone={done} />
    </FormScreen>
  );
}

function EmailForm({ onDone }: { onDone: (r: AuthResponse) => Promise<void> }) {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const parsed = register
      ? registerSchema.safeParse({ name, email, password, phone: regPhone })
      : loginSchema.safeParse({ email, password });
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setBusy(true);
    setError(null);
    try {
      const resp = await post<AuthResponse | MfaChallengeResponse>(register ? '/auth/register' : '/auth/login', parsed.data);
      if (isMfaChallenge(resp)) {
        pushVerify(resp, register ? 'REGISTER' : 'LOGIN');
        setBusy(false);
        return;
      }
      await onDone(resp);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'İşlem başarısız');
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 14 }}>
      {register && <Field label="Ad soyad" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />}
      <Field label="E-posta" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      {register && <Field label="Telefon (SMS ile doğrulanacak)" value={regPhone} onChangeText={setRegPhone} placeholder="5XX XXX XX XX" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />}
      <Field label={register ? 'Şifre (en az 8 karakter)' : 'Şifre'} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={register ? 'new-password' : 'password'} textContentType={register ? 'newPassword' : 'password'} />
      <ErrorText>{error}</ErrorText>
      <Button title={register ? 'Kayıt ol' : 'Giriş yap'} onPress={submit} busy={busy} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={register ? 'Zaten hesabın var mı? Giriş yap' : 'Hesabın yok mu? Kayıt ol'}
        onPress={() => {
          setRegister((r) => !r);
          setError(null);
        }}
      >
        <Text style={formStyles.link}>{register ? 'Zaten hesabın var mı? Giriş yap' : 'Hesabın yok mu? Kayıt ol'}</Text>
      </Pressable>
    </View>
  );
}

function PhoneForm({ onDone }: { onDone: (r: AuthResponse) => Promise<void> }) {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [sent, setSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Geri sayım: her saniye bir azalır; 0'da durur.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  async function requestCode() {
    const parsed = otpRequestSchema.safeParse({ phone });
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setBusy(true);
    setError(null);
    try {
      const r = await post<OtpRequestResponse>('/auth/otp/request', parsed.data);
      setSent(true);
      setDevCode(r.devCode ?? null);
      setSecondsLeft(RESEND_SECONDS);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kod gönderilemedi');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    const parsed = otpVerifySchema.safeParse({ phone, code, name: name.trim() || undefined });
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setBusy(true);
    setError(null);
    try {
      await onDone(await post<AuthResponse>('/auth/otp/verify', parsed.data));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Doğrulanamadı');
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 14 }}>
      <Field label="Telefon" value={phone} onChangeText={setPhone} placeholder="5XX XXX XX XX" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" editable={!sent} />
      {!sent ? (
        <>
          <ErrorText>{error}</ErrorText>
          <Button title="Kod gönder" onPress={requestCode} busy={busy} />
        </>
      ) : (
        <>
          {devCode && (
            <View style={styles.dev}>
              <Text style={styles.devText}>Geliştirme modu: kodunuz {devCode}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Kodu doldur" onPress={() => setCode(devCode)}>
                <Text style={styles.devLink}>Kodu doldur</Text>
              </Pressable>
            </View>
          )}
          <Field label="6 haneli kod" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} autoComplete="sms-otp" textContentType="oneTimeCode" />
          <Field label="Ad soyad (isteğe bağlı, ilk girişte)" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
          <ErrorText>{error}</ErrorText>
          <Button title="Doğrula" onPress={verify} busy={busy} />
          <Button
            title={secondsLeft > 0 ? `Kodu tekrar gönder (${secondsLeft} sn)` : 'Kodu tekrar gönder'}
            variant="outline"
            onPress={requestCode}
            disabled={secondsLeft > 0 || busy}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Numarayı değiştir"
            onPress={() => {
              setSent(false);
              setCode('');
              setDevCode(null);
              setSecondsLeft(0);
              setError(null);
            }}
          >
            <Text style={formStyles.link}>Numarayı değiştir</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function SocialButtons({ onDone }: { onDone: (r: AuthResponse) => Promise<void> }) {
  const [appleOk, setAppleOk] = useState(false);
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let alive = true;
    AppleAuthentication.isAvailableAsync()
      .then((ok) => alive && setAppleOk(ok))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const start = useCallback((provider: SocialProvider) => {
    // TODO(gerçek giriş): Apple → AppleAuthentication.signInAsync({ requestedScopes: [FULL_NAME, EMAIL] }) ile
    // credential.identityToken'ı idToken olarak gönder (ilk girişte fullName → name).
    // Google → expo-auth-session Google sağlayıcısı (clientId'ler hesap açılınca) ile id_token'ı idToken olarak gönder.
    // Hesaplar açılana kadar aşağıdaki geliştirme akışı kullanılır.
    Alert.alert(
      'Geliştirme modu',
      'Geliştirme modu: gerçek Apple/Google girişi hesap açıldıktan sonra etkinleşecek. Test e-postasıyla devam edebilirsin.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Test e-postasıyla devam et',
          onPress: () => {
            setError(null);
            setPending(provider);
          },
        },
      ],
    );
  }, []);

  async function confirm() {
    if (!pending) return;
    const mail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError('Geçerli bir e-posta girin');
    setBusy(true);
    setError(null);
    try {
      const resp = await post<AuthResponse>('/auth/social', { provider: pending, idToken: `mock:${mail}` });
      setPending(null);
      await onDone(resp);
    } catch (e) {
      // 501 dahil: API'nin Türkçe mesajı gösterilir.
      setError(e instanceof Error ? e.message : 'Giriş yapılamadı');
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      {appleOk && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={999}
          style={{ height: 50 }}
          onPress={() => start('apple')}
        />
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Google ile devam et" style={styles.google} onPress={() => start('google')}>
        <Text style={styles.googleText}>Google ile devam et</Text>
      </Pressable>

      <Modal visible={pending !== null} transparent animationType="fade" onRequestClose={() => setPending(null)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={formStyles.title}>Test girişi</Text>
            <Text style={formStyles.text}>Geliştirme modu: {pending === 'apple' ? 'Apple' : 'Google'} yerine test e-postası kullanılır.</Text>
            <Field label="Test e-postası" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
            <ErrorText>{error}</ErrorText>
            <Button title="Devam et" onPress={confirm} busy={busy} />
            <Button title="Vazgeç" variant="outline" onPress={() => setPending(null)} disabled={busy} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: '#ccc' },
  dividerText: { color: Brand.muted, fontSize: 13 },
  dev: { backgroundColor: '#FFF3BF', borderRadius: 10, padding: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  devText: { fontSize: 13, color: '#5c4a00', flexShrink: 1 },
  devLink: { fontSize: 13, fontWeight: '700', color: Brand.primary },
  google: { borderWidth: 1, borderColor: '#ccc', backgroundColor: '#fff', borderRadius: 999, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  googleText: { fontSize: 16, fontWeight: '600', color: Brand.ink },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: '#fff', borderRadius: 20, padding: 20, gap: 12 },
});
