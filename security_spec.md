# Balita Center — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Workspace Isolation**: Every workspace `/workspaces/{workspaceId}` and all 10 operational subcollections belong strictly to `ownerUid == workspaceId`, accessible only when `request.auth != null && request.auth.token.email_verified == true` and (`request.auth.uid == workspaceId || isAdmin()`).
2. **Database-Level Daily Report Publish Gate**: A document in `/workspaces/{workspaceId}/reports/{reportId}` CANNOT be created or updated with `status == 'published'` unless:
   - `facilitatorId is string && facilitatorId.size() > 0`
   - `hasStarredApparatus == true`
   - `photoCount is number && photoCount >= 1`
3. **Database-Level Cash Book Source Constraint**: Every document in `/workspaces/{workspaceId}/cashBook/{entryId}` MUST have `sourceType in ['manual', 'tagihan', 'spp_massal', 'nota', 'payroll', 'konfirmasi_online']` and `amount > 0`.
4. **No Shadow Fields & Bounded Sizes**: Every collection enforces `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update, `isValidId()` on single-document path IDs, and explicit `.size()` bounds on every string and array.
5. **No Blanket List Reads**: Every `allow list` explicitly checks `resource.data.ownerUid == request.auth.uid || isAdmin()` with zero `get()` calls inside `allow list`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /workspaces/uid-1/children/anak-1` with `auth == null`.
2. **Cross-workspace read (PII leak)**: `GET /workspaces/uid-A/children/anak-1` signed in as `uid-B` (non-admin).
3. **Email spoofing**: `GET /workspaces/uid-A` with `email == 'tanadityaz@gmail.com'` and `email_verified == false`.
4. **Publish Gate bypass (missing photo)**: `UPDATE /workspaces/uid-1/reports/rep-4` setting `status: 'published', photoCount: 0`.
5. **Publish Gate bypass (missing starred apparatus)**: `UPDATE /workspaces/uid-1/reports/rep-4` setting `status: 'published', hasStarredApparatus: false, photoCount: 1`.
6. **Publish Gate bypass (missing facilitator)**: `UPDATE /workspaces/uid-1/reports/rep-4` setting `status: 'published', facilitatorId: '', hasStarredApparatus: true, photoCount: 1`.
7. **Invalid Cash Book sourceType**: `CREATE /workspaces/uid-1/cashBook/kas-99` with `sourceType: 'unverified_transfer'`.
8. **Negative Cash Book amount**: `CREATE /workspaces/uid-1/cashBook/kas-99` with `sourceType: 'tagihan', amount: -50000`.
9. **Shadow Field injection**: `CREATE /workspaces/uid-1/children/anak-99` adding undocumented ghost key `isSuperAdmin: true`.
10. **Owner UID spoofing**: `CREATE /workspaces/uid-1/leads/lead-99` with `ownerUid: 'other-uid'`.
11. **ID Poisoning**: `CREATE /workspaces/uid-1/leads/invalid$id!with/spaces` exceeding regex `^[a-zA-Z0-9_\-]+$`.
12. **Terminal Invoice tampering**: `UPDATE /workspaces/uid-1/invoices/inv-1` attempting to mutate `amount` or revert `status` from `'lunas'` to `'menunggu'` as a non-admin.
