import { useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer, useListPadding } from '@/components/ui/ScreenContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import { FinanceHeader } from '@/components/finance/FinanceHeader';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asArray } from '@/lib/response';
import { categoryTypeToApi, normalizeCategoryType } from '@/lib/finance';
import { typography } from '@/theme/typography';
import type { Category, TransactionType } from '@/types';

// Paleta Quiet para categorias
const COLORS = ['#3D4EAC', '#6F8F6A', '#C1976A', '#C1796A', '#7B5CD6', '#8A857C'];

async function fetchCategories(): Promise<Category[]> {
  const res = await api.get('/api/categories');
  return asArray<Category>(res.data.data, ['categories']);
}

export default function CategoriesScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [filter, setFilter] = useState<TransactionType>('Expense');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('Expense');
  const [color, setColor] = useState(COLORS[0]);

  const { data: categories = [], isLoading } = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });

  const counts = useMemo(() => {
    let income = 0;
    let expense = 0;
    categories.forEach((cat) => {
      const catType = normalizeCategoryType(cat.type);
      if (catType === 'Income' || catType === 'Both') income += 1;
      if (catType === 'Expense' || catType === 'Both') expense += 1;
    });
    return { income, expense };
  }, [categories]);

  const visible = useMemo(
    () =>
      categories.filter((cat) => {
        const catType = normalizeCategoryType(cat.type);
        return catType === filter || catType === 'Both';
      }),
    [categories, filter],
  );

  const invalidate = () => qc.invalidateQueries({ queryKey: ['categories'] });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!name.trim()) throw new Error('Informe o nome da categoria');
      const payload = { name: name.trim(), type: categoryTypeToApi(type), color };
      return editing ? api.put(`/api/categories/${editing.id}`, payload) : api.post('/api/categories', payload);
    },
    onSuccess: () => {
      invalidate();
      resetForm();
      showToast(editing ? 'Categoria atualizada' : 'Categoria criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/categories/${id}`),
    onSuccess: () => {
      invalidate();
      showToast('Categoria removida', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType(filter);
    setColor(COLORS[0]);
    setShowForm(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setName(category.name);
    const normalized = normalizeCategoryType(category.type);
    setType(normalized === 'Both' ? 'Expense' : normalized);
    setColor(category.color ?? COLORS[0]);
    setShowForm(true);
  };

  const resetForm = () => {
    setEditing(null);
    setName('');
    setType('Expense');
    setColor(COLORS[0]);
    setShowForm(false);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <FinanceHeader
        title="Categorias"
        subtitle={`${counts.income} receita · ${counts.expense} despesa`}
        onAdd={openCreate}
      />
      <View style={styles.segments}>
        {(['Income', 'Expense'] as TransactionType[]).map((item) => {
          const active = filter === item;
          return (
            <TouchableOpacity
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.segment,
                active
                  ? { backgroundColor: C.primary, borderColor: C.primary }
                  : { borderColor: C.border },
              ]}
            >
              <Text style={[active ? styles.segmentTextActive : styles.segmentText, { color: active ? '#fff' : C.textSecondary }]}>
                {item === 'Income' ? 'Receita' : 'Despesa'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <FlatList
        data={visible.length ? [visible] : []}
        keyExtractor={() => filter}
        contentContainerStyle={[listPadding, styles.list, !visible.length && styles.emptyList]}
        ListEmptyComponent={<EmptyState icon="pricetag-outline" title="Nenhuma categoria" subtitle="Crie categorias para organizar lançamentos" />}
        renderItem={({ item: group }) => (
          <Card style={styles.groupCard}>
            {group.map((category, index) => {
              const catColor = category.color ?? COLORS[index % COLORS.length];
              return (
                <TouchableOpacity
                  key={category.id}
                  onPress={() => openEdit(category)}
                  onLongPress={() => Alert.alert('Excluir categoria', `"${category.name}"?`, [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(category.id) },
                  ])}
                  style={[styles.row, index < group.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.hairline }]}
                >
                  <View style={[styles.iconTile, { backgroundColor: `${catColor}1F` }]}>
                    <Text style={[styles.iconLetter, { color: catColor }]}>{category.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={[styles.name, { color: C.text }]} numberOfLines={1}>{category.name}</Text>
                </TouchableOpacity>
              );
            })}
          </Card>
        )}
      />
      <Modal visible={showForm} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <Text style={[styles.sheetTitle, { color: C.text }]}>{editing ? 'Editar categoria' : 'Nova categoria'}</Text>
          <Input label="Nome *" value={name} onChangeText={setName} placeholder="Ex: Alimentação, Salário..." autoFocus />
          <Text style={[styles.label, { color: C.text }]}>Tipo</Text>
          <View style={styles.typeRow}>
            {(['Expense', 'Income'] as TransactionType[]).map((item) => (
              <TouchableOpacity key={item} onPress={() => setType(item)} style={[styles.typeChip, { borderColor: item === 'Income' ? C.success : C.error, backgroundColor: type === item ? (item === 'Income' ? C.success : C.error) : 'transparent' }]}>
                <Text style={[styles.typeText, { color: type === item ? '#fff' : (item === 'Income' ? C.success : C.error) }]}>{item === 'Income' ? 'Receita' : 'Despesa'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.label, { color: C.text }]}>Cor</Text>
          <View style={styles.colorRow}>
            {COLORS.map((item) => (
              <TouchableOpacity key={item} onPress={() => setColor(item)} style={[styles.swatch, { backgroundColor: item, borderColor: color === item ? C.text : 'transparent' }]} />
            ))}
          </View>
          <Button title={editing ? 'Salvar alterações' : 'Adicionar'} onPress={() => saveMutation.mutate()} loading={saveMutation.isPending} fullWidth />
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', gap: 7, paddingHorizontal: 20, paddingBottom: 4 },
  segment: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 },
  segmentText: { fontSize: 12, fontFamily: typography.fontFamily.sans },
  segmentTextActive: { fontSize: 12, fontFamily: typography.fontFamily.semi },
  list: { paddingTop: 10 },
  emptyList: { flexGrow: 1 },
  groupCard: { paddingVertical: 2, paddingHorizontal: 14 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 12 },
  iconTile: { alignItems: 'center', borderRadius: 9, height: 32, justifyContent: 'center', width: 32 },
  iconLetter: { fontSize: 14, fontFamily: typography.fontFamily.semi },
  name: { flex: 1, fontSize: 14, fontFamily: typography.fontFamily.semi },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, gap: 16, padding: 24 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 22, fontFamily: typography.fontFamily.serif, letterSpacing: -0.3 },
  label: { fontSize: 13, fontFamily: typography.fontFamily.semi },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeChip: { alignItems: 'center', borderRadius: 8, borderWidth: 1.5, flex: 1, minHeight: 40, justifyContent: 'center' },
  typeText: { fontSize: 13, fontFamily: typography.fontFamily.semi },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { borderRadius: 999, borderWidth: 3, height: 34, width: 34 },
});
