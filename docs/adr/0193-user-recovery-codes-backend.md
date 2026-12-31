# ADR-0193 — User-held recovery codes backend (10 codes) and admin-link revoke integration

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `cd540f3`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0189](0189-recovery-link-and-redeem-backend.md), [ADR-0191](0191-public-recovery-redeem-ui.md), [spec draft](../../.scratch/recovery-codes/spec.md), [authentication.md](../authentication.md), [proof-evidence-log.md](../proof-evidence-log.md) EV-015

## บริบท / ขอบเขต

- ต่อจาก recovery link ของ SA (ADR-0189–0191) — **increment 1 (backend/API)** ของ user-held recovery codes 10 รหัส ตาม spec `.scratch/recovery-codes/spec.md` (D1.1–D1.11 confirmed defaults)
- ใช้ตาราง `auth_recovery_code` + core `src/server/auth/recovery-codes.ts` เดิม — **ไม่มี schema/migration/dependency/Worker change**; ไม่มี UI ในรอบนี้ (increment 3 `/account/recovery-codes` + increment 4 `/recovery/codes` ยังไม่เริ่ม)
- D1.1 ผู้ใช้ active ทุกคนที่มี credential (รวม SA); D1.3 redeem ด้วย `username` + code; D1.4 single-step public POST ไม่ mint session; D1.5 สำเร็จ → revoke sessions + revoke batch เก่า + ออก batch ใหม่ 10 รหัสคืน/แสดงครั้งเดียว; D1.6 admin-issued recovery link redeem ต้อง revoke user-held batch ด้วย; D1.7 คง 22-char base64url 128-bit + SHA-256 + 10 รหัส; D1.8 audit actions แยก `recovery_codes_issue`/`recovery_codes_redeem`/`recovery_codes_revoke`; D1.9 bucket `recoveryCodesPublicByIp` 30/15m + `RECOVERY_INVALID` (ไม่มี per-account lockout); D1.10 `POST /api/me/recovery-codes` ต้อง fresh session ≤10 นาที

## การตัดสินใจ / Implementation

### 1. Core helpers (`src/server/auth/recovery-codes.ts` — refactor โดยคง exports/behavior เดิม)

- เพิ่ม type `RecoveryCodeClient = Pick<PrismaClient, "recoveryCode">` และ helpers ที่ใช้ได้ทั้ง `PrismaClient`/`Prisma.TransactionClient`:
  - `revokeActiveRecoveryCodes(client, userId, now?)` → updateMany `{ userId, revokedAt: null }` data `{ revokedAt: now }` คืน count
  - `createRecoveryCodeBatch(client, userId, { count?, now? })` → revoke active เดิม + สร้าง 10 รหัสใหม่ (batchId UUID, hash SHA-256, createdAt now) คืน `{ batchId, codes, revokedCount, createdAt }` — **ไม่ห่อ transaction เอง** เพื่อให้ caller รวม audit/mutation อื่นใน transaction เดียว
  - `consumeRecoveryCodeOn(client, userId, code, now)` → updateMany `{ userId, codeHash, usedAt:null, revokedAt:null }` data `{ usedAt: now }` คืน boolean (atomic single-use)
- `issueRecoveryCodes`, `consumeRecoveryCode`, `revokeRecoveryCodes` เดิมยังคืนค่า/พฤติกรรมเดิม (delegate ไป helpers; `issueRecoveryCodes` ใช้ `db.$transaction`)
- คงรูปแบบรหัส 10 รหัส × `randomBytes(16).toString("base64url")` (22 ตัวอักษร, 128-bit, case-sensitive) + `hashRecoveryCode` SHA-256 hex

### 2. Domain constants / schema / rate limit

- `AUTH_RATE_LIMITS.recoveryCodesPublicByIp = { windowSeconds: 900, max: 30 }` (bucket แยกจาก `recoveryPublicByIp` ของ admin-issued link)
- `IDEMPOTENCY_ACTIONS.issueOwnRecoveryCodes = "me.recoveryCodes.issue"`
- ใหม่ `src/domain/schemas/user-recovery-codes.ts`: strict `{ username (trim 3–30, a–z A–Z 0–9 _ .), code (trim 16–256, base64url [A-Za-z0-9_-]), newPassphrase (string ≤1024) }` + test 2
- ใหม่ `src/server/auth/user-recovery-codes-public-rate-limit.ts`: `guardUserRecoveryCodesPublicRateLimit` key prefix `recovery-codes-public:` (per-IP 30/15m → 429 + Retry-After)
- ใหม่ `src/server/auth/user-recovery-codes-idempotency-result.ts`: `redactIssuedUserRecoveryCodesForReplay` คืน `{ count, createdAt }` เท่านั้น (ไม่คืน `recoveryCodes`)

### 3. Service (`src/server/auth/user-recovery-codes.ts`)

- `issueOwnRecoveryCodes({ actor, requestId, db, now? })`:
  - transaction: `acquireTransactionAdvisoryLock(tx, "recovery-codes:{actorId}")` → re-check user active + credential password → `createRecoveryCodeBatch` (revoke ชุดเดิม + สร้าง 10 รหัสใหม่) → audit `recovery_codes_issue` (actorUserId user, actorRoleSummary `platform_super_admin`/`member`, targetType `user`, changeSummary `{ count:10, batchId, revokedPreviousCount }` — ไม่มีรหัส/hash) → คืน `{ recoveryCodes, count:10, createdAt }`
  - ถ้า user ไม่ active/ไม่มี credential → `409 STATE_CONFLICT`
- `redeemUserRecoveryCode({ input, requestId, db, now? })`:
  - pre-check: find user by `username` (trimmed) active + credential ไม่งั้น generic `400 RECOVERY_INVALID`; find active code row ด้วย `hashRecoveryCode(code)` (userId + usedAt null + revokedAt null) ไม่งั้น generic 400; validate `newPassphrase` (`validatePassphrase`) → `422 VALIDATION_FAILED` field `newPassphrase` (ไม่ consume code); hash รหัสใหม่ด้วย Better Auth `hashPassword` ก่อน transaction
  - transaction (advisory lock `recovery-codes:{userId}`): re-check active + credential → `consumeRecoveryCodeOn` (ต้อง true; กันใช้ซ้ำ/พร้อมกัน) → update credential password hash (`account.updateMany` count ≥1) → `session.deleteMany({ userId })` → `createRecoveryCodeBatch` (revoke batch เก่ารวมรหัสที่ใช้ + ออก 10 รหัสใหม่) → audit `recovery_codes_redeem` (actor user, actorRoleSummary `recovered_user`, targetType `user`, changeSummary `{ sessionsRevoked, newBatchId, revokedPreviousCount }` — ไม่มีรหัส/passphrase) → ล้มเหลวใด ๆ rollback ทั้งหมด
  - หลัง commit: `revokeBoardRoomConnectionsForUser({ db, userId, reason: "recovery_code_redeemed" })` best-effort
  - คืน `{ recovered: true, recoveryCodes: string[10], count: 10 }` — ไม่ตั้ง session cookie/ไม่ auto-login; UI ต้องแสดงรหัสใหม่ครั้งเดียวและให้ login ใหม่
  - ไม่ bump `accountRevision`; ไม่แตะ Member/owner linkage/roles/status

### 4. Routes

- `POST /api/me/recovery-codes` (`src/app/api/me/recovery-codes/route.ts`): `runApiRoute` → `guardMutationOrigin` → `requireFreshUserSession` (401 unauth, 403 `REAUTH_REQUIRED` ถ้า session เก่า >10 นาที, mutation rate limit เดิม) → `executeIdempotentMutation` K2 required (`Idempotency-Key`, action `me.recoveryCodes.issue`, payload `{ operation: "issue" }`, targetContext actorId, `serializeResult: redactIssuedUserRecoveryCodesForReplay`) → 201 envelope `{ recoveryCodes, count, createdAt }`; replay คืนเฉพาะ `{ count, createdAt }`
- `POST /api/auth/recovery-codes/redeem` (`src/app/api/auth/recovery-codes/redeem/route.ts`): `runApiRoute` → `guardMutationOrigin` → `guardUserRecoveryCodesPublicRateLimit` → `readJsonBody` (parse fail → `400 RECOVERY_INVALID`) → schema safeParse fail → `400 RECOVERY_INVALID` → `redeemUserRecoveryCode` → 200 `{ recovered: true, recoveryCodes, count }`; 422 newPassphrase; 429
- Coverage test `mutation-route-rate-limit-coverage.test.ts`: เพิ่ม exemption `auth/recovery-codes/redeem/route.ts` (per-IP `guardUserRecoveryCodesPublicRateLimit`) size 6→7 + test ตรวจ route ใช้ guard + `readJsonBody`

### 5. เชื่อมกับ admin-issued recovery link (`src/server/auth/recoveries.ts`)

- ใน `redeemRecovery` transaction หลัง `session.deleteMany` เพิ่ม `revokeActiveRecoveryCodes(tx, freshTarget.id, now)` — เพิกถอน user-held recovery codes ที่ยัง active ทั้งชุด (ไม่ออก batch ใหม่/ไม่คืนรหัสใน response ของ admin link; ผู้ใช้ login แล้วสร้างชุดใหม่ได้ภายหลัง)
- audit `recovery_redeem` changeSummary เพิ่ม `revokedUserCodeCount` (key ไม่มีคำต้องห้ามถูก redact; ไม่มี secret)
- ผลข้างเคียง: การใช้ admin recovery link reset รหัสผ่านจะทำให้รหัส user-held เดิมใช้ไม่ได้ทันที; การเปลี่ยนรหัสผ่านปกติผ่าน `/account` (change-password) ไม่ revoke user-held codes (ตาม spec D1.6 — ผู้ใช้ rotate เองได้)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **633 passed / 62 skipped** (+3 unit tests: schema 2, coverage test 1; +5 skipped integration จาก 630/57), `pnpm build` ผ่าน; `globals.test.ts` และ coverage tests ผ่าน
- Integration (dev DB `foundation_dev` ผ่าน `with-dev-db-realtime.mjs`):
  - `user-recovery-codes.integration.test.ts` 5 passed + `recovery-codes.integration.test.ts` 2 passed — รวม **7 passed** (69.16s): issue 10 hash-only/rotate revokes old/guards inactive+no-credential; redeem atomic (hashPassword verify old false/new true, sessions+policy 0, old batch revoked, new 10 active, linkage/accountRevision คงเดิม, audit no secret, reuse old revoked, new code redeem; weak passphrase 422 code ไม่ consume, wrong/unknown/inactive generic, revoked old code generic; concurrent 2 redemptions สำเร็จ 1/generic invalid 1; admin link redeem revokes user-held batch 10 rows + audit revokedUserCodeCount 10)
  - `recoveries.integration.test.ts` **5 passed** (90.08s) — admin-issued recovery flow เดิมไม่ regress (audit/changeSummary เพิ่ม field)
- Targeted API smoke `smoke-user-recovery-codes-api.mjs` (prod build + dev DB, log `smoke-user-recovery-codes-api-run1.log`) — **PASS run1**:
  - unauth 401; stale session 403 `REAUTH_REQUIRED`; no CSRF 403; no `Idempotency-Key` 400 `IDEMPOTENCY_KEY_REQUIRED`
  - issue 201 → 10 รหัส 22 ตัวอักษร unique, DB active 10 hash ตรง SHA-256 ไม่มี plaintext, audit `recovery_codes_issue` count 10/revokedPreviousCount 0 ไม่มี secret; K2 replay 201 คืน `{count,createdAt}` ไม่มี `recoveryCodes`/secret, DB batch เดิม; rotate ใหม่ → 10 active ใหม่ ชุดเดิม 10 revoked ทั้งหมด
  - public guards: no CSRF/evil origin 403; malformed/extra field 400 `RECOVERY_INVALID`; weak passphrase 422 field `newPassphrase` code ยัง active; wrong code/unknown username 400 generic
  - redeem สำเร็จ 200 `{ recovered:true, recoveryCodes:10, count:10 }` ไม่มี Set-Cookie; batch ใหม่ 10 active/hash ตรง, รหัสที่ใช้มี usedAt, ชุดเดิม revoked; sessions เดิมถูกลบ (sessionsRevoked 2) + `/api/me` 401; audit `recovery_codes_redeem` actorRole `recovered_user` ไม่มี secret; login รหัสเก่า 401/รหัสใหม่ 200; รหัสเก่า reuse 400; รหัสใหม่ redeem ต่อ 200
  - admin-issued recovery link redeem → user-held active codes เหลือ 0 (10 rows revokedAt set), audit `recovery_redeem` `revokedUserCodeCount: 10`, login รหัสใหม่ 200, ไม่มี Set-Cookie
  - server log ไม่มีรหัส/passphrase/link token; cleanup leftoverUsers/leftoverCodes/leftoverTokens/rateLimit 0; cleanup checker 0 (`existingMedia` 1); audit rows append-only remain
- ประวัติ: run1 ผ่านเลย (ไม่มี script fix)

## ข้อจำกัด / ต่อไป

- **ยังไม่มี UI:** increment 3 `/account/recovery-codes` (สถานะ/สร้าง/หมุนชุด + issued notice 10 รหัส + copy-all + alertdialog + REAUTH_REQUIRED + tests/smoke) และ increment 4 `/recovery/codes` (ฟอร์ม username/code/passphrase ใหม่/ยืนยัน + success แสดงชุดใหม่ + login link + ลิงก์จาก help card `/recovery`) — รออนุมัติ/ตรวจ increment 1 ก่อน
- HTTP smoke ไม่ได้ยิง 429 per-IP bucket (`recoveryCodesPublicByIp`; coverage test + helper pattern เดียวกับ invite/recovery) และไม่ได้ทดสอบ 429 UX; ไม่มี per-account lockout ตามดีไซน์ (128-bit code + per-IP)
- คง SHA-256 (ไม่ใช่ HMAC) และรูปแบบ 22-char base64url ตาม D1.7; ไม่มี migration/schema change; `auth_recovery_code` ไม่มี index บน `(userId, codeHash)` (สแกน ≤10 rows/user ผ่าน prefix userId index เดิม)
- admin-issued link reset revokes user-held batch แต่ไม่สร้างชุดใหม่ให้ใน flow นั้น; normal change-password ไม่ revoke user-held codes; offline recovery runbook/Ops cleanup/retention ยังไม่ทำ; ยังไม่รัน full e2e/integration/security/Firefox/Safari/device proofs
- งานค้าง Phase 2: UI ของ user-held recovery codes, storage cap (OQ-11/12), IT-016 ส่วนที่เหลือ; งานอื่น: IT-011 2C (OPEN-01/02), IT-014C increment 7/deploy/production proofs
