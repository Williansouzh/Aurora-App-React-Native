import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';

export function FinanceHeader({
  title,
  onAdd,
}: {
  title: string;
  onAdd?: () => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];

  return (
    <View style={[styles.header, { borderBottomColor: C.border }]}>
      <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
        <Ionicons name="arrow-back" size={24} color={C.text} />
      </TouchableOpacity>
      <Text style={[styles.title, { color: C.text }]}>{title}</Text>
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
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  iconBtn: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
  },
  fab: {
    alignItems: 'center',
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
});
