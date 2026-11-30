import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';

import { StaffGate } from '@/components/isletme/parts';
import { Button, Field } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';

/** QR içinde (düz kod, URL ya da "askida:hold:123456") ilk 6 haneli sayı. */
function parseHoldCode(data: string): string | null {
  const m = data.match(/(?<!\d)(\d{6})(?!\d)/);
  return m ? m[1] : null;
}

type Result = { ok: true; balance: number } | { ok: false; message: string } | null;

export default function Dus() {
  return (
    <>
      <Stack.Screen options={{ title: 'Kod / QR ile düş' }} />
      <StaffGate>{(token) => <Scanner token={token} />}</StaffGate>
    </>
  );
}

function Scanner({ token }: { token: string }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const busyRef = useRef(false);

  const redeem = async (holdCode: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const r = await api<{ balanceUnits: number }>('/panel/redeem', { method: 'POST', body: JSON.stringify({ holdCode }) }, token);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setResult({ ok: true, balance: r.balanceUnits });
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setResult({ ok: false, message: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setResult(null);
    setCode('');
    setHint(null);
    busyRef.current = false;
  };

  const onScan = ({ data }: { data: string }) => {
    const c = parseHoldCode(data);
    if (!c) {
      setHint('Bu QR bir ayırma kodu içermiyor.');
      return;
    }
    void redeem(c);
  };

  if (result) {
    const ok = result.ok;
    return (
      <View style={[styles.full, { backgroundColor: ok ? Brand.leaf : '#c92a2a' }]}>
        <Text style={styles.big}>{ok ? '✓' : '!'}</Text>
        <Text style={styles.title}>{ok ? 'Teslim edildi' : 'Düşülemedi'}</Text>
        <Text style={styles.sub}>{ok ? `Kalan bakiye: ${result.balance}` : result.message}</Text>
        <View style={styles.actions}>
          <Button title={ok ? 'Yeni okut' : 'Tekrar dene'} variant="outline" onPress={reset} />
          <Button title="Kasiyer ana ekranı" variant="dark" onPress={() => router.replace('/isletme')} />
        </View>
      </View>
    );
  }

  if (manual) {
    return (
      <View style={styles.form}>
        <Field label="6 haneli ayırma kodu" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} autoFocus />
        <Button title="Düş" busy={busy} disabled={code.length !== 6} onPress={() => redeem(code)} />
        <Button title="Kamerayla okut" variant="outline" onPress={() => setManual(false)} />
      </View>
    );
  }

  if (!permission) return <View style={styles.form} />;
  if (!permission.granted) {
    return (
      <View style={styles.form}>
        <Text style={styles.text}>
          {permission.canAskAgain ? 'QR okutmak için kamera iznine ihtiyacımız var.' : 'Kamera izni verilmedi. Ayarlardan açabilir ya da kodu elle girebilirsin.'}
        </Text>
        {permission.canAskAgain && <Button title="İzin iste" onPress={() => requestPermission()} />}
        <Button title="Kodu elle gir" variant="outline" onPress={() => setManual(true)} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={busy ? undefined : onScan} />
      <View style={styles.overlay}>
        <Text style={styles.hint}>{busy ? 'Düşülüyor…' : hint ?? 'Ayırma QR kodunu okut'}</Text>
        <View style={{ alignSelf: 'stretch' }}>
          <Button title="Kodu elle gir" variant="dark" onPress={() => setManual(true)} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  big: { fontSize: 96, color: '#fff', fontWeight: '800' },
  title: { fontSize: 28, color: '#fff', fontWeight: '800' },
  sub: { fontSize: 16, color: '#fff', textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 10, marginTop: 24 },
  form: { flex: 1, padding: 20, gap: 14, justifyContent: 'center' },
  text: { fontSize: 15, color: Brand.ink, textAlign: 'center' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 40, paddingHorizontal: 20, gap: 12, alignItems: 'center' },
  hint: { color: '#fff', fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 12, overflow: 'hidden', textAlign: 'center' },
});
