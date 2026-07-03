import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { typography } from '@/theme/typography';

export function FinanceHeader({
  title,
  subtitle,
  onAdd,
}: {
  title: string;
  subtitle?: string;
  onAdd?: () => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
        <Ionicons name="arrow-back" size={22} color={C.text} />
      </TouchableOpacity>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: C.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: C.faint }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onAdd ? (
        <TouchableOpacity onPress={onAdd} style={[styles.fab, { backgroundColor: C.primary }]}>
          <Ionicons name="add" size={23} color="#fff" />
        </TouchableOpacity>
      ) : (
        <View style={styles.iconBtn} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  iconBtn: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  copy: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    fontFamily: typography.fontFamily.sans,
  },
  fab: {
    alignItems: 'center',
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
    shadowColor: '#3D4EAC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 9,
    elevation: 5,
  },
});
