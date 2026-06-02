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
import type { Habit, HabitFrequency } from '@/types';

const today = new Date().toISOString().split('T')[0];

const FREQ_LABEL: Record<HabitFrequency, string> = {
  Daily: 'Diário',
  Weekly: 'Semanal',
  Custom: 'Personalizado',
};

const FREQUENCIES: HabitFrequency[] = ['Daily', 'Weekly'];

async function fetchHabits(): Promise<Habit[]> {
  const res = await api.get('/api/habits?activeOnly=true');
  return res.data.data;
}

export default function HabitsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const qc = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<HabitFrequency>('Daily');

  const { data: habits, isLoading } = useQuery({
    queryKey: ['habits'],
    queryFn: fetchHabits,
  });

  const checkInMutation = useMutation({
    mutationFn: (id: string) => api.post(`/api/habits/${id}/check-in`, { date: today }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['habits'] });
      Alert.alert('✓', 'Check-in registrado!');
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/habits/${id}/pause`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['habits'] }),
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/habits', {
        name: name.trim(),
        description: description.trim() || undefined,
        frequency,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['habits'] });
      resetForm();
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const resetForm = () => {
    setName('');
    setDescription('');
    setFrequency('Daily');
    setShowModal(false);
  };

  const handleCreate = () => {
    if (!name.trim()) return Alert.alert('', 'Informe o nome do hábito');
    createMutation.mutate();
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: C.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <Text style={[styles.headerTitle, { color: C.text }]}>Hábitos</Text>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={[styles.fab, { backgroundColor: C.primary }]}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={habits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, !habits?.length && styles.listEmpty]}
        ListEmptyComponent={
          <EmptyState
            icon="repeat-outline"
            title="Nenhum hábito ainda"
            subtitle="Crie hábitos para acompanhar seu progresso diário"
          />
        }
        renderItem={({ item }) => (
          <Card>
            <View style={styles.habitRow}>
              {/* Color dot */}
              <View
                style={[
                  styles.colorDot,
                  { backgroundColor: item.color ?? C.primary },
                ]}
              />
              <View style={styles.habitContent}>
                <Text style={[styles.habitName, { color: C.text }]}>{item.name}</Text>
                {item.description ? (
                  <Text style={[styles.habitDesc, { color: C.textSecondary }]}>
                    {item.description}
                  </Text>
                ) : null}
                <Text style={[styles.habitFreq, { color: C.accent }]}>
                  {FREQ_LABEL[item.frequency]}
                </Text>
              </View>

              {/* Actions */}
              <View style={styles.habitActions}>
                <TouchableOpacity
                  onPress={() => checkInMutation.mutate(item.id)}
                  style={[styles.checkInBtn, { backgroundColor: C.success + '22' }]}
                >
                  <Ionicons name="checkmark-circle" size={28} color={C.success} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('Pausar hábito', `"${item.name}"?`, [
                      { text: 'Cancelar', style: 'cancel' },
                      { text: 'Pausar', onPress: () => pauseMutation.mutate(item.id) },
                    ])
                  }
                  style={styles.moreBtn}
                >
                  <Ionicons name="pause-circle-outline" size={22} color={C.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      {/* Create Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Novo hábito</Text>

          <Input
            label="Nome"
            placeholder="Ex: Meditar, Ler 30 min..."
            value={name}
            onChangeText={setName}
            autoFocus
          />

          <Input
            label="Descrição (opcional)"
            placeholder="Por que este hábito é importante?"
            value={description}
            onChangeText={setDescription}
          />

          <Text style={[styles.label, { color: C.textSecondary }]}>Frequência</Text>
          <View style={styles.freqRow}>
            {FREQUENCIES.map((f) => (
              <TouchableOpacity
                key={f}
                onPress={() => setFrequency(f)}
                style={[
                  styles.freqChip,
                  {
                    borderColor: C.primary,
                    backgroundColor: frequency === f ? C.primary : 'transparent',
                  },
                ]}
              >
                <Text
                  style={{ color: frequency === f ? '#fff' : C.primary, fontWeight: '600' }}
                >
                  {FREQ_LABEL[f]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button title="Criar hábito" onPress={handleCreate} loading={createMutation.isPending} fullWidth />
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
  list: { padding: 16 },
  listEmpty: { flex: 1 },
  habitRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  colorDot: { width: 12, height: 12, borderRadius: 6 },
  habitContent: { flex: 1, gap: 2 },
  habitName: { fontSize: 16, fontWeight: '600' },
  habitDesc: { fontSize: 13 },
  habitFreq: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  habitActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkInBtn: { padding: 6, borderRadius: 20 },
  moreBtn: { padding: 6 },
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
  freqRow: { flexDirection: 'row', gap: 12 },
  freqChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
});
