# Mom's Voice — Security Architecture & Payload-First TDD Specification

## 1. Data Invariants
1. **Owner-Isolated Legacy Archives**: Every `archives/{archiveId}` document has an immutable `ownerId` matching `request.auth.uid` and requires a verified email (`request.auth.token.email_verified == true`).
2. **Master Gate on Subcollections**: All subcollections (`recordings`, `photos`, `timeline`) perform a `get()` check on the parent `/archives/{archiveId}` document to verify `ownerId == request.auth.uid`.
3. **Strict Path & Schema Validation**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has explicit `.size()` bounds matching `firebase-blueprint.json`, and every `create`/`update` validates exact `keys().hasAll(...)` / `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.
4. **Immutable Creation Fields & Server Timestamps**: `ownerId`, `createdAt`, and `localBlobKey` are immutable after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **PII Isolation**: `users/{userId}` holds email and displayName and is strictly readable and writable only when `request.auth.uid == userId`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. Unauthenticated write to `/archives/user123`.
2. Unverified email user (`email_verified: false`) attempting to create `/archives/user123`.
3. Identity spoofing: User A creating `/archives/userA/recordings/rec1` with `ownerId: "userB"`.
4. Shadow field injection: Creating a recording with an extra ghost key `isAdmin: true`.
5. ID poisoning: Writing to `/archives/userA/recordings/${'x'.repeat(300)}`.
6. Oversized string denial-of-wallet: Creating a recording with a 50,000-char `transcript` (`> 20000`).
7. Invalid question range: Creating a recording with `questionId: 99` (outside `1..50`).
8. Invalid category enum: Creating a recording with `categoryId: "unknown_cat"`.
9. Client-forged timestamp: Creating a recording with `createdAt` set to a past ISO string instead of `request.time`.
10. Immortal field mutation: Updating a recording to change `ownerId` or `localBlobKey`.
11. Cross-tenant list scraping: User B running `list` on `/archives/userA/recordings`.
12. PII leak: User B calling `get` on `/users/userA`.
