import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { typography } from '@/theme/typography';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, style, ...props }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View style={styles.wrapper}>
      {label && <Text style={[styles.label, { color: C.text }]}>{label}</Text>}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: C.surface,
            color: C.text,
            borderColor: error ? C.error : C.border,
          },
          style,
        ]}
        placeholderTextColor={C.faint}
        {...props}
      />
      {error && <Text style={[styles.error, { color: C.error }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { fontSize: 13, fontFamily: typography.fontFamily.semi },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: typography.fontFamily.sans,
    minHeight: 48,
  },
  error: { fontSize: 12, fontFamily: typography.fontFamily.sans },
});

export const AppInput = Input;
