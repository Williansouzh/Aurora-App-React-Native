import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Card } from '@/components/ui/Card';
import type { Goal } from '@/types';
import { GOAL_STATUS_COLOR, GOAL_STATUS_LABEL } from './constants';

interface Props {
  goal: Goal;
  onPress: (goal: Goal) => void;
  onProgress: (goal: Goal) => void;
  onActions: (goal: Goal) => void;
}

export function GoalCard({ goal, onPress, onProgress, onActions }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const color = GOAL_STATUS_COLOR[goal.status];
  const milestones = goal.milestones ?? [];
  const completed = milestones.filter((milestone) => milestone.isCompleted).length;

  return (
    <TouchableOpacity onPress={() => onPress(goal)} activeOpacity={0.88}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <View style={styles.copy}>
            <Text style={[styles.title, { color: C.text }]}>{goal.title}</Text>
            <Text style={[styles.meta, { color: C.textSecondary }]}>
              {goal.category ? `${goal.category} · ` : ''}
              {goal.targetDate ? `até ${formatTarget(goal.targetDate)}` : 'sem prazo'}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
            <Text style={[styles.badgeText, { color }]}>{GOAL_STATUS_LABEL[goal.status]}</Text>
          </View>
        </View>

        {goal.description ? (
          <Text style={[styles.description, { color: C.textSecondary }]} numberOfLines={2}>
            {goal.description}
          </Text>
        ) : null}

        <View style={styles.progressSection}>
          <View style={styles.progressLabelRow}>
            <Text style={[styles.progressLabel, { color: C.textSecondary }]}>Progresso</Text>
            <Text style={[styles.progressValue, { color: C.text }]}>{goal.progress}%</Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: C.border }]}>
            <View style={[styles.progressFill, { width: `${goal.progress}%` as any, backgroundColor: color }]} />
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.milestones, { color: C.textSecondary }]}>
            {completed}/{milestones.length} milestones
          </Text>
          {goal.status === 'Active' ? (
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => onProgress(goal)} style={styles.iconBtn}>
                <Ionicons name="speedometer-outline" size={20} color={C.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => onActions(goal)} style={styles.iconBtn}>
                <Ionicons name="ellipsis-horizontal" size={20} color={C.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </Card>
    </TouchableOpacity>
  );
}

function formatTarget(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  progressSection: {
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  progressValue: {
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    borderRadius: 999,
    height: 8,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
    height: '100%',
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  milestones: {
    fontSize: 12,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 4,
  },
  iconBtn: {
    padding: 8,
  },
});
