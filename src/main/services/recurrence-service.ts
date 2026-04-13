import { Task, RecurrenceFrequency } from '../../shared/types';
import { addDays, addWeeks, addMonths, parseISO, format, isBefore, isEqual, startOfDay } from 'date-fns';

export class RecurrenceService {
  /**
   * Given a task with a recurrence rule, determine the next occurrence date
   * after the given reference date.
   */
  getNextOccurrence(rule: RecurrenceFrequency, fromDate: string): string {
    const from = parseISO(fromDate);
    switch (rule) {
      case 'daily':
        return format(addDays(from, 1), 'yyyy-MM-dd');
      case 'weekly':
        return format(addWeeks(from, 1), 'yyyy-MM-dd');
      case 'biweekly':
        return format(addWeeks(from, 2), 'yyyy-MM-dd');
      case 'monthly':
        return format(addMonths(from, 1), 'yyyy-MM-dd');
      default:
        return format(addWeeks(from, 1), 'yyyy-MM-dd');
    }
  }

  /**
   * Check if a recurring task needs a new instance generated for the given date.
   * Returns true if the task's due date is on or before the check date.
   */
  needsNewInstance(task: Task, checkDate: string): boolean {
    if (!task.recurrenceRule || !task.dueDate) return false;
    if (task.status !== 'done') return false;

    const due = startOfDay(parseISO(task.dueDate));
    const check = startOfDay(parseISO(checkDate));
    return isBefore(due, check) || isEqual(due, check);
  }

  /**
   * Generate all recurring task dates within a date range.
   */
  getOccurrencesInRange(
    rule: RecurrenceFrequency,
    startDate: string,
    rangeStart: string,
    rangeEnd: string
  ): string[] {
    const dates: string[] = [];
    let current = parseISO(startDate);
    const end = parseISO(rangeEnd);
    const start = parseISO(rangeStart);

    while (isBefore(current, start)) {
      current = parseISO(this.getNextOccurrence(rule, format(current, 'yyyy-MM-dd')));
    }

    while (isBefore(current, end) || isEqual(current, end)) {
      dates.push(format(current, 'yyyy-MM-dd'));
      current = parseISO(this.getNextOccurrence(rule, format(current, 'yyyy-MM-dd')));
    }

    return dates;
  }

  /**
   * Create a new recurring task instance from a template task.
   */
  createNextInstance(task: Task): Partial<Task> {
    if (!task.recurrenceRule || !task.dueDate) return {};

    const nextDue = this.getNextOccurrence(
      task.recurrenceRule as RecurrenceFrequency,
      task.dueDate
    );

    return {
      title: task.title,
      description: task.description,
      projectId: task.projectId,
      category: task.category,
      priority: task.priority,
      status: 'planned',
      estimatedMinutes: task.estimatedMinutes,
      dueDate: nextDue,
      recurrenceRule: task.recurrenceRule,
      expectedDeliverable: task.expectedDeliverable,
      energyType: task.energyType,
      notes: task.notes,
      tags: task.tags,
      sourceType: 'recurring',
    };
  }
}
