import { Text, TextProps, StyleSheet } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { typography } from '@/theme/typography';

type Variant = 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';
type Weight = 'regular' | 'medium' | 'semi' | 'bold';

interface Props extends TextProps {
  muted?: boolean;
  variant?: Variant;
  weight?: Weight;
}

const WEIGHT: Record<Weight, TextProps['style']> = {
  regular: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semi: { fontWeight: '600' },
  bold: { fontWeight: '700' },
};

export function AppText({ muted, variant = 'base', weight = 'regular', style, ...props }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <Text
      style={[
        styles.text,
        { color: muted ? C.textSecondary : C.text, fontSize: typography.size[variant] },
        WEIGHT[weight],
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  text: {
    lineHeight: 22,
  },
});
