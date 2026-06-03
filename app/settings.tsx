import { ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useAuthStore } from '@/stores/authStore';
import { API_BASE_URL } from '@/lib/config';

type Row = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color?: string;
  value?: string;
  onPress?: () => void;
};

export default function SettingsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const { user, logout } = useAuthStore();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const isAdmin = user?.role === 'Admin';

  const accountRows: Row[] = [
    { label: 'Editar perfil', icon: 'person-outline', onPress: () => router.push('/(tabs)/profile') },
    { label: 'Nome', icon: 'text-outline', value: user?.name },
    { label: 'E-mail', icon: 'mail-outline', value: user?.email },
  ];

  const appRows: Row[] = [
    { label: 'Tema', icon: 'contrast-outline', value: scheme === 'dark' ? 'Escuro' : 'Claro' },
    { label: 'Servidor', icon: 'server-outline', value: API_BASE_URL.replace(/^https?:\/\//, '') },
    { label: 'Versão', icon: 'information-circle-outline', value: Constants.expoConfig?.version ?? '1.0.0' },
  ];

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Configurações</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Section title="CONTA" C={C}>
          {accountRows.map((r, i, arr) => (
            <RowItem key={r.label} row={r} last={i === arr.length - 1} C={C} />
          ))}
        </Section>

        <Section title="APLICATIVO" C={C}>
          {appRows.map((r, i, arr) => (
            <RowItem key={r.label} row={r} last={i === arr.length - 1} C={C} />
          ))}
        </Section>

        {isAdmin ? (
          <Section title="ADMINISTRAÇÃO" C={C}>
            <RowItem
              row={{ label: 'Painel de acesso', icon: 'shield-checkmark-outline', color: C.accent, onPress: () => router.push('/admin') }}
              last
              C={C}
            />
          </Section>
        ) : null}

        <Section title="SESSÃO" C={C}>
          <RowItem
            row={{ label: 'Sair da conta', icon: 'log-out-outline', color: C.error, onPress: () => setConfirmLogout(true) }}
            last
            C={C}
          />
        </Section>
      </ScrollView>

      <ConfirmModal
        visible={confirmLogout}
        title="Sair da conta"
        description="Você precisará entrar novamente para acessar seus dados."
        danger
        confirmLabel="Sair"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          logout();
        }}
      />
    </ScreenContainer>
  );
}

function Section({ title, children, C }: { title: string; children: ReactNode; C: (typeof Colors)['light'] }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>{title}</Text>
      <Card style={{ padding: 0, overflow: 'hidden' }}>{children}</Card>
    </View>
  );
}

function RowItem({ row, last, C }: { row: Row; last: boolean; C: (typeof Colors)['light'] }) {
  const content = (
    <View style={[styles.row, { borderBottomColor: C.border, borderBottomWidth: last ? 0 : 1 }]}>
      <Ionicons name={row.icon} size={20} color={row.color ?? C.primary} />
      <Text style={[styles.rowLabel, { color: row.color ?? C.text }]}>{row.label}</Text>
      {row.value ? (
        <Text style={[styles.rowValue, { color: C.textSecondary }]} numberOfLines={1}>
          {row.value}
        </Text>
      ) : null}
      {row.onPress ? <Ionicons name="chevron-forward" size={16} color={C.textSecondary} /> : null}
    </View>
  );

  if (row.onPress) {
    return <TouchableOpacity onPress={row.onPress}>{content}</TouchableOpacity>;
  }
  return content;
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  iconBtn: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  title: { fontSize: 18, fontWeight: '800' },
  content: { gap: 20, padding: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  rowValue: { fontSize: 13, maxWidth: 160 },
});
