import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { Goal } from '@/types';

interface Props {
  visible: boolean;
  goal?: Goal | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (progress: number) => void;
}

const QUICK = [0, 25, 50, 75, 100];

export function ProgressSheet({ visible, goal, loading, onClose, onSubmit }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!visible) return;
    setValue(String(goal?.progress ?? 0));
  }, [goal, visible]);

  const submit = () => {
    const parsed = Number.parseInt(value, 10);
    onSubmit(parsed);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.title, { color: C.text }]}>Atualizar progresso</Text>
        <Text style={[styles.subtitle, { color: C.textSecondary }]}>{goal?.title}</Text>
        <View style={styles.quickRow}>
          {QUICK.map((item) => (
            <TouchableOpacity
              key={item}
              onPress={() => setValue(String(item))}
              style={[
                styles.quickChip,
                {
                  borderColor: C.primary,
                  backgroundColor: value === String(item) ? C.primary : 'transparent',
                },
              ]}
            >
              <Text style={[styles.quickText, { color: value === String(item) ? '#fff' : C.primary }]}>
                {item}%
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Input
          label="Progresso (0-100)"
          placeholder="Ex: 75"
          value={value}
          onChangeText={setValue}
          keyboardType="number-pad"
          autoFocus
        />
        <Button title="Atualizar" onPress={submit} loading={loading} fullWidth />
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
  subtitle: {
    fontSize: 14,
    marginTop: -10,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    flex: 1,
    minHeight: 38,
    justifyContent: 'center',
  },
  quickText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
