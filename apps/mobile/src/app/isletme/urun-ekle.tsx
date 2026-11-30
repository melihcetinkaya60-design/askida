import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { createListingSchema, DIET_TAGS, DIET_TAG_LABELS, type Category, type DietTag, type UploadResponse } from '@askida/shared';

import { ListingPreview, StaffGate, StepIndicator, photoSrc } from '@/components/isletme/parts';
import { Button, Chips, ErrorText, Field, FormScreen, SectionTitle, formStyles } from '@/components/form';
import { Brand } from '@/constants/theme';
import { API_URL, api, errorMessage, getBusiness } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const STEPS = ['Fotoğraf', 'Ürün bilgisi', 'Son saat', 'Önizleme'];
const WINDOWS = [30, 60, 90, 120] as const;

/** İstanbul saatiyle bugün için yarım saatlik dilimler (şimdi + 30 dk sonrasından 23:30'a). */
function timeSlots(): { key: string; label: string }[] {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  const startMin = Math.ceil((h * 60 + m + 30) / 30) * 30;
  const out: { key: string; label: string }[] = [];
  for (let t = startMin; t <= 23 * 60 + 30; t += 30) {
    const hh = String(Math.floor(t / 60)).padStart(2, '0');
    const mm = String(t % 60).padStart(2, '0');
    out.push({ key: `${hh}:${mm}`, label: `${hh}:${mm}` });
  }
  return out;
}

const istanbulToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

/** Multipart yükleme (ilerleme için XHR). */
function uploadPhoto(uri: string, token: string, onProgress: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', { uri, name: 'foto.jpg', type: 'image/jpeg' } as unknown as Blob);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/panel/uploads`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onerror = () => reject(new Error('İnternet bağlantısı yok'));
    xhr.onload = () => {
      let data: Partial<UploadResponse> & { error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // gövde JSON değil
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url);
      else reject(new Error(data.error ?? 'Fotoğraf yüklenemedi'));
    };
    xhr.send(form);
  });
}

export default function UrunEkle() {
  return (
    <>
      <Stack.Screen options={{ title: 'Fazla ürün ekle' }} />
      <StaffGate>{(token) => <Wizard token={token} />}</StaffGate>
    </>
  );
}

function Wizard({ token }: { token: string }) {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [category, setCategory] = useState<Category | null>(null);

  const [localUri, setLocalUri] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [diets, setDiets] = useState<DietTag[]>([]);
  const [sizeInfo, setSizeInfo] = useState('');

  const [slots] = useState(timeSlots);
  const [until, setUntil] = useState<string | null>(null);
  const [priceText, setPriceText] = useState('');
  const [minutes, setMinutes] = useState<30 | 60 | 90 | 120>(60);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const businessId = user?.businessId;
  useEffect(() => {
    if (!businessId) return;
    let alive = true;
    getBusiness(businessId)
      .then((b) => alive && setCategory(b.category))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [businessId]);

  const pick = async (source: 'camera' | 'gallery') => {
    setPhotoError(null);
    try {
      const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setPhotoError(source === 'camera' ? 'Kamera izni verilmedi. Ayarlardan açabilir ya da galeriden seçebilirsin.' : 'Galeri izni verilmedi. Ayarlardan açabilirsin.');
        return;
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, quality: 1 };
      const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets[0]) return;
      const a = res.assets[0];
      const resize = Math.max(a.width, a.height) > 1600 ? (a.width >= a.height ? { width: 1600 } : { height: 1600 }) : null;
      const out = await ImageManipulator.manipulateAsync(a.uri, resize ? [{ resize }] : [], { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG });
      setLocalUri(out.uri);
      setPhotoUrl(null);
      await send(out.uri);
    } catch (e) {
      setPhotoError(errorMessage(e, 'Fotoğraf alınamadı'));
    }
  };

  const send = async (uri: string) => {
    setProgress(0);
    setPhotoError(null);
    try {
      setPhotoUrl(await uploadPhoto(uri, token, setProgress));
    } catch (e) {
      setPhotoError(errorMessage(e, 'Fotoğraf yüklenemedi'));
    } finally {
      setProgress(null);
    }
  };

  const priceKurus = priceText.trim() ? Math.round(Number(priceText.replace(',', '.')) * 100) : undefined;
  const priceInvalid = priceKurus !== undefined && (!Number.isFinite(priceKurus) || priceKurus < 100);
  const untilIso = until ? `${istanbulToday()}T${until}:00+03:00` : undefined;

  const input = {
    title,
    category: category ?? 'FOOD',
    quantity,
    ...(untilIso ? { availableUntil: untilIso } : {}),
    ...(priceKurus !== undefined && !priceInvalid ? { discountPriceKurus: priceKurus, discountMinutes: minutes } : {}),
    dietTags: diets,
    ...(sizeInfo.trim() ? { sizeInfo: sizeInfo.trim() } : {}),
    ...(photoUrl ? { photoUrl } : {}),
  };

  const canNext =
    step === 0 ? progress === null :
    step === 1 ? title.trim().length >= 2 :
    step === 2 ? !priceInvalid && (priceKurus === undefined || until !== null) :
    true;

  const publish = async () => {
    const parsed = createListingSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Geçersiz ürün bilgisi');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api<unknown>('/panel/listings', { method: 'POST', body: JSON.stringify(parsed.data) }, token);
      router.replace('/isletme');
    } catch (e) {
      setError(errorMessage(e, 'Yayınlanamadı'));
    } finally {
      setBusy(false);
    }
  };

  const toggleDiet = (t: DietTag) => setDiets((d) => (d.includes(t) ? d.filter((x) => x !== t) : [...d, t]));

  return (
    <FormScreen>
      <StepIndicator step={step} labels={STEPS} />

      {step === 0 && (
        <>
          <Text style={formStyles.text}>Ürünün fotoğrafı (isteğe bağlı) — ihtiyaç sahibi ne bırakıldığını görsün.</Text>
          {localUri ? <Image source={{ uri: localUri }} style={styles.photo} accessibilityLabel="Seçilen fotoğraf" /> : <View style={[styles.photo, styles.photoEmpty]}><Text style={formStyles.text}>Fotoğraf yok</Text></View>}
          {progress !== null && (
            <View style={{ gap: 6 }}>
              <View style={styles.track}><View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} /></View>
              <Text style={formStyles.text}>Yükleniyor… %{Math.round(progress * 100)}</Text>
            </View>
          )}
          <ErrorText>{photoError}</ErrorText>
          {localUri && !photoUrl && progress === null && photoError && <Button title="Yeniden dene" onPress={() => send(localUri)} />}
          {photoUrl && <Text style={{ color: Brand.leaf, fontWeight: '700' }}>Fotoğraf yüklendi ✓</Text>}
          <Button title="Fotoğraf çek" variant="outline" disabled={progress !== null} onPress={() => pick('camera')} />
          <Button title="Galeriden seç" variant="outline" disabled={progress !== null} onPress={() => pick('gallery')} />
        </>
      )}

      {step === 1 && (
        <>
          <Field label="Ürün adı" value={title} onChangeText={setTitle} maxLength={80} placeholder="Ör. Taze simit" />
          <Text style={styles.label}>Adet</Text>
          <View style={styles.stepper}>
            <Pressable accessibilityRole="button" accessibilityLabel="Adedi azalt" onPress={() => setQuantity((q) => Math.max(1, q - 1))} style={styles.stepBtn}><Text style={styles.stepBtnText}>−</Text></Pressable>
            <Text style={styles.qty} accessibilityLabel={`${quantity} adet`}>{quantity}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Adedi artır" onPress={() => setQuantity((q) => Math.min(200, q + 1))} style={styles.stepBtn}><Text style={styles.stepBtnText}>+</Text></Pressable>
          </View>
          <Text style={styles.label}>Etiketler</Text>
          <View style={styles.chips}>
            {DIET_TAGS.map((t) => (
              <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: diets.includes(t) }} onPress={() => toggleDiet(t)} style={[styles.chip, diets.includes(t) && styles.chipOn]}>
                <Text style={[styles.chipText, diets.includes(t) && { color: '#fff' }]}>{DIET_TAG_LABELS[t]}</Text>
              </Pressable>
            ))}
          </View>
          {category === 'CLOTHING' && <Field label="Beden / yaş" value={sizeInfo} onChangeText={setSizeInfo} maxLength={40} placeholder="Ör. 5-8 yaş" />}
        </>
      )}

      {step === 2 && (
        <>
          <SectionTitle>Bugün kaça kadar askıda?</SectionTitle>
          {slots.length === 0 ? (
            <Text style={formStyles.text}>Bugün için uygun saat kalmadı; süresiz eklenir.</Text>
          ) : (
            <Chips options={slots} value={until} onChange={setUntil} />
          )}
          <SectionTitle>Son saat indirimi (isteğe bağlı)</SectionTitle>
          <Text style={formStyles.text}>Kalan ürünler son saatte indirimli satılabilir. En az 1 TL.</Text>
          <Field label="İndirimli fiyat (TL)" value={priceText} onChangeText={setPriceText} keyboardType="decimal-pad" placeholder="Ör. 25" />
          {priceInvalid && <ErrorText>Fiyat en az 1 TL olmalı</ErrorText>}
          {priceKurus !== undefined && !priceInvalid && until === null && <ErrorText>İndirim için son saati seç</ErrorText>}
          {priceKurus !== undefined && (
            <>
              <Text style={styles.label}>İndirim son kaç dakikada başlasın?</Text>
              <Chips options={WINDOWS.map((w) => ({ key: String(w), label: `${w} dk` }))} value={String(minutes)} onChange={(k) => setMinutes(Number(k) as 30 | 60 | 90 | 120)} />
            </>
          )}
        </>
      )}

      {step === 3 && (
        <>
          <Text style={formStyles.text}>Ana ekranda böyle görünecek:</Text>
          <ListingPreview title={title} quantity={quantity} photoUri={localUri ?? (photoUrl ? photoSrc(photoUrl) : null)} endsAtLabel={until} discountPriceKurus={priceKurus && !priceInvalid ? priceKurus : null} dietTags={diets} sizeInfo={sizeInfo.trim() || null} />
          <ErrorText>{error}</ErrorText>
          {busy && <ActivityIndicator color={Brand.primary} />}
          <Button title="Askıya ekle" busy={busy} onPress={publish} />
        </>
      )}

      <View style={{ gap: 10, marginTop: 6 }}>
        {step < 3 && <Button title="Devam" disabled={!canNext} onPress={() => setStep(step + 1)} />}
        {step === 0 && <Button title="Fotoğrafsız devam" variant="outline" disabled={progress !== null || !!photoUrl} onPress={() => setStep(1)} />}
        {step > 0 && <Button title="Geri" variant="outline" disabled={busy} onPress={() => setStep(step - 1)} />}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, backgroundColor: '#eee' },
  photoEmpty: { alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: '#e5e0d8', overflow: 'hidden' },
  fill: { height: 8, backgroundColor: Brand.primary },
  label: { fontSize: 13, fontWeight: '600', color: Brand.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stepBtn: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: '#ccc', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 26, fontWeight: '700', color: Brand.ink },
  qty: { fontSize: 28, fontWeight: '800', color: Brand.ink, minWidth: 48, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipOn: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
});
