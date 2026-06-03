import { useEffect, useMemo, useState } from 'react';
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
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray } from '@/lib/response';
import { formatCurrency, normalizeCategoryType } from '@/lib/finance';
import type { Budget, Category } from '@/types';

const now = new Date();
const MONTH = now.getMonth() + 1;
const YEAR = now.getFullYear();
const MONTH_LABEL = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

async function fetchBudgets(): Promise<Budget[]> {
  const res = await api.get(`/api/budgets?month=${MONTH}&year=${YEAR}`);
  return asArray<Budget>(res.data.data, ['budgets']);
}

async function fetchExpenseCategories(): Promise<Category[]> {
  const res = await api.get('/api/categories');
  return asArray<Category>(res.data.data, ['categories']).filter(
    (c) => normalizeCategoryType(c.type) !== 'Income',
  );
}

export default function BudgetsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);

  const { data: budgets = [], isLoading } = useQuery({ queryKey: ['budgets', MONTH, YEAR], queryFn: fetchBudgets });
  const { data: categories = [] } = useQuery({ queryKey: ['expense-categories'], queryFn: fetchExpenseCategories });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['budgets'] });

  const saveMutation = useMutation({
    mutationFn: (body: { id?: string; categoryId: string; limit: number }) =>
      body.id
        ? api.put(`/api/budgets/${body.id}`, { limit: body.limit })
        : api.post('/api/budgets', { categoryId: body.categoryId, limit: body.limit, month: MONTH, year: YEAR }),
    onSuccess: () => {
      invalidate();
      setSheetOpen(false);
      setEditing(null);
      showToast('Orçamento salvo', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/budgets/${id}`),
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      showToast('Orçamento removido', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const totals = useMemo(() => {
    const limit = budgets.reduce((s, b) => s + (b.limit ?? 0), 0);
    const spent = budgets.reduce((s, b) => s + (b.spent ?? 0), 0);
    return { limit, spent };
  }, [budgets]);

  if (isLoading) return <LoadingScreen />;

  const overallPct = totals.limit > 0 ? Math.min(totals.spent / totals.limit, 1) : 0;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Orçamentos</Text>
        <TouchableOpacity
          onPress={() => {
            setEditing(null);
            setSheetOpen(true);
          }}
          style={styles.iconBtn}
        >
          <Ionicons name="add-circle" size={26} color={C.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={budgets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, !budgets.length && styles.grow]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          budgets.length ? (
            <Card style={[styles.totalCard, { backgroundColor: C.primary, borderColor: C.primary }]}>
              <Text style={styles.totalLabel}>{MONTH_LABEL}</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(totals.spent)} <Text style={styles.totalOf}>de {formatCurrency(totals.limit)}</Text>
              </Text>
              <View style={styles.totalBarTrack}>
                <View style={[styles.totalBarFill, { width: `${overallPct * 100}%` }]} />
              </View>
            </Card>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="pie-chart-outline"
            title="Nenhum orçamento definido"
            subtitle="Defina limites mensais por categoria para controlar seus gastos."
          />
        }
        renderItem={({ item }) => {
          const pct = item.limit > 0 ? item.spent / item.limit : 0;
          const over = pct > 1;
          const barColor = over ? C.error : pct > 0.8 ? C.warning : C.success;
          const color = item.categoryColor ?? C.primary;
          return (
            <TouchableOpacity
              onPress={() => {
                setEditing(item);
                setSheetOpen(true);
              }}
              onLongPress={() => setDeleting(item)}
            >
              <Card style={{ gap: 10 }}>
                <View style={styles.budgetTop}>
                  <View style={[styles.dot, { backgroundColor: color }]} />
                  <Text style={[styles.budgetName, { color: C.text }]}>{item.categoryName ?? 'Categoria'}</Text>
                  <Text style={[styles.budgetPct, { color: barColor }]}>{Math.round(pct * 100)}%</Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: C.border }]}>
                  <View style={[styles.barFill, { width: `${Math.min(pct, 1) * 100}%`, backgroundColor: barColor }]} />
                </View>
                <Text style={[styles.budgetMeta, { color: C.textSecondary }]}>
                  {formatCurrency(item.spent)} de {formatCurrency(item.limit)}
                  {over ? `  ·  ${formatCurrency(item.spent - item.limit)} acima` : ''}
                </Text>
              </Card>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      <BudgetSheet
        visible={sheetOpen}
        editing={editing}
        categories={categories}
        usedCategoryIds={budgets.map((b) => b.categoryId)}
        loading={saveMutation.isPending}
        onClose={() => {
          setSheetOpen(false);
          setEditing(null);
        }}
        onSubmit={(v) => saveMutation.mutate(v)}
      />

      <ConfirmModal
        visible={!!deleting}
        title="Remover orçamento"
        description={deleting ? `Remover o limite de "${deleting.categoryName ?? 'categoria'}"?` : undefined}
        danger
        confirmLabel="Remover"
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </ScreenContainer>
  );
}

function BudgetSheet({
  visible,
  editing,
  categories,
  usedCategoryIds,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  editing: Budget | null;
  categories: Category[];
  usedCategoryIds: string[];
  loading: boolean;
  onClose: () => void;
  onSubmit: (v: { id?: string; categoryId: string; limit: number }) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const [categoryId, setCategoryId] = useState<string>('');
  const [limit, setLimit] = useState('');

  // Sincroniza estado ao abrir
  useEffect(() => {
    if (visible) {
      setCategoryId(editing?.categoryId ?? '');
      setLimit(editing ? String(editing.limit) : '');
    }
  }, [visible, editing]);

  const available = editing ? categories : categories.filter((c) => !usedCategoryIds.includes(c.id));

  const submit = () => {
    const parsed = Number(limit.replace(',', '.'));
    if (!editing && !categoryId) {
      showToast('Selecione uma categoria', 'info');
      return;
    }
    if (!parsed || parsed <= 0) {
      showToast('Informe um limite válido', 'info');
      return;
    }
    onSubmit({ id: editing?.id, categoryId: editing?.categoryId ?? categoryId, limit: parsed });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <Pressable style={styles.overlay} onPress={onClose} />
      <ScrollView
        style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}
        contentContainerStyle={styles.sheetContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.handle, { backgroundColor: C.border }]} />
        <Text style={[styles.sheetTitle, { color: C.text }]}>
          {editing ? `Editar orçamento` : 'Novo orçamento'}
        </Text>

        {!editing ? (
          <>
            <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Categoria</Text>
            <View style={styles.wrapRow}>
              {available.length ? (
                available.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    style={[
                      styles.catChip,
                      {
                        borderColor: c.color ?? C.border,
                        backgroundColor: categoryId === c.id ? (c.color ?? C.primary) : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.catChipText, { color: categoryId === c.id ? '#fff' : C.text }]}>{c.name}</Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={{ color: C.textSecondary }}>Todas as categorias já têm orçamento.</Text>
              )}
            </View>
          </>
        ) : (
          <Text style={[styles.editingCat, { color: C.text }]}>{editing.categoryName ?? 'Categoria'}</Text>
        )}

        <Input
          label="Limite mensal (R$)"
          placeholder="Ex: 800"
          value={limit}
          onChangeText={setLimit}
          keyboardType="decimal-pad"
        />
        <Button title="Salvar" onPress={submit} loading={loading} fullWidth />
      </ScrollView>
    </Modal>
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
  list: { padding: 16 },
  grow: { flexGrow: 1 },
  totalCard: { gap: 8, marginBottom: 12 },
  totalLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '800', textTransform: 'capitalize' },
  totalValue: { color: '#fff', fontSize: 24, fontWeight: '900' },
  totalOf: { fontSize: 15, fontWeight: '700', color: 'rgba(255,255,255,0.8)' },
  totalBarTrack: { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 999, height: 8, overflow: 'hidden' },
  totalBarFill: { backgroundColor: '#fff', borderRadius: 999, height: 8 },
  budgetTop: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  dot: { borderRadius: 999, height: 10, width: 10 },
  budgetName: { flex: 1, fontSize: 15, fontWeight: '800' },
  budgetPct: { fontSize: 14, fontWeight: '900' },
  barTrack: { borderRadius: 999, height: 8, overflow: 'hidden' },
  barFill: { borderRadius: 999, height: 8 },
  budgetMeta: { fontSize: 13 },
  overlay: { backgroundColor: '#00000066', flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '88%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  fieldLabel: { fontSize: 14, fontWeight: '700' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 12, paddingVertical: 8 },
  catChipText: { fontSize: 13, fontWeight: '700' },
  editingCat: { fontSize: 16, fontWeight: '800' },
});
