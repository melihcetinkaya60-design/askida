import { StyleSheet, View } from 'react-native';

import { Brand } from '@/constants/theme';

export type ArtKind = 'donate' | 'take' | 'business';

const AMBER = '#F59F00';
const BOX = 220;

/** Basit şekillerden kurulmuş, emojisiz vektör tarzı çizimler. */
export function OnboardingArt({ kind }: { kind: ArtKind }) {
  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.backdrop, { backgroundColor: kind === 'take' ? Brand.leaf + '1A' : Brand.primary + '1A' }]} />
      {kind === 'donate' && <Donate />}
      {kind === 'take' && <Take />}
      {kind === 'business' && <Business />}
    </View>
  );
}

/** Askı çubuğundan sarkan üç etiket. */
function Donate() {
  const tags = [
    { left: 52, color: Brand.primary, rot: '-7deg', h: 64 },
    { left: 91, color: Brand.leaf, rot: '3deg', h: 76 },
    { left: 130, color: AMBER, rot: '8deg', h: 58 },
  ];
  return (
    <>
      <View style={[styles.abs, { top: 46, left: 38, width: 144, height: 10, borderRadius: 5, backgroundColor: Brand.ink }]} />
      <View style={[styles.abs, { top: 20, left: 104, width: 12, height: 28, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderWidth: 3, borderBottomWidth: 0, borderColor: Brand.ink }]} />
      {tags.map((t) => (
        <View key={t.left} style={[styles.abs, { top: 56, left: t.left, alignItems: 'center', transform: [{ rotate: t.rot }] }]}>
          <View style={{ width: 2, height: 16, backgroundColor: Brand.ink }} />
          <View style={{ width: 38, height: t.h, borderRadius: 10, backgroundColor: t.color }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#ffffffcc', alignSelf: 'center', marginTop: 8 }} />
          </View>
        </View>
      ))}
    </>
  );
}

/** Tenteli dükkân + QR benzeri kare ızgara. */
function Take() {
  return (
    <>
      <View style={[styles.abs, { top: 52, left: 40, width: 140, flexDirection: 'row', borderRadius: 12, overflow: 'hidden' }]}>
        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
          <View key={n} style={{ flex: 1, height: 34, backgroundColor: n % 2 === 0 ? Brand.primary : '#fff' }} />
        ))}
      </View>
      <View style={[styles.abs, { top: 86, left: 48, width: 124, height: 84, backgroundColor: '#fff', borderBottomLeftRadius: 10, borderBottomRightRadius: 10, borderWidth: 2, borderColor: '#eee' }]} />
      <View style={[styles.abs, { top: 112, left: 62, width: 32, height: 58, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: Brand.ink }]} />
      <View style={[styles.abs, { top: 104, left: 112, width: 48, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }]}>
        {[1, 1, 0, 0, 1, 1, 1, 0, 1].map((on, n) => (
          <View key={n} style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: on ? Brand.leaf : '#e9e5df' }} />
        ))}
      </View>
    </>
  );
}

/** Tezgâh, üst üste porsiyonlar ve onay işareti. */
function Business() {
  return (
    <>
      <View style={[styles.abs, { top: 128, left: 36, width: 148, height: 22, borderRadius: 8, backgroundColor: Brand.ink }]} />
      <View style={[styles.abs, { top: 150, left: 48, width: 124, height: 26, backgroundColor: '#fff', borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderWidth: 2, borderColor: '#eee' }]} />
      {[0, 1, 2].map((n) => (
        <View
          key={n}
          style={[styles.abs, { top: 112 - n * 18, left: 62 + n * 4, width: 60 - n * 6, height: 14, borderRadius: 7, backgroundColor: n === 1 ? AMBER : Brand.primary }]}
        />
      ))}
      <View style={[styles.abs, { top: 52, left: 128, width: 46, height: 46, borderRadius: 23, backgroundColor: Brand.leaf, alignItems: 'center', justifyContent: 'center' }]}>
        <View style={{ width: 20, height: 11, borderLeftWidth: 4, borderBottomWidth: 4, borderColor: '#fff', transform: [{ rotate: '-45deg' }, { translateY: -2 }] }} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  box: { width: BOX, height: BOX, alignSelf: 'center' },
  backdrop: { position: 'absolute', top: 6, left: 6, width: BOX - 12, height: BOX - 12, borderRadius: (BOX - 12) / 2 },
  abs: { position: 'absolute' },
});
