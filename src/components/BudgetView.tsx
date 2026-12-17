import React, { useState } from 'react';
import { Wallet, Plus, Pencil, Trash2, X } from 'lucide-react';
import { Expense, LIMITS } from '../types/release';
import {
  calculateBudgetSummary,
  formatCad,
  formatDisplayDate,
  getTodayYmd,
} from '../utils/releaseMetrics';

interface BudgetViewProps {
  releaseTitle: string;
  budgetCad: number;
  expenses: Expense[];
  onEditReleaseBudget: () => void;
  onCreateExpense: (input: {
    description: string;
    amountCad: number;
    date: string;
  }) => Promise<void>;
  onUpdateExpense: (
    expenseId: string,
    input: {
      description: string;
      amountCad: number;
      date: string;
    },
  ) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export function BudgetView({
  releaseTitle,
  budgetCad,
  expenses,
  onEditReleaseBudget,
  onCreateExpense,
  onUpdateExpense,
  onDeleteExpense,
}: BudgetViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [description, setDescription] = useState('');
  const [amountCad, setAmountCad] = useState('');
  const [date, setDate] = useState(getTodayYmd());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const summary = calculateBudgetSummary(budgetCad, expenses);

  function openAddModal() {
    setEditingExpense(null);
    setDescription('');
    setAmountCad('');
    setDate(getTodayYmd());
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(expense: Expense) {
    setEditingExpense(expense);
    setDescription(expense.description);
    setAmountCad(String(expense.amountCad));
    setDate(expense.date);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const trimmed = description.trim();
    const parsedAmount = Number(amountCad);

    if (!trimmed || trimmed.length > LIMITS.EXPENSE_DESC_MAX) {
      setFormError(`Description must be 1 to ${LIMITS.EXPENSE_DESC_MAX} characters.`);
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount < 0 || parsedAmount > LIMITS.CURRENCY_MAX) {
      setFormError('Amount in CAD must be 0 or higher.');
      return;
    }
    if (!LIMITS.DATE_PATTERN.test(date)) {
      setFormError('Please select a valid date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        description: trimmed,
        amountCad: Math.round(parsedAmount * 100) / 100,
        date,
      };
      if (editingExpense) {
        await onUpdateExpense(editingExpense.id, payload);
      } else {
        await onCreateExpense(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Budget</h1>
          <p className="text-sm text-[#A1A1B5]">{releaseTitle} &middot; Amounts in CAD</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onEditReleaseBudget}
            className="px-4 py-2.5 bg-[#1C1C27] hover:bg-[#272736] border border-[#2E2E42] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
          >
            Edit budget
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add expense
          </button>
        </div>
      </div>

      {/* Budget Summary Strip */}
      <section className="bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#A1A1B5]">Total budget</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-white">
              {formatCad(summary.budgetCad)}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-[#A1A1B5]">Total expenses</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-white">
              {formatCad(summary.spentCad)}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-medium text-[#A1A1B5]">Amount left</div>
            <div
              className={`text-2xl font-bold font-mono tabular-nums ${
                summary.isOverBudget ? 'text-[#F87171]' : 'text-[#34D399]'
              }`}
            >
              {formatCad(summary.remainingCad)}
            </div>
            {summary.isOverBudget && (
              <div className="text-xs font-medium text-[#F87171]">Over budget</div>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#242434]">
          <div className="flex items-center justify-between text-xs text-[#A1A1B5]">
            <span>Budget used</span>
            <span className="font-mono tabular-nums">{summary.percentUsed}%</span>
          </div>
          <div className="h-2 w-full bg-[#1E1E2B] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                summary.isOverBudget ? 'bg-[#DC2626]' : 'bg-[#8B5CF6]'
              }`}
              style={{ width: `${summary.percentUsed}%` }}
            />
          </div>
        </div>
      </section>

      {expenses.length === 0 ? (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#1C1C27] border border-[#2E2E42] flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6 text-[#A78BFA]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-white">No expenses logged yet</h2>
            <p className="text-sm text-[#A1A1B5]">
              Log studio sessions, mixing, mastering, artwork, or distribution costs in CAD to
              track what remains in your budget.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Log first expense
          </button>
        </div>
      ) : (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl divide-y divide-[#242434]">
          {expenses.map((expense) => (
            <div
              key={expense.id}
              className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#191924] transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-sm font-medium text-white truncate">{expense.description}</div>
                <div className="text-xs font-mono tabular-nums text-[#8E8EA6]">
                  {formatDisplayDate(expense.date)}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-semibold font-mono tabular-nums text-white">
                  {formatCad(expense.amountCad)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(expense)}
                    aria-label={`Edit ${expense.description}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#242434]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteExpense(expense.id)}
                    aria-label={`Delete ${expense.description}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-[#F87171] hover:bg-[#DC2626]/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="expense-modal-title"
        >
          <div className="w-full sm:max-w-lg bg-[#13131B] border border-[#272736] rounded-t-3xl sm:rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#272736]">
              <h2 id="expense-modal-title" className="text-lg font-semibold text-white">
                {editingExpense ? 'Edit expense' : 'Add expense'}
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
                <label
                  htmlFor="expense-description"
                  className="block text-sm font-medium text-[#D4D4E0]"
                >
                  Description
                </label>
                <input
                  id="expense-description"
                  type="text"
                  required
                  maxLength={LIMITS.EXPENSE_DESC_MAX}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. EP mastering deposit"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white placeholder-[#6B6B80] min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="expense-amount"
                    className="block text-sm font-medium text-[#D4D4E0]"
                  >
                    Amount (CAD)
                  </label>
                  <input
                    id="expense-amount"
                    type="number"
                    step="0.01"
                    min="0"
                    max={LIMITS.CURRENCY_MAX}
                    required
                    value={amountCad}
                    onChange={(e) => setAmountCad(e.target.value)}
                    placeholder="250.00"
                    className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="expense-date" className="block text-sm font-medium text-[#D4D4E0]">
                    Date
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
                  />
                </div>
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
                  {saving ? 'Saving...' : editingExpense ? 'Save expense' : 'Add expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
