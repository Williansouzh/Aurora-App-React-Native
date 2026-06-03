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
  monthlySummary?: MonthlySummary;
  upcomingDues?: UpcomingDue[];
  categoryExpenses?: CategoryExpense[];
  cashFlow?: CashFlowPoint[];
  financingSummary?: FinancingSummary | null;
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

// ─── Timeline / Linha da Vida ─────────────────────────────────────────────────
export type TimelineEventType =
  | 'HabitCheckedIn'
  | 'TaskCompleted'
  | 'GoalProgressed'
  | 'GoalCompleted'
  | 'DiaryWritten'
  | 'EvolutionPhotoAdded'
  | 'WeeklyReviewClosed'
  | 'MonthlyBudgetClosed'
  | 'StudySessionFinished'
  | 'StudyReviewCompleted'
  | 'StudyPracticeCompleted'
  | 'AchievementUnlocked'
  | 'ManualPost';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  area?: string;
  title: string;
  description?: string;
  occurredAt: string;
  sourceModule?: string;
  sourceId?: string;
  mediaUrls?: string[];
  isFavorite?: boolean;
  isHidden?: boolean;
  createdAt?: string;
}

// ─── Evolution / Fotos ────────────────────────────────────────────────────────
export interface EvolutionAlbum {
  id: string;
  title: string;
  area?: string;
  description?: string;
  coverImage?: string;
  photoCount?: number;
  createdAt: string;
}

export interface EvolutionPhoto {
  id: string;
  albumId: string;
  imageUrl: string;
  caption?: string;
  date?: string;
  tags?: string[];
  createdAt: string;
}

// ─── Budgets / Orçamentos ─────────────────────────────────────────────────────
export interface Budget {
  id: string;
  categoryId: string;
  categoryName?: string;
  categoryColor?: string;
  month: number;
  year: number;
  limit: number;
  spent: number;
  createdAt?: string;
}

// ─── Financings / Financiamentos ──────────────────────────────────────────────
export type AmortizationSystem = 'SAC' | 'Price';
export type FinancingAssetType = 'Property' | 'Vehicle' | 'Other';

export interface FinancingInstallment {
  number: number;
  dueDate: string;
  amount: number;
  interest: number;
  amortization: number;
  insurance?: number;
  fees?: number;
  remainingBalance: number;
  isPaid: boolean;
}

export interface Financing {
  id: string;
  name: string;
  assetType: FinancingAssetType | string;
  institution?: string;
  assetValue: number;
  downPayment: number;
  financedAmount: number;
  annualInterestRate: number;
  system: AmortizationSystem | string;
  termMonths: number;
  firstDueDate: string;
  monthlyInsurance?: number;
  monthlyFees?: number;
  outstandingBalance?: number;
  paidInstallments?: number;
  installments?: FinancingInstallment[];
  createdAt?: string;
}

export interface FinancingSimulationResult {
  financedAmount: number;
  totalToPay: number;
  totalInterest: number;
  firstInstallment: number;
  lastInstallment: number;
  installments: FinancingInstallment[];
}

// ─── Retrospectives / Retrospectiva ───────────────────────────────────────────
export type RetrospectivePeriod = 'weekly' | 'monthly' | 'yearly';

export interface Retrospective {
  id?: string;
  period: RetrospectivePeriod;
  rangeStart: string;
  rangeEnd: string;
  xpGained?: number;
  tasksCompleted?: number;
  habitsConsistency?: number;
  goalsProgressed?: number;
  moodAverage?: number;
  studyMinutes?: number;
  studySessions?: number;
  income?: number;
  expenses?: number;
  savings?: number;
  highlights?: string[];
  topHabits?: { name: string; rate: number }[];
}

// ─── Studies / Estudos ────────────────────────────────────────────────────────
export type StudySkillStatus = 'Backlog' | 'Active' | 'Paused' | 'Completed' | 'Archived';
export type StudyStage = 'Obtain' | 'Organize' | 'Memorize' | 'Apply' | 'Teach';
export type StudyReviewResult = 'Again' | 'Hard' | 'Good' | 'Easy';

export interface StudySkill {
  id: string;
  title: string;
  category?: string;
  status: StudySkillStatus;
  priorityRank?: number;
  priorityScore?: number;
  purpose?: string;
  currentLevel?: string;
  targetLevel?: string;
  targetDate?: string;
  weeklyTimeBudgetMinutes?: number;
  createdAt?: string;
}

export interface StudySession {
  id: string;
  skillId: string;
  skillTitle?: string;
  topicId?: string;
  date: string;
  plannedMinutes: number;
  actualMinutes?: number;
  stage?: StudyStage;
  focusScore?: number;
  energyScore?: number;
  difficultyScore?: number;
  summary?: string;
  feynmanExplanation?: string;
  nextAction?: string;
  xpGenerated?: number;
  finishedAt?: string;
  createdAt?: string;
}

export interface StudyReview {
  id: string;
  skillId: string;
  skillTitle?: string;
  topicId?: string;
  dueDate: string;
  completedAt?: string;
  result?: StudyReviewResult;
  confidenceBefore?: number;
  confidenceAfter?: number;
}

export interface StudyDashboard {
  activeSkills?: StudySkill[];
  weekMinutesStudied?: number;
  weekMinutesPlanned?: number;
  dueReviews?: number;
  completedReviewsThisWeek?: number;
  openPractices?: number;
  completedPracticesThisWeek?: number;
  studyStreak?: number;
  studyXp?: number;
  recentSessions?: StudySession[];
}

// ─── Access Control / Admin ───────────────────────────────────────────────────
export type ModuleAccessMode = 'Allowed' | 'Denied' | 'Readonly' | 'BetaOnly' | 'UpgradeRequired';

export interface AccessModule {
  key: string;
  name?: string;
  productName?: string;
  route?: string;
  access: ModuleAccessMode;
  releaseStage?: string;
}

export interface AccessSnapshot {
  userId: string;
  role: string;
  planKey?: string;
  planName?: string;
  modules: AccessModule[];
  lifeAreas?: string[];
  generatedAt?: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  status?: string;
  role?: string;
  planName?: string;
  lastLoginAt?: string;
  createdAt?: string;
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
