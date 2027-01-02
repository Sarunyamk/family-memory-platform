# ADR-0234 — IT-024 increment 2: Better Auth security action audit events

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `a9f1062`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0233](0233-it024-account-session-revoke-audit.md), [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [ADR-0038](0038-audit-tiers-and-capability-guard-boundaries.md), [ADR-0154](0154-it016-csrf-double-submit-and-cookie-policy.md), [api-audit-events-draft.md](../api-audit-events-draft.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-024 increment 1 (ADR-0233: audit `account_session_revoke` แบบ atomic ใน `DELETE /api/me/sessions/{sessionId}`) — ยังมี auth security actions ของ Better Auth ที่ไม่มี audit:
  - `POST /api/auth/sign-out`
  - `POST /api/auth/revoke-sessions`
  - `POST /api/auth/change-password`
- Increment นี้เพิ่ม audit event หลัง response สำเร็จของทั้ง 3 route โดยใช้ `preSession` ที่ catch-all route อ่านอยู่แล้ว (สำหรับ realtime cleanup) — **ไม่มี schema/migration/dependency/API route contract/UI/Worker change**
- ไม่อยู่ในรอบนี้: `/api/auth/revoke-session` (body เป็น session token; ต้องออกแบบ target โดยไม่ log token), auth actions อื่น (sign-in/sign-up/recovery), retention/purge, UI audit viewer change

## การตัดสินใจ / Implementation

1. **Constants (`src/domain/constants/auth.ts`):** เพิ่ม
   - `accountSessionsRevokeAll: "account_sessions_revoke_all"`
   - `accountSignOut: "account_sign_out"`
   - `accountPasswordChange: "account_password_change"`
2. **Pure mapper (`src/server/auth/auth-action-audit.ts` + test):** `resolveAuthActionAuditEvent({ pathname, actorUserId, actorRoleSummary, sessionId, requestId })` →
   - `/api/auth/sign-out` → `{ action: "account_sign_out", actorUserId, actorRoleSummary (?? "user"), targetType: "session", targetId: sessionId, outcome: "success", requestId, changeSummary: { source: "self_service" } }`
   - `/api/auth/revoke-sessions` → `{ action: "account_sessions_revoke_all", targetType: "user", targetId: actorUserId, changeSummary: { source: "self_service", scope: "all_sessions" }, ... }`
   - `/api/auth/change-password` → `{ action: "account_password_change", targetType: "user", targetId: actorUserId, changeSummary: { source: "self_service" }, ... }`
   - path อื่น (รวม `/api/auth/revoke-session`) → `null`; ไม่มี passphrase/token/body ใน event
3. **Route (`src/app/api/auth/[...all]/route.ts` POST):** หลัง `handleAuthRequest` สำเร็จและมี `preSession` → เรียก mapper → `writeAuditEvent(getPrisma(), auditEvent)` แบบ **best-effort**: ถ้าเขียน audit ล้มเหลว จะ `logServerError("auth.action_audit_write_failed", { requestId, pathname, action })` โดยไม่ทำให้คำขอที่ mutation สำเร็จแล้วกลายเป็น error และไม่ log secret; จากนั้น realtime revocation เดิม (`signed_out`/`sessions_revoked`/`password_changed`) ทำงานต่อ
4. **Tests/smoke:**
   - Unit `auth-action-audit.test.ts` 4 tests (sign-out, revoke-sessions/change-password mapping, null paths, no secrets)
   - API smoke `smoke-auth-security-audit.mjs` (temp script): temp user + copied password hash → login → change-password 200 → audit `account_password_change` 1 แถว (role user/target user/outcome success/requestId/changeSummary) → login รหัสใหม่ → revoke-sessions 200 → audit `account_sessions_revoke_all` 1 แถว → login ใหม่ → sign-out 200 → audit `account_sign_out` 1 แถว targetId = sessionId; ตรวจ audit/server log ไม่มี passphrase เก่า/ใหม่/token/username; cleanup user/sessions/rateLimit = 0

## ไฟล์

- `src/domain/constants/auth.ts`
- `src/server/auth/auth-action-audit.ts` (+ `.test.ts`)
- `src/app/api/auth/[...all]/route.ts`
- Docs: ADR-0234, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/UI/Worker change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **781 passed / 79 skipped** (+4 unit)
- `pnpm build` ผ่าน
- Targeted unit `auth-action-audit.test.ts` 4 + `account-sessions.test.ts` 4 = 8 passed
- API smoke `smoke-auth-security-audit.mjs` — **PASS run1**:
  - `passwordChange: 1`, `revokeAll: 1`, `signOut: 1`, `auditEvents: 3`, `secretsInAuditOrLog: false`
  - cleanup `user: 0`, `sessions: 0`, `rateLimit: 0` (audit rows append-only remain)
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- **Best-effort ไม่ atomic กับ Better Auth:** mutation เกิดใน `auth.handler` ก่อนเขียน audit; ถ้า audit ล้มเหลวจะ log `auth.action_audit_write_failed` แต่ request ยังสำเร็จ — ต่างจาก `DELETE /api/me/sessions/{sessionId}` (ADR-0233) ที่ atomic ใน transaction; ต้องพิจารณา hook/transaction ภายใน Better Auth หากต้องการ atomic เต็ม
- ยังไม่ audit `/api/auth/revoke-session` (token endpoint), sign-in/out failure, recovery/redeem และ auth actions อื่น; action names ใหม่เป็น v1 candidates ต้อง sync audit catalog/sign-off
- ไม่มี retention/purge ของ audit; audit rows คงอยู่ append-only
- ไม่มีการเปลี่ยน UI (audit viewer เดิมแสดง action ใหม่ได้) จึงไม่มี browser UI smoke รอบนี้
- งาน IT-016/IT-018/IT-024 ส่วนที่เหลือ/Ops/deploy ยังค้างตามเดิม
