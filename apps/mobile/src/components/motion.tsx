import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Brand } from '@/constants/theme';
import { tapLight } from '@/lib/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  pressedScale?: number;
  haptic?: boolean;
};

/** Basınca hafifçe küçülen, hafif titreşim veren Pressable. "Hareketi azalt" açıkken ölçeklemez. */
export function PressableScale({ style, children, pressedScale = 0.96, haptic = true, onPressIn, onPressOut, ...rest }: PressableScaleProps) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        if (!reduce) scale.set(withSpring(pressedScale, { damping: 18, stiffness: 320 }));
        if (haptic && !rest.disabled) tapLight();
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        if (!reduce) scale.set(withSpring(1, { damping: 14, stiffness: 260 }));
        onPressOut?.(e);
      }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Verilen gecikmeyle fade + yukarı kayma; `active` true olunca oynar, false olunca sıfırlanır. */
export function useEntrance(active: boolean, delay: number, reduce: boolean, distance = 18) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce) {
      p.set(active ? 1 : 0);
      return;
    }
    if (active) p.set(withDelay(delay, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })));
    else p.set(0);
  }, [active, delay, reduce, p]);
  return useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: (1 - p.get()) * distance }],
  }));
}

type BlobProps = {
  size: number;
  color: string;
  top?: number | `${number}%`;
  left?: number | `${number}%`;
  right?: number | `${number}%`;
  bottom?: number | `${number}%`;
  dx: number;
  dy: number;
  duration: number;
  reduce: boolean;
};

function Blob({ size, color, top, left, right, bottom, dx, dy, duration, reduce }: BlobProps) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.set(withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [reduce, duration, t]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: t.get() * dx }, { translateY: t.get() * dy }, { scale: 1 + t.get() * 0.08 }],
  }));
  return (
    <Animated.View
      style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, top, left, right, bottom }, style]}
    />
  );
}

/** Arka planda yavaşça kayan, marka renkli yumuşak şekiller. Dokunmayı engellemez. */
export function DriftingBlobs() {
  const reduce = useReducedMotion();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Blob size={260} color={Brand.primary + '26'} top={-70} right={-80} dx={-30} dy={40} duration={9000} reduce={reduce} />
      <Blob size={190} color={Brand.leaf + '1F'} bottom={90} left={-70} dx={40} dy={-30} duration={11000} reduce={reduce} />
      <Blob size={120} color="#F59F0033" top="42%" right={-30} dx={-24} dy={-34} duration={7500} reduce={reduce} />
    </View>
  );
}
