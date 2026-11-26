import { useState } from 'react';
import { Text, View } from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  PILOT_DISTRICTS,
  businessRegisterSchema,
  type AuthResponse,
  type BusinessRegisterInput,
  type Category,
} from '@askida/shared';

import { Button, Chips, ErrorText, Field, FormScreen, SectionTitle, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { firstIssue } from '@/lib/forms';

const LOCATION_TIMEOUT_MS = 5000;
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ key: c, label: CATEGORY_LABELS[c] }));
const DISTRICT_OPTIONS = Object.keys(PILOT_DISTRICTS).map((d) => ({ key: d, label: d }));

type Coords = { lat: number; lng: number };

async function currentPosition(): Promise<Coords | null> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return null;
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS)),
    ]);
    return pos ? { lat: pos.coords.latitude, lng: pos.coords.longitude } : null;
  } catch {
    return null;
  }
}

/** "120", "120,50" → kuruş. Geçersizse NaN. */
function trToKurus(v: string): number {
  const n = Number(v.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : NaN;
}

export default function IsletmeKayit() {
  const { signIn } = useAuth();
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [bizName, setBizName] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locNote, setLocNote] = useState<string | null>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function useMyLocation() {
    setLocBusy(true);
    const c = await currentPosition();
    setLocBusy(false);
    if (c) {
      setCoords(c);
      setLocNote(`Konumun alındı (${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}).`);
    } else if (district) {
      setCoords(null);
      setLocNote(`Konum alınamadı; ${district} ilçe merkezi kullanılacak.`);
    } else {
      setCoords(null);
      setLocNote('Konum alınamadı; ilçe seçerseniz ilçe merkezi kullanılır.');
    }
  }

  async function submit() {
    if (!category) return setError('Kategori seçin');
    if (!district) return setError('İlçe seçin');
    const price = trToKurus(unitPrice);
    if (Number.isNaN(price)) return setError('Askıda birim bedeli geçersiz (10–2.000 TL)');
    // Konum alınmadıysa seçilen ilçenin merkezi kullanılır.
    const pos = coords ?? PILOT_DISTRICTS[district];
    const payload: BusinessRegisterInput = {
      owner: { name: ownerName, email, password, ...(phone.trim() ? { phone } : {}) },
      business: { name: bizName, taxNumber, category, district, address, lat: pos.lat, lng: pos.lng, unitPriceKurus: price },
    };
    const parsed = businessRegisterSchema.safeParse(payload);
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setBusy(true);
    setError(null);
    try {
      const resp = await api<AuthResponse>('/auth/business/register', { method: 'POST', body: JSON.stringify(parsed.data) });
      await signIn(resp);
      setSubmitted(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Başvuru gönderilemedi');
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <FormScreen>
        <Text style={{ fontSize: 48, textAlign: 'center' }}>✅</Text>
        <Text style={[formStyles.title, { textAlign: 'center' }]}>Başvurunuz alındı</Text>
        <Text style={[formStyles.text, { textAlign: 'center' }]}>Başvurunuz alındı. Onaylandığında işletmeniz haritada görünecek.</Text>
        <Button
          title="Hesabıma git"
          onPress={() => {
            router.dismissAll();
            router.replace('/hesabim');
          }}
        />
      </FormScreen>
    );
  }

  return (
    <FormScreen>
      <SectionTitle>Yetkili</SectionTitle>
      <Field label="Ad soyad" value={ownerName} onChangeText={setOwnerName} autoComplete="name" textContentType="name" />
      <Field label="E-posta" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
      <Field label="Şifre (en az 8 karakter)" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      <Field label="Telefon (isteğe bağlı)" value={phone} onChangeText={setPhone} placeholder="5XX XXX XX XX" keyboardType="phone-pad" autoComplete="tel" />

      <SectionTitle>İşletme</SectionTitle>
      <Field label="İşletme adı" value={bizName} onChangeText={setBizName} />
      <Field label="Vergi no / T.C. no" value={taxNumber} onChangeText={(t) => setTaxNumber(t.replace(/\D/g, '').slice(0, 11))} keyboardType="number-pad" maxLength={11} />
      <Text style={{ fontWeight: '600', color: Brand.ink, fontSize: 13 }}>Kategori</Text>
      <Chips options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      <Text style={{ fontWeight: '600', color: Brand.ink, fontSize: 13 }}>İlçe</Text>
      <Chips options={DISTRICT_OPTIONS} value={district} onChange={setDistrict} />
      <Field label="Adres" value={address} onChangeText={setAddress} multiline autoComplete="street-address" />
      <Field label="Askıda birim bedeli (TL)" value={unitPrice} onChangeText={setUnitPrice} keyboardType="decimal-pad" placeholder="Örn. 120" />
      <View style={{ gap: 6 }}>
        <Button title="Konumumu kullan" variant="outline" onPress={useMyLocation} busy={locBusy} />
        {locNote && <Text style={formStyles.text}>{locNote}</Text>}
        {!coords && !locNote && <Text style={formStyles.text}>Konum seçmezseniz seçtiğiniz ilçenin merkezi kullanılır.</Text>}
      </View>

      <ErrorText>{error}</ErrorText>
      <Button title="Başvuruyu gönder" onPress={submit} busy={busy} />
    </FormScreen>
  );
}
