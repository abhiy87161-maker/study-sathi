# Study Sathi Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every personal record under `/userProfiles/{userId}/{collection}/{docId}` belongs strictly to `userId` (`ownerId == userId`). Only `request.auth.uid == userId` may create, update, or delete records.
2. **Partner Read Isolation**: A partner (`request.auth.uid`) may read another user's permitted records ONLY if `get(/databases/$(database)/documents/userProfiles/$(userId)).data.partnerUid == request.auth.uid`.
3. **Financial & Private Note Privacy**: `/usersPrivate/{userId}` (email & private notes) is strictly owner-only with zero partner reads. `/userProfiles/{userId}/libraryFees/{feeId}` is owner-only unless the owner explicitly sets `shareFinancials == true`.
4. **Verified Partner Linking**: A user can only set `partnerUid` on their own profile when backed by an `accepted` document in `/partnerInvites/{inviteId}` naming both UIDs.
5. **Pair Isolation**: `/pairs/{pairId}/messages/{msgId}` and `/pairs/{pairId}/challenges/{chId}` require `request.auth.uid` to be one of the two UIDs encoded in `pairId` (`uidA_uidB`) AND that both profiles reference each other as linked partners.
6. **Temporal & Schema Integrity**: Every write validates required + allowed keys (`hasAll`/`hasOnly`), exact field types, string/list size bounds, immutable `ownerId`/`createdAt`, and server `request.time` timestamps.

## 2. The Dirty Dozen Attack Payloads
1. **Cross-User Todo Write**: Amrisha attempts `update` on `/userProfiles/{abhishekUid}/todos/{todoId}` -> DENIED.
2. **Cross-User Mock Test Delete**: Amrisha attempts `delete` on `/userProfiles/{abhishekUid}/mockTests/{mockId}` -> DENIED.
3. **Shadow Field Injection**: Owner creates a `TodoItem` with an extra `{ isVerified: true }` field -> DENIED (`hasOnly` check).
4. **Owner Spoofing**: Attacker creates a `StudySession` under their own path with `{ ownerId: abhishekUid }` -> DENIED.
5. **Unlinked Partner Read**: Unlinked stranger queries `/userProfiles/{abhishekUid}/todos` -> DENIED.
6. **Financial Leak**: Linked partner reads `/userProfiles/{abhishekUid}/libraryFees/{feeId}` when `shareFinancials == false` -> DENIED.
7. **PII Leak**: Linked partner reads `/usersPrivate/{abhishekUid}` -> DENIED.
8. **ID Poisoning**: Attacker writes document with 300-character ID -> DENIED (`isValidId`).
9. **Client Timestamp Forgery**: Attacker creates record with `createdAt` set to a forged past Date -> DENIED (`== request.time`).
10. **Invite Hijacking**: Third user attempts to accept `/partnerInvites/{inviteId}` where `toUid != auth.uid` -> DENIED.
11. **Chat Snooping**: Third user attempts to list `/pairs/{uidA_uidB}/messages` -> DENIED.
12. **Terminal Status Reopen / Tamper**: Sender tries to mark another user's `partnerInvite` as `'accepted'` or overwrite an already `'accepted'`/`'declined'` invite -> DENIED.
