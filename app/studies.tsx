import { ReactNode, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray, asObject } from '@/lib/response';
import { formatLocalDate } from '@/lib/date';
import type {
  StudyDashboard,
  StudyReview,
  StudyReviewResult,
  StudySession,
  StudySkill,
  StudyStage,
} from '@/types';

type Tab = 'dashboard' | 'skills' | 'sessions' | 'reviews';

const TABS: { value: Tab; label: string }[] = [
  { value: 'dashboard', label: 'Painel' },
  { value: 'skills', label: 'Habilidades' },
  { value: 'sessions', label: 'Sessões' },
  { value: 'reviews', label: 'Revisões' },
];

const STAGES: { value: StudyStage; label: string }[] = [
  { value: 'Obtain', label: 'Obter' },
  { value: 'Organize', label: 'Organizar' },
  { value: 'Memorize', label: 'Memorizar' },
  { value: 'Apply', label: 'Aplicar' },
  { value: 'Teach', label: 'Ensinar' },
];

const REVIEW_RESULTS: { value: StudyReviewResult; label: string; color: string }[] = [
  { value: 'Again', label: 'Repetir', color: '#EF4444' },
  { value: 'Hard', label: 'Difícil', color: '#F59E0B' },
  { value: 'Good', label: 'Bom', color: '#10B981' },
  { value: 'Easy', label: 'Fácil', color: '#3B82F6' },
];

const STATUS_LABEL: Record<string, string> = {
  Active: 'Ativa',
  Backlog: 'Backlog',
  Paused: 'Pausada',
  Completed: 'Concluída',
  Archived: 'Arquivada',
};

export default function StudiesScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const [tab, setTab] = useState<Tab>('dashboard');

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Estudos</Text>
        <View style={styles.iconBtn} />
      </View>

      <View style={[styles.tabs, { borderBottomColor: C.border }]}>
        {TABS.map((t) => (
          <TouchableOpacity key={t.value} onPress={() => setTab(t.value)} style={styles.tab}>
            <Text style={[styles.tabText, { color: tab === t.value ? C.primary : C.textSecondary }]}>{t.label}</Text>
            {tab === t.value ? <View style={[styles.tabUnderline, { backgroundColor: C.primary }]} /> : null}
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'dashboard' && <DashboardTab />}
      {tab === 'skills' && <SkillsTab />}
      {tab === 'sessions' && <SessionsTab />}
      {tab === 'reviews' && <ReviewsTab />}
    </ScreenContainer>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function DashboardTab() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const { data, isLoading } = useQuery({
    queryKey: ['studies-dashboard'],
    queryFn: async () => {
      const res = await api.get('/api/studies/dashboard');
      return asObject<StudyDashboard>(res.data.data) ?? {};
    },
  });

  if (isLoading) return <LoadingScreen />;
  const d = data ?? {};

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Card style={[styles.hero, { backgroundColor: C.primary, borderColor: C.primary }]}>
        <Text style={styles.heroLabel}>XP de estudos</Text>
        <Text style={styles.heroValue}>{d.studyXp ?? 0} XP</Text>
        <Text style={styles.heroMeta}>🔥 {d.studyStreak ?? 0} dias de sequência</Text>
      </Card>

      <View style={styles.grid}>
        <Metric icon="time" color="#3B82F6" label="Min. estudados" value={String(d.weekMinutesStudied ?? 0)} C={C} />
        <Metric icon="hourglass" color="#6366F1" label="Min. planejados" value={String(d.weekMinutesPlanned ?? 0)} C={C} />
        <Metric icon="repeat" color="#F59E0B" label="Revisões vencidas" value={String(d.dueReviews ?? 0)} C={C} />
        <Metric icon="construct" color="#10B981" label="Práticas abertas" value={String(d.openPractices ?? 0)} C={C} />
      </View>

      <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>PRIORIDADES ATIVAS</Text>
      {d.activeSkills?.length ? (
        d.activeSkills.map((s) => (
          <Card key={s.id} style={styles.skillRow}>
            <View style={[styles.rank, { backgroundColor: `${C.primary}18` }]}>
              <Text style={[styles.rankText, { color: C.primary }]}>{s.priorityRank ?? '•'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.skillTitle, { color: C.text }]}>{s.title}</Text>
              {s.purpose ? (
                <Text style={[styles.skillSub, { color: C.textSecondary }]} numberOfLines={1}>
                  {s.purpose}
                </Text>
              ) : null}
            </View>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={{ color: C.textSecondary }}>Defina até 3 habilidades prioritárias na aba Habilidades.</Text>
        </Card>
      )}

      {d.recentSessions?.length ? (
        <>
          <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>SESSÕES RECENTES</Text>
          {d.recentSessions.map((s) => (
            <Card key={s.id} style={styles.skillRow}>
              <Ionicons name="school-outline" size={20} color={C.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.skillTitle, { color: C.text }]}>{s.skillTitle ?? 'Sessão'}</Text>
                <Text style={[styles.skillSub, { color: C.textSecondary }]}>
                  {s.actualMinutes ?? s.plannedMinutes} min · {new Date(s.date).toLocaleDateString('pt-BR')}
                </Text>
              </View>
            </Card>
          ))}
        </>
      ) : null}
      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

// ─── Skills ───────────────────────────────────────────────────────────────────
function SkillsTab() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [sheet, setSheet] = useState(false);

  const { data: skills = [], isLoading } = useQuery({
    queryKey: ['studies-skills'],
    queryFn: async () => asArray<StudySkill>((await api.get('/api/studies/skills')).data.data, ['skills']),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['studies-skills'] });
    qc.invalidateQueries({ queryKey: ['studies-dashboard'] });
  };

  const create = useMutation({
    mutationFn: (body: { title: string; category?: string; purpose?: string }) => api.post('/api/studies/skills', body),
    onSuccess: () => {
      invalidate();
      setSheet(false);
      showToast('Habilidade criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const toggle = useMutation({
    mutationFn: (s: StudySkill) =>
      api.patch(`/api/studies/skills/${s.id}/${s.status === 'Active' ? 'pause' : 'activate'}`),
    onSuccess: invalidate,
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;
  const activeCount = skills.filter((s) => s.status === 'Active').length;

  return (
    <>
      <FlatList
        data={skills}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.content, !skills.length && styles.grow]}
        ListHeaderComponent={
          <View style={styles.skillsHeader}>
            <Text style={[styles.counter, { color: C.textSecondary }]}>{activeCount}/3 ativas</Text>
            <TouchableOpacity onPress={() => setSheet(true)} style={[styles.addBtn, { backgroundColor: C.primary }]}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Nova</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="school-outline" title="Nenhuma habilidade" subtitle="Liste o que quer aprender e ative até 3 prioridades." />
        }
        renderItem={({ item }) => (
          <Card style={styles.skillCard}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.skillTitle, { color: C.text }]}>{item.title}</Text>
              <Text style={[styles.skillSub, { color: C.textSecondary }]}>
                {STATUS_LABEL[item.status] ?? item.status}
                {item.category ? ` · ${item.category}` : ''}
                {item.priorityScore ? ` · score ${Math.round(item.priorityScore)}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => toggle.mutate(item)}
              style={[styles.toggleBtn, { borderColor: item.status === 'Active' ? C.warning : C.success }]}
            >
              <Text style={[styles.toggleText, { color: item.status === 'Active' ? C.warning : C.success }]}>
                {item.status === 'Active' ? 'Pausar' : 'Ativar'}
              </Text>
            </TouchableOpacity>
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
      <SkillSheet visible={sheet} loading={create.isPending} onClose={() => setSheet(false)} onSubmit={(v) => create.mutate(v)} />
    </>
  );
}

// ─── Sessions ─────────────────────────────────────────────────────────────────
function SessionsTab() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [planning, setPlanning] = useState(false);
  const [finishing, setFinishing] = useState<StudySession | null>(null);

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['studies-sessions'],
    queryFn: async () => asArray<StudySession>((await api.get('/api/studies/sessions')).data.data, ['sessions']),
  });
  const { data: skills = [] } = useQuery({
    queryKey: ['studies-skills'],
    queryFn: async () => asArray<StudySkill>((await api.get('/api/studies/skills')).data.data, ['skills']),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['studies-sessions'] });
    qc.invalidateQueries({ queryKey: ['studies-dashboard'] });
  };

  const plan = useMutation({
    mutationFn: (body: { skillId: string; plannedMinutes: number; stage: StudyStage; date: string }) =>
      api.post('/api/studies/sessions', body),
    onSuccess: () => {
      invalidate();
      setPlanning(false);
      showToast('Sessão planejada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const finish = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
      api.patch(`/api/studies/sessions/${id}/finish`, body),
    onSuccess: () => {
      invalidate();
      setFinishing(null);
      showToast('Sessão finalizada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;

  return (
    <>
      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.content, !sessions.length && styles.grow]}
        ListHeaderComponent={
          <View style={styles.skillsHeader}>
            <Text style={[styles.counter, { color: C.textSecondary }]}>{sessions.length} sessões</Text>
            <TouchableOpacity onPress={() => setPlanning(true)} style={[styles.addBtn, { backgroundColor: C.primary }]}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Planejar</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="time-outline" title="Nenhuma sessão" subtitle="Planeje uma sessão de estudo para começar." />
        }
        renderItem={({ item }) => {
          const done = !!item.finishedAt || item.actualMinutes != null;
          return (
            <Card style={styles.skillCard}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.skillTitle, { color: C.text }]}>{item.skillTitle ?? 'Sessão'}</Text>
                <Text style={[styles.skillSub, { color: C.textSecondary }]}>
                  {done ? `${item.actualMinutes ?? 0} min realizados` : `${item.plannedMinutes} min planejados`} ·{' '}
                  {new Date(item.date).toLocaleDateString('pt-BR')}
                </Text>
              </View>
              {done ? (
                <Ionicons name="checkmark-circle" size={24} color={C.success} />
              ) : (
                <TouchableOpacity onPress={() => setFinishing(item)} style={[styles.toggleBtn, { borderColor: C.primary }]}>
                  <Text style={[styles.toggleText, { color: C.primary }]}>Finalizar</Text>
                </TouchableOpacity>
              )}
            </Card>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
      <PlanSessionSheet
        visible={planning}
        skills={skills.filter((s) => s.status === 'Active')}
        loading={plan.isPending}
        onClose={() => setPlanning(false)}
        onSubmit={(v) => plan.mutate(v)}
      />
      <FinishSessionSheet
        session={finishing}
        loading={finish.isPending}
        onClose={() => setFinishing(null)}
        onSubmit={(body) => finishing && finish.mutate({ id: finishing.id, body })}
      />
    </>
  );
}

// ─── Reviews ──────────────────────────────────────────────────────────────────
function ReviewsTab() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ['studies-reviews'],
    queryFn: async () => asArray<StudyReview>((await api.get('/api/studies/reviews/due')).data.data, ['reviews']),
  });

  const complete = useMutation({
    mutationFn: ({ id, result }: { id: string; result: StudyReviewResult }) =>
      api.patch(`/api/studies/reviews/${id}/complete`, { result }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['studies-reviews'] });
      qc.invalidateQueries({ queryKey: ['studies-dashboard'] });
      showToast('Revisão concluída', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;

  return (
    <FlatList
      data={reviews}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[styles.content, !reviews.length && styles.grow]}
      ListEmptyComponent={
        <EmptyState icon="checkmark-done-outline" title="Tudo em dia!" subtitle="Nenhuma revisão vencida no momento." />
      }
      renderItem={({ item }) => (
        <Card style={{ gap: 10 }}>
          <View>
            <Text style={[styles.skillTitle, { color: C.text }]}>{item.skillTitle ?? 'Revisão'}</Text>
            <Text style={[styles.skillSub, { color: C.textSecondary }]}>
              Vencida em {new Date(item.dueDate).toLocaleDateString('pt-BR')}
            </Text>
          </View>
          <View style={styles.resultRow}>
            {REVIEW_RESULTS.map((r) => (
              <TouchableOpacity
                key={r.value}
                onPress={() => complete.mutate({ id: item.id, result: r.value })}
                style={[styles.resultBtn, { borderColor: r.color }]}
              >
                <Text style={[styles.resultText, { color: r.color }]}>{r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      )}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
    />
  );
}

// ─── Sheets ───────────────────────────────────────────────────────────────────
function SkillSheet({
  visible,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (v: { title: string; category?: string; purpose?: string }) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [purpose, setPurpose] = useState('');

  useEffect(() => {
    if (visible) {
      setTitle('');
      setCategory('');
      setPurpose('');
    }
  }, [visible]);

  return (
    <SheetWrap visible={visible} onClose={onClose} title="Nova habilidade">
      <Input label="Título *" placeholder="Ex: Inglês" value={title} onChangeText={setTitle} autoFocus />
      <Input label="Categoria" placeholder="Ex: Idiomas" value={category} onChangeText={setCategory} />
      <Input
        label="Propósito"
        placeholder="Por que isso importa?"
        value={purpose}
        onChangeText={setPurpose}
        multiline
        style={{ minHeight: 70, textAlignVertical: 'top' }}
      />
      <Button
        title="Criar"
        loading={loading}
        fullWidth
        onPress={() => {
          if (!title.trim()) return showToast('Informe o título', 'info');
          onSubmit({ title: title.trim(), category: category.trim() || undefined, purpose: purpose.trim() || undefined });
        }}
      />
    </SheetWrap>
  );
}

function PlanSessionSheet({
  visible,
  skills,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  skills: StudySkill[];
  loading: boolean;
  onClose: () => void;
  onSubmit: (v: { skillId: string; plannedMinutes: number; stage: StudyStage; date: string }) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const [skillId, setSkillId] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [stage, setStage] = useState<StudyStage>('Apply');

  useEffect(() => {
    if (visible) {
      setSkillId(skills[0]?.id ?? '');
      setMinutes('30');
      setStage('Apply');
    }
  }, [visible, skills]);

  return (
    <SheetWrap visible={visible} onClose={onClose} title="Planejar sessão">
      <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Habilidade</Text>
      <View style={styles.wrapRow}>
        {skills.length ? (
          skills.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => setSkillId(s.id)}
              style={[styles.chip, { borderColor: C.primary, backgroundColor: skillId === s.id ? C.primary : 'transparent' }]}
            >
              <Text style={[styles.chipText, { color: skillId === s.id ? '#fff' : C.primary }]}>{s.title}</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={{ color: C.textSecondary }}>Ative uma habilidade primeiro.</Text>
        )}
      </View>

      <Input label="Minutos planejados" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" />

      <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Etapa</Text>
      <View style={styles.wrapRow}>
        {STAGES.map((s) => (
          <TouchableOpacity
            key={s.value}
            onPress={() => setStage(s.value)}
            style={[styles.chip, { borderColor: C.accent, backgroundColor: stage === s.value ? C.accent : 'transparent' }]}
          >
            <Text style={[styles.chipText, { color: stage === s.value ? '#fff' : C.accent }]}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Button
        title="Planejar"
        loading={loading}
        fullWidth
        onPress={() => {
          if (!skillId) return showToast('Selecione uma habilidade', 'info');
          const m = Number.parseInt(minutes, 10);
          if (!m || m <= 0) return showToast('Informe os minutos', 'info');
          onSubmit({ skillId, plannedMinutes: m, stage, date: formatLocalDate(new Date()) });
        }}
      />
    </SheetWrap>
  );
}

function FinishSessionSheet({
  session,
  loading,
  onClose,
  onSubmit,
}: {
  session: StudySession | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const [minutes, setMinutes] = useState('');
  const [focus, setFocus] = useState(3);
  const [summary, setSummary] = useState('');
  const [feynman, setFeynman] = useState('');

  useEffect(() => {
    if (session) {
      setMinutes(String(session.plannedMinutes ?? ''));
      setFocus(3);
      setSummary('');
      setFeynman('');
    }
  }, [session]);

  return (
    <SheetWrap visible={!!session} onClose={onClose} title="Finalizar sessão">
      <Input label="Minutos realizados" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" autoFocus />

      <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Foco</Text>
      <View style={styles.scoreRow}>
        {[1, 2, 3, 4, 5].map((n) => (
          <TouchableOpacity
            key={n}
            onPress={() => setFocus(n)}
            style={[styles.scoreDot, { borderColor: C.primary, backgroundColor: focus >= n ? C.primary : 'transparent' }]}
          >
            <Text style={[styles.scoreText, { color: focus >= n ? '#fff' : C.primary }]}>{n}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Input
        label="O que aprendeu?"
        placeholder="Resumo"
        value={summary}
        onChangeText={setSummary}
        multiline
        style={{ minHeight: 60, textAlignVertical: 'top' }}
      />
      <Input
        label="Feynman (explique simples)"
        placeholder="Explique como se fosse para uma criança"
        value={feynman}
        onChangeText={setFeynman}
        multiline
        style={{ minHeight: 60, textAlignVertical: 'top' }}
      />
      <Button
        title="Finalizar"
        loading={loading}
        fullWidth
        onPress={() => {
          const m = Number.parseInt(minutes, 10);
          if (!m || m <= 0) return showToast('Informe os minutos realizados', 'info');
          onSubmit({
            actualMinutes: m,
            focusScore: focus,
            summary: summary.trim() || undefined,
            feynmanExplanation: feynman.trim() || undefined,
          });
        }}
      />
    </SheetWrap>
  );
}

function SheetWrap({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <ScrollView
        style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}
        contentContainerStyle={styles.sheetContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.sheetTitle, { color: C.text }]}>{title}</Text>
        {children}
      </ScrollView>
    </Modal>
  );
}

function Metric({
  icon,
  color,
  label,
  value,
  C,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  label: string;
  value: string;
  C: (typeof Colors)['light'];
}) {
  return (
    <Card style={styles.metric}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.metricValue, { color: C.text }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: C.textSecondary }]}>{label}</Text>
    </Card>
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
  tabs: { borderBottomWidth: 1, flexDirection: 'row' },
  tab: { alignItems: 'center', flex: 1, paddingVertical: 12 },
  tabText: { fontSize: 13, fontWeight: '800' },
  tabUnderline: { borderRadius: 2, bottom: 0, height: 2, position: 'absolute', width: '60%' },
  content: { gap: 12, padding: 16 },
  grow: { flexGrow: 1 },
  hero: { gap: 4 },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '800' },
  heroValue: { color: '#fff', fontSize: 30, fontWeight: '900' },
  heroMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { alignItems: 'center', flexBasis: '47%', flexGrow: 1, gap: 4, padding: 14 },
  metricValue: { fontSize: 18, fontWeight: '900' },
  metricLabel: { fontSize: 11, textAlign: 'center' },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: 6 },
  skillRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  rank: { alignItems: 'center', borderRadius: 8, height: 32, justifyContent: 'center', width: 32 },
  rankText: { fontSize: 14, fontWeight: '900' },
  skillTitle: { fontSize: 15, fontWeight: '800' },
  skillSub: { fontSize: 12, marginTop: 2 },
  skillsHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  counter: { fontSize: 13, fontWeight: '700' },
  addBtn: { alignItems: 'center', borderRadius: 999, flexDirection: 'row', gap: 4, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  skillCard: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  toggleBtn: { borderRadius: 8, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 7 },
  toggleText: { fontSize: 13, fontWeight: '800' },
  resultRow: { flexDirection: 'row', gap: 8 },
  resultBtn: { alignItems: 'center', borderRadius: 8, borderWidth: 1.5, flex: 1, paddingVertical: 8 },
  resultText: { fontSize: 12, fontWeight: '800' },
  overlay: { backgroundColor: '#00000066', flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '88%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  fieldLabel: { fontSize: 14, fontWeight: '700' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { fontSize: 13, fontWeight: '700' },
  scoreRow: { flexDirection: 'row', gap: 10 },
  scoreDot: { alignItems: 'center', borderRadius: 999, borderWidth: 1.5, height: 40, justifyContent: 'center', width: 40 },
  scoreText: { fontSize: 14, fontWeight: '800' },
});
