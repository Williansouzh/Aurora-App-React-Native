import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Card } from '@/components/ui/Card';
import type { DailyTask } from '@/types';
import { PRIORITY_COLOR, PRIORITY_LABEL } from './constants';

interface Props {
  task: DailyTask;
  onToggle?: (task: DailyTask) => void;
  onEdit?: (task: DailyTask) => void;
  onDelete: (task: DailyTask) => void;
  overdue?: boolean;
  hideToggle?: boolean;
}

export function TaskItem({ task, onToggle, onEdit, onDelete, overdue, hideToggle }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const completed = task.status === 'Completed';

  return (
    <Card style={[styles.card, overdue && styles.overdueCard]}>
      <View style={styles.row}>
        {hideToggle ? null : (
          <TouchableOpacity
            onPress={() => onToggle?.(task)}
            style={[
              styles.checkbox,
              {
                borderColor: completed ? C.success : overdue ? '#F59E0B' : C.border,
                backgroundColor: completed ? C.success : 'transparent',
              },
            ]}
          >
            {completed ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
          </TouchableOpacity>
        )}

        <TouchableOpacity disabled={!onEdit} onPress={() => onEdit?.(task)} style={styles.copy}>
          <Text
            style={[
              styles.title,
              { color: C.text },
              completed && { color: C.textSecondary, textDecorationLine: 'line-through' },
            ]}
          >
            {task.title}
          </Text>
          {task.notes ? (
            <Text style={[styles.notes, { color: C.textSecondary }]} numberOfLines={2}>
              {task.notes}
            </Text>
          ) : null}
          <View style={[styles.badge, { backgroundColor: `${PRIORITY_COLOR[task.priority]}22` }]}>
            <Text style={[styles.badgeText, { color: PRIORITY_COLOR[task.priority] }]}>
              {PRIORITY_LABEL[task.priority]}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => onDelete(task)} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={19} color={C.textSecondary} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 12,
  },
  overdueCard: {
    borderLeftColor: '#F59E0B',
    borderLeftWidth: 4,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  checkbox: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    height: 24,
    justifyContent: 'center',
    marginTop: 2,
    width: 24,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  notes: {
    fontSize: 13,
    lineHeight: 18,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    marginTop: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  deleteBtn: {
    padding: 4,
  },
});
