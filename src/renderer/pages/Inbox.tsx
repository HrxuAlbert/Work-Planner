import React, { useState } from 'react';
import { useAppStore } from '../store/app-store';
import TaskCard from '../components/TaskCard';
import TaskDetail from '../components/TaskDetail';
import { ParsedTask } from '../../shared/types';
import { Loader2, Sparkles, Check, X, FileText } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Inbox() {
  const {
    tasks, parsedTasks, parseTasks, clearParsedTasks,
    createTask, aiLoading, settings, projects,
    selectedTaskId, setSelectedTask,
  } = useAppStore();

  const [rawText, setRawText] = useState('');
  const [checkedParsed, setCheckedParsed] = useState<Set<number>>(new Set());

  const inboxTasks = tasks.filter(t => t.status === 'inbox');

  const handleParse = async () => {
    if (!rawText.trim()) return;
    await parseTasks(rawText);
    const all = new Set<number>();
    parsedTasks.forEach((_, i) => all.add(i));
  };

  const handleSaveParsed = async () => {
    const toSave = parsedTasks.filter((_, i) => checkedParsed.has(i));
    for (const pt of toSave) {
      const proj = projects.find(p => p.name.toLowerCase().includes(pt.project.toLowerCase()));
      await createTask({
        title: pt.title,
        description: pt.description,
        projectId: proj?.id || null,
        category: pt.category,
        priority: pt.priority,
        status: 'inbox',
        estimatedMinutes: pt.estimatedMinutes,
        dueDate: pt.dueDate,
        startDate: null,
        recurrenceRule: pt.recurrenceRule,
        dependencyIds: [],
        expectedDeliverable: pt.expectedDeliverable,
        energyType: pt.energyType,
        notes: '',
        tags: pt.tags,
        sourceType: 'ai',
      });
    }
    clearParsedTasks();
    setRawText('');
    setCheckedParsed(new Set());
  };

  const toggleParsedCheck = (i: number) => {
    const next = new Set(checkedParsed);
    if (next.has(i)) next.delete(i); else next.add(i);
    setCheckedParsed(next);
  };

  const selectAllParsed = () => {
    if (checkedParsed.size === parsedTasks.length) {
      setCheckedParsed(new Set());
    } else {
      setCheckedParsed(new Set(parsedTasks.map((_, i) => i)));
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="drag-region">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">Inbox & Capture</h1>
        <p className="text-sm text-gray-500 mt-0.5 no-drag">
          Dump your thoughts here. AI will help structure them.
        </p>
      </div>

      {/* Brain Dump Area */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-600">
          <FileText size={16} />
          Brain Dump
        </div>
        <textarea
          value={rawText}
          onChange={e => setRawText(e.target.value)}
          placeholder={`Paste your messy task list here...\n\nExample:\n- finish section 4.2 of paper by Thursday\n- prepare Friday weekly meeting slides\n- read two papers before next Tuesday\n- send collaborator update\n- recurring weekly progress report every Friday`}
          className="input-field font-mono text-sm"
          rows={8}
        />
        <div className="flex items-center gap-2">
          <button
            onClick={handleParse}
            disabled={!rawText.trim() || aiLoading}
            className="btn-primary flex items-center gap-1.5"
          >
            {aiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {settings.aiProvider === 'none' ? 'Parse (Basic)' : 'AI Parse'}
          </button>
          {parsedTasks.length > 0 && (
            <button onClick={clearParsedTasks} className="btn-secondary flex items-center gap-1.5">
              <X size={14} /> Clear Results
            </button>
          )}
        </div>
      </div>

      {/* Parsed Preview */}
      {parsedTasks.length > 0 && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-gray-700">
              Parsed Tasks ({parsedTasks.length})
            </h3>
            <div className="flex items-center gap-2">
              <button onClick={selectAllParsed} className="text-xs text-accent hover:underline">
                {checkedParsed.size === parsedTasks.length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                onClick={handleSaveParsed}
                disabled={checkedParsed.size === 0}
                className="btn-primary flex items-center gap-1.5 text-xs"
              >
                <Check size={12} /> Save Selected ({checkedParsed.size})
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {parsedTasks.map((pt, i) => (
              <ParsedTaskRow
                key={i}
                task={pt}
                checked={checkedParsed.has(i)}
                onToggle={() => toggleParsedCheck(i)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Existing Inbox */}
      <section>
        <h2 className="text-sm font-medium text-gray-700 mb-2">
          Inbox ({inboxTasks.length})
        </h2>
        {inboxTasks.length > 0 ? (
          <div className="space-y-1.5">
            {inboxTasks.map(t => (
              <TaskCard key={t.id} task={t} showProject onSelect={() => setSelectedTask(t.id)} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400 text-sm">
            Inbox is empty. Use brain dump above to add tasks.
          </div>
        )}
      </section>

      {selectedTaskId && (
        <TaskDetail taskId={selectedTaskId} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}

function ParsedTaskRow({ task, checked, onToggle }: { task: ParsedTask; checked: boolean; onToggle: () => void }) {
  return (
    <div className={cn(
      'flex items-start gap-3 p-3 rounded-md border transition-colors',
      checked ? 'border-accent/30 bg-accent/5' : 'border-gray-100 bg-white'
    )}>
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="mt-1 accent-accent"
      />
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium">{task.title}</h4>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className={cn('badge', `badge-${task.priority}`)}>{task.priority}</span>
          <span className="text-xs text-gray-500">{task.category}</span>
          <span className="text-xs text-gray-400">{task.estimatedMinutes}m</span>
          {task.dueDate && <span className="text-xs text-gray-500">Due: {task.dueDate}</span>}
          {task.project !== 'General' && (
            <span className="text-xs text-accent">{task.project}</span>
          )}
          {task.recurrenceRule && (
            <span className="text-xs text-purple-500">↻ {task.recurrenceRule}</span>
          )}
        </div>
        {task.expectedDeliverable && (
          <p className="text-xs text-gray-500 mt-1">→ {task.expectedDeliverable}</p>
        )}
        {task.confidence < 0.7 && (
          <p className="text-xs text-warning mt-1">Low confidence ({Math.round(task.confidence * 100)}%) — review carefully</p>
        )}
      </div>
    </div>
  );
}
