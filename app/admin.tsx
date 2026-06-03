import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { Card } from '@/components/ui/Card';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { api } from '@/lib/api';
import { asArray, asObject } from '@/lib/response';
import type { AccessSnapshot, AdminUser, ModuleAccessMode } from '@/types';

const ACCESS_COLOR: Record<ModuleAccessMode, string> = {
  Allowed: '#10B981',
  Denied: '#EF4444',
  Readonly: '#F59E0B',
  BetaOnly: '#8B5CF6',
  UpgradeRequired: '#6366F1',
};

const ACCESS_LABEL: Record<ModuleAccessMode, string> = {
  Allowed: 'Liberado',
  Denied: 'Bloqueado',
  Readonly: 'Leitura',
  BetaOnly: 'Beta',
  UpgradeRequired: 'Upgrade',
};

async function fetchSnapshot(): Promise<AccessSnapshot | null> {
  const res = await api.get('/api/access/me');
  return asObject<AccessSnapshot>(res.data.data);
}

async function fetchUsers(): Promise<AdminUser[]> {
  try {
    const res = await api.get('/api/admin/users');
    return asArray<AdminUser>(res.data.data, ['users']);
  } catch {
    return [];
  }
}

export default function AdminScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const router = useRouter();

  const { data: snapshot, isLoading } = useQuery({ queryKey: ['access-snapshot'], queryFn: fetchSnapshot });
  const { data: users = [] } = useQuery({ queryKey: ['admin-users'], queryFn: fetchUsers });

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Controle de Acesso</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={[styles.planCard, { backgroundColor: C.primary, borderColor: C.primary }]}>
          <Text style={styles.planLabel}>Plano atual</Text>
          <Text style={styles.planValue}>{snapshot?.planName ?? snapshot?.planKey ?? '—'}</Text>
          <Text style={styles.planMeta}>Papel: {snapshot?.role ?? '—'}</Text>
        </Card>

        <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>MÓDULOS</Text>
        {snapshot?.modules?.length ? (
          snapshot.modules.map((m) => (
            <Card key={m.key} style={styles.moduleRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.moduleName, { color: C.text }]}>{m.productName ?? m.name ?? m.key}</Text>
                <Text style={[styles.moduleMeta, { color: C.textSecondary }]}>
                  {m.key}
                  {m.releaseStage ? ` · ${m.releaseStage}` : ''}
                </Text>
              </View>
              <Badge label={ACCESS_LABEL[m.access] ?? m.access} color={ACCESS_COLOR[m.access] ?? C.textSecondary} />
            </Card>
          ))
        ) : (
          <Card>
            <Text style={{ color: C.textSecondary }}>Snapshot de acesso indisponível (/api/access/me).</Text>
          </Card>
        )}

        {users.length ? (
          <>
            <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>USUÁRIOS ({users.length})</Text>
            {users.map((u) => (
              <Card key={u.id} style={styles.userRow}>
                <View style={[styles.avatar, { backgroundColor: `${C.primary}18` }]}>
                  <Text style={[styles.avatarText, { color: C.primary }]}>{u.name?.[0]?.toUpperCase() ?? '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.moduleName, { color: C.text }]}>{u.name}</Text>
                  <Text style={[styles.moduleMeta, { color: C.textSecondary }]} numberOfLines={1}>
                    {u.email}
                    {u.planName ? ` · ${u.planName}` : ''}
                  </Text>
                </View>
                {u.status ? (
                  <Badge label={u.status} color={u.status === 'Active' ? C.success : C.warning} />
                ) : null}
              </Card>
            ))}
          </>
        ) : null}
        <View style={{ height: 24 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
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
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: '800' },
  iconBtn: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  title: { fontSize: 18, fontWeight: '800' },
  content: { gap: 10, padding: 16 },
  planCard: { gap: 4, marginBottom: 6 },
  planLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '800' },
  planValue: { color: '#fff', fontSize: 24, fontWeight: '900' },
  planMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: 10 },
  moduleRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  moduleName: { fontSize: 15, fontWeight: '800' },
  moduleMeta: { fontSize: 12, marginTop: 2 },
  userRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  avatar: { alignItems: 'center', borderRadius: 999, height: 40, justifyContent: 'center', width: 40 },
  avatarText: { fontSize: 16, fontWeight: '900' },
});
