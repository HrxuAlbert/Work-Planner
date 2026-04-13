import { create } from 'zustand';
import {
  Task, Project, AppSettings, PageId, PlanBlockWithTask,
  DayPlan, WeekPlan, WeeklyReport, ParsedTask, DEFAULT_SETTINGS
} from '../../shared/types';
import { format, startOfWeek, addDays } from 'date-fns';

interface AppState {
  // Navigation
  currentPage: PageId;
  setPage: (page: PageId) => void;

  // Tasks
  tasks: Task[];
  loadTasks: () => Promise<void>;
  createTask: (task: Partial<Task>) => Promise<Task>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Projects
  projects: Project[];
  loadProjects: () => Promise<void>;
  createProject: (project: Partial<Project>) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Plan
  dayPlan: DayPlan | null;
  weekPlan: WeekPlan | null;
  generateDayPlan: (date: string) => Promise<void>;
  generateWeekPlan: (weekStart: string) => Promise<void>;
  loadDayBlocks: (date: string) => Promise<PlanBlockWithTask[]>;

  // AI
  aiLoading: boolean;
  parsedTasks: ParsedTask[];
  parseTasks: (text: string) => Promise<void>;
  decomposeTask: (taskId: string) => Promise<ParsedTask[]>;
  clearParsedTasks: () => void;

  // Reports
  weeklyReport: WeeklyReport | null;
  generateWeeklyReport: (weekStart: string) => Promise<void>;

  // Settings
  settings: AppSettings;
  loadSettings: () => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<void>;

  // Init
  initialized: boolean;
  initialize: () => Promise<void>;

  // Selected
  selectedTaskId: string | null;
  setSelectedTask: (id: string | null) => void;
  selectedProjectId: string | null;
  setSelectedProject: (id: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentPage: 'dashboard',
  setPage: (page) => set({ currentPage: page }),

  tasks: [],
  loadTasks: async () => {
    const tasks = await window.api.getTasks();
    set({ tasks });
  },
  createTask: async (task) => {
    const created = await window.api.createTask(task);
    await get().loadTasks();
    return created;
  },
  updateTask: async (id, updates) => {
    await window.api.updateTask(id, updates);
    await get().loadTasks();
  },
  deleteTask: async (id) => {
    await window.api.deleteTask(id);
    await get().loadTasks();
  },

  projects: [],
  loadProjects: async () => {
    const projects = await window.api.getProjects();
    set({ projects });
  },
  createProject: async (project) => {
    const created = await window.api.createProject(project);
    await get().loadProjects();
    return created;
  },
  updateProject: async (id, updates) => {
    await window.api.updateProject(id, updates);
    await get().loadProjects();
  },
  deleteProject: async (id) => {
    await window.api.deleteProject(id);
    await get().loadProjects();
  },

  dayPlan: null,
  weekPlan: null,
  generateDayPlan: async (date) => {
    const dayPlan = await window.api.generateDayPlan(date);
    set({ dayPlan });
  },
  generateWeekPlan: async (weekStart) => {
    const weekPlan = await window.api.generateWeekPlan(weekStart);
    set({ weekPlan });
  },
  loadDayBlocks: async (date) => {
    return await window.api.getDayPlan(date);
  },

  aiLoading: false,
  parsedTasks: [],
  parseTasks: async (text) => {
    set({ aiLoading: true });
    try {
      const parsed = await window.api.parseTasks(text);
      set({ parsedTasks: parsed, aiLoading: false });
    } catch (e) {
      set({ aiLoading: false });
      throw e;
    }
  },
  decomposeTask: async (taskId) => {
    set({ aiLoading: true });
    try {
      const subtasks = await window.api.decomposeTask(taskId);
      set({ aiLoading: false });
      return subtasks;
    } catch (e) {
      set({ aiLoading: false });
      throw e;
    }
  },
  clearParsedTasks: () => set({ parsedTasks: [] }),

  weeklyReport: null,
  generateWeeklyReport: async (weekStart) => {
    set({ aiLoading: true });
    try {
      const report = await window.api.generateWeeklyReport(weekStart);
      set({ weeklyReport: report, aiLoading: false });
    } catch (e) {
      set({ aiLoading: false });
      throw e;
    }
  },

  settings: DEFAULT_SETTINGS,
  loadSettings: async () => {
    const settings = await window.api.getSettings();
    set({ settings });
  },
  updateSettings: async (updates) => {
    const settings = await window.api.updateSettings(updates);
    set({ settings });
  },

  initialized: false,
  initialize: async () => {
    if (get().initialized) return;
    await window.api.loadSeedData();
    await get().loadSettings();
    await get().loadTasks();
    await get().loadProjects();
    set({ initialized: true });
  },

  selectedTaskId: null,
  setSelectedTask: (id) => set({ selectedTaskId: id }),
  selectedProjectId: null,
  setSelectedProject: (id) => set({ selectedProjectId: id }),
}));
