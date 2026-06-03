import { useMemo, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
import { formatLocalDate } from '@/lib/date';
import { asArray } from '@/lib/response';
import { asObject } from '@/lib/response';
import { formatCurrency, formatShortDate, normalizeCategoryType, normalizeTransactionType, transactionStatusLabel, transactionTypeToApi } from '@/lib/finance';
import type { Account, Category, MonthlySummary, Transaction, TransactionStatus, TransactionType } from '@/types';

const now = new Date();
const today = formatLocalDate(now);
const TYPE_FILTERS: Array<'All' | TransactionType> = ['All', 'Income', 'Expense'];
const STATUS_OPTIONS: TransactionStatus[] = [1, 2];

async function fetchSummary(month: number, year: number): Promise<MonthlySummary> {
  const res = await api.get(`/api/dashboard/monthly-summary?month=${month}&year=${year}`);
  return asObject<MonthlySummary>(res.data.data) ?? {
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    month,
    year,
  };
}

async function fetchTransactions(month: number, year: number): Promise<Transaction[]> {
  const res = await api.get(`/api/transactions?month=${month}&year=${year}&page=1&pageSize=80`);
  return asArray<Transaction>(res.data.data, ['transactions']);
}

async function fetchAccounts(): Promise<Account[]> {
  const res = await api.get('/api/accounts');
  return asArray<Account>(res.data.data, ['accounts']);
}

async function fetchCategories(): Promise<Category[]> {
  const res = await api.get('/api/categories');
  return asArray<Category>(res.data.data, ['categories']);
}

type Row = { type: 'date'; id: string; label: string } | { type: 'tx'; id: string; tx: Transaction };

export default function TransactionsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [showForm, setShowForm] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'All' | TransactionType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | TransactionStatus>('All');

  const [txType, setTxType] = useState<TransactionType>('Expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState<TransactionStatus>(1);
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const summaryQuery = useQuery({ queryKey: ['summary', month, year], queryFn: () => fetchSummary(month, year) });
  const txQuery = useQuery({ queryKey: ['transactions', month, year], queryFn: () => fetchTransactions(month, year) });
  const accountsQuery = useQuery({ queryKey: ['accounts'], queryFn: fetchAccounts });
  const categoriesQuery = useQuery({ queryKey: ['categories'], queryFn: fetchCategories });

  const accounts = accountsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['transactions'] });
    qc.invalidateQueries({ queryKey: ['summary'] });
    qc.invalidateQueries({ queryKey: ['home-summary'] });
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const parsed = Number.parseFloat(amount.replace(',', '.'));
      if (!description.trim() || Number.isNaN(parsed) || !accountId || !categoryId) {
        throw new Error('Preencha todos os campos obrigatórios');
      }
      return api.post('/api/transactions', {
        description: description.trim(),
        amount: parsed,
        type: transactionTypeToApi(txType),
        status,
        date,
        accountId,
        categoryId,
      });
    },
    onSuccess: () => {
      invalidate();
      resetForm();
      showToast('Transação criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/transactions/${id}`),
    onSuccess: () => {
      invalidate();
      showToast('Transação removida', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const rows = useMemo<Row[]>(() => {
    const filtered = (txQuery.data ?? []).filter((tx) => {
      const type = normalizeTransactionType(tx.type);
      if (typeFilter !== 'All' && type !== typeFilter) return false;
      if (statusFilter !== 'All' && tx.status && tx.status !== statusFilter) return false;
      return true;
    });
    const next: Row[] = [];
    let currentDate = '';
    filtered.sort((a, b) => b.date.localeCompare(a.date)).forEach((tx) => {
      const key = tx.date.split('T')[0];
      if (key !== currentDate) {
        currentDate = key;
        next.push({ type: 'date', id: key, label: formatShortDate(key) });
      }
      next.push({ type: 'tx', id: tx.id, tx });
    });
    return next;
  }, [statusFilter, txQuery.data, typeFilter]);

  const filteredCategories = categories.filter((cat) => {
    const type = normalizeCategoryType(cat.type);
    return type === txType || type === 'Both';
  });

  const resetForm = () => {
    setTxType('Expense');
    setDescription('');
    setAmount('');
    setDate(today);
    setStatus(1);
    setAccountId('');
    setCategoryId('');
    setShowForm(false);
  };

  const navigateMonth = (dir: -1 | 1) => {
    let nextMonth = month + dir;
    let nextYear = year;
    if (nextMonth < 1) { nextMonth = 12; nextYear -= 1; }
    if (nextMonth > 12) { nextMonth = 1; nextYear += 1; }
    setMonth(nextMonth);
    setYear(nextYear);
  };

  const monthTitle = new Date(year, month - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  if (txQuery.isLoading || summaryQuery.isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <FinanceHeader title="Transações" onAdd={() => setShowForm(true)} />
      <View style={[styles.monthNav, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => navigateMonth(-1)}><Ionicons name="chevron-back" size={22} color={C.text} /></TouchableOpacity>
        <Text style={[styles.monthTitle, { color: C.text }]}>{monthTitle}</Text>
        <TouchableOpacity onPress={() => navigateMonth(1)}><Ionicons name="chevron-forward" size={22} color={C.text} /></TouchableOpacity>
      </View>
      <View style={[styles.filters, { borderBottomColor: C.border }]}>
        {TYPE_FILTERS.map((item) => (
          <FilterChip key={item} active={typeFilter === item} label={item === 'All' ? 'Todos' : item === 'Income' ? 'Receita' : 'Despesa'} onPress={() => setTypeFilter(item)} />
        ))}
        {(['All', 1, 2] as Array<'All' | TransactionStatus>).map((item) => (
          <FilterChip key={String(item)} active={statusFilter === item} label={item === 'All' ? 'Status' : transactionStatusLabel[item]} onPress={() => setStatusFilter(item)} />
        ))}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !rows.length && styles.emptyList]}
        ListHeaderComponent={
          <Card style={[styles.summary, { backgroundColor: C.primary, borderColor: C.primary }]}>
            <Text style={styles.summaryLabel}>Resumo do mês</Text>
            <Text style={styles.summaryBalance}>{formatCurrency((summaryQuery.data?.totalIncome ?? 0) - (summaryQuery.data?.totalExpenses ?? 0))}</Text>
            <Text style={styles.summaryMeta}>↑ {formatCurrency(summaryQuery.data?.totalIncome ?? 0)}   ↓ {formatCurrency(summaryQuery.data?.totalExpenses ?? 0)}</Text>
          </Card>
        }
        ListEmptyComponent={<EmptyState icon="receipt-outline" title="Nenhum lançamento" subtitle="Toque em + para registrar uma transação" />}
        renderItem={({ item }) => item.type === 'date' ? (
          <Text style={[styles.dateHeader, { color: C.textSecondary }]}>{item.label}</Text>
        ) : (
          <TransactionRow
            tx={item.tx}
            account={accounts.find((acc) => acc.id === item.tx.accountId)}
            category={categories.find((cat) => cat.id === item.tx.categoryId)}
            onDelete={() => Alert.alert('Excluir lançamento', `"${item.tx.description}"?`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(item.tx.id) },
            ])}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
      <Modal visible={showForm} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <ScrollView style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova Transação</Text>
          <View style={styles.typeRow}>
            {(['Expense', 'Income'] as TransactionType[]).map((item) => (
              <TouchableOpacity key={item} onPress={() => { setTxType(item); setCategoryId(''); }} style={[styles.typeChip, { borderColor: item === 'Income' ? C.success : C.error, backgroundColor: txType === item ? (item === 'Income' ? C.success : C.error) : 'transparent' }]}>
                <Text style={[styles.typeText, { color: txType === item ? '#fff' : (item === 'Income' ? C.success : C.error) }]}>{item === 'Income' ? 'Receita' : 'Despesa'}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Descrição *" value={description} onChangeText={setDescription} placeholder="Ex: Salário, supermercado..." />
          <Input label="Valor *" value={amount} onChangeText={setAmount} placeholder="0,00" keyboardType="numeric" />
          <Input label="Data" value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" />
          <Text style={[styles.label, { color: C.textSecondary }]}>Status</Text>
          <View style={styles.typeRow}>{STATUS_OPTIONS.map((item) => (
            <TouchableOpacity key={item} onPress={() => setStatus(item)} style={[styles.typeChip, { borderColor: C.primary, backgroundColor: status === item ? C.primary : 'transparent' }]}>
              <Text style={[styles.typeText, { color: status === item ? '#fff' : C.primary }]}>{transactionStatusLabel[item]}</Text>
            </TouchableOpacity>
          ))}</View>
          <ChipSelect title="Conta *" items={accounts.map((acc) => ({ id: acc.id, label: acc.name }))} value={accountId} onChange={setAccountId} color={C.primary} />
          <ChipSelect title="Categoria *" items={filteredCategories.map((cat) => ({ id: cat.id, label: cat.name }))} value={categoryId} onChange={setCategoryId} color={C.accent} />
          <Button title="Salvar" onPress={() => createMutation.mutate()} loading={createMutation.isPending} fullWidth />
        </ScrollView>
      </Modal>
    </ScreenContainer>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return <TouchableOpacity onPress={onPress} style={[styles.filterChip, { borderColor: active ? C.primary : C.border, backgroundColor: active ? `${C.primary}18` : 'transparent' }]}><Text style={[styles.filterText, { color: active ? C.primary : C.textSecondary }]}>{label}</Text></TouchableOpacity>;
}

function TransactionRow({ tx, account, category, onDelete }: { tx: Transaction; account?: Account; category?: Category; onDelete: () => void }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const type = normalizeTransactionType(tx.type);
  const color = type === 'Income' ? C.success : C.error;
  return (
    <Card style={styles.txCard}>
      <View style={[styles.txIcon, { backgroundColor: `${color}18` }]}><Ionicons name={type === 'Income' ? 'arrow-down' : 'arrow-up'} size={18} color={color} /></View>
      <View style={styles.txCopy}>
        <Text style={[styles.txTitle, { color: C.text }]}>{tx.description}</Text>
        <Text style={[styles.txMeta, { color: C.textSecondary }]}>{account?.name ?? 'Conta'} · {category?.name ?? 'Categoria'} · {formatShortDate(tx.date)}</Text>
        {tx.status ? <Text style={[styles.statusText, { color: C.warning }]}>{transactionStatusLabel[tx.status]}</Text> : null}
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, { color }]}>{type === 'Income' ? '+' : '-'}{formatCurrency(tx.amount)}</Text>
        <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color={C.textSecondary} />
        </TouchableOpacity>
      </View>
    </Card>
  );
}

function ChipSelect({ title, items, value, onChange, color }: { title: string; items: { id: string; label: string }[]; value: string; onChange: (id: string) => void; color: string }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <View style={styles.selectBlock}>
      <Text style={[styles.label, { color: C.textSecondary }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map((item) => (
          <TouchableOpacity key={item.id} onPress={() => onChange(item.id)} style={[styles.selectChip, { borderColor: color, backgroundColor: value === item.id ? color : 'transparent' }]}>
            <Text style={[styles.selectText, { color: value === item.id ? '#fff' : color }]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  monthNav: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
  monthTitle: { fontSize: 15, fontWeight: '800', textTransform: 'capitalize' },
  filters: { borderBottomWidth: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 },
  filterChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 7 },
  filterText: { fontSize: 12, fontWeight: '800' },
  list: { gap: 8, paddingTop: 14 },
  emptyList: { flexGrow: 1 },
  summary: { gap: 8, marginBottom: 8 },
  summaryLabel: { color: 'rgba(255,255,255,0.78)', fontSize: 13, fontWeight: '800' },
  summaryBalance: { color: '#fff', fontSize: 30, fontWeight: '900' },
  summaryMeta: { color: 'rgba(255,255,255,0.86)', fontSize: 13, fontWeight: '800' },
  dateHeader: { fontSize: 12, fontWeight: '900', paddingTop: 8, textTransform: 'uppercase' },
  txCard: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 12 },
  txIcon: { alignItems: 'center', borderRadius: 999, height: 38, justifyContent: 'center', width: 38 },
  txCopy: { flex: 1, gap: 2 },
  txRight: { alignItems: 'flex-end', gap: 6 },
  txTitle: { fontSize: 15, fontWeight: '800' },
  txMeta: { fontSize: 12 },
  statusText: { fontSize: 11, fontWeight: '800' },
  txAmount: { fontSize: 14, fontWeight: '900' },
  deleteBtn: { padding: 2 },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '90%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '900' },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeChip: { alignItems: 'center', borderRadius: 10, borderWidth: 1.5, flex: 1, minHeight: 40, justifyContent: 'center' },
  typeText: { fontSize: 13, fontWeight: '900' },
  label: { fontSize: 14, fontWeight: '800' },
  selectBlock: { gap: 8 },
  selectChip: { borderRadius: 999, borderWidth: 1.5, marginRight: 8, paddingHorizontal: 12, paddingVertical: 8 },
  selectText: { fontSize: 12, fontWeight: '800' },
});
