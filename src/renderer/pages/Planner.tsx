import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/app-store';
import TaskCard from '../components/TaskCard';
import TaskDetail from '../components/TaskDetail';
import { format, startOfWeek, addDays, parseISO, isToday } from 'date-fns';
import { minutesToHuman, cn } from '../lib/utils';
import { Calendar, ChevronLeft, ChevronRight, Loader2, AlertTriangle, Clock, Zap, Coffee } from 'lucide-react';
import { DayPlan, PlanBlockWithTask } from '../../shared/types';

type ViewMode = 'day' | 'week' | 'backlog';

export default function Planner() {
  const {
    tasks, settings,
    generateDayPlan, generateWeekPlan,
    dayPlan, weekPlan,
    selectedTaskId, setSelectedTask,
    loadDayBlocks,
  } = useAppStore();

  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [weekStart, setWeekStart] = useState(
    format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
  );
  const [loading, setLoading] = useState(false);
  const [dayBlocks, setDayBlocks] = useState<Map<string, PlanBlockWithTask[]>>(new Map());

  useEffect(() => {
    loadWeekBlocks();
  }, [weekStart]);

  const loadWeekBlocks = async () => {
    const blocks = new Map<string, PlanBlockWithTask[]>();
    for (let i = 0; i < 7; i++) {
      const d = format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd');
      const b = await loadDayBlocks(d);
      blocks.set(d, b);
    }
    setDayBlocks(blocks);
  };

  const handleGenerateDay = async () => {
    setLoading(true);
    await generateDayPlan(currentDate);
    await loadWeekBlocks();
    setLoading(false);
  };

  const handleGenerateWeek = async () => {
    setLoading(true);
    await generateWeekPlan(weekStart);
    await loadWeekBlocks();
    setLoading(false);
  };

  const navigateWeek = (dir: -1 | 1) => {
    const next = format(addDays(parseISO(weekStart), dir * 7), 'yyyy-MM-dd');
    setWeekStart(next);
  };

  const backlogTasks = tasks.filter(t =>
    !['done', 'cancelled'].includes(t.status) && !t.dueDate
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-4">
      <div className="drag-region flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">Planner</h1>
        <div className="flex items-center gap-2 no-drag">
          {(['day', 'week', 'backlog'] as ViewMode[]).map(v => (
            <button
              key={v}
              onClick={() => setViewMode(v)}
              className={cn(
                'text-xs px-3 py-1.5 rounded-md capitalize transition-colors',
                viewMode === v ? 'bg-accent text-white' : 'bg-surface-1 text-gray-600 hover:bg-surface-2'
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {viewMode === 'week' && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={() => navigateWeek(-1)} className="btn-secondary p-1.5">
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm font-medium text-gray-700">
                Week of {format(parseISO(weekStart), 'MMM d, yyyy')}
              </span>
              <button onClick={() => navigateWeek(1)} className="btn-secondary p-1.5">
                <ChevronRight size={16} />
              </button>
            </div>
            <button onClick={handleGenerateWeek} className="btn-primary flex items-center gap-1.5" disabled={loading}>
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
              Generate Week Plan
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }).map((_, i) => {
              const dayStr = format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd');
              const blocks = weekPlan?.days[i]?.blocks || dayBlocks.get(dayStr) || [];
              const totalMin = blocks.reduce((s, b) => s + b.allocatedMinutes, 0);
              const isWorkDay = settings.workDays.includes(addDays(parseISO(weekStart), i).getDay());
              const overloaded = totalMin > settings.dailyCapacityMinutes;
              const today = isToday(parseISO(dayStr));

              return (
                <div
                  key={dayStr}
                  className={cn(
                    'card p-2 min-h-[200px]',
                    !isWorkDay && 'opacity-50',
                    today && 'ring-2 ring-accent/30',
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={cn('text-xs font-medium', today ? 'text-accent' : 'text-gray-600')}>
                      {format(addDays(parseISO(weekStart), i), 'EEE d')}
                    </span>
                    <span className={cn('text-xs', overloaded ? 'text-danger' : 'text-gray-400')}>
                      {minutesToHuman(totalMin)}
                    </span>
                  </div>

                  {/* Capacity bar */}
                  <div className="w-full h-1 bg-surface-2 rounded-full mb-2">
                    <div
                      className={cn('h-full rounded-full transition-all', overloaded ? 'bg-danger' : 'bg-accent')}
                      style={{ width: `${Math.min(100, (totalMin / settings.dailyCapacityMinutes) * 100)}%` }}
                    />
                  </div>

                  <div className="space-y-1">
                    {blocks.map(block => (
                      <div
                        key={block.id}
                        onClick={() => setSelectedTask(block.task.id)}
                        className={cn(
                          'text-xs p-1.5 rounded cursor-pointer hover:bg-surface-1 transition-colors',
                          block.task.energyType === 'deep' ? 'border-l-2 border-accent' : 'border-l-2 border-gray-300'
                        )}
                      >
                        <span className="truncate block">{block.task.title}</span>
                        <span className="text-gray-400">{minutesToHuman(block.allocatedMinutes)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {weekPlan && (
            <WeekSummary weekPlan={weekPlan} capacity={settings.dailyCapacityMinutes} />
          )}
        </>
      )}

      {viewMode === 'day' && (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentDate(format(addDays(parseISO(currentDate), -1), 'yyyy-MM-dd'))} className="btn-secondary p-1.5">
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm font-medium text-gray-700">
                {format(parseISO(currentDate), 'EEEE, MMM d')}
              </span>
              <button onClick={() => setCurrentDate(format(addDays(parseISO(currentDate), 1), 'yyyy-MM-dd'))} className="btn-secondary p-1.5">
                <ChevronRight size={16} />
              </button>
            </div>
            <button onClick={handleGenerateDay} className="btn-primary flex items-center gap-1.5" disabled={loading}>
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
              Generate Day Plan
            </button>
          </div>

          <DayPlanView
            date={currentDate}
            blocks={dayPlan?.date === currentDate ? dayPlan.blocks : (dayBlocks.get(currentDate) || [])}
            dayPlan={dayPlan?.date === currentDate ? dayPlan : null}
            capacity={settings.dailyCapacityMinutes}
            deepCap={settings.deepWorkMinutes}
            shallowCap={settings.shallowWorkMinutes}
            onSelectTask={setSelectedTask}
          />
        </>
      )}

      {viewMode === 'backlog' && (
        <div className="space-y-2">
          <p className="text-sm text-gray-500">{backlogTasks.length} tasks without due dates</p>
          {backlogTasks.map(t => (
            <TaskCard key={t.id} task={t} showProject onSelect={() => setSelectedTask(t.id)} />
          ))}
          {backlogTasks.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">
              No backlog items. All tasks have due dates.
            </div>
          )}
        </div>
      )}

      {selectedTaskId && (
        <TaskDetail taskId={selectedTaskId} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}

function DayPlanView({
  date, blocks, dayPlan, capacity, deepCap, shallowCap, onSelectTask,
}: {
  date: string;
  blocks: PlanBlockWithTask[];
  dayPlan: DayPlan | null;
  capacity: number;
  deepCap: number;
  shallowCap: number;
  onSelectTask: (id: string) => void;
}) {
  const totalMin = blocks.reduce((s, b) => s + b.allocatedMinutes, 0);
  const deepMin = blocks.filter(b => b.task.energyType === 'deep').reduce((s, b) => s + b.allocatedMinutes, 0);
  const shallowMin = blocks.filter(b => b.task.energyType === 'shallow').reduce((s, b) => s + b.allocatedMinutes, 0);

  return (
    <div className="space-y-3">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
            <Clock size={12} /> Total
          </div>
          <div className="flex items-center gap-2">
            <span className={cn('text-sm font-medium', totalMin > capacity ? 'text-danger' : 'text-gray-700')}>
              {minutesToHuman(totalMin)} / {minutesToHuman(capacity)}
            </span>
            {totalMin > capacity && <AlertTriangle size={14} className="text-danger" />}
          </div>
          <div className="w-full h-1.5 bg-surface-2 rounded-full mt-1">
            <div className={cn('h-full rounded-full', totalMin > capacity ? 'bg-danger' : 'bg-accent')}
              style={{ width: `${Math.min(100, (totalMin / capacity) * 100)}%` }} />
          </div>
        </div>
        <div className="card p-3">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
            <Zap size={12} /> Deep Work
          </div>
          <span className="text-sm font-medium">{minutesToHuman(deepMin)} / {minutesToHuman(deepCap)}</span>
          <div className="w-full h-1.5 bg-surface-2 rounded-full mt-1">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (deepMin / deepCap) * 100)}%` }} />
          </div>
        </div>
        <div className="card p-3">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
            <Coffee size={12} /> Shallow
          </div>
          <span className="text-sm font-medium">{minutesToHuman(shallowMin)} / {minutesToHuman(shallowCap)}</span>
          <div className="w-full h-1.5 bg-surface-2 rounded-full mt-1">
            <div className="h-full rounded-full bg-gray-400" style={{ width: `${Math.min(100, (shallowMin / shallowCap) * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* Blocks */}
      <div className="space-y-2">
        {blocks.map((block, idx) => (
          <div key={block.id} className="card p-3 flex items-center gap-3 hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => onSelectTask(block.task.id)}>
            <span className="text-xs text-gray-400 w-6 text-right">{idx + 1}</span>
            <div className={cn('w-1 h-8 rounded-full', block.task.energyType === 'deep' ? 'bg-accent' : 'bg-gray-300')} />
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium truncate">{block.task.title}</h4>
              <span className="text-xs text-gray-500">{block.task.category}</span>
            </div>
            <span className="text-xs text-gray-400">{minutesToHuman(block.allocatedMinutes)}</span>
          </div>
        ))}
        {blocks.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">
            No plan blocks for this day. Click "Generate Day Plan" to create one.
          </div>
        )}
      </div>
    </div>
  );
}

function WeekSummary({ weekPlan, capacity }: { weekPlan: any; capacity: number }) {
  const totalBlocks = weekPlan.days.reduce((s: number, d: any) => s + d.blocks.length, 0);
  const totalMinutes = weekPlan.days.reduce((s: number, d: any) => s + d.totalMinutes, 0);
  const overloadedDays = weekPlan.days.filter((d: any) => d.overloaded).length;

  return (
    <div className="card p-3 flex items-center gap-6 text-sm">
      <span className="text-gray-500">Week Summary:</span>
      <span><strong>{totalBlocks}</strong> tasks</span>
      <span><strong>{minutesToHuman(totalMinutes)}</strong> total</span>
      {overloadedDays > 0 && (
        <span className="text-danger flex items-center gap-1">
          <AlertTriangle size={14} /> {overloadedDays} overloaded days
        </span>
      )}
    </div>
  );
}
