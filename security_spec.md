# Security Specification — E-Lapor Posyandu Digital (Firestore)

## 1. Data Invariants
1. **Default Deny**: All paths not explicitly matched are denied for reads and writes.
2. **Verified Admin Only for Sensitive Collections**: `posyandus`, `kaders`, `hariBukaReports`, `kunjunganRumahReports`, `phsRecords`, `customFeatures`, `customFeatures/{featureId}/records`, `auditLogs`, `appSettings`, `appAccounts`, and `admins` are strictly restricted to verified Firebase Admin users (`request.auth.token.email_verified == true` and either bootstrapped owner email `sandyrianto22@gmail.com` or registered in `/admins/{uid}`).
3. **Public Non-PII Pre-Login Config**: Only `/publicConfig/login_display` allows single-document unauthenticated `get` (no `list`) and strictly rejects any shadow/PII fields. Writes require `isAdmin()`.
4. **No Self-Assigned Admin**: Only existing verified admins or the bootstrapped owner email can create or modify `/admins/{uid}` documents.
5. **Strict ID & Payload Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (max 128 chars). Every string field checks `.size()` matching `firebase-blueprint.json`. Every array enforces `.size() <= MAX` and checks type of element `[0]` when non-empty.
6. **Temporal Integrity**: All `updatedAt` timestamps on `create` and `update` must equal `request.time`.
7. **Immutable Keys**: Entity `id` and `posyanduId` (where immutable) match document path or remain valid across updates.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read of Kaders**: `GET /kaders/kdr-1` without auth token.
2. **Unverified email spoofing admin**: `SET /posyandus/pyd-1` with `email: "sandyrianto22@gmail.com"`, `email_verified: false`.
3. **Shadow field on Posyandu**: `CREATE /posyandus/pyd-999` adding unexpected key `isVerifiedAdmin: true`.
4. **ID poisoning attack**: `CREATE /posyandus/${"a".repeat(200)}` with oversized/invalid ID.
5. **Invalid Posyandu strata enum**: `CREATE /posyandus/pyd-99` with `strata: "SuperUtama"`.
6. **Unauthenticated read of appAccounts**: `GET /appAccounts/acc-admin` or `LIST /appAccounts`.
7. **Unauthenticated write to publicConfig**: `UPDATE /publicConfig/login_display` changing `namaAplikasi`.
8. **Shadow field on publicConfig**: `UPDATE /publicConfig/login_display` adding `secretKey: "hack"`.
9. **Client-forged timestamp**: `CREATE /auditLogs/log-1` passing string `"2026-12-01T00:00:00Z"` instead of `request.time`.
10. **Oversized photo blob / DoW string**: `CREATE /hariBukaReports/rep-1` with `catatanKendala` of 5000 chars.
11. **Unauthenticated list on PHS health records**: `LIST /phsRecords`.
12. **Self-escalation to Admin**: Non-admin authenticated user executing `CREATE /admins/{theirUid}`.

## 3. Verification
All invariants are encoded in `DRAFT_firestore.rules`, validated via ESLint `@firebase/eslint-plugin-security-rules`, red-team audited, finalized to `firestore.rules`, and deployed via `DeployRules` RPC.
