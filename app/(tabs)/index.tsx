import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { formatLocalDate } from '@/lib/date';
import { asArray, asObject } from '@/lib/response';
import type {
  CashFlowPoint,
  CategoryExpense,
  DailyTask,
  DiaryEntry,
  FinancingSummary,
  Habit,
  HomeDashboard,
  MonthlySummary,
  UpcomingDue,
} from '@/types';

const todayIso = formatLocalDate(new Date());

interface HomeOverviewData {
  dues: UpcomingDue[];
  categories: CategoryExpense[];
  cashFlow: CashFlowPoint[];
  financing: FinancingSummary | null;
  partialFailure: boolean;
}

function monthLabel(month: number, year: number) {
  return new Date(year, month - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

function fmtMoney(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

async function fetchToday(): Promise<DailyTask[]> {
  const res = await api.get(`/api/today?date=${todayIso}`);
  return asArray<DailyTask>(res.data.data, ['tasks', 'dailyTasks']);
}

async function fetchHabits(): Promise<Habit[]> {
  const res = await api.get('/api/habits?activeOnly=true');
  return asArray<Habit>(res.data.data, ['habits']);
}

async function fetchSummary(month: number, year: number): Promise<MonthlySummary> {
  const res = await api.get(`/api/dashboard/monthly-summary?month=${month}&year=${year}`);
  return asObject<MonthlySummary>(res.data.data) ?? {
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    month,
    year,
  };
}

async function fetchDiary(): Promise<DiaryEntry[]> {
  const res = await api.get('/api/diary?page=1&pageSize=7');
  return asArray<DiaryEntry>(res.data.data, ['entries', 'diary']);
}

async function fetchHome(month: number, year: number): Promise<HomeDashboard | null> {
  const res = await api.get(`/api/home?month=${month}&year=${year}`);
  return asObject<HomeDashboard>(res.data.data, ['home']);
}

async function fetchOverview(month: number, year: number): Promise<HomeOverviewData> {
  const [dues, categories, cashFlow, financing] = await Promise.allSettled([
    api.get('/api/dashboard/upcoming-dues?days=7&status=pending'),
    api.get(`/api/dashboard/category-expenses?month=${month}&year=${year}`),
    api.get(`/api/dashboard/cash-flow?year=${year}`),
    api.get('/api/dashboard/financing-summary'),
  ]);

  return {
    dues: dues.status === 'fulfilled' ? asArray<UpcomingDue>(dues.value.data.data) : [],
    categories:
      categories.status === 'fulfilled' ? asArray<CategoryExpense>(categories.value.data.data) : [],
    cashFlow: cashFlow.status === 'fulfilled' ? asArray<CashFlowPoint>(cashFlow.value.data.data) : [],
    financing:
      financing.status === 'fulfilled'
        ? asObject<FinancingSummary>(financing.value.data.data, ['summary', 'financing'])
        : null,
    partialFailure: [dues, categories, cashFlow, financing].some((result) => result.status === 'rejected'),
  };
}

export default function HomeScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const user = useAuthStore((s) => s.user);
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const homeQuery = useQuery({ queryKey: ['home', month, year], queryFn: () => fetchHome(month, year) });
  const home = homeQuery.data;

  const needsTodayFallback =
    typeof home?.today?.total === 'undefined' || !Array.isArray(home?.today?.pending);
  const needsHabitsFallback =
    typeof home?.habits?.total === 'undefined' || !Array.isArray(home?.habits?.items);
  const needsDiaryFallback = home?.moodAverage == null || !home?.recentMoods?.length;
  const needsSummaryFallback = !home?.monthlySummary;
  const needsOverviewFallback =
    typeof home?.upcomingDues === 'undefined' ||
    typeof home?.categoryExpenses === 'undefined' ||
    typeof home?.cashFlow === 'undefined' ||
    typeof home?.financingSummary === 'undefined';

  const todayQuery = useQuery({
    queryKey: ['home-today', todayIso],
    queryFn: fetchToday,
    enabled: needsTodayFallback,
  });
  const habitsQuery = useQuery({
    queryKey: ['home-habits'],
    queryFn: fetchHabits,
    enabled: needsHabitsFallback,
  });
  const summaryQuery = useQuery({
    queryKey: ['home-summary', month, year],
    queryFn: () => fetchSummary(month, year),
    enabled: needsSummaryFallback,
  });
  const diaryQuery = useQuery({
    queryKey: ['home-diary'],
    queryFn: fetchDiary,
    enabled: needsDiaryFallback,
  });
  const overviewQuery = useQuery({
    queryKey: ['home-overview', month, year],
    queryFn: () => fetchOverview(month, year),
    enabled: needsOverviewFallback,
  });

  const queries = [homeQuery, todayQuery, habitsQuery, summaryQuery, diaryQuery, overviewQuery];
  const refreshing = queries.some((query) => query.isRefetching);
  const hasCoreData = !!home || !!todayQuery.data || !!habitsQuery.data || !!summaryQuery.data || !!overviewQuery.data;
  const firstLoad = !hasCoreData && queries.some((query) => query.isLoading);

  const tasks = needsTodayFallback
    ? asArray<DailyTask>(todayQuery.data, ['tasks', 'dailyTasks'])
    : asArray<DailyTask>(home?.today?.pending, ['tasks', 'dailyTasks']);
  const taskTotal = home?.today?.total ?? tasks.length;
  const completedTasks = home?.today?.completed ?? tasks.filter((task) => task.status === 'Completed').length;
  const pendingTasks = tasks.filter((task) => task.status === 'Pending');

  const habits = needsHabitsFallback
    ? asArray<Habit>(habitsQuery.data, ['habits'])
    : asArray<Habit>(home?.habits?.items, ['habits']);
  const habitTotal = home?.habits?.total ?? habits.length;
  const checkedHabits = home?.habits?.checked ?? habits.filter((habit) => habit.checkedInToday).length;
  const summary = home?.monthlySummary ?? summaryQuery.data ?? {
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    month,
    year,
  };
  const dues =
    typeof home?.upcomingDues === 'undefined' ? overviewQuery.data?.dues ?? [] : asArray<UpcomingDue>(home.upcomingDues);
  const categories =
    typeof home?.categoryExpenses === 'undefined'
      ? overviewQuery.data?.categories ?? []
      : asArray<CategoryExpense>(home.categoryExpenses);
  const cashFlow =
    typeof home?.cashFlow === 'undefined' ? overviewQuery.data?.cashFlow ?? [] : asArray<CashFlowPoint>(home.cashFlow);
  const financing =
    typeof home?.financingSummary === 'undefined' ? overviewQuery.data?.financing ?? null : home.financingSummary;
  const hasSyncIssues =
    queries.some((query) => query.isError) || overviewQuery.data?.partialFailure;

  const avgMood = useMemo(() => {
    if (home?.moodAverage) return home.moodAverage;
    const moods = (diaryQuery.data ?? []).map((entry) => entry.mood).filter(Boolean) as number[];
    if (!moods.length) return null;
    return moods.reduce((sum, mood) => sum + mood, 0) / moods.length;
  }, [diaryQuery.data, home?.moodAverage]);

  const moodStrip = useMemo(() => {
    const moods = home?.recentMoods ?? (diaryQuery.data ?? []).map((entry) => entry.mood).filter(Boolean);
    return moods.map((mood) => ['😞', '😕', '😐', '🙂', '😄'][(mood ?? 3) - 1]).join('  ');
  }, [diaryQuery.data, home?.recentMoods]);

  const xp = home?.xp ?? 2340;
  const level = home?.level ?? 7;
  const xpToNext = home?.xpToNextLevel ?? 510;
  const levelProgress = Math.max(0, Math.min(home?.levelProgress ?? 82, 100));

  const navigateMonth = (dir: -1 | 1) => {
    let nextMonth = month + dir;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    }
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const refresh = () => {
    queries.forEach((query) => {
      void query.refetch();
    });
  };

  if (firstLoad) return <LoadingScreen />;

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.primary} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: C.text }]}>
              {greeting()}, {user?.name?.split(' ')[0] ?? 'Willian'}
            </Text>
            <View style={styles.monthRow}>
              <TouchableOpacity onPress={() => navigateMonth(-1)} style={styles.monthBtn}>
                <Ionicons name="chevron-back" size={18} color={C.textSecondary} />
              </TouchableOpacity>
              <Text style={[styles.month, { color: C.textSecondary }]}>{monthLabel(month, year)}</Text>
              <TouchableOpacity onPress={() => navigateMonth(1)} style={styles.monthBtn}>
                <Ionicons name="chevron-forward" size={18} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {hasSyncIssues ? (
          <Card style={[styles.syncCard, { borderColor: C.warning, backgroundColor: `${C.warning}10` }]}>
            <View style={styles.syncRow}>
              <Ionicons name="warning-outline" size={18} color={C.warning} />
              <View style={styles.syncCopy}>
                <Text style={[styles.syncTitle, { color: C.text }]}>Alguns dados podem estar desatualizados</Text>
                <Text style={[styles.syncText, { color: C.textSecondary }]}>
                  A Home carregou parcialmente. Puxe para atualizar novamente.
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={refresh}>
              <Text style={[styles.summaryAction, { color: C.primary }]}>Atualizar agora</Text>
            </TouchableOpacity>
          </Card>
        ) : null}

        <Card style={[styles.xpCard, { backgroundColor: C.primary, borderColor: C.primary }]}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="flash" size={20} color="#fff" />
            <Text style={styles.xpTitle}>Nível {level} · {xp.toLocaleString('pt-BR')} XP</Text>
          </View>
          <View style={styles.xpTrack}>
            <View style={[styles.xpFill, { width: `${levelProgress}%` as any }]} />
          </View>
          <Text style={styles.xpMeta}>Faltam {xpToNext.toLocaleString('pt-BR')} XP para o próximo nível</Text>
        </Card>

        <SectionTitle title="HOJE" color={C.textSecondary} />
        <SummaryCard
          icon="checkmark-circle-outline"
          title={`${completedTasks}/${taskTotal} tarefas`}
          description={pendingTasks.slice(0, 2).map((task) => task.title).join(' · ') || 'Tudo livre por aqui'}
          action="Ver todas"
          onPress={() => router.push('/today' as any)}
        />

        <SectionTitle title="RITUAIS" color={C.textSecondary} />
        <SummaryCard
          icon="flame-outline"
          title={`${checkedHabits}/${habitTotal} check-ins hoje`}
          description={habits.slice(0, 3).map((habit) => habit.name).join(' · ') || 'Crie seu primeiro ritual'}
          action="Ver rituais"
          onPress={() => router.push('/habits')}
        />

        <SectionTitle title="FINANÇAS" color={C.textSecondary} />
        <FinanceCard
          balance={(summary?.totalIncome ?? 0) - (summary?.totalExpenses ?? 0)}
          income={summary?.totalIncome ?? 0}
          expenses={summary?.totalExpenses ?? 0}
          onPress={() => router.push('/finance')}
        />

        <SectionTitle title="VENCIMENTOS" color={C.textSecondary} />
        <DuesCard dues={dues} />

        <SectionTitle title="CATEGORIAS" color={C.textSecondary} />
        <CategoryCard categories={categories} />

        <SectionTitle title="FLUXO DE CAIXA" color={C.textSecondary} />
        <CashFlowCard points={cashFlow} />

        <SectionTitle title="FINANCIAMENTOS" color={C.textSecondary} />
        <SummaryCard
          icon="business-outline"
          title={`${financing?.activeCount ?? 0} ativos`}
          description={`Saldo ${fmtMoney(financing?.totalOutstanding ?? 0)} · Próxima ${fmtMoney(financing?.nextPaymentAmount ?? 0)}`}
          action="Ver"
          onPress={() => router.push('/financings/index' as any)}
        />

        <SectionTitle title="HUMOR" color={C.textSecondary} />
        <SummaryCard
          icon="happy-outline"
          title={avgMood ? `Média ${avgMood.toFixed(1)}/5` : 'Sem registro recente'}
          description={moodStrip || 'Registre uma entrada no diário'}
          action="Diário"
          onPress={() => router.push('/diary')}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

function SectionTitle({ title, color }: { title: string; color: string }) {
  return <Text style={[styles.sectionTitle, { color }]}>{title}</Text>;
}

function SummaryCard({
  icon,
  title,
  description,
  action,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  action: string;
  onPress: () => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <TouchableOpacity onPress={onPress}>
      <Card style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={[styles.summaryIcon, { backgroundColor: `${C.primary}18` }]}>
            <Ionicons name={icon} size={22} color={C.primary} />
          </View>
          <View style={styles.summaryCopy}>
            <Text style={[styles.summaryTitle, { color: C.text }]}>{title}</Text>
            <Text style={[styles.summaryDescription, { color: C.textSecondary }]} numberOfLines={2}>
              {description}
            </Text>
          </View>
        </View>
        <Text style={[styles.summaryAction, { color: C.primary }]}>{action} →</Text>
      </Card>
    </TouchableOpacity>
  );
}

function FinanceCard({
  balance,
  income,
  expenses,
  onPress,
}: {
  balance: number;
  income: number;
  expenses: number;
  onPress: () => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <TouchableOpacity onPress={onPress}>
      <Card style={styles.financeCard}>
        <View style={styles.financeHeader}>
          <Text style={[styles.financeLabel, { color: C.textSecondary }]}>Saldo do mês</Text>
          <Text style={[styles.financeBalance, { color: C.text }]}>{fmtMoney(balance)}</Text>
        </View>
        <View style={styles.moneyRow}>
          <MoneyPill label="Receitas" value={income} color={C.success} icon="arrow-down-circle" />
          <MoneyPill label="Despesas" value={expenses} color={C.error} icon="arrow-up-circle" />
        </View>
        <Text style={[styles.summaryAction, { color: C.primary }]}>Transações →</Text>
      </Card>
    </TouchableOpacity>
  );
}

function MoneyPill({ label, value, color, icon }: { label: string; value: number; color: string; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={[styles.moneyPill, { backgroundColor: `${color}16` }]}>
      <Ionicons name={icon} size={16} color={color} />
      <View>
        <Text style={[styles.moneyLabel, { color }]}>{label}</Text>
        <Text style={[styles.moneyValue, { color }]}>{fmtMoney(value)}</Text>
      </View>
    </View>
  );
}

function DuesCard({ dues }: { dues: UpcomingDue[] }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <Card style={styles.listCard}>
      {dues.length ? dues.slice(0, 3).map((due) => (
        <View key={due.id} style={styles.dueRow}>
          <View style={[styles.dueIcon, { backgroundColor: `${C.warning}18` }]}>
            <Ionicons name="time-outline" size={18} color={C.warning} />
          </View>
          <View style={styles.dueCopy}>
            <Text style={[styles.rowTitle, { color: C.text }]} numberOfLines={1}>{due.description}</Text>
            <Text style={[styles.rowMeta, { color: C.textSecondary }]}>{(due.dueDate ?? due.date ?? '').split('T')[0] || 'sem data'}</Text>
          </View>
          <Text style={[styles.rowAmount, { color: C.warning }]}>{fmtMoney(due.amount)}</Text>
        </View>
      )) : (
        <Text style={[styles.emptyText, { color: C.textSecondary }]}>Nenhum vencimento nos próximos 7 dias</Text>
      )}
    </Card>
  );
}

function CategoryCard({ categories }: { categories: CategoryExpense[] }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const total = categories.reduce((sum, item) => sum + item.amount, 0);
  return (
    <Card style={styles.listCard}>
      {categories.length ? categories.slice(0, 4).map((item, index) => {
        const color = item.color ?? ['#6366F1', '#10B981', '#F59E0B', '#EF4444'][index % 4];
        const percent = total > 0 ? Math.min((item.amount / total) * 100, 100) : 0;
        return (
          <View key={`${item.categoryId ?? item.name ?? index}`} style={styles.categoryRow}>
            <View style={styles.categoryTop}>
              <Text style={[styles.rowTitle, { color: C.text }]}>{item.categoryName ?? item.name ?? 'Categoria'}</Text>
              <Text style={[styles.rowAmount, { color: C.text }]}>{fmtMoney(item.amount)}</Text>
            </View>
            <View style={[styles.categoryTrack, { backgroundColor: C.border }]}>
              <View style={[styles.categoryFill, { backgroundColor: color, width: `${percent}%` as any }]} />
            </View>
          </View>
        );
      }) : (
        <Text style={[styles.emptyText, { color: C.textSecondary }]}>Sem despesas por categoria neste mês</Text>
      )}
    </Card>
  );
}

function CashFlowCard({ points }: { points: CashFlowPoint[] }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const recent = points.slice(-6);
  const maxValue = Math.max(...recent.map((point) => Math.max(point.income, point.expenses)), 1);
  return (
    <Card style={styles.cashCard}>
      {recent.length ? (
        <View style={styles.cashBars}>
          {recent.map((point, index) => (
            <View key={`${point.label ?? point.month ?? index}`} style={styles.cashColumn}>
              <View style={styles.barPair}>
                <View style={[styles.cashBar, { height: Math.max((point.income / maxValue) * 72, 4), backgroundColor: C.success }]} />
                <View style={[styles.cashBar, { height: Math.max((point.expenses / maxValue) * 72, 4), backgroundColor: C.error }]} />
              </View>
              <Text style={[styles.cashLabel, { color: C.textSecondary }]}>{point.label ?? point.month ?? index + 1}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.emptyText, { color: C.textSecondary }]}>Fluxo de caixa indisponível</Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 16,
    paddingBottom: 96,
  },
  header: {
    paddingVertical: 8,
  },
  syncCard: {
    gap: 10,
  },
  syncRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
  },
  syncCopy: {
    flex: 1,
    gap: 3,
  },
  syncTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  syncText: {
    fontSize: 12,
    lineHeight: 18,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
  },
  monthRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  monthBtn: {
    padding: 2,
  },
  month: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  xpCard: {
    gap: 12,
  },
  cardTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  xpTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
  xpTrack: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 999,
    height: 9,
    overflow: 'hidden',
  },
  xpFill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    height: '100%',
  },
  xpMeta: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    marginTop: 10,
  },
  summaryCard: {
    gap: 12,
  },
  summaryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  summaryIcon: {
    alignItems: 'center',
    borderRadius: 10,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  summaryCopy: {
    flex: 1,
    gap: 2,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  summaryDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  summaryAction: {
    alignSelf: 'flex-end',
    fontSize: 13,
    fontWeight: '800',
  },
  financeCard: {
    gap: 14,
  },
  financeHeader: {
    gap: 4,
  },
  financeLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  financeBalance: {
    fontSize: 28,
    fontWeight: '900',
  },
  moneyRow: {
    flexDirection: 'row',
    gap: 10,
  },
  moneyPill: {
    alignItems: 'center',
    borderRadius: 10,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 10,
  },
  moneyLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  moneyValue: {
    fontSize: 12,
    fontWeight: '900',
  },
  listCard: {
    gap: 12,
  },
  dueRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  dueIcon: {
    alignItems: 'center',
    borderRadius: 999,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  dueCopy: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  rowMeta: {
    fontSize: 12,
  },
  rowAmount: {
    fontSize: 13,
    fontWeight: '900',
  },
  categoryRow: {
    gap: 6,
  },
  categoryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  categoryTrack: {
    borderRadius: 999,
    height: 7,
    overflow: 'hidden',
  },
  categoryFill: {
    borderRadius: 999,
    height: '100%',
  },
  cashCard: {
    minHeight: 122,
    justifyContent: 'center',
  },
  cashBars: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  cashColumn: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  barPair: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 3,
    height: 78,
  },
  cashBar: {
    borderRadius: 999,
    width: 8,
  },
  cashLabel: {
    fontSize: 10,
    fontWeight: '800',
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
    textAlign: 'center',
  },
});
