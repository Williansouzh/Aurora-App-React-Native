import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';

type Variant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const MAP: Record<Variant, string> = {
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
  info: colors.info,
  neutral: colors.muted,
};

export function AppBadge({ label, variant = 'neutral' }: { label: string; variant?: Variant }) {
  const color = MAP[variant];
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
