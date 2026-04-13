import { describe, it, expect } from 'vitest';
import { RecurrenceService } from '../main/services/recurrence-service';
import { Task } from '../shared/types';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Weekly Report',
    description: '',
    projectId: null,
    category: 'reporting',
    priority: 'high',
    status: 'done',
    estimatedMinutes: 45,
    dueDate: '2026-04-10',
    startDate: null,
    recurrenceRule: 'weekly',
    dependencyIds: [],
    expectedDeliverable: 'Weekly progress bullets',
    energyType: 'shallow',
    notes: '',
    tags: ['recurring'],
    sourceType: 'manual',
    createdAt: '2026-04-01T00:00:00Z',
    updatedAt: '2026-04-10T12:00:00Z',
    ...overrides,
  };
}

describe('RecurrenceService', () => {
  const service = new RecurrenceService();

  describe('getNextOccurrence', () => {
    it('returns next day for daily', () => {
      expect(service.getNextOccurrence('daily', '2026-04-10')).toBe('2026-04-11');
    });

    it('returns next week for weekly', () => {
      expect(service.getNextOccurrence('weekly', '2026-04-10')).toBe('2026-04-17');
    });

    it('returns two weeks for biweekly', () => {
      expect(service.getNextOccurrence('biweekly', '2026-04-10')).toBe('2026-04-24');
    });

    it('returns next month for monthly', () => {
      expect(service.getNextOccurrence('monthly', '2026-04-10')).toBe('2026-05-10');
    });

    it('handles month-end correctly', () => {
      expect(service.getNextOccurrence('monthly', '2026-01-31')).toBe('2026-02-28');
    });
  });

  describe('needsNewInstance', () => {
    it('returns true when task is done and due date has passed', () => {
      const task = makeTask({ status: 'done', dueDate: '2026-04-10' });
      expect(service.needsNewInstance(task, '2026-04-11')).toBe(true);
    });

    it('returns false when task is not done', () => {
      const task = makeTask({ status: 'planned' });
      expect(service.needsNewInstance(task, '2026-04-11')).toBe(false);
    });

    it('returns false when no recurrence rule', () => {
      const task = makeTask({ recurrenceRule: null });
      expect(service.needsNewInstance(task, '2026-04-11')).toBe(false);
    });
  });

  describe('getOccurrencesInRange', () => {
    it('returns correct weekly occurrences', () => {
      const dates = service.getOccurrencesInRange('weekly', '2026-04-06', '2026-04-06', '2026-04-27');
      expect(dates).toEqual(['2026-04-06', '2026-04-13', '2026-04-20', '2026-04-27']);
    });

    it('returns daily occurrences', () => {
      const dates = service.getOccurrencesInRange('daily', '2026-04-10', '2026-04-10', '2026-04-13');
      expect(dates).toEqual(['2026-04-10', '2026-04-11', '2026-04-12', '2026-04-13']);
    });

    it('skips dates before range start', () => {
      const dates = service.getOccurrencesInRange('weekly', '2026-04-01', '2026-04-10', '2026-04-20');
      expect(dates[0]).toBe('2026-04-15');
    });
  });

  describe('createNextInstance', () => {
    it('creates next instance with correct due date', () => {
      const task = makeTask();
      const next = service.createNextInstance(task);
      expect(next.dueDate).toBe('2026-04-17');
      expect(next.status).toBe('planned');
      expect(next.title).toBe('Weekly Report');
      expect(next.recurrenceRule).toBe('weekly');
      expect(next.sourceType).toBe('recurring');
    });

    it('preserves task properties', () => {
      const task = makeTask({ category: 'meeting', priority: 'critical' });
      const next = service.createNextInstance(task);
      expect(next.category).toBe('meeting');
      expect(next.priority).toBe('critical');
    });

    it('returns empty object for non-recurring task', () => {
      const task = makeTask({ recurrenceRule: null });
      const next = service.createNextInstance(task);
      expect(next).toEqual({});
    });
  });
});
