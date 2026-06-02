import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { areaColors } from '@/theme/colors';
import type { Habit, HabitArea, HabitDifficulty, HabitFrequency } from '@/types';

export interface HabitFormValues {
  name: string;
  description?: string;
  area: HabitArea;
  frequencyType: HabitFrequency;
  difficulty: HabitDifficulty;
  timesPerWeek?: number;
  color?: string;
}

const AREAS = Object.keys(areaColors) as HabitArea[];
const FREQUENCIES: HabitFrequency[] = ['daily', 'weekly'];
const DIFFICULTIES: HabitDifficulty[] = ['Fácil', 'Médio', 'Difícil'];
const FREQ_LABEL: Record<HabitFrequency, string> = { daily: 'Diário', weekly: 'Semanal' };

interface Props {
  visible: boolean;
  habit?: Habit | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (values: HabitFormValues) => void;
}

export function HabitFormSheet({ visible, habit, loading, onClose, onSubmit }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState<HabitArea>('Saúde');
  const [frequencyType, setFrequencyType] = useState<HabitFrequency>('daily');
  const [difficulty, setDifficulty] = useState<HabitDifficulty>('Fácil');
  const [timesPerWeek, setTimesPerWeek] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(habit?.name ?? '');
    setDescription(habit?.description ?? '');
    setArea(habit?.area ?? 'Saúde');
    setFrequencyType(habit?.frequencyType ?? 'daily');
    setDifficulty(habit?.difficulty ?? 'Fácil');
    setTimesPerWeek(habit?.timesPerWeek ? String(habit.timesPerWeek) : '');
  }, [habit, visible]);

  const submit = () => {
    const parsedTimes = Number.parseInt(timesPerWeek, 10);
    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      area,
      frequencyType,
      difficulty,
      timesPerWeek: frequencyType === 'weekly' && parsedTimes > 0 ? parsedTimes : undefined,
      color: areaColors[area],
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
        <Text style={[styles.title, { color: C.text }]}>{habit ? 'Editar Ritual' : 'Novo Ritual'}</Text>

        <Input
          label="Nome *"
          placeholder="Ex: Meditar, Ler 30 min..."
          value={name}
          onChangeText={setName}
          autoFocus
        />
        <Input
          label="Descrição"
          placeholder="Por que este hábito é importante?"
          value={description}
          onChangeText={setDescription}
        />

        <Text style={[styles.label, { color: C.textSecondary }]}>Área</Text>
        <View style={styles.wrapRow}>
          {AREAS.map((value) => (
            <TouchableOpacity
              key={value}
              onPress={() => setArea(value)}
              style={[
                styles.areaChip,
                {
                  borderColor: areaColors[value],
                  backgroundColor: area === value ? areaColors[value] : 'transparent',
                },
              ]}
            >
              <Text style={[styles.smallChipText, { color: area === value ? '#fff' : areaColors[value] }]}>
                {value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, { color: C.textSecondary }]}>Frequência</Text>
        <View style={styles.segmentRow}>
          {FREQUENCIES.map((value) => (
            <TouchableOpacity
              key={value}
              onPress={() => setFrequencyType(value)}
              style={[
                styles.segment,
                {
                  borderColor: C.primary,
                  backgroundColor: frequencyType === value ? C.primary : 'transparent',
                },
              ]}
            >
              <Text style={[styles.segmentText, { color: frequencyType === value ? '#fff' : C.primary }]}>
                {FREQ_LABEL[value]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {frequencyType === 'weekly' ? (
          <Input
            label="Vezes por semana"
            placeholder="Ex: 3"
            value={timesPerWeek}
            onChangeText={setTimesPerWeek}
            keyboardType="number-pad"
          />
        ) : null}

        <Text style={[styles.label, { color: C.textSecondary }]}>Dificuldade</Text>
        <View style={styles.segmentRow}>
          {DIFFICULTIES.map((value) => (
            <TouchableOpacity
              key={value}
              onPress={() => setDifficulty(value)}
              style={[
                styles.segment,
                {
                  borderColor: C.warning,
                  backgroundColor: difficulty === value ? C.warning : 'transparent',
                },
              ]}
            >
              <Text style={[styles.segmentText, { color: difficulty === value ? '#fff' : C.warning }]}>
                {value}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          title={habit ? 'Salvar alterações' : 'Salvar'}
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
    maxHeight: '88%',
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
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  areaChip: {
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  smallChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
  },
  segment: {
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1.5,
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
