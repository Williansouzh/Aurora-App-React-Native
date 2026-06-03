import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonBox } from '@/components/ui/SkeletonBox';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api } from '@/lib/api';
import { asObject } from '@/lib/response';
import { formatCurrency } from '@/lib/finance';
import type { Retrospective, RetrospectivePeriod } from '@/types';

const MOOD_EMOJI = ['😢', '😞', '😐', '🙂', '😄'];

const PERIODS: { value: RetrospectivePeriod; label: string }[] = [
  { value: 'weekly', label: 'Semana' },
  { value: 'monthly', label: 'Mês' },
  { value: 'yearly', label: 'Ano' },
];

async function fetchRetrospective(period: RetrospectivePeriod): Promise<Retrospective | null> {
  const res = await api.get(`/api/retrospectives/${period}`);
  return asObject<Retrospective>(res.data.data, ['retrospective']);
}

export default function RetrospectivesScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [period, setPeriod] = useState<RetrospectivePeriod>('weekly');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['retrospective', period],
    queryFn: () => fetchRetrospective(period),
  });

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Retrospectiva</Text>
        <View style={styles.iconBtn} />
      </View>

      <View style={[styles.tabs, { borderBottomColor: C.border }]}>
        {PERIODS.map((p) => (
          <TouchableOpacity
            key={p.value}
            onPress={() => setPeriod(p.value)}
            style={[
              styles.tab,
              { borderColor: period === p.value ? C.primary : C.border, backgroundColor: period === p.value ? `${C.primary}18` : 'transparent' },
            ]}
          >
            <Text style={[styles.tabText, { color: period === p.value ? C.primary : C.textSecondary }]}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <View style={{ gap: 12 }}>
            <SkeletonBox style={{ height: 90 }} />
            <SkeletonBox style={{ height: 120 }} />
            <SkeletonBox style={{ height: 120 }} />
          </View>
        ) : isError || !data ? (
          <EmptyState
            icon="analytics-outline"
            title="Sem dados ainda"
            subtitle="Conforme você registra hábitos, tarefas e finanças, sua retrospectiva ganha vida."
          />
        ) : (
          <>
            <Card style={[styles.hero, { backgroundColor: C.primary, borderColor: C.primary }]}>
              <Text style={styles.heroLabel}>XP conquistado</Text>
              <Text style={styles.heroValue}>{data.xpGained ?? 0} XP</Text>
              {data.rangeStart && data.rangeEnd ? (
                <Text style={styles.heroRange}>
                  {new Date(data.rangeStart).toLocaleDateString('pt-BR')} — {new Date(data.rangeEnd).toLocaleDateString('pt-BR')}
                </Text>
              ) : null}
            </Card>

            <View style={styles.grid}>
              <Metric icon="checkmark-done" color="#10B981" label="Tarefas" value={String(data.tasksCompleted ?? 0)} C={C} />
              <Metric icon="flame" color="#F97316" label="Consistência" value={`${Math.round((data.habitsConsistency ?? 0) * 100)}%`} C={C} />
              <Metric icon="flag" color="#6366F1" label="Metas" value={String(data.goalsProgressed ?? 0)} C={C} />
              <Metric
                icon="happy"
                color="#8B5CF6"
                label="Humor médio"
                value={data.moodAverage ? `${MOOD_EMOJI[Math.round(data.moodAverage) - 1] ?? ''} ${data.moodAverage.toFixed(1)}` : '—'}
                C={C}
              />
              <Metric icon="school" color="#3B82F6" label="Estudo (min)" value={String(data.studyMinutes ?? 0)} C={C} />
              <Metric icon="library" color="#14B8A6" label="Sessões" value={String(data.studySessions ?? 0)} C={C} />
            </View>

            {(data.income != null || data.expenses != null || data.savings != null) && (
              <Card style={{ gap: 10 }}>
                <Text style={[styles.cardTitle, { color: C.text }]}>Finanças</Text>
                <FinanceRow label="Entradas" value={formatCurrency(data.income ?? 0)} color={C.success} C={C} />
                <FinanceRow label="Saídas" value={formatCurrency(data.expenses ?? 0)} color={C.error} C={C} />
                <FinanceRow label="Economia" value={formatCurrency(data.savings ?? (data.income ?? 0) - (data.expenses ?? 0))} color={C.primary} C={C} />
              </Card>
            )}

            {data.topHabits?.length ? (
              <Card style={{ gap: 10 }}>
                <Text style={[styles.cardTitle, { color: C.text }]}>Hábitos mais consistentes</Text>
                {data.topHabits.map((h) => (
                  <View key={h.name} style={styles.habitRow}>
                    <Text style={[styles.habitName, { color: C.text }]}>{h.name}</Text>
                    <Text style={[styles.habitRate, { color: C.success }]}>{Math.round(h.rate * 100)}%</Text>
                  </View>
                ))}
              </Card>
            ) : null}

            {data.highlights?.length ? (
              <Card style={{ gap: 8 }}>
                <Text style={[styles.cardTitle, { color: C.text }]}>Destaques</Text>
                {data.highlights.map((h, i) => (
                  <View key={i} style={styles.highlightRow}>
                    <Ionicons name="sparkles" size={16} color={C.warning} />
                    <Text style={[styles.highlightText, { color: C.textSecondary }]}>{h}</Text>
                  </View>
                ))}
              </Card>
            ) : null}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function Metric({
  icon,
  color,
  label,
  value,
  C,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  label: string;
  value: string;
  C: (typeof Colors)['light'];
}) {
  return (
    <Card style={styles.metric}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.metricValue, { color: C.text }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: C.textSecondary }]}>{label}</Text>
    </Card>
  );
}

function FinanceRow({ label, value, color, C }: { label: string; value: string; color: string; C: (typeof Colors)['light'] }) {
  return (
    <View style={styles.financeRow}>
      <Text style={[styles.financeLabel, { color: C.textSecondary }]}>{label}</Text>
      <Text style={[styles.financeValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  iconBtn: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  title: { fontSize: 18, fontWeight: '800' },
  tabs: { borderBottomWidth: 1, flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  tab: { borderRadius: 999, borderWidth: 1, flex: 1, paddingVertical: 8 },
  tabText: { fontSize: 13, fontWeight: '800', textAlign: 'center' },
  content: { gap: 12, padding: 16 },
  hero: { gap: 4 },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '800' },
  heroValue: { color: '#fff', fontSize: 30, fontWeight: '900' },
  heroRange: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { alignItems: 'center', flexBasis: '31%', flexGrow: 1, gap: 4, padding: 14 },
  metricValue: { fontSize: 16, fontWeight: '900' },
  metricLabel: { fontSize: 11, textAlign: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  financeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  financeLabel: { fontSize: 14 },
  financeValue: { fontSize: 14, fontWeight: '800' },
  habitRow: { flexDirection: 'row', justifyContent: 'space-between' },
  habitName: { fontSize: 14, fontWeight: '600' },
  habitRate: { fontSize: 14, fontWeight: '800' },
  highlightRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 8 },
  highlightText: { flex: 1, fontSize: 13, lineHeight: 19 },
});
