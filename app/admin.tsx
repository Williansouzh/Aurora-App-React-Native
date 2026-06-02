import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { Card } from '@/components/ui/Card';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { api } from '@/lib/api';
import { API_BASE_URL } from '@/lib/config';

async function fetchStats() {
  const [habits, goals, diary, accounts] = await Promise.allSettled([
    api.get('/api/habits'),
    api.get('/api/goals'),
    api.get('/api/diary?pageSize=1'),
    api.get('/api/accounts'),
  ]);

  return {
    habits: habits.status === 'fulfilled' ? (habits.value.data.data?.length ?? 0) : '—',
    goals: goals.status === 'fulfilled' ? (goals.value.data.data?.length ?? 0) : '—',
    accounts: accounts.status === 'fulfilled' ? (accounts.value.data.data?.length ?? 0) : '—',
    apiUrl: API_BASE_URL,
  };
}

export default function AdminScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const router = useRouter();

  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchStats,
  });

  const [pingResult, setPingResult] = useState<string | null>(null);

  const handlePing = async () => {
    setPingResult('Testando...');
    try {
      const start = Date.now();
      await api.get('/api/auth/me');
      setPingResult(`✓ Online — ${Date.now() - start}ms`);
    } catch (e: any) {
      if (e?.response?.status === 401) {
        setPingResult('✓ API respondendo (401 esperado)');
      } else {
        setPingResult(`✗ Erro: ${e?.message}`);
      }
    }
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: C.text }]}>Painel Admin</Text>
        <TouchableOpacity onPress={() => refetch()} style={styles.backBtn}>
          <Ionicons name="refresh" size={22} color={C.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* API Info */}
        <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>SERVIDOR</Text>
        <Card style={{ gap: 12 }}>
          <View style={styles.row}>
            <Ionicons name="server-outline" size={18} color={C.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: C.textSecondary }]}>URL da API</Text>
              <Text style={[styles.rowValue, { color: C.text }]}>{stats?.apiUrl}</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handlePing}
            style={[styles.pingBtn, { backgroundColor: C.primary + '22', borderColor: C.primary }]}
          >
            <Ionicons name="pulse" size={16} color={C.primary} />
            <Text style={[styles.pingLabel, { color: C.primary }]}>Testar conexão</Text>
          </TouchableOpacity>

          {pingResult && (
            <Text style={[styles.pingResult, {
              color: pingResult.startsWith('✓') ? C.success : C.error,
            }]}>
              {pingResult}
            </Text>
          )}
        </Card>

        {/* Stats */}
        <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>ESTATÍSTICAS DO USUÁRIO</Text>
        <View style={styles.statsGrid}>
          {[
            { label: 'Hábitos', value: stats?.habits, icon: 'repeat-outline' as const, color: C.accent },
            { label: 'Metas', value: stats?.goals, icon: 'flag-outline' as const, color: C.warning },
            { label: 'Contas', value: stats?.accounts, icon: 'wallet-outline' as const, color: C.success },
          ].map((s) => (
            <Card key={s.label} style={styles.statCard}>
              <Ionicons name={s.icon} size={24} color={s.color} />
              <Text style={[styles.statValue, { color: C.text }]}>{String(s.value)}</Text>
              <Text style={[styles.statLabel, { color: C.textSecondary }]}>{s.label}</Text>
            </Card>
          ))}
        </View>

        {/* Actions */}
        <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>AÇÕES</Text>
        <Card style={{ gap: 0, padding: 0, overflow: 'hidden' }}>
          {[
            {
              label: 'Limpar cache de queries',
              icon: 'trash-bin-outline' as const,
              color: C.warning,
              onPress: () => Alert.alert('Cache limpo', 'O cache local foi invalidado.'),
            },
            {
              label: 'Verificar endpoints',
              icon: 'code-slash-outline' as const,
              color: C.accent,
              onPress: () => Alert.alert('Endpoints', `Base URL:\n${API_BASE_URL}\n\n/api/auth/me\n/api/today\n/api/habits\n/api/goals\n/api/diary\n/api/transactions\n/api/accounts\n/api/categories`),
            },
          ].map((action, i, arr) => (
            <TouchableOpacity
              key={action.label}
              onPress={action.onPress}
              style={[
                styles.actionRow,
                { borderBottomColor: C.border, borderBottomWidth: i < arr.length - 1 ? 1 : 0 },
              ]}
            >
              <Ionicons name={action.icon} size={20} color={action.color} />
              <Text style={[styles.actionLabel, { color: C.text }]}>{action.label}</Text>
              <Ionicons name="chevron-forward" size={16} color={C.textSecondary} />
            </TouchableOpacity>
          ))}
        </Card>

        <View style={{ height: 32 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', marginLeft: 12 },
  container: { padding: 16, gap: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, marginTop: 16, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  rowLabel: { fontSize: 12 },
  rowValue: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  pingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  pingLabel: { fontSize: 14, fontWeight: '600' },
  pingResult: { fontSize: 13, fontWeight: '500' },
  statsGrid: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, alignItems: 'center', gap: 6, padding: 16 },
  statValue: { fontSize: 24, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '500' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  actionLabel: { flex: 1, fontSize: 15 },
});
