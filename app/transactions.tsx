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
import { BalanceCard } from '@/components/finance/BalanceCard';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { formatLocalDate } from '@/lib/date';
import { asArray } from '@/lib/response';
import { asObject } from '@/lib/response';
import { formatCurrency, formatShortDate, normalizeCategoryType, normalizeTransactionType, transactionStatusLabel, transactionTypeToApi } from '@/lib/finance';
import { typography, overline } from '@/theme/typography';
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

type DateGroup = { id: string; label: string; txs: Transaction[] };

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

  const filteredCount = useMemo(() => (txQuery.data ?? []).length, [txQuery.data]);

  const groups = useMemo<DateGroup[]>(() => {
    const filtered = (txQuery.data ?? []).filter((tx) => {
      const type = normalizeTransactionType(tx.type);
      if (typeFilter !== 'All' && type !== typeFilter) return false;
      if (statusFilter !== 'All' && tx.status && tx.status !== statusFilter) return false;
      return true;
    });
    const next: DateGroup[] = [];
    filtered.sort((a, b) => b.date.localeCompare(a.date)).forEach((tx) => {
      const key = tx.date.split('T')[0];
      const last = next[next.length - 1];
      if (!last || last.id !== key) {
        next.push({ id: key, label: formatShortDate(key), txs: [tx] });
      } else {
        last.txs.push(tx);
      }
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

  const monthTitle = new Date(year, month - 1).toLocaleDateString('pt-BR', { month: 'long' });

  if (txQuery.isLoading || summaryQuery.isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <FinanceHeader
        title="Transações"
        subtitle={`${monthTitle} · ${filteredCount} lançamentos`}
        onAdd={() => setShowForm(true)}
      />
      <View style={styles.controls}>
        <View style={[styles.monthNav, { borderColor: C.border, backgroundColor: C.card }]}>
          <TouchableOpacity onPress={() => navigateMonth(-1)} hitSlop={8}>
            <Ionicons name="chevron-back" size={15} color={C.faint} />
          </TouchableOpacity>
          <Text style={[styles.monthLabel, { color: C.text }]}>{monthTitle} {year}</Text>
          <TouchableOpacity onPress={() => navigateMonth(1)} hitSlop={8}>
            <Ionicons name="chevron-forward" size={15} color={C.faint} />
          </TouchableOpacity>
        </View>
        <View style={styles.filters}>
          {TYPE_FILTERS.map((item) => (
            <FilterChip
              key={item}
              active={typeFilter === item}
              label={item === 'All' ? 'Tudo' : item === 'Income' ? 'Receita' : 'Despesa'}
              onPress={() => setTypeFilter(item)}
            />
          ))}
          {STATUS_OPTIONS.map((item) => (
            <FilterChip
              key={String(item)}
              active={statusFilter === item}
              label={transactionStatusLabel[item]}
              onPress={() => setStatusFilter(statusFilter === item ? 'All' : item)}
            />
          ))}
        </View>
      </View>
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !groups.length && styles.emptyList]}
        ListHeaderComponent={
          <BalanceCard
            label="Resumo do mês"
            balance={(summaryQuery.data?.totalIncome ?? 0) - (summaryQuery.data?.totalExpenses ?? 0)}
            income={summaryQuery.data?.totalIncome ?? 0}
            expenses={summaryQuery.data?.totalExpenses ?? 0}
          />
        }
        ListEmptyComponent={<EmptyState icon="receipt-outline" title="Nenhum lançamento" subtitle="Toque em + para registrar uma transação" />}
        renderItem={({ item }) => (
          <View>
            <Text style={[styles.dateHeader, { color: C.faint }]}>{item.label}</Text>
            <Card style={styles.groupCard}>
              {item.txs.map((tx, index) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  last={index === item.txs.length - 1}
                  account={accounts.find((acc) => acc.id === tx.accountId)}
                  category={categories.find((cat) => cat.id === tx.categoryId)}
                  onDelete={() => Alert.alert('Excluir lançamento', `"${tx.description}"?`, [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(tx.id) },
                  ])}
                />
              ))}
            </Card>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
      />
      <Modal visible={showForm} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <ScrollView style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova transação</Text>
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
          <Text style={[styles.label, { color: C.text }]}>Status</Text>
          <View style={styles.typeRow}>{STATUS_OPTIONS.map((item) => (
            <TouchableOpacity key={item} onPress={() => setStatus(item)} style={[styles.typeChip, { borderColor: C.primary, backgroundColor: status === item ? C.primary : 'transparent' }]}>
              <Text style={[styles.typeText, { color: status === item ? '#fff' : C.primary }]}>{transactionStatusLabel[item]}</Text>
            </TouchableOpacity>
          ))}</View>
          <ChipSelect title="Conta *" items={accounts.map((acc) => ({ id: acc.id, label: acc.name }))} value={accountId} onChange={setAccountId} />
          <ChipSelect title="Categoria *" items={filteredCategories.map((cat) => ({ id: cat.id, label: cat.name }))} value={categoryId} onChange={setCategoryId} />
          <Button title="Salvar" onPress={() => createMutation.mutate()} loading={createMutation.isPending} fullWidth />
        </ScrollView>
      </Modal>
    </ScreenContainer>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.filterChip,
        active
          ? { backgroundColor: C.primary, borderColor: C.primary }
          : { borderColor: C.border, backgroundColor: 'transparent' },
      ]}
    >
      <Text style={[active ? styles.filterTextActive : styles.filterText, { color: active ? '#fff' : C.textSecondary }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function TransactionRow({ tx, last, account, category, onDelete }: { tx: Transaction; last: boolean; account?: Account; category?: Category; onDelete: () => void }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const type = normalizeTransactionType(tx.type);
  const isIncome = type === 'Income';
  const color = isIncome ? C.success : C.error;
  const pendingLabel = tx.status && tx.status !== 1 ? ` · ${transactionStatusLabel[tx.status]}` : '';
  return (
    <TouchableOpacity onLongPress={onDelete} activeOpacity={0.7} style={[styles.txRow, !last && { borderBottomWidth: 1, borderBottomColor: C.hairline }]}>
      <View style={[styles.txIcon, { backgroundColor: `${color}1F` }]}>
        <Ionicons name={isIncome ? 'arrow-down' : 'arrow-up'} size={15} color={color} />
      </View>
      <View style={styles.txCopy}>
        <Text style={[styles.txTitle, { color: C.text }]} numberOfLines={1}>{tx.description}</Text>
        <Text style={[styles.txMeta, { color: C.faint }]} numberOfLines={1}>
          {category?.name ?? 'Categoria'} · {account?.name ?? 'Conta'}{pendingLabel}
        </Text>
      </View>
      <Text style={[styles.txAmount, { color: isIncome ? C.success : C.text }]}>
        {isIncome ? '+' : '−'}{formatCurrency(tx.amount)}
      </Text>
    </TouchableOpacity>
  );
}

function ChipSelect({ title, items, value, onChange }: { title: string; items: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <View style={styles.selectBlock}>
      <Text style={[styles.label, { color: C.text }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => onChange(item.id)}
            style={[
              styles.selectChip,
              value === item.id
                ? { backgroundColor: C.primary, borderColor: C.primary }
                : { borderColor: C.border },
            ]}
          >
            <Text style={[styles.selectText, { color: value === item.id ? '#fff' : C.textSecondary }]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 10, paddingHorizontal: 20, paddingBottom: 4 },
  monthNav: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  monthLabel: { fontSize: 12, fontFamily: typography.fontFamily.semi, textTransform: 'capitalize' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  filterChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 6 },
  filterText: { fontSize: 12, fontFamily: typography.fontFamily.sans },
  filterTextActive: { fontSize: 12, fontFamily: typography.fontFamily.semi },
  list: { gap: 8, paddingTop: 10 },
  emptyList: { flexGrow: 1 },
  dateHeader: { ...overline, fontSize: 11, marginBottom: 6, marginTop: 8 },
  groupCard: { paddingVertical: 2, paddingHorizontal: 14 },
  txRow: { alignItems: 'center', flexDirection: 'row', gap: 11, paddingVertical: 11 },
  txIcon: { alignItems: 'center', borderRadius: 10, height: 34, justifyContent: 'center', width: 34 },
  txCopy: { flex: 1, gap: 1, minWidth: 0 },
  txTitle: { fontSize: 14, fontFamily: typography.fontFamily.semi },
  txMeta: { fontSize: 11.5, fontFamily: typography.fontFamily.sans },
  txAmount: { fontSize: 14, fontFamily: typography.fontFamily.semi },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '90%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 22, fontFamily: typography.fontFamily.serif, letterSpacing: -0.3 },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeChip: { alignItems: 'center', borderRadius: 8, borderWidth: 1.5, flex: 1, minHeight: 40, justifyContent: 'center' },
  typeText: { fontSize: 13, fontFamily: typography.fontFamily.semi },
  label: { fontSize: 13, fontFamily: typography.fontFamily.semi },
  selectBlock: { gap: 8 },
  selectChip: { borderRadius: 999, borderWidth: 1, marginRight: 8, paddingHorizontal: 13, paddingVertical: 7 },
  selectText: { fontSize: 12, fontFamily: typography.fontFamily.semi },
});
