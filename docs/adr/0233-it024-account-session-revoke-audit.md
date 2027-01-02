# ADR-0233 — IT-024 increment 1: Account session revoke audit event

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `8ff8aa6`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [ADR-0038](0038-audit-tiers-and-capability-guard-boundaries.md), [ADR-0185](0185-account-session-management-api.md), [ADR-0186](0186-account-session-management-ui.md), [api-audit-events-draft.md](../api-audit-events-draft.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- IT-024 audit expansion ยังเปิดอยู่; การเพิกถอนเซสชันของตัวเองผ่าน `DELETE /api/me/sessions/{sessionId}` (ADR-0185) ลบ session/policy และตัด realtime connections แต่ยังไม่มี audit event ของเหตุการณ์ความปลอดภัยนี้
- Increment นี้เพิ่ม **audit event `account_session_revoke`** ใน transaction เดียวกับการลบ session (atomic) — ไม่มี schema/migration/dependency/API contract/Worker/UI change; ใช้ตาราง `audit_event` เดิม
- Action name เป็น v1 candidate ตามแนวทาง IT-024; บันทึกเฉพาะ metadata ไม่มี token/secret
- ไม่อยู่ในรอบนี้: audit ของ Better Auth `/api/auth/revoke-session(s)` / sign-out / change-password โดยตรง, retention/purge ของ audit (Ops/IT-024 ต่อ), UI audit viewer เปลี่ยน (event ใหม่จะแสดงในตัวกรองเดิมได้)

## การตัดสินใจ / Implementation

1. **Constants (`src/domain/constants/auth.ts`):** `AUTH_AUDIT_ACTIONS = { accountSessionRevoke: "account_session_revoke" }`
2. **Service (`src/server/auth/account-sessions.ts`):**
   - `revokeOwnAccountSession` รับ `requestId` (required) + `actorRoleSummary?` เพิ่ม
   - ตรวจ UUID/ลบ session + `writeAuditEvent` ใน `db.$transaction(..., DB_TRANSACTION_OPTIONS)`:
     - ไม่พบ/ไม่ใช่ของตน → 404 generic และไม่เขียน audit
     - สำเร็จ → audit `{ action: "account_session_revoke", actorUserId: userId, actorRoleSummary: actorRoleSummary ?? "user", targetType: "session", targetId: sessionId, outcome: "success", requestId, changeSummary: { source: "self_service" } }`
   - Audit ล้มเหลว → transaction rollback (session ยังอยู่) — mutation กับ audit atomic
3. **Route (`src/app/api/me/sessions/[sessionId]/route.ts`):** ส่ง `requestId` ของ route + `actorRoleSummary: actor.platformRole ?? "user"`; realtime connection revocation ยังทำงานหลัง commit
4. **Tests:**
   - Unit `account-sessions.test.ts`: mock `$transaction`/tx; non-UUID ไม่แตะ DB; missing/foreign → 404 + ไม่มี audit; success → delete + audit fields/requestId/changeSummary ใน transaction เดียว
   - Integration `account-sessions.integration.test.ts`: foreign revoke ไม่มี audit; สำเร็จมี audit 1 แถว (actorRoleSummary/requestId/outcome ตรง); repeat 404 ไม่เพิ่ม audit
   - API smoke `smoke-account-sessions-api.mjs` (temp script ขยาย): ตรวจ audit count 0 หลัง rejected deletes, audit 1 แถวต่อ successful revoke (a2Session, a1Session), repeat delete ไม่เพิ่ม; `auditRevokeEvents: 2`

## ไฟล์

- `src/domain/constants/auth.ts`
- `src/server/auth/account-sessions.ts`
- `src/app/api/me/sessions/[sessionId]/route.ts`
- `src/server/auth/account-sessions.test.ts`
- `src/server/auth/account-sessions.integration.test.ts`
- Docs: ADR-0233, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/UI change
- **Lint cleanup จาก increment ก่อน:** `src/features/access/components/creation-grant-item.tsx` เปลี่ยน ternary expression เป็นการเรียกผ่าน `notifyRevoked` เพื่อให้ `eslint` 0 warnings (ไม่มีพฤติกรรมเปลี่ยน; แยก commit topic)

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings (รวม lint cleanup)
- `pnpm typecheck` ผ่าน
- `pnpm test` **777 passed / 79 skipped** (unit เดิม + ปรับ test; จำนวนรวมเท่าเดิม)
- `pnpm build` ผ่าน
- Targeted unit `account-sessions.test.ts` **4 passed** + `globals.test.ts` ผ่าน
- Targeted integration `account-sessions.integration.test.ts` (dev DB) **2 passed** (14.52s)
- API smoke `smoke-account-sessions-api.mjs` — **PASS run1** (production build + dev DB; auditRevokeEvents 2; guards 401/403/404 like before; cleanup `clean:true` users/sessions/policy/orphan/rateLimit = 0)
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- ครอบเฉพาะ `DELETE /api/me/sessions/{sessionId}`; ยังไม่ audit:
  - `/api/auth/revoke-session`, `/api/auth/revoke-sessions`, `/api/auth/sign-out`
  - `/api/auth/change-password` (ควรทำผ่าน hook/transaction ของ Better Auth หรือ route หลัง success; ต้องออกแบบ atomicity)
- `account_session_revoke` เป็นชื่อ action v1 candidate; ต้อง sync audit catalog/contract ใน IT-024/Phase 6 sign-off
- ไม่มี retention/purge ของ audit event ในรอบนี้; audit event คงอยู่ตาม append-only (1 ปีตาม ADR-0007/Ops)
- Audit viewer UI มี filter/action แบบ dynamic อยู่แล้ว ไม่ต้องแก้; แต่ยังไม่ทำ browser smoke ของ UI รอบนี้ (ไม่มีการเปลี่ยน UI)
- งาน IT-016/IT-018/IT-024 ส่วนที่เหลือ/Ops/deploy ยังค้างตามเดิม
