import { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer, useListPadding } from '@/components/ui/ScreenContainer';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray } from '@/lib/response';
import type { Goal, GoalStatus } from '@/types';
import { GoalCard } from '@/components/goals/GoalCard';
import { GoalFormSheet, type GoalFormValues } from '@/components/goals/GoalFormSheet';
import { ProgressSheet } from '@/components/goals/ProgressSheet';
import { GOAL_STATUS_COLOR } from '@/components/goals/constants';

type GoalFilter = GoalStatus | 'All';

const FILTERS: { value: GoalFilter; label: string }[] = [
  { value: 'Active', label: 'Ativas' },
  { value: 'Completed', label: 'Concluídas' },
  { value: 'All', label: 'Todas' },
];

async function fetchGoals(filter: GoalFilter): Promise<Goal[]> {
  if (filter === 'All') {
    const [active, completed, abandoned] = await Promise.all([
      api.get('/api/goals?status=Active'),
      api.get('/api/goals?status=Completed'),
      api.get('/api/goals?status=Abandoned'),
    ]);
    return [
      ...asArray<Goal>(active.data.data, ['goals']),
      ...asArray<Goal>(completed.data.data, ['goals']),
      ...asArray<Goal>(abandoned.data.data, ['goals']),
    ];
  }
  const res = await api.get(`/api/goals?status=${filter}`);
  return asArray<Goal>(res.data.data, ['goals']);
}

export default function GoalsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [filter, setFilter] = useState<GoalFilter>('Active');
  const [formVisible, setFormVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [progressGoal, setProgressGoal] = useState<Goal | null>(null);

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals', filter],
    queryFn: () => fetchGoals(filter),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['goals'] });
  };

  const createMutation = useMutation({
    mutationFn: (values: GoalFormValues) => api.post('/api/goals', values),
    onSuccess: () => {
      invalidate();
      closeForm();
      showToast('Meta criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: GoalFormValues }) =>
      api.put(`/api/goals/${id}`, values),
    onSuccess: () => {
      invalidate();
      closeForm();
      showToast('Meta atualizada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const progressMutation = useMutation({
    mutationFn: ({ id, progress }: { id: string; progress: number }) =>
      api.patch(`/api/goals/${id}/progress`, { progress }),
    onSuccess: () => {
      invalidate();
      setProgressGoal(null);
      showToast('Progresso atualizado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: GoalStatus }) =>
      api.patch(`/api/goals/${id}/status`, { status }),
    onSuccess: () => {
      invalidate();
      showToast('Status da meta atualizado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/goals/${id}`),
    onSuccess: () => {
      invalidate();
      showToast('Meta removida', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const openCreate = () => {
    setEditingGoal(null);
    setFormVisible(true);
  };

  const openEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setFormVisible(true);
  };

  const closeForm = () => {
    setEditingGoal(null);
    setFormVisible(false);
  };

  const submitGoal = (values: GoalFormValues) => {
    if (!values.title.trim()) {
      showToast('Informe um título', 'info');
      return;
    }
    if (editingGoal) updateMutation.mutate({ id: editingGoal.id, values });
    else createMutation.mutate(values);
  };

  const submitProgress = (progress: number) => {
    if (!progressGoal) return;
    if (Number.isNaN(progress) || progress < 0 || progress > 100) {
      showToast('Valor entre 0 e 100', 'info');
      return;
    }
    progressMutation.mutate({ id: progressGoal.id, progress });
  };

  const showActions = (goal: Goal) => {
    Alert.alert(goal.title, 'Escolha uma ação', [
      { text: 'Editar', onPress: () => openEdit(goal) },
      { text: 'Marcar concluída', onPress: () => statusMutation.mutate({ id: goal.id, status: 'Completed' }) },
      {
        text: 'Abandonar',
        style: 'destructive',
        onPress: () => statusMutation.mutate({ id: goal.id, status: 'Abandoned' }),
      },
      {
        text: 'Deletar',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Deletar meta', `"${goal.title}"?`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Deletar', style: 'destructive', onPress: () => deleteMutation.mutate(goal.id) },
          ]),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: C.text }]}>Minha Jornada</Text>
          <Text style={[styles.subtitle, { color: C.textSecondary }]}>
            {goals.length} {goals.length === 1 ? 'meta' : 'metas'}
          </Text>
        </View>
        <TouchableOpacity onPress={openCreate} style={[styles.fab, { backgroundColor: C.primary }]}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={[styles.filterRow, { borderBottomColor: C.border }]}>
        {FILTERS.map((item) => {
          const color = item.value === 'All' ? C.primary : GOAL_STATUS_COLOR[item.value];
          const active = filter === item.value;
          return (
            <TouchableOpacity
              key={item.value}
              onPress={() => setFilter(item.value)}
              style={[
                styles.filterChip,
                {
                  borderColor: active ? color : C.border,
                  backgroundColor: active ? `${color}18` : 'transparent',
                },
              ]}
            >
              <Text style={[styles.filterText, { color: active ? color : C.textSecondary }]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={goals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !goals.length && styles.emptyList]}
        ListEmptyComponent={
          <EmptyState
            icon="flag-outline"
            title="Nenhuma meta aqui"
            subtitle={filter === 'Active' ? 'Toque em + para criar sua primeira meta' : undefined}
          />
        }
        renderItem={({ item }) => (
          <GoalCard
            goal={item}
            onPress={(goal) => router.push(`/goals/${goal.id}` as any)}
            onProgress={setProgressGoal}
            onActions={showActions}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      <GoalFormSheet
        visible={formVisible}
        goal={editingGoal}
        loading={createMutation.isPending || updateMutation.isPending}
        onClose={closeForm}
        onSubmit={submitGoal}
      />
      <ProgressSheet
        visible={!!progressGoal}
        goal={progressGoal}
        loading={progressMutation.isPending}
        onClose={() => setProgressGoal(null)}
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  fab: {
    alignItems: 'center',
    borderRadius: 999,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  filterRow: {
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filterChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '800',
  },
  list: {
    paddingTop: 16,
  },
  emptyList: {
    flexGrow: 1,
  },
});
