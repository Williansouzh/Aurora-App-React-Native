import { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { api, getApiErrorMessage } from '@/lib/api';
import type { DailyTask, Priority } from '@/types';

const today = new Date().toISOString().split('T')[0];

const PRIORITIES: Priority[] = ['Low', 'Medium', 'High'];
const PRIORITY_LABEL: Record<Priority, string> = { Low: 'Baixa', Medium: 'Média', High: 'Alta' };
const PRIORITY_COLOR: Record<Priority, string> = {
  Low: '#10B981',
  Medium: '#F59E0B',
  High: '#EF4444',
};

async function fetchTodayTasks(): Promise<DailyTask[]> {
  const res = await api.get(`/api/today?date=${today}`);
  return res.data.data;
}

export default function TodayScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const qc = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['today', today],
    queryFn: fetchTodayTasks,
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/today/${id}/complete`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['today'] }),
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const reopenMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/today/${id}/reopen`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['today'] }),
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/today/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['today'] }),
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/today', {
        title: title.trim(),
        notes: notes.trim() || undefined,
        priority,
        date: today,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['today'] });
      resetForm();
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const resetForm = () => {
    setTitle('');
    setNotes('');
    setPriority('Medium');
    setShowModal(false);
  };

  const handleCreate = () => {
    if (!title.trim()) return Alert.alert('', 'Informe um título');
    createMutation.mutate();
  };

  const handleToggle = (task: DailyTask) => {
    if (task.status === 'Pending') completeMutation.mutate(task.id);
    else reopenMutation.mutate(task.id);
  };

  const handleDelete = (task: DailyTask) => {
    Alert.alert('Excluir tarefa', `"${task.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(task.id) },
    ]);
  };

  const dateLabel = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  if (isLoading) return <LoadingScreen />;

  const pending = tasks?.filter((t) => t.status === 'Pending') ?? [];
  const completed = tasks?.filter((t) => t.status === 'Completed') ?? [];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: C.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: C.text }]}>Hoje</Text>
          <Text style={[styles.headerDate, { color: C.textSecondary }]}>{dateLabel}</Text>
        </View>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={[styles.fab, { backgroundColor: C.primary }]}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={[...pending, ...completed]}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, tasks?.length === 0 && styles.listEmpty]}
        ListEmptyComponent={
          <EmptyState
            icon="checkmark-circle-outline"
            title="Nenhuma tarefa para hoje"
            subtitle="Toque em + para adicionar sua primeira tarefa"
          />
        }
        ListHeaderComponent={
          tasks && tasks.length > 0 ? (
            <Text style={[styles.summary, { color: C.textSecondary }]}>
              {completed.length}/{tasks.length} concluídas
            </Text>
          ) : null
        }
        renderItem={({ item }) => (
          <Card style={styles.taskCard}>
            <View style={styles.taskRow}>
              <TouchableOpacity
                onPress={() => handleToggle(item)}
                style={[
                  styles.checkbox,
                  {
                    borderColor: item.status === 'Completed' ? C.success : C.border,
                    backgroundColor: item.status === 'Completed' ? C.success : 'transparent',
                  },
                ]}
              >
                {item.status === 'Completed' && (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                )}
              </TouchableOpacity>

              <View style={styles.taskContent}>
                <Text
                  style={[
                    styles.taskTitle,
                    { color: C.text },
                    item.status === 'Completed' && {
                      textDecorationLine: 'line-through',
                      color: C.textSecondary,
                    },
                  ]}
                >
                  {item.title}
                </Text>
                {item.notes ? (
                  <Text style={[styles.taskNotes, { color: C.textSecondary }]}>{item.notes}</Text>
                ) : null}
                <View
                  style={[
                    styles.priorityBadge,
                    { backgroundColor: PRIORITY_COLOR[item.priority] + '22' },
                  ]}
                >
                  <Text style={[styles.priorityText, { color: PRIORITY_COLOR[item.priority] }]}>
                    {PRIORITY_LABEL[item.priority]}
                  </Text>
                </View>
              </View>

              <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
                <Ionicons name="trash-outline" size={18} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />

      {/* Add Task Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova tarefa</Text>
          <Input
            label="Título"
            placeholder="O que precisa ser feito?"
            value={title}
            onChangeText={setTitle}
            autoFocus
          />
          <Input
            label="Notas (opcional)"
            placeholder="Detalhes..."
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            style={{ height: 80, textAlignVertical: 'top' }}
          />
          <Text style={[styles.label, { color: C.textSecondary }]}>Prioridade</Text>
          <View style={styles.priorityRow}>
            {PRIORITIES.map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setPriority(p)}
                style={[
                  styles.priorityChip,
                  {
                    borderColor: PRIORITY_COLOR[p],
                    backgroundColor: priority === p ? PRIORITY_COLOR[p] : 'transparent',
                  },
                ]}
              >
                <Text
                  style={{
                    color: priority === p ? '#fff' : PRIORITY_COLOR[p],
                    fontWeight: '600',
                    fontSize: 13,
                  }}
                >
                  {PRIORITY_LABEL[p]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Button
            title="Adicionar"
            onPress={handleCreate}
            loading={createMutation.isPending}
            fullWidth
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontWeight: '700' },
  headerDate: { fontSize: 14, marginTop: 2, textTransform: 'capitalize' },
  fab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { padding: 16 },
  listEmpty: { flex: 1 },
  summary: { fontSize: 13, marginBottom: 12 },
  taskCard: { padding: 12 },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  taskContent: { flex: 1, gap: 4 },
  taskTitle: { fontSize: 16, fontWeight: '500' },
  taskNotes: { fontSize: 13 },
  priorityBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 4 },
  priorityText: { fontSize: 11, fontWeight: '600' },
  deleteBtn: { padding: 4 },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: {
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetTitle: { fontSize: 20, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '500' },
  priorityRow: { flexDirection: 'row', gap: 10 },
  priorityChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
});
