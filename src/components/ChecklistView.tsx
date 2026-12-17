import React, { useState } from 'react';
import { Check, CheckSquare, Plus, Pencil, Trash2, AlertTriangle, X } from 'lucide-react';
import {
  ChecklistTask,
  LIMITS,
  TASK_CATEGORIES,
  TaskCategory,
} from '../types/release';
import { formatDisplayDate, getTodayYmd, isTaskOverdue } from '../utils/releaseMetrics';

interface ChecklistViewProps {
  releaseTitle: string;
  releaseDate: string;
  tasks: ChecklistTask[];
  onCreateTask: (input: {
    title: string;
    category: TaskCategory;
    dueDate: string;
    done: boolean;
  }) => Promise<void>;
  onUpdateTask: (
    taskId: string,
    input: {
      title: string;
      category: TaskCategory;
      dueDate: string;
      done: boolean;
    },
  ) => Promise<void>;
  onToggleTask: (taskId: string, done: boolean) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

export function ChecklistView({
  releaseTitle,
  releaseDate,
  tasks,
  onCreateTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
}: ChecklistViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | TaskCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ChecklistTask | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Artwork');
  const [dueDate, setDueDate] = useState(releaseDate);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const todayYmd = getTodayYmd();

  function openAddModal() {
    setEditingTask(null);
    setTitle('');
    setCategory('Artwork');
    setDueDate(releaseDate);
    setDone(false);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(task: ChecklistTask) {
    setEditingTask(task);
    setTitle(task.title);
    setCategory(task.category);
    setDueDate(task.dueDate);
    setDone(task.done);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmed = title.trim();
    if (!trimmed || trimmed.length > LIMITS.TASK_TITLE_MAX) {
      setFormError(`Task title must be 1 to ${LIMITS.TASK_TITLE_MAX} characters.`);
      return;
    }
    if (!LIMITS.DATE_PATTERN.test(dueDate)) {
      setFormError('Please enter a valid due date.');
      return;
    }

    setSaving(true);
    try {
      const payload = { title: trimmed, category, dueDate, done };
      if (editingTask) {
        await onUpdateTask(editingTask.id, payload);
      } else {
        await onCreateTask(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save checklist task.');
    } finally {
      setSaving(false);
    }
  }

  const filteredTasks =
    categoryFilter === 'All' ? tasks : tasks.filter((t) => t.category === categoryFilter);

  const doneCount = tasks.filter((t) => t.done).length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t, todayYmd)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Checklist</h1>
          <p className="text-sm text-[#A1A1B5]">
            {releaseTitle} &middot;{' '}
            <span className="font-mono tabular-nums">
              {doneCount}/{tasks.length} ticked
            </span>
            {overdueCount > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">&middot;</span>
                <span className="text-[#F87171] font-mono tabular-nums">
                  {overdueCount} overdue
                </span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add task
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1 p-1 bg-[#13131B] border border-[#242434] rounded-xl overflow-x-auto">
        {(['All', ...TASK_CATEGORIES] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setCategoryFilter(option)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              categoryFilter === option
                ? 'bg-[#8B5CF6] text-white'
                : 'text-[#A1A1B5] hover:text-white'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      {tasks.length === 0 ? (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#1C1C27] border border-[#2E2E42] flex items-center justify-center mx-auto">
            <CheckSquare className="w-6 h-6 text-[#A78BFA]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-white">No checklist tasks yet</h2>
            <p className="text-sm text-[#A1A1B5]">
              Add tasks for artwork, metadata details, or distributor uploads with due dates.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add first task
          </button>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm text-[#D4D4E0]">No tasks in the {categoryFilter} category.</p>
          <button
            type="button"
            onClick={() => setCategoryFilter('All')}
            className="text-xs font-medium text-[#A78BFA] hover:underline py-2"
          >
            Show all tasks
          </button>
        </div>
      ) : (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl divide-y divide-[#242434]">
          {filteredTasks.map((task) => {
            const overdue = isTaskOverdue(task, todayYmd);
            return (
              <div
                key={task.id}
                className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-[#191924] transition-colors"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.done}
                  onClick={() => void onToggleTask(task.id, !task.done)}
                  className="flex items-center gap-3.5 text-left min-w-0 flex-1 min-h-[44px]"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      task.done
                        ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                        : 'border-[#484862] bg-[#0B0B10]'
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5" />}
                  </span>

                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span
                      className={`block text-sm font-medium ${
                        task.done ? 'line-through text-[#7E7E96]' : 'text-white'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8E8EA6]">
                      <span>{task.category}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span
                        className={`font-mono tabular-nums ${
                          overdue ? 'text-[#F87171]' : ''
                        }`}
                      >
                        Due {formatDisplayDate(task.dueDate)}
                      </span>
                      {overdue && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#F87171]">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            Overdue
                          </span>
                        </>
                      )}
                      {task.done && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span className="text-[#34D399]">Completed</span>
                        </>
                      )}
                    </span>
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    aria-label={`Edit ${task.title}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#242434]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteTask(task.id)}
                    aria-label={`Delete ${task.title}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-[#F87171] hover:bg-[#DC2626]/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Task Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-modal-title"
        >
          <div className="w-full sm:max-w-lg bg-[#13131B] border border-[#272736] rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#272736]">
              <h2 id="task-modal-title" className="text-lg font-semibold text-white">
                {editingTask ? 'Edit task' : 'Add checklist task'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <p className="text-sm text-[#FCA5A5] bg-[#DC2626]/10 border border-[#DC2626]/40 rounded-lg px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div className="space-y-1.5">
                <label htmlFor="task-title" className="block text-sm font-medium text-[#D4D4E0]">
                  Task title
                </label>
                <input
                  id="task-title"
                  type="text"
                  required
                  maxLength={LIMITS.TASK_TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Upload final WAV masters to distributor"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white placeholder-[#6B6B80] min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-[#D4D4E0]">Category</span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-[#0B0B10] border border-[#242434] rounded-xl">
                  {TASK_CATEGORIES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setCategory(option)}
                      className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors min-h-[40px] ${
                        category === option
                          ? 'bg-[#8B5CF6] text-white'
                          : 'text-[#A1A1B5] hover:text-white'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="task-due-date" className="block text-sm font-medium text-[#D4D4E0]">
                  Due date
                </label>
                <input
                  id="task-due-date"
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#D4D4E0] bg-[#1C1C27] hover:bg-[#272736] rounded-lg min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 rounded-lg min-h-[44px]"
                >
                  {saving ? 'Saving...' : editingTask ? 'Save task' : 'Add task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
