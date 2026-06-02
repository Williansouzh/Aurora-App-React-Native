import type { GoalStatus } from '@/types';

export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = {
  Active: 'Ativa',
  Completed: 'Concluída',
  Abandoned: 'Abandonada',
};

export const GOAL_STATUS_COLOR: Record<GoalStatus, string> = {
  Active: '#10B981',
  Completed: '#8B5CF6',
  Abandoned: '#64748B',
};
