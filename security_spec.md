# Security Specification — ONE PIECE Grand Line Ultimate Body OS

## 1. Data Invariants
1. All private health, body measurement, meal, workout, martial arts, skincare, JARVIS conversation, device, and challenge records live under `/users/{userId}/...` and are strictly isolated so only `request.auth.uid == userId` can read or write them.
2. Users cannot spoof another user's `uid` or `authorId` in any document payload.
3. Private PII (`email`, `heightCm`, `bodyFatPct`, `waistCm`, `jarvisNotes`, etc.) is never exposed in `/communityPosts` or `/communityLeaderboard`.
4. All string fields enforce explicit `.size()` maximum bounds, all arrays enforce `.size()` bounds, and all IDs match `^[a-zA-Z0-9_\-]+$`.
5. `createdAt` and `updatedAt` timestamps must match `request.time`, and `createdAt` / `uid` / `authorId` are immutable on update.
6. Community post likes require an atomic batch with `/communityPosts/{postId}/likes/{userId}` and `/communityPosts/{postId}.likesCount`.
7. Standard writes require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user private read**: User B attempts `get /users/userA`.
2. **Cross-user body log write**: User B attempts `create /users/userA/bodyLogs/log1` with `{ uid: 'userA', ... }`.
3. **UID spoofing**: User A attempts `create /users/userA/mealLogs/m1` with `{ uid: 'userB', ... }`.
4. **Shadow field injection**: User A attempts `create /users/userA` with an unexpected `isAdmin: true` ghost field.
5. **Unverified email write**: Unverified token attempts `create /communityPosts/p1`.
6. **Oversized ID poisoning**: User A attempts `create /users/userA/workouts/<200-char-id>`.
7. **Oversized string payload**: User A attempts `create /communityPosts/p1` with `text` > 1000 chars.
8. **Type poisoning on update**: User A attempts `update /users/userA` setting `heightCm: "tall"`.
9. **Immutable field overwrite**: User A attempts `update /communityPosts/p1` changing `authorId` or `createdAt`.
10. **Client-forged timestamp**: User A attempts `create /users/userA/bodyLogs/b1` with `createdAt` in year 1999.
11. **Unbounded array**: User A attempts `create /users/userA/workouts/w1` with `exercisesSummary` length > 40.
12. **PII / cross-user leaderboard spoof**: User B attempts `create /communityLeaderboard/userA`.
