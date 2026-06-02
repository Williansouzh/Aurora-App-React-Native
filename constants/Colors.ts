import { colors } from '@/theme/colors';

const C = {
  dark: {
    background: colors.backgroundDark,
    surface: colors.cardDark,
    card: colors.cardDark,
    primary: colors.primary,
    primaryLight: '#818CF8',
    accent: '#14B8A6',
    success: colors.success,
    warning: colors.warning,
    error: colors.danger,
    text: colors.foregroundDark,
    textSecondary: colors.mutedDark,
    border: colors.borderDark,
    tint: colors.primary,
    tabIconDefault: colors.mutedDark,
    tabIconSelected: colors.primary,
  },
  light: {
    background: colors.background,
    surface: colors.card,
    card: colors.card,
    primary: colors.primary,
    primaryLight: '#818CF8',
    accent: '#14B8A6',
    success: colors.success,
    warning: colors.warning,
    error: colors.danger,
    text: colors.foreground,
    textSecondary: colors.muted,
    border: colors.border,
    tint: colors.primary,
    tabIconDefault: colors.muted,
    tabIconSelected: colors.primary,
  },
};

export default C;
