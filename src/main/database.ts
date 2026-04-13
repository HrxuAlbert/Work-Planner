import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'path';
import fs from 'fs';

let db: Database.Database;

export function initDatabase(): Database.Database {
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'work-planner.db');

  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
  }

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  createTables(db);
  return db;
}

function createTables(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'active',
      targetDeadline TEXT,
      reportingCadence TEXT,
      color TEXT DEFAULT '#4A6FA5',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      projectId TEXT,
      category TEXT DEFAULT 'research',
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'inbox',
      estimatedMinutes INTEGER DEFAULT 60,
      dueDate TEXT,
      startDate TEXT,
      recurrenceRule TEXT,
      dependencyIds TEXT DEFAULT '[]',
      expectedDeliverable TEXT DEFAULT '',
      energyType TEXT DEFAULT 'deep',
      notes TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      sourceType TEXT DEFAULT 'manual',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS plan_blocks (
      id TEXT PRIMARY KEY,
      taskId TEXT NOT NULL,
      date TEXT NOT NULL,
      "order" INTEGER DEFAULT 0,
      allocatedMinutes INTEGER DEFAULT 60,
      completed INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS weekly_reports (
      id TEXT PRIMARY KEY,
      weekStart TEXT NOT NULL,
      weekEnd TEXT NOT NULL,
      completedSummary TEXT DEFAULT '',
      inProgressSummary TEXT DEFAULT '',
      risksSummary TEXT DEFAULT '',
      nextWeekSummary TEXT DEFAULT '',
      rawContent TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_dueDate ON tasks(dueDate);
    CREATE INDEX IF NOT EXISTS idx_tasks_projectId ON tasks(projectId);
    CREATE INDEX IF NOT EXISTS idx_plan_blocks_date ON plan_blocks(date);
    CREATE INDEX IF NOT EXISTS idx_plan_blocks_taskId ON plan_blocks(taskId);
  `);
}

export function getDb(): Database.Database {
  return db;
}
