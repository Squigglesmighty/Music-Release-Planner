/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Validates that cross-user access, identity spoofing, shadow fields,
 * orphan writes, invalid enums, negative amounts, oversized strings,
 * invalid IDs, forged timestamps, and immutable mutations are denied.
 */
export interface DirtyDozenCheck {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const dirtyDozenSuite: DirtyDozenCheck[] = [
  {
    id: 1,
    name: 'Cross-User Read/List',
    collectionPath: '/releases/userA_release',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'existing().ownerId == request.auth.uid rejects User B.',
  },
  {
    id: 2,
    name: 'Identity Spoofing on Create',
    collectionPath: '/releases/spoof_rel',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidRelease enforces data.ownerId == request.auth.uid.',
  },
  {
    id: 3,
    name: 'Shadow Field Injection',
    collectionPath: '/releases/rel_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'data.keys().hasOnly(...) rejects unallowed keys.',
  },
  {
    id: 4,
    name: 'Ownership Hijack on Update',
    collectionPath: '/releases/rel_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'affectedKeys().hasOnly(...) and ownerId immutability block ownerId mutation.',
  },
  {
    id: 5,
    name: 'Orphan Sub-Resource Write',
    collectionPath: '/releases/missing_rel/tracks/t1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isReleaseOwnerAfter verifies parent release exists and belongs to caller.',
  },
  {
    id: 6,
    name: 'Cross-Tenant Subcollection Injection',
    collectionPath: '/releases/userA_release/tasks/t1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isReleaseOwnerAfter checks parent ownerId == request.auth.uid.',
  },
  {
    id: 7,
    name: 'Invalid Enum Value',
    collectionPath: '/releases/rel_1/tracks/t1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidTrack restricts stage to Writing, Mixing, Mastering, Done.',
  },
  {
    id: 8,
    name: 'Negative Budget or Expense',
    collectionPath: '/releases/rel_1/expenses/e1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidExpense enforces amountCad >= 0.',
  },
  {
    id: 9,
    name: 'Oversized String Exhaustion',
    collectionPath: '/releases/rel_1/tasks/t1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidTask enforces title.size() <= 160.',
  },
  {
    id: 10,
    name: 'Path Variable Poisoning',
    collectionPath: '/releases/bad$id!/tracks/t1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId enforces ^[a-zA-Z0-9_\\-]+$ on releaseId and trackId.',
  },
  {
    id: 11,
    name: 'Timestamp Forgery',
    collectionPath: '/releases/rel_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'incoming().createdAt == request.time rejects client-forged timestamps.',
  },
  {
    id: 12,
    name: 'Immutable Field Mutation',
    collectionPath: '/releases/rel_1/tasks/t1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'releaseId, ownerId, and createdAt are verified unchanged on update.',
  },
];
