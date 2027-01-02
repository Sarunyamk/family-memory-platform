# ADR-0235 — IT-024 increment 3: `/api/auth/revoke-session` audit event

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `f697c19`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0234](0234-it024-auth-security-action-audits.md), [ADR-0233](0233-it024-account-session-revoke-audit.md), [ADR-0185](0185-account-session-management-api.md), [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [api-audit-events-draft.md](../api-audit-events-draft.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-024 increment 2 (ADR-0234) ที่ audit `sign-out` / `revoke-sessions` / `change-password` — ยังเหลือ Better Auth token endpoint `POST /api/auth/revoke-session` (`{ token }`) ที่ไม่ถูก audit
- endpoint รับ session token ไม่ใช่ sessionId; ต้องจับ target session ให้ตรงโดยไม่ log token
- ใช้ mapping/route เดิมใน `auth-action-audit.ts` + catch-all route; **ไม่มี schema/migration/dependency/API route contract/UI/Worker change**
- ไม่อยู่ในรอบนี้: atomicity กับ Better Auth, `/api/auth/revoke-session` failure/unmatched token audit, auth actions อื่น (sign-in/recovery), retention/purge, UI change

## การตัดสินใจ / Implementation

1. **Mapper (`src/server/auth/auth-action-audit.ts`):**
   - เพิ่ม optional `targetSessionId` ใน `resolveAuthActionAuditEvent`
   - `/api/auth/revoke-session`: ถ้ามี `targetSessionId` → `{ action: "account_session_revoke", actorUserId, actorRoleSummary (?? "user"), targetType: "session", targetId: targetSessionId, outcome: "success", requestId, changeSummary: { source: "self_service", scope: "single_token" } }`; ถ้าไม่มี → `null`
2. **Route (`src/app/api/auth/[...all]/route.ts` POST):**
   - ระบุ `isSingleSessionRevoke = pathname === "/api/auth/revoke-session"`
   - หลังอ่าน `preSession` (ผู้เรียก) ก่อน `handleAuthRequest`: อ่าน `{ token }` จาก `request.clone().json()` (ไม่ log/ไม่ส่งต่อ), query `getPrisma().session.findFirst({ where: { token, userId: preSession.user.id }, select: { id: true } })` → `singleSessionRevokeTargetId` (ไม่พบ/ผิดรูป → null)
   - ส่ง `targetSessionId: singleSessionRevokeTargetId` เข้า mapper; เขียน audit best-effort หลัง `response.ok` + `preSession` (fail → `logServerError("auth.action_audit_write_failed")`) ก่อน realtime revocation เดิม (`sessions_revoked`)
   - token ถูกใช้เฉพาะ query ภายใน ไม่ปรากฏใน audit/log/changeSummary
3. **Tests:**
   - Unit `auth-action-audit.test.ts` +1 (รวม 5): revoke-session + targetSessionId → event target session/scope single_token; ไม่มี target → null; path อื่น/nonsecret ยังผ่าน
   - API smoke `smoke-auth-security-audit.mjs` (temp script ขยาย): สร้าง session 2 ตัว (clientA + clientOldB) → query token ของ session ที่สองจาก DB → clientA เรียก `/api/auth/revoke-session` `{ token }` → 200; audit `account_session_revoke` 1 แถว targetId = session ที่สอง, changeSummary `{ source:"self_service", scope:"single_token" }`; clientOldB `/api/me` → 401; ตรวจ audit/server log ไม่มี token นั้น/passphrase เก่า/ใหม่/username; test เดิม (change-password/revoke-sessions/sign-out) ยังผ่าน รวม `auditEvents: 4`

## ไฟล์

- `src/server/auth/auth-action-audit.ts` (+ `.test.ts`)
- `src/app/api/auth/[...all]/route.ts`
- Docs: ADR-0235, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/UI/Worker change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **782 passed / 79 skipped** (+1 unit)
- `pnpm build` ผ่าน
- Targeted unit `auth-action-audit.test.ts` **5 passed**
- API smoke `smoke-auth-security-audit.mjs` — **PASS run3**: `passwordChange:1`, `revokeOne:1`, `revokeAll:1`, `signOut:1`, `auditEvents:4`, `secretsInAuditOrLog:false`; cleanup `user:0`, `sessions:0`, `rateLimit:0` (audit rows append-only remain)
  - หมายเหตุ run2: smoke script assert `"token"` substring ใน audit ชนกับ `scope:"single_token"` (ไม่ใช่ token จริง) → แก้ assert ให้ตรวจ token จริงของ session ที่สอง; run3 PASS
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- ยัง **best-effort ไม่ atomic** กับ Better Auth (เขียน audit หลัง `auth.handler` สำเร็จ; audit fail log แต่คำขอสำเร็จ); `DELETE /api/me/sessions/{sessionId}` (ADR-0233) ยังเป็น atomic
- ถ้า token ไม่ตรง/ไม่มี session ของผู้เรียก mapper คืน null → ไม่มี audit (แต่ก็ไม่มี mutation สำเร็จ); กรณี Better Auth ตอบ success กับ token ที่ไม่ resolve จะไม่ถูก audit
- มี pre-query `session.findFirst({ token, userId })` เพิ่มต่อคำขอ; token ไม่ถูก log/เก็บใน audit; query ใช้ token ตรงตามที่ Better Auth เก็บ
- ยังไม่ audit failure/unmatched token, auth actions อื่น (sign-in/recovery); retention/purge/sign-off ยังค้าง; ไม่มีการเปลี่ยน UI จึงไม่มี browser UI smoke
- งาน IT-016/IT-018/IT-024 ส่วนที่เหลือ/Ops/deploy ยังค้างตามเดิม
