import { StyleSheet, Text, View } from 'react-native';
import { typography } from '@/theme/typography';
import { formatCurrency } from '@/lib/finance';

// Card de tinta escura do design Finance — o mesmo nos dois temas.
const INK = {
  bg: '#26241F',
  label: '#BDB6A9',
  value: '#F3F1EC',
  income: '#9CC096',
  expense: '#E0A59A',
  net: '#AAB2F0',
};

interface Props {
  label: string;
  balance: number;
  income: number;
  expenses: number;
}

export function BalanceCard({ label, balance, income, expenses }: Props) {
  const net = income - expenses;
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.balance}>{formatCurrency(balance)}</Text>
      <View style={styles.row}>
        <View style={styles.col}>
          <Text style={styles.colLabel}>Entradas</Text>
          <Text style={[styles.colValue, { color: INK.income }]}>{formatCurrency(income)}</Text>
        </View>
        <View style={styles.col}>
          <Text style={styles.colLabel}>Saídas</Text>
          <Text style={[styles.colValue, { color: INK.expense }]}>{formatCurrency(expenses)}</Text>
        </View>
        <View style={styles.col}>
          <Text style={styles.colLabel}>Resultado</Text>
          <Text style={[styles.colValue, { color: INK.net }]}>
            {net >= 0 ? '+' : ''}
            {formatCurrency(net)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: INK.bg,
    borderRadius: 18,
    padding: 18,
  },
  label: {
    color: INK.label,
    fontSize: 12,
    fontFamily: typography.fontFamily.sans,
  },
  balance: {
    color: INK.value,
    fontFamily: typography.fontFamily.serif,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.3,
    marginTop: 2,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 1,
  },
  colLabel: {
    color: INK.label,
    fontSize: 10.5,
    fontFamily: typography.fontFamily.sans,
  },
  colValue: {
    fontSize: 14,
    fontFamily: typography.fontFamily.semi,
  },
});
