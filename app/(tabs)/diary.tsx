import { useEffect, useState } from 'react';
import {
  Alert,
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
import { parseLocalDate } from '@/lib/date';
import { asArray } from '@/lib/response';
import { asObject } from '@/lib/response';
import type { DiaryEntry, Mood } from '@/types';
import { addDays, toIsoDate } from '@/components/today/date';

const MOODS: { value: Mood; emoji: string; label: string }[] = [
  { value: 1, emoji: '😞', label: 'Péssimo' },
  { value: 2, emoji: '😕', label: 'Ruim' },
  { value: 3, emoji: '😐', label: 'Neutro' },
  { value: 4, emoji: '🙂', label: 'Bom' },
  { value: 5, emoji: '😄', label: 'Ótimo' },
];

async function fetchEntryByDate(date: string): Promise<DiaryEntry | null> {
  try {
    const res = await api.get(`/api/diary/date/${date}`);
    return asObject<DiaryEntry>(res.data.data, ['entry', 'diary']);
  } catch (error: unknown) {
    if (typeof error === 'object' && error && 'response' in error) {
      const response = (error as { response?: { status?: number } }).response;
      if (response?.status === 404) return null;
    }
    throw error;
  }
}

async function fetchHistory(): Promise<DiaryEntry[]> {
  const res = await api.get('/api/diary?page=1&pageSize=30');
  return asArray<DiaryEntry>(res.data.data, ['entries', 'diary']);
}

function formatHeaderDate(date: Date) {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function formatHistoryDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function moodEmoji(mood?: Mood) {
  return MOODS.find((item) => item.value === mood)?.emoji ?? '';
}

export default function DiaryScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [historyVisible, setHistoryVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<Mood | undefined>();
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');

  const selectedIso = toIsoDate(selectedDate);

  const { data: entry, isLoading } = useQuery({
    queryKey: ['diary-date', selectedIso],
    queryFn: () => fetchEntryByDate(selectedIso),
  });

  const { data: history = [], isLoading: loadingHistory } = useQuery({
    queryKey: ['diary-history'],
    queryFn: fetchHistory,
  });

  useEffect(() => {
    setTitle(entry?.title ?? `Diário de ${selectedIso}`);
    setContent(entry?.content ?? '');
    setMood(entry?.mood);
    setTags(entry?.tags ?? []);
    setTagDraft('');
  }, [entry, selectedIso]);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['diary-date', selectedIso] });
    qc.invalidateQueries({ queryKey: ['diary-history'] });
    qc.invalidateQueries({ queryKey: ['home-diary'] });
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        mood,
        tags,
      };
      return entry ? api.put(`/api/diary/${entry.id}`, payload) : api.post('/api/diary', payload);
    },
    onSuccess: () => {
      invalidate();
      showToast(entry ? 'Entrada atualizada' : 'Entrada salva', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/diary/${id}`),
    onSuccess: () => {
      setHistoryVisible(false);
      invalidate();
      showToast('Entrada removida', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const save = () => {
    if (!title.trim()) {
      showToast('Informe um título', 'info');
      return;
    }
    if (!content.trim()) {
      showToast('Escreva algo no conteúdo', 'info');
      return;
    }
    saveMutation.mutate();
  };

  const addTag = () => {
    const normalized = tagDraft.trim().replace(/^#/, '');
    if (!normalized) return;
    if (!tags.includes(normalized)) setTags((current) => [...current, normalized]);
    setTagDraft('');
  };

  const removeTag = (tag: string) => {
    setTags((current) => current.filter((item) => item !== tag));
  };

  const openEntry = (item: DiaryEntry) => {
    const source = (item.createdAt ?? item.updatedAt ?? '').split('T')[0];
    setSelectedDate(parseLocalDate(source));
    setHistoryVisible(false);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <View style={styles.dateNav}>
          <Text style={[styles.headerTitle, { color: C.text }]}>Diário</Text>
          <View style={styles.dateRow}>
            <TouchableOpacity onPress={() => setSelectedDate((date) => addDays(date, -1))} style={styles.navBtn}>
              <Ionicons name="chevron-back" size={20} color={C.text} />
            </TouchableOpacity>
            <Text style={[styles.dateLabel, { color: C.textSecondary }]}>{formatHeaderDate(selectedDate)}</Text>
            <TouchableOpacity onPress={() => setSelectedDate((date) => addDays(date, 1))} style={styles.navBtn}>
              <Ionicons name="chevron-forward" size={20} color={C.text} />
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setHistoryVisible(true)}
          style={[styles.historyBtn, { borderColor: C.border }]}
        >
          <Ionicons name="time-outline" size={19} color={C.primary} />
          <Text style={[styles.historyText, { color: C.primary }]}>histórico</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[listPadding, styles.content]} keyboardShouldPersistTaps="handled">
        <Card style={styles.editor}>
          <Text style={[styles.sectionTitle, { color: C.text }]}>Como você está hoje?</Text>
          <View style={styles.moodsRow}>
            {MOODS.map((item) => (
              <TouchableOpacity
                key={item.value}
                onPress={() => setMood(mood === item.value ? undefined : item.value)}
                style={[
                  styles.moodBtn,
                  {
                    borderColor: mood === item.value ? C.primary : 'transparent',
                    backgroundColor: mood === item.value ? `${C.primary}25` : 'transparent',
                  },
                ]}
              >
                <Text style={styles.moodEmoji}>{item.emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Título"
            placeholder="Como foi seu dia?"
            value={title}
            onChangeText={setTitle}
          />
          <Input
            label="Entrada"
            placeholder="Escreva aqui..."
            value={content}
            onChangeText={setContent}
            multiline
            numberOfLines={8}
            style={styles.textArea}
          />

          <Text style={[styles.sectionTitle, { color: C.text }]}>Tags</Text>
          <View style={styles.tagInputRow}>
            <View style={styles.tagInput}>
              <Input
                placeholder="+ tag"
                value={tagDraft}
                onChangeText={setTagDraft}
                onSubmitEditing={addTag}
                returnKeyType="done"
              />
            </View>
            <TouchableOpacity onPress={addTag} style={[styles.addTagBtn, { backgroundColor: C.primary }]}>
              <Ionicons name="add" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.tagsRow}>
            {tags.map((tag) => (
              <TouchableOpacity
                key={tag}
                onPress={() => removeTag(tag)}
                style={[styles.tag, { backgroundColor: `${C.primary}18` }]}
              >
                <Text style={[styles.tagText, { color: C.primary }]}>#{tag} ×</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={entry ? 'Atualizar entrada' : 'Salvar entrada'}
            onPress={save}
            loading={saveMutation.isPending}
            fullWidth
          />
        </Card>
      </ScrollView>

      <Modal visible={historyVisible} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={() => setHistoryVisible(false)} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: C.text }]}>Entradas Recentes</Text>
            <TouchableOpacity onPress={() => setHistoryVisible(false)} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={C.text} />
            </TouchableOpacity>
          </View>
          {loadingHistory ? (
            <LoadingScreen />
          ) : (
            <FlatList
              data={history}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[styles.historyList, !history.length && styles.historyEmpty]}
              ListEmptyComponent={
                <EmptyState icon="journal-outline" title="Sem entradas" subtitle="As entradas salvas aparecem aqui" />
              }
              renderItem={({ item }) => (
                <TouchableOpacity onPress={() => openEntry(item)}>
                  <Card style={styles.historyCard}>
                    <Text style={styles.historyMood}>{moodEmoji(item.mood)}</Text>
                    <View style={styles.historyCopy}>
                      <Text style={[styles.historyTitle, { color: C.text }]}>{item.title}</Text>
                      <Text style={[styles.historyDate, { color: C.textSecondary }]}>
                        {formatHistoryDate(item.createdAt)}
                        {item.tags?.length ? ` · ${item.tags.map((tag) => `#${tag}`).join(' ')}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Excluir entrada', `"${item.title}"?`, [
                          { text: 'Cancelar', style: 'cancel' },
                          { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
                        ])
                      }
                      style={styles.historyDelete}
                    >
                      <Ionicons name="trash-outline" size={18} color={C.textSecondary} />
                    </TouchableOpacity>
                  </Card>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            />
          )}
        </View>
      </Modal>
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
    paddingVertical: 14,
  },
  dateNav: {
    gap: 3,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
  },
  dateRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  navBtn: {
    padding: 2,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  historyBtn: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  historyText: {
    fontSize: 13,
    fontWeight: '800',
  },
  content: {
    paddingTop: 16,
  },
  editor: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  moodsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  moodBtn: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  moodEmoji: {
    fontSize: 28,
  },
  textArea: {
    minHeight: 170,
    textAlignVertical: 'top',
  },
  tagInputRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 10,
  },
  tagInput: {
    flex: 1,
  },
  addTagBtn: {
    alignItems: 'center',
    borderRadius: 10,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '800',
  },
  overlay: {
    flex: 1,
    backgroundColor: '#00000066',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    maxHeight: '82%',
    padding: 20,
  },
  handle: {
    alignSelf: 'center',
    borderRadius: 999,
    height: 4,
    marginBottom: 12,
    width: 54,
  },
  sheetHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  historyList: {
    paddingBottom: 24,
  },
  historyEmpty: {
    minHeight: 220,
  },
  historyCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  historyMood: {
    fontSize: 24,
    width: 32,
  },
  historyCopy: {
    flex: 1,
    gap: 3,
  },
  historyDelete: {
    padding: 4,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  historyDate: {
    fontSize: 12,
    lineHeight: 17,
  },
});
