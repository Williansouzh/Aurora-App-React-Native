import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { typography } from '@/theme/typography';

interface Props {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'default' | 'outline' | 'ghost' | 'destructive';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, fullWidth }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  const isDisabled = disabled || loading;
  const isFilled = variant === 'primary' || variant === 'default';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        isFilled && { backgroundColor: C.primary },
        variant === 'destructive' && { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.error },
        variant === 'outline' && { backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
        variant === 'ghost' && { backgroundColor: 'transparent' },
        (pressed || isDisabled) && { opacity: 0.65 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isFilled ? '#fff' : C.primary} size="small" />
      ) : (
        <Text
          style={[
            styles.label,
            isFilled && { color: '#fff' },
            variant === 'destructive' && { color: C.error },
            variant === 'outline' && { color: C.text },
            variant === 'ghost' && { color: C.primary },
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  fullWidth: { width: '100%' },
  label: { fontSize: 15, fontFamily: typography.fontFamily.semi },
});

export const AppButton = Button;
