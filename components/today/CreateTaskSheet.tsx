import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { DailyTask, Priority } from '@/types';
import { PriorityChips } from './PriorityChips';

interface TaskFormValues {
  title: string;
  notes?: string;
  priority: Priority;
}

interface Props {
  visible: boolean;
  task?: DailyTask | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (values: TaskFormValues) => void;
}

export function CreateTaskSheet({ visible, task, loading, onClose, onSubmit }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('Medium');

  useEffect(() => {
    if (!visible) return;
    setTitle(task?.title ?? '');
    setNotes(task?.notes ?? '');
    setPriority(task?.priority ?? 'Medium');
  }, [task, visible]);

  const submit = () => {
    onSubmit({ title: title.trim(), notes: notes.trim() || undefined, priority });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.title, { color: C.text }]}>{task ? 'Editar tarefa' : 'Nova Tarefa'}</Text>
        <Input
          label="Título *"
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
          style={styles.textArea}
        />
        <Text style={[styles.label, { color: C.textSecondary }]}>Prioridade</Text>
        <PriorityChips value={priority} onChange={setPriority} />
        <Button
          title={task ? 'Salvar alterações' : 'Salvar'}
          onPress={submit}
          loading={loading}
          fullWidth
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#00000066',
  },
  sheet: {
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
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  textArea: {
    height: 84,
    textAlignVertical: 'top',
  },
});
