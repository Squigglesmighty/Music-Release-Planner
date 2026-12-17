import { ChecklistTask, Expense, TaskCategory, Track } from '../types/release';

export function toYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayYmd(): string {
  return toYmd(new Date());
}

export function addDaysToYmd(ymd: string, offsetDays: number): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return getTodayYmd();
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + offsetDays);
  return toYmd(d);
}

export function getDaysLeft(releaseDateYmd: string, todayYmd: string = getTodayYmd()): number {
  const rParts = releaseDateYmd.split('-').map(Number);
  const tParts = todayYmd.split('-').map(Number);
  if (rParts.length !== 3 || tParts.length !== 3) return 0;
  const rUtc = Date.UTC(rParts[0], rParts[1] - 1, rParts[2]);
  const tUtc = Date.UTC(tParts[0], tParts[1] - 1, tParts[2]);
  return Math.round((rUtc - tUtc) / (1000 * 60 * 60 * 24));
}

export function formatDaysLeftLabel(daysLeft: number): string {
  if (daysLeft === 0) return 'Release day';
  if (daysLeft === 1) return '1 day left';
  if (daysLeft > 1) return `${daysLeft} days left`;
  const ago = Math.abs(daysLeft);
  return ago === 1 ? '1 day past target' : `${ago} days past target`;
}

export function isTaskOverdue(task: ChecklistTask, todayYmd: string = getTodayYmd()): boolean {
  return !task.done && task.dueDate < todayYmd;
}

export interface ProgressStats {
  percent: number;
  completedItems: number;
  totalItems: number;
  tracksDone: number;
  tracksTotal: number;
  tasksDone: number;
  tasksTotal: number;
  overdueCount: number;
}

export function calculateProgress(
  tracks: Track[],
  tasks: ChecklistTask[],
  todayYmd: string = getTodayYmd(),
): ProgressStats {
  const tracksTotal = tracks.length;
  const tracksDone = tracks.filter((t) => t.stage === 'Done').length;
  const tasksTotal = tasks.length;
  const tasksDone = tasks.filter((t) => t.done).length;
  const totalItems = tracksTotal + tasksTotal;
  const completedItems = tracksDone + tasksDone;
  const percent = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);
  const overdueCount = tasks.filter((t) => isTaskOverdue(t, todayYmd)).length;

  return {
    percent,
    completedItems,
    totalItems,
    tracksDone,
    tracksTotal,
    tasksDone,
    tasksTotal,
    overdueCount,
  };
}

export interface BudgetSummary {
  budgetCad: number;
  spentCad: number;
  remainingCad: number;
  percentUsed: number;
  isOverBudget: boolean;
}

export function calculateBudgetSummary(budgetCad: number, expenses: Expense[]): BudgetSummary {
  const spentCad = expenses.reduce((sum, item) => sum + (Number(item.amountCad) || 0), 0);
  const remainingCad = budgetCad - spentCad;
  const percentUsed =
    budgetCad <= 0 ? (spentCad > 0 ? 100 : 0) : Math.min(100, Math.round((spentCad / budgetCad) * 100));

  return {
    budgetCad,
    spentCad,
    remainingCad,
    percentUsed,
    isOverBudget: remainingCad < 0,
  };
}

export function formatCad(amount: number): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-CA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return amount < 0 ? `-$${formatted} CAD` : `$${formatted} CAD`;
}

export function formatDisplayDate(ymd: string): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export interface DefaultTaskTemplate {
  title: string;
  category: TaskCategory;
  dueDate: string;
}

export function buildDefaultChecklistTasks(releaseDateYmd: string): DefaultTaskTemplate[] {
  return [
    {
      title: 'Finalize cover artwork (3000×3000px JPG/PNG)',
      category: 'Artwork',
      dueDate: addDaysToYmd(releaseDateYmd, -28),
    },
    {
      title: 'Prepare canvas / vertical visual teaser assets',
      category: 'Artwork',
      dueDate: addDaysToYmd(releaseDateYmd, -14),
    },
    {
      title: 'Confirm track titles, BPM, keys & writer splits',
      category: 'Details',
      dueDate: addDaysToYmd(releaseDateYmd, -21),
    },
    {
      title: 'Lock ISRC / UPC codes and explicit tags',
      category: 'Details',
      dueDate: addDaysToYmd(releaseDateYmd, -18),
    },
    {
      title: 'Upload final WAV masters & artwork to distributor',
      category: 'Upload',
      dueDate: addDaysToYmd(releaseDateYmd, -14),
    },
    {
      title: 'Submit Spotify for Artists editorial playlist pitch',
      category: 'Upload',
      dueDate: addDaysToYmd(releaseDateYmd, -7),
    },
  ];
}
