export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'inbox' | 'planned' | 'in_progress' | 'done' | 'blocked' | 'cancelled';
export type EnergyType = 'deep' | 'shallow';
export type SourceType = 'manual' | 'ai' | 'imported' | 'recurring';
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived';
export type AIProvider = 'openai' | 'ollama' | 'none';
export type RecurrenceFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';
export type PageId = 'dashboard' | 'inbox' | 'tasks' | 'projects' | 'planner' | 'weekly-review' | 'settings';

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string | null;
  category: string;
  priority: Priority;
  status: TaskStatus;
  estimatedMinutes: number;
  dueDate: string | null;
  startDate: string | null;
  recurrenceRule: string | null;
  dependencyIds: string[];
  expectedDeliverable: string;
  energyType: EnergyType;
  notes: string;
  tags: string[];
  sourceType: SourceType;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  targetDeadline: string | null;
  reportingCadence: RecurrenceFrequency | null;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlanBlock {
  id: string;
  taskId: string;
  date: string;
  order: number;
  allocatedMinutes: number;
  completed: boolean;
  createdAt: string;
}

export interface WeeklyReport {
  id: string;
  weekStart: string;
  weekEnd: string;
  completedSummary: string;
  inProgressSummary: string;
  risksSummary: string;
  nextWeekSummary: string;
  rawContent: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  aiProvider: AIProvider;
  openaiApiKey: string;
  openaiBaseUrl: string;
  openaiModel: string;
  ollamaEndpoint: string;
  ollamaModel: string;
  dailyCapacityMinutes: number;
  deepWorkMinutes: number;
  shallowWorkMinutes: number;
  defaultCategory: string;
  defaultEnergyType: EnergyType;
  workDays: number[];
  envKeyDetected: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: 'none',
  openaiApiKey: '',
  openaiBaseUrl: 'https://api.openai.com/v1',
  openaiModel: 'gpt-4o-mini',
  ollamaEndpoint: 'http://localhost:11434',
  ollamaModel: 'llama3.2',
  dailyCapacityMinutes: 360,
  deepWorkMinutes: 240,
  shallowWorkMinutes: 120,
  defaultCategory: 'research',
  defaultEnergyType: 'deep',
  workDays: [1, 2, 3, 4, 5],
  envKeyDetected: false,
};

export interface ParsedTask {
  title: string;
  description: string;
  project: string;
  category: string;
  priority: Priority;
  estimatedMinutes: number;
  dueDate: string | null;
  expectedDeliverable: string;
  energyType: EnergyType;
  tags: string[];
  recurrenceRule: string | null;
  confidence: number;
}

export interface DayPlan {
  date: string;
  blocks: PlanBlockWithTask[];
  totalMinutes: number;
  deepMinutes: number;
  shallowMinutes: number;
  overloaded: boolean;
}

export interface PlanBlockWithTask extends PlanBlock {
  task: Task;
}

export interface WeekPlan {
  weekStart: string;
  weekEnd: string;
  days: DayPlan[];
}

// IPC channel types
export interface IPCChannels {
  // Tasks
  'tasks:getAll': () => Task[];
  'tasks:getById': (id: string) => Task | null;
  'tasks:create': (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Task;
  'tasks:update': (id: string, updates: Partial<Task>) => Task;
  'tasks:delete': (id: string) => void;
  'tasks:getByProject': (projectId: string) => Task[];
  'tasks:getByStatus': (status: TaskStatus) => Task[];
  'tasks:getByDateRange': (start: string, end: string) => Task[];
  'tasks:getOverdue': () => Task[];

  // Projects
  'projects:getAll': () => Project[];
  'projects:getById': (id: string) => Project | null;
  'projects:create': (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Project;
  'projects:update': (id: string, updates: Partial<Project>) => Project;
  'projects:delete': (id: string) => void;

  // Plan
  'plan:getDayPlan': (date: string) => PlanBlockWithTask[];
  'plan:getWeekPlan': (weekStart: string) => PlanBlockWithTask[];
  'plan:createBlock': (block: Omit<PlanBlock, 'id' | 'createdAt'>) => PlanBlock;
  'plan:updateBlock': (id: string, updates: Partial<PlanBlock>) => PlanBlock;
  'plan:deleteBlock': (id: string) => void;
  'plan:generateDayPlan': (date: string) => DayPlan;
  'plan:generateWeekPlan': (weekStart: string) => WeekPlan;

  // AI
  'ai:parseTasks': (text: string) => ParsedTask[];
  'ai:decompose': (taskId: string) => ParsedTask[];
  'ai:generateSummary': (weekStart: string) => string;
  'ai:testConnection': () => { ok: boolean; message: string };

  // Reports
  'reports:getWeekly': (weekStart: string) => WeeklyReport | null;
  'reports:generateWeekly': (weekStart: string) => WeeklyReport;
  'reports:getAll': () => WeeklyReport[];

  // Settings
  'settings:get': () => AppSettings;
  'settings:update': (settings: Partial<AppSettings>) => AppSettings;

  // Seed
  'seed:load': () => void;
}

export const PROJECT_COLORS = [
  '#4A6FA5', '#6B8FC5', '#27AE60', '#E67E22',
  '#8E44AD', '#16A085', '#2C3E50', '#C0392B',
  '#D4A017', '#7F8C8D',
];

export const CATEGORIES = [
  'research', 'writing', 'collaboration', 'meeting',
  'admin', 'reading', 'coding', 'review', 'reporting', 'personal',
];
