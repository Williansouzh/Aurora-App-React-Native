import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray } from '@/lib/response';
import { areaColors } from '@/theme/colors';
import type { TimelineEvent, TimelineEventType } from '@/types';

const PAGE_SIZE = 20;

const EVENT_META: Record<TimelineEventType, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  HabitCheckedIn: { icon: 'flame', color: '#F97316' },
  TaskCompleted: { icon: 'checkmark-done', color: '#10B981' },
  GoalProgressed: { icon: 'trending-up', color: '#6366F1' },
  GoalCompleted: { icon: 'flag', color: '#6366F1' },
  DiaryWritten: { icon: 'journal', color: '#8B5CF6' },
  EvolutionPhotoAdded: { icon: 'image', color: '#EC4899' },
  WeeklyReviewClosed: { icon: 'calendar', color: '#14B8A6' },
  MonthlyBudgetClosed: { icon: 'wallet', color: '#F59E0B' },
  StudySessionFinished: { icon: 'school', color: '#3B82F6' },
  StudyReviewCompleted: { icon: 'repeat', color: '#3B82F6' },
  StudyPracticeCompleted: { icon: 'construct', color: '#3B82F6' },
  AchievementUnlocked: { icon: 'trophy', color: '#EAB308' },
  ManualPost: { icon: 'create', color: '#64748B' },
};

function metaFor(type?: string) {
  return EVENT_META[type as TimelineEventType] ?? { icon: 'ellipse' as const, color: '#64748B' };
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

async function fetchPage(page: number): Promise<TimelineEvent[]> {
  const res = await api.get(`/api/timeline?page=${page}&pageSize=${PAGE_SIZE}`);
  return asArray<TimelineEvent>(res.data.data, ['events', 'timeline']);
}

export default function TimelineScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [composerOpen, setComposerOpen] = useState(false);

  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['timeline'],
      queryFn: ({ pageParam }) => fetchPage(pageParam),
      initialPageParam: 1,
      getNextPageParam: (last, all) => (last.length < PAGE_SIZE ? undefined : all.length + 1),
    });

  const events = (data?.pages.flat() ?? []).filter((e) => !e.isHidden);

  const favoriteMutation = useMutation({
    mutationFn: (ev: TimelineEvent) =>
      api.patch(`/api/timeline/${ev.id}/${ev.isFavorite ? 'unfavorite' : 'favorite'}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['timeline'] }),
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const hideMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/api/timeline/${id}/hide`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['timeline'] });
      showToast('Evento ocultado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const createMutation = useMutation({
    mutationFn: (body: { title: string; description?: string; area?: string }) =>
      api.post('/api/timeline', { ...body, type: 'ManualPost' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['timeline'] });
      setComposerOpen(false);
      showToast('Memória registrada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Linha da Vida</Text>
        <TouchableOpacity onPress={() => setComposerOpen(true)} style={styles.iconBtn}>
          <Ionicons name="add-circle" size={26} color={C.primary} />
        </TouchableOpacity>
      </View>

      {isError ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Não foi possível carregar"
          subtitle="Verifique a conexão e tente novamente."
        />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, !events.length && styles.grow]}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={false}
          onEndReachedThreshold={0.4}
          onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
          ListEmptyComponent={
            <EmptyState
              icon="time-outline"
              title="Sua história começa aqui"
              subtitle="Hábitos, metas e reflexões aparecem aqui automaticamente. Você também pode registrar memórias manuais."
            />
          }
          renderItem={({ item }) => {
            const meta = metaFor(item.type);
            const areaColor = item.area ? areaColors[item.area] : undefined;
            return (
              <Card style={styles.event}>
                <View style={[styles.eventIcon, { backgroundColor: `${meta.color}22` }]}>
                  <Ionicons name={meta.icon} size={20} color={meta.color} />
                </View>
                <View style={styles.eventBody}>
                  <Text style={[styles.eventTitle, { color: C.text }]}>{item.title}</Text>
                  {item.description ? (
                    <Text style={[styles.eventDesc, { color: C.textSecondary }]}>{item.description}</Text>
                  ) : null}
                  <View style={styles.eventMetaRow}>
                    <Text style={[styles.eventWhen, { color: C.textSecondary }]}>{formatWhen(item.occurredAt)}</Text>
                    {item.area ? (
                      <View style={[styles.areaTag, { backgroundColor: `${areaColor ?? C.primary}22` }]}>
                        <Text style={[styles.areaTagText, { color: areaColor ?? C.primary }]}>{item.area}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <View style={styles.eventActions}>
                  <TouchableOpacity onPress={() => favoriteMutation.mutate(item)} hitSlop={8}>
                    <Ionicons
                      name={item.isFavorite ? 'heart' : 'heart-outline'}
                      size={20}
                      color={item.isFavorite ? C.error : C.textSecondary}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => hideMutation.mutate(item.id)} hitSlop={8}>
                    <Ionicons name="eye-off-outline" size={20} color={C.textSecondary} />
                  </TouchableOpacity>
                </View>
              </Card>
            );
          }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListFooterComponent={
            isFetchingNextPage ? <ActivityIndicator style={{ marginVertical: 16 }} color={C.primary} /> : null
          }
        />
      )}

      <Composer
        visible={composerOpen}
        loading={createMutation.isPending}
        onClose={() => setComposerOpen(false)}
        onSubmit={(values) => createMutation.mutate(values)}
      />
    </ScreenContainer>
  );
}

function Composer({
  visible,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (v: { title: string; description?: string; area?: string }) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState<string | undefined>(undefined);
  const areas = Object.keys(areaColors);

  const submit = () => {
    if (!title.trim()) {
      showToast('Escreva um título', 'info');
      return;
    }
    onSubmit({ title: title.trim(), description: description.trim() || undefined, area });
    setTitle('');
    setDescription('');
    setArea(undefined);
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
        <Text style={[styles.sheetTitle, { color: C.text }]}>Nova memória</Text>
        <Input label="Título *" placeholder="O que aconteceu?" value={title} onChangeText={setTitle} autoFocus />
        <Input
          label="Detalhes"
          placeholder="Conte mais sobre esse momento..."
          value={description}
          onChangeText={setDescription}
          multiline
          style={{ minHeight: 90, textAlignVertical: 'top' }}
        />
        <Text style={[styles.areaLabel, { color: C.textSecondary }]}>Área (opcional)</Text>
        <View style={styles.wrapRow}>
          {areas.map((a) => (
            <TouchableOpacity
              key={a}
              onPress={() => setArea(area === a ? undefined : a)}
              style={[
                styles.areaChip,
                { borderColor: areaColors[a], backgroundColor: area === a ? areaColors[a] : 'transparent' },
              ]}
            >
              <Text style={[styles.areaChipText, { color: area === a ? '#fff' : areaColors[a] }]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Button title="Publicar" onPress={submit} loading={loading} fullWidth />
      </ScrollView>
    </Modal>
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
  list: { padding: 16 },
  grow: { flexGrow: 1 },
  event: { alignItems: 'flex-start', flexDirection: 'row', gap: 12 },
  eventIcon: { alignItems: 'center', borderRadius: 10, height: 40, justifyContent: 'center', width: 40 },
  eventBody: { flex: 1, gap: 4 },
  eventTitle: { fontSize: 15, fontWeight: '800' },
  eventDesc: { fontSize: 13, lineHeight: 19 },
  eventMetaRow: { alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 2 },
  eventWhen: { fontSize: 12 },
  areaTag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  areaTagText: { fontSize: 11, fontWeight: '800' },
  eventActions: { gap: 14 },
  overlay: { backgroundColor: '#00000066', flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '88%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  areaLabel: { fontSize: 14, fontWeight: '700' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  areaChip: { borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 8 },
  areaChipText: { fontSize: 12, fontWeight: '800' },
});
