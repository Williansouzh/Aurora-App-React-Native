import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScreenContainer, useListPadding } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

const ITEMS: { title: string; icon: keyof typeof Ionicons.glyphMap; href: string }[] = [
  { title: 'Diário', icon: 'journal-outline', href: '/diary' },
  { title: 'Minha Semana', icon: 'calendar-outline', href: '/weekly' },
  { title: 'Progresso', icon: 'trophy-outline', href: '/gamification' },
  { title: 'Retrospectiva', icon: 'analytics-outline', href: '/retrospectives' },
  { title: 'Transações', icon: 'receipt-outline', href: '/finance' },
  { title: 'Contas', icon: 'wallet-outline', href: '/accounts' },
  { title: 'Categorias', icon: 'pricetag-outline', href: '/categories' },
  { title: 'Orçamentos', icon: 'pie-chart-outline', href: '/budgets' },
  { title: 'Financiamentos', icon: 'business-outline', href: '/financings/index' },
  { title: 'Evolução', icon: 'trending-up-outline', href: '/evolution' },
  { title: 'Estudos', icon: 'school-outline', href: '/studies' },
  { title: 'Timeline', icon: 'time-outline', href: '/timeline' },
  { title: 'Configurações', icon: 'settings-outline', href: '/settings' },
];

export default function MoreScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const listPadding = useListPadding();

  return (
    <ScreenContainer>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <Text style={[styles.title, { color: C.text }]}>Mais</Text>
      </View>
      <FlatList
        data={ITEMS}
        numColumns={2}
        keyExtractor={(item) => item.title}
        contentContainerStyle={[listPadding, styles.grid]}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.tileWrap} onPress={() => router.push(item.href as any)}>
            <Card style={styles.tile}>
              <Ionicons name={item.icon} size={24} color={C.primary} />
              <Text style={[styles.tileTitle, { color: C.text }]}>{item.title}</Text>
            </Card>
          </TouchableOpacity>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
  },
  grid: {
    gap: 12,
    paddingTop: 16,
  },
  row: {
    gap: 12,
  },
  tileWrap: {
    flex: 1,
  },
  tile: {
    gap: 12,
    minHeight: 104,
    justifyContent: 'center',
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
});
