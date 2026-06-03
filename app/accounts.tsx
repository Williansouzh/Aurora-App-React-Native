import { useState } from 'react';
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
import { asArray } from '@/lib/response';
import { accountTypeLabel, formatCurrency } from '@/lib/finance';
import type { Account, AccountType } from '@/types';

const TYPES: AccountType[] = [1, 2, 3, 4, 5];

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
      <FinanceHeader title="Contas" onAdd={() => setShowForm(true)} />
      <FlatList
        data={accounts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[listPadding, styles.list, !accounts.length && styles.emptyList]}
        ListHeaderComponent={
          <Card style={[styles.totalCard, { backgroundColor: C.primary, borderColor: C.primary }]}>
            <Text style={styles.totalLabel}>Saldo Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
          </Card>
        }
        ListEmptyComponent={<EmptyState icon="wallet-outline" title="Nenhuma conta" subtitle="Adicione uma conta para começar" />}
        renderItem={({ item }) => (
          <Card style={styles.accountCard}>
            <View style={[styles.colorDot, { backgroundColor: item.color ?? C.primary }]} />
            <View style={styles.accountCopy}>
              <Text style={[styles.accountName, { color: C.text }]}>{item.name}</Text>
              <Text style={[styles.accountType, { color: C.textSecondary }]}>
                {typeof item.type === 'number' ? accountTypeLabel[item.type] : item.type}
              </Text>
            </View>
            <View style={styles.accountRight}>
              <Text style={[styles.accountBalance, { color: C.text }]}>{formatCurrency(item.balance ?? item.initialBalance ?? 0)}</Text>
              <TouchableOpacity onPress={() => Alert.alert('Excluir conta', `"${item.name}"?`, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Excluir', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
              ])}>
                <Ionicons name="trash-outline" size={18} color={C.error} />
              </TouchableOpacity>
            </View>
          </Card>
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />
      <Modal visible={showForm} animationType="slide" transparent>
        <Pressable style={styles.overlay} onPress={resetForm} />
        <ScrollView style={[styles.sheet, { backgroundColor: C.surface, borderTopColor: C.border }]} contentContainerStyle={styles.sheetContent}>
          <View style={[styles.handle, { backgroundColor: C.border }]} />
          <Text style={[styles.sheetTitle, { color: C.text }]}>Nova conta</Text>
          <Input label="Nome *" placeholder="Ex: Nubank, Carteira..." value={name} onChangeText={setName} autoFocus />
          <Input label="Saldo inicial" placeholder="0,00" value={initialBalance} onChangeText={setInitialBalance} keyboardType="numeric" />
          <Text style={[styles.label, { color: C.textSecondary }]}>Tipo</Text>
          <View style={styles.typeWrap}>
            {TYPES.map((item) => (
              <TouchableOpacity key={item} onPress={() => setType(item)} style={[styles.typeChip, { borderColor: C.primary, backgroundColor: type === item ? C.primary : 'transparent' }]}>
                <Text style={[styles.typeText, { color: type === item ? '#fff' : C.primary }]}>{accountTypeLabel[item]}</Text>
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
  list: { gap: 10, paddingTop: 16 },
  emptyList: { flexGrow: 1 },
  totalCard: { gap: 6 },
  totalLabel: { color: 'rgba(255,255,255,0.78)', fontSize: 13, fontWeight: '800' },
  totalValue: { color: '#fff', fontSize: 30, fontWeight: '900' },
  accountCard: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  colorDot: { borderRadius: 6, height: 12, width: 12 },
  accountCopy: { flex: 1, gap: 2 },
  accountName: { fontSize: 15, fontWeight: '800' },
  accountType: { fontSize: 12 },
  accountRight: { alignItems: 'flex-end', gap: 6 },
  accountBalance: { fontSize: 15, fontWeight: '900' },
  overlay: { flex: 1, backgroundColor: '#00000066' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '84%' },
  sheetContent: { gap: 16, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '900' },
  label: { fontSize: 14, fontWeight: '800' },
  typeWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: { borderRadius: 999, borderWidth: 1.5, paddingHorizontal: 10, paddingVertical: 8 },
  typeText: { fontSize: 12, fontWeight: '800' },
});
