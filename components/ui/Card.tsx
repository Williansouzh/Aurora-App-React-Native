import { StyleSheet, View, ViewProps } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export function Card({ style, children, ...props }: ViewProps) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View
      style={[styles.card, { backgroundColor: C.card, borderColor: C.border }, style]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 16,
  },
});

export const AppCard = Card;
