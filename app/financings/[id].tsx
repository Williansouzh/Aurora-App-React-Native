import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asObject } from '@/lib/response';
import { formatCurrency, formatShortDate } from '@/lib/finance';
import type { Financing, FinancingInstallment } from '@/types';

async function fetchFinancing(id: string): Promise<Financing | null> {
  const res = await api.get(`/api/financings/${id}`);
  return asObject<Financing>(res.data.data, ['financing']);
}

export default function FinancingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();

  const { data: financing, isLoading } = useQuery({
    queryKey: ['financing', id],
    queryFn: () => fetchFinancing(id!),
    enabled: !!id,
  });

  const payMutation = useMutation({
    mutationFn: (number: number) => api.patch(`/api/financings/${id}/installments/${number}/mark-as-paid`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financing', id] });
      qc.invalidateQueries({ queryKey: ['financings'] });
      showToast('Parcela paga', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;

  if (!financing) {
    return (
      <ScreenContainer withTabBar={false}>
        <Header title="Financiamento" />
        <EmptyState icon="alert-circle-outline" title="Não encontrado" subtitle="Este financiamento não está disponível." />
      </ScreenContainer>
    );
  }

  const installments = financing.installments ?? [];
  const paid = installments.filter((i) => i.isPaid).length;
  const total = installments.length || financing.termMonths;

  return (
    <ScreenContainer withTabBar={false}>
      <Header title={financing.name} />
      <FlatList
        data={installments}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            <Card style={[styles.summary, { backgroundColor: C.primary, borderColor: C.primary }]}>
              <Text style={styles.summaryLabel}>Saldo devedor</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(financing.outstandingBalance ?? financing.financedAmount ?? 0)}
              </Text>
              <Text style={styles.summaryMeta}>
                {paid}/{total} parcelas pagas · {String(financing.system)}
              </Text>
            </Card>
            <View style={styles.statsRow}>
              <Stat label="Financiado" value={formatCurrency(financing.financedAmount ?? 0)} C={C} />
              <Stat label="Entrada" value={formatCurrency(financing.downPayment ?? 0)} C={C} />
              <Stat label="Taxa a.a." value={`${financing.annualInterestRate ?? 0}%`} C={C} />
            </View>
            <Text style={[styles.sectionTitle, { color: C.textSecondary }]}>PARCELAS</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="list-outline" title="Sem parcelas" subtitle="Nenhuma parcela gerada para este contrato." />
        }
        renderItem={({ item }) => <InstallmentRow item={item} C={C} onPay={() => payMutation.mutate(item.number)} />}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
    </ScreenContainer>
  );
}

function InstallmentRow({
  item,
  C,
  onPay,
}: {
  item: FinancingInstallment;
  C: (typeof Colors)['light'];
  onPay: () => void;
}) {
  return (
    <Card style={styles.installment}>
      <View style={[styles.numBadge, { backgroundColor: item.isPaid ? `${C.success}22` : `${C.border}` }]}>
        <Text style={[styles.numText, { color: item.isPaid ? C.success : C.textSecondary }]}>{item.number}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.instAmount, { color: C.text }]}>{formatCurrency(item.amount)}</Text>
        <Text style={[styles.instMeta, { color: C.textSecondary }]}>
          Venc. {formatShortDate(item.dueDate)} · juros {formatCurrency(item.interest)} · amort. {formatCurrency(item.amortization)}
        </Text>
        <Text style={[styles.instMeta, { color: C.textSecondary }]}>Saldo {formatCurrency(item.remainingBalance)}</Text>
      </View>
      {item.isPaid ? (
        <Ionicons name="checkmark-circle" size={26} color={C.success} />
      ) : (
        <TouchableOpacity onPress={onPay} style={[styles.payBtn, { borderColor: C.primary }]}>
          <Text style={[styles.payText, { color: C.primary }]}>Pagar</Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

function Stat({ label, value, C }: { label: string; value: string; C: (typeof Colors)['light'] }) {
  return (
    <Card style={styles.stat}>
      <Text style={[styles.statValue, { color: C.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: C.textSecondary }]}>{label}</Text>
    </Card>
  );
}

function Header({ title }: { title: string }) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  return (
    <View style={[styles.header, { borderBottomColor: C.border }]}>
      <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
        <Ionicons name="arrow-back" size={24} color={C.text} />
      </TouchableOpacity>
      <Text style={[styles.headerTitle, { color: C.text }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.iconBtn} />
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
  iconBtn: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '800', textAlign: 'center' },
  list: { padding: 16 },
  summary: { gap: 6 },
  summaryLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '800' },
  summaryValue: { color: '#fff', fontSize: 28, fontWeight: '900' },
  summaryMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { alignItems: 'center', flex: 1, gap: 4, padding: 12 },
  statValue: { fontSize: 15, fontWeight: '800' },
  statLabel: { fontSize: 11 },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: 4 },
  installment: { alignItems: 'center', flexDirection: 'row', gap: 12, padding: 12 },
  numBadge: { alignItems: 'center', borderRadius: 8, height: 36, justifyContent: 'center', minWidth: 36, paddingHorizontal: 6 },
  numText: { fontSize: 14, fontWeight: '800' },
  instAmount: { fontSize: 15, fontWeight: '800' },
  instMeta: { fontSize: 12, marginTop: 1 },
  payBtn: { borderRadius: 8, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 8 },
  payText: { fontSize: 13, fontWeight: '800' },
});
