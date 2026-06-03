import { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer, useListPadding } from '@/components/ui/ScreenContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asObject } from '@/lib/response';
import type { Goal, GoalStatus, Milestone } from '@/types';
import { GOAL_STATUS_COLOR, GOAL_STATUS_LABEL } from '@/components/goals/constants';
import { ProgressSheet } from '@/components/goals/ProgressSheet';

type Row =
  | { type: 'summary'; id: string }
  | { type: 'add'; id: string }
  | { type: 'milestone'; id: string; milestone: Milestone };

async function fetchGoal(id: string): Promise<Goal> {
  const res = await api.get(`/api/goals/${id}`);
  const goal = asObject<Goal>(res.data.data, ['goal']);
  if (!goal) throw new Error('Meta inválida');
  return goal;
}

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goalId = Array.isArray(id) ? id[0] : id;
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [progressVisible, setProgressVisible] = useState(false);

  const { data: goal, isLoading } = useQuery({
    queryKey: ['goal', goalId],
    queryFn: () => fetchGoal(goalId),
    enabled: !!goalId,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['goal', goalId] });
    qc.invalidateQueries({ queryKey: ['goals'] });
  };

  const progressMutation = useMutation({
    mutationFn: (progress: number) => api.patch(`/api/goals/${goalId}/progress`, { progress }),
    onSuccess: () => {
      invalidate();
      setProgressVisible(false);
      showToast('Progresso atualizado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const statusMutation = useMutation({
    mutationFn: (status: GoalStatus) => api.patch(`/api/goals/${goalId}/status`, { status }),
    onSuccess: () => {
      invalidate();
      showToast('Status da meta atualizado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const addMilestoneMutation = useMutation({
    mutationFn: () => api.post(`/api/goals/${goalId}/milestones`, { title: milestoneTitle.trim() }),
    onSuccess: () => {
      setMilestoneTitle('');
      invalidate();
      showToast('Milestone adicionada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const completeMilestoneMutation = useMutation({
    mutationFn: (milestoneId: string) =>
      api.patch(`/api/goals/${goalId}/milestones/${milestoneId}/complete`),
    onSuccess: () => {
      invalidate();
      showToast('Milestone concluída', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const reopenMilestoneMutation = useMutation({
    mutationFn: (milestoneId: string) =>
      api.patch(`/api/goals/${goalId}/milestones/${milestoneId}/reopen`),
    onSuccess: () => {
      invalidate();
      showToast('Milestone reaberta', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const submitProgress = (progress: number) => {
    if (Number.isNaN(progress) || progress < 0 || progress > 100) {
      showToast('Valor entre 0 e 100', 'info');
      return;
    }
    progressMutation.mutate(progress);
  };

  const addMilestone = () => {
    if (!milestoneTitle.trim()) {
      showToast('Informe o milestone', 'info');
      return;
    }
    addMilestoneMutation.mutate();
  };

  const toggleMilestone = (milestone: Milestone) => {
    if (milestone.isCompleted) reopenMilestoneMutation.mutate(milestone.id);
    else completeMilestoneMutation.mutate(milestone.id);
  };

  if (isLoading || !goal) return <LoadingScreen />;

  const color = GOAL_STATUS_COLOR[goal.status];
  const rows: Row[] = [
    { type: 'summary', id: 'summary' },
    { type: 'add', id: 'add' },
    ...(goal.milestones ?? []).map((milestone) => ({ type: 'milestone' as const, id: milestone.id, milestone })),
  ];

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]} numberOfLines={1}>
          {goal.title}
        </Text>
        <TouchableOpacity
          onPress={() =>
            Alert.alert(goal.title, 'Atualizar status', [
              { text: 'Concluída', onPress: () => statusMutation.mutate('Completed') },
              { text: 'Abandonar', style: 'destructive', onPress: () => statusMutation.mutate('Abandoned') },
              { text: 'Cancelar', style: 'cancel' },
            ])
          }
          style={styles.iconBtn}
        >
          <Ionicons name="ellipsis-horizontal" size={22} color={C.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list]}
        renderItem={({ item }) => {
          if (item.type === 'summary') {
            const completed = goal.milestones.filter((milestone) => milestone.isCompleted).length;
            return (
              <Card style={styles.summaryCard}>
                <View style={styles.statusRow}>
                  <View style={[styles.statusBadge, { backgroundColor: `${color}22` }]}>
                    <Text style={[styles.statusText, { color }]}>{GOAL_STATUS_LABEL[goal.status]}</Text>
                  </View>
                  {goal.targetDate ? (
                    <Text style={[styles.target, { color: C.textSecondary }]}>
                      até {goal.targetDate.split('T')[0]}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.progressSection}>
                  <View style={styles.progressLabelRow}>
                    <Text style={[styles.progressLabel, { color: C.textSecondary }]}>Progresso</Text>
                    <Text style={[styles.progressValue, { color: C.text }]}>{goal.progress}%</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: C.border }]}>
                    <View style={[styles.progressFill, { width: `${goal.progress}%` as any, backgroundColor: color }]} />
                  </View>
                </View>

                <Text style={[styles.milestoneSummary, { color: C.textSecondary }]}>
                  {completed}/{goal.milestones.length} milestones concluídos
                </Text>
                {goal.description ? (
                  <Text style={[styles.description, { color: C.text }]}>{goal.description}</Text>
                ) : null}

                {goal.status === 'Active' ? (
                  <View style={styles.actionRow}>
                    <Button title="Atualizar" variant="outline" onPress={() => setProgressVisible(true)} />
                    <Button title="Concluir" onPress={() => statusMutation.mutate('Completed')} />
                  </View>
                ) : null}
              </Card>
            );
          }

          if (item.type === 'add') {
            return (
              <Card style={styles.addCard}>
                <Text style={[styles.sectionTitle, { color: C.text }]}>Milestones</Text>
                <Input
                  placeholder="Novo milestone"
                  value={milestoneTitle}
                  onChangeText={setMilestoneTitle}
                />
                <Button
                  title="Adicionar milestone"
                  onPress={addMilestone}
                  loading={addMilestoneMutation.isPending}
                  fullWidth
                />
              </Card>
            );
          }

          return (
            <TouchableOpacity
              onPress={() => toggleMilestone(item.milestone)}
            >
              <Card style={styles.milestoneCard}>
                <View
                  style={[
                    styles.check,
                    {
                      borderColor: item.milestone.isCompleted ? C.success : C.border,
                      backgroundColor: item.milestone.isCompleted ? C.success : 'transparent',
                    },
                  ]}
                >
                  {item.milestone.isCompleted ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                </View>
                <Text
                  style={[
                    styles.milestoneTitle,
                    { color: C.text },
                    item.milestone.isCompleted && {
                      color: C.textSecondary,
                      textDecorationLine: 'line-through',
                    },
                  ]}
                >
                  {item.milestone.title}
                </Text>
              </Card>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<EmptyState icon="flag-outline" title="Meta não encontrada" />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      <ProgressSheet
        visible={progressVisible}
        goal={goal}
        loading={progressMutation.isPending}
        onClose={() => setProgressVisible(false)}
        onSubmit={submitProgress}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  iconBtn: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
  },
  list: {
    paddingTop: 16,
  },
  summaryCard: {
    gap: 14,
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  target: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressSection: {
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    borderRadius: 999,
    height: 8,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
    height: '100%',
  },
  milestoneSummary: {
    fontSize: 13,
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  addCard: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  milestoneCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  check: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  milestoneTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
});
