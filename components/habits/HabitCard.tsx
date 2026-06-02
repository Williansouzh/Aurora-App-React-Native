import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { areaColors } from '@/theme/colors';
import type { Habit, HabitFrequency } from '@/types';

const FREQ_LABEL: Record<HabitFrequency, string> = { daily: 'Diário', weekly: 'Semanal' };

interface Props {
  habit: Habit;
  onCheckIn: (habit: Habit) => void;
  onActions: (habit: Habit) => void;
}

export function HabitCard({ habit, onCheckIn, onActions }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const areaColor = habit.color ?? areaColors[habit.area] ?? C.primary;
  const paused = habit.status === 'Paused';
  const checked = !!habit.checkedInToday;
  const completion = Math.max(0, Math.min(habit.completionRate ?? 0, 100));

  return (
    <TouchableOpacity onLongPress={() => onActions(habit)} activeOpacity={0.88}>
      <Card style={[styles.card, paused && styles.pausedCard]}>
        <View style={styles.topRow}>
          <View style={[styles.iconCircle, { backgroundColor: `${areaColor}22` }]}>
            <Ionicons name={habit.area === 'Aprendizado' ? 'book-outline' : 'flame-outline'} size={20} color={areaColor} />
          </View>
          <View style={styles.copy}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: C.text }]}>{habit.name}</Text>
              {paused ? (
                <View style={[styles.pausedBadge, { backgroundColor: `${C.warning}22` }]}>
                  <Text style={[styles.pausedText, { color: C.warning }]}>Pausado</Text>
                </View>
              ) : null}
            </View>
            {habit.description ? (
              <Text style={[styles.description, { color: C.textSecondary }]} numberOfLines={2}>
                {habit.description}
              </Text>
            ) : null}
            <Text style={[styles.meta, { color: areaColor }]}>
              {habit.area} · {FREQ_LABEL[habit.frequencyType]} · {habit.difficulty}
              {habit.timesPerWeek ? ` · ${habit.timesPerWeek}x/sem` : ''}
            </Text>
          </View>
          <TouchableOpacity onPress={() => onActions(habit)} style={styles.iconBtn}>
            <Ionicons name="ellipsis-horizontal" size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: C.border }]}>
          <View style={[styles.progressFill, { width: `${completion}%` as any, backgroundColor: areaColor }]} />
        </View>

        <View style={styles.footer}>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Ionicons name="flame" size={15} color={areaColor} />
              <Text style={[styles.statText, { color: C.textSecondary }]}>{habit.currentStreak ?? 0} dias</Text>
            </View>
            <View style={styles.stat}>
              <Ionicons name="trophy-outline" size={15} color={C.warning} />
              <Text style={[styles.statText, { color: C.textSecondary }]}>{habit.longestStreak ?? 0} dias</Text>
            </View>
          </View>

          <Button
            title={checked ? 'Check-in feito' : 'Check-in'}
            onPress={() => onCheckIn(habit)}
            disabled={checked || paused}
            variant={checked ? 'outline' : 'primary'}
          />
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
  },
  pausedCard: {
    opacity: 0.55,
  },
  topRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  iconCircle: {
    alignItems: 'center',
    borderRadius: 999,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  copy: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  meta: {
    fontSize: 12,
    fontWeight: '800',
  },
  pausedBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pausedText: {
    fontSize: 11,
    fontWeight: '900',
  },
  iconBtn: {
    padding: 4,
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
    gap: 10,
    justifyContent: 'space-between',
  },
  statsRow: {
    flex: 1,
    gap: 6,
  },
  stat: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  statText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
