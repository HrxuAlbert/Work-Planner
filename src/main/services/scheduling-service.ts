import { Task, PlanBlock, PlanBlockWithTask, DayPlan, WeekPlan, AppSettings } from '../../shared/types';
import { addDays, parseISO, format, startOfWeek, isBefore, isAfter, isEqual, differenceInDays } from 'date-fns';

export class SchedulingService {
  private settings: AppSettings;

  constructor(settings: AppSettings) {
    this.settings = settings;
  }

  updateSettings(settings: AppSettings) {
    this.settings = settings;
  }

  /**
   * Score a task for scheduling priority. Higher = schedule sooner.
   */
  scoreTask(task: Task, targetDate: Date): number {
    let score = 0;

    // Overdue items get highest priority
    if (task.dueDate) {
      const due = parseISO(task.dueDate);
      const daysUntilDue = differenceInDays(due, targetDate);
      if (daysUntilDue < 0) {
        score += 1000 + Math.abs(daysUntilDue) * 50;
      } else if (daysUntilDue === 0) {
        score += 800;
      } else if (daysUntilDue <= 2) {
        score += 600;
      } else if (daysUntilDue <= 7) {
        score += 300;
      } else {
        score += Math.max(0, 200 - daysUntilDue * 5);
      }
    }

    // Priority boost
    const priorityScores = { critical: 400, high: 200, medium: 100, low: 50 };
    score += priorityScores[task.priority] || 100;

    // Prefer tasks that are already in_progress
    if (task.status === 'in_progress') score += 150;

    // Recurring tasks get a small boost to ensure they're done
    if (task.recurrenceRule) score += 50;

    // Slightly prefer shorter tasks for filling gaps
    if (task.estimatedMinutes <= 30) score += 20;

    return score;
  }

  /**
   * Generate a daily plan given available tasks and existing blocks.
   */
  generateDayPlan(
    date: string,
    availableTasks: Task[],
    existingBlocks: PlanBlockWithTask[]
  ): DayPlan {
    const targetDate = parseISO(date);
    const dayOfWeek = targetDate.getDay();

    if (!this.settings.workDays.includes(dayOfWeek)) {
      return {
        date,
        blocks: existingBlocks,
        totalMinutes: 0,
        deepMinutes: 0,
        shallowMinutes: 0,
        overloaded: false,
      };
    }

    const usedMinutes = existingBlocks.reduce((sum, b) => sum + b.allocatedMinutes, 0);
    const capacity = this.settings.dailyCapacityMinutes;
    const deepCap = this.settings.deepWorkMinutes;
    const shallowCap = this.settings.shallowWorkMinutes;

    let remainingTotal = capacity - usedMinutes;
    let usedDeep = existingBlocks.filter(b => b.task.energyType === 'deep').reduce((s, b) => s + b.allocatedMinutes, 0);
    let usedShallow = existingBlocks.filter(b => b.task.energyType === 'shallow').reduce((s, b) => s + b.allocatedMinutes, 0);

    // Filter out tasks that already have blocks on this date, or are done/cancelled
    const alreadyScheduledIds = new Set(existingBlocks.map(b => b.taskId));
    const candidateTasks = availableTasks.filter(t =>
      !alreadyScheduledIds.has(t.id) &&
      !['done', 'cancelled'].includes(t.status) &&
      (!t.startDate || !isAfter(parseISO(t.startDate), targetDate))
    );

    // Score and sort
    const scored = candidateTasks.map(t => ({ task: t, score: this.scoreTask(t, targetDate) }));
    scored.sort((a, b) => b.score - a.score);

    const newBlocks: PlanBlockWithTask[] = [...existingBlocks];
    let order = existingBlocks.length;

    for (const { task } of scored) {
      if (remainingTotal <= 0) break;

      const isDeep = task.energyType === 'deep';
      const energyRemaining = isDeep ? (deepCap - usedDeep) : (shallowCap - usedShallow);
      if (energyRemaining <= 0) continue;

      const allocated = Math.min(task.estimatedMinutes, remainingTotal, energyRemaining);
      if (allocated < 15) continue;

      const block: PlanBlockWithTask = {
        id: `gen-${date}-${task.id}`,
        taskId: task.id,
        date,
        order: order++,
        allocatedMinutes: allocated,
        completed: false,
        createdAt: new Date().toISOString(),
        task,
      };

      newBlocks.push(block);
      remainingTotal -= allocated;
      if (isDeep) usedDeep += allocated;
      else usedShallow += allocated;
    }

    const totalMinutes = newBlocks.reduce((s, b) => s + b.allocatedMinutes, 0);
    const deepMinutes = newBlocks.filter(b => b.task.energyType === 'deep').reduce((s, b) => s + b.allocatedMinutes, 0);
    const shallowMinutes = newBlocks.filter(b => b.task.energyType === 'shallow').reduce((s, b) => s + b.allocatedMinutes, 0);

    return {
      date,
      blocks: newBlocks,
      totalMinutes,
      deepMinutes,
      shallowMinutes,
      overloaded: totalMinutes > capacity,
    };
  }

  /**
   * Generate a week plan starting from the given Monday.
   */
  generateWeekPlan(
    weekStart: string,
    allTasks: Task[],
    existingBlocksByDate: Map<string, PlanBlockWithTask[]>
  ): WeekPlan {
    const start = parseISO(weekStart);
    const days: DayPlan[] = [];

    const scheduledThisWeek = new Set<string>();

    for (let i = 0; i < 7; i++) {
      const dayDate = format(addDays(start, i), 'yyyy-MM-dd');
      const existingBlocks = existingBlocksByDate.get(dayDate) || [];

      existingBlocks.forEach(b => scheduledThisWeek.add(b.taskId));

      // For week planning, filter out already scheduled tasks
      const available = allTasks.filter(t => !scheduledThisWeek.has(t.id));
      const dayPlan = this.generateDayPlan(dayDate, available, existingBlocks);

      dayPlan.blocks.forEach(b => scheduledThisWeek.add(b.taskId));
      days.push(dayPlan);
    }

    return {
      weekStart,
      weekEnd: format(addDays(start, 6), 'yyyy-MM-dd'),
      days,
    };
  }
}
