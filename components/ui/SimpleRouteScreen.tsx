import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScreenContainer } from './ScreenContainer';
import { Card } from './Card';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export function SimpleRouteScreen({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>{title}</Text>
        <View style={styles.back} />
      </View>
      <View style={styles.content}>
        <Card style={styles.card}>
          <Ionicons name={icon} size={34} color={C.primary} />
          <Text style={[styles.cardTitle, { color: C.text }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: C.textSecondary }]}>{subtitle}</Text>
        </Card>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  back: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
