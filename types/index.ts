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
export type HabitFrequency = 'Daily' | 'Weekly' | 'Custom';
export type HabitStatus = 'Active' | 'Paused';

export interface Habit {
  id: string;
  name: string;
  description?: string;
  frequency: HabitFrequency;
  targetDays?: number[];
  color?: string;
  status: HabitStatus;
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
export type Mood = 'Great' | 'Good' | 'Neutral' | 'Bad' | 'Terrible';

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  mood?: Mood;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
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
