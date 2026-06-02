import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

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

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        (variant === 'primary' || variant === 'default') && { backgroundColor: C.primary },
        variant === 'destructive' && { backgroundColor: C.error },
        variant === 'outline' && { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.primary },
        variant === 'ghost' && { backgroundColor: 'transparent' },
        (pressed || isDisabled) && { opacity: 0.65 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#fff' : C.primary} size="small" />
      ) : (
        <Text
          style={[
            styles.label,
            (variant === 'primary' || variant === 'default' || variant === 'destructive') && { color: '#fff' },
            variant === 'outline' && { color: C.primary },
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
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  fullWidth: { width: '100%' },
  label: { fontSize: 16, fontWeight: '600' },
});

export const AppButton = Button;
