import { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
import { accountTypeLabel, formatCurrency } from '@/lib/finance';
import { typography } from '@/theme/typography';
import type { Account, AccountType } from '@/types';

const TYPES: AccountType[] = [1, 2, 3, 4, 5];

// Cor da borda esquerda por tipo de conta, na paleta Quiet
const TYPE_COLOR: Record<AccountType, string> = {
  1: '#7B5CD6', // corrente
  2: '#6F8F6A', // poupança
  3: '#C1976A', // dinheiro
  4: '#3D4EAC', // investimento
  5: '#C1796A', // cartão de crédito
};

async function fetchAccounts(): Promise<Account[]> {
  const res = await api.get('/api/accounts');
  return asArray<Account>(res.data.data, ['accounts']);
}

export default function AccountsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const listPadding = useListPadding();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>(1);
  const [initialBalance, setInitialBalance] = useState('');

  const { data: accounts = [], isLoading } = useQuery({ queryKey: ['accounts'], queryFn: fetchAccounts });
  const total = accounts.reduce((sum, account) => sum + (account.balance ?? account.initialBalance ?? 0), 0);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['accounts'] });
    qc.invalidateQueries({ queryKey: ['home-summary'] });
  };

  const createMutation = useMutation({
    mutationFn: () => {
      if (!name.trim()) throw new Error('Informe o nome da conta');
      return api.post('/api/accounts', {
        name: name.trim(),
        type,
        initialBalance: Number.parseFloat(initialBalance.replace(',', '.')) || 0,
      });
    },
    onSuccess: () => {
      invalidate();
      resetForm();
      showToast('Conta criada', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/api/accounts/${id}`),
    onSuccess: () => {
      invalidate();
      showToast('Conta removida', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const resetForm = () => {
    setName('');
    setType(1);
    setInitialBalance('');
    setShowForm(false);
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <FinanceHeader
        title="Contas"
        subtitle={`${accounts.length} ativas · ${formatCurrency(total)} total`}
        onAdd={() => setShowForm(true)}
      />
      <FlatList
        data={accounts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !accounts.length && styles.emptyList]}
        ListEmptyComponent={<EmptyState icon="wallet-outline" title="Nenhuma conta" subtitle="Adicione uma conta para começar" />}
        renderItem={({ item }) => {
          const numericType = typeof item.type === 'number' ? (item.type as AccountType) : undefined;
          const edgeColor = item.color ?? (numericType ? TYPE_COLOR[numericType] : C.primary);
          const balance = item.balance ?? item.initialBalance ?? 0;
          const isNegative = balance < 0;
          return (
            <TouchableOpacity
              activeOpacity={0.7}
              onLongPress={() => Alert.alert('Excluir conta', `"${item.name}"?`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
              ])}
            >
              <Card style={[styles.accountCard, { borderLeftColor: edgeColor }]}>
                <View style={styles.accountCopy}>
                  <Text style={[styles.accountName, { color: C.text }]}>{item.name}</Text>
                  <Text style={[styles.accountType, { color: C.faint }]}>
                    {numericType ? accountTypeLabel[numericType] : String(item.type)}
                  </Text>
                </View>
                <Text style={[styles.accountBalance, { color: isNegative ? C.error : C.text }]}>
                  {formatCurrency(balance)}
                </Text>
              </Card>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
      <Modal visible={showForm} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <ScrollView style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]} contentContainerStyle={styles.sheetContent}>
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova conta</Text>
          <Input label="Nome *" placeholder="Ex: Nubank, Carteira..." value={name} onChangeText={setName} autoFocus />
          <Input label="Saldo inicial" placeholder="0,00" value={initialBalance} onChangeText={setInitialBalance} keyboardType="numeric" />
          <Text style={[styles.label, { color: C.text }]}>Tipo</Text>
          <View style={styles.typeWrap}>
            {TYPES.map((item) => (
              <TouchableOpacity
                key={item}
                onPress={() => setType(item)}
                style={[
                  styles.typeChip,
                  type === item
                    ? { backgroundColor: C.primary, borderColor: C.primary }
                    : { borderColor: C.border },
                ]}
              >
                <Text style={[styles.typeText, { color: type === item ? '#fff' : C.textSecondary }]}>{accountTypeLabel[item]}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Button title="Adicionar" onPress={() => createMutation.mutate()} loading={createMutation.isPending} fullWidth />
        </ScrollView>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 10 },
  emptyList: { flexGrow: 1 },
  accountCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    borderLeftWidth: 3,
    borderRadius: 12,
    padding: 15,
  },
  accountCopy: { flex: 1, gap: 2 },
  accountName: { fontSize: 14.5, fontFamily: typography.fontFamily.semi },
  accountType: { fontSize: 11.5, fontFamily: typography.fontFamily.sans },
  accountBalance: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '84%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 22, fontFamily: typography.fontFamily.serif, letterSpacing: -0.3 },
  label: { fontSize: 13, fontFamily: typography.fontFamily.semi },
  typeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  typeText: { fontSize: 12, fontFamily: typography.fontFamily.semi },
});
