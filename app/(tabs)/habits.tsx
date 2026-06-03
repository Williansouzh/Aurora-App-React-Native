import { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer, useListPadding } from '@/components/ui/ScreenContainer';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { formatLocalDate } from '@/lib/date';
import { asArray } from '@/lib/response';
import type { Habit } from '@/types';
import { HabitCard } from '@/components/habits/HabitCard';
import { HabitFormSheet, type HabitFormValues } from '@/components/habits/HabitFormSheet';

const today = formatLocalDate(new Date());

type HabitFilter = 'active' | 'paused' | 'all';

const FILTERS: { value: HabitFilter; label: string }[] = [
  { value: 'active', label: 'Ativos' },
  { value: 'paused', label: 'Pausados' },
  { value: 'all', label: 'Todos' },
];

async function fetchHabits(filter: HabitFilter): Promise<Habit[]> {
  const activeOnly = filter === 'active';
  const res = await api.get(`/api/habits?activeOnly=${activeOnly}`);
  const habits = asArray<Habit>(res.data.data, ['habits']);
  if (filter === 'paused') return habits.filter((habit) => habit.status === 'Paused');
  return habits;
}

export default function HabitsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [filter, setFilter] = useState<HabitFilter>('active');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const { data: habits = [], isLoading } = useQuery({
    queryKey: ['habits', filter],
    queryFn: () => fetchHabits(filter),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['habits'] });
    qc.invalidateQueries({ queryKey: ['home-habits'] });
  };

  const checkInMutation = useMutation({
    mutationFn: (id: string) => api.post(`/api/habits/${id}/check-in`, { date: today }),
    onSuccess: () => {
      invalidate();
      showToast('Check-in registrado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const createMutation = useMutation({
    mutationFn: (values: HabitFormValues) => api.post('/api/habits', values),
    onSuccess: () => {
      invalidate();
      closeSheet();
      showToast('Hábito criado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: HabitFormValues }) =>
      api.put(`/api/habits/${id}`, values),
    onSuccess: () => {
      invalidate();
      closeSheet();
      showToast('Hábito atualizado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/habits/${id}/pause`),
    onSuccess: () => {
      invalidate();
      showToast('Hábito pausado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/habits/${id}/resume`),
    onSuccess: () => {
      invalidate();
      showToast('Hábito retomado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/habits/${id}`),
    onSuccess: () => {
      invalidate();
      showToast('Hábito removido', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const openCreate = () => {
    setEditingHabit(null);
    setSheetVisible(true);
  };

  const openEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setSheetVisible(true);
  };

  const closeSheet = () => {
    setEditingHabit(null);
    setSheetVisible(false);
  };

  const submitHabit = (values: HabitFormValues) => {
    if (!values.name.trim()) {
      showToast('Informe o nome do hábito', 'info');
      return;
    }
    if (editingHabit) updateMutation.mutate({ id: editingHabit.id, values });
    else createMutation.mutate(values);
  };

  const showActions = (habit: Habit) => {
    const paused = habit.status === 'Paused';
    Alert.alert(habit.name, 'Escolha uma ação', [
      { text: 'Editar', onPress: () => openEdit(habit) },
      {
        text: paused ? 'Retomar' : 'Pausar',
        onPress: () =>
          paused ? resumeMutation.mutate(habit.id) : pauseMutation.mutate(habit.id),
      },
      {
        text: 'Deletar',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Deletar ritual', `"${habit.name}"?`, [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Deletar', style: 'destructive', onPress: () => deleteMutation.mutate(habit.id) },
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
          <Text style={[styles.headerTitle, { color: C.text }]}>Rituais</Text>
          <Text style={[styles.subtitle, { color: C.textSecondary }]}>
            {habits.length} {habits.length === 1 ? 'ritual' : 'rituais'}
          </Text>
        </View>
        <TouchableOpacity onPress={openCreate} style={[styles.fab, { backgroundColor: C.primary }]}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={[styles.filterRow, { borderBottomColor: C.border }]}>
        {FILTERS.map((item) => (
          <TouchableOpacity
            key={item.value}
            onPress={() => setFilter(item.value)}
            style={[
              styles.filterChip,
              {
                borderColor: filter === item.value ? C.primary : C.border,
                backgroundColor: filter === item.value ? `${C.primary}18` : 'transparent',
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === item.value ? C.primary : C.textSecondary },
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={habits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !habits.length && styles.emptyList]}
        ListEmptyComponent={
          <EmptyState
            icon="flame-outline"
            title="Nenhum ritual aqui"
            subtitle="Crie rituais para acompanhar seu progresso diário"
          />
        }
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            onCheckIn={(habit) => checkInMutation.mutate(habit.id)}
            onActions={showActions}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      <HabitFormSheet
        visible={sheetVisible}
        habit={editingHabit}
        loading={createMutation.isPending || updateMutation.isPending}
        onClose={closeSheet}
        onSubmit={submitHabit}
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
