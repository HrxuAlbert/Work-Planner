import Database from 'better-sqlite3';
import { Task, WeeklyReport } from '../../shared/types';
import { v4 as uuid } from 'uuid';
import { parseISO, format, addDays, startOfWeek, endOfWeek } from 'date-fns';
import { AIService } from './ai-service';

export class ReportService {
  private db: Database.Database;
  private aiService: AIService;

  constructor(db: Database.Database, aiService: AIService) {
    this.db = db;
    this.aiService = aiService;
  }

  getWeeklyReport(weekStart: string): WeeklyReport | null {
    const row = this.db.prepare(
      'SELECT * FROM weekly_reports WHERE weekStart = ?'
    ).get(weekStart) as any;
    return row || null;
  }

  getAllReports(): WeeklyReport[] {
    return this.db.prepare(
      'SELECT * FROM weekly_reports ORDER BY weekStart DESC'
    ).all() as WeeklyReport[];
  }

  async generateWeeklyReport(weekStart: string): Promise<WeeklyReport> {
    const weekEnd = format(addDays(parseISO(weekStart), 6), 'yyyy-MM-dd');

    // Gather tasks completed this week
    const completedTasks = this.db.prepare(`
      SELECT * FROM tasks
      WHERE status = 'done'
      AND updatedAt >= ? AND updatedAt <= ?
    `).all(weekStart, weekEnd + 'T23:59:59') as Task[];

    // In-progress tasks
    const inProgressTasks = this.db.prepare(`
      SELECT * FROM tasks
      WHERE status = 'in_progress'
    `).all() as Task[];

    // Upcoming tasks (due next week)
    const nextWeekStart = format(addDays(parseISO(weekStart), 7), 'yyyy-MM-dd');
    const nextWeekEnd = format(addDays(parseISO(weekStart), 13), 'yyyy-MM-dd');
    const upcomingTasks = this.db.prepare(`
      SELECT * FROM tasks
      WHERE status IN ('planned', 'inbox')
      AND dueDate >= ? AND dueDate <= ?
    `).all(nextWeekStart, nextWeekEnd) as Task[];

    const completedTitles = completedTasks.map(t => t.title);
    const inProgressTitles = inProgressTasks.map(t => t.title);
    const upcomingTitles = upcomingTasks.map(t => t.title);

    const rawContent = await this.aiService.generateWeeklySummary(
      completedTitles,
      inProgressTitles,
      upcomingTitles
    );

    const sections = this.parseSummary(rawContent, completedTitles, inProgressTitles, upcomingTitles);

    const existing = this.getWeeklyReport(weekStart);
    const now = new Date().toISOString();

    if (existing) {
      this.db.prepare(`
        UPDATE weekly_reports SET
          completedSummary = ?, inProgressSummary = ?, risksSummary = ?,
          nextWeekSummary = ?, rawContent = ?, updatedAt = ?
        WHERE id = ?
      `).run(
        sections.completed, sections.inProgress, sections.risks,
        sections.nextWeek, rawContent, now, existing.id
      );
      return { ...existing, ...sections, rawContent, updatedAt: now };
    }

    const report: WeeklyReport = {
      id: uuid(),
      weekStart,
      weekEnd,
      completedSummary: sections.completed,
      inProgressSummary: sections.inProgress,
      risksSummary: sections.risks,
      nextWeekSummary: sections.nextWeek,
      rawContent,
      createdAt: now,
      updatedAt: now,
    };

    this.db.prepare(`
      INSERT INTO weekly_reports (id, weekStart, weekEnd, completedSummary, inProgressSummary, risksSummary, nextWeekSummary, rawContent, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      report.id, report.weekStart, report.weekEnd,
      report.completedSummary, report.inProgressSummary,
      report.risksSummary, report.nextWeekSummary,
      report.rawContent, report.createdAt, report.updatedAt
    );

    return report;
  }

  private parseSummary(
    raw: string,
    completed: string[],
    inProgress: string[],
    upcoming: string[]
  ) {
    // Try to parse AI markdown output, fall back to simple list
    const completedSection = completed.map(t => `- ${t}`).join('\n') || '- None';
    const inProgressSection = inProgress.map(t => `- ${t}`).join('\n') || '- None';
    const risksSection = '- (Review and add manually)';
    const nextWeekSection = upcoming.map(t => `- ${t}`).join('\n') || '- (Plan pending)';

    return {
      completed: completedSection,
      inProgress: inProgressSection,
      risks: risksSection,
      nextWeek: nextWeekSection,
    };
  }
}
