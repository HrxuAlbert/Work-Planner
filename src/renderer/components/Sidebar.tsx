import React from 'react';
import { useAppStore } from '../store/app-store';
import { PageId } from '../../shared/types';
import {
  LayoutDashboard, Inbox, CheckSquare, FolderKanban,
  Calendar, FileBarChart, Settings, Sparkles
} from 'lucide-react';
import { cn } from '../lib/utils';

const navItems: { id: PageId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'inbox', label: 'Inbox', icon: <Inbox size={18} /> },
  { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={18} /> },
  { id: 'projects', label: 'Projects', icon: <FolderKanban size={18} /> },
  { id: 'planner', label: 'Planner', icon: <Calendar size={18} /> },
  { id: 'weekly-review', label: 'Weekly Review', icon: <FileBarChart size={18} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
];

export default function Sidebar() {
  const { currentPage, setPage, tasks, settings } = useAppStore();

  const inboxCount = tasks.filter(t => t.status === 'inbox').length;
  const overdueCount = tasks.filter(t =>
    t.dueDate && new Date(t.dueDate) < new Date() && !['done', 'cancelled'].includes(t.status)
  ).length;

  return (
    <div className="w-56 bg-surface-1 border-r border-gray-200 flex flex-col h-full">
      {/* Title bar drag region */}
      <div className="drag-region h-12 flex items-end px-4 pb-1">
        <div className="no-drag flex items-center gap-1.5">
          <Sparkles size={16} className="text-accent" />
          <span className="font-semibold text-sm text-gray-700">Work Planner</span>
        </div>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {navItems.map(item => {
          const isActive = currentPage === item.id;
          const badge = item.id === 'inbox' ? inboxCount :
                        item.id === 'dashboard' && overdueCount > 0 ? overdueCount : 0;

          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-100',
                isActive
                  ? 'bg-accent/10 text-accent font-medium'
                  : 'text-gray-600 hover:bg-surface-2 hover:text-gray-800'
              )}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {badge > 0 && (
                <span className={cn(
                  'text-xs px-1.5 py-0.5 rounded-full font-medium min-w-[20px] text-center',
                  item.id === 'dashboard' ? 'bg-red-100 text-red-600' : 'bg-accent/15 text-accent'
                )}>
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-gray-200">
        <div className="text-xs text-gray-400">
          AI: {settings.aiProvider === 'none' ? 'Off' :
               settings.aiProvider === 'openai' ? 'OpenAI' : 'Ollama'}
          {settings.envKeyDetected && settings.aiProvider === 'openai' && (
            <span className="ml-1 text-green-500">&#x2022;</span>
          )}
        </div>
      </div>
    </div>
  );
}
