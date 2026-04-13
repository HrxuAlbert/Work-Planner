import React, { useState } from 'react';
import { useAppStore } from '../store/app-store';
import TaskCard from '../components/TaskCard';
import TaskDetail from '../components/TaskDetail';
import { Project, PROJECT_COLORS } from '../../shared/types';
import { formatDate, minutesToHuman, cn } from '../lib/utils';
import { Plus, X, ChevronDown, ChevronRight, Target, Clock, CheckCircle2 } from 'lucide-react';

export default function Projects() {
  const {
    projects, tasks, createProject, updateProject, deleteProject,
    selectedTaskId, setSelectedTask,
    selectedProjectId, setSelectedProject,
  } = useAppStore();

  const [showCreate, setShowCreate] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', description: '', color: PROJECT_COLORS[0], targetDeadline: '' });
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set(projects.map(p => p.id)));

  const handleCreate = async () => {
    if (!newProject.name.trim()) return;
    await createProject({
      name: newProject.name,
      description: newProject.description,
      status: 'active',
      targetDeadline: newProject.targetDeadline || null,
      color: newProject.color,
      reportingCadence: null,
    });
    setNewProject({ name: '', description: '', color: PROJECT_COLORS[0], targetDeadline: '' });
    setShowCreate(false);
  };

  const toggleExpand = (id: string) => {
    const next = new Set(expandedProjects);
    if (next.has(id)) next.delete(id); else next.add(id);
    setExpandedProjects(next);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <div className="drag-region flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800 no-drag">Projects</h1>
        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary no-drag flex items-center gap-1.5">
          <Plus size={14} /> New Project
        </button>
      </div>

      {showCreate && (
        <div className="card p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500">Name</label>
              <input className="input-field" value={newProject.name} onChange={e => setNewProject({ ...newProject, name: e.target.value })} placeholder="Project name" />
            </div>
            <div>
              <label className="text-xs text-gray-500">Target Deadline</label>
              <input className="input-field" type="date" value={newProject.targetDeadline} onChange={e => setNewProject({ ...newProject, targetDeadline: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-500">Description</label>
            <input className="input-field" value={newProject.description} onChange={e => setNewProject({ ...newProject, description: e.target.value })} />
          </div>
          <div>
            <label className="text-xs text-gray-500">Color</label>
            <div className="flex gap-2 mt-1">
              {PROJECT_COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setNewProject({ ...newProject, color: c })}
                  className={cn('w-6 h-6 rounded-full transition-transform', newProject.color === c && 'ring-2 ring-offset-2 ring-accent scale-110')}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} className="btn-primary">Create</button>
            <button onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      )}

      {/* Project List */}
      <div className="space-y-3">
        {projects.map(project => {
          const projectTasks = tasks.filter(t => t.projectId === project.id);
          const doneTasks = projectTasks.filter(t => t.status === 'done');
          const activeTasks = projectTasks.filter(t => !['done', 'cancelled'].includes(t.status));
          const totalEffort = activeTasks.reduce((s, t) => s + t.estimatedMinutes, 0);
          const expanded = expandedProjects.has(project.id);

          return (
            <div key={project.id} className="card overflow-hidden">
              <div
                className="p-4 flex items-center gap-3 cursor-pointer hover:bg-surface-0 transition-colors"
                onClick={() => toggleExpand(project.id)}
              >
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: project.color }} />
                {expanded ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium">{project.name}</h3>
                  {project.description && <p className="text-xs text-gray-500 truncate">{project.description}</p>}
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-500 flex-shrink-0">
                  <span className="flex items-center gap-1">
                    <Target size={12} />
                    {activeTasks.length} active
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    {doneTasks.length} done
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {minutesToHuman(totalEffort)}
                  </span>
                  {project.targetDeadline && (
                    <span>Due: {formatDate(project.targetDeadline)}</span>
                  )}
                </div>
              </div>

              {expanded && (
                <div className="border-t border-gray-50 px-4 py-2 space-y-1">
                  {activeTasks.length > 0 ? (
                    activeTasks.map(t => (
                      <TaskCard key={t.id} task={t} compact onSelect={() => setSelectedTask(t.id)} />
                    ))
                  ) : (
                    <p className="text-xs text-gray-400 py-3 text-center">No active tasks</p>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {projects.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">
            No projects yet. Create one to organize your tasks.
          </div>
        )}
      </div>

      {selectedTaskId && (
        <TaskDetail taskId={selectedTaskId} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
}
