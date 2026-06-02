// ─── Auth ───────────────────────────────────────────────────────────────────
export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  userId: string;
  name: string;
  email: string;
  mfaRequired: boolean;
  challengeId?: string;
}

export interface User {
  userId: string;
  name: string;
  email: string;
  isEmailConfirmed?: boolean;
  isMfaEnabled?: boolean;
  role?: 'User' | 'Admin';
  status?: 'Active' | 'Suspended';
}

// ─── Today / Daily Tasks ────────────────────────────────────────────────────
export type Priority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'Pending' | 'Completed';

export interface DailyTask {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  status: TaskStatus;
  date: string;
  completedAt?: string;
  sourceModule?: string;
  sourceId?: string;
  createdAt: string;
}

// ─── Habits ─────────────────────────────────────────────────────────────────
export type HabitArea =
  | 'Saúde'
  | 'Mente'
  | 'Finanças'
  | 'Relacionamentos'
  | 'Carreira'
  | 'Espiritualidade'
  | 'Lazer'
  | 'Aprendizado'
  | 'Outro';
export type HabitDifficulty = 'Fácil' | 'Médio' | 'Difícil';
export type HabitFrequency = 'daily' | 'weekly';
export type HabitStatus = 'Active' | 'Paused';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  area: HabitArea;
  frequencyType: HabitFrequency;
  difficulty: HabitDifficulty;
  timesPerWeek?: number;
  color?: string;
  status: HabitStatus;
  currentStreak?: number;
  longestStreak?: number;
  completionRate?: number;
  checkedInToday?: boolean;
  createdAt: string;
}

export interface HabitStats {
  currentStreak: number;
  longestStreak: number;
  completionRate: number;
  checkIns: Record<string, boolean>;
}

// ─── Goals ──────────────────────────────────────────────────────────────────
export type GoalStatus = 'Active' | 'Completed' | 'Abandoned';

export interface Milestone {
  id: string;
  title: string;
  isCompleted: boolean;
  completedAt?: string;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  category?: string;
  progress: number;
  status: GoalStatus;
  milestones: Milestone[];
  createdAt: string;
}

// ─── Diary ──────────────────────────────────────────────────────────────────
export type Mood = 1 | 2 | 3 | 4 | 5;

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  mood?: Mood;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

// ─── Weekly Planning ────────────────────────────────────────────────────────
export interface WeeklyPlanning {
  id: string;
  weekStart: string;
  goals: string[];
  intentions?: string;
  theme?: string;
  review?: string;
  score?: number;
  closedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Finance ─────────────────────────────────────────────────────────────────
export type TransactionType = 'Income' | 'Expense';
export type TransactionStatus = 1 | 2 | 3 | 4;
export type AccountType = 1 | 2 | 3 | 4 | 5;

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TransactionType | 1 | 2;
  status?: TransactionStatus;
  date: string;
  accountId: string;
  categoryId: string;
  notes?: string;
  createdAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: string | AccountType;
  initialBalance: number;
  balance: number;
  color?: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType | 'Both' | 1 | 2;
  color?: string;
  icon?: string;
}

export interface MonthlySummary {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  month: number;
  year: number;
}

// ─── Dashboard / Home ───────────────────────────────────────────────────────
export interface HomeDashboard {
  xp?: number;
  level?: number;
  xpToNextLevel?: number;
  levelProgress?: number;
  today?: {
    total?: number;
    completed?: number;
    pending?: DailyTask[];
  };
  habits?: {
    total?: number;
    checked?: number;
    items?: Habit[];
  };
  moodAverage?: number;
  recentMoods?: Mood[];
}

export interface UpcomingDue {
  id: string;
  description: string;
  amount: number;
  dueDate?: string;
  date?: string;
  status?: string | number;
}

export interface CategoryExpense {
  categoryId?: string;
  categoryName?: string;
  name?: string;
  amount: number;
  color?: string;
}

export interface CashFlowPoint {
  month?: number;
  label?: string;
  income: number;
  expenses: number;
}

export interface FinancingSummary {
  totalOutstanding?: number;
  nextPaymentAmount?: number;
  activeCount?: number;
}

// ─── API Envelope ────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiError {
  success: false;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
