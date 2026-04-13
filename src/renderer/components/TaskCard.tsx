import React from 'react';
import { Task, Project } from '../../shared/types';
import { useAppStore } from '../store/app-store';
import {
  formatShortDate, isOverdue, priorityBadgeClass, statusColor, statusLabel,
  minutesToHuman, cn, energyLabel
} from '../lib/utils';
import { Clock, AlertTriangle, ChevronRight, Repeat } from 'lucide-react';

interface Props {
  task: Task;
  compact?: boolean;
  showProject?: boolean;
  onSelect?: () => void;
}

export default function TaskCard({ task, compact, showProject, onSelect }: Props) {
  const { projects, updateTask } = useAppStore();
  const project = projects.find(p => p.id === task.projectId);
  const overdue = task.dueDate ? isOverdue(task.dueDate) : false;

  const toggleDone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus = task.status === 'done' ? 'planned' : 'done';
    await updateTask(task.id, { status: newStatus });
  };

  if (compact) {
    return (
      <div
        onClick={onSelect}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-md cursor-pointer hover:bg-surface-1 transition-colors group',
          overdue && 'bg-red-50/50'
        )}
      >
        <button onClick={toggleDone} className="flex-shrink-0">
          <div className={cn(
            'w-4 h-4 rounded border-2 transition-colors',
            task.status === 'done' ? 'bg-green-500 border-green-500' : 'border-gray-300 hover:border-accent'
          )}>
            {task.status === 'done' && (
              <svg viewBox="0 0 16 16" className="text-white" fill="currentColor">
                <path d="M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z"/>
              </svg>
            )}
          </div>
        </button>
        <span className={cn(
          'flex-1 text-sm truncate',
          task.status === 'done' && 'line-through text-gray-400'
        )}>
          {task.title}
        </span>
        {overdue && <AlertTriangle size={14} className="text-danger flex-shrink-0" />}
        {task.dueDate && (
          <span className={cn('text-xs flex-shrink-0', overdue ? 'text-danger font-medium' : 'text-gray-400')}>
            {formatShortDate(task.dueDate)}
          </span>
        )}
        <ChevronRight size={14} className="text-gray-300 opacity-0 group-hover:opacity-100 flex-shrink-0" />
      </div>
    );
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        'card p-3 cursor-pointer hover:shadow-md transition-shadow',
        overdue && 'border-red-200 bg-red-50/30'
      )}
    >
      <div className="flex items-start gap-2">
        <button onClick={toggleDone} className="mt-0.5 flex-shrink-0">
          <div className={cn(
            'w-4 h-4 rounded border-2 transition-colors',
            task.status === 'done' ? 'bg-green-500 border-green-500' : 'border-gray-300 hover:border-accent'
          )}>
            {task.status === 'done' && (
              <svg viewBox="0 0 16 16" className="text-white" fill="currentColor">
                <path d="M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z"/>
              </svg>
            )}
          </div>
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className={cn(
              'text-sm font-medium truncate',
              task.status === 'done' && 'line-through text-gray-400'
            )}>
              {task.title}
            </h4>
            {task.recurrenceRule && <Repeat size={12} className="text-gray-400 flex-shrink-0" />}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('badge', priorityBadgeClass(task.priority))}>
              {task.priority}
            </span>
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Clock size={11} />
              {minutesToHuman(task.estimatedMinutes)}
            </span>
            <span className="text-xs text-gray-400">{energyLabel(task.energyType)}</span>
            {showProject && project && (
              <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: project.color + '15', color: project.color }}>
                {project.name}
              </span>
            )}
          </div>

          {task.expectedDeliverable && (
            <p className="text-xs text-gray-500 mt-1 truncate">
              → {task.expectedDeliverable}
            </p>
          )}

          <div className="flex items-center gap-2 mt-1.5">
            <div className="flex items-center gap-1">
              <span className={cn('status-dot', statusColor(task.status))} />
              <span className="text-xs text-gray-500">{statusLabel(task.status)}</span>
            </div>
            {task.dueDate && (
              <span className={cn('text-xs', overdue ? 'text-danger font-medium' : 'text-gray-400')}>
                {overdue && '⚠ '}{formatShortDate(task.dueDate)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
