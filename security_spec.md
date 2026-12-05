# Firestore Security Specification (`Broadsheet Marks`)

## 1. Data Invariants
1. **Master Gate & User Ownership**: Every `/users/{userId}/bookmarks/{bookmarkId}` document belongs strictly to `/users/{userId}` and requires `exists(/databases/$(database)/documents/users/$(userId))` plus `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. **Verified Google Identity**: All read and write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}` contains `email` and `displayName`; only the owning user (`request.auth.uid == userId`) can `get` or `write` it. Blanket `isSignedIn()` reads and cross-user `list` queries are denied.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt`, `updatedAt`, and `lastLoginAt` must equal `request.time`.
5. **Bounded Sketch & String Payloads**: Every string field has an explicit `.size()` bound matching `firebase-blueprint.json`, `sketch.paths` is bounded to `<= 45` items, and `sketch.circles` is bounded to `<= 24` items.

## 2. Dirty Dozen Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/u1` or `/users/u1/bookmarks/b1`.
2. Unverified email (`email_verified: false`) attempting to create `/users/u1`.
3. Cross-user PII read: User `u2` reading `/users/u1`.
4. Cross-user bookmark list query: User `u2` listing `/users/u1/bookmarks`.
5. Identity spoofing: User `u1` creating `/users/u1/bookmarks/b1` with `ownerId: "u2"`.
6. Ghost/shadow field injection: Creating `/users/u1` with `{ ..., isAdmin: true }`.
7. Ghost/shadow field injection on bookmark update: `{ title: "New", role: "admin" }`.
8. Oversized path variable: Document ID exceeding 128 chars or containing invalid characters (`../etc`).
9. Client-spoofed timestamp on create: `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
10. Mutating immutable `ownerId` or `createdAt` on bookmark update.
11. Invalid URL protocol (`javascript:alert(1)`) or oversized `title` (`> 80` chars) on bookmark write.
12. Unbounded `sketch.paths` list (`> 45` elements) or invalid `category` enum (`"Hacked"`).
