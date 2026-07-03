import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useToast } from '@/components/ui/ToastProvider';
import { FinanceHeader } from '@/components/finance/FinanceHeader';
import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { api, getApiErrorMessage } from '@/lib/api';
import { asObject } from '@/lib/response';
import { formatCurrency, formatShortDate } from '@/lib/finance';
import { typography, overline } from '@/theme/typography';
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
        <FinanceHeader title="Financiamento" />
        <EmptyState icon="alert-circle-outline" title="Não encontrado" subtitle="Este financiamento não está disponível." />
      </ScreenContainer>
    );
  }

  const installments = financing.installments ?? [];
  const paid = financing.paidInstallments ?? installments.filter((i) => i.isPaid).length;
  const total = installments.length || financing.termMonths;
  const financed = financing.financedAmount ?? 0;
  const outstanding = financing.outstandingBalance ?? financed;
  const paidPercent = total > 0 ? (paid / total) * 100 : 0;

  return (
    <ScreenContainer withTabBar={false}>
      <FinanceHeader
        title={financing.name}
        subtitle={`${String(financing.system)} · ${financing.termMonths} meses · ${paid} pagas`}
      />
      <FlatList
        data={installments}
        keyExtractor={(item) => String(item.number)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Saldo devedor com progresso */}
            <Card>
              <View style={styles.outstandingTop}>
                <Text style={[styles.outstandingLabel, { color: C.faint }]}>Saldo devedor</Text>
                <Text style={[styles.paidPercent, { color: C.primary }]}>{paidPercent.toFixed(1).replace('.', ',')}% pago</Text>
              </View>
              <Text style={[styles.outstandingValue, { color: C.error }]}>{formatCurrency(outstanding)}</Text>
              <View style={[styles.track, { backgroundColor: C.border }]}>
                <View style={[styles.fill, { width: `${Math.min(paidPercent, 100)}%` as any, backgroundColor: C.primary }]} />
              </View>
              <View style={styles.outstandingFooter}>
                <Text style={[styles.footerText, { color: C.textSecondary }]}>Financiado {formatCurrency(financed)}</Text>
                <Text style={[styles.footerText, { color: C.textSecondary }]}>{paid} / {total}</Text>
              </View>
            </Card>

            {/* Stats do contrato */}
            <View style={styles.statsRow}>
              <Card style={[styles.stat, { backgroundColor: C.accentSoft }]}>
                <Text style={[styles.statKicker, { color: C.primary }]}>{String(financing.system)} · ativo</Text>
                <Text style={[styles.statText, { color: C.textSecondary }]}>
                  Entrada <Text style={[styles.statStrong, { color: C.text }]}>{formatCurrency(financing.downPayment ?? 0)}</Text>
                </Text>
                <Text style={[styles.statMeta, { color: C.faint }]}>taxa {financing.annualInterestRate ?? 0}% a.a.</Text>
              </Card>
              <Card style={styles.stat}>
                <Text style={[styles.statKicker, { color: C.textSecondary }]}>Bem</Text>
                <Text style={[styles.statText, { color: C.textSecondary }]}>
                  Valor <Text style={[styles.statStrong, { color: C.text }]}>{formatCurrency(financing.assetValue ?? 0)}</Text>
                </Text>
                <Text style={[styles.statMeta, { color: C.faint }]}>{financing.institution ?? '—'}</Text>
              </Card>
            </View>

            <Text style={[styles.sectionTitle, { color: C.faint }]}>Parcelas</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="list-outline" title="Sem parcelas" subtitle="Nenhuma parcela gerada para este contrato." />
        }
        renderItem={({ item, index }) => (
          <InstallmentRow
            item={item}
            C={C}
            first={index === 0}
            last={index === installments.length - 1}
            onPay={() => payMutation.mutate(item.number)}
          />
        )}
      />
    </ScreenContainer>
  );
}

function InstallmentRow({
  item,
  C,
  first,
  last,
  onPay,
}: {
  item: FinancingInstallment;
  C: (typeof Colors)['light'];
  first: boolean;
  last: boolean;
  onPay: () => void;
}) {
  return (
    <View
      style={[
        styles.installment,
        { backgroundColor: C.card, borderColor: C.border },
        !last && { borderBottomWidth: 0 },
        first && styles.installmentFirst,
        last && styles.installmentLast,
      ]}
    >
      <Text style={[styles.instNumber, { color: item.isPaid ? C.success : C.textSecondary }]}>{item.number}</Text>
      <View style={styles.instCopy}>
        <Text style={[styles.instDate, { color: C.text }]}>{formatShortDate(item.dueDate)}</Text>
        <Text style={[styles.instMeta, { color: C.faint }]} numberOfLines={1}>
          amort {formatCurrency(item.amortization)} · juros {formatCurrency(item.interest)}
        </Text>
      </View>
      <Text style={[styles.instAmount, { color: C.text }]}>{formatCurrency(item.amount)}</Text>
      {item.isPaid ? (
        <Ionicons name="checkmark-circle" size={22} color={C.success} />
      ) : (
        <TouchableOpacity onPress={onPay} style={[styles.payBtn, { borderColor: C.border, backgroundColor: C.surface }]}>
          <Text style={[styles.payText, { color: C.primary }]}>Pagar</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, paddingTop: 8 },
  headerBlock: { gap: 12, marginBottom: 12 },
  outstandingTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  outstandingLabel: { fontSize: 12, fontFamily: typography.fontFamily.sans },
  paidPercent: { fontSize: 12, fontFamily: typography.fontFamily.semi },
  outstandingValue: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  track: { height: 7, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 7, borderRadius: 5 },
  outstandingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  footerText: { fontSize: 11.5, fontFamily: typography.fontFamily.sans },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 12, padding: 13, gap: 3 },
  statKicker: { fontSize: 11, fontFamily: typography.fontFamily.semi },
  statText: { fontSize: 12, fontFamily: typography.fontFamily.sans },
  statStrong: { fontFamily: typography.fontFamily.semi },
  statMeta: { fontSize: 11, fontFamily: typography.fontFamily.sans },
  sectionTitle: { ...overline, fontSize: 11, marginTop: 2 },
  installment: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 11,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  installmentFirst: {
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  installmentLast: {
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
  },
  instNumber: {
    fontFamily: typography.fontFamily.serif,
    fontSize: 16,
    width: 26,
  },
  instCopy: { flex: 1, gap: 1, minWidth: 0 },
  instDate: { fontSize: 13.5, fontFamily: typography.fontFamily.semi },
  instMeta: { fontSize: 11, fontFamily: typography.fontFamily.sans },
  instAmount: { fontSize: 13.5, fontFamily: typography.fontFamily.semi },
  payBtn: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 6 },
  payText: { fontSize: 12, fontFamily: typography.fontFamily.semi },
});
