import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import type { AuthUser } from '@askida/shared';

import { PressableScale } from '@/components/motion';
import { Text } from '@/components/themed-text';
import { copy } from '@/constants/copy';
import { Brand } from '@/constants/theme';

export const ROLE_LABEL: Record<string, string> = {
  BENEFICIARY: 'İhtiyaç sahibi',
  CORPORATE: 'Kurumsal',
  DONOR: copy.donorRole,
  BUSINESS_OWNER: 'İşletme sahibi',
  CASHIER: 'Kasiyer',
  ADMIN: 'Yönetici',
};

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0]!.charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0) : '';
  return (first + last).toLocaleUpperCase('tr-TR');
}

/** Ortak profil başlığı: baş harfli daire, ad, rol rozeti, iletişim ve sağ üstte Ayarlar. */
export function HesapHeader({ user }: { user: AuthUser }) {
  const contact = user.email ?? user.phone;
  return (
    <View style={styles.header}>
      <View style={styles.avatar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text style={styles.avatarText}>{initialsOf(user.name)}</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.name} numberOfLines={1}>
          {user.name}
        </Text>
        <View style={styles.chip}>
          <Text style={styles.chipText}>{ROLE_LABEL[user.role] ?? user.role}</Text>
        </View>
        {contact ? (
          <Text style={styles.contact} numberOfLines={1}>
            {contact}
          </Text>
        ) : null}
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Ayarlar"
        hitSlop={8}
        onPress={() => router.push('/ayarlar' as Href)}
        style={styles.gear}
      >
        <Text style={styles.gearText}>⚙︎</Text>
      </PressableScale>
    </View>
  );
}

/** iOS tarzı gruplanmış liste kartı. */
export function Group({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean) as ReactNode[];
  return (
    <View style={{ gap: 6 }}>
      {title ? <Text style={styles.groupTitle}>{title}</Text> : null}
      <View style={styles.group}>
        {items.map((c, i) => (
          <View key={i} style={i > 0 ? styles.sep : undefined}>
            {c}
          </View>
        ))}
      </View>
      {footer ? <Text style={styles.footer}>{footer}</Text> : null}
    </View>
  );
}

/** Grup satırı: sol etiket, sağda değer ve (basılabilirse) ›. */
export function ListRow({
  label,
  value,
  href,
  onPress,
  badge,
  danger,
  right,
}: {
  label: string;
  value?: string | null;
  href?: string;
  onPress?: () => void;
  badge?: number;
  danger?: boolean;
  right?: ReactNode;
}) {
  const pressable = !!(href || onPress);
  const body = (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, danger && { color: '#c62828' }]}>{label}</Text>
      <View style={styles.rowRight}>
        {right}
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
        {value ? (
          <Text style={styles.rowValue} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {pressable && !danger ? <Text style={styles.chevron}>›</Text> : null}
      </View>
    </View>
  );
  if (!pressable) {
    return (
      <View accessible accessibilityLabel={value ? `${label}: ${value}` : label}>
        {body}
      </View>
    );
  }
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      pressedScale={0.985}
      haptic={false}
      onPress={() => (onPress ? onPress() : router.push(href as Href))}
    >
      {body}
    </PressableScale>
  );
}

/** Özet kartlarındaki sayı kutusu. */
export function StatTile({ label, value, tone }: { label: string; value: string; tone?: 'good' | 'warn' }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.tileValue, tone === 'good' && { color: Brand.leaf }, tone === 'warn' && { color: '#c2410c' }]}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

/** Düz bilgi/uyarı kartı. */
export function InfoCard({ title, children, tone }: { title?: string; children: ReactNode; tone?: 'warn' }) {
  return (
    <View style={[styles.info, tone === 'warn' && { backgroundColor: '#fff4e5', borderColor: '#f5d9b0' }]}>
      {title ? <Text style={styles.infoTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Brand.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: '800' },
  name: { fontSize: 22, fontWeight: '800', color: Brand.ink },
  chip: { alignSelf: 'flex-start', backgroundColor: '#fde8d8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  chipText: { color: '#a8440a', fontSize: 12, fontWeight: '700' },
  contact: { fontSize: 13, color: Brand.muted },
  gear: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee', alignItems: 'center', justifyContent: 'center' },
  gearText: { fontSize: 22, color: Brand.ink },
  groupTitle: { fontSize: 13, fontWeight: '600', color: Brand.muted, textTransform: 'uppercase', marginLeft: 16, letterSpacing: 0.4 },
  group: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#eee', overflow: 'hidden' },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#ddd' },
  footer: { fontSize: 12, color: Brand.muted, marginHorizontal: 16, lineHeight: 17 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  rowLabel: { fontSize: 16, color: Brand.ink, flexShrink: 1 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  rowValue: { fontSize: 15, color: Brand.muted, flexShrink: 1, textAlign: 'right' },
  chevron: { fontSize: 22, color: '#b8b0a6', marginTop: -2 },
  badge: { backgroundColor: Brand.primary, borderRadius: 999, minWidth: 22, paddingHorizontal: 6, paddingVertical: 1, alignItems: 'center' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '30%', minWidth: 96, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#eee', padding: 14, gap: 2 },
  tileValue: { fontSize: 24, fontWeight: '800', color: Brand.ink },
  tileLabel: { fontSize: 12, color: Brand.muted },
  info: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#eee', padding: 16, gap: 6 },
  infoTitle: { fontSize: 16, fontWeight: '700', color: Brand.ink },
});
