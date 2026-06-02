import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { Goal } from '@/types';

export interface GoalFormValues {
  title: string;
  description?: string;
  targetDate?: string;
  category?: string;
}

interface Props {
  visible: boolean;
  goal?: Goal | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (values: GoalFormValues) => void;
}

export function GoalFormSheet({ visible, goal, loading, onClose, onSubmit }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    if (!visible) return;
    setTitle(goal?.title ?? '');
    setDescription(goal?.description ?? '');
    setTargetDate(goal?.targetDate?.split('T')[0] ?? '');
    setCategory(goal?.category ?? '');
  }, [goal, visible]);

  const submit = () => {
    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      targetDate: targetDate.trim() || undefined,
      category: category.trim() || undefined,
    });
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
        <Text style={[styles.title, { color: C.text }]}>{goal ? 'Editar meta' : 'Nova meta'}</Text>
        <Input
          label="Título *"
          placeholder="O que você quer alcançar?"
          value={title}
          onChangeText={setTitle}
          autoFocus
        />
        <Input
          label="Descrição"
          placeholder="Descreva sua meta..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          style={styles.textArea}
        />
        <Input
          label="Data alvo"
          placeholder="AAAA-MM-DD"
          value={targetDate}
          onChangeText={setTargetDate}
        />
        <Input
          label="Categoria"
          placeholder="Ex: Saúde, Carreira..."
          value={category}
          onChangeText={setCategory}
        />
        <Button
          title={goal ? 'Salvar alterações' : 'Criar meta'}
          onPress={submit}
          loading={loading}
          fullWidth
        />
      </ScrollView>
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
    maxHeight: '86%',
  },
  sheetContent: {
    gap: 16,
    padding: 24,
    paddingBottom: 34,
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
  textArea: {
    height: 86,
    textAlignVertical: 'top',
  },
});
