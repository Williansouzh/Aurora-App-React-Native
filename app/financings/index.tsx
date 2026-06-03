import { useEffect, useState } from 'react';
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
import { formatCurrency } from '@/lib/finance';
import { formatLocalDate } from '@/lib/date';
import type { AmortizationSystem, Financing, FinancingAssetType, FinancingSimulationResult } from '@/types';

const ASSET_LABEL: Record<string, string> = { Property: 'Imóvel', Vehicle: 'Veículo', Other: 'Outro' };
const ASSET_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  Property: 'home-outline',
  Vehicle: 'car-outline',
  Other: 'cube-outline',
};

async function fetchFinancings(): Promise<Financing[]> {
  const res = await api.get('/api/financings');
  return asArray<Financing>(res.data.data, ['financings']);
}

export default function FinancingsScreen() {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();
  const qc = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data: financings = [], isLoading } = useQuery({ queryKey: ['financings'], queryFn: fetchFinancings });

  const createMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post('/api/financings', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['financings'] });
      setSheetOpen(false);
      showToast('Financiamento criado', 'success');
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  if (isLoading) return <LoadingScreen />;

  return (
    <ScreenContainer withTabBar={false}>
      <View style={[styles.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: C.text }]}>Financiamentos</Text>
        <TouchableOpacity onPress={() => setSheetOpen(true)} style={styles.iconBtn}>
          <Ionicons name="add-circle" size={26} color={C.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={financings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, !financings.length && styles.grow]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="business-outline"
            title="Nenhum financiamento"
            subtitle="Cadastre um financiamento para simular parcelas (SAC/Price) e acompanhar o saldo devedor."
          />
        }
        renderItem={({ item }) => {
          const total = item.termMonths || 1;
          const paid = item.paidInstallments ?? 0;
          const pct = Math.min(paid / total, 1);
          const assetKey = String(item.assetType);
          return (
            <TouchableOpacity onPress={() => router.push(`/financings/${item.id}`)}>
              <Card style={{ gap: 10 }}>
                <View style={styles.cardTop}>
                  <View style={[styles.assetIcon, { backgroundColor: `${C.primary}18` }]}>
                    <Ionicons name={ASSET_ICON[assetKey] ?? 'cube-outline'} size={20} color={C.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardName, { color: C.text }]}>{item.name}</Text>
                    <Text style={[styles.cardSub, { color: C.textSecondary }]}>
                      {ASSET_LABEL[assetKey] ?? assetKey}
                      {item.institution ? ` · ${item.institution}` : ''} · {String(item.system)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={C.textSecondary} />
                </View>
                <View style={[styles.barTrack, { backgroundColor: C.border }]}>
                  <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: C.success }]} />
                </View>
                <View style={styles.cardFooter}>
                  <Text style={[styles.cardMeta, { color: C.textSecondary }]}>
                    {paid}/{total} parcelas
                  </Text>
                  <Text style={[styles.cardBalance, { color: C.text }]}>
                    Saldo {formatCurrency(item.outstandingBalance ?? item.financedAmount ?? 0)}
                  </Text>
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      <FinancingSheet
        visible={sheetOpen}
        loading={createMutation.isPending}
        onClose={() => setSheetOpen(false)}
        onSubmit={(body) => createMutation.mutate(body)}
      />
    </ScreenContainer>
  );
}

function FinancingSheet({
  visible,
  loading,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
}) {
  const scheme = useColorScheme();
  const C = Colors[scheme];
  const showToast = useToast();

  const [name, setName] = useState('');
  const [assetType, setAssetType] = useState<FinancingAssetType>('Property');
  const [institution, setInstitution] = useState('');
  const [assetValue, setAssetValue] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [annualRate, setAnnualRate] = useState('');
  const [system, setSystem] = useState<AmortizationSystem>('SAC');
  const [termMonths, setTermMonths] = useState('');
  const [insurance, setInsurance] = useState('');
  const [fees, setFees] = useState('');
  const [preview, setPreview] = useState<FinancingSimulationResult | null>(null);

  useEffect(() => {
    if (!visible) return;
    setName('');
    setAssetType('Property');
    setInstitution('');
    setAssetValue('');
    setDownPayment('');
    setAnnualRate('');
    setSystem('SAC');
    setTermMonths('');
    setInsurance('');
    setFees('');
    setPreview(null);
  }, [visible]);

  const num = (v: string) => Number(v.replace(',', '.')) || 0;

  const buildBody = () => ({
    name: name.trim(),
    assetType,
    institution: institution.trim() || undefined,
    assetValue: num(assetValue),
    downPayment: num(downPayment),
    financedAmount: Math.max(num(assetValue) - num(downPayment), 0),
    annualInterestRate: num(annualRate),
    system,
    termMonths: Number.parseInt(termMonths, 10) || 0,
    firstDueDate: formatLocalDate(new Date()),
    monthlyInsurance: num(insurance) || undefined,
    monthlyFees: num(fees) || undefined,
  });

  const validate = (body: ReturnType<typeof buildBody>) => {
    if (!body.name) return 'Informe o nome';
    if (body.financedAmount <= 0) return 'Valor financiado deve ser maior que zero';
    if (body.annualInterestRate <= 0) return 'Informe a taxa de juros anual';
    if (body.termMonths <= 0) return 'Informe o prazo em meses';
    return null;
  };

  const simulateMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post('/api/financings/simulate', body),
    onSuccess: (res) => {
      const result = asObject<FinancingSimulationResult>(res.data.data);
      if (result) setPreview(result);
    },
    onError: (e) => showToast(getApiErrorMessage(e), 'error'),
  });

  const handleSimulate = () => {
    const body = buildBody();
    const err = validate(body);
    if (err) return showToast(err, 'info');
    simulateMutation.mutate(body);
  };

  const handleSubmit = () => {
    const body = buildBody();
    const err = validate(body);
    if (err) return showToast(err, 'info');
    onSubmit(body);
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
        <Text style={[styles.sheetTitle, { color: C.text }]}>Novo financiamento</Text>

        <Input label="Nome *" placeholder="Ex: Apartamento" value={name} onChangeText={setName} />

        <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Tipo de bem</Text>
        <View style={styles.segmentRow}>
          {(['Property', 'Vehicle', 'Other'] as FinancingAssetType[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setAssetType(t)}
              style={[styles.segment, { borderColor: C.primary, backgroundColor: assetType === t ? C.primary : 'transparent' }]}
            >
              <Text style={[styles.segmentText, { color: assetType === t ? '#fff' : C.primary }]}>{ASSET_LABEL[t]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input label="Instituição" placeholder="Ex: Caixa" value={institution} onChangeText={setInstitution} />
        <Input label="Valor do bem (R$)" placeholder="300000" value={assetValue} onChangeText={setAssetValue} keyboardType="decimal-pad" />
        <Input label="Entrada (R$)" placeholder="60000" value={downPayment} onChangeText={setDownPayment} keyboardType="decimal-pad" />
        <Input label="Taxa de juros anual (%)" placeholder="9.5" value={annualRate} onChangeText={setAnnualRate} keyboardType="decimal-pad" />

        <Text style={[styles.fieldLabel, { color: C.textSecondary }]}>Sistema de amortização</Text>
        <View style={styles.segmentRow}>
          {(['SAC', 'Price'] as AmortizationSystem[]).map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => setSystem(s)}
              style={[styles.segment, { borderColor: C.accent, backgroundColor: system === s ? C.accent : 'transparent' }]}
            >
              <Text style={[styles.segmentText, { color: system === s ? '#fff' : C.accent }]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input label="Prazo (meses)" placeholder="360" value={termMonths} onChangeText={setTermMonths} keyboardType="number-pad" />
        <Input label="Seguro mensal (R$)" placeholder="Opcional" value={insurance} onChangeText={setInsurance} keyboardType="decimal-pad" />
        <Input label="Taxas mensais (R$)" placeholder="Opcional" value={fees} onChangeText={setFees} keyboardType="decimal-pad" />

        {preview ? (
          <Card style={[styles.preview, { borderColor: C.primary }]}>
            <Text style={[styles.previewTitle, { color: C.primary }]}>Simulação ({system})</Text>
            <PreviewRow label="1ª parcela" value={formatCurrency(preview.firstInstallment)} C={C} />
            <PreviewRow label="Última parcela" value={formatCurrency(preview.lastInstallment)} C={C} />
            <PreviewRow label="Total de juros" value={formatCurrency(preview.totalInterest)} C={C} />
            <PreviewRow label="Total a pagar" value={formatCurrency(preview.totalToPay)} C={C} />
          </Card>
        ) : null}

        <Button title="Simular" variant="outline" onPress={handleSimulate} loading={simulateMutation.isPending} fullWidth />
        <Button title="Salvar financiamento" onPress={handleSubmit} loading={loading} fullWidth />
      </ScrollView>
    </Modal>
  );
}

function PreviewRow({ label, value, C }: { label: string; value: string; C: (typeof Colors)['light'] }) {
  return (
    <View style={styles.previewRow}>
      <Text style={[styles.previewLabel, { color: C.textSecondary }]}>{label}</Text>
      <Text style={[styles.previewValue, { color: C.text }]}>{value}</Text>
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
  title: { fontSize: 18, fontWeight: '800' },
  list: { padding: 16 },
  grow: { flexGrow: 1 },
  cardTop: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  assetIcon: { alignItems: 'center', borderRadius: 10, height: 40, justifyContent: 'center', width: 40 },
  cardName: { fontSize: 16, fontWeight: '800' },
  cardSub: { fontSize: 12, marginTop: 2 },
  barTrack: { borderRadius: 999, height: 8, overflow: 'hidden' },
  barFill: { borderRadius: 999, height: 8 },
  cardFooter: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  cardMeta: { fontSize: 12 },
  cardBalance: { fontSize: 13, fontWeight: '800' },
  overlay: { backgroundColor: '#00000066', flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '90%' },
  sheetContent: { gap: 14, padding: 24, paddingBottom: 40 },
  handle: { alignSelf: 'center', borderRadius: 999, height: 4, width: 54 },
  sheetTitle: { fontSize: 20, fontWeight: '800' },
  fieldLabel: { fontSize: 14, fontWeight: '700' },
  segmentRow: { flexDirection: 'row', gap: 10 },
  segment: { alignItems: 'center', borderRadius: 10, borderWidth: 1.5, flex: 1, justifyContent: 'center', minHeight: 42 },
  segmentText: { fontSize: 13, fontWeight: '800' },
  preview: { gap: 8 },
  previewTitle: { fontSize: 14, fontWeight: '800' },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between' },
  previewLabel: { fontSize: 13 },
  previewValue: { fontSize: 13, fontWeight: '800' },
});
