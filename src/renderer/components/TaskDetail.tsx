import React, { useState, useEffect } from 'react';
import { Task, Priority, TaskStatus, EnergyType, CATEGORIES } from '../../shared/types';
import { useAppStore } from '../store/app-store';
import { formatDate, minutesToHuman, cn } from '../lib/utils';
import { X, Trash2, GitBranch, Loader2 } from 'lucide-react';

interface Props {
  taskId: string;
  onClose: () => void;
}

export default function TaskDetail({ taskId, onClose }: Props) {
  const { tasks, projects, updateTask, deleteTask, decomposeTask, createTask, settings } = useAppStore();
  const task = tasks.find(t => t.id === taskId);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Task>>({});
  const [decomposing, setDecomposing] = useState(false);

  useEffect(() => {
    if (task) setForm({ ...task });
  }, [task]);

  if (!task) return null;

  const handleSave = async () => {
    await updateTask(taskId, form);
    setEditing(false);
  };

  const handleDelete = async () => {
    if (confirm('Delete this task?')) {
      await deleteTask(taskId);
      onClose();
    }
  };

  const handleDecompose = async () => {
    setDecomposing(true);
    try {
      const subtasks = await decomposeTask(taskId);
      for (const st of subtasks) {
        await createTask({
          title: st.title,
          description: st.description,
          projectId: task.projectId,
          category: st.category || task.category,
          priority: st.priority || task.priority,
          status: 'planned',
          estimatedMinutes: st.estimatedMinutes || 60,
          dueDate: st.dueDate || task.dueDate,
          expectedDeliverable: st.expectedDeliverable || '',
          energyType: st.energyType || task.energyType,
          tags: st.tags || [],
          sourceType: 'ai',
          dependencyIds: [],
          recurrenceRule: null,
          startDate: null,
          notes: '',
        });
      }
    } catch (e) {
      console.error(e);
    }
    setDecomposing(false);
  };

  const project = projects.find(p => p.id === task.projectId);

  return (
    <div className="fixed inset-0 bg-black/20 flex justify-end z-50" onClick={onClose}>
      <div
        className="w-[420px] bg-white h-full shadow-xl overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
          <h3 className="font-medium text-sm">Task Detail</h3>
          <div className="flex items-center gap-2">
            <button onClick={handleDelete} className="text-gray-400 hover:text-danger">
              <Trash2 size={16} />
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {editing ? (
            <EditForm form={form} setForm={setForm} projects={projects} onSave={handleSave} onCancel={() => setEditing(false)} />
          ) : (
            <>
              <div>
                <h2 className="text-lg font-medium mb-1">{task.title}</h2>
                {project && (
                  <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: project.color + '15', color: project.color }}>
                    {project.name}
                  </span>
                )}
              </div>

              {task.description && (
                <div>
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Description</label>
                  <p className="text-sm text-gray-600 mt-0.5">{task.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Field label="Status" value={task.status.replace('_', ' ')} />
                <Field label="Priority" value={task.priority} />
                <Field label="Category" value={task.category} />
                <Field label="Energy" value={task.energyType === 'deep' ? 'Deep Work' : 'Shallow'} />
                <Field label="Effort" value={minutesToHuman(task.estimatedMinutes)} />
                <Field label="Due" value={formatDate(task.dueDate) || 'None'} />
              </div>

              {task.expectedDeliverable && (
                <div>
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Expected Deliverable</label>
                  <p className="text-sm text-gray-600 mt-0.5">{task.expectedDeliverable}</p>
                </div>
              )}

              {task.notes && (
                <div>
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Notes</label>
                  <p className="text-sm text-gray-600 mt-0.5 whitespace-pre-wrap">{task.notes}</p>
                </div>
              )}

              {task.tags.length > 0 && (
                <div>
                  <label className="text-xs text-gray-400 uppercase tracking-wider">Tags</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {task.tags.map(tag => (
                      <span key={tag} className="text-xs bg-surface-1 text-gray-600 px-2 py-0.5 rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t border-gray-100">
                <button onClick={() => setEditing(true)} className="btn-secondary flex-1">
                  Edit
                </button>
                <button
                  onClick={handleDecompose}
                  disabled={decomposing || settings.aiProvider === 'none'}
                  className="btn-primary flex-1 flex items-center justify-center gap-1.5"
                >
                  {decomposing ? <Loader2 size={14} className="animate-spin" /> : <GitBranch size={14} />}
                  Decompose
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label className="text-xs text-gray-400 uppercase tracking-wider">{label}</label>
      <p className="text-sm text-gray-700 capitalize">{value}</p>
    </div>
  );
}

function EditForm({
  form, setForm, projects, onSave, onCancel,
}: {
  form: Partial<Task>;
  setForm: (f: Partial<Task>) => void;
  projects: any[];
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs text-gray-500">Title</label>
        <input className="input-field" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
      </div>
      <div>
        <label className="text-xs text-gray-500">Description</label>
        <textarea className="input-field" rows={3} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500">Project</label>
          <select className="input-field" value={form.projectId || ''} onChange={e => setForm({ ...form, projectId: e.target.value || null })}>
            <option value="">None</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Status</label>
          <select className="input-field" value={form.status || 'inbox'} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
            {['inbox', 'planned', 'in_progress', 'done', 'blocked', 'cancelled'].map(s =>
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            )}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Priority</label>
          <select className="input-field" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
            {['low', 'medium', 'high', 'critical'].map(p =>
              <option key={p} value={p}>{p}</option>
            )}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Category</label>
          <select className="input-field" value={form.category || 'research'} onChange={e => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Effort (min)</label>
          <input className="input-field" type="number" value={form.estimatedMinutes || 60} onChange={e => setForm({ ...form, estimatedMinutes: parseInt(e.target.value) || 60 })} />
        </div>
        <div>
          <label className="text-xs text-gray-500">Energy</label>
          <select className="input-field" value={form.energyType || 'deep'} onChange={e => setForm({ ...form, energyType: e.target.value as EnergyType })}>
            <option value="deep">Deep Work</option>
            <option value="shallow">Shallow Work</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Due Date</label>
          <input className="input-field" type="date" value={form.dueDate || ''} onChange={e => setForm({ ...form, dueDate: e.target.value || null })} />
        </div>
        <div>
          <label className="text-xs text-gray-500">Recurrence</label>
          <select className="input-field" value={form.recurrenceRule || ''} onChange={e => setForm({ ...form, recurrenceRule: e.target.value || null })}>
            <option value="">None</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Biweekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-500">Expected Deliverable</label>
        <input className="input-field" value={form.expectedDeliverable || ''} onChange={e => setForm({ ...form, expectedDeliverable: e.target.value })} />
      </div>
      <div>
        <label className="text-xs text-gray-500">Notes</label>
        <textarea className="input-field" rows={3} value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
      </div>
      <div className="flex gap-2">
        <button onClick={onSave} className="btn-primary flex-1">Save</button>
        <button onClick={onCancel} className="btn-secondary flex-1">Cancel</button>
      </div>
    </div>
  );
}
