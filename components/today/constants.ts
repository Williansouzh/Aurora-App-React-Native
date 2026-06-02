import type { Priority } from '@/types';

export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High'];

export const PRIORITY_LABEL: Record<Priority, string> = {
  Low: 'Baixa',
  Medium: 'Média',
  High: 'Alta',
};

export const PRIORITY_SHORT: Record<Priority, string> = {
  Low: 'B',
  Medium: 'M',
  High: 'A',
};

export const PRIORITY_COLOR: Record<Priority, string> = {
  Low: '#64748B',
  Medium: '#F59E0B',
  High: '#EF4444',
};
