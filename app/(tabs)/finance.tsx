import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api } from '@/lib/api';
import { asObject } from '@/lib/response';
import { formatCurrency } from '@/lib/finance';
import type { MonthlySummary } from '@/types';

const now = new Date();

async function fetchSummary(): Promise<MonthlySummary> {
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const res = await api.get(`/api/dashboard/monthly-summary?month=${month}&year=${year}`);
  return asObject<MonthlySummary>(res.data.data) ?? {
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    month,
    year,
  };
}

export default function FinanceScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const { data } = useQuery({ queryKey: ['summary'], queryFn: fetchSummary });
  const balance = (data?.totalIncome ?? 0) - (data?.totalExpenses ?? 0);

  return (
    <ScreenContainer>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <Text style={[styles.title, { color: C.text }]}>Finanças</Text>
      </View>
      <View style={styles.content}>
        <Card style={[styles.summary, { backgroundColor: C.primary, borderColor: C.primary }]}>
          <Text style={styles.summaryLabel}>Saldo do mês</Text>
          <Text style={styles.summaryValue}>{formatCurrency(balance)}</Text>
          <Text style={styles.summaryMeta}>
            ↑ {formatCurrency(data?.totalIncome ?? 0)}   ↓ {formatCurrency(data?.totalExpenses ?? 0)}
          </Text>
        </Card>
        <HubItem title="Transações" subtitle="Lançamentos, filtros e status" icon="receipt-outline" href="/transactions" />
        <HubItem title="Contas" subtitle="Saldo total e contas cadastradas" icon="wallet-outline" href="/accounts" />
        <HubItem title="Categorias" subtitle="Categorias de receitas e despesas" icon="pricetag-outline" href="/categories" />
      </View>
    </ScreenContainer>
  );
}

function HubItem({ title, subtitle, icon, href }: { title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap; href: string }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <TouchableOpacity onPress={() => router.push(href as any)}>
      <Card style={styles.item}>
        <View style={[styles.icon, { backgroundColor: `${C.primary}18` }]}>
          <Ionicons name={icon} size={24} color={C.primary} />
        </View>
        <View style={styles.itemCopy}>
          <Text style={[styles.itemTitle, { color: C.text }]}>{title}</Text>
          <Text style={[styles.itemSubtitle, { color: C.textSecondary }]}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={C.textSecondary} />
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: { borderBottomWidth: 1, paddingHorizontal: 20, paddingVertical: 16 },
  title: { fontSize: 26, fontWeight: '900' },
  content: { gap: 12, padding: 16, paddingBottom: 96 },
  summary: { gap: 8 },
  summaryLabel: { color: 'rgba(255,255,255,0.78)', fontSize: 13, fontWeight: '800' },
  summaryValue: { color: '#fff', fontSize: 30, fontWeight: '900' },
  summaryMeta: { color: 'rgba(255,255,255,0.86)', fontSize: 13, fontWeight: '800' },
  item: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  icon: { alignItems: 'center', borderRadius: 10, height: 44, justifyContent: 'center', width: 44 },
  itemCopy: { flex: 1, gap: 2 },
  itemTitle: { fontSize: 16, fontWeight: '900' },
  itemSubtitle: { fontSize: 13 },
});
