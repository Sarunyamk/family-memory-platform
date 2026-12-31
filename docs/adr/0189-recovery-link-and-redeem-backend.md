# ADR-0189 — Admin-issued recovery link + code backend and public redeem API

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `d306964`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0044](0044-internal-placeholder-email-for-better-auth.md), [ADR-0058](0058-english-only-passphrase-minimum-8.md), [ADR-0182](0182-admin-accounts-and-invitations-ui.md), [ADR-0185](0185-account-session-management-api.md), [spec draft](../../.scratch/recovery-redeem/spec.md), [authentication.md](../authentication.md), [api-action-contract.md](../api-action-contract.md) §3

## บริบท / ขอบเขต

- ปิดช่องว่าง Phase 2 ที่เหลือ: **admin-issued recovery link + 6-digit code** และ `POST /api/auth/recovery/redeem` (ตาม contract เดิม) — รอบนี้ทำ **increment 1 (backend + schema/migration + API + tests)** ตาม `.scratch/recovery-redeem/spec.md` ที่ผู้ใช้ยืนยันค่าเริ่มต้น D1–D8 แล้ว
- **D1 confirmed:** user-held recovery codes 10 รหัส (`auth_recovery_code` / `recovery-codes.ts` เดิม) **พักไว้ก่อน** — รอบนี้ไม่ผูก route/UI/ไม่แตะ `recovery-codes.ts`; recovery request inbox ของ Owner ไม่อยู่ในรอบนี้; ไม่มี email/SMS/LINE; ไม่มี UI ในรอบนี้ (admin UI + public `/recovery` เป็น increment ถัดไป)
- ไม่มี dependency ใหม่; ใช้ Better Auth `hashPassword`/`verifyPassword` และ pattern เดิมของ invite/idempotency/rate-limit/audit; ไม่มี Worker change (เรียก helper realtime เดิมแบบ best-effort)

## การตัดสินใจ / Implementation

### 1. Schema / migration

- Prisma model ใหม่ `RecoveryToken` → table `auth_recovery_token`: `id`, `userId` (FK auth_user Cascade), `tokenHash` unique, `codeHash`, `attempts` default 0, `expiresAt`, `consumedAt?`, `revokedAt?`, `createdByUserId` (FK auth_user Restrict), `createdAt`, `updatedAt`; indexes `[userId, createdAt]`, `[createdByUserId]`; User relations `recoveryTokens` (target) / `createdRecoveryTokens` (issuer)
- Migration `prisma/migrations/20261231000000_it004_recovery_tokens/migration.sql` (new table/indexes/FKs); ไม่เก็บ plaintext token/code/passphrase; status คำนวณจาก timestamps (`pending`/`expired`/`used`/`revoked`) ไม่มี enum column
- หมายเหตุ dev DB: `prisma migrate deploy` ติด migration เก่า `20261230000000_it014_board_commands_and_outbox` ที่ unfinished ใน `_prisma_migrations` (column `boardId` มีอยู่แล้วจาก drift ก่อนหน้า) → apply SQL ของ migration ใหม่บน dev DB ผ่าน `prisma db execute` เพื่อทดสอบ; production/proof migration deploy ยังค้างตามเดิม (migration file ใน repo ถูกต้องสำหรับ DB ใหม่)

### 2. Constants / schemas / secrets / rate limit

- `AUTH_RATE_LIMITS.recoveryPublicByIp = { windowSeconds: 900, max: 30 }`; `guardRecoveryPublicRateLimit` (`recovery-public:<ip>` bucket แยกจาก invite)
- `API_ERROR_CODES.recoveryInvalid = "RECOVERY_INVALID"` + ข้อความ generic "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว" (`recoveryInvalidError()`); `domain/schemas/recovery.ts` strict `{ token (base64url 16–256), code (/^\d{6}$/), newPassphrase (string ≤1024) }`
- `IDEMPOTENCY_ACTIONS`: `admin.recovery.issue`, `admin.recovery.revoke`, `admin.recovery.reissue`
- `recovery-secrets.ts`: token 32 random bytes base64url; `tokenHash = sha256("recovery-token:" + token)`; `codeHash = HMAC-SHA256(BETTER_AUTH_SECRET, "recovery-code:" + recoveryId + ":" + code)` + `timingSafeEqual` (mirror `invitation-secrets.ts`)

### 3. Admin routes (SA + fresh session + CSRF/Origin + K2 `Idempotency-Key`)

- `POST /api/admin/users/{userId}/recovery` → `issueAdminRecoveryLink` → `201 { recoveryId, userId, username, linkToken, activationCode, expiresAt }` (secret คืนครั้งเดียว); K2 replay ผ่าน `serializeResult: redactIssuedRecoveryForReplay` คืนแค่ `{ recoveryId, userId, username, expiresAt }` ไม่มี secret; target ต้อง active + มี credential password ไม่งั้น `409 STATE_CONFLICT`; ไม่มี/ไม่ใช่ UUID → 404; ไม่ใช่ SA → 403; stale session → 403 `REAUTH_REQUIRED`; ไม่มี key → 400 `IDEMPOTENCY_KEY_REQUIRED`
- `POST /api/admin/recovery/{recoveryId}/revoke` → 204 (pending → revoke + audit; revoked แล้ว → 204 idempotent ไม่เขียน audit ซ้ำ; expired → 409 "ลิงก์กู้คืนนี้หมดอายุแล้ว"; used → 409 "ลิงก์กู้คืนนี้ถูกใช้แล้ว"; missing → 404)
- `POST /api/admin/recovery/{recoveryId}/reissue` → 201 secret ใหม่ (pending/expired/revoked; old ยัง active → mark revoked + audit reason `reissued`; token อื่นของ user ที่ยัง active → revoke reason `replaced`; used → 409; target inactive/ไม่มีรหัส → 409); replay redacted
- **Single active link ต่อ user:** issue/reissue ใช้ `acquireTransactionAdvisoryLock(tx, "recovery-issue:{userId}")`; auto-revoke token ที่ยัง `consumedAt null, revokedAt null, expiresAt > now` ของ user เดียวกัน (`recovery_revoke` reason `replaced`) แล้วสร้างใหม่ใน transaction เดียว (DB_TRANSACTION_OPTIONS)
- Audit: `recovery_issue` (targetType `recovery_token`, targetId recoveryId, changeSummary `{ targetUserId, username, expiresAt, replacedRecoveryIds/reissuedFromRecoveryId }` — no secret), `recovery_revoke` reason `revoked_by_admin` | `reissued` | `replaced` | `max_attempts_exceeded`

### 4. Public redeem route — `POST /api/auth/recovery/redeem`

- `runApiRoute` → `guardMutationOrigin` (Origin/CSRF 403) → `guardRecoveryPublicRateLimit` (per-IP 30/15m → 429 Retry-After) → `readJsonBody` + strict schema parse (ผิด → `400 RECOVERY_INVALID` generic) → `redeemRecovery`
- Flow (`recoveries.ts`):
  1. lookup token ด้วย `tokenHash`; ไม่พบ/consumed/revoked/หมดอายุ/attempts ≥5 → generic `400 RECOVERY_INVALID`
  2. ตรวจ code ด้วย HMAC + timingSafeEqual; ผิด → `recordFailedRecoveryAttempt` (atomic SQL increment attempts; ครั้งที่ 5 ตั้ง `revokedAt` + audit `recovery_revoke` reason `max_attempts_exceeded`) → generic 400
  3. target ใน DB ต้อง `active` + มี credential password; ไม่งั้น generic 400
  4. validate `newPassphrase` ด้วย `validatePassphrase` (NFC, ASCII printable 8–128, blocklist) → `422 VALIDATION_FAILED` field `newPassphrase` (ไม่แตะ token/attempts)
  5. hash รหัสใหม่ด้วย Better Auth `hashPassword` ก่อน transaction
  6. transaction: `recoveryToken.updateMany({ id, consumedAt null, revokedAt null, expiresAt > now, attempts < 5 }, { consumedAt: now })` ต้องได้ 1 (กันใช้ซ้ำ/พร้อมกัน) → re-check target active + credential → `account.updateMany({ userId, providerId "credential", password not null }, { password: newHash })` count ≥1 → `session.deleteMany({ userId })` (นับ `sessionsRevoked`; policy cascade) → audit `recovery_redeem` (actorUserId target, actorRoleSummary `recovered_user`, targetType `user`, targetId user, changeSummary `{ recoveryId, sessionsRevoked }` — ไม่มี secret) — failure ใด ๆ rollback ทั้ง transaction
  7. หลัง commit: `revokeBoardRoomConnectionsForUser({ db, userId, reason: "recovery_redeemed" })` best-effort (แนวทาง password change/status route)
- สำเร็จ `200 { ok: true, data: { recovered: true }, requestId }` — ไม่ตั้ง session cookie/ไม่ auto-login/ไม่คืนข้อมูล user; ต้อง login ใหม่ด้วยรหัสใหม่; ไม่ bump `accountRevision`; ไม่แตะ Member/owner linkage/roles/status
- Audit redaction helper เดิม (`redactAuditChangeSummary`) ครอบ key ที่มี token/password/secret/hash อยู่แล้ว; smoke ตรวจ log/audit/response ไม่มี secret

### 5. Coverage tests

- อัปเดต `src/server/http/mutation-route-rate-limit-coverage.test.ts`: เพิ่ม exemption `auth/recovery/redeem/route.ts` (per-IP recovery bucket + per-token attempts), `ALLOWED_EXEMPTIONS.size` 5→6, เพิ่ม test ตรวจ route ใช้ `guardRecoveryPublicRateLimit` + `readJsonBody`; route ใหม่อื่นผ่าน access-log (`runApiRoute`), CSRF (`guardMutationOrigin`), rate-limit (`requireFreshUserSession`) coverage เดิม

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **623 passed / 57 skipped** (+6 unit tests: recovery schema 2, recovery secrets 3, coverage test 1; +5 skipped integration), `pnpm build` ผ่าน
- Integration `src/server/auth/recoveries.integration.test.ts` กับ dev DB `foundation_dev` ผ่าน `with-dev-db-realtime.mjs`: **5 passed** (88.02s) — issue hashes/replaces previous/guards; revoke idempotent/reissue pending/expired/revoked rules/used conflicts; redeem updates hash (`verifyPassword` old false/new true)/ลบ 2 sessions/audit no secret/linkage+accountRevision คงเดิม; weak passphrase 422/token ยังใช้ได้; wrong code 1–5 attempts + revoke + audit max_attempts; expired/unknown/consumed/inactive generic 400; concurrent 2 redemptions สำเร็จ 1 / generic invalid 1
- Targeted API smoke `smoke-recovery-api.mjs` (production build `next start` + dev DB; temp SA/target/target2/inactive/pending + family/member; log `smoke-recovery-api-run2.log`) — **PASS run2**:
  - stale reauth → 403 `REAUTH_REQUIRED`; non-SA → 403 `ACTION_FORBIDDEN`; no CSRF → 403 `INVALID_CSRF_TOKEN`; bad/missing UUID → 404; inactive/no credential target → 409 `STATE_CONFLICT`; no Idempotency-Key → 400 `IDEMPOTENCY_KEY_REQUIRED`
  - issue → 201 secrets once + DB hashes/attempts 0 + audit no secret; K2 replay → same recoveryId, no `linkToken`/`activationCode` in body, DB ยังมี row เดียว; issue ใหม่ auto-revoke เดิม + audit `replaced`; revoke → 204 + repeat 204 + audit `revoked_by_admin` ครั้งเดียว; reissue revoked → 201 + audit `reissuedFromRecoveryId`
  - public redeem: no CSRF/evil origin → 403; malformed/extra field → 400 `RECOVERY_INVALID`; wrong code 5 ครั้ง attempts 1..5 + revoke + audit `max_attempts_exceeded` + correct code หลัง revoked → 400; weak passphrase → 422 field `newPassphrase` token ไม่ถูก consume; success → 200 `{ recovered: true }`, ไม่มี Set-Cookie, DB `consumedAt` set, sessions+policy 0, old login 401/new login 200, `/api/me` ของ session เดิม 401, audit `recovery_redeem` sessionsRevoked 2, membership/member owner/accountRevision/status คงเดิม, token reuse → 400; revoke/reissue used → 409; expired/unknown → 400; server log ไม่มี linkToken; cleanup leftoverUsers 0/leftoverTokens 0/leftoverFamily 0/rateLimit 0 + cleanup checker 0, existingMedia 1; audit rows append-only remain
- ประวัติ run1: smoke fixture ล้มเพราะ insert Member (ownerUserId target) ก่อนสร้าง auth_user target → ย้าย insert หลัง users; run2 ผ่าน

## ข้อจำกัด / ต่อไป

- ยังไม่มี UI (increment 2: admin `/admin/accounts` ออก/รายการ/เพิกถอน/ออกใหม่ + issued notice; increment 3: public `/recovery?token=...`) — จะส่งตรวจแยกตามกฎ real-feature UI increment
- user-held recovery codes 10 รหัส (D1) และ recovery request inbox ของ Owner (D8) ยังไม่ทำ; ไม่มี email/SMS/LINE; ไม่มี GET list API/pagination (admin UI จะใช้ server loader แบบ admin invitations; ต้องมี GET API แยกถ้า >100)
- HTTP smoke ไม่ได้ยิง 429 per-IP bucket ของ recovery (coverage test + helper เดียวกับ invite ที่ทดสอบแล้ว; integration ตรวจ per-token attempts แล้ว); ไม่ได้ทดสอบ load/concurrent issue-redeem race ใน browser/DB นอกเหนือ concurrent redeem test; ไม่มี UI smoke/axe/200% zoom จนถึง increment UI
- `prisma migrate deploy` บน dev DB ยังติด migration เก่า `20261230000_it014...` ที่ unfinished (dev drift เดิม) — migration ใหม่ apply ตรงบน dev DB เพื่อทดสอบ; production/proof deploy ยังค้าง (Phase 6); ยังไม่รัน full e2e/integration/security/Firefox/Safari/device proofs
- งานค้างเดิม: storage cap (OQ-11/12), IT-011 2C (OPEN-01/02), IT-016 ส่วนที่เหลือ, IT-014C increment 7/deploy/production proofs
