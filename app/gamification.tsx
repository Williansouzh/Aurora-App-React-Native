import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api } from '@/lib/api';
import { asObject } from '@/lib/response';

interface Achievement {
  key?: string;
  title: string;
  description?: string;
  icon?: string;
  unlockedAt?: string;
  progress?: number;
  target?: number;
}

interface GamificationSnapshot {
  xp?: number;
  level?: number;
  levelTitle?: string;
  xpToNextLevel?: number;
  levelProgress?: number;
  achievements?: Achievement[];
}

const LEVEL_TITLES: Record<number, string> = {
  1: 'Início',
  5: 'Organizado',
  10: 'Consistente',
  20: 'Focado',
  30: 'Em evolução',
  50: 'Modo Aurora',
};

function levelTitleFor(level = 1) {
  const keys = Object.keys(LEVEL_TITLES)
    .map(Number)
    .sort((a, b) => a - b);
  let title = LEVEL_TITLES[1];
  for (const k of keys) if (level >= k) title = LEVEL_TITLES[k];
  return title;
}

async function fetchGamification(): Promise<GamificationSnapshot> {
  try {
    const res = await api.get('/api/gamification');
    const data = asObject<GamificationSnapshot>(res.data.data);
    if (data && (data.xp != null || data.level != null || data.achievements)) return data;
  } catch {
    // fallback abaixo
  }
  // Fallback: aproveita os campos de XP já entregues pela Home
  const res = await api.get('/api/home');
  const home = asObject<GamificationSnapshot>(res.data.data) ?? {};
  return {
    xp: home.xp,
    level: home.level,
    xpToNextLevel: home.xpToNextLevel,
    levelProgress: home.levelProgress,
    achievements: [],
  };
}

export default function GamificationScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const { data, isLoading } = useQuery({ queryKey: ['gamification'], queryFn: fetchGamification });

  if (isLoading) return <LoadingScreen />;
  const d = data ?? {};
  const level = d.level ?? 1;
  const progress = Math.max(0, Math.min(d.levelProgress ?? 0, 1));
  const unlocked = (d.achievements ?? []).filter((a) => a.unlockedAt);
  const locked = (d.achievements ?? []).filter((a) => !a.unlockedAt);

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Progresso</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={[styles.hero, { backgroundColor: C.primary, borderColor: C.primary }]}>
          <View style={styles.levelBadge}>
            <Text style={styles.levelNum}>{level}</Text>
          </View>
          <Text style={styles.levelTitle}>{d.levelTitle ?? levelTitleFor(level)}</Text>
          <Text style={styles.xp}>{d.xp ?? 0} XP</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.next}>
            {d.xpToNextLevel ? `Faltam ${d.xpToNextLevel} XP para o próximo nível` : `Nível ${level}`}
          </Text>
        </Card>

        <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>
          CONQUISTAS {unlocked.length ? `(${unlocked.length})` : ''}
        </Text>

        {!d.achievements?.length ? (
          <EmptyState
            icon="trophy-outline"
            title="Conquistas a caminho"
            subtitle="Continue registrando hábitos, metas e estudos para desbloquear conquistas."
          />
        ) : (
          <>
            {unlocked.map((a, i) => (
              <Card key={a.key ?? `u${i}`} style={styles.achievement}>
                <View style={[styles.achIcon, { backgroundColor: `${C.warning}22` }]}>
                  <Ionicons name="trophy" size={20} color={C.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.achTitle, { color: C.text }]}>{a.title}</Text>
                  {a.description ? <Text style={[styles.achDesc, { color: C.textSecondary }]}>{a.description}</Text> : null}
                </View>
                <Ionicons name="checkmark-circle" size={22} color={C.success} />
              </Card>
            ))}
            {locked.map((a, i) => (
              <Card key={a.key ?? `l${i}`} style={[styles.achievement, { opacity: 0.6 }]}>
                <View style={[styles.achIcon, { backgroundColor: `${C.textSecondary}22` }]}>
                  <Ionicons name="lock-closed" size={18} color={C.textSecondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.achTitle, { color: C.text }]}>{a.title}</Text>
                  {a.target ? (
                    <Text style={[styles.achDesc, { color: C.textSecondary }]}>
                      {a.progress ?? 0}/{a.target}
                    </Text>
                  ) : a.description ? (
                    <Text style={[styles.achDesc, { color: C.textSecondary }]}>{a.description}</Text>
                  ) : null}
                </View>
              </Card>
            ))}
          </>
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </ScreenContainer>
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
  iconBtn: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  title: { fontSize: 18, fontWeight: '800' },
  content: { gap: 12, padding: 16 },
  hero: { alignItems: 'center', gap: 8 },
  levelBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  levelNum: { color: '#fff', fontSize: 28, fontWeight: '900' },
  levelTitle: { color: '#fff', fontSize: 18, fontWeight: '900' },
  xp: { color: 'rgba(255,255,255,0.9)', fontSize: 15, fontWeight: '800' },
  barTrack: { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 999, height: 8, overflow: 'hidden', width: '100%' },
  barFill: { backgroundColor: '#fff', borderRadius: 999, height: 8 },
  next: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600' },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: 6 },
  achievement: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  achIcon: { alignItems: 'center', borderRadius: 10, height: 40, justifyContent: 'center', width: 40 },
  achTitle: { fontSize: 15, fontWeight: '800' },
  achDesc: { fontSize: 12, marginTop: 2 },
});
