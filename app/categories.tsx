import { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
import type { Category, TransactionType } from '@/types';

const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#14B8A6', '#64748B'];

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
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('Expense');
  const [color, setColor] = useState(COLORS[0]);

  const { data: categories = [], isLoading } = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });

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
    setType('Expense');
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
      <FinanceHeader title="Categorias" onAdd={openCreate} />
      <FlatList
        data={categories}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !categories.length && styles.emptyList]}
        ListEmptyComponent={<EmptyState icon="pricetag-outline" title="Nenhuma categoria" subtitle="Crie categorias para organizar lançamentos" />}
        renderItem={({ item }) => {
          const itemType = normalizeCategoryType(item.type);
          const isIncome = itemType === 'Income';
          return (
            <TouchableOpacity onPress={() => openEdit(item)}>
              <Card style={styles.categoryCard}>
                <View style={[styles.colorDot, { backgroundColor: item.color ?? C.accent }]} />
                <View style={styles.copy}>
                  <Text style={[styles.name, { color: C.text }]}>{item.name}</Text>
                  <Text style={[styles.type, { color: isIncome ? C.success : C.error }]}>
                    {isIncome ? 'Receita' : itemType === 'Both' ? 'Ambos' : 'Despesa'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => Alert.alert('Excluir categoria', `"${item.name}"?`, [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
                ])}>
                  <Ionicons name="trash-outline" size={18} color={C.error} />
                </TouchableOpacity>
              </Card>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
      <Modal visible={showForm} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <View style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <Text style={[styles.sheetTitle, { color: C.text }]}>{editing ? 'Editar categoria' : 'Nova categoria'}</Text>
          <Input label="Nome *" value={name} onChangeText={setName} placeholder="Ex: Alimentação, Salário..." autoFocus />
          <Text style={[styles.label, { color: C.textSecondary }]}>Tipo</Text>
          <View style={styles.typeRow}>
            {(['Expense', 'Income'] as TransactionType[]).map((item) => (
              <TouchableOpacity key={item} onPress={() => setType(item)} style={[styles.typeChip, { borderColor: item === 'Income' ? C.success : C.error, backgroundColor: type === item ? (item === 'Income' ? C.success : C.error) : 'transparent' }]}>
                <Text style={[styles.typeText, { color: type === item ? '#fff' : (item === 'Income' ? C.success : C.error) }]}>{item === 'Income' ? 'Receita' : 'Despesa'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.label, { color: C.textSecondary }]}>Cor</Text>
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
  list: { gap: 10, paddingTop: 16 },
  emptyList: { flexGrow: 1 },
  categoryCard: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  colorDot: { borderRadius: 8, height: 16, width: 16 },
  copy: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '800' },
  type: { fontSize: 12, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, gap: 16, padding: 24 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '900' },
  label: { fontSize: 14, fontWeight: '800' },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeChip: { alignItems: 'center', borderRadius: 10, borderWidth: 1.5, flex: 1, minHeight: 40, justifyContent: 'center' },
  typeText: { fontSize: 13, fontWeight: '900' },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { borderRadius: 999, borderWidth: 3, height: 34, width: 34 },
});
