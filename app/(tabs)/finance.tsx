import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { BalanceCard } from '@/components/finance/BalanceCard';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api } from '@/lib/api';
import { asArray, asObject } from '@/lib/response';
import { formatCurrency } from '@/lib/finance';
import { typography, overline } from '@/theme/typography';
import type { CashFlowPoint, CategoryExpense, MonthlySummary } from '@/types';

const CATEGORY_FALLBACK = ['#3D4EAC', '#6F8F6A', '#C1976A', '#C1796A', '#A8A299'];

async function fetchSummary(month: number, year: number): Promise<MonthlySummary> {
  const res = await api.get(`/api/dashboard/monthly-summary?month=${month}&year=${year}`);
  return asObject<MonthlySummary>(res.data.data) ?? { totalIncome: 0, totalExpenses: 0, balance: 0, month, year };
}

async function fetchCashFlow(year: number): Promise<CashFlowPoint[]> {
  const res = await api.get(`/api/dashboard/cash-flow?year=${year}`);
  return asArray<CashFlowPoint>(res.data.data);
}

async function fetchCategoryExpenses(month: number, year: number): Promise<CategoryExpense[]> {
  const res = await api.get(`/api/dashboard/category-expenses?month=${month}&year=${year}`);
  return asArray<CategoryExpense>(res.data.data);
}

export default function FinanceScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const summaryQuery = useQuery({ queryKey: ['summary', month, year], queryFn: () => fetchSummary(month, year) });
  const cashFlowQuery = useQuery({ queryKey: ['cash-flow', year], queryFn: () => fetchCashFlow(year) });
  const categoriesQuery = useQuery({
    queryKey: ['category-expenses', month, year],
    queryFn: () => fetchCategoryExpenses(month, year),
  });

  const summary = summaryQuery.data;
  const cashFlow = cashFlowQuery.data ?? [];
  const categories = (categoriesQuery.data ?? []).slice(0, 5);
  const maxCategory = Math.max(...categories.map((item) => item.amount), 1);
  const maxFlow = Math.max(...cashFlow.map((point) => Math.max(point.income, point.expenses)), 1);

  const navigateMonth = (dir: -1 | 1) => {
    let nextMonth = month + dir;
    let nextYear = year;
    if (nextMonth < 1) { nextMonth = 12; nextYear -= 1; }
    if (nextMonth > 12) { nextMonth = 1; nextYear += 1; }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const monthLong = new Date(year, month - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const monthShort = new Date(year, month - 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Cabeçalho: mês + título serif, navegador de mês em pill */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.kicker, { color: C.faint }]}>
              {monthLong.charAt(0).toUpperCase() + monthLong.slice(1)}
            </Text>
            <Text style={[styles.title, { color: C.text }]}>Finanças</Text>
          </View>
          <View style={[styles.monthNav, { borderColor: C.border, backgroundColor: C.card }]}>
            <TouchableOpacity onPress={() => navigateMonth(-1)} hitSlop={8}>
              <Ionicons name="chevron-back" size={15} color={C.faint} />
            </TouchableOpacity>
            <Text style={[styles.monthNavLabel, { color: C.text }]}>{monthShort}</Text>
            <TouchableOpacity onPress={() => navigateMonth(1)} hitSlop={8}>
              <Ionicons name="chevron-forward" size={15} color={C.faint} />
            </TouchableOpacity>
          </View>
        </View>

        <BalanceCard
          label="Saldo total"
          balance={summary?.balance ?? (summary?.totalIncome ?? 0) - (summary?.totalExpenses ?? 0)}
          income={summary?.totalIncome ?? 0}
          expenses={summary?.totalExpenses ?? 0}
        />

        {/* Fluxo de caixa — pares de barras finas por mês */}
        <Card>
          <View style={styles.cardHeader}>
            <Text style={[styles.overline, { color: C.faint }]}>Fluxo de caixa</Text>
            <Text style={[styles.cardMeta, { color: C.textSecondary }]}>{year}</Text>
          </View>
          {cashFlow.length ? (
            <View style={styles.flowRow}>
              {cashFlow.slice(0, 12).map((point, index) => {
                const isFuture = year === now.getFullYear() && (point.month ?? index + 1) > now.getMonth() + 1;
                return (
                  <View key={`${point.label ?? point.month ?? index}`} style={[styles.flowPair, isFuture && styles.flowFuture]}>
                    <View
                      style={[
                        styles.flowBar,
                        {
                          height: Math.max((point.income / maxFlow) * 56, 3),
                          backgroundColor: isFuture ? C.faint : C.success,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.flowBar,
                        {
                          height: Math.max((point.expenses / maxFlow) * 56, 3),
                          backgroundColor: isFuture ? C.faint : C.error,
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: C.faint }]}>Fluxo de caixa indisponível</Text>
          )}
        </Card>

        {/* Gastos por categoria */}
        <Card>
          <Text style={[styles.overline, { color: C.faint, marginBottom: 12 }]}>Gastos por categoria</Text>
          {categories.length ? (
            categories.map((item, index) => {
              const color = item.color ?? CATEGORY_FALLBACK[index % CATEGORY_FALLBACK.length];
              const percent = Math.min((item.amount / maxCategory) * 100, 100);
              return (
                <View key={`${item.categoryId ?? item.name ?? index}`} style={index > 0 && styles.categoryGap}>
                  <View style={styles.categoryTop}>
                    <View style={styles.categoryName}>
                      <View style={[styles.categorySwatch, { backgroundColor: color }]} />
                      <Text style={[styles.categoryLabel, { color: C.text }]} numberOfLines={1}>
                        {item.categoryName ?? item.name ?? 'Categoria'}
                      </Text>
                    </View>
                    <Text style={[styles.categoryAmount, { color: C.textSecondary }]}>{formatCurrency(item.amount)}</Text>
                  </View>
                  <View style={[styles.track, { backgroundColor: C.border }]}>
                    <View style={[styles.fill, { width: `${percent}%` as any, backgroundColor: color }]} />
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={[styles.emptyText, { color: C.faint }]}>Sem despesas por categoria neste mês</Text>
          )}
        </Card>

        {/* Hub do módulo */}
        <Card style={styles.hub}>
          <HubRow title="Transações" subtitle="Lançamentos, filtros e status" href="/transactions" />
          <HubRow title="Contas" subtitle="Saldo total e contas cadastradas" href="/accounts" />
          <HubRow title="Categorias" subtitle="Receitas e despesas" href="/categories" />
          <HubRow title="Financiamentos" subtitle="SAC, Price e parcelas" href="/financings/index" last />
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

function HubRow({ title, subtitle, href, last }: { title: string; subtitle: string; href: string; last?: boolean }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <TouchableOpacity
      onPress={() => router.push(href as any)}
      style={[styles.hubRow, !last && { borderBottomWidth: 1, borderBottomColor: C.hairline }]}
    >
      <View style={[styles.hubDot, { backgroundColor: C.primary }]} />
      <View style={styles.hubCopy}>
        <Text style={[styles.hubTitle, { color: C.text }]}>{title}</Text>
        <Text style={[styles.hubSubtitle, { color: C.faint }]}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={C.faint} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14, padding: 20, paddingBottom: 96 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  kicker: { fontSize: 13, fontFamily: typography.fontFamily.sans },
  title: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  monthNavLabel: {
    fontSize: 12,
    fontFamily: typography.fontFamily.semi,
    textTransform: 'capitalize',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  overline: { ...overline },
  cardMeta: { fontSize: 11, fontFamily: typography.fontFamily.sans },
  flowRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 64,
  },
  flowPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  flowFuture: { opacity: 0.32 },
  flowBar: { width: 5, borderRadius: 2 },
  categoryGap: { marginTop: 10 },
  categoryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  categoryName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  categorySwatch: { width: 8, height: 8, borderRadius: 2 },
  categoryLabel: { flex: 1, fontSize: 13, fontFamily: typography.fontFamily.sans },
  categoryAmount: { fontSize: 13, fontFamily: typography.fontFamily.sans },
  track: { height: 5, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 4 },
  emptyText: { fontSize: 13, fontFamily: typography.fontFamily.sans, paddingVertical: 6 },
  hub: { paddingVertical: 4 },
  hubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
  },
  hubDot: { width: 7, height: 7, borderRadius: 4 },
  hubCopy: { flex: 1, gap: 1 },
  hubTitle: { fontSize: 14.5, fontFamily: typography.fontFamily.semi },
  hubSubtitle: { fontSize: 11.5, fontFamily: typography.fontFamily.sans },
});
