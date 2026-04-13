import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // Tasks
  getTasks: () => ipcRenderer.invoke('tasks:getAll'),
  getTask: (id: string) => ipcRenderer.invoke('tasks:getById', id),
  createTask: (task: any) => ipcRenderer.invoke('tasks:create', task),
  updateTask: (id: string, updates: any) => ipcRenderer.invoke('tasks:update', id, updates),
  deleteTask: (id: string) => ipcRenderer.invoke('tasks:delete', id),
  getTasksByProject: (projectId: string) => ipcRenderer.invoke('tasks:getByProject', projectId),
  getTasksByStatus: (status: string) => ipcRenderer.invoke('tasks:getByStatus', status),
  getTasksByDateRange: (start: string, end: string) => ipcRenderer.invoke('tasks:getByDateRange', start, end),
  getOverdueTasks: () => ipcRenderer.invoke('tasks:getOverdue'),

  // Projects
  getProjects: () => ipcRenderer.invoke('projects:getAll'),
  getProject: (id: string) => ipcRenderer.invoke('projects:getById', id),
  createProject: (project: any) => ipcRenderer.invoke('projects:create', project),
  updateProject: (id: string, updates: any) => ipcRenderer.invoke('projects:update', id, updates),
  deleteProject: (id: string) => ipcRenderer.invoke('projects:delete', id),

  // Plan
  getDayPlan: (date: string) => ipcRenderer.invoke('plan:getDayPlan', date),
  getWeekPlan: (weekStart: string) => ipcRenderer.invoke('plan:getWeekPlan', weekStart),
  createPlanBlock: (block: any) => ipcRenderer.invoke('plan:createBlock', block),
  updatePlanBlock: (id: string, updates: any) => ipcRenderer.invoke('plan:updateBlock', id, updates),
  deletePlanBlock: (id: string) => ipcRenderer.invoke('plan:deleteBlock', id),
  generateDayPlan: (date: string) => ipcRenderer.invoke('plan:generateDayPlan', date),
  generateWeekPlan: (weekStart: string) => ipcRenderer.invoke('plan:generateWeekPlan', weekStart),

  // AI
  parseTasks: (text: string) => ipcRenderer.invoke('ai:parseTasks', text),
  decomposeTask: (taskId: string) => ipcRenderer.invoke('ai:decompose', taskId),
  generateAISummary: (weekStart: string) => ipcRenderer.invoke('ai:generateSummary', weekStart),
  testAIConnection: () => ipcRenderer.invoke('ai:testConnection'),

  // Reports
  getWeeklyReport: (weekStart: string) => ipcRenderer.invoke('reports:getWeekly', weekStart),
  generateWeeklyReport: (weekStart: string) => ipcRenderer.invoke('reports:generateWeekly', weekStart),
  getAllReports: () => ipcRenderer.invoke('reports:getAll'),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (settings: any) => ipcRenderer.invoke('settings:update', settings),

  // Seed
  loadSeedData: () => ipcRenderer.invoke('seed:load'),
};

contextBridge.exposeInMainWorld('api', api);

export type API = typeof api;
