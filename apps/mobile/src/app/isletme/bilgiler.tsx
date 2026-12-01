import { useState } from 'react';
import { router, Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { openingHoursSchema, PILOT_DISTRICTS, type OpeningHours } from '@askida/shared';

import { Button, Chips, ErrorText, Field, FormScreen, SectionTitle, formStyles } from '@/components/form';
import { LocationPicker, type Coords } from '@/components/location-picker';
import { HoursEditor, fromDraft, toDraft, type HoursDraft } from '@/components/isletme/hours-editor';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useApiData } from '@/lib/use-api';

type Summary = {
  business: {
    name: string;
    address?: string | null;
    district?: string | null;
    unitPriceKurus: number;
    openingHours?: OpeningHours | null;
    lat?: number | null;
    lng?: number | null;
  };
};

export default function Bilgiler() {
  const { user, token, loading } = useAuth();
  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user || !token || user.role !== 'BUSINESS_OWNER') {
    return (
      <FormScreen>
        <Text style={formStyles.text}>İşletme bilgilerini yalnızca işletme sahibi düzenleyebilir.</Text>
      </FormScreen>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: 'İşletme bilgileri' }} />
      <Loader token={token} />
    </>
  );
}

function Loader({ token }: { token: string }) {
  const { data, error } = useApiData<Summary>('/panel/summary', token);
  if (error && !data) return <FormScreen><ErrorText>{error}</ErrorText></FormScreen>;
  if (!data) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  // Form, ilk yanıtla başlatılır (state başlangıç değeri); sonraki odaklanmalar yazdıklarını ezmez.
  return <Form token={token} initial={data.business} />;
}

function Form({ token, initial }: { token: string; initial: Summary['business'] }) {
  const [name, setName] = useState(initial.name);
  const [address, setAddress] = useState(initial.address ?? '');
  const [district, setDistrict] = useState<string | null>(initial.district ?? null);
  const [price, setPrice] = useState(String(initial.unitPriceKurus / 100).replace('.', ','));
  const [hours, setHours] = useState<HoursDraft>(() => toDraft(initial.openingHours));
  const [coords, setCoords] = useState<Coords | null>(
    initial.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function save() {
    setError(null);
    setSaved(false);
    const tl = Number(price.replace(',', '.'));
    const kurus = Math.round(tl * 100);
    if (name.trim().length < 2) return setError('İşletme adı en az 2 karakter olmalı');
    if (!Number.isFinite(tl) || kurus < 1000 || kurus > 200000) return setError('Birim bedeli 10 ile 2.000 TL arasında olmalı');
    if (address.trim() && address.trim().length < 5) return setError('Adres en az 5 karakter olmalı');
    const parsed = openingHoursSchema.safeParse(fromDraft(hours));
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Geçersiz çalışma saatleri');
    setBusy(true);
    try {
      await api(
        '/panel/business',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: name.trim(),
            ...(address.trim() ? { address: address.trim() } : {}),
            ...(district ? { district } : {}),
            unitPriceKurus: kurus,
            ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
            openingHours: parsed.data,
          }),
        },
        token,
      );
      setSaved(true);
    } catch (e) {
      setError(errorMessage(e, 'Kaydedilemedi'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Field label="İşletme adı" value={name} onChangeText={setName} autoCapitalize="words" maxLength={80} />
      <Field label="Adres" value={address} onChangeText={setAddress} autoCapitalize="sentences" maxLength={200} />
      <Text style={{ fontSize: 13, fontWeight: '600', color: Brand.ink }}>İlçe</Text>
      <Chips options={Object.keys(PILOT_DISTRICTS).map((d) => ({ key: d, label: d }))} value={district} onChange={setDistrict} />
      <Field label="Askıda birim bedeli (TL)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      <SectionTitle>Konum</SectionTitle>
      <LocationPicker value={coords} onChange={setCoords} district={district} />
      <Text style={formStyles.text}>Vergi numarası buradan değiştirilemez.</Text>

      <SectionTitle>Çalışma saatleri</SectionTitle>
      <Text style={formStyles.text}>&quot;Şu an açık&quot; filtresi bu saatlere göre çalışır (İstanbul saati). Gün boşsa kapalı sayılır; kapanış açılıştan küçükse gece yarısını geçer.</Text>
      <HoursEditor value={hours} onChange={setHours} />

      <ErrorText>{error}</ErrorText>
      {saved ? <Text style={{ color: Brand.leaf, fontWeight: '600' }}>Kaydedildi.</Text> : null}
      <Button title="Kaydet" onPress={save} busy={busy} />
      <Button title="Geri" variant="outline" onPress={() => router.back()} />
    </FormScreen>
  );
}
