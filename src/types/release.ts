export type ReleaseType = 'Single' | 'EP' | 'Album';
export type TrackStage = 'Writing' | 'Mixing' | 'Mastering' | 'Done';
export type TaskCategory = 'Artwork' | 'Details' | 'Upload' | 'Other';

export const RELEASE_TYPES: ReleaseType[] = ['Single', 'EP', 'Album'];
export const TRACK_STAGES: TrackStage[] = ['Writing', 'Mixing', 'Mastering', 'Done'];
export const TASK_CATEGORIES: TaskCategory[] = ['Artwork', 'Details', 'Upload', 'Other'];

// Blueprint validation constants (synchronized with firebase-blueprint.json & firestore.rules)
export const LIMITS = {
  TITLE_MAX: 120,
  TASK_TITLE_MAX: 160,
  EXPENSE_DESC_MAX: 160,
  KEY_MAX: 24,
  BPM_MIN: 20,
  BPM_MAX: 350,
  CURRENCY_MAX: 10000000,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  LENGTH_PATTERN: /^\d{1,3}:[0-5]\d$/,
} as const;

export interface Release {
  id: string;
  ownerId: string;
  title: string;
  type: ReleaseType;
  releaseDate: string; // YYYY-MM-DD
  budgetCad: number;
  artworkUrl?: string; // Client-only visual for sample EP demo
  createdAt?: string;
  updatedAt?: string;
}

export interface Track {
  id: string;
  ownerId: string;
  releaseId: string;
  title: string;
  bpm: number;
  musicalKey: string;
  length: string; // M:SS or MM:SS
  stage: TrackStage;
}

export interface ChecklistTask {
  id: string;
  ownerId: string;
  releaseId: string;
  title: string;
  category: TaskCategory;
  dueDate: string; // YYYY-MM-DD
  done: boolean;
}

export interface Expense {
  id: string;
  ownerId: string;
  releaseId: string;
  description: string;
  amountCad: number;
  date: string; // YYYY-MM-DD
}

export interface ReleaseBundle {
  release: Release;
  tracks: Track[];
  tasks: ChecklistTask[];
  expenses: Expense[];
}

export type AppSection = 'dashboard' | 'tracks' | 'checklist' | 'budget' | 'releases';
