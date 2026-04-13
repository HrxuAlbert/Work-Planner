import React, { useState, useMemo } from 'react';
import { useAppStore } from '../store/app-store';
import TaskCard from '../components/TaskCard';
import TaskDetail from '../components/TaskDetail';
import QuickAdd from '../components/QuickAdd';
import { TaskStatus, Priority } from '../../shared/types';
import { cn, statusLabel } from '../lib/utils';
import { Filter, SortAsc } from 'lucide-react';

type SortBy = 'dueDate' | 'priority' | 'status' | 'createdAt';

export default function Tasks() {
  const { tasks, projects, selectedTaskId, setSelectedTask } = useAppStore();
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortBy>('dueDate');

  const priorityOrder: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  const statusOrder: Record<TaskStatus, number> = {
    in_progress: 0, planned: 1, inbox: 2, blocked: 3, done: 4, cancelled: 5,
  };

  const filtered = useMemo(() => {
    let list = [...tasks];
    if (statusFilter !== 'all') list = list.filter(t => t.status === statusFilter);
    if (projectFilter !== 'all') {
      list = projectFilter === 'none'
        ? list.filter(t => !t.projectId)
        : list.filter(t => t.projectId === projectFilter);
    }

    list.sort((a, b) => {
      switch (sortBy) {
        case 'dueDate':
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        case 'priority':
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        case 'status':
          return statusOrder[a.status] - statusOrder[b.status];
        case 'createdAt':
          return b.createdAt.localeCompare(a.createdAt);
        default:
          return 0;
      }
    });
    return list;
  }, [tasks, statusFilter, projectFilter, sortBy]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: tasks.length };
    for (const t of tasks) {
      counts[t.status] = (counts[t.status] || 0) + 1;
    }
    return counts;
  }, [tasks]);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <div className="drag-region">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">All Tasks</h1>
      </div>

      <QuickAdd />

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Filter size={13} />
          Status:
        </div>
        {(['all', 'inbox', 'planned', 'in_progress', 'done', 'blocked', 'cancelled'] as const).map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={cn(
              'text-xs px-2.5 py-1 rounded-full transition-colors',
              statusFilter === s
                ? 'bg-accent text-white'
                : 'bg-surface-1 text-gray-600 hover:bg-surface-2'
            )}
          >
            {s === 'all' ? 'All' : statusLabel(s)} ({statusCounts[s] || 0})
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <FolderIcon />
          Project:
        </div>
        <select
          className="input-field w-auto text-xs"
          value={projectFilter}
          onChange={e => setProjectFilter(e.target.value)}
        >
          <option value="all">All Projects</option>
          <option value="none">No Project</option>
          {projects.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 text-xs text-gray-500 ml-4">
          <SortAsc size={13} />
          Sort:
        </div>
        <select className="input-field w-auto text-xs" value={sortBy} onChange={e => setSortBy(e.target.value as SortBy)}>
          <option value="dueDate">Due Date</option>
          <option value="priority">Priority</option>
          <option value="status">Status</option>
          <option value="createdAt">Created</option>
        </select>
      </div>

      {/* Task List */}
      <div className="space-y-2">
        {filtered.length > 0 ? (
          filtered.map(t => (
            <TaskCard key={t.id} task={t} showProject onSelect={() => setSelectedTask(t.id)} />
          ))
        ) : (
          <div className="text-center py-12 text-gray-400 text-sm">
            No tasks match the current filters.
          </div>
        )}
      </div>

      {selectedTaskId && (
        <TaskDetail taskId={selectedTaskId} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}

function FolderIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>
    </svg>
  );
}
