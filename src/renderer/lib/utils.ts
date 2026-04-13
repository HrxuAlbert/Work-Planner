import { format, parseISO, isToday, isTomorrow, isPast, differenceInDays } from 'date-fns';
import { Priority, TaskStatus, EnergyType } from '../../shared/types';

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return '';
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

export function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return '';
  try {
    const d = parseISO(dateStr);
    if (isToday(d)) return 'Today';
    if (isTomorrow(d)) return 'Tomorrow';
    return format(d, 'MMM d');
  } catch {
    return dateStr;
  }
}

export function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null;
  try {
    return differenceInDays(parseISO(dateStr), new Date());
  } catch {
    return null;
  }
}

export function isOverdue(dateStr: string | null): boolean {
  if (!dateStr) return false;
  try {
    return isPast(parseISO(dateStr)) && !isToday(parseISO(dateStr));
  } catch {
    return false;
  }
}

export function priorityColor(p: Priority): string {
  switch (p) {
    case 'critical': return 'text-red-600';
    case 'high': return 'text-orange-600';
    case 'medium': return 'text-blue-600';
    case 'low': return 'text-gray-500';
  }
}

export function priorityBadgeClass(p: Priority): string {
  switch (p) {
    case 'critical': return 'badge-critical';
    case 'high': return 'badge-high';
    case 'medium': return 'badge-medium';
    case 'low': return 'badge-low';
  }
}

export function statusColor(s: TaskStatus): string {
  switch (s) {
    case 'inbox': return 'bg-gray-400';
    case 'planned': return 'bg-blue-400';
    case 'in_progress': return 'bg-yellow-400';
    case 'done': return 'bg-green-400';
    case 'blocked': return 'bg-red-400';
    case 'cancelled': return 'bg-gray-300';
  }
}

export function statusLabel(s: TaskStatus): string {
  switch (s) {
    case 'inbox': return 'Inbox';
    case 'planned': return 'Planned';
    case 'in_progress': return 'In Progress';
    case 'done': return 'Done';
    case 'blocked': return 'Blocked';
    case 'cancelled': return 'Cancelled';
  }
}

export function energyLabel(e: EnergyType): string {
  return e === 'deep' ? 'Deep Work' : 'Shallow Work';
}

export function minutesToHuman(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
