import { ArrowRight, Check, Disc3, AlertTriangle } from 'lucide-react';
import { AppSection, ReleaseBundle, TRACK_STAGES } from '../types/release';
import {
  calculateBudgetSummary,
  calculateProgress,
  formatCad,
  formatDaysLeftLabel,
  formatDisplayDate,
  getDaysLeft,
  getTodayYmd,
  isTaskOverdue,
} from '../utils/releaseMetrics';

interface DashboardViewProps {
  bundle: ReleaseBundle;
  onNavigate: (section: AppSection) => void;
  onToggleTask: (taskId: string, nextDone: boolean) => Promise<void>;
  onEditRelease: () => void;
}

export function DashboardView({
  bundle,
  onNavigate,
  onToggleTask,
  onEditRelease,
}: DashboardViewProps) {
  const { release, tracks, tasks, expenses } = bundle;
  const todayYmd = getTodayYmd();
  const progress = calculateProgress(tracks, tasks, todayYmd);
  const daysLeft = getDaysLeft(release.releaseDate, todayYmd);
  const budget = calculateBudgetSummary(release.budgetCad, expenses);
  const overdueTasks = tasks.filter((t) => isTaskOverdue(t, todayYmd));
  const upcomingTasks = tasks.filter((t) => !t.done && !isTaskOverdue(t, todayYmd)).slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Release Header Focal Anchor */}
      <section className="bg-[#13131B] border border-[#242434] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          {release.artworkUrl ? (
            <img
              src={release.artworkUrl}
              alt={`${release.title} cover artwork`}
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border border-[#2E2E42] shrink-0"
            />
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#1C1C27] border border-[#2E2E42] flex items-center justify-center shrink-0">
              <Disc3 className="w-8 h-8 text-[#A78BFA]" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#A1A1B5]">
              <span>{release.type}</span>
              <span aria-hidden="true">&middot;</span>
              <span className="font-mono tabular-nums">
                Target {formatDisplayDate(release.releaseDate)}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
              {release.title}
            </h1>
            <p className="text-sm text-[#A1A1B5]">
              <span className="font-mono tabular-nums text-white">{progress.tracksTotal}</span>{' '}
              {progress.tracksTotal === 1 ? 'track' : 'tracks'}
              <span className="mx-2 text-[#4A4A62]" aria-hidden="true">&middot;</span>
              <span className="font-mono tabular-nums text-white">{progress.tasksTotal}</span>{' '}
              checklist {progress.tasksTotal === 1 ? 'task' : 'tasks'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onEditRelease}
            className="px-4 py-2.5 text-sm font-medium text-[#E4E4EE] bg-[#1C1C27] hover:bg-[#272736] border border-[#2E2E42] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
          >
            Edit release
          </button>
          <button
            type="button"
            onClick={() => onNavigate('checklist')}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
          >
            Open checklist
          </button>
        </div>
      </section>

      {/* Primary KPI Strip: Percent Complete, Days Left, Overdue Tasks, Budget Left */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-3">
          <div className="text-xs font-medium text-[#A1A1B5]">Release progress</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-white">
              {progress.percent}%
            </span>
            <span className="text-xs font-mono tabular-nums text-[#A1A1B5]">
              {progress.completedItems}/{progress.totalItems} complete
            </span>
          </div>
          <div className="h-2 w-full bg-[#1E1E2B] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#8B5CF6] rounded-full transition-all duration-200"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <p className="text-xs text-[#8E8EA6] font-mono tabular-nums">
            {progress.tracksDone}/{progress.tracksTotal} tracks Done &middot; {progress.tasksDone}/
            {progress.tasksTotal} tasks ticked
          </p>
        </div>

        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-3">
          <div className="text-xs font-medium text-[#A1A1B5]">Release countdown</div>
          <div className="text-3xl font-bold font-mono tabular-nums text-white">
            {daysLeft >= 0 ? daysLeft : Math.abs(daysLeft)}
          </div>
          <p
            className={`text-sm font-medium ${
              daysLeft < 0
                ? 'text-[#F59E0B]'
                : daysLeft <= 7
                  ? 'text-[#A78BFA]'
                  : 'text-[#D4D4E0]'
            }`}
          >
            {formatDaysLeftLabel(daysLeft)}
          </p>
          <p className="text-xs text-[#8E8EA6] font-mono tabular-nums">
            Date: {formatDisplayDate(release.releaseDate)}
          </p>
        </div>

        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-3">
          <div className="text-xs font-medium text-[#A1A1B5]">Overdue tasks</div>
          <div className="flex items-baseline gap-2.5">
            <span
              className={`text-3xl font-bold font-mono tabular-nums ${
                progress.overdueCount > 0 ? 'text-[#F87171]' : 'text-white'
              }`}
            >
              {progress.overdueCount}
            </span>
            <span
              className={`text-xs font-medium ${
                progress.overdueCount > 0 ? 'text-[#F87171]' : 'text-[#34D399]'
              }`}
            >
              {progress.overdueCount > 0 ? 'Needs attention' : 'On schedule'}
            </span>
          </div>
          <p className="text-xs text-[#8E8EA6] leading-relaxed">
            Tasks past their due date that have not been ticked yet.
          </p>
        </div>

        <div className="bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-3">
          <div className="text-xs font-medium text-[#A1A1B5]">Budget remaining</div>
          <div
            className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums ${
              budget.isOverBudget ? 'text-[#F87171]' : 'text-white'
            }`}
          >
            {formatCad(budget.remainingCad)}
          </div>
          <p className="text-xs text-[#8E8EA6] font-mono tabular-nums">
            Spent {formatCad(budget.spentCad)} of {formatCad(budget.budgetCad)}
          </p>
          {budget.isOverBudget && (
            <p className="text-xs font-medium text-[#F87171]">Over budget</p>
          )}
        </div>
      </section>

      {/* Two-Column Studio Breakdown: Overdue / Next Tasks & Track Stages */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tasks needing action */}
        <div className="lg:col-span-7 bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">
              {overdueTasks.length > 0 ? 'Overdue checklist tasks' : 'Next checklist tasks'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('checklist')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A78BFA] hover:text-white transition-colors min-h-[44px]"
            >
              All tasks
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {overdueTasks.length === 0 && upcomingTasks.length === 0 ? (
            <div className="py-8 text-center space-y-2 border-t border-[#242434]">
              <p className="text-sm text-[#D4D4E0]">
                {tasks.length === 0
                  ? 'No checklist tasks yet for this release.'
                  : 'Every checklist task is ticked complete.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('checklist')}
                className="text-xs font-medium text-[#A78BFA] hover:underline py-2"
              >
                Manage checklist
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#242434] border-t border-[#242434]">
              {(overdueTasks.length > 0 ? overdueTasks : upcomingTasks).map((task) => {
                const overdue = isTaskOverdue(task, todayYmd);
                return (
                  <li key={task.id} className="py-3 flex items-center justify-between gap-4">
                    <button
                      type="button"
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
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-white truncate">
                          {task.title}
                        </span>
                        <span className="block text-xs text-[#8E8EA6]">
                          {task.category} &middot;{' '}
                          <span className="font-mono tabular-nums">
                            Due {formatDisplayDate(task.dueDate)}
                          </span>
                        </span>
                      </span>
                    </button>
                    {overdue && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F87171] shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Overdue
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Track Stage Pipeline */}
        <div className="lg:col-span-5 bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">Track pipeline</h2>
            <button
              type="button"
              onClick={() => onNavigate('tracks')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A78BFA] hover:text-white transition-colors min-h-[44px]"
            >
              Manage tracks
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {tracks.length === 0 ? (
            <div className="py-8 text-center space-y-3 border-t border-[#242434]">
              <p className="text-sm text-[#A1A1B5]">No tracks added to this release yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('tracks')}
                className="px-4 py-2 bg-[#1C1C27] hover:bg-[#272736] text-white text-xs font-medium rounded-lg min-h-[44px]"
              >
                Add first track
              </button>
            </div>
          ) : (
            <div className="space-y-4 border-t border-[#242434] pt-4">
              {TRACK_STAGES.map((stage) => {
                const count = tracks.filter((t) => t.stage === stage).length;
                const pct = Math.round((count / tracks.length) * 100);
                return (
                  <div key={stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#D4D4E0] font-medium">{stage}</span>
                      <span className="font-mono tabular-nums text-xs text-[#A1A1B5]">
                        {count} of {tracks.length}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1E1E2B] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          stage === 'Done' ? 'bg-[#34D399]' : 'bg-[#8B5CF6]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
