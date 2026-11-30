import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { Brand } from '@/constants/theme';
import { openDirections, pinColor, unitsOf } from '@/lib/business-ui';
import type { BusinessX } from '@/lib/types-demo';
import { BusinessCard } from '@/components/business-card';

/**
 * Harita görünümü: durum rengine göre pin, pinin üstünde adet balonu,
 * dokununca alttan açılan kart (+ Yol tarifi). Haritaya dokunmak kartı kapatır.
 */
export function BusinessMap({ items, center }: { items: BusinessX[]; center: { lat: number; lng: number } | null }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = items.find((b) => b.id === selectedId) ?? null;

  return (
    <View style={{ flex: 1 }}>
      <MapView
        style={{ flex: 1 }}
        showsUserLocation
        onPress={() => setSelectedId(null)}
        initialRegion={{
          latitude: center?.lat ?? 41.02,
          longitude: center?.lng ?? 28.96,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {items.map((b) => {
          const color = pinColor(b);
          const n = unitsOf(b);
          return (
            <Marker
              key={`${b.id}-${color}-${n}-${b.id === selectedId}`}
              coordinate={{ latitude: b.lat, longitude: b.lng }}
              onPress={() => setSelectedId(b.id)}
              tracksViewChanges={false}
              accessibilityLabel={`${b.name}, ${n} askıda`}
            >
              <View style={styles.pinWrap}>
                <View style={[styles.bubble, { backgroundColor: color }, b.id === selectedId && styles.bubbleOn]}>
                  <Text style={styles.bubbleText}>{n}</Text>
                </View>
                <View style={[styles.tip, { borderTopColor: color }]} />
              </View>
            </Marker>
          );
        })}
      </MapView>
      {selected && (
        <View style={styles.sheet}>
          <BusinessCard b={selected} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${selected.name} için yol tarifi`}
            onPress={() => openDirections(selected)}
            style={styles.dir}
          >
            <Text style={styles.dirText}>Yol tarifi</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pinWrap: { alignItems: 'center' },
  bubble: { minWidth: 34, height: 34, borderRadius: 17, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  bubbleOn: { transform: [{ scale: 1.15 }] },
  bubbleText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  tip: { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 8, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginTop: -2 },
  sheet: { position: 'absolute', left: 12, right: 12, bottom: 16, gap: 8 },
  dir: { alignSelf: 'flex-end', minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 999, backgroundColor: Brand.ink },
  dirText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
