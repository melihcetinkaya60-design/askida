import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';

import { Brand } from '@/constants/theme';
import { getBusinessBySlug } from '@/lib/api';

const SLUG_RE = /^[a-z0-9-]{3,40}$/;

/** URL'nin yolunda /q/<slug> varsa ya da düz slug ise slug'ı döndürür. */
function parseSlug(data: string): string | null {
  const text = data.trim();
  const m = text.match(/\/q\/([a-z0-9-]{3,40})(?:[/?#]|$)/);
  if (m) return m[1];
  return SLUG_RE.test(text) ? text : null;
}

export default function Tara() {
  const [permission, requestPermission] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  if (!permission) return <View style={styles.center} />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>
          {permission.canAskAgain
            ? 'QR okutmak için kamera iznine ihtiyacımız var.'
            : 'Kamera izni verilmedi. QR okutmak için ayarlardan kamera iznini açın.'}
        </Text>
        <Pressable style={styles.button} onPress={() => requestPermission()}>
          <Text style={styles.buttonText}>İzin iste</Text>
        </Pressable>
      </View>
    );
  }

  const onScan = async ({ data }: { data: string }) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const slug = parseSlug(data);
      if (!slug) throw new Error('invalid');
      const b = await getBusinessBySlug(slug);
      router.replace(`/nokta/${b.id}`);
    } catch {
      setError('Bu QR kodu Askıda noktasına ait değil ya da bulunamadı.');
      setTimeout(() => {
        busyRef.current = false;
        setBusy(false);
      }, 1500);
    }
  };

  return (
    <View style={styles.fill}>
      <CameraView
        style={styles.fill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={busy ? undefined : onScan}
      />
      <View style={styles.overlay} pointerEvents="none">
        <Text style={styles.hint}>{busy && !error ? 'Aranıyor…' : 'Kasadaki ya da vitrindeki QR kodunu okutun'}</Text>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  text: { fontSize: 15, color: Brand.ink, textAlign: 'center' },
  button: { backgroundColor: Brand.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999 },
  buttonText: { color: '#fff', fontWeight: '700' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 48, alignItems: 'center', gap: 8, paddingHorizontal: 24 },
  hint: { color: '#fff', fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 12, overflow: 'hidden' },
  error: { color: '#fff', backgroundColor: '#c92a2a', padding: 10, borderRadius: 12, overflow: 'hidden', textAlign: 'center' },
});
