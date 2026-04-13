import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/app-store';
import TaskCard from '../components/TaskCard';
import TaskDetail from '../components/TaskDetail';
import QuickAdd from '../components/QuickAdd';
import { format, startOfWeek, addDays, isToday, parseISO } from 'date-fns';
import { minutesToHuman, cn } from '../lib/utils';
import {
  AlertTriangle, Calendar, Clock, Zap, Loader2, Target
} from 'lucide-react';

export default function Dashboard() {
  const {
    tasks, projects, settings,
    generateDayPlan, dayPlan,
    selectedTaskId, setSelectedTask,
  } = useAppStore();

  const [loading, setLoading] = useState(false);
  const today = format(new Date(), 'yyyy-MM-dd');

  const overdueTasks = tasks.filter(t =>
    t.dueDate && t.dueDate < today && !['done', 'cancelled'].includes(t.status)
  );

  const todayTasks = tasks.filter(t =>
    t.dueDate === today && !['done', 'cancelled'].includes(t.status)
  );

  const thisWeekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const thisWeekEnd = format(addDays(parseISO(thisWeekStart), 6), 'yyyy-MM-dd');
  const weekTasks = tasks.filter(t =>
    t.dueDate && t.dueDate >= thisWeekStart && t.dueDate <= thisWeekEnd &&
    !['done', 'cancelled'].includes(t.status)
  );

  const completedToday = tasks.filter(t =>
    t.status === 'done' && t.updatedAt?.startsWith(today)
  );

  const totalPlannedMinutes = todayTasks.reduce((s, t) => s + t.estimatedMinutes, 0);
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;

  const handleGeneratePlan = async () => {
    setLoading(true);
    await generateDayPlan(today);
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="drag-region">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">
          {format(new Date(), 'EEEE, MMMM d')}
        </h1>
        <p className="text-sm text-gray-500 mt-0.5 no-drag">
          {inProgressCount > 0 ? `${inProgressCount} tasks in progress` : 'Ready to plan your day'}
        </p>
      </div>

      {/* Quick Add */}
      <QuickAdd />

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard
          icon={<AlertTriangle size={16} />}
          label="Overdue"
          value={overdueTasks.length}
          color={overdueTasks.length > 0 ? 'text-danger' : 'text-gray-400'}
          bgColor={overdueTasks.length > 0 ? 'bg-red-50' : 'bg-surface-1'}
        />
        <StatCard
          icon={<Target size={16} />}
          label="Due Today"
          value={todayTasks.length}
          color="text-accent"
          bgColor="bg-blue-50"
        />
        <StatCard
          icon={<Clock size={16} />}
          label="Today Load"
          value={minutesToHuman(totalPlannedMinutes)}
          color={totalPlannedMinutes > settings.dailyCapacityMinutes ? 'text-warning' : 'text-gray-600'}
          bgColor="bg-surface-1"
        />
        <StatCard
          icon={<Zap size={16} />}
          label="Done Today"
          value={completedToday.length}
          color="text-success"
          bgColor="bg-green-50"
        />
      </div>

      {/* Overdue */}
      {overdueTasks.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-danger mb-2 flex items-center gap-1.5">
            <AlertTriangle size={14} /> Overdue ({overdueTasks.length})
          </h2>
          <div className="space-y-1">
            {overdueTasks.map(t => (
              <TaskCard key={t.id} task={t} compact showProject onSelect={() => setSelectedTask(t.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Today's plan */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-gray-700">Today's Tasks</h2>
          <button onClick={handleGeneratePlan} className="btn-primary flex items-center gap-1.5" disabled={loading}>
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Calendar size={14} />}
            Generate Today Plan
          </button>
        </div>

        {dayPlan && dayPlan.date === today ? (
          <div className="space-y-1">
            {dayPlan.blocks.map(block => (
              <div key={block.id} className="flex items-center gap-2 px-3 py-2 card">
                <TaskCard task={block.task} compact showProject onSelect={() => setSelectedTask(block.task.id)} />
                <span className="text-xs text-gray-400 flex-shrink-0 ml-auto">
                  {minutesToHuman(block.allocatedMinutes)}
                </span>
              </div>
            ))}
            {dayPlan.overloaded && (
              <p className="text-xs text-warning flex items-center gap-1 mt-1">
                <AlertTriangle size={12} /> Day is overloaded ({minutesToHuman(dayPlan.totalMinutes)} / {minutesToHuman(settings.dailyCapacityMinutes)})
              </p>
            )}
          </div>
        ) : todayTasks.length > 0 ? (
          <div className="space-y-1">
            {todayTasks.map(t => (
              <TaskCard key={t.id} task={t} compact showProject onSelect={() => setSelectedTask(t.id)} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400 text-sm">
            No tasks due today. Click "Generate Today Plan" to create one.
          </div>
        )}
      </section>

      {/* This week */}
      <section>
        <h2 className="text-sm font-medium text-gray-700 mb-2">
          This Week ({weekTasks.length} tasks)
        </h2>
        {weekTasks.length > 0 ? (
          <div className="space-y-1">
            {weekTasks.slice(0, 8).map(t => (
              <TaskCard key={t.id} task={t} compact showProject onSelect={() => setSelectedTask(t.id)} />
            ))}
            {weekTasks.length > 8 && (
              <p className="text-xs text-gray-400 text-center py-1">
                +{weekTasks.length - 8} more tasks
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">No tasks this week</p>
        )}
      </section>

      {/* Task Detail Drawer */}
      {selectedTaskId && (
        <TaskDetail taskId={selectedTaskId} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color, bgColor }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  bgColor: string;
}) {
  return (
    <div className={cn('card p-3', bgColor)}>
      <div className={cn('flex items-center gap-1.5 mb-1', color)}>
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={cn('text-lg font-semibold', color)}>{value}</p>
    </div>
  );
}
