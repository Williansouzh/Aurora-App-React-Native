import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, style, ...props }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View style={styles.wrapper}>
      {label && <Text style={[styles.label, { color: C.textSecondary }]}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: C.card,
            color: C.text,
            borderColor: error ? C.error : C.border,
          },
          style,
        ]}
        placeholderTextColor={C.textSecondary}
        {...props}
      />
      {error && <Text style={[styles.error, { color: C.error }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 50,
  },
  error: { fontSize: 12 },
});

export const AppInput = Input;
