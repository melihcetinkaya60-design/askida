import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { DIET_TAG_LABELS, formatTRY, type DietTag } from '@askida/shared';

import { Brand } from '@/constants/theme';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth';

/** /panel/listings satırı (Prisma kaydı; yalnızca kullandığımız alanlar). */
export type PanelListing = {
  id: string;
  title: string;
  quantity: number;
  availableUntil: string | null;
  discountPriceKurus: number | null;
  dietTags: DietTag[];
  sizeInfo: string | null;
  photoUrl?: string | null;
};

export const photoSrc = (photoUrl: string) => (photoUrl.startsWith('http') ? photoUrl : `${API_URL}${photoUrl}`);

/** Yalnızca işletme sahibi ve kasiyer görebilir; diğerlerine açıklama + geri. */
export function StaffGate({ children }: { children: (token: string) => ReactNode }) {
  const { user, token, loading } = useAuth();
  if (loading) return <ActivityIndicator style={{ marginTop: 48 }} color={Brand.primary} />;
  if (!user || !token || (user.role !== 'BUSINESS_OWNER' && user.role !== 'CASHIER')) {
    return (
      <View style={styles.gate}>
        <Text style={styles.gateTitle}>Bu bölüm işletmelere özel</Text>
        <Text style={styles.gateText}>Kasiyer ekranı yalnızca işletme sahibi ve kasiyer hesaplarıyla açılır.</Text>
        <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.gateBtn}>
          <Text style={styles.gateBtnText}>Geri dön</Text>
        </Pressable>
      </View>
    );
  }
  return <>{children(token)}</>;
}

export function Tile({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'warn' }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.tileValue, tone === 'good' && { color: Brand.leaf }, tone === 'warn' && { color: '#c2410c' }]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export function StepIndicator({ step, labels }: { step: number; labels: string[] }) {
  return (
    <View accessible accessibilityLabel={`Adım ${step + 1} / ${labels.length}: ${labels[step]}`} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {labels.map((l, i) => (
          <View key={l} style={[styles.bar, i <= step && { backgroundColor: Brand.primary }]} />
        ))}
      </View>
      <Text style={styles.stepText}>
        {step + 1}/{labels.length} · {labels[step]}
      </Text>
    </View>
  );
}

/** Ana ekran kartıyla aynı görünüm: ürün görseli/harf, ad, meta, etiketler. */
export function ListingPreview({
  title,
  quantity,
  photoUri,
  endsAtLabel,
  discountPriceKurus,
  dietTags,
  sizeInfo,
}: {
  title: string;
  quantity: number;
  photoUri?: string | null;
  endsAtLabel?: string | null;
  discountPriceKurus?: number | null;
  dietTags: DietTag[];
  sizeInfo?: string | null;
}) {
  const meta = [`${quantity} adet askıda`, endsAtLabel ? `${endsAtLabel}'e kadar` : null, sizeInfo || null].filter(Boolean).join(' · ');
  return (
    <View style={styles.preview}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={styles.previewPhoto} accessibilityLabel="Ürün fotoğrafı" />
      ) : (
        <View style={[styles.previewPhoto, { backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 22 }}>{title.trim().charAt(0).toUpperCase() || '?'}</Text>
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.previewTitle} numberOfLines={2}>
          {title.trim() || 'Ürün adı'}
        </Text>
        <Text style={styles.previewMeta} numberOfLines={2}>
          {meta}
        </Text>
        {dietTags.length > 0 && (
          <Text style={styles.previewDiet} numberOfLines={1}>
            {dietTags.map((t) => DIET_TAG_LABELS[t]).join(' · ')}
          </Text>
        )}
        {discountPriceKurus ? <Text style={styles.previewPrice}>Son saat: {formatTRY(discountPriceKurus)}</Text> : null}
      </View>
    </View>
  );
}

export const istanbulHHMM = (iso: string) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

const styles = StyleSheet.create({
  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  gateTitle: { fontSize: 18, fontWeight: '700', color: Brand.ink, textAlign: 'center' },
  gateText: { fontSize: 14, color: Brand.muted, textAlign: 'center', lineHeight: 20 },
  gateBtn: { backgroundColor: Brand.primary, borderRadius: 999, minHeight: 48, paddingHorizontal: 28, justifyContent: 'center' },
  gateBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  tile: { flexBasis: '47%', flexGrow: 1, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#eee', padding: 14, gap: 2 },
  tileValue: { fontSize: 24, fontWeight: '800', color: Brand.ink },
  tileLabel: { fontSize: 13, color: Brand.muted },
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: '#e5e0d8' },
  stepText: { fontSize: 13, fontWeight: '700', color: Brand.ink },
  preview: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#eee' },
  previewPhoto: { width: 72, height: 72, borderRadius: 14, backgroundColor: '#eee' },
  previewTitle: { fontSize: 16, fontWeight: '700', color: Brand.ink },
  previewMeta: { fontSize: 13, color: Brand.muted },
  previewDiet: { fontSize: 12, color: Brand.leaf, fontWeight: '600' },
  previewPrice: { fontSize: 13, color: '#c2410c', fontWeight: '700' },
});
