import Database from 'better-sqlite3';
import { v4 as uuid } from 'uuid';
import { format, addDays } from 'date-fns';

export function loadSeedData(db: Database.Database) {
  const existingProjects = db.prepare('SELECT COUNT(*) as count FROM projects').get() as any;
  if (existingProjects.count > 0) return;

  const now = new Date().toISOString();
  const today = format(new Date(), 'yyyy-MM-dd');

  // Projects
  const projects = [
    { id: uuid(), name: 'PhD Thesis', description: 'Main doctoral research and writing', status: 'active', targetDeadline: format(addDays(new Date(), 180), 'yyyy-MM-dd'), reportingCadence: 'weekly', color: '#4A6FA5' },
    { id: uuid(), name: 'Paper A - NeurIPS', description: 'NeurIPS submission on transformer efficiency', status: 'active', targetDeadline: format(addDays(new Date(), 30), 'yyyy-MM-dd'), reportingCadence: 'weekly', color: '#27AE60' },
    { id: uuid(), name: 'Paper B - ACL', description: 'ACL submission on multilingual models', status: 'active', targetDeadline: format(addDays(new Date(), 60), 'yyyy-MM-dd'), reportingCadence: 'weekly', color: '#E67E22' },
    { id: uuid(), name: 'Collaboration - Prof. Chen', description: 'Joint work on knowledge distillation', status: 'active', targetDeadline: null, reportingCadence: 'biweekly', color: '#8E44AD' },
    { id: uuid(), name: 'Admin & Personal', description: 'Administrative tasks and personal items', status: 'active', targetDeadline: null, reportingCadence: null, color: '#7F8C8D' },
  ];

  const insertProject = db.prepare(`
    INSERT INTO projects (id, name, description, status, targetDeadline, reportingCadence, color, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of projects) {
    insertProject.run(p.id, p.name, p.description, p.status, p.targetDeadline, p.reportingCadence, p.color, now, now);
  }

  // Tasks
  const tasks = [
    // Paper A tasks
    { title: 'Finish results subsection', projectId: projects[1].id, category: 'writing', priority: 'high', status: 'in_progress', estimatedMinutes: 120, dueDate: format(addDays(new Date(), 3), 'yyyy-MM-dd'), expectedDeliverable: 'Draft results paragraphs with tables', energyType: 'deep', tags: '["writing","paper"]' },
    { title: 'Revise experiment Figure 3', projectId: projects[1].id, category: 'research', priority: 'high', status: 'planned', estimatedMinutes: 90, dueDate: format(addDays(new Date(), 4), 'yyyy-MM-dd'), expectedDeliverable: 'Updated figure file (PDF/PNG)', energyType: 'deep', tags: '["figures","revision"]' },
    { title: 'Polish rebuttal paragraph', projectId: projects[1].id, category: 'writing', priority: 'medium', status: 'planned', estimatedMinutes: 60, dueDate: format(addDays(new Date(), 5), 'yyyy-MM-dd'), expectedDeliverable: 'Polished rebuttal text', energyType: 'deep', tags: '["rebuttal"]' },
    { title: 'Check code experiment results', projectId: projects[1].id, category: 'coding', priority: 'high', status: 'planned', estimatedMinutes: 90, dueDate: format(addDays(new Date(), 2), 'yyyy-MM-dd'), expectedDeliverable: 'Verified result tables', energyType: 'deep', tags: '["code","experiments"]' },
    { title: 'Prepare submission package', projectId: projects[1].id, category: 'admin', priority: 'critical', status: 'planned', estimatedMinutes: 60, dueDate: format(addDays(new Date(), 7), 'yyyy-MM-dd'), expectedDeliverable: 'Complete submission files (PDF, supplementary)', energyType: 'shallow', tags: '["submission"]' },

    // Paper B tasks
    { title: 'Read 2 related papers', projectId: projects[2].id, category: 'reading', priority: 'medium', status: 'planned', estimatedMinutes: 120, dueDate: format(addDays(new Date(), 5), 'yyyy-MM-dd'), expectedDeliverable: 'Reading notes with key points', energyType: 'deep', tags: '["reading","literature"]' },
    { title: 'Draft methodology section', projectId: projects[2].id, category: 'writing', priority: 'medium', status: 'inbox', estimatedMinutes: 180, dueDate: format(addDays(new Date(), 14), 'yyyy-MM-dd'), expectedDeliverable: 'Draft methodology paragraphs', energyType: 'deep', tags: '["writing","methodology"]' },
    { title: 'Run baseline experiments', projectId: projects[2].id, category: 'coding', priority: 'medium', status: 'inbox', estimatedMinutes: 240, dueDate: format(addDays(new Date(), 10), 'yyyy-MM-dd'), expectedDeliverable: 'Baseline result tables and logs', energyType: 'deep', tags: '["experiments","baseline"]' },

    // Collaboration tasks
    { title: 'Send collaborator update email', projectId: projects[3].id, category: 'collaboration', priority: 'medium', status: 'planned', estimatedMinutes: 30, dueDate: format(addDays(new Date(), 1), 'yyyy-MM-dd'), expectedDeliverable: 'Email sent with progress summary', energyType: 'shallow', tags: '["email","update"]' },
    { title: 'Review shared draft', projectId: projects[3].id, category: 'review', priority: 'medium', status: 'inbox', estimatedMinutes: 90, dueDate: format(addDays(new Date(), 6), 'yyyy-MM-dd'), expectedDeliverable: 'Annotated draft with comments', energyType: 'deep', tags: '["review","collaboration"]' },

    // Recurring tasks
    { title: 'Weekly supervisor progress report', projectId: projects[0].id, category: 'reporting', priority: 'high', status: 'planned', estimatedMinutes: 45, dueDate: format(addDays(new Date(), (5 - new Date().getDay() + 7) % 7 || 7), 'yyyy-MM-dd'), expectedDeliverable: 'Weekly progress bullets for supervisor', energyType: 'shallow', tags: '["recurring","reporting"]', recurrenceRule: 'weekly' },
    { title: 'Prepare lab meeting slides', projectId: projects[0].id, category: 'meeting', priority: 'high', status: 'planned', estimatedMinutes: 60, dueDate: format(addDays(new Date(), (5 - new Date().getDay() + 7) % 7 || 7), 'yyyy-MM-dd'), expectedDeliverable: '3-5 slides on weekly progress', energyType: 'shallow', tags: '["recurring","meeting","slides"]', recurrenceRule: 'weekly' },
    { title: 'Monday plan review', projectId: null, category: 'admin', priority: 'medium', status: 'planned', estimatedMinutes: 20, dueDate: format(addDays(new Date(), (1 - new Date().getDay() + 7) % 7 || 7), 'yyyy-MM-dd'), expectedDeliverable: 'Updated weekly priorities list', energyType: 'shallow', tags: '["recurring","planning"]', recurrenceRule: 'weekly' },

    // Admin/personal tasks
    { title: 'Organize reference library', projectId: projects[4].id, category: 'admin', priority: 'low', status: 'inbox', estimatedMinutes: 45, dueDate: null, expectedDeliverable: 'Organized Zotero library', energyType: 'shallow', tags: '["admin","references"]' },
    { title: 'Update CV with recent publications', projectId: projects[4].id, category: 'personal', priority: 'low', status: 'inbox', estimatedMinutes: 30, dueDate: format(addDays(new Date(), 14), 'yyyy-MM-dd'), expectedDeliverable: 'Updated CV (PDF)', energyType: 'shallow', tags: '["cv","personal"]' },

    // An overdue task for demo
    { title: 'Write summary for supervisor', projectId: projects[0].id, category: 'writing', priority: 'high', status: 'planned', estimatedMinutes: 45, dueDate: format(addDays(new Date(), -1), 'yyyy-MM-dd'), expectedDeliverable: 'One-page summary document', energyType: 'deep', tags: '["writing","overdue"]' },
  ];

  const insertTask = db.prepare(`
    INSERT INTO tasks (id, title, description, projectId, category, priority, status, estimatedMinutes, dueDate, startDate, recurrenceRule, dependencyIds, expectedDeliverable, energyType, notes, tags, sourceType, createdAt, updatedAt)
    VALUES (?, ?, '', ?, ?, ?, ?, ?, ?, NULL, ?, '[]', ?, ?, '', ?, 'manual', ?, ?)
  `);

  for (const t of tasks) {
    insertTask.run(
      uuid(), t.title, t.projectId, t.category, t.priority, t.status,
      t.estimatedMinutes, t.dueDate || null, (t as any).recurrenceRule || null,
      t.expectedDeliverable, t.energyType, t.tags || '[]', now, now
    );
  }
}
