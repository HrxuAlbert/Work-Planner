import { describe, it, expect, beforeEach } from 'vitest';
import { SchedulingService } from '../main/services/scheduling-service';
import { Task, AppSettings, DEFAULT_SETTINGS, PlanBlockWithTask } from '../shared/types';
import { format, addDays } from 'date-fns';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: `task-${Math.random().toString(36).slice(2)}`,
    title: 'Test Task',
    description: '',
    projectId: null,
    category: 'research',
    priority: 'medium',
    status: 'planned',
    estimatedMinutes: 60,
    dueDate: null,
    startDate: null,
    recurrenceRule: null,
    dependencyIds: [],
    expectedDeliverable: '',
    energyType: 'deep',
    notes: '',
    tags: [],
    sourceType: 'manual',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('SchedulingService', () => {
  let service: SchedulingService;
  const today = format(new Date(), 'yyyy-MM-dd');

  beforeEach(() => {
    service = new SchedulingService(DEFAULT_SETTINGS);
  });

  describe('scoreTask', () => {
    it('scores overdue tasks highest', () => {
      const overdue = makeTask({ dueDate: format(addDays(new Date(), -2), 'yyyy-MM-dd') });
      const future = makeTask({ dueDate: format(addDays(new Date(), 5), 'yyyy-MM-dd') });
      const targetDate = new Date();

      expect(service.scoreTask(overdue, targetDate)).toBeGreaterThan(
        service.scoreTask(future, targetDate)
      );
    });

    it('scores critical priority higher than low', () => {
      const critical = makeTask({ priority: 'critical' });
      const low = makeTask({ priority: 'low' });
      const targetDate = new Date();

      expect(service.scoreTask(critical, targetDate)).toBeGreaterThan(
        service.scoreTask(low, targetDate)
      );
    });

    it('scores tasks due today very high', () => {
      const dueToday = makeTask({ dueDate: today });
      const dueLater = makeTask({ dueDate: format(addDays(new Date(), 10), 'yyyy-MM-dd') });
      const targetDate = new Date();

      expect(service.scoreTask(dueToday, targetDate)).toBeGreaterThan(
        service.scoreTask(dueLater, targetDate)
      );
    });

    it('gives bonus to in_progress tasks', () => {
      const inProgress = makeTask({ status: 'in_progress' });
      const planned = makeTask({ status: 'planned' });
      const targetDate = new Date();

      expect(service.scoreTask(inProgress, targetDate)).toBeGreaterThan(
        service.scoreTask(planned, targetDate)
      );
    });
  });

  describe('generateDayPlan', () => {
    it('produces a plan within capacity', () => {
      const tasks = Array.from({ length: 10 }, (_, i) =>
        makeTask({ estimatedMinutes: 60, priority: i < 3 ? 'high' : 'medium' })
      );

      const plan = service.generateDayPlan(today, tasks, []);
      expect(plan.totalMinutes).toBeLessThanOrEqual(DEFAULT_SETTINGS.dailyCapacityMinutes);
    });

    it('returns empty plan for non-work days', () => {
      const settings = { ...DEFAULT_SETTINGS, workDays: [] };
      const svc = new SchedulingService(settings);
      const tasks = [makeTask()];

      const plan = svc.generateDayPlan(today, tasks, []);
      expect(plan.blocks.length).toBe(0);
    });

    it('does not schedule done tasks', () => {
      const tasks = [makeTask({ status: 'done' })];
      const plan = service.generateDayPlan(today, tasks, []);
      const newBlocks = plan.blocks.filter(b => b.id.startsWith('gen-'));
      expect(newBlocks.length).toBe(0);
    });

    it('respects deep work capacity', () => {
      const settings = { ...DEFAULT_SETTINGS, deepWorkMinutes: 120, shallowWorkMinutes: 120, dailyCapacityMinutes: 240 };
      const svc = new SchedulingService(settings);

      const tasks = Array.from({ length: 5 }, () =>
        makeTask({ estimatedMinutes: 60, energyType: 'deep' })
      );

      const plan = svc.generateDayPlan(today, tasks, []);
      const deepMinutes = plan.blocks.filter(b => b.task.energyType === 'deep')
        .reduce((s, b) => s + b.allocatedMinutes, 0);
      expect(deepMinutes).toBeLessThanOrEqual(120);
    });

    it('includes existing blocks and adds around them', () => {
      const existingTask = makeTask({ estimatedMinutes: 60 });
      const existingBlock: PlanBlockWithTask = {
        id: 'existing-1',
        taskId: existingTask.id,
        date: today,
        order: 0,
        allocatedMinutes: 60,
        completed: false,
        createdAt: new Date().toISOString(),
        task: existingTask,
      };

      const newTask = makeTask({ estimatedMinutes: 60 });
      const plan = service.generateDayPlan(today, [newTask], [existingBlock]);

      expect(plan.blocks.length).toBeGreaterThanOrEqual(1);
      expect(plan.blocks.some(b => b.id === 'existing-1')).toBe(true);
    });
  });

  describe('generateWeekPlan', () => {
    it('distributes tasks across the week', () => {
      const monday = format(
        addDays(new Date(), (1 - new Date().getDay() + 7) % 7),
        'yyyy-MM-dd'
      );
      const tasks = Array.from({ length: 15 }, (_, i) =>
        makeTask({ estimatedMinutes: 60, title: `Task ${i}` })
      );

      const plan = service.generateWeekPlan(monday, tasks, new Map());
      const totalBlocks = plan.days.reduce((s, d) => s + d.blocks.length, 0);
      expect(totalBlocks).toBeGreaterThan(0);

      // Tasks should be spread across multiple days
      const daysWithBlocks = plan.days.filter(d => d.blocks.length > 0).length;
      expect(daysWithBlocks).toBeGreaterThan(1);
    });
  });
});
