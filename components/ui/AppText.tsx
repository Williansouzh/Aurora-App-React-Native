import { Text, TextProps } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { typography } from '@/theme/typography';

type Variant = 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';
type Weight = 'regular' | 'medium' | 'semi' | 'bold';

interface Props extends TextProps {
  muted?: boolean;
  variant?: Variant;
  weight?: Weight;
  /** Newsreader — títulos, saudações e números-chave */
  serif?: boolean;
}

const SANS: Record<Weight, string> = {
  regular: typography.fontFamily.sans,
  medium: typography.fontFamily.medium,
  semi: typography.fontFamily.semi,
  bold: typography.fontFamily.bold,
};

const LINE: Record<Variant, number> = {
  xs: 16,
  sm: 19,
  base: 22,
  lg: 24,
  xl: 27,
  '2xl': 31,
  '3xl': 37,
};

export function AppText({ muted, variant = 'base', weight = 'regular', serif, style, ...props }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  // Serif usa no máximo peso 500 — o design pede Newsreader 400–500
  const fontFamily = serif
    ? weight === 'regular'
      ? typography.fontFamily.serif
      : typography.fontFamily.serifMedium
    : SANS[weight];

  return (
    <Text
      style={[
        {
          color: muted ? C.textSecondary : C.text,
          fontSize: typography.size[variant],
          lineHeight: LINE[variant],
          fontFamily,
        },
        serif && { letterSpacing: typography.letterSpacing.display },
        style,
      ]}
      {...props}
    />
  );
}
