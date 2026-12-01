import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import Animated, { SlideInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/themed-text';
import { KindIcon, StatusTag } from '@/components/ui';
import { Brand } from '@/constants/theme';
import { formatDistance, hhmm, isDimmed, kindMeta, openDirections, pinColor, tagOf, unitsOf } from '@/lib/business-ui';
import type { BusinessX } from '@/lib/types-demo';

/**
 * Harita görünümü: durum rengine göre pin, pinin üstünde adet balonu. Pine dokununca dükkan seçilir:
 * pin büyür, harita ona kayar, alttan kart açılır (Detay + Yol tarifi). Haritaya dokunmak seçimi kaldırır.
 * Seçim üst ekranda tutulur; liste ↔ harita geçişinde korunur.
 */
export function BusinessMap({
  items,
  center,
  selectedId,
  onSelect,
}: {
  items: BusinessX[];
  center: { lat: number; lng: number } | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const lastMarkerPress = useRef(false);
  const selected = items.find((b) => b.id === selectedId) ?? null;

  // Harita yeniden açılırken seçili dükkan ortada başlar.
  const [initial] = useState(() => {
    const s = items.find((b) => b.id === selectedId);
    return { lat: s?.lat ?? center?.lat ?? 41.02, lng: s?.lng ?? center?.lng ?? 28.96 };
  });

  // Pin görünümü değişince (renk, adet, seçim) kısa süre izlenir, sonra durdurulur (performans + iOS'ta dokunma güvenilirliği).
  const sig = `${selectedId}|${items.map((b) => `${b.id}:${pinColor(b)}:${unitsOf(b)}`).join(',')}`;
  const [settledSig, setSettledSig] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSettledSig(sig), 600);
    return () => clearTimeout(t);
  }, [sig]);
  const tracking = settledSig !== sig;

  const pick = (b: BusinessX) => {
    lastMarkerPress.current = true;
    setTimeout(() => {
      lastMarkerPress.current = false;
    }, 350);
    onSelect(b.id);
    mapRef.current?.animateCamera({ center: { latitude: b.lat, longitude: b.lng } }, { duration: reduceMotion ? 0 : 350 });
  };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        showsUserLocation
        onPress={() => {
          // iOS'ta pin dokunuşu haritaya da yansıyabilir; hemen ardından gelen harita dokunuşunu yok say.
          if (lastMarkerPress.current) return;
          onSelect(null);
        }}
        initialRegion={{ latitude: initial.lat, longitude: initial.lng, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
      >
        {items.map((b) => {
          const color = pinColor(b);
          const on = b.id === selectedId;
          return (
            <Marker
              key={b.id}
              coordinate={{ latitude: b.lat, longitude: b.lng }}
              onPress={(e) => {
                e.stopPropagation?.();
                pick(b);
              }}
              zIndex={on ? 10 : 1}
              tracksViewChanges={tracking}
              accessibilityLabel={`${b.name}, ${tagOf(b).label}`}
            >
              <View style={styles.pinWrap}>
                <View style={[styles.bubble, { backgroundColor: color }, on && styles.bubbleOn]}>
                  <Text style={[styles.bubbleText, on && { fontSize: 16 }]}>{unitsOf(b)}</Text>
                </View>
                <View style={[styles.tip, { borderTopColor: color }, on && { borderTopWidth: 10 }]} />
              </View>
            </Marker>
          );
        })}
      </MapView>
      {selected && (
        <Animated.View
          key={selected.id}
          entering={reduceMotion ? undefined : SlideInDown.duration(220)}
          style={[styles.sheet, { bottom: Math.max(insets.bottom, 12) + 72 }]}
          accessibilityViewIsModal={false}
        >
          <View style={styles.row}>
            <KindIcon b={selected} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.name} numberOfLines={1}>
                {selected.name}
              </Text>
              <Text style={styles.meta} numberOfLines={2}>
                {[
                  `${unitsOf(selected)} ${kindMeta(selected).unit}`,
                  selected.distanceKm !== undefined ? formatDistance(selected.distanceKm) : selected.district,
                  selected.closesAt ? `${hhmm(selected.closesAt)}'e kadar` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            <StatusTag tag={tagOf(selected)} />
          </View>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${selected.name} detayı`}
              onPress={() => router.push(`/nokta/${selected.id}`)}
              style={[styles.btn, styles.btnPrimary, isDimmed(selected) && { backgroundColor: Brand.ink }]}
            >
              <Text style={styles.btnText}>Detay</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${selected.name} için yol tarifi`}
              onPress={() => openDirections(selected)}
              style={[styles.btn, styles.btnOutline]}
            >
              <Text style={[styles.btnText, { color: Brand.ink }]}>Yol tarifi</Text>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pinWrap: { alignItems: 'center' },
  bubble: { minWidth: 34, height: 34, borderRadius: 17, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  bubbleOn: { minWidth: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: Brand.ink },
  bubbleText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  tip: { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginTop: -2 },
  sheet: { position: 'absolute', left: 12, right: 12, gap: 12, backgroundColor: '#fff', borderRadius: 20, padding: 14, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 17, fontWeight: '800', color: Brand.ink },
  meta: { fontSize: 13, color: Brand.muted },
  actions: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, minHeight: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: Brand.primary },
  btnOutline: { borderWidth: 1.5, borderColor: Brand.ink, backgroundColor: '#fff' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
