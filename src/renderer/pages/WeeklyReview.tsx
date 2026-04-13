import React, { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '../store/app-store';
import { format, startOfWeek, addDays, parseISO, endOfWeek } from 'date-fns';
import { minutesToHuman, cn } from '../lib/utils';
import {
  ChevronLeft, ChevronRight, Loader2, FileText, Copy,
  CheckCircle2, Clock, Target, TrendingUp
} from 'lucide-react';

export default function WeeklyReview() {
  const {
    tasks, projects, settings,
    weeklyReport, generateWeeklyReport, aiLoading,
  } = useAppStore();

  const [weekStart, setWeekStart] = useState(
    format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
  );
  const [copied, setCopied] = useState(false);

  const weekEnd = format(addDays(parseISO(weekStart), 6), 'yyyy-MM-dd');

  const completedThisWeek = useMemo(() =>
    tasks.filter(t =>
      t.status === 'done' &&
      t.updatedAt >= weekStart &&
      t.updatedAt <= weekEnd + 'T23:59:59'
    ), [tasks, weekStart, weekEnd]);

  const inProgressTasks = useMemo(() =>
    tasks.filter(t => t.status === 'in_progress'), [tasks]);

  const upcomingTasks = useMemo(() => {
    const nextWeekStart = format(addDays(parseISO(weekStart), 7), 'yyyy-MM-dd');
    const nextWeekEnd = format(addDays(parseISO(weekStart), 13), 'yyyy-MM-dd');
    return tasks.filter(t =>
      t.dueDate && t.dueDate >= nextWeekStart && t.dueDate <= nextWeekEnd &&
      !['done', 'cancelled'].includes(t.status)
    );
  }, [tasks, weekStart]);

  const projectStats = useMemo(() => {
    return projects.map(p => {
      const projectTasks = tasks.filter(t => t.projectId === p.id);
      const completed = projectTasks.filter(t =>
        t.status === 'done' && t.updatedAt >= weekStart && t.updatedAt <= weekEnd + 'T23:59:59'
      ).length;
      const active = projectTasks.filter(t => !['done', 'cancelled'].includes(t.status)).length;
      return { ...p, completed, active };
    }).filter(p => p.completed > 0 || p.active > 0);
  }, [projects, tasks, weekStart, weekEnd]);

  const totalEffortCompleted = completedThisWeek.reduce((s, t) => s + t.estimatedMinutes, 0);

  const handleGenerate = async () => {
    await generateWeeklyReport(weekStart);
  };

  const handleCopy = () => {
    const text = weeklyReport?.rawContent || generatePlainSummary();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generatePlainSummary = () => {
    let text = `# Weekly Report: ${format(parseISO(weekStart), 'MMM d')} - ${format(parseISO(weekEnd), 'MMM d, yyyy')}\n\n`;
    text += `## Completed (${completedThisWeek.length})\n`;
    completedThisWeek.forEach(t => { text += `- ${t.title}\n`; });
    text += `\n## In Progress (${inProgressTasks.length})\n`;
    inProgressTasks.forEach(t => { text += `- ${t.title}\n`; });
    text += `\n## Next Week (${upcomingTasks.length})\n`;
    upcomingTasks.forEach(t => { text += `- ${t.title}\n`; });
    return text;
  };

  const navigateWeek = (dir: -1 | 1) => {
    setWeekStart(format(addDays(parseISO(weekStart), dir * 7), 'yyyy-MM-dd'));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="drag-region flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">Weekly Review</h1>
        <div className="flex items-center gap-2 no-drag">
          <button onClick={() => navigateWeek(-1)} className="btn-secondary p-1.5">
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-medium text-gray-700 min-w-[200px] text-center">
            {format(parseISO(weekStart), 'MMM d')} — {format(parseISO(weekEnd), 'MMM d, yyyy')}
          </span>
          <button onClick={() => navigateWeek(1)} className="btn-secondary p-1.5">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <div className="card p-3 bg-green-50">
          <div className="flex items-center gap-1.5 text-xs text-green-600 mb-1">
            <CheckCircle2 size={12} /> Completed
          </div>
          <p className="text-lg font-semibold text-green-700">{completedThisWeek.length}</p>
        </div>
        <div className="card p-3 bg-blue-50">
          <div className="flex items-center gap-1.5 text-xs text-blue-600 mb-1">
            <Target size={12} /> In Progress
          </div>
          <p className="text-lg font-semibold text-blue-700">{inProgressTasks.length}</p>
        </div>
        <div className="card p-3 bg-surface-1">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
            <Clock size={12} /> Effort Done
          </div>
          <p className="text-lg font-semibold text-gray-700">{minutesToHuman(totalEffortCompleted)}</p>
        </div>
        <div className="card p-3 bg-purple-50">
          <div className="flex items-center gap-1.5 text-xs text-purple-600 mb-1">
            <TrendingUp size={12} /> Next Week
          </div>
          <p className="text-lg font-semibold text-purple-700">{upcomingTasks.length}</p>
        </div>
      </div>

      {/* Project progress */}
      {projectStats.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-gray-700 mb-2">Progress by Project</h2>
          <div className="grid grid-cols-2 gap-2">
            {projectStats.map(p => (
              <div key={p.id} className="card p-3 flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }} />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">{p.name}</span>
                  <span className="text-xs text-gray-500">
                    {p.completed} done, {p.active} active
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completed tasks list */}
      <section>
        <h2 className="text-sm font-medium text-gray-700 mb-2">Completed This Week</h2>
        {completedThisWeek.length > 0 ? (
          <div className="card p-3 space-y-1.5">
            {completedThisWeek.map(t => (
              <div key={t.id} className="flex items-center gap-2 text-sm">
                <CheckCircle2 size={14} className="text-green-500 flex-shrink-0" />
                <span className="text-gray-700">{t.title}</span>
                {t.expectedDeliverable && (
                  <span className="text-xs text-gray-400 ml-auto">→ {t.expectedDeliverable}</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-4">No tasks completed this week</p>
        )}
      </section>

      {/* AI Generated Report */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-gray-700">Weekly Summary Report</h2>
          <div className="flex items-center gap-2">
            <button onClick={handleGenerate} className="btn-primary flex items-center gap-1.5" disabled={aiLoading}>
              {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
              {settings.aiProvider === 'none' ? 'Generate Summary' : 'AI Generate'}
            </button>
            <button onClick={handleCopy} className="btn-secondary flex items-center gap-1.5">
              <Copy size={14} />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="card p-4">
          {weeklyReport && weeklyReport.weekStart === weekStart ? (
            <div className="prose prose-sm max-w-none">
              <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans leading-relaxed">
                {weeklyReport.rawContent}
              </pre>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400 text-sm space-y-2">
              <FileText size={24} className="mx-auto opacity-50" />
              <p>Click "Generate Summary" to create a weekly report.</p>
              <p className="text-xs">
                {settings.aiProvider !== 'none'
                  ? 'AI will generate a polished summary.'
                  : 'Basic summary will be generated from task data.'}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
