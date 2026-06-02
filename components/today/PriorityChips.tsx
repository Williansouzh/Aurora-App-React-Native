import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Priority } from '@/types';
import { PRIORITIES, PRIORITY_COLOR, PRIORITY_LABEL, PRIORITY_SHORT } from './constants';

interface Props {
  value: Priority;
  onChange: (priority: Priority) => void;
  compact?: boolean;
}

export function PriorityChips({ value, onChange, compact }: Props) {
  return (
    <View style={styles.row}>
      {PRIORITIES.map((priority) => (
        <TouchableOpacity
          key={priority}
          onPress={() => onChange(priority)}
          style={[
            compact ? styles.compactChip : styles.chip,
            {
              borderColor: PRIORITY_COLOR[priority],
              backgroundColor: value === priority ? PRIORITY_COLOR[priority] : 'transparent',
            },
          ]}
        >
          <Text
            style={[
              styles.label,
              { color: value === priority ? '#fff' : PRIORITY_COLOR[priority] },
            ]}
          >
            {compact ? PRIORITY_SHORT[priority] : PRIORITY_LABEL[priority]}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    flex: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 12,
  },
  compactChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    height: 38,
    justifyContent: 'center',
    width: 48,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
  },
});
