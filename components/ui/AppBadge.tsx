import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';

type Variant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

// Estados do design: texto semântico sobre fundo suave, raio 6
const MAP: Record<Variant, { fg: string; bg: string }> = {
  success: { fg: colors.success, bg: colors.successSoft },
  warning: { fg: colors.warning, bg: colors.warningSoft },
  danger: { fg: colors.danger, bg: colors.dangerSoft },
  info: { fg: colors.info, bg: colors.secondary },
  neutral: { fg: colors.faint, bg: colors.border },
};

export function AppBadge({ label, variant = 'neutral' }: { label: string; variant?: Variant }) {
  const { fg, bg } = MAP[variant];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  label: {
    fontSize: 12,
    fontFamily: typography.fontFamily.medium,
  },
});
