import { StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export function SectionHeader({
  title,
  count,
  overdue,
}: {
  title: string;
  count: number;
  overdue?: boolean;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View style={[styles.wrap, overdue && styles.overdueWrap]}>
      <Text style={[styles.title, { color: overdue ? '#92400E' : C.textSecondary }]}>
        {title} ({count})
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 2,
    paddingTop: 10,
    paddingBottom: 6,
  },
  overdueWrap: {
    backgroundColor: '#FFFBEB',
    borderLeftColor: '#F59E0B',
    borderLeftWidth: 4,
    borderRadius: 8,
    marginTop: 4,
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 13,
    fontWeight: '900',
  },
});
