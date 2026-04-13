import React, { useState } from 'react';
import { useAppStore } from '../store/app-store';
import { Plus } from 'lucide-react';

export default function QuickAdd() {
  const [title, setTitle] = useState('');
  const { createTask } = useAppStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createTask({
      title: title.trim(),
      description: '',
      projectId: null,
      category: 'research',
      priority: 'medium',
      status: 'inbox',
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
    });
    setTitle('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <div className="flex-1 relative">
        <Plus size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Quick add task..."
          className="input-field pl-9"
        />
      </div>
      <button type="submit" className="btn-primary" disabled={!title.trim()}>
        Add
      </button>
    </form>
  );
}
