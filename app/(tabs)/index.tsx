import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
import { typography, overline } from '@/theme/typography';
import type { DailyTask, Goal, Habit, HomeDashboard, MonthlySummary } from '@/types';

const todayIso = formatLocalDate(new Date());

function fmtMoney(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function todayLabel() {
  const label = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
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
  return asObject<MonthlySummary>(res.data.data) ?? { totalIncome: 0, totalExpenses: 0, balance: 0, month, year };
}

async function fetchGoals(): Promise<Goal[]> {
  const res = await api.get('/api/goals?status=Active');
  return asArray<Goal>(res.data.data, ['goals']);
}

async function fetchHome(month: number, year: number): Promise<HomeDashboard | null> {
  const res = await api.get(`/api/home?month=${month}&year=${year}`);
  return asObject<HomeDashboard>(res.data.data, ['home']);
}

export default function HomeScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const user = useAuthStore((s) => s.user);
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const homeQuery = useQuery({ queryKey: ['home', month, year], queryFn: () => fetchHome(month, year) });
  const home = homeQuery.data;

  const needsTodayFallback =
    typeof home?.today?.total === 'undefined' || !Array.isArray(home?.today?.pending);
  const needsHabitsFallback =
    typeof home?.habits?.total === 'undefined' || !Array.isArray(home?.habits?.items);
  const needsSummaryFallback = !home?.monthlySummary;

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
  const goalsQuery = useQuery({ queryKey: ['home-goals'], queryFn: fetchGoals });

  const queries = [homeQuery, todayQuery, habitsQuery, summaryQuery, goalsQuery];
  const refreshing = queries.some((query) => query.isRefetching);
  const hasCoreData = !!home || !!todayQuery.data || !!habitsQuery.data || !!summaryQuery.data;
  const firstLoad = !hasCoreData && queries.some((query) => query.isLoading);

  const tasks = needsTodayFallback
    ? asArray<DailyTask>(todayQuery.data, ['tasks', 'dailyTasks'])
    : asArray<DailyTask>(home?.today?.pending, ['tasks', 'dailyTasks']);
  const taskTotal = home?.today?.total ?? tasks.length;
  const completedTasks = home?.today?.completed ?? tasks.filter((task) => task.status === 'Completed').length;
  const topTasks = tasks.slice(0, 3);

  const habits = needsHabitsFallback
    ? asArray<Habit>(habitsQuery.data, ['habits'])
    : asArray<Habit>(home?.habits?.items, ['habits']);
  const streakHabits = [...habits]
    .sort((a, b) => (b.currentStreak ?? 0) - (a.currentStreak ?? 0))
    .slice(0, 3);

  const summary = home?.monthlySummary ?? summaryQuery.data ?? {
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    month,
    year,
  };
  const net = (summary.totalIncome ?? 0) - (summary.totalExpenses ?? 0);

  const goals = asArray<Goal>(goalsQuery.data, ['goals']).slice(0, 3);
  const level = home?.level ?? 1;
  const hasSyncIssues = queries.some((query) => query.isError);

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
        {/* Saudação serif + anel de nível */}
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={[styles.greeting, { color: C.text }]}>
              {greeting()},{'\n'}
              {user?.name?.split(' ')[0] ?? 'Willian'}
            </Text>
            <Text style={[styles.date, { color: C.faint }]}>{todayLabel()}</Text>
          </View>
          <TouchableOpacity style={styles.levelWrap} onPress={() => router.push('/gamification' as any)}>
            <View
              style={[
                styles.levelRing,
                { borderColor: C.border, borderTopColor: C.primary, borderRightColor: C.primary },
              ]}
            />
            <Text style={[styles.levelLabel, { color: C.faint }]}>Lv {level}</Text>
          </TouchableOpacity>
        </View>

        {hasSyncIssues ? (
          <Card style={{ backgroundColor: C.accentSoft }}>
            <Text style={[styles.syncText, { color: C.textSecondary }]}>
              Alguns dados podem estar desatualizados. Puxe para atualizar.
            </Text>
          </Card>
        ) : null}

        {/* Hoje · Top 3 */}
        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/today' as any)}>
          <Card style={styles.block}>
            <View style={styles.blockHeader}>
              <Text style={[styles.overline, { color: C.faint }]}>Hoje · Top 3</Text>
              <Text style={[styles.counter, { color: C.textSecondary }]}>
                {completedTasks}/{taskTotal}
              </Text>
            </View>
            {topTasks.length ? (
              topTasks.map((task, index) => {
                const done = task.status === 'Completed';
                const last = index === topTasks.length - 1;
                return (
                  <View
                    key={task.id}
                    style={[styles.taskRow, !last && { borderBottomWidth: 1, borderBottomColor: C.hairline }]}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        done
                          ? { backgroundColor: C.primary }
                          : { borderWidth: 1.5, borderColor: scheme === 'dark' ? '#3A3940' : '#CFCCC4' },
                      ]}
                    >
                      {done ? <View style={styles.checkmark} /> : null}
                    </View>
                    <Text
                      style={[
                        styles.taskTitle,
                        { color: done ? C.faint : C.text },
                        done && styles.taskDone,
                      ]}
                      numberOfLines={1}
                    >
                      {task.title}
                    </Text>
                  </View>
                );
              })
            ) : (
              <Text style={[styles.emptyText, { color: C.faint }]}>Tudo livre por aqui</Text>
            )}
          </Card>
        </TouchableOpacity>

        {/* Streaks dos rituais */}
        {streakHabits.length ? (
          <View style={styles.tileRow}>
            {streakHabits.map((habit) => (
              <TouchableOpacity
                key={habit.id}
                style={{ flex: 1 }}
                activeOpacity={0.8}
                onPress={() => router.push('/habits' as any)}
              >
                <Card style={styles.tile}>
                  <Text style={[styles.tileName, { color: C.text }]} numberOfLines={1}>
                    {habit.name}
                  </Text>
                  <Text style={[styles.tileNumber, { color: C.primary }]}>{habit.currentStreak ?? 0}</Text>
                  <Text style={[styles.tileMeta, { color: C.faint }]}>streak</Text>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {/* Este mês */}
        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/finance' as any)}>
          <Card style={styles.block}>
            <Text style={[styles.overline, { color: C.faint }]}>Este mês</Text>
            <Text style={[styles.balance, { color: C.text }]}>{fmtMoney(summary.balance ?? net)}</Text>
            <View style={styles.moneyRow}>
              <View style={[styles.moneyCol, { borderTopColor: C.success }]}>
                <Text style={[styles.moneyLabel, { color: C.faint }]}>Entradas</Text>
                <Text style={[styles.moneyValue, { color: C.text }]}>{fmtMoney(summary.totalIncome ?? 0)}</Text>
              </View>
              <View style={[styles.moneyCol, { borderTopColor: C.error }]}>
                <Text style={[styles.moneyLabel, { color: C.faint }]}>Saídas</Text>
                <Text style={[styles.moneyValue, { color: C.text }]}>{fmtMoney(summary.totalExpenses ?? 0)}</Text>
              </View>
              <View style={[styles.moneyCol, { borderTopColor: C.primary }]}>
                <Text style={[styles.moneyLabel, { color: C.faint }]}>Saldo</Text>
                <Text style={[styles.moneyValue, { color: C.text }]}>
                  {net >= 0 ? '+' : ''}
                  {fmtMoney(net)}
                </Text>
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* Em foco — metas ativas */}
        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/goals' as any)}>
          <Card style={styles.block}>
            <Text style={[styles.overline, { color: C.faint }]}>Em foco</Text>
            {goals.length ? (
              goals.map((goal, index) => {
                const progress = Math.max(0, Math.min(goal.progress ?? 0, 100));
                const barColor = index === 1 ? C.success : C.primary;
                return (
                  <View key={goal.id} style={styles.focusRow}>
                    <View style={styles.focusTop}>
                      <Text style={[styles.focusTitle, { color: C.text }]} numberOfLines={1}>
                        {goal.title}
                      </Text>
                      <Text style={[styles.focusPercent, { color: C.textSecondary }]}>{progress}%</Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: C.border }]}>
                      <View style={[styles.fill, { width: `${progress}%` as any, backgroundColor: barColor }]} />
                    </View>
                  </View>
                );
              })
            ) : (
              <Text style={[styles.emptyText, { color: C.faint }]}>Nenhuma meta ativa</Text>
            )}
          </Card>
        </TouchableOpacity>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    padding: 20,
    paddingBottom: 96,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  headerCopy: {
    flex: 1,
    gap: 6,
  },
  greeting: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 27,
    lineHeight: 31,
    letterSpacing: -0.3,
  },
  date: {
    fontSize: 13,
    fontFamily: typography.fontFamily.sans,
  },
  levelWrap: {
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  levelRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    transform: [{ rotate: '45deg' }],
  },
  levelLabel: {
    fontSize: 10,
    fontFamily: typography.fontFamily.semi,
  },
  syncText: {
    fontSize: 12.5,
    fontFamily: typography.fontFamily.sans,
    lineHeight: 18,
  },
  block: {
    gap: 0,
  },
  blockHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  overline: {
    ...overline,
  },
  counter: {
    fontSize: 12,
    fontFamily: typography.fontFamily.sans,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    width: 5,
    height: 9,
    borderColor: '#fff',
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
    marginTop: -2,
  },
  taskTitle: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: typography.fontFamily.sans,
  },
  taskDone: {
    textDecorationLine: 'line-through',
  },
  tileRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 2,
  },
  tileName: {
    fontSize: 13,
    fontFamily: typography.fontFamily.semi,
  },
  tileNumber: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 24,
    lineHeight: 30,
  },
  tileMeta: {
    fontSize: 10,
    fontFamily: typography.fontFamily.sans,
  },
  balance: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    marginTop: 8,
  },
  moneyRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  moneyCol: {
    flex: 1,
    borderTopWidth: 2,
    paddingTop: 6,
    gap: 1,
  },
  moneyLabel: {
    fontSize: 10,
    fontFamily: typography.fontFamily.sans,
  },
  moneyValue: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semi,
  },
  focusRow: {
    marginTop: 10,
  },
  focusTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 5,
  },
  focusTitle: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: typography.fontFamily.sans,
  },
  focusPercent: {
    fontSize: 13,
    fontFamily: typography.fontFamily.sans,
  },
  track: {
    height: 5,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: 5,
    borderRadius: 4,
  },
  emptyText: {
    fontSize: 13.5,
    fontFamily: typography.fontFamily.sans,
    paddingVertical: 8,
  },
});
