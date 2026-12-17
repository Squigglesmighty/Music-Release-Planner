import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  CheckSquare,
  Disc3,
  LayoutDashboard,
  LogOut,
  Menu,
  Music2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Wallet,
  X,
  AlertCircle,
} from 'lucide-react';
import { auth, parseFirestoreErrorMessage } from './lib/firebase';
import { createDemoReleaseBundle } from './data/demoData';
import {
  AppSection,
  ChecklistTask,
  Expense,
  Release,
  ReleaseBundle,
  ReleaseType,
  TaskCategory,
  Track,
  TrackStage,
} from './types/release';
import { buildDefaultChecklistTasks } from './utils/releaseMetrics';
import * as releaseService from './services/releaseService';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { ReleasesView } from './components/ReleasesView';
import { TracksView } from './components/TracksView';
import { ChecklistView } from './components/ChecklistView';
import { BudgetView } from './components/BudgetView';
import { ReleaseFormModal } from './components/ReleaseFormModal';
import { PrivacyModal } from './components/PrivacyModal';

const NAV_ITEMS: { id: AppSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tracks', label: 'Tracks', icon: Music2 },
  { id: 'checklist', label: 'Checklist', icon: CheckSquare },
  { id: 'budget', label: 'Budget', icon: Wallet },
  { id: 'releases', label: 'Releases', icon: Disc3 },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [bundles, setBundles] = useState<ReleaseBundle[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [section, setSection] = useState<AppSection>('dashboard');
  const [activeReleaseId, setActiveReleaseId] = useState<string | null>(null);

  const [releaseModalOpen, setReleaseModalOpen] = useState(false);
  const [editingRelease, setEditingRelease] = useState<Release | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadUserWorkspace = useCallback(async (uid: string) => {
    setLoadingData(true);
    setErrorBanner(null);
    try {
      const loaded = await releaseService.fetchUserReleases(uid);
      setBundles(loaded);
      setActiveReleaseId((prev) => {
        if (prev && loaded.some((b) => b.release.id === prev)) return prev;
        return loaded[0]?.release.id ?? null;
      });
      if (loaded.length === 0) {
        setSection('releases');
      } else {
        setSection((prev) => (prev === 'releases' ? 'dashboard' : prev));
      }
    } catch (err) {
      setErrorBanner(parseFirestoreErrorMessage(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setIsDemoMode(false);
        void loadUserWorkspace(nextUser.uid);
      } else {
        setBundles([]);
        setActiveReleaseId(null);
      }
    });
    return unsubscribe;
  }, [loadUserWorkspace]);

  function handleEnterDemo() {
    const demoBundle = createDemoReleaseBundle();
    setIsDemoMode(true);
    setBundles([demoBundle]);
    setActiveReleaseId(demoBundle.release.id);
    setSection('dashboard');
    setErrorBanner(null);
  }

  function handleResetDemo() {
    const fresh = createDemoReleaseBundle();
    setBundles([fresh]);
    setActiveReleaseId(fresh.release.id);
    setSection('dashboard');
    setMobileMenuOpen(false);
  }

  function handleExitDemo() {
    setIsDemoMode(false);
    setBundles([]);
    setActiveReleaseId(null);
    setMobileMenuOpen(false);
  }

  async function handleSignOut() {
    setMobileMenuOpen(false);
    setErrorBanner(null);
    try {
      await signOut(auth);
      setBundles([]);
      setActiveReleaseId(null);
      setIsDemoMode(false);
    } catch (err) {
      setErrorBanner(parseFirestoreErrorMessage(err));
    }
  }

  const activeBundle = useMemo(() => {
    if (bundles.length === 0) return null;
    return bundles.find((b) => b.release.id === activeReleaseId) ?? bundles[0];
  }, [bundles, activeReleaseId]);

  // --- Release CRUD ---
  async function handleSaveRelease(values: {
    title: string;
    type: ReleaseType;
    releaseDate: string;
    budgetCad: number;
  }) {
    setErrorBanner(null);
    if (isDemoMode) {
      if (editingRelease) {
        setBundles((prev) =>
          prev.map((b) =>
            b.release.id === editingRelease.id
              ? { ...b, release: { ...b.release, ...values } }
              : b,
          ),
        );
      } else {
        const newId = `demo-rel-${Date.now()}`;
        const defaultTasks: ChecklistTask[] = buildDefaultChecklistTasks(values.releaseDate).map(
          (tpl, idx) => ({
            id: `demo-task-${Date.now()}-${idx}`,
            ownerId: 'demo-artist',
            releaseId: newId,
            title: tpl.title,
            category: tpl.category,
            dueDate: tpl.dueDate,
            done: false,
          }),
        );
        const created: ReleaseBundle = {
          release: {
            id: newId,
            ownerId: 'demo-artist',
            ...values,
          },
          tracks: [],
          tasks: defaultTasks,
          expenses: [],
        };
        setBundles((prev) => [...prev, created]);
        setActiveReleaseId(newId);
        setSection('dashboard');
      }
      return;
    }

    if (!user) return;
    try {
      if (editingRelease) {
        await releaseService.updateRelease(editingRelease.id, values);
        setBundles((prev) =>
          prev.map((b) =>
            b.release.id === editingRelease.id
              ? { ...b, release: { ...b.release, ...values } }
              : b,
          ),
        );
      } else {
        const created = await releaseService.createReleaseWithDefaults(user.uid, values);
        setBundles((prev) =>
          [...prev, created].sort((a, b) =>
            a.release.releaseDate.localeCompare(b.release.releaseDate),
          ),
        );
        setActiveReleaseId(created.release.id);
        setSection('dashboard');
      }
    } catch (err) {
      const msg = parseFirestoreErrorMessage(err);
      setErrorBanner(msg);
      throw new Error(msg);
    }
  }

  async function handleDeleteRelease(release: Release) {
    setErrorBanner(null);
    if (isDemoMode) {
      const remaining = bundles.filter((b) => b.release.id !== release.id);
      setBundles(remaining);
      if (activeReleaseId === release.id) {
        setActiveReleaseId(remaining[0]?.release.id ?? null);
      }
      return;
    }

    if (!user) return;
    try {
      await releaseService.deleteReleaseCascade(user.uid, release.id);
      const remaining = bundles.filter((b) => b.release.id !== release.id);
      setBundles(remaining);
      if (activeReleaseId === release.id) {
        setActiveReleaseId(remaining[0]?.release.id ?? null);
      }
    } catch (err) {
      setErrorBanner(parseFirestoreErrorMessage(err));
    }
  }

  // --- Track CRUD ---
  async function handleCreateTrack(input: {
    title: string;
    bpm: number;
    musicalKey: string;
    length: string;
    stage: TrackStage;
  }) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (isDemoMode) {
      const created: Track = {
        id: `demo-track-${Date.now()}`,
        ownerId: 'demo-artist',
        releaseId: relId,
        ...input,
      };
      setBundles((prev) =>
        prev.map((b) => (b.release.id === relId ? { ...b, tracks: [...b.tracks, created] } : b)),
      );
      return;
    }

    if (!user) return;
    try {
      const created = await releaseService.createTrack(user.uid, relId, input);
      setBundles((prev) =>
        prev.map((b) => (b.release.id === relId ? { ...b, tracks: [...b.tracks, created] } : b)),
      );
    } catch (err) {
      const msg = parseFirestoreErrorMessage(err);
      setErrorBanner(msg);
      throw new Error(msg);
    }
  }

  async function handleUpdateTrack(
    trackId: string,
    input: {
      title: string;
      bpm: number;
      musicalKey: string;
      length: string;
      stage: TrackStage;
    },
  ) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.updateTrack(relId, trackId, input);
      } catch (err) {
        const msg = parseFirestoreErrorMessage(err);
        setErrorBanner(msg);
        throw new Error(msg);
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? {
              ...b,
              tracks: b.tracks.map((t) => (t.id === trackId ? { ...t, ...input } : t)),
            }
          : b,
      ),
    );
  }

  async function handleChangeTrackStage(trackId: string, stage: TrackStage) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.updateTrackStage(relId, trackId, stage);
      } catch (err) {
        setErrorBanner(parseFirestoreErrorMessage(err));
        return;
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? {
              ...b,
              tracks: b.tracks.map((t) => (t.id === trackId ? { ...t, stage } : t)),
            }
          : b,
      ),
    );
  }

  async function handleDeleteTrack(trackId: string) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.deleteTrack(relId, trackId);
      } catch (err) {
        setErrorBanner(parseFirestoreErrorMessage(err));
        return;
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? { ...b, tracks: b.tracks.filter((t) => t.id !== trackId) }
          : b,
      ),
    );
  }

  // --- Checklist Task CRUD ---
  async function handleCreateTask(input: {
    title: string;
    category: TaskCategory;
    dueDate: string;
    done: boolean;
  }) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (isDemoMode) {
      const created: ChecklistTask = {
        id: `demo-task-${Date.now()}`,
        ownerId: 'demo-artist',
        releaseId: relId,
        ...input,
      };
      setBundles((prev) =>
        prev.map((b) =>
          b.release.id === relId
            ? {
                ...b,
                tasks: [...b.tasks, created].sort((a, c) => a.dueDate.localeCompare(c.dueDate)),
              }
            : b,
        ),
      );
      return;
    }

    if (!user) return;
    try {
      const created = await releaseService.createTask(user.uid, relId, input);
      setBundles((prev) =>
        prev.map((b) =>
          b.release.id === relId
            ? {
                ...b,
                tasks: [...b.tasks, created].sort((a, c) => a.dueDate.localeCompare(c.dueDate)),
              }
            : b,
        ),
      );
    } catch (err) {
      const msg = parseFirestoreErrorMessage(err);
      setErrorBanner(msg);
      throw new Error(msg);
    }
  }

  async function handleUpdateTask(
    taskId: string,
    input: {
      title: string;
      category: TaskCategory;
      dueDate: string;
      done: boolean;
    },
  ) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.updateTask(relId, taskId, input);
      } catch (err) {
        const msg = parseFirestoreErrorMessage(err);
        setErrorBanner(msg);
        throw new Error(msg);
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? {
              ...b,
              tasks: b.tasks
                .map((t) => (t.id === taskId ? { ...t, ...input } : t))
                .sort((a, c) => a.dueDate.localeCompare(c.dueDate)),
            }
          : b,
      ),
    );
  }

  async function handleToggleTask(taskId: string, done: boolean) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.toggleTaskDone(relId, taskId, done);
      } catch (err) {
        setErrorBanner(parseFirestoreErrorMessage(err));
        return;
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? {
              ...b,
              tasks: b.tasks.map((t) => (t.id === taskId ? { ...t, done } : t)),
            }
          : b,
      ),
    );
  }

  async function handleDeleteTask(taskId: string) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.deleteTask(relId, taskId);
      } catch (err) {
        setErrorBanner(parseFirestoreErrorMessage(err));
        return;
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? { ...b, tasks: b.tasks.filter((t) => t.id !== taskId) }
          : b,
      ),
    );
  }

  // --- Expense CRUD ---
  async function handleCreateExpense(input: {
    description: string;
    amountCad: number;
    date: string;
  }) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (isDemoMode) {
      const created: Expense = {
        id: `demo-exp-${Date.now()}`,
        ownerId: 'demo-artist',
        releaseId: relId,
        ...input,
      };
      setBundles((prev) =>
        prev.map((b) =>
          b.release.id === relId
            ? {
                ...b,
                expenses: [created, ...b.expenses].sort((a, c) => c.date.localeCompare(a.date)),
              }
            : b,
        ),
      );
      return;
    }

    if (!user) return;
    try {
      const created = await releaseService.createExpense(user.uid, relId, input);
      setBundles((prev) =>
        prev.map((b) =>
          b.release.id === relId
            ? {
                ...b,
                expenses: [created, ...b.expenses].sort((a, c) => c.date.localeCompare(a.date)),
              }
            : b,
        ),
      );
    } catch (err) {
      const msg = parseFirestoreErrorMessage(err);
      setErrorBanner(msg);
      throw new Error(msg);
    }
  }

  async function handleUpdateExpense(
    expenseId: string,
    input: {
      description: string;
      amountCad: number;
      date: string;
    },
  ) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.updateExpense(relId, expenseId, input);
      } catch (err) {
        const msg = parseFirestoreErrorMessage(err);
        setErrorBanner(msg);
        throw new Error(msg);
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? {
              ...b,
              expenses: b.expenses
                .map((e) => (e.id === expenseId ? { ...e, ...input } : e))
                .sort((a, c) => c.date.localeCompare(a.date)),
            }
          : b,
      ),
    );
  }

  async function handleDeleteExpense(expenseId: string) {
    if (!activeBundle) return;
    const relId = activeBundle.release.id;
    setErrorBanner(null);

    if (!isDemoMode) {
      try {
        await releaseService.deleteExpense(relId, expenseId);
      } catch (err) {
        setErrorBanner(parseFirestoreErrorMessage(err));
        return;
      }
    }

    setBundles((prev) =>
      prev.map((b) =>
        b.release.id === relId
          ? { ...b, expenses: b.expenses.filter((e) => e.id !== expenseId) }
          : b,
      ),
    );
  }

  // --- Initial Auth Loading Gate ---
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0B10] flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-[#13131B] border border-[#242434] rounded-2xl p-6 space-y-4">
          <div className="h-5 w-32 bg-[#1E1E2B] rounded animate-pulse" />
          <div className="h-4 w-56 bg-[#1E1E2B] rounded animate-pulse" />
          <div className="h-10 w-full bg-[#1E1E2B] rounded-lg animate-pulse" />
        </div>
      </div>
    );
  }

  // --- Unauthenticated Gate (Sign In or Try Demo) ---
  if (!user && !isDemoMode) {
    return (
      <>
        <AuthScreen onEnterDemo={handleEnterDemo} onOpenPrivacy={() => setPrivacyOpen(true)} />
        <PrivacyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      </>
    );
  }

  const currentSectionLabel = NAV_ITEMS.find((item) => item.id === section)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F6] flex flex-col lg:flex-row">
      {/* Desktop Studio Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-[#13131B] border-r border-[#242434]">
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#242434]">
          <Disc3 className="w-5 h-5 text-[#A78BFA]" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-white">CueSheet</span>
        </div>

        {/* Active Release Selector */}
        <div className="p-4 border-b border-[#242434] space-y-2">
          <label htmlFor="desktop-release-select" className="block text-xs font-medium text-[#8E8EA6]">
            Active release
          </label>
          {bundles.length > 0 ? (
            <select
              id="desktop-release-select"
              value={activeBundle?.release.id ?? ''}
              onChange={(e) => setActiveReleaseId(e.target.value)}
              className="w-full px-3 py-2 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white min-h-[44px]"
            >
              {bundles.map((b) => (
                <option key={b.release.id} value={b.release.id}>
                  {b.release.title} ({b.release.type})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-[#7E7E96] py-2">No releases created</p>
          )}
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 p-3 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            const disabled = item.id !== 'releases' && !activeBundle;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                  active
                    ? 'bg-[#8B5CF6]/15 text-white'
                    : disabled
                      ? 'text-[#55556B] cursor-not-allowed'
                      : 'text-[#A1A1B5] hover:text-white hover:bg-[#1C1C27]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#A78BFA]' : ''}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Account & Privacy */}
        <div className="p-4 border-t border-[#242434] space-y-3">
          <div className="text-xs text-[#A1A1B5] truncate">
            {isDemoMode ? 'Sample 4-track EP demo' : user?.email || 'Signed-in artist'}
          </div>

          <div className="flex flex-col gap-1.5">
            {isDemoMode ? (
              <>
                <button
                  type="button"
                  onClick={handleExitDemo}
                  className="w-full px-3.5 py-2 text-xs font-semibold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-lg transition-colors min-h-[40px]"
                >
                  Sign in to save releases
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#D4D4E0] hover:text-white hover:bg-[#1C1C27] rounded-lg transition-colors min-h-[40px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset demo data
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#D4D4E0] hover:text-white hover:bg-[#1C1C27] rounded-lg transition-colors min-h-[40px]"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Sign out
              </button>
            )}

            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs text-[#8E8EA6] hover:text-white rounded-lg transition-colors min-h-[40px]"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Privacy Policy
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Mobile Top Bar (compact 56px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#13131B]/95 backdrop-blur-md border-b border-[#242434] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Disc3 className="w-5 h-5 text-[#A78BFA] shrink-0" aria-hidden="true" />
            <span className="text-base font-bold text-white truncate">
              {activeBundle ? activeBundle.release.title : 'CueSheet'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingRelease(null);
                setReleaseModalOpen(true);
              }}
              aria-label="New release"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A78BFA] hover:bg-[#1C1C27]"
            >
              <Plus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open studio menu"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#D4D4E0] hover:bg-[#1C1C27]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Desktop Top Context Bar */}
        <header className="hidden lg:flex h-16 px-8 border-b border-[#242434] items-center justify-between gap-8 bg-[#0B0B10]">
          <div className="text-sm text-[#8E8EA6] flex items-center gap-2 truncate">
            <span>Releases</span>
            {activeBundle && section !== 'releases' && (
              <>
                <span aria-hidden="true">/</span>
                <span className="text-[#D4D4E0] truncate">{activeBundle.release.title}</span>
              </>
            )}
            <span aria-hidden="true">/</span>
            <span className="text-white font-medium">{currentSectionLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingRelease(null);
              setReleaseModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New release
          </button>
        </header>

        {/* Demo Mode Strip */}
        {isDemoMode && (
          <div className="bg-[#8B5CF6]/10 border-b border-[#8B5CF6]/25 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[#DDD6FE]">
              Demo workspace — changes stay in this browser session until you sign in.
            </span>
            <button
              type="button"
              onClick={handleExitDemo}
              className="font-semibold text-white hover:underline whitespace-nowrap"
            >
              Sign in or register
            </button>
          </div>
        )}

        {/* Error Banner */}
        {errorBanner && (
          <div
            className="mx-4 sm:mx-8 mt-4 p-3.5 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/40 flex items-center justify-between gap-3 text-sm text-[#FCA5A5]"
            role="alert"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0" />
              <span className="truncate">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#DC2626]/20 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {loadingData ? (
            <div className="space-y-6">
              <div className="h-32 bg-[#13131B] border border-[#242434] rounded-2xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-36 bg-[#13131B] border border-[#242434] rounded-2xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : section === 'releases' || !activeBundle ? (
            <ReleasesView
              bundles={bundles}
              activeReleaseId={activeBundle?.release.id ?? null}
              onSelectRelease={(id) => {
                setActiveReleaseId(id);
                setSection('dashboard');
              }}
              onOpenNewRelease={() => {
                setEditingRelease(null);
                setReleaseModalOpen(true);
              }}
              onOpenEditRelease={(rel) => {
                setEditingRelease(rel);
                setReleaseModalOpen(true);
              }}
              onDeleteRelease={handleDeleteRelease}
            />
          ) : section === 'dashboard' ? (
            <DashboardView
              bundle={activeBundle}
              onNavigate={setSection}
              onToggleTask={handleToggleTask}
              onEditRelease={() => {
                setEditingRelease(activeBundle.release);
                setReleaseModalOpen(true);
              }}
            />
          ) : section === 'tracks' ? (
            <TracksView
              releaseTitle={activeBundle.release.title}
              tracks={activeBundle.tracks}
              onCreateTrack={handleCreateTrack}
              onUpdateTrack={handleUpdateTrack}
              onChangeStage={handleChangeTrackStage}
              onDeleteTrack={handleDeleteTrack}
            />
          ) : section === 'checklist' ? (
            <ChecklistView
              releaseTitle={activeBundle.release.title}
              releaseDate={activeBundle.release.releaseDate}
              tasks={activeBundle.tasks}
              onCreateTask={handleCreateTask}
              onUpdateTask={handleUpdateTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          ) : (
            <BudgetView
              releaseTitle={activeBundle.release.title}
              budgetCad={activeBundle.release.budgetCad}
              expenses={activeBundle.expenses}
              onEditReleaseBudget={() => {
                setEditingRelease(activeBundle.release);
                setReleaseModalOpen(true);
              }}
              onCreateExpense={handleCreateExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#13131B]/95 backdrop-blur-md border-t border-[#242434] grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          const disabled = item.id !== 'releases' && !activeBundle;
          return (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() => setSection(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'text-[#A78BFA]'
                  : disabled
                    ? 'text-[#484862]'
                    : 'text-[#8E8EA6] hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Drawer Sheet */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Studio menu"
        >
          <div className="w-full bg-[#13131B] border-t border-[#272736] rounded-t-3xl p-6 space-y-5">
            <div className="w-10 h-1.5 bg-[#323246] rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Studio account</div>
                <div className="text-xs text-[#A1A1B5] truncate">
                  {isDemoMode ? 'Sample 4-track EP demo' : user?.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#A1A1B5] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bundles.length > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="mobile-release-select" className="block text-xs text-[#8E8EA6]">
                  Switch active release
                </label>
                <select
                  id="mobile-release-select"
                  value={activeBundle?.release.id ?? ''}
                  onChange={(e) => {
                    setActiveReleaseId(e.target.value);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] rounded-lg text-sm text-white min-h-[44px]"
                >
                  {bundles.map((b) => (
                    <option key={b.release.id} value={b.release.id}>
                      {b.release.title} ({b.release.type})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-[#242434]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPrivacyOpen(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 bg-[#1C1C27] text-sm font-medium text-white rounded-xl min-h-[44px]"
              >
                <ShieldCheck className="w-4 h-4 text-[#A78BFA]" aria-hidden="true" />
                Privacy Policy
              </button>

              {isDemoMode ? (
                <>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-[#1C1C27] text-sm font-medium text-white rounded-xl min-h-[44px]"
                  >
                    <RotateCcw className="w-4 h-4 text-[#A78BFA]" aria-hidden="true" />
                    Reset demo data
                  </button>
                  <button
                    type="button"
                    onClick={handleExitDemo}
                    className="w-full py-3 bg-[#8B5CF6] text-sm font-semibold text-white rounded-xl min-h-[44px]"
                  >
                    Sign in to save releases
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-[#DC2626]/15 text-sm font-medium text-[#FCA5A5] rounded-xl min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Sign out
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ReleaseFormModal
        isOpen={releaseModalOpen}
        editingRelease={editingRelease}
        onClose={() => setReleaseModalOpen(false)}
        onSave={handleSaveRelease}
      />

      <PrivacyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
}
