import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { addDays, formatLongDate, toIsoDate } from './date';

interface Props {
  date: Date;
  onChange: (date: Date) => void;
}

export function DateNavigation({ date, onChange }: Props) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const today = toIsoDate(new Date()) === toIsoDate(date);

  return (
    <View style={styles.row}>
      <TouchableOpacity onPress={() => onChange(addDays(date, -1))} style={styles.iconBtn}>
        <Ionicons name="chevron-back" size={22} color={C.text} />
      </TouchableOpacity>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: C.text }]}>{today ? 'Hoje' : 'Meu Dia'}</Text>
        <Text style={[styles.date, { color: C.textSecondary }]}>{formatLongDate(date)}</Text>
      </View>
      <TouchableOpacity onPress={() => onChange(addDays(date, 1))} style={styles.iconBtn}>
        <Ionicons name="chevron-forward" size={22} color={C.text} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  copy: {
    flex: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
  },
  date: {
    fontSize: 14,
    marginTop: 2,
    textTransform: 'capitalize',
  },
});
