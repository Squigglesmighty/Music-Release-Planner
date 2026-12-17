# Music Release Planner — Firestore Security Specification

## 1. Data Invariants
1. **Strict Single-Tenant Isolation**: Every `Release` document has an immutable `ownerId` matching the creating user's `request.auth.uid`. No user can read, list, create, update, or delete another user's release or sub-resources.
2. **Master Gate Subcollection Ownership**: Every `Track`, `Task`, and `Expense` lives inside `/releases/{releaseId}/...`, references `releaseId`, and checks the parent `Release` document via `get()` (or `getAfter()` during atomic release+checklist batch creation) to verify `ownerId == request.auth.uid`.
3. **Strict Schema & Type Enforcement**: All writes pass `isValidRelease`, `isValidTrack`, `isValidTask`, or `isValidExpense`, rejecting unknown shadow fields via `keys().hasOnly(...)`, enforcing string lengths, regex patterns on dates (`YYYY-MM-DD`) and track lengths (`M:SS`), valid enums (`Single|EP|Album`, `Writing|Mixing|Mastering|Done`, `Artwork|Details|Upload|Other`), and non-negative numeric bounds.
4. **Immutable Ownership & Temporal Integrity**: `ownerId`, `releaseId`, and `createdAt` cannot be modified on update. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
5. **Path Variable Hardening**: All document IDs (`releaseId`, `trackId`, `taskId`, `expenseId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read/List**: User B queries `/releases` or reads `/releases/{userAReleaseId}`. Expected: `PERMISSION_DENIED`.
2. **Identity Spoofing on Create**: User B creates a release with `ownerId: userA_uid`. Expected: `PERMISSION_DENIED`.
3. **Shadow / Ghost Field Injection**: User A creates a release with an extra `isAdmin: true` or `tier: "pro"` field. Expected: `PERMISSION_DENIED`.
4. **Ownership Hijack on Update**: User A updates `ownerId` on their release to User B's UID. Expected: `PERMISSION_DENIED`.
5. **Orphan Sub-Resource Write**: User A writes a track under `/releases/nonexistent_id/tracks/t1`. Expected: `PERMISSION_DENIED`.
6. **Cross-Tenant Subcollection Injection**: User B creates a task under `/releases/{userAReleaseId}/tasks/t1`. Expected: `PERMISSION_DENIED`.
7. **Invalid Enum Value**: User A updates a track `stage` to `"Published"` (not in `Writing|Mixing|Mastering|Done`). Expected: `PERMISSION_DENIED`.
8. **Negative Budget / Expense**: User A creates an expense with `amountCad: -50`. Expected: `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: User A creates a task with a 5,000-character `title`. Expected: `PERMISSION_DENIED`.
10. **Path Variable Poisoning**: User A writes to `/releases/bad$id!with*invalid/tracks/t1`. Expected: `PERMISSION_DENIED`.
11. **Timestamp Forgery**: User A creates a release with `createdAt` set to a past client timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
12. **Immutable Field Mutation on Update**: User A updates a task and changes `releaseId` or `createdAt`. Expected: `PERMISSION_DENIED`.
