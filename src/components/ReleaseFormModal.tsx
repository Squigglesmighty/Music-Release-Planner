import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LIMITS, Release, RELEASE_TYPES, ReleaseType } from '../types/release';
import { addDaysToYmd, getTodayYmd } from '../utils/releaseMetrics';

interface ReleaseFormModalProps {
  isOpen: boolean;
  editingRelease: Release | null;
  onClose: () => void;
  onSave: (values: {
    title: string;
    type: ReleaseType;
    releaseDate: string;
    budgetCad: number;
  }) => Promise<void>;
}

export function ReleaseFormModal({
  isOpen,
  editingRelease,
  onClose,
  onSave,
}: ReleaseFormModalProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ReleaseType>('EP');
  const [releaseDate, setReleaseDate] = useState(addDaysToYmd(getTodayYmd(), 30));
  const [budgetCad, setBudgetCad] = useState('1500');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingRelease) {
      setTitle(editingRelease.title);
      setType(editingRelease.type);
      setReleaseDate(editingRelease.releaseDate);
      setBudgetCad(String(editingRelease.budgetCad));
    } else {
      setTitle('');
      setType('EP');
      setReleaseDate(addDaysToYmd(getTodayYmd(), 30));
      setBudgetCad('1500');
    }
  }, [isOpen, editingRelease]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Release title is required.');
      return;
    }
    if (trimmed.length > LIMITS.TITLE_MAX) {
      setError(`Release title must be ${LIMITS.TITLE_MAX} characters or fewer.`);
      return;
    }
    if (!LIMITS.DATE_PATTERN.test(releaseDate)) {
      setError('Please choose a valid release date.');
      return;
    }
    const parsedBudget = Number(budgetCad);
    if (Number.isNaN(parsedBudget) || parsedBudget < 0 || parsedBudget > LIMITS.CURRENCY_MAX) {
      setError('Budget must be 0 or higher.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: trimmed,
        type,
        releaseDate,
        budgetCad: Math.round(parsedBudget * 100) / 100,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save release.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="release-modal-title"
    >
      <div className="w-full sm:max-w-lg bg-[#13131B] border border-[#272736] rounded-t-3xl sm:rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#272736]">
          <h2 id="release-modal-title" className="text-lg font-semibold text-white">
            {editingRelease ? 'Edit release' : 'New release'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <p className="text-sm text-[#FCA5A5] bg-[#DC2626]/10 border border-[#DC2626]/40 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="release-title" className="block text-sm font-medium text-[#D4D4E0]">
              Release title
            </label>
            <input
              id="release-title"
              type="text"
              required
              maxLength={LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Midnight Signal"
              className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white placeholder-[#6B6B80] min-h-[44px]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#D4D4E0]">Release format</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B0B10] border border-[#242434] rounded-xl">
              {RELEASE_TYPES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setType(option)}
                  className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors min-h-[44px] whitespace-nowrap ${
                    type === option
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[#A1A1B5] hover:text-white'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="release-date" className="block text-sm font-medium text-[#D4D4E0]">
                Target release date
              </label>
              <input
                id="release-date"
                type="date"
                required
                value={releaseDate}
                onChange={(e) => setReleaseDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="release-budget" className="block text-sm font-medium text-[#D4D4E0]">
                Budget (CAD)
              </label>
              <input
                id="release-budget"
                type="number"
                step="0.01"
                min="0"
                max={LIMITS.CURRENCY_MAX}
                required
                value={budgetCad}
                onChange={(e) => setBudgetCad(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white font-mono tabular-nums min-h-[44px]"
              />
            </div>
          </div>

          {!editingRelease && (
            <p className="text-xs text-[#A1A1B5] leading-relaxed">
              Creating a release automatically adds default Artwork, Details, and Upload checklist
              tasks anchored to your target date.
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#D4D4E0] hover:text-white bg-[#1C1C27] hover:bg-[#272736] rounded-lg transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
            >
              {saving ? 'Saving...' : editingRelease ? 'Save changes' : 'Create release'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
