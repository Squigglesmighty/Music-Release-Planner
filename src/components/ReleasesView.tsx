import { useState } from 'react';
import { Disc3, Plus, Pencil, Trash2 } from 'lucide-react';
import { Release, ReleaseBundle } from '../types/release';
import {
  calculateBudgetSummary,
  calculateProgress,
  formatCad,
  formatDaysLeftLabel,
  formatDisplayDate,
  getDaysLeft,
  getTodayYmd,
} from '../utils/releaseMetrics';

interface ReleasesViewProps {
  bundles: ReleaseBundle[];
  activeReleaseId: string | null;
  onSelectRelease: (releaseId: string) => void;
  onOpenNewRelease: () => void;
  onOpenEditRelease: (release: Release) => void;
  onDeleteRelease: (release: Release) => Promise<void>;
}

export function ReleasesView({
  bundles,
  activeReleaseId,
  onSelectRelease,
  onOpenNewRelease,
  onOpenEditRelease,
  onDeleteRelease,
}: ReleasesViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const todayYmd = getTodayYmd();

  async function handleConfirmDelete(release: Release) {
    setDeletingId(release.id);
    try {
      await onDeleteRelease(release);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Releases</h1>
          <p className="text-sm text-[#A1A1B5]">
            Select a release to manage its tracks, checklist, and CAD budget.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewRelease}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          New release
        </button>
      </div>

      {bundles.length === 0 ? (
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#1C1C27] border border-[#2E2E42] flex items-center justify-center mx-auto">
            <Disc3 className="w-6 h-6 text-[#A78BFA]" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-white">No releases yet</h2>
            <p className="text-sm text-[#A1A1B5]">
              Create your first Single, EP, or Album to start tracking production stages, release
              deadlines, and studio expenses.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewRelease}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Create first release
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {bundles.map((bundle) => {
            const { release, tracks, tasks, expenses } = bundle;
            const progress = calculateProgress(tracks, tasks, todayYmd);
            const daysLeft = getDaysLeft(release.releaseDate, todayYmd);
            const budget = calculateBudgetSummary(release.budgetCad, expenses);
            const isActive = release.id === activeReleaseId;
            const confirming = confirmDeleteId === release.id;

            return (
              <article
                key={release.id}
                className={`bg-[#13131B] border rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors ${
                  isActive ? 'border-[#8B5CF6]' : 'border-[#242434] hover:border-[#3A3A52]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectRelease(release.id)}
                      className="text-left min-w-0 flex-1 space-y-1"
                    >
                      <div className="text-xs text-[#A1A1B5]">
                        <span>{release.type}</span>
                        <span className="mx-1.5" aria-hidden="true">&middot;</span>
                        <span className="font-mono tabular-nums">
                          {formatDisplayDate(release.releaseDate)}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-white truncate">{release.title}</h2>
                    </button>

                    {isActive && (
                      <span className="text-xs font-medium text-[#A78BFA] shrink-0 pt-0.5">
                        Active
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#A1A1B5]">{formatDaysLeftLabel(daysLeft)}</span>
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {progress.percent}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#1E1E2B] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#8B5CF6] rounded-full transition-all duration-200"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-[#A1A1B5] flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
                    <span>{tracks.length} tracks</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>
                      {progress.overdueCount > 0 ? (
                        <span className="text-[#F87171]">{progress.overdueCount} overdue</span>
                      ) : (
                        `${tasks.length} tasks`
                      )}
                    </span>
                    <span aria-hidden="true">&middot;</span>
                    <span>{formatCad(budget.remainingCad)} left</span>
                  </div>
                </div>

                {confirming ? (
                  <div className="pt-4 border-t border-[#242434] space-y-3">
                    <p className="text-xs text-[#FCA5A5]">
                      Delete &ldquo;{release.title}&rdquo; and all its tracks, tasks, and expenses?
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 text-xs font-medium text-[#D4D4E0] bg-[#1C1C27] hover:bg-[#272736] rounded-lg min-h-[44px]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === release.id}
                        onClick={() => void handleConfirmDelete(release)}
                        className="px-3 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 rounded-lg min-h-[44px]"
                      >
                        {deletingId === release.id ? 'Deleting...' : 'Confirm delete'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-[#242434] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectRelease(release.id)}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1C1C27] hover:bg-[#272736] rounded-lg transition-colors min-h-[44px]"
                    >
                      {isActive ? 'Open dashboard' : 'Select release'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenEditRelease(release)}
                        aria-label={`Edit ${release.title}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27] transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(release.id)}
                        aria-label={`Delete ${release.title}`}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-[#F87171] hover:bg-[#DC2626]/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
