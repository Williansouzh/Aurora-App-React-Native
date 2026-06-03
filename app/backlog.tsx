import { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer, useListPadding } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray } from '@/lib/response';
import type { DailyTask, Priority } from '@/types';
import { PriorityChips } from '@/components/today/PriorityChips';
import { TaskItem } from '@/components/today/TaskItem';

async function fetchBacklog(): Promise<DailyTask[]> {
  const res = await api.get('/api/today/backlog');
  return asArray<DailyTask>(res.data.data, ['tasks', 'backlog']);
}

export default function BacklogScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');

  const { data = [], isLoading } = useQuery({ queryKey: ['backlog'], queryFn: fetchBacklog });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['backlog'] });
    qc.invalidateQueries({ queryKey: ['today'] });
    qc.invalidateQueries({ queryKey: ['home-today'] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/today/backlog', {
        title: title.trim(),
        notes: notes.trim() || undefined,
        priority,
      }),
    onSuccess: () => {
      setTitle('');
      setNotes('');
      setPriority('Medium');
      invalidate();
      showToast('Tarefa adicionada ao backlog', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const moveMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/today/${id}/move-to-today`),
    onSuccess: () => {
      invalidate();
      showToast('Tarefa movida para hoje', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/today/${id}`),
    onSuccess: () => {
      invalidate();
      showToast('Tarefa removida', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const create = () => {
    if (!title.trim()) {
      showToast('Informe o que fazer', 'info');
      return;
    }
    createMutation.mutate();
  };

  const confirmDelete = (task: DailyTask) => {
    Alert.alert('Excluir tarefa', `"${task.title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(task.id) },
    ]);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Backlog</Text>
        <View style={styles.iconBtn} />
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !data.length && styles.emptyList]}
        ListHeaderComponent={
          <Card style={styles.capture}>
            <Text style={[styles.captureTitle, { color: C.text }]}>Captura Rápida</Text>
            <Input placeholder="O que fazer?" value={title} onChangeText={setTitle} />
            <Input placeholder="Notas (opcional)" value={notes} onChangeText={setNotes} />
            <PriorityChips value={priority} onChange={setPriority} compact />
            <Button title="Adicionar" onPress={create} loading={createMutation.isPending} fullWidth />
            <Text style={[styles.count, { color: C.textSecondary }]}>{data.length} tarefas</Text>
          </Card>
        }
        ListEmptyComponent={
          <EmptyState
            icon="file-tray-outline"
            title="Backlog vazio"
            subtitle="Capture tarefas sem data para organizar depois"
          />
        }
        renderItem={({ item }) => (
          <View style={styles.itemWrap}>
            <TaskItem
              task={item}
              onDelete={confirmDelete}
              hideToggle
            />
            <View style={styles.actions}>
              <Button
                title="Mover p/ hoje"
                variant="outline"
                onPress={() => moveMutation.mutate(item.id)}
              />
            </View>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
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
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconBtn: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  list: {
    gap: 10,
    paddingTop: 16,
  },
  emptyList: {
    flexGrow: 1,
  },
  capture: {
    gap: 12,
  },
  captureTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  count: {
    fontSize: 13,
    fontWeight: '700',
  },
  itemWrap: {
    gap: 8,
  },
  actions: {
    alignItems: 'flex-end',
  },
});
