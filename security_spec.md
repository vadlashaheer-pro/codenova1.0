# CodeNova Firestore Security Specification

## 1. Data Invariants
1. **User Profiles (`/users/{userId}`)**: Contains PII (`email`). Only the owning authenticated user (`request.auth.uid == userId`) or a verified Admin may read or update their profile. Users can never self-assign `role: "admin"` or modify `role` after creation.
2. **Admin Grants (`/admins/{userId}`)**: Strictly read-restricted to the user themselves or an Admin; mutations allowed only by verified Admins.
3. **Projects (`/projects/{projectId}`)**: Owned by a single verified user (`ownerId == request.auth.uid`). Private projects can only be read by owner or admin; unlisted projects can be retrieved directly via `get` by unguessable ID (not listed by non-owners); public projects can be read and listed. Only owner or admin may update/delete, with strict action-based `affectedKeys().hasOnly(...)` allowlists.
4. **Execution History (`/executions/{executionId}`)**: Immutable audit log of code runs belonging to `ownerId`. Only owner or admin may read, list, create, or delete their own history. Updates are prohibited.
5. **Learning Progress (`/learningProgress/{progressId}`)**: Owned by `ownerId`. Only owner or admin may read, list, create, update, or delete.
6. **Platform Settings (`/platformSettings/{settingId}`)**: Managed strictly by verified Admins; signed-in users may `get` the `global` settings document to respect admin-disabled languages.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Escalation on Profile Create**: `{ uid: "attacker", email: "a@b.com", role: "admin", ... }` -> Denied (`role` must be `'user'`).
2. **Role Tampering on Profile Update**: Updating `/users/attacker` with `{ role: "admin" }` -> Denied (not in update `affectedKeys().hasOnly`).
3. **PII Cross-Read**: Authenticated user B reading `/users/userA` -> Denied (`isOwner` fails).
4. **Project Owner Spoofing**: Creating `/projects/p1` with `ownerId: "victimUid"` -> Denied (`incoming().ownerId == request.auth.uid`).
5. **Shadow Field Injection on Project Create**: Creating `/projects/p1` with extra field `isOfficial: true` -> Denied (`keys().hasOnly(...)`).
6. **Private Project Scraping**: Non-owner running `list` on `/projects` without `visibility == 'public'` -> Denied (`resource.data.visibility == 'public'` required).
7. **Unverified Email Write**: Creating project with `email_verified: false` -> Denied (`isVerified()` required).
8. **ID Poisoning**: Writing to `/projects/` with a 500-char or symbol-injected ID -> Denied (`isValidId(projectId)`).
9. **Oversized Payload / Denial of Wallet**: Project `description` > 500 chars or `files.size() > 30` -> Denied (`.size()` constraints).
10. **Immutable Field Mutation**: Updating `createdAt` or `ownerId` on an existing project -> Denied (immutability + `affectedKeys`).
11. **Client Timestamp Spoofing**: Creating an execution record with a backdated timestamp instead of `request.time` -> Denied (`incoming().createdAt == request.time`).
12. **Non-Admin Platform Config Mutation**: Ordinary user updating `/platformSettings/global` -> Denied (`isAdmin()` required).
