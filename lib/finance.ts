import type { AccountType, TransactionStatus, TransactionType } from '@/types';
import { formatShortLocalDate } from './date';

export function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatShortDate(iso: string) {
  return formatShortLocalDate(iso.split('T')[0] ?? iso);
}

export function normalizeTransactionType(type: TransactionType | 1 | 2): TransactionType {
  return type === 1 || type === 'Income' ? 'Income' : 'Expense';
}

export function transactionTypeToApi(type: TransactionType): 1 | 2 {
  return type === 'Income' ? 1 : 2;
}

export function normalizeCategoryType(type: TransactionType | 'Both' | 1 | 2): TransactionType | 'Both' {
  if (type === 1) return 'Income';
  if (type === 2) return 'Expense';
  return type;
}

export function categoryTypeToApi(type: TransactionType): 1 | 2 {
  return type === 'Income' ? 1 : 2;
}

export const transactionStatusLabel: Record<TransactionStatus, string> = {
  1: 'Pago',
  2: 'Pendente',
  3: 'Atrasado',
  4: 'Cancelado',
};

export const accountTypeLabel: Record<AccountType, string> = {
  1: 'Corrente',
  2: 'Poupança',
  3: 'Dinheiro',
  4: 'Investimento',
  5: 'Cartão crédito',
};
