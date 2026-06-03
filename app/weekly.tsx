import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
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
import { addDays, formatLocalDate, parseLocalDate } from '@/lib/date';
import { asArray, asObject } from '@/lib/response';
import type { WeeklyPlanning } from '@/types';

interface WeekFormValues {
  weekStart: string;
  theme?: string;
  intentions?: string;
  goals: string[];
}

interface CloseValues {
  review: string;
  score: number;
}

async function fetchCurrentWeek(): Promise<WeeklyPlanning | null> {
  try {
    const res = await api.get('/api/weekly-planning/current');
    return asObject<WeeklyPlanning>(res.data.data, ['week', 'weeklyPlanning']);
  } catch (error: unknown) {
    if (typeof error === 'object' && error && 'response' in error) {
      const response = (error as { response?: { status?: number } }).response;
      if (response?.status === 404) return null;
    }
    throw error;
  }
}

async function fetchWeeks(): Promise<WeeklyPlanning[]> {
  const res = await api.get('/api/weekly-planning?limit=8');
  return asArray<WeeklyPlanning>(res.data.data, ['weeks', 'weeklyPlanning']);
}

function getMonday(date = new Date()) {
  const next = new Date(date);
  const day = next.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + diff);
  return next;
}

function formatWeekRange(weekStart: string) {
  const start = parseLocalDate(weekStart.split('T')[0] ?? weekStart);
  const end = addDays(start, 4);
  const startLabel = start.toLocaleDateString('pt-BR', { day: '2-digit' });
  const endLabel = end.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${startLabel} - ${endLabel}`;
}

export default function WeeklyScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [formVisible, setFormVisible] = useState(false);
  const [closeVisible, setCloseVisible] = useState(false);
  const [editingWeek, setEditingWeek] = useState<WeeklyPlanning | null>(null);

  const currentQuery = useQuery({ queryKey: ['weekly-current'], queryFn: fetchCurrentWeek });
  const weeksQuery = useQuery({ queryKey: ['weekly-history'], queryFn: fetchWeeks });

  const current = currentQuery.data;
  const weeks = weeksQuery.data ?? [];
  const previousWeeks = useMemo(
    () => weeks.filter((week) => week.id !== current?.id),
    [current?.id, weeks],
  );

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['weekly-current'] });
    qc.invalidateQueries({ queryKey: ['weekly-history'] });
  };

  const createMutation = useMutation({
    mutationFn: (values: WeekFormValues) => api.post('/api/weekly-planning', values),
    onSuccess: () => {
      invalidate();
      closeForm();
      showToast('Semana criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: WeekFormValues }) =>
      api.put(`/api/weekly-planning/${id}`, values),
    onSuccess: () => {
      invalidate();
      closeForm();
      showToast('Semana atualizada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const closeMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: CloseValues }) =>
      api.patch(`/api/weekly-planning/${id}/close`, values),
    onSuccess: () => {
      invalidate();
      setCloseVisible(false);
      showToast('Semana encerrada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const openCreate = () => {
    setEditingWeek(null);
    setFormVisible(true);
  };

  const openEdit = (week: WeeklyPlanning) => {
    setEditingWeek(week);
    setFormVisible(true);
  };

  const closeForm = () => {
    setEditingWeek(null);
    setFormVisible(false);
  };

  const submitWeek = (values: WeekFormValues) => {
    if (!values.weekStart.trim()) {
      showToast('Informe o início da semana', 'info');
      return;
    }
    if (!values.goals.length) {
      showToast('Adicione pelo menos uma prioridade', 'info');
      return;
    }
    if (editingWeek) updateMutation.mutate({ id: editingWeek.id, values });
    else createMutation.mutate(values);
  };

  const submitClose = (values: CloseValues) => {
    if (!current) return;
    if (!values.review.trim()) {
      showToast('Escreva uma revisão da semana', 'info');
      return;
    }
    closeMutation.mutate({ id: current.id, values });
  };

  const refreshing = currentQuery.isRefetching || weeksQuery.isRefetching;
  const refresh = () => {
    currentQuery.refetch();
    weeksQuery.refetch();
  };

  if (currentQuery.isLoading || weeksQuery.isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={[styles.headerTitle, { color: C.text }]}>Minha Semana</Text>
          <Text style={[styles.subtitle, { color: C.textSecondary }]}>Planejamento e revisão semanal</Text>
        </View>
        <TouchableOpacity onPress={openCreate} style={[styles.fab, { backgroundColor: C.primary }]}>
          <Ionicons name="add" size={23} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={previousWeeks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.primary} />}
        ListHeaderComponent={
          <View style={styles.topContent}>
            {current ? (
              <CurrentWeekCard
                week={current}
                onEdit={() => openEdit(current)}
                onClose={() => setCloseVisible(true)}
              />
            ) : (
              <Card style={styles.emptyCurrent}>
                <Ionicons name="calendar-outline" size={30} color={C.primary} />
                <Text style={[styles.emptyCurrentTitle, { color: C.text }]}>Nenhuma semana em andamento</Text>
                <Text style={[styles.emptyCurrentText, { color: C.textSecondary }]}>
                  Crie uma nova semana para definir foco e prioridades.
                </Text>
                <Button title="Criar semana" onPress={openCreate} fullWidth />
              </Card>
            )}
            <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>SEMANAS ANTERIORES</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="calendar-outline"
            title="Sem histórico"
            subtitle="Semanas encerradas ou antigas aparecem aqui"
          />
        }
        renderItem={({ item }) => <WeekHistoryCard week={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      <WeekFormSheet
        visible={formVisible}
        week={editingWeek}
        loading={createMutation.isPending || updateMutation.isPending}
        onClose={closeForm}
        onSubmit={submitWeek}
      />
      <CloseWeekSheet
        visible={closeVisible}
        loading={closeMutation.isPending}
        onClose={() => setCloseVisible(false)}
        onSubmit={submitClose}
      />
    </ScreenContainer>
  );
}

function CurrentWeekCard({
  week,
  onEdit,
  onClose,
}: {
  week: WeeklyPlanning;
  onEdit: () => void;
  onClose: () => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <Card style={styles.currentCard}>
      <View style={styles.currentHeader}>
        <View>
          <Text style={[styles.cardKicker, { color: C.textSecondary }]}>Semana atual</Text>
          <Text style={[styles.weekRange, { color: C.text }]}>{formatWeekRange(week.weekStart)}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${C.success}22` }]}>
          <Text style={[styles.statusText, { color: C.success }]}>Em andamento</Text>
        </View>
      </View>

      <View style={styles.block}>
        <Text style={[styles.blockLabel, { color: C.textSecondary }]}>Foco Principal</Text>
        <Text style={[styles.theme, { color: C.text }]}>
          {week.theme ? `"${week.theme}"` : 'Sem foco definido'}
        </Text>
      </View>

      {week.intentions ? (
        <View style={styles.block}>
          <Text style={[styles.blockLabel, { color: C.textSecondary }]}>Intenções</Text>
          <Text style={[styles.intentions, { color: C.text }]}>{week.intentions}</Text>
        </View>
      ) : null}

      <View style={styles.block}>
        <Text style={[styles.blockLabel, { color: C.textSecondary }]}>Prioridades</Text>
        {week.goals.map((goal) => (
          <View key={goal} style={styles.priorityItem}>
            <Text style={[styles.bullet, { color: C.primary }]}>•</Text>
            <Text style={[styles.priorityText, { color: C.text }]}>{goal}</Text>
          </View>
        ))}
      </View>

      <View style={styles.cardActions}>
        <Button title="Editar" variant="outline" onPress={onEdit} />
        <Button title="Encerrar Semana" onPress={onClose} />
      </View>
    </Card>
  );
}

function WeekHistoryCard({ week }: { week: WeeklyPlanning }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const closed = !!week.closedAt || typeof week.score === 'number';

  return (
    <Card style={styles.historyCard}>
      <View style={styles.historyHeader}>
        <View style={styles.historyCopy}>
          <Text style={[styles.historyRange, { color: C.text }]}>{formatWeekRange(week.weekStart)}</Text>
          <Text style={[styles.historyTheme, { color: C.textSecondary }]} numberOfLines={1}>
            {week.theme ?? 'Sem foco definido'}
          </Text>
        </View>
        <View style={[styles.historyBadge, { backgroundColor: `${closed ? C.primary : C.warning}18` }]}>
          <Text style={[styles.historyBadgeText, { color: closed ? C.primary : C.warning }]}>
            {closed ? `${week.score ?? '-'} / 5` : 'Aberta'}
          </Text>
        </View>
      </View>
      {week.review ? <Text style={[styles.review, { color: C.textSecondary }]} numberOfLines={2}>{week.review}</Text> : null}
    </Card>
  );
}

function WeekFormSheet({
  visible,
  week,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  week?: WeeklyPlanning | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (values: WeekFormValues) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [weekStart, setWeekStart] = useState(formatLocalDate(getMonday()));
  const [theme, setTheme] = useState('');
  const [intentions, setIntentions] = useState('');
  const [goalDraft, setGoalDraft] = useState('');
  const [goals, setGoals] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) return;
    setWeekStart(week?.weekStart?.split('T')[0] ?? formatLocalDate(getMonday()));
    setTheme(week?.theme ?? '');
    setIntentions(week?.intentions ?? '');
    setGoals(week?.goals ?? []);
    setGoalDraft('');
  }, [visible, week]);

  const addGoal = () => {
    const next = goalDraft.trim();
    if (!next) return;
    setGoals((current) => [...current, next]);
    setGoalDraft('');
  };

  const removeGoal = (goal: string) => {
    setGoals((current) => current.filter((item) => item !== goal));
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <ScrollView
        style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}
        contentContainerStyle={styles.sheetContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.sheetTitle, { color: C.text }]}>{week ? 'Editar Semana' : 'Nova Semana'}</Text>
        <Input label="Início da semana" placeholder="AAAA-MM-DD" value={weekStart} onChangeText={setWeekStart} />
        <Input label="Foco principal" placeholder="Ex: Finalizar módulo mobile" value={theme} onChangeText={setTheme} />
        <Input
          label="Intenções"
          placeholder="Como você quer conduzir a semana?"
          value={intentions}
          onChangeText={setIntentions}
          multiline
          numberOfLines={3}
          style={styles.textArea}
        />
        <Text style={[styles.sheetLabel, { color: C.textSecondary }]}>Prioridades</Text>
        <View style={styles.addRow}>
          <View style={styles.addInput}>
            <Input
              placeholder="Adicionar prioridade"
              value={goalDraft}
              onChangeText={setGoalDraft}
              onSubmitEditing={addGoal}
              returnKeyType="done"
            />
          </View>
          <TouchableOpacity onPress={addGoal} style={[styles.addButton, { backgroundColor: C.primary }]}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.goalList}>
          {goals.map((goal) => (
            <TouchableOpacity
              key={goal}
              onPress={() => removeGoal(goal)}
              style={[styles.goalChip, { backgroundColor: `${C.primary}16` }]}
            >
              <Text style={[styles.goalChipText, { color: C.primary }]}>{goal} ×</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button
          title={week ? 'Salvar alterações' : 'Salvar'}
          onPress={() =>
            onSubmit({
              weekStart,
              theme: theme.trim() || undefined,
              intentions: intentions.trim() || undefined,
              goals,
            })
          }
          loading={loading}
          fullWidth
        />
      </ScrollView>
    </Modal>
  );
}

function CloseWeekSheet({
  visible,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (values: CloseValues) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [review, setReview] = useState('');
  const [score, setScore] = useState(4);

  useEffect(() => {
    if (!visible) return;
    setReview('');
    setScore(4);
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <View style={[styles.closeSheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.sheetTitle, { color: C.text }]}>Como foi a semana?</Text>
        <Input
          label="Revisão"
          placeholder="O que funcionou? O que ajustar?"
          value={review}
          onChangeText={setReview}
          multiline
          numberOfLines={5}
          style={styles.closeTextArea}
        />
        <Text style={[styles.sheetLabel, { color: C.textSecondary }]}>Nota</Text>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((value) => (
            <TouchableOpacity key={value} onPress={() => setScore(value)} style={styles.starBtn}>
              <Ionicons
                name={value <= score ? 'star' : 'star-outline'}
                size={30}
                color={value <= score ? C.warning : C.textSecondary}
              />
            </TouchableOpacity>
          ))}
        </View>
        <Button title="Encerrar" onPress={() => onSubmit({ review, score })} loading={loading} fullWidth />
      </View>
    </Modal>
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
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  fab: {
    alignItems: 'center',
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  list: {
    paddingTop: 16,
  },
  topContent: {
    gap: 16,
  },
  currentCard: {
    gap: 16,
  },
  currentHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardKicker: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  weekRange: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 3,
    textTransform: 'capitalize',
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '900',
  },
  block: {
    gap: 6,
  },
  blockLabel: {
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  theme: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 24,
  },
  intentions: {
    fontSize: 14,
    lineHeight: 20,
  },
  priorityItem: {
    flexDirection: 'row',
    gap: 8,
  },
  bullet: {
    fontSize: 18,
    lineHeight: 22,
  },
  priorityText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 21,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  emptyCurrent: {
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  emptyCurrentTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyCurrentText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
  },
  historyCard: {
    gap: 8,
  },
  historyHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  historyCopy: {
    flex: 1,
    gap: 3,
  },
  historyRange: {
    fontSize: 15,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  historyTheme: {
    fontSize: 12,
  },
  historyBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  historyBadgeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  review: {
    fontSize: 13,
    lineHeight: 18,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#00000066',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '88%',
  },
  sheetContent: {
    gap: 16,
    padding: 24,
    paddingBottom: 34,
  },
  closeSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    gap: 16,
    padding: 24,
  },
  handle: {
    alignSelf: 'center',
    borderRadius: 999,
    height: 4,
    width: 54,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  sheetLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  textArea: {
    height: 84,
    textAlignVertical: 'top',
  },
  closeTextArea: {
    height: 122,
    textAlignVertical: 'top',
  },
  addRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 10,
  },
  addInput: {
    flex: 1,
  },
  addButton: {
    alignItems: 'center',
    borderRadius: 10,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  goalList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  goalChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  goalChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  stars: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  starBtn: {
    padding: 3,
  },
});
