import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { Brand } from '@/constants/theme';
import { useA11y } from '@/lib/a11y';

/**
 * Uygulamanın ortak metin bileşeni: Büyük yazı ayarına göre fontSize/lineHeight'ı ölçekler,
 * Yüksek kontrast açıkken soluk gri metni koyulaştırır.
 */
export function Text({ style, ...props }: TextProps) {
  const { scale, highContrast, muted, ink } = useA11y();
  if (scale === 1 && !highContrast) return <RNText style={style} {...props} />;

  const flat = StyleSheet.flatten(style) ?? {};
  const extra: { fontSize?: number; lineHeight?: number; color?: string } = {};
  if (scale !== 1) {
    extra.fontSize = (flat.fontSize ?? 14) * scale;
    if (flat.lineHeight) extra.lineHeight = flat.lineHeight * scale;
  }
  if (highContrast) {
    if (flat.color === Brand.muted) extra.color = muted;
    else if (flat.color === Brand.ink || flat.color === undefined) extra.color = ink;
  }
  return <RNText style={[style, extra]} {...props} />;
}
