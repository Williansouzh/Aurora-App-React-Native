import { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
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
import type { DiaryEntry, Mood } from '@/types';

const MOODS: { value: Mood; emoji: string; label: string }[] = [
  { value: 'Great', emoji: '🤩', label: 'Ótimo' },
  { value: 'Good', emoji: '😊', label: 'Bom' },
  { value: 'Neutral', emoji: '😐', label: 'Neutro' },
  { value: 'Bad', emoji: '😔', label: 'Ruim' },
  { value: 'Terrible', emoji: '😫', label: 'Péssimo' },
];

async function fetchDiary(): Promise<DiaryEntry[]> {
  const res = await api.get('/api/diary?pageSize=30');
  return res.data.data.items ?? res.data.data;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function DiaryScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const qc = useQueryClient();

  const [showModal, setShowModal] = useState(false);
  const [viewEntry, setViewEntry] = useState<DiaryEntry | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<Mood | undefined>(undefined);

  const { data: entries, isLoading } = useQuery({
    queryKey: ['diary'],
    queryFn: fetchDiary,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/api/diary', { title: title.trim(), content: content.trim(), mood }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['diary'] });
      resetForm();
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/diary/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['diary'] });
      setViewEntry(null);
    },
    onError: (e) => Alert.alert('Erro', getApiErrorMessage(e)),
  });

  const resetForm = () => {
    setTitle('');
    setContent('');
    setMood(undefined);
    setShowModal(false);
  };

  const handleCreate = () => {
    if (!title.trim()) return Alert.alert('', 'Informe um título');
    if (!content.trim()) return Alert.alert('', 'Escreva algo no conteúdo');
    createMutation.mutate();
  };

  const moodEmoji = (m?: Mood) => MOODS.find((x) => x.value === m)?.emoji ?? '';

  if (isLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: C.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <Text style={[styles.headerTitle, { color: C.text }]}>Diário</Text>
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={[styles.fab, { backgroundColor: C.primary }]}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, !entries?.length && styles.listEmpty]}
        ListEmptyComponent={
          <EmptyState
            icon="journal-outline"
            title="Nenhuma entrada ainda"
            subtitle="Registre seus pensamentos e sentimentos"
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => setViewEntry(item)}>
            <Card>
              <View style={styles.entryHeader}>
                <View style={styles.entryInfo}>
                  <Text style={[styles.entryTitle, { color: C.text }]}>{item.title}</Text>
                  <Text style={[styles.entryDate, { color: C.textSecondary }]}>
                    {formatDate(item.createdAt)}
                  </Text>
                </View>
                {item.mood && (
                  <Text style={styles.moodEmoji}>{moodEmoji(item.mood)}</Text>
                )}
              </View>
              <Text style={[styles.entryPreview, { color: C.textSecondary }]} numberOfLines={2}>
                {item.content}
              </Text>
              {item.tags && item.tags.length > 0 && (
                <View style={styles.tagsRow}>
                  {item.tags.map((tag) => (
                    <View key={tag} style={[styles.tag, { backgroundColor: C.primary + '22' }]}>
                      <Text style={[styles.tagText, { color: C.primary }]}>#{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Card>
          </TouchableOpacity>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      {/* View Entry Modal */}
      <Modal visible={!!viewEntry} animationType="slide">
        {viewEntry && (
          <SafeAreaView style={[styles.flex, { backgroundColor: C.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: C.border }]}>
              <TouchableOpacity onPress={() => setViewEntry(null)}>
                <Ionicons name="arrow-back" size={24} color={C.text} />
              </TouchableOpacity>
              <Text style={[styles.modalHeaderTitle, { color: C.text }]}>Entrada</Text>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Excluir entrada', '', [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Excluir',
                      style: 'destructive',
                      onPress: () => deleteMutation.mutate(viewEntry.id),
                    },
                  ])
                }
              >
                <Ionicons name="trash-outline" size={22} color={C.error} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.entryView}>
              <View style={styles.entryViewHeader}>
                <Text style={[styles.entryViewTitle, { color: C.text }]}>{viewEntry.title}</Text>
                <View style={styles.entryViewMeta}>
                  <Text style={[styles.entryViewDate, { color: C.textSecondary }]}>
                    {formatDate(viewEntry.createdAt)}
                  </Text>
                  {viewEntry.mood && (
                    <Text style={styles.moodEmoji}>{moodEmoji(viewEntry.mood)}</Text>
                  )}
                </View>
              </View>
              <Text style={[styles.entryViewContent, { color: C.text }]}>{viewEntry.content}</Text>
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      {/* Create Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova entrada</Text>

          <Input
            label="Título"
            placeholder="Como foi seu dia?"
            value={title}
            onChangeText={setTitle}
            autoFocus
          />

          <Input
            label="Conteúdo"
            placeholder="Escreva aqui..."
            value={content}
            onChangeText={setContent}
            multiline
            numberOfLines={5}
            style={{ height: 120, textAlignVertical: 'top' }}
          />

          <Text style={[styles.label, { color: C.textSecondary }]}>Como você está se sentindo?</Text>
          <View style={styles.moodsRow}>
            {MOODS.map((m) => (
              <TouchableOpacity
                key={m.value}
                onPress={() => setMood(mood === m.value ? undefined : m.value)}
                style={[
                  styles.moodBtn,
                  mood === m.value && { backgroundColor: C.primary + '33', borderColor: C.primary, borderWidth: 1.5 },
                ]}
              >
                <Text style={styles.moodBtnEmoji}>{m.emoji}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button title="Salvar" onPress={handleCreate} loading={createMutation.isPending} fullWidth />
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
  entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  entryInfo: { flex: 1, gap: 2 },
  entryTitle: { fontSize: 16, fontWeight: '600' },
  entryDate: { fontSize: 12 },
  moodEmoji: { fontSize: 24 },
  entryPreview: { fontSize: 14, lineHeight: 20 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  tagText: { fontSize: 12, fontWeight: '500' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalHeaderTitle: { fontSize: 18, fontWeight: '600' },
  entryView: { padding: 24, gap: 16 },
  entryViewHeader: { gap: 8 },
  entryViewTitle: { fontSize: 22, fontWeight: '700' },
  entryViewMeta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  entryViewDate: { fontSize: 14 },
  entryViewContent: { fontSize: 16, lineHeight: 26 },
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
  moodsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moodBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  moodBtnEmoji: { fontSize: 28 },
});
