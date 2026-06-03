import { useMemo, useState } from 'react';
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
import type { DailyTask, Priority } from '@/types';
import { CreateTaskSheet } from './CreateTaskSheet';
import { DateNavigation } from './DateNavigation';
import { SectionHeader } from './SectionHeader';
import { TaskItem } from './TaskItem';
import { isBeforeDay, toIsoDate } from './date';

type Row =
  | { type: 'section'; id: string; title: string; count: number; overdue?: boolean }
  | { type: 'task'; id: string; task: DailyTask; overdue?: boolean };

interface TaskFormValues {
  title: string;
  notes?: string;
  priority: Priority;
}

async function fetchTasks(date: string): Promise<DailyTask[]> {
  const res = await api.get(`/api/today?date=${date}`);
  return asArray<DailyTask>(res.data.data, ['tasks', 'dailyTasks']);
}

export default function TodayScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<DailyTask | null>(null);

  const selectedIso = toIsoDate(selectedDate);
  const todayIso = toIsoDate(new Date());

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['today', selectedIso],
    queryFn: () => fetchTasks(selectedIso),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['today'] });
    qc.invalidateQueries({ queryKey: ['home-today'] });
  };

  const completeMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/today/${id}/complete`),
    onSuccess: invalidate,
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const reopenMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/today/${id}/reopen`),
    onSuccess: invalidate,
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/today/${id}`),
    onSuccess: invalidate,
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const createMutation = useMutation({
    mutationFn: (values: TaskFormValues) => api.post('/api/today', { ...values, date: selectedIso }),
    onSuccess: () => {
      invalidate();
      closeSheet();
      showToast('Tarefa criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: TaskFormValues }) =>
      api.put(`/api/today/${id}`, values),
    onSuccess: () => {
      invalidate();
      closeSheet();
      showToast('Tarefa atualizada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const rows = useMemo<Row[]>(() => {
    const overdue = tasks.filter(
      (task) =>
        task.status === 'Pending' &&
        isBeforeDay(task.date?.split('T')[0] ?? selectedIso, todayIso),
    );
    const pending = tasks.filter(
      (task) => task.status === 'Pending' && !overdue.some((item) => item.id === task.id),
    );
    const completed = tasks.filter((task) => task.status === 'Completed');

    const next: Row[] = [];
    if (overdue.length) {
      next.push({ type: 'section', id: 'overdue', title: 'Atrasadas', count: overdue.length, overdue: true });
      next.push(...overdue.map((task) => ({ type: 'task' as const, id: task.id, task, overdue: true })));
    }
    next.push({ type: 'section', id: 'pending', title: 'Pendentes', count: pending.length });
    next.push(...pending.map((task) => ({ type: 'task' as const, id: task.id, task })));
    if (completed.length) {
      next.push({ type: 'section', id: 'completed', title: 'Concluídas', count: completed.length });
      next.push(...completed.map((task) => ({ type: 'task' as const, id: task.id, task })));
    }
    return next;
  }, [selectedIso, tasks, todayIso]);

  const completedCount = tasks.filter((task) => task.status === 'Completed').length;

  const openCreate = () => {
    setEditingTask(null);
    setSheetVisible(true);
  };

  const openEdit = (task: DailyTask) => {
    setEditingTask(task);
    setSheetVisible(true);
  };

  const closeSheet = () => {
    setEditingTask(null);
    setSheetVisible(false);
  };

  const submitTask = (values: TaskFormValues) => {
    if (!values.title.trim()) {
      showToast('Informe um título', 'info');
      return;
    }
    if (editingTask) updateMutation.mutate({ id: editingTask.id, values });
    else createMutation.mutate(values);
  };

  const toggleTask = (task: DailyTask) => {
    if (task.status === 'Pending') completeMutation.mutate(task.id);
    else reopenMutation.mutate(task.id);
  };

  const confirmDelete = (task: DailyTask) => {
    Alert.alert('Excluir tarefa', `"${task.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(task.id) },
    ]);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <DateNavigation date={selectedDate} onChange={setSelectedDate} />
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => router.push('/backlog' as any)} style={styles.iconBtn}>
            <Ionicons name="file-tray-outline" size={22} color={C.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={openCreate} style={[styles.fab, { backgroundColor: C.primary }]}>
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={tasks.length ? rows : []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !tasks.length && styles.listEmpty]}
        ListHeaderComponent={
          tasks.length ? (
            <Text style={[styles.summary, { color: C.textSecondary }]}>
              {completedCount}/{tasks.length} concluídas
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="checkmark-circle-outline"
            title="Nenhuma tarefa nesta data"
            subtitle="Toque em + para adicionar uma tarefa"
          />
        }
        renderItem={({ item }) => {
          if (item.type === 'section') {
            return <SectionHeader title={item.title} count={item.count} overdue={item.overdue} />;
          }
          return (
            <TaskItem
              task={item.task}
              overdue={item.overdue}
              onToggle={toggleTask}
              onEdit={openEdit}
              onDelete={confirmDelete}
            />
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />

      <CreateTaskSheet
        visible={sheetVisible}
        task={editingTask}
        loading={createMutation.isPending || updateMutation.isPending}
        onClose={closeSheet}
        onSubmit={submitTask}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    alignItems: 'center',
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  fab: {
    alignItems: 'center',
    borderRadius: 999,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  list: {
    paddingTop: 12,
  },
  listEmpty: {
    flexGrow: 1,
  },
  summary: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
});
