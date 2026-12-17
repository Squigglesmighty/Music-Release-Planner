import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ChecklistTask,
  Expense,
  LIMITS,
  Release,
  ReleaseBundle,
  ReleaseType,
  TaskCategory,
  Track,
  TrackStage,
} from '../types/release';
import { buildDefaultChecklistTasks } from '../utils/releaseMetrics';

function assertValidString(value: string, label: string, maxLen: number): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label} is required.`);
  }
  if (trimmed.length > maxLen) {
    throw new Error(`${label} must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

function assertValidDate(value: string, label: string): string {
  const trimmed = value.trim();
  if (!LIMITS.DATE_PATTERN.test(trimmed)) {
    throw new Error(`${label} must be a valid YYYY-MM-DD date.`);
  }
  return trimmed;
}

function assertValidNonNegativeNumber(value: number, label: string): number {
  const num = Number(value);
  if (Number.isNaN(num) || num < 0 || num > LIMITS.CURRENCY_MAX) {
    throw new Error(`${label} must be between 0 and ${LIMITS.CURRENCY_MAX}.`);
  }
  return Math.round(num * 100) / 100;
}

function assertValidBpm(value: number): number {
  const num = Math.round(Number(value));
  if (Number.isNaN(num) || num < LIMITS.BPM_MIN || num > LIMITS.BPM_MAX) {
    throw new Error(`BPM must be between ${LIMITS.BPM_MIN} and ${LIMITS.BPM_MAX}.`);
  }
  return num;
}

function assertValidLength(value: string): string {
  const trimmed = value.trim();
  if (!LIMITS.LENGTH_PATTERN.test(trimmed)) {
    throw new Error('Track length must use M:SS or MM:SS format (e.g. 3:42).');
  }
  return trimmed;
}

export async function fetchUserReleases(uid: string): Promise<ReleaseBundle[]> {
  const releasesPath = 'releases';
  let releaseDocs;
  try {
    const q = query(
      collection(db, releasesPath),
      where('ownerId', '==', uid),
      limit(50),
    );
    releaseDocs = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, releasesPath);
  }

  const bundles = await Promise.all(
    releaseDocs.docs.map(async (relSnap) => {
      const relData = relSnap.data();
      const release: Release = {
        id: relSnap.id,
        ownerId: String(relData.ownerId),
        title: String(relData.title),
        type: relData.type as ReleaseType,
        releaseDate: String(relData.releaseDate),
        budgetCad: Number(relData.budgetCad) || 0,
      };

      const tracksPath = `releases/${relSnap.id}/tracks`;
      const tasksPath = `releases/${relSnap.id}/tasks`;
      const expensesPath = `releases/${relSnap.id}/expenses`;

      const [tracksSnap, tasksSnap, expensesSnap] = await Promise.all([
        getDocs(query(collection(db, tracksPath), where('ownerId', '==', uid), limit(100))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, tracksPath),
        ),
        getDocs(query(collection(db, tasksPath), where('ownerId', '==', uid), limit(100))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, tasksPath),
        ),
        getDocs(query(collection(db, expensesPath), where('ownerId', '==', uid), limit(100))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, expensesPath),
        ),
      ]);

      const tracks: Track[] = tracksSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId),
          releaseId: relSnap.id,
          title: String(data.title),
          bpm: Number(data.bpm),
          musicalKey: String(data.musicalKey),
          length: String(data.length),
          stage: data.stage as TrackStage,
        };
      });

      const tasks: ChecklistTask[] = tasksSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            releaseId: relSnap.id,
            title: String(data.title),
            category: (data.category as TaskCategory) || 'Other',
            dueDate: String(data.dueDate),
            done: Boolean(data.done),
          };
        })
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

      const expenses: Expense[] = expensesSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            releaseId: relSnap.id,
            description: String(data.description),
            amountCad: Number(data.amountCad) || 0,
            date: String(data.date),
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date));

      return { release, tracks, tasks, expenses };
    }),
  );

  return bundles.sort((a, b) => a.release.releaseDate.localeCompare(b.release.releaseDate));
}

export interface CreateReleaseInput {
  title: string;
  type: ReleaseType;
  releaseDate: string;
  budgetCad: number;
}

export async function createReleaseWithDefaults(
  uid: string,
  input: CreateReleaseInput,
): Promise<ReleaseBundle> {
  const title = assertValidString(input.title, 'Release title', LIMITS.TITLE_MAX);
  const releaseDate = assertValidDate(input.releaseDate, 'Release date');
  const budgetCad = assertValidNonNegativeNumber(input.budgetCad, 'Budget (CAD)');

  const releaseRef = doc(collection(db, 'releases'));
  const releaseId = releaseRef.id;
  const batch = writeBatch(db);

  batch.set(releaseRef, {
    ownerId: uid,
    title,
    type: input.type,
    releaseDate,
    budgetCad,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const defaultTemplates = buildDefaultChecklistTasks(releaseDate);
  const createdTasks: ChecklistTask[] = defaultTemplates.map((tpl) => {
    const taskRef = doc(collection(db, 'releases', releaseId, 'tasks'));
    batch.set(taskRef, {
      ownerId: uid,
      releaseId,
      title: tpl.title.slice(0, LIMITS.TASK_TITLE_MAX),
      category: tpl.category,
      dueDate: tpl.dueDate,
      done: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: taskRef.id,
      ownerId: uid,
      releaseId,
      title: tpl.title.slice(0, LIMITS.TASK_TITLE_MAX),
      category: tpl.category,
      dueDate: tpl.dueDate,
      done: false,
    };
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `releases/${releaseId}`);
  }

  return {
    release: {
      id: releaseId,
      ownerId: uid,
      title,
      type: input.type,
      releaseDate,
      budgetCad,
    },
    tracks: [],
    tasks: createdTasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    expenses: [],
  };
}

export async function updateRelease(
  releaseId: string,
  input: CreateReleaseInput,
): Promise<void> {
  const title = assertValidString(input.title, 'Release title', LIMITS.TITLE_MAX);
  const releaseDate = assertValidDate(input.releaseDate, 'Release date');
  const budgetCad = assertValidNonNegativeNumber(input.budgetCad, 'Budget (CAD)');
  const path = `releases/${releaseId}`;

  try {
    await updateDoc(doc(db, 'releases', releaseId), {
      title,
      type: input.type,
      releaseDate,
      budgetCad,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReleaseCascade(uid: string, releaseId: string): Promise<void> {
  const tracksPath = `releases/${releaseId}/tracks`;
  const tasksPath = `releases/${releaseId}/tasks`;
  const expensesPath = `releases/${releaseId}/expenses`;

  const [tracksSnap, tasksSnap, expensesSnap] = await Promise.all([
    getDocs(query(collection(db, tracksPath), where('ownerId', '==', uid), limit(500))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, tracksPath),
    ),
    getDocs(query(collection(db, tasksPath), where('ownerId', '==', uid), limit(500))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, tasksPath),
    ),
    getDocs(query(collection(db, expensesPath), where('ownerId', '==', uid), limit(500))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, expensesPath),
    ),
  ]);

  const refsToDelete = [
    ...tracksSnap.docs.map((d) => d.ref),
    ...tasksSnap.docs.map((d) => d.ref),
    ...expensesSnap.docs.map((d) => d.ref),
    doc(db, 'releases', releaseId),
  ];

  // Chunk into batches of <= 450 operations
  try {
    for (let i = 0; i < refsToDelete.length; i += 450) {
      const chunk = refsToDelete.slice(i, i + 450);
      const batch = writeBatch(db);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `releases/${releaseId}`);
  }
}

export interface TrackInput {
  title: string;
  bpm: number;
  musicalKey: string;
  length: string;
  stage: TrackStage;
}

export async function createTrack(
  uid: string,
  releaseId: string,
  input: TrackInput,
): Promise<Track> {
  const title = assertValidString(input.title, 'Track title', LIMITS.TITLE_MAX);
  const bpm = assertValidBpm(input.bpm);
  const musicalKey = assertValidString(input.musicalKey, 'Key', LIMITS.KEY_MAX);
  const length = assertValidLength(input.length);

  const trackRef = doc(collection(db, 'releases', releaseId, 'tracks'));
  const path = `releases/${releaseId}/tracks/${trackRef.id}`;

  try {
    await setDoc(trackRef, {
      ownerId: uid,
      releaseId,
      title,
      bpm,
      musicalKey,
      length,
      stage: input.stage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: trackRef.id,
    ownerId: uid,
    releaseId,
    title,
    bpm,
    musicalKey,
    length,
    stage: input.stage,
  };
}

export async function updateTrack(
  releaseId: string,
  trackId: string,
  input: TrackInput,
): Promise<void> {
  const title = assertValidString(input.title, 'Track title', LIMITS.TITLE_MAX);
  const bpm = assertValidBpm(input.bpm);
  const musicalKey = assertValidString(input.musicalKey, 'Key', LIMITS.KEY_MAX);
  const length = assertValidLength(input.length);
  const path = `releases/${releaseId}/tracks/${trackId}`;

  try {
    await updateDoc(doc(db, 'releases', releaseId, 'tracks', trackId), {
      title,
      bpm,
      musicalKey,
      length,
      stage: input.stage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTrackStage(
  releaseId: string,
  trackId: string,
  stage: TrackStage,
): Promise<void> {
  const path = `releases/${releaseId}/tracks/${trackId}`;
  try {
    await updateDoc(doc(db, 'releases', releaseId, 'tracks', trackId), {
      stage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTrack(releaseId: string, trackId: string): Promise<void> {
  const path = `releases/${releaseId}/tracks/${trackId}`;
  try {
    await deleteDoc(doc(db, 'releases', releaseId, 'tracks', trackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface TaskInput {
  title: string;
  category: TaskCategory;
  dueDate: string;
  done: boolean;
}

export async function createTask(
  uid: string,
  releaseId: string,
  input: TaskInput,
): Promise<ChecklistTask> {
  const title = assertValidString(input.title, 'Task title', LIMITS.TASK_TITLE_MAX);
  const dueDate = assertValidDate(input.dueDate, 'Due date');

  const taskRef = doc(collection(db, 'releases', releaseId, 'tasks'));
  const path = `releases/${releaseId}/tasks/${taskRef.id}`;

  try {
    await setDoc(taskRef, {
      ownerId: uid,
      releaseId,
      title,
      category: input.category,
      dueDate,
      done: Boolean(input.done),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: taskRef.id,
    ownerId: uid,
    releaseId,
    title,
    category: input.category,
    dueDate,
    done: Boolean(input.done),
  };
}

export async function updateTask(
  releaseId: string,
  taskId: string,
  input: TaskInput,
): Promise<void> {
  const title = assertValidString(input.title, 'Task title', LIMITS.TASK_TITLE_MAX);
  const dueDate = assertValidDate(input.dueDate, 'Due date');
  const path = `releases/${releaseId}/tasks/${taskId}`;

  try {
    await updateDoc(doc(db, 'releases', releaseId, 'tasks', taskId), {
      title,
      category: input.category,
      dueDate,
      done: Boolean(input.done),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskDone(
  releaseId: string,
  taskId: string,
  done: boolean,
): Promise<void> {
  const path = `releases/${releaseId}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'releases', releaseId, 'tasks', taskId), {
      done,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(releaseId: string, taskId: string): Promise<void> {
  const path = `releases/${releaseId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'releases', releaseId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface ExpenseInput {
  description: string;
  amountCad: number;
  date: string;
}

export async function createExpense(
  uid: string,
  releaseId: string,
  input: ExpenseInput,
): Promise<Expense> {
  const description = assertValidString(
    input.description,
    'Expense description',
    LIMITS.EXPENSE_DESC_MAX,
  );
  const amountCad = assertValidNonNegativeNumber(input.amountCad, 'Amount (CAD)');
  const date = assertValidDate(input.date, 'Expense date');

  const expRef = doc(collection(db, 'releases', releaseId, 'expenses'));
  const path = `releases/${releaseId}/expenses/${expRef.id}`;

  try {
    await setDoc(expRef, {
      ownerId: uid,
      releaseId,
      description,
      amountCad,
      date,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: expRef.id,
    ownerId: uid,
    releaseId,
    description,
    amountCad,
    date,
  };
}

export async function updateExpense(
  releaseId: string,
  expenseId: string,
  input: ExpenseInput,
): Promise<void> {
  const description = assertValidString(
    input.description,
    'Expense description',
    LIMITS.EXPENSE_DESC_MAX,
  );
  const amountCad = assertValidNonNegativeNumber(input.amountCad, 'Amount (CAD)');
  const date = assertValidDate(input.date, 'Expense date');
  const path = `releases/${releaseId}/expenses/${expenseId}`;

  try {
    await updateDoc(doc(db, 'releases', releaseId, 'expenses', expenseId), {
      description,
      amountCad,
      date,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(releaseId: string, expenseId: string): Promise<void> {
  const path = `releases/${releaseId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'releases', releaseId, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
