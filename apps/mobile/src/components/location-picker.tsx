import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useReducedMotion } from 'react-native-reanimated';
import { PILOT_DISTRICTS } from '@askida/shared';

import { Button } from '@/components/form';
import { Text } from '@/components/themed-text';
import { Brand } from '@/constants/theme';

export type Coords = { lat: number; lng: number };

const LOCATION_TIMEOUT_MS = 5000;
const DEFAULT_CENTER: Coords = { lat: 41.02, lng: 28.96 };
const DELTA = 0.01;
const PIN_H = 40;

async function currentPosition(): Promise<{ coords: Coords | null; denied: boolean }> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return { coords: null, denied: true };
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), LOCATION_TIMEOUT_MS)),
    ]);
    return { coords: pos ? { lat: pos.coords.latitude, lng: pos.coords.longitude } : null, denied: false };
  } catch {
    return { coords: null, denied: false };
  }
}

/**
 * Konum seçici: harita sabit bir merkez iğnesinin altında kayar; iğnenin gösterdiği nokta seçilen konumdur.
 * `value` seçilmiş konumdur (yoksa null). `district` verilirse ve henüz konum seçilmediyse harita ilçe merkezine gider.
 */
export function LocationPicker({
  value,
  onChange,
  district,
}: {
  value: Coords | null;
  onChange: (c: Coords) => void;
  district?: string | null;
}) {
  const reduceMotion = useReducedMotion();
  const mapRef = useRef<MapView>(null);
  const touchedRef = useRef(value !== null);
  const [initial] = useState<Coords>(() => value ?? (district ? PILOT_DISTRICTS[district] : undefined) ?? DEFAULT_CENTER);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const fallback = district ? (PILOT_DISTRICTS[district] ?? null) : null;
  const fbLat = fallback?.lat;
  const fbLng = fallback?.lng;

  const goTo = (c: Coords) => {
    mapRef.current?.animateToRegion(
      { latitude: c.lat, longitude: c.lng, latitudeDelta: DELTA, longitudeDelta: DELTA },
      reduceMotion ? 0 : 450,
    );
  };

  // Konum seçilmediyse ilçe değişince harita ilçe merkezine kayar.
  useEffect(() => {
    if (touchedRef.current || fbLat === undefined || fbLng === undefined) return;
    mapRef.current?.animateToRegion(
      { latitude: fbLat, longitude: fbLng, latitudeDelta: DELTA * 3, longitudeDelta: DELTA * 3 },
      reduceMotion ? 0 : 450,
    );
  }, [fbLat, fbLng, reduceMotion]);

  const onRegionDone = (r: Region) => {
    // İlk yerleşimde (kullanıcı dokunmadan) seçim yapılmış sayılmaz.
    if (!touchedRef.current) return;
    onChange({ lat: r.latitude, lng: r.longitude });
  };

  async function useMyLocation() {
    setBusy(true);
    setNote(null);
    const { coords, denied } = await currentPosition();
    setBusy(false);
    if (coords) {
      touchedRef.current = true;
      onChange(coords);
      goTo(coords);
      setNote('Konumun alındı. İğneyi kaydırarak ince ayar yapabilirsin.');
    } else {
      setNote(
        denied
          ? 'Konum izni verilmedi. Haritayı kaydırarak konumu seçebilirsin.'
          : fallback
            ? `Konum alınamadı; haritayı kaydırabilir ya da ${district} ilçe merkezini kullanabilirsin.`
            : 'Konum alınamadı. Haritayı kaydırarak konumu seçebilirsin.',
      );
    }
  }

  const shown = value ?? fallback;

  return (
    <View style={styles.wrap}>
      <View style={styles.mapBox}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: initial.lat, longitude: initial.lng, latitudeDelta: DELTA * 3, longitudeDelta: DELTA * 3 }}
          showsUserLocation
          onPanDrag={() => {
            touchedRef.current = true;
          }}
          onRegionChangeComplete={onRegionDone}
          accessibilityLabel="Konum seçme haritası. Haritayı kaydırarak iğneyi istediğin yere getir."
        />
        <View pointerEvents="none" style={styles.pinLayer} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={styles.pin}>
            <View style={styles.pinHead} />
            <View style={styles.pinTip} />
          </View>
          <View style={styles.shadowDot} />
        </View>
      </View>
      <Text style={styles.label} accessibilityLiveRegion="polite">
        {value
          ? `Seçilen konum: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
          : shown
            ? `İlçe merkezi kullanılacak: ${district}. Haritayı kaydırarak değiştirebilirsin.`
            : 'Haritayı kaydırarak iğneyi işletmenin olduğu yere getir.'}
      </Text>
      <Button title="Konumumu kullan" variant="outline" onPress={useMyLocation} busy={busy} />
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  mapBox: { height: 280, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#ddd', backgroundColor: '#eee' },
  // İğnenin ucu tam harita merkezinde olsun diye yukarı kaydırılır.
  pinLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  pin: { alignItems: 'center', marginBottom: 50 },
  pinHead: { width: 28, height: 28, borderRadius: 14, backgroundColor: Brand.primary, borderWidth: 3, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
  pinTip: { width: 3, height: PIN_H - 28 + 12, backgroundColor: Brand.primary, marginTop: -2 },
  shadowDot: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.35)' },
  label: { fontSize: 13, fontWeight: '600', color: Brand.ink },
  note: { fontSize: 13, color: Brand.muted },
});
