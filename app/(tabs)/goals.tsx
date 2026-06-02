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
import type { Goal, GoalStatus } from '@/types';

const STATUS_OPTIONS: GoalStatus[] = ['Active', 'Completed', 'Abandoned'];
const STATUS_LABEL: Record<GoalStatus, string> = {
  Active: 'Ativa',
  Completed: 'Concluída',
  Abandoned: 'Abandonada',
};
const STATUS_COLOR: Record<GoalStatus, string> = {
  Active: '#8B5CF6',
  Completed: '#10B981',
  Abandoned: '#94A3B8',
};

async function fetchGoals(status: GoalStatus): Promise<Goal[]> {
  const res = await api.get(`/api/goals?status=${status}`);
  return res.data.data;
}

export default function GoalsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const qc = useQueryClient();

  const [filter, setFilter] = useState<GoalStatus>('Active');
  const [showModal, setShowModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [progressValue, setProgressValue] = useState('');

  const { data: goals, isLoading } = useQuery({
    queryKey: ['goals', filter],
    queryFn: () => fetchGoals(filter),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/goals', { title: title.trim(), description: description.trim() || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] });
      resetForm();
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const progressMutation = useMutation({
    mutationFn: ({ id, progress }: { id: string; progress: number }) =>
      api.patch(`/api/goals/${id}/progress`, { progress }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] });
      setShowProgressModal(null);
      setProgressValue('');
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: GoalStatus }) =>
      api.patch(`/api/goals/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setShowModal(false);
  };

  const handleCreate = () => {
    if (!title.trim()) return Alert.alert('', 'Informe um título');
    createMutation.mutate();
  };

  const handleProgress = () => {
    if (!showProgressModal) return;
    const val = parseInt(progressValue, 10);
    if (isNaN(val) || val < 0 || val > 100) return Alert.alert('', 'Valor entre 0 e 100');
    progressMutation.mutate({ id: showProgressModal.id, progress: val });
  };

  const handleStatusChange = (goal: Goal) => {
    if (goal.status !== 'Active') return;
    Alert.alert('Atualizar meta', 'Marcar como:', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Concluída', onPress: () => statusMutation.mutate({ id: goal.id, status: 'Completed' }) },
      { text: 'Abandonada', style: 'destructive', onPress: () => statusMutation.mutate({ id: goal.id, status: 'Abandoned' }) },
    ]);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: C.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <Text style={[styles.headerTitle, { color: C.text }]}>Metas</Text>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={[styles.fab, { backgroundColor: C.primary }]}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Filter */}
      <View style={[styles.filterRow, { borderBottomColor: C.border }]}>
        {STATUS_OPTIONS.map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => setFilter(s)}
            style={[
              styles.filterChip,
              filter === s && { backgroundColor: STATUS_COLOR[s] + '22' },
            ]}
          >
            <Text
              style={{
                color: filter === s ? STATUS_COLOR[s] : C.textSecondary,
                fontWeight: filter === s ? '700' : '400',
                fontSize: 13,
              }}
            >
              {STATUS_LABEL[s]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={goals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, !goals?.length && styles.listEmpty]}
        ListEmptyComponent={
          <EmptyState
            icon="flag-outline"
            title="Nenhuma meta aqui"
            subtitle={filter === 'Active' ? 'Toque em + para criar sua primeira meta' : undefined}
          />
        }
        renderItem={({ item }) => (
          <Card>
            <View style={styles.goalHeader}>
              <View style={styles.goalInfo}>
                <Text style={[styles.goalTitle, { color: C.text }]}>{item.title}</Text>
                {item.description ? (
                  <Text style={[styles.goalDesc, { color: C.textSecondary }]}>{item.description}</Text>
                ) : null}
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: STATUS_COLOR[item.status] + '22' },
                ]}
              >
                <Text style={[styles.statusText, { color: STATUS_COLOR[item.status] }]}>
                  {STATUS_LABEL[item.status]}
                </Text>
              </View>
            </View>

            {/* Progress bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressLabelRow}>
                <Text style={[styles.progressLabel, { color: C.textSecondary }]}>Progresso</Text>
                <Text style={[styles.progressValue, { color: C.text }]}>{item.progress}%</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: C.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${item.progress}%` as any,
                      backgroundColor: STATUS_COLOR[item.status],
                    },
                  ]}
                />
              </View>
            </View>

            {/* Milestones count */}
            {item.milestones?.length > 0 && (
              <Text style={[styles.milestones, { color: C.textSecondary }]}>
                {item.milestones.filter((m) => m.isCompleted).length}/{item.milestones.length} marcos
              </Text>
            )}

            {/* Actions */}
            {item.status === 'Active' && (
              <View style={styles.goalActions}>
                <Button
                  title="Progresso"
                  variant="outline"
                  onPress={() => {
                    setShowProgressModal(item);
                    setProgressValue(String(item.progress));
                  }}
                />
                <Button title="Status" variant="ghost" onPress={() => handleStatusChange(item)} />
              </View>
            )}
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      {/* Create Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova meta</Text>
          <Input label="Título" placeholder="O que você quer alcançar?" value={title} onChangeText={setTitle} autoFocus />
          <Input label="Descrição (opcional)" placeholder="Descreva sua meta..." value={description} onChangeText={setDescription} multiline numberOfLines={3} style={{ height: 80, textAlignVertical: 'top' }} />
          <Button title="Criar meta" onPress={handleCreate} loading={createMutation.isPending} fullWidth />
        </View>
      </Modal>

      {/* Progress Modal */}
      <Modal visible={!!showProgressModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={() => setShowProgressModal(null)} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Atualizar progresso</Text>
          <Text style={[styles.goalTitleSmall, { color: C.textSecondary }]}>
            {showProgressModal?.title}
          </Text>
          <Input
            label="Progresso (0–100)"
            placeholder="Ex: 75"
            value={progressValue}
            onChangeText={setProgressValue}
            keyboardType="numeric"
            autoFocus
          />
          <Button title="Atualizar" onPress={handleProgress} loading={progressMutation.isPending} fullWidth />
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
  fab: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
  list: { padding: 16 },
  listEmpty: { flex: 1 },
  goalHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  goalInfo: { flex: 1, gap: 4 },
  goalTitle: { fontSize: 16, fontWeight: '600' },
  goalDesc: { fontSize: 13 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  statusText: { fontSize: 12, fontWeight: '600' },
  progressSection: { gap: 6, marginBottom: 8 },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  progressLabel: { fontSize: 13 },
  progressValue: { fontSize: 13, fontWeight: '600' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  milestones: { fontSize: 12, marginBottom: 8 },
  goalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: {
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetTitle: { fontSize: 20, fontWeight: '700' },
  goalTitleSmall: { fontSize: 14, marginTop: -8 },
});
