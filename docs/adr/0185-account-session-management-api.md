# ADR-0185 — Account session management API (list/revoke own sessions)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `21092e9`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0170](0170-account-change-password-ui.md), [ADR-0184](0184-family-switcher-ui.md), [api-action-contract.md](../api-action-contract.md) §3, [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §1.2, [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- Phase 2 Foundation ยังขาด **account session management UI** — หน้า `/account` ยังไม่มีรายการ session/ปุ่มออกจาก session อื่น แม้ v1 contract กำหนด route ไว้แล้ว (`GET /api/me/sessions`, `DELETE /api/me/sessions/{sessionId}`) แต่ยังไม่มี implementation ใน repo (ไม่มี route/service/tests)
- รอบนี้ทำ **backend API increment แยกต่างหาก** ตามกฎ workflow ที่งาน backend/contract ที่ยังไม่มีต้องแยกส่งตรวจ/อนุมัติก่อน ไม่ซ่อนใน UI increment — ยังไม่มี UI ในรอบนี้
- **ไม่อยู่ในรอบนี้:** UI รายการ session/ปุ่ม revoke บน `/account` (increment ถัดไปหลังอนุมัติ), recovery-code redeem (`POST /api/auth/recovery/redeem` ยังไม่มี), revoke-all-others endpoint (UI เรียก DELETE ต่อ session หรือใช้ change-password `revokeOtherSessions`), pagination (จำนวน session ต่อผู้ใช้มีน้อยและ contract ไม่ระบุ cursor), schema/migration/dependency/Worker change
- ไม่แก้ contract/enum เดิม: route และความหมายตรงตาม [api-action-contract.md](../api-action-contract.md) §3 แถว "Logout/sessions" และ [api-cross-cutting-contract.md](../api-cross-cutting-contract.md) §1.2 (K0, ไม่ต้องใช้ `Idempotency-Key`)

## การตัดสินใจ / Implementation

### 1. Server service (`src/server/auth/account-sessions.ts`)

- `listOwnAccountSessions({ db, userId, currentSessionId, now? }) → { sessions: AccountSessionView[] }`
  - Query `session.findMany({ where: { userId }, select, orderBy: [{ createdAt: "desc" }, { id: "desc" }] })` — **select เฉพาะ** `id`, `createdAt`, `expiresAt`, `policy { rememberDevice, absoluteExpiresAt, idleExpiresAt, lastActivityAt }`; **ไม่ select/ไม่คืน `token`**
  - กรองเฉพาะ session ที่ยังใช้งานได้ตามนโยบายเดียวกับ `enforceSessionPolicy`: มี policy → `evaluateSessionPolicy(policy, now).active` (ไม่ผ่าน absolute หรือ idle → ข้าม); ไม่มี policy (fallback) → `expiresAt > now`
  - Projection: `{ id, createdAt, expiresAt, lastUsedAt, rememberDevice, current }`
    - `expiresAt` = `policy.absoluteExpiresAt ?? session.expiresAt` (ISO-8601 UTC ms)
    - `lastUsedAt` = `policy.lastActivityAt ?? null` (ตรงกับ `lastUsed?` ใน contract)
    - `rememberDevice` = `policy.rememberDevice ?? false`
    - `current` = `session.id === currentSessionId`
  - Wire ชื่อที่เลือกใช้คือ `lastUsedAt`/`rememberDevice`/`current` ตาม field register (`rememberDevice`) และรูปแบบ camelCase; ไม่มี device/IP/user-agent ใน projection
- `revokeOwnAccountSession({ db, userId, sessionId }) → { sessionId }`
  - `sessionId` ไม่ใช่ UUID → 404 `NOT_FOUND_OR_NO_ACCESS` ก่อนแตะ DB
  - `session.deleteMany({ where: { id: sessionId, userId } })` — ลบเฉพาะแถวที่เป็นของ caller + session id นั้น; `count === 0` (ไม่มี/ของผู้อื่น/ถูกลบไปแล้ว) → 404 generic
  - `sessionPolicy` ถูกลบตาม FK cascade; ไม่ bump `User.accountRevision`; ไม่เขียน audit row (contract ไม่ระบุ audit สำหรับ session revoke)
  - K0/no tombstone: DELETE session ของตัวเองครั้งแรก → 204; เรียกซ้ำ/ของผู้อื่น/ไม่มี → 404 (ตีความ "204 idempotent" เป็น DELETE semantics/no side effect เพิ่ม; ตรงกับ guard "sessionId ต่าง/ไม่มี → 404")

### 2. Routes

- `GET /api/me/sessions` (`src/app/api/me/sessions/route.ts`)
  - `runApiRoute` → `requireCurrentUserSession` (401 `UNAUTHENTICATED`, ผูก rate-limit bucket เดิมของผู้ใช้) → `listOwnAccountSessions({ db, userId: user.id, currentSessionId: session.id })` → `apiJsonResponse({ sessions }, requestId)` = `{ ok: true, data: { sessions }, requestId }`, `cache-control: no-store`
- `DELETE /api/me/sessions/[sessionId]` (`src/app/api/me/sessions/[sessionId]/route.ts`)
  - `runApiRoute` → `guardMutationOrigin` (Origin/Referer allowlist 403 `INVALID_ORIGIN` + CSRF double-submit 403 `INVALID_CSRF_TOKEN`) → `requireCurrentUserSession` (401; per-user mutation bucket) → `revokeOwnAccountSession` → best-effort `revokeBoardRoomConnectionsForSession({ db, userId, sessionId, reason: "session_revoked" })` → `apiNoContentResponse()` 204 `no-store`, body ว่าง
  - Realtime revoke ใช้แนวทางเดียวกับ sign-out (`api/auth/[...all]/route.ts`), password change, membership removal: DB delete commit ก่อน แล้วเรียก Worker internal revoke แบบ best-effort (skip เมื่อไม่ได้ตั้ง realtime config; error ถูก log โดยไม่ทำให้ response ล้มเหลว)
  - ไม่ต้องมี `Idempotency-Key` (K0); ไม่มี body parsing

### 3. Tests

- ใหม่ `src/server/auth/account-sessions.test.ts` (+4 unit tests, mocked db):
  - list maps active sessions (ISO timestamps, `lastUsedAt`, `rememberDevice`, `current`), hides absolute-expired/idle-expired/no-policy-expired, fallback no-policy active, asserts select ไม่มี `token` และ query args/order
  - revoke: non-UUID → 404 ก่อนแตะ DB; `count: 0` → 404 + deleteMany where `{ id, userId }`; success → `{ sessionId }` + deleteMany where ถูกต้อง
- ใหม่ `src/server/auth/account-sessions.integration.test.ts` (+2 DB integration tests, `runIf(RUN_DB_TESTS)`):
  - list own active sessions only (foreign/expired hidden), `current` flag, no token/secret
  - revoke own ลบ row + policy cascade, foreign/unknown/repeat → 404, foreign row ไม่ถูกแตะ, `accountRevision` คงเป็น 1

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **614 passed / 52 skipped** (+4 unit tests; +2 skipped integration จาก 610/50), `pnpm build` ผ่าน; coverage tests ของ access-log/CSRF/rate-limit ผ่าน (route ใหม่ใช้ `runApiRoute`, `guardMutationOrigin`, `requireCurrentUserSession`); ไม่มี dependency/schema/migration/Worker change
- Targeted integration `account-sessions.integration.test.ts` กับ dev DB `foundation_dev` (ผ่าน `with-dev-db-realtime.mjs`): **2 passed** (10.04s); temp users ถูกลบ
- Targeted API smoke `smoke-account-sessions-api.mjs` (production build `next start` + dev DB `foundation_dev`; temp 2 users, login 3 sessions: A1 non-remembered + A2 remembered + B1; log `smoke-account-sessions-api-run1.log`) — **PASS run1**:
  - unauth GET/POST DELETE → 401 `UNAUTHENTICATED`
  - A2 list → 2 sessions [A2 newest current, A1], remember flags [true,false], ISO UTC fields, keys ตรง projection, `cache-control: no-store`, body ไม่มี token/`or_session` ใด ๆ; A1 list → current = A1; B list → 1 session current
  - CSRF ไม่มี header → 403 `INVALID_CSRF_TOKEN`; evil origin → 403 `INVALID_ORIGIN`; A1 ลบ session ของ B → 404 `NOT_FOUND_OR_NO_ACCESS` (B session/`/api/me` ยังใช้ได้); random UUID/`not-a-uuid` → 404
  - A1 ลบ A2 session (session อื่นของตน) → 204 body ว่าง no-store; DB `auth_session` + `auth_session_policy` ถูกลบ; `accountRevision` ยังเป็น 1; A2 `/api/me` → 401; A1 list เหลือ A1 current; ลบซ้ำ → 404
  - seed session ที่หมดอายุ (absolute expired) → ไม่แสดงใน list
  - A1 ลบ current session ของตน → 204; `/api/me` + `/api/me/sessions` → 401; B ลบ session ของตน → 204
  - cleanup: leftoverUsers 0, orphanSessions 0, orphanPolicy 0, rateLimit 0; cleanup checker 0 ทุกตัว (`existingMedia` 1)

## ข้อจำกัด / ต่อไป

- **ยังไม่มี UI:** increment ถัดไป (หลังอนุมัติ) คือ account session management UI บน `/account` (รายการ session: ปัจจุบัน/อุปกรณ์-เวลา/remember flag, ปุ่มออกจาก session อื่นพร้อม inline alertdialog, จัดการ current session, loading/empty/error/conflict states, axe full-page/mobile 390/200% zoom smoke)
- Realtime Worker disconnect ไม่ได้ถูก exercise ใน API smoke นี้ (temp users ไม่มี board; Worker internal revoke ถูกเรียกเฉพาะเมื่อมี board/ตั้ง realtime config) — ใช้ path เดิม `revokeBoardRoomConnectionsForSession` ที่มีอยู่แล้ว; ยังไม่ทดสอบกับ realtime Worker ในรอบนี้
- ลบ session ปัจจุบันผ่าน API ได้ (แถวถูกลบทันที; cookie ฝั่งเบราว์เซอร์ยังอยู่แต่ใช้ไม่ได้ → 401); UI ควรแนะนำปุ่มออกจากระบบแยกต่างหาก
- ไม่มี reauth requirement สำหรับการลบ session ของตน (contract กำหนดเพียงต้อง login + เป็น session ของตน); ไม่มี audit row; ไม่มี revoke-all-others endpoint; ไม่มี pagination
- ยังไม่รัน full e2e/integration/security suites, Firefox/Safari/device/screen reader/perf; recovery-code redeem endpoint/UI และ storage cap (OQ-11/12) ยังเป็นงานค้าง Phase 2
