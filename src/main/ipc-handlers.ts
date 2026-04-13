import { ipcMain } from 'electron';
import Database from 'better-sqlite3';
import { v4 as uuid } from 'uuid';
import { format, startOfWeek, addDays, parseISO } from 'date-fns';
import {
  Task, Project, PlanBlock, PlanBlockWithTask, AppSettings,
  DEFAULT_SETTINGS, WeeklyReport
} from '../shared/types';
import { AIService } from './services/ai-service';
import { SchedulingService } from './services/scheduling-service';
import { RecurrenceService } from './services/recurrence-service';
import { ReportService } from './services/report-service';
import { loadSeedData } from './services/seed-data';

export function registerIPCHandlers(db: Database.Database) {
  const settings = loadSettings(db);
  const aiService = new AIService(settings);
  const schedulingService = new SchedulingService(settings);
  const recurrenceService = new RecurrenceService();
  const reportService = new ReportService(db, aiService);

  // ─── Tasks ───────────────────────────────────────
  ipcMain.handle('tasks:getAll', () => {
    const rows = db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC').all() as any[];
    return rows.map(deserializeTask);
  });

  ipcMain.handle('tasks:getById', (_e, id: string) => {
    const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
    return row ? deserializeTask(row) : null;
  });

  ipcMain.handle('tasks:create', (_e, task: any) => {
    const now = new Date().toISOString();
    const id = uuid();
    db.prepare(`
      INSERT INTO tasks (id, title, description, projectId, category, priority, status,
        estimatedMinutes, dueDate, startDate, recurrenceRule, dependencyIds,
        expectedDeliverable, energyType, notes, tags, sourceType, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, task.title, task.description || '', task.projectId || null,
      task.category || 'research', task.priority || 'medium', task.status || 'inbox',
      task.estimatedMinutes || 60, task.dueDate || null, task.startDate || null,
      task.recurrenceRule || null, JSON.stringify(task.dependencyIds || []),
      task.expectedDeliverable || '', task.energyType || 'deep',
      task.notes || '', JSON.stringify(task.tags || []),
      task.sourceType || 'manual', now, now
    );
    return deserializeTask(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any);
  });

  ipcMain.handle('tasks:update', (_e, id: string, updates: any) => {
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
    if (!existing) throw new Error(`Task ${id} not found`);

    const now = new Date().toISOString();
    const merged = { ...existing, ...updates, updatedAt: now };
    if (updates.dependencyIds) merged.dependencyIds = JSON.stringify(updates.dependencyIds);
    if (updates.tags) merged.tags = JSON.stringify(updates.tags);

    db.prepare(`
      UPDATE tasks SET title=?, description=?, projectId=?, category=?, priority=?,
        status=?, estimatedMinutes=?, dueDate=?, startDate=?, recurrenceRule=?,
        dependencyIds=?, expectedDeliverable=?, energyType=?, notes=?, tags=?,
        sourceType=?, updatedAt=?
      WHERE id=?
    `).run(
      merged.title, merged.description, merged.projectId, merged.category,
      merged.priority, merged.status, merged.estimatedMinutes, merged.dueDate,
      merged.startDate, merged.recurrenceRule, merged.dependencyIds,
      merged.expectedDeliverable, merged.energyType, merged.notes, merged.tags,
      merged.sourceType, now, id
    );

    // Handle recurrence: if task is marked done and has recurrence rule
    if (updates.status === 'done' && merged.recurrenceRule && merged.dueDate) {
      const task = deserializeTask(merged);
      const nextInstance = recurrenceService.createNextInstance(task);
      if (nextInstance.title) {
        const nextId = uuid();
        db.prepare(`
          INSERT INTO tasks (id, title, description, projectId, category, priority, status,
            estimatedMinutes, dueDate, startDate, recurrenceRule, dependencyIds,
            expectedDeliverable, energyType, notes, tags, sourceType, createdAt, updatedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, '[]', ?, ?, '', ?, ?, ?, ?)
        `).run(
          nextId, nextInstance.title, nextInstance.description || '',
          nextInstance.projectId || null, nextInstance.category || 'research',
          nextInstance.priority || 'medium', 'planned',
          nextInstance.estimatedMinutes || 60, nextInstance.dueDate || null,
          nextInstance.recurrenceRule || null,
          nextInstance.expectedDeliverable || '', nextInstance.energyType || 'deep',
          JSON.stringify(nextInstance.tags || []), 'recurring', now, now
        );
      }
    }

    return deserializeTask(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any);
  });

  ipcMain.handle('tasks:delete', (_e, id: string) => {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  });

  ipcMain.handle('tasks:getByProject', (_e, projectId: string) => {
    const rows = db.prepare('SELECT * FROM tasks WHERE projectId = ? ORDER BY createdAt DESC').all(projectId) as any[];
    return rows.map(deserializeTask);
  });

  ipcMain.handle('tasks:getByStatus', (_e, status: string) => {
    const rows = db.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY createdAt DESC').all(status) as any[];
    return rows.map(deserializeTask);
  });

  ipcMain.handle('tasks:getByDateRange', (_e, start: string, end: string) => {
    const rows = db.prepare('SELECT * FROM tasks WHERE dueDate >= ? AND dueDate <= ? ORDER BY dueDate ASC').all(start, end) as any[];
    return rows.map(deserializeTask);
  });

  ipcMain.handle('tasks:getOverdue', () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const rows = db.prepare(`
      SELECT * FROM tasks
      WHERE dueDate < ? AND status NOT IN ('done', 'cancelled')
      ORDER BY dueDate ASC
    `).all(today) as any[];
    return rows.map(deserializeTask);
  });

  // ─── Projects ────────────────────────────────────
  ipcMain.handle('projects:getAll', () => {
    return db.prepare('SELECT * FROM projects ORDER BY createdAt DESC').all() as Project[];
  });

  ipcMain.handle('projects:getById', (_e, id: string) => {
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Project | null;
  });

  ipcMain.handle('projects:create', (_e, project: any) => {
    const now = new Date().toISOString();
    const id = uuid();
    db.prepare(`
      INSERT INTO projects (id, name, description, status, targetDeadline, reportingCadence, color, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, project.name, project.description || '', project.status || 'active',
      project.targetDeadline || null, project.reportingCadence || null,
      project.color || '#4A6FA5', now, now);
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Project;
  });

  ipcMain.handle('projects:update', (_e, id: string, updates: any) => {
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
    if (!existing) throw new Error(`Project ${id} not found`);
    const now = new Date().toISOString();
    const merged = { ...existing, ...updates, updatedAt: now };
    db.prepare(`
      UPDATE projects SET name=?, description=?, status=?, targetDeadline=?,
        reportingCadence=?, color=?, updatedAt=?
      WHERE id=?
    `).run(merged.name, merged.description, merged.status, merged.targetDeadline,
      merged.reportingCadence, merged.color, now, id);
    return db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as Project;
  });

  ipcMain.handle('projects:delete', (_e, id: string) => {
    db.prepare('UPDATE tasks SET projectId = NULL WHERE projectId = ?').run(id);
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  });

  // ─── Plan Blocks ─────────────────────────────────
  ipcMain.handle('plan:getDayPlan', (_e, date: string) => {
    return getPlanBlocksForDate(db, date);
  });

  ipcMain.handle('plan:getWeekPlan', (_e, weekStart: string) => {
    const blocks: PlanBlockWithTask[] = [];
    for (let i = 0; i < 7; i++) {
      const d = format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd');
      blocks.push(...getPlanBlocksForDate(db, d));
    }
    return blocks;
  });

  ipcMain.handle('plan:createBlock', (_e, block: any) => {
    const now = new Date().toISOString();
    const id = uuid();
    db.prepare(`
      INSERT INTO plan_blocks (id, taskId, date, "order", allocatedMinutes, completed, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, block.taskId, block.date, block.order || 0, block.allocatedMinutes || 60, block.completed ? 1 : 0, now);
    return db.prepare('SELECT * FROM plan_blocks WHERE id = ?').get(id) as PlanBlock;
  });

  ipcMain.handle('plan:updateBlock', (_e, id: string, updates: any) => {
    const existing = db.prepare('SELECT * FROM plan_blocks WHERE id = ?').get(id) as any;
    if (!existing) throw new Error(`PlanBlock ${id} not found`);
    const merged = { ...existing, ...updates };
    db.prepare(`
      UPDATE plan_blocks SET taskId=?, date=?, "order"=?, allocatedMinutes=?, completed=?
      WHERE id=?
    `).run(merged.taskId, merged.date, merged.order, merged.allocatedMinutes,
      merged.completed ? 1 : 0, id);
    return db.prepare('SELECT * FROM plan_blocks WHERE id = ?').get(id) as PlanBlock;
  });

  ipcMain.handle('plan:deleteBlock', (_e, id: string) => {
    db.prepare('DELETE FROM plan_blocks WHERE id = ?').run(id);
  });

  ipcMain.handle('plan:generateDayPlan', (_e, date: string) => {
    const allTasks = (db.prepare(`
      SELECT * FROM tasks WHERE status NOT IN ('done', 'cancelled') ORDER BY createdAt
    `).all() as any[]).map(deserializeTask);
    const existingBlocks = getPlanBlocksForDate(db, date);

    const dayPlan = schedulingService.generateDayPlan(date, allTasks, existingBlocks);

    // Persist new generated blocks
    const insertBlock = db.prepare(`
      INSERT OR IGNORE INTO plan_blocks (id, taskId, date, "order", allocatedMinutes, completed, createdAt)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `);
    const now = new Date().toISOString();

    for (const block of dayPlan.blocks) {
      if (block.id.startsWith('gen-')) {
        const realId = uuid();
        insertBlock.run(realId, block.taskId, block.date, block.order, block.allocatedMinutes, now);
        block.id = realId;
      }
    }

    return dayPlan;
  });

  ipcMain.handle('plan:generateWeekPlan', (_e, weekStart: string) => {
    const allTasks = (db.prepare(`
      SELECT * FROM tasks WHERE status NOT IN ('done', 'cancelled') ORDER BY createdAt
    `).all() as any[]).map(deserializeTask);

    const existingByDate = new Map<string, PlanBlockWithTask[]>();
    for (let i = 0; i < 7; i++) {
      const d = format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd');
      existingByDate.set(d, getPlanBlocksForDate(db, d));
    }

    const weekPlan = schedulingService.generateWeekPlan(weekStart, allTasks, existingByDate);

    // Persist
    const insertBlock = db.prepare(`
      INSERT OR IGNORE INTO plan_blocks (id, taskId, date, "order", allocatedMinutes, completed, createdAt)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `);
    const now = new Date().toISOString();

    for (const day of weekPlan.days) {
      for (const block of day.blocks) {
        if (block.id.startsWith('gen-')) {
          const realId = uuid();
          insertBlock.run(realId, block.taskId, block.date, block.order, block.allocatedMinutes, now);
          block.id = realId;
        }
      }
    }

    return weekPlan;
  });

  // ─── AI ──────────────────────────────────────────
  ipcMain.handle('ai:parseTasks', async (_e, text: string) => {
    return aiService.parseTasks(text);
  });

  ipcMain.handle('ai:decompose', async (_e, taskId: string) => {
    const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as any;
    if (!row) throw new Error(`Task ${taskId} not found`);
    const task = deserializeTask(row);
    return aiService.decompose(task.title, task.description);
  });

  ipcMain.handle('ai:generateSummary', async (_e, weekStart: string) => {
    const weekEnd = format(addDays(parseISO(weekStart), 6), 'yyyy-MM-dd');
    const completed = (db.prepare(`
      SELECT title FROM tasks WHERE status = 'done' AND updatedAt >= ? AND updatedAt <= ?
    `).all(weekStart, weekEnd + 'T23:59:59') as any[]).map(r => r.title);
    const inProgress = (db.prepare(`
      SELECT title FROM tasks WHERE status = 'in_progress'
    `).all() as any[]).map(r => r.title);
    const upcoming = (db.prepare(`
      SELECT title FROM tasks WHERE status IN ('planned','inbox') AND dueDate IS NOT NULL ORDER BY dueDate LIMIT 10
    `).all() as any[]).map(r => r.title);

    return aiService.generateWeeklySummary(completed, inProgress, upcoming);
  });

  ipcMain.handle('ai:testConnection', async () => {
    return aiService.testConnection();
  });

  // ─── Reports ─────────────────────────────────────
  ipcMain.handle('reports:getWeekly', (_e, weekStart: string) => {
    return reportService.getWeeklyReport(weekStart);
  });

  ipcMain.handle('reports:generateWeekly', async (_e, weekStart: string) => {
    return reportService.generateWeeklyReport(weekStart);
  });

  ipcMain.handle('reports:getAll', () => {
    return reportService.getAllReports();
  });

  // ─── Settings ────────────────────────────────────
  ipcMain.handle('settings:get', () => {
    return loadSettings(db);
  });

  ipcMain.handle('settings:update', (_e, updates: Partial<AppSettings>) => {
    const current = loadSettings(db);
    const merged = { ...current, ...updates };

    const upsert = db.prepare(`
      INSERT INTO settings (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);

    for (const [key, value] of Object.entries(merged)) {
      if (key === 'envKeyDetected') continue;
      upsert.run(key, JSON.stringify(value));
    }

    const newSettings = loadSettings(db);
    aiService.updateSettings(newSettings);
    schedulingService.updateSettings(newSettings);
    return newSettings;
  });

  // ─── Seed ────────────────────────────────────────
  ipcMain.handle('seed:load', () => {
    loadSeedData(db);
  });
}

// ─── Helpers ─────────────────────────────────────

function deserializeTask(row: any): Task {
  return {
    ...row,
    dependencyIds: safeJsonParse(row.dependencyIds, []),
    tags: safeJsonParse(row.tags, []),
  };
}

function safeJsonParse(val: string, fallback: any): any {
  try {
    return typeof val === 'string' ? JSON.parse(val) : val;
  } catch {
    return fallback;
  }
}

function loadSettings(db: Database.Database): AppSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const stored: Record<string, any> = {};

  for (const row of rows) {
    try {
      stored[row.key] = JSON.parse(row.value);
    } catch {
      stored[row.key] = row.value;
    }
  }

  const envKey = process.env.OPENAI_API_KEY || '';

  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    envKeyDetected: !!envKey,
    openaiApiKey: stored.openaiApiKey || envKey,
  };
}

function getPlanBlocksForDate(db: Database.Database, date: string): PlanBlockWithTask[] {
  const rows = db.prepare(`
    SELECT pb.*, t.title as taskTitle, t.description as taskDescription,
      t.projectId, t.category, t.priority, t.status as taskStatus,
      t.estimatedMinutes, t.dueDate, t.startDate, t.recurrenceRule,
      t.dependencyIds, t.expectedDeliverable, t.energyType, t.notes,
      t.tags, t.sourceType, t.createdAt as taskCreatedAt, t.updatedAt as taskUpdatedAt
    FROM plan_blocks pb
    JOIN tasks t ON pb.taskId = t.id
    WHERE pb.date = ?
    ORDER BY pb."order" ASC
  `).all(date) as any[];

  return rows.map(r => ({
    id: r.id,
    taskId: r.taskId,
    date: r.date,
    order: r.order,
    allocatedMinutes: r.allocatedMinutes,
    completed: !!r.completed,
    createdAt: r.createdAt,
    task: {
      id: r.taskId,
      title: r.taskTitle,
      description: r.taskDescription,
      projectId: r.projectId,
      category: r.category,
      priority: r.priority,
      status: r.taskStatus,
      estimatedMinutes: r.estimatedMinutes,
      dueDate: r.dueDate,
      startDate: r.startDate,
      recurrenceRule: r.recurrenceRule,
      dependencyIds: safeJsonParse(r.dependencyIds, []),
      expectedDeliverable: r.expectedDeliverable,
      energyType: r.energyType,
      notes: r.notes,
      tags: safeJsonParse(r.tags, []),
      sourceType: r.sourceType,
      createdAt: r.taskCreatedAt,
      updatedAt: r.taskUpdatedAt,
    },
  }));
}
