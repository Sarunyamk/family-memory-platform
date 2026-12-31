# Recovery link + code redeem flow — draft scope & API contract

สถานะ: confirmed 2026-12-31 (D1–D8 ใช้ค่าเริ่มต้นที่แนะนำ) — increment 1 committed `d306964` (ADR-0189), increment 2 committed `5c6d8ff` (ADR-0190), increment 3 public `/recovery` UI implemented + verified + committed 2026-12-31 (code `99be580`; docs commit แยก topic) (ADR-0191)
วันที่: 2026-12-31
อ้างอิง: [authentication.md](../../docs/authentication.md) §ลืมรหัสและการช่วยเหลือ, [account-lifecycle.md](../../docs/account-lifecycle.md), [api-action-contract.md](../../docs/api-action-contract.md) §3 (Recovery), [api-cross-cutting-contract.md](../../docs/api-cross-cutting-contract.md) §1.2/§2 (K3, rate limits, secrets/logs), [api-audit-events-draft.md](../../docs/api-audit-events-draft.md), [api-parameter-register.md](../../docs/api-parameter-register.md) (PARAM-02), ADR-0009, ADR-0182 (admin accounts UI), ADR-0185 (own session API patterns)

## 1. เป้าหมาย / ขอบเขต

ให้ Super Admin (SA) ออก **recovery link + 6-digit code** ให้ผู้ใช้ที่ลืมรหัสผ่าน และให้ผู้ใช้ตั้งรหัสผ่านใหม่ผ่านหน้า public `/recovery?token=...` ได้เอง โดยไม่ต้องใช้ email/LINE และไม่เปิดเผยข้อมูลบัญชี

**ในรอบนี้ (admin-issued recovery link + code):**
1. **Backend + schema (increment แรก):** ตาราง `auth_recovery_token`, service ออก/เพิกถอน/ออกใหม่/แลกใช้, admin API (SA + reauth ≤10 นาที + K2 idempotency), public redeem API `POST /api/auth/recovery/redeem` (K3/no replay, generic errors, atomic), audit events, rate limits, tests
2. **Admin UI (increment ถัดไป):** ใน `/admin/accounts` — ปุ่ม "ออกรหัสกู้คืน" ต่อบัญชีที่เข้าเงื่อนไข + issued notice แสดง link/code ครั้งเดียว + รายการ recovery links (pending/expired/used/revoked) พร้อมเพิกถอน/ออกใหม่
3. **Public UI (increment ถัดไป):** หน้า `/recovery` — ถ้ามี `?token=` แสดงฟอร์มรหัส 6 หลัก + รหัสผ่านใหม่ + ยืนยันรหัสผ่านใหม่; ถ้าไม่มี token แสดง help card เดิม (ไม่เปิดช่องค้นหาผู้ใช้/ตั้งรหัสจาก username อย่างเดียว)

**ไม่อยู่ในรอบนี้ (แยกตัดสินใจภายหลัง):**
- **User-held recovery codes 10 รหัส** (`auth_recovery_code` / `src/server/auth/recovery-codes.ts` ที่มีอยู่แล้วแต่ยังไม่มี route/UI) — **ยังไม่ผูกกับ flow นี้**; ต้องตัดสินใจแยกเรื่องการออกชุดรหัสให้ใคร/เมื่อไร/แสดงอย่างไร/rotation หลังใช้ (ดูข้อ 9)
- Recovery request inbox ของ Family/Group Owner (ส่งคำขอถึง SA) — spec กล่าวถึงแต่ยังไม่มีแบบ/ตาราง; รอบนี้ใช้การติดต่อนอกระบบตามเดิม
- Automated email/SMS/LINE ส่งลิงก์/รหัส, offline recovery runbook/ops, cleanup job เก่าเกิน 30 วัน (Ops/IT-019), pagination/GET API สำหรับรายการ recovery (ใช้ server loader แบบเดียวกับ admin invitations; อนาคตถ้า >100 รายการต้องมี GET API แยก)
- เปลี่ยนรหัสผ่าน/revoke session/logout/reauth endpoint อื่น ๆ ที่มีอยู่แล้ว

## 2. เงื่อนไขการออก recovery link (SA)

- **Actor:** เฉพาะ `platform_super_admin` ที่ active + **fresh session** (ยืนยันรหัสล่าสุด ≤10 นาที ตาม `requireFreshUserSession`) — ใช้ `guardMutationOrigin` (Origin + CSRF), per-user mutation rate limit เดิม, K2 `Idempotency-Key` บังคับ (เหมือน admin invitations)
- **Target (ผู้ใช้ที่จะกู้):** ต้องเป็น `auth_user.status = active` และมี credential account (`providerId = "credential"` และ `password` ไม่ null) เท่านั้น
  - target ไม่มี/ไม่ใช่ UUID → `404 NOT_FOUND_OR_NO_ACCESS`
  - target inactive หรือยังไม่ตั้งรหัสผ่าน → `409 STATE_CONFLICT` (ข้อความไทยแจ้งว่าใช้ได้เฉพาะบัญชีที่ใช้งานอยู่และตั้งรหัสผ่านแล้ว; ไม่เปิด recovery ให้บัญชี pending — ใช้ invite แทน)
  - SA ออกให้ตัวเองได้ (ต้อง active+credential+session fresh) — ไม่มีผลต่อ platform role/status
- **Secret pair:** link token สุ่ม 32 bytes base64url (≥128 bits) + activation code 6 หลัก (`randomInt`, padStart) — รูปแบบเดียวกับ invite; **คืน plaintext เฉพาะครั้งที่ออก**; DB เก็บแค่ hash:
  - `tokenHash = sha256("recovery-token:" + token)` (unique)
  - `codeHash = HMAC-SHA256(BETTER_AUTH_SECRET, "recovery-code:" + recoveryId + ":" + code)` + `timingSafeEqual` (เหมือน `invitation-secrets.ts`)
- **อายุ/attempts:** 24 ชั่วโมง (`AUTH_POLICY.inviteTtlMs`), ผิดรหัสครบ 5 ครั้ง (`inviteMaxAttempts`) รวมทุกเครื่อง/IP → token ถูก revoke ทันที + audit
- **Single active link ต่อ user:** การออกใหม่/ออกซ้ำให้ user เดียวกันจะ auto-revoke token เดิมที่ยังไม่หมดอายุ/ยังไม่ใช้ (เขียน audit `recovery_revoke` reason `reissued`/`replaced`) แล้วสร้างใหม่ใน transaction เดียว (ใช้ advisory lock ต่อ user กันออกพร้อมกัน) — history ของ token เก่าคงไว้ (แสดงในรายการได้)
- **Audit:** `recovery_issue` (actor SA, target user, recoveryId, expiresAt, replaced count/IDs — ไม่มี token/code), `recovery_revoke` (reason `revoked_by_admin` | `reissued` | `replaced` | `max_attempts_exceeded`), `recovery_redeem` (actor target user/role `recovered_user`, recoveryId, sessionsRevoked — ไม่มีรหัส/secret) — `recovery_revoke` เป็น addendum จาก audit draft ที่มี `recovery_issue`/`recovery_redeem` (ต้องยืนยัน)

## 3. Data model (ข้อเสนอ)

Prisma model ใหม่ `RecoveryToken` → table `auth_recovery_token` (ต้องมี migration ใหม่):

- `id` UUID PK
- `userId` UUID FK → `auth_user.id` onDelete Cascade (target)
- `tokenHash` String @unique
- `codeHash` String
- `attempts` Int @default(0)
- `expiresAt` DateTime timestamptz(3)
- `consumedAt` DateTime? timestamptz(3) (ใช้แล้ว)
- `revokedAt` DateTime? timestamptz(3) (ถูกเพิกถอน/ผิดครบ/ถูกแทนที่)
- `createdByUserId` UUID FK → `auth_user.id` onDelete Restrict (SA ผู้ออก)
- `createdAt`, `updatedAt` timestamptz(3)
- index `[userId, createdAt]`, `[createdByUserId]`
- **Status ที่คำนวณ (ไม่เก็บ enum):** `used` ถ้า `consumedAt != null`; `revoked` ถ้า `revokedAt != null`; `expired` ถ้า `now >= expiresAt`; ไม่งั้น `pending` (ตัวช่วย resolve แบบเดียวกับ `resolveInvitationStatus`)
- ไม่เก็บ plaintext token/code/passphrase; ไม่มี `accountRevision` bump; Member/ownership/linkage ไม่ถูกแก้

## 4. API contract (ข้อเสนอ)

### 4.1 SA ออก recovery link — `POST /api/admin/users/{userId}/recovery`

- Guards: `runApiRoute` → `guardMutationOrigin` → `requireFreshUserSession` → `assertSuperAdmin` → per-user mutation rate limit (ผ่าน `requireFreshUserSession`) → K2 `Idempotency-Key` (`IDEMPOTENCY_ACTIONS.issueAdminRecovery = "admin.recovery.issue"`)
- Body: ไม่มี (หรือ `{}`; strict schema ไม่รับ field อื่น) — target มาจาก path
- สำเร็จ `201`:
  ```json
  { "ok": true, "data": { "recoveryId": "uuid", "userId": "uuid", "username": "...", "linkToken": "base64url", "activationCode": "123456", "expiresAt": "ISO" }, "requestId": "..." }
  ```
  - UI ประกอบลิงก์ `/recovery?token={linkToken}`; ไม่มี email ส่ง
- Replay K2: คืน envelope โครงสร้างเดิมแต่ **redact secret** (`recoveryId`, `expiresAt`, `userId`, `username` เท่านั้น — ไม่มี `linkToken`/`activationCode`) เหมือน `redactIssuedInvitationForReplay`
- Errors: `401 UNAUTHENTICATED`, `403 ACTION_FORBIDDEN` (ไม่ใช่ SA), `403 REAUTH_REQUIRED`, `404 NOT_FOUND_OR_NO_ACCESS`, `409 STATE_CONFLICT` (inactive/ไม่มีรหัสผ่าน), `429 RATE_LIMITED`, `400 IDEMPOTENCY_KEY_REQUIRED` / `409 IDEMPOTENCY_KEY_REUSED` / `409 IDEMPOTENCY_IN_PROGRESS`, `422 VALIDATION_FAILED`
- Audit: `recovery_issue`; response/log ไม่มี secret ใน log/access log (access log มีแค่ route/method/status/actorId/requestId)

### 4.2 SA เพิกถอน — `POST /api/admin/recovery/{recoveryId}/revoke`

- Guards เหมือน 4.1 (K2 `admin.recovery.revoke`)
- พฤติกรรม (mirror invitation revoke): `pending` → revoke (204, `revokedAt=now`, audit `recovery_revoke` reason `revoked_by_admin`); `revoked` แล้ว → 204 idempotent (ไม่เขียน audit ซ้ำ); `expired` → `409 STATE_CONFLICT` ("ลิงก์กู้คืนนี้หมดอายุแล้ว"); `used` → `409 STATE_CONFLICT` ("ลิงก์กู้คืนนี้ถูกใช้แล้ว"); ไม่มี/ไม่ใช่ UUID → `404`
- Response `204` body ว่าง (no-store) / error envelope

### 4.3 SA ออกใหม่ — `POST /api/admin/recovery/{recoveryId}/reissue`

- Guards เหมือน 4.1 (K2 `admin.recovery.reissue`)
- พฤติกรรม (mirror invitation reissue): อนุญาต `pending`/`expired`/`revoked`; `used` → `409 STATE_CONFLICT` ("ลิงก์นี้ถูกใช้แล้ว ไม่สามารถออกใหม่ได้")
  - ถ้าเดิม `pending`/`expired` → mark `revokedAt=now` + audit `recovery_revoke` reason `reissued`; แล้วสร้าง token ใหม่ให้ user เดิม (auto-revoke pending อื่นของ user ถ้ามี) + audit `recovery_issue` (reissuedFromRecoveryId)
  - target ต้องยัง active + มี credential ไม่งั้น `409 STATE_CONFLICT`
- สำเร็จ `201` โครงสร้างเดียวกับ 4.1 (secret ใหม่แสดงครั้งเดียว); replay redacted

### 4.4 Public redeem — `POST /api/auth/recovery/redeem`

- Route ตาม contract เดิม: `src/app/api/auth/recovery/redeem/route.ts`; public (ไม่ต้อง session), `runApiRoute`, `guardMutationOrigin` (Origin/CSRF), public per-IP rate limit bucket ใหม่ `recoveryPublicByIp` (30/15m; แนะนำแยกจาก invite bucket), body จำกัดด้วย `readJsonBody` (64 KiB)
- Body (`zod` strict): `{ token: base64url 16–256, code: /^\d{6}$/, newPassphrase: string ≤1024 }`
  - รูปแบบ body/token/code ผิด หรือ JSON parse ไม่ได้ → `400 RECOVERY_INVALID` generic (เหมือน invite redeem)
- **ลำดับตรวจ:**
  1. หา token ด้วย `tokenHash`; ไม่พบ/หมดอายุ/used/revoked → `400 RECOVERY_INVALID` (generic; ถ้า pending และหมดอายุให้ mark/ไม่ต้อง? ไม่เปิดเผย)
  2. ตรวจ code ด้วย HMAC + `timingSafeEqual`; ผิด → atomic increment `attempts` (SQL expression); ถ้าถึง 5 → `revokedAt=now` + audit `recovery_revoke` reason `max_attempts_exceeded`; ตอบ `400 RECOVERY_INVALID` เหมือนเดิม
  3. ตรวจ target user: ต้อง `status = active` + มี credential account password; ไม่งั้น `400 RECOVERY_INVALID` (ไม่เปิดเผยว่า inactive/ไม่มีรหัส)
  4. Validate `newPassphrase` ด้วย `validatePassphrase` → ถ้าไม่ผ่าน `422 VALIDATION_FAILED` fieldErrors `[{ field: "newPassphrase", code }]` (ใช้ error field เดิมของ passphrase; ไม่ log ค่า)
  5. Hash รหัสใหม่ด้วย Better Auth `hashPassword(normalizedPassphrase)` (`better-auth/crypto`) ก่อน transaction (เหมือน invite redemption)
- **Atomic transaction (`DB_TRANSACTION_OPTIONS`):**
  1. `recoveryToken.updateMany({ where: { id, consumedAt: null, revokedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } }, data: { consumedAt: now } })` — ต้องได้ 1 row ไม่งั้น `400 RECOVERY_INVALID` (กันใช้ซ้ำ/พร้อมกัน; มีแค่ request เดียวสำเร็จ)
  2. โหลด target + credential account ใน tx; ต้อง active + password row; ไม่งั้น throw generic invalid (rollback)
  3. `account.updateMany({ where: { userId: target.id, providerId: "credential", password: { not: null } }, data: { password: newHash } })` — ต้องได้ 1 (หรือ credential row เดียว) ไม่งั้น generic invalid
  4. ลบทุก session ของ target: `session.deleteMany({ where: { userId: target.id } })` (session policy cascade) — เก็บ `sessionsRevoked` count
  5. audit `recovery_redeem`: actor target user, actorRoleSummary `"recovered_user"`, targetType `"user"`, targetId user, outcome success, requestId, changeSummary `{ recoveryId, sessionsRevoked }` — ห้ามมี token/code/passphrase
  6. ไม่แตะ Member/owner linkage/roles/status/accountRevision; ล้มเหลวกลางทาง rollback ทั้งหมด (รหัสเดิม/sessions/token คงเดิม)
- หลัง commit (best-effort): `revokeBoardRoomConnectionsForUser({ db, userId, reason: "recovery_redeemed" })` (แนวทางเดียวกับ password-change/status route) — API revoke มีผลทันทีเพราะ session rows ถูกลบแล้ว; realtime Worker ตัด socket
- สำเร็จ `200`: `{ "ok": true, "data": { "recovered": true }, "requestId": "..." }` (ไม่มี session cookie, ไม่ auto-login, ไม่คืนข้อมูล user/รหัสเดิม) — UI แสดงข้อความสำเร็จ + ลิงก์ไป `/login` ให้เข้าสู่ระบบด้วยรหัสใหม่
- Errors: `400 RECOVERY_INVALID` (generic message "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว" — เพิ่ม `API_ERROR_CODES.recoveryInvalid = "RECOVERY_INVALID"` ตาม contract), `422 VALIDATION_FAILED` (newPassphrase), `429 RATE_LIMITED` (+ `retryAfterSeconds`, Retry-After), `403 INVALID_ORIGIN`/`INVALID_CSRF_TOKEN`, `400 MALFORMED_REQUEST` (body ใหญ่เกินหรือรูปแบบไม่ถูกต้อง), `500 INTERNAL_ERROR` generic
- K3/no generic idempotency replay; domain guards (token single-use + attempts + expiry) เป็นตัวกันซ้ำ; retry หลัง timeout ให้ผู้ใช้/login ตรวจสถานะแทนการ replay secret

## 5. UI scope (increment ถัดไปหลัง backend ผ่าน)

### 5.1 Admin UI (`/admin/accounts`)

- **ต่อผู้ใช้ใน `AdminUserCard`:** ปุ่ม "ออกรหัสกู้คืน" แสดงเฉพาะ `status === "active" && hasCredential`; กดแล้วเปิด inline `alertdialog` ยืนยัน (focus ปุ่มยกเลิก/Tab trap/Escape/focus restore ตาม shared `useInlineConfirmDialog`) → เรียก `POST /api/admin/users/{userId}/recovery` (K2 + `Idempotency-Key` + CSRF) → แสดง `IssuedRecoveryNotice` (component ใหม่) ที่ показываетลิงก์ `/recovery?token=...`, รหัส 6 หลัก, วันหมดอายุ, note "แสดงเพียงครั้งเดียว" + ปุ่มซ่อน; reload/dismiss แล้ว secret หายจาก state/DOM
- **ส่วน جديد "ลิงก์กู้คืนบัญชี":** list ล่าสุด (limit 100 จาก server loader เดิมบน `/admin/accounts`, อ่าน metadata จาก DB ตรง — ไม่มี tokenHash/codeHash/plaintext) แสดง target username, สถานะ (รอใช้/หมดอายุ/ใช้แล้ว/ถูกเพิกถอน), `หมดอายุ`, `สร้างเมื่อ`; ปุ่ม "เพิกถอน" (pending) + "ออกใหม่" (pending/expired/revoked) ผ่าน alertdialog ยืนยัน + handling 409 conflict reload / error; success notice; empty state
- ใช้ shared patterns เดิม: `useInlineConfirmDialog`, `Button`, `Card`, `Badge`, `EmptyState`, `formatBangkokDateTime`, `formatApiErrorNotice`; Thai content constants; server loader เพิ่ม `recoveryTokens` (ไม่กระทบ loader invitations)
- Security: secret เก็บใน memory state เท่านั้น; ไม่มี GET API คืน secret; ปุ่ม/ข้อความไม่ทำ log

### 5.2 Public UI (`/recovery`)

- ถ้า URL ไม่มี `token` (หรือ token ว่าง): แสดง `RecoveryHelpCard` เดิม (steps + notice "ยังไม่เปิดให้ตั้งรหัสผ่านใหม่จากหน้านี้โดยตรง" ต้องปรับข้อความให้สอดคล้องว่าติดต่อ SA เพื่อขอลิงก์กู้คืน; ไม่มีช่อง username/search)
- ถ้ามี `token`: แสดงฟอร์มกู้คืน:
  - `รหัสกู้คืน 6 หลัก` (`inputMode="numeric"`, `autoComplete="one-time-code"`, maxLength 6)
  - `รหัสผ่านใหม่` + `ยืนยันรหัสผ่านใหม่` (ใช้ `PassphraseField` + hint นโยบายอังกฤษ 8–128)
  - note: ตั้งรหัสใหม่แล้ว **ทุกอุปกรณ์จะถูกออกจากระบบ** และต้องเข้าสู่ระบบใหม่; ไม่เปลี่ยนชื่อเข้าใช้/ครอบครัว/สมาชิก
  - ปุ่ม "ตั้งรหัสผ่านใหม่"
  - client validation (code 6 หลัก, passphrase policy, confirm ตรง) + server error mapping: `RECOVERY_INVALID` generic, 422 field errors, 429 rate limit notice, network generic
  - success state: การ์ด "ตั้งรหัสผ่านใหม่แล้ว" + note ออกจากระบบทุกอุปกรณ์แล้ว + ปุ่ม/ลิงก์ `ไปหน้าเข้าสู่ระบบ` (`/login`); เคลียร์ token/code/passphrase จาก state; `window.history.replaceState` เอา `?token` ออกจาก URL (กัน token ค้างใน history/แชร์ต่อ)
  - token ใน URL ต้องไม่ถูก log (access log ใช้ route normalized ไม่มี query อยู่แล้ว) / ไม่แสดงใน error message / ไม่ใส่ hidden field ที่ส่งซ้ำ
- หน้าต้อง mobile-first 360px, Thai typography, keyboard focus visible, full-page axe 0 violations, 200% zoom/mobile smoke

## 6. Rate limits / security / logging

- Public redeem: per-IP bucket `recoveryPublicByIp` 30/15m (เพิ่มใน `AUTH_RATE_LIMITS` + helper `guardRecoveryPublicRateLimit` แยก key prefix `recovery-public:`); per-token wrong-code 5 ครั้งสะสมทุกเครื่อง/IP (atomic SQL increment + revoke at 5) — รูปแบบเดียวกับ `invite-public-rate-limit` + `recordFailedActivationAttempt`
- Admin issue/revoke/reissue: per-user mutation 120/min (ผ่าน `requireFreshUserSession`) + fresh ≤10 นาที + CSRF/Origin + K2 idempotency
- Secrets: plaintext token/code/passphrase ปรากฏเฉพาะใน response ของ issue/reissue (ครั้งเดียว) และ input ของ redeem; **ห้าม** ใน log/access log/audit/error/URL ที่เก็บ; access log ปัจจุบัน log แค่ route/method/status/actorId/requestId ไม่มี body/query (ตรวจ coverage test)
- Audit redaction: เพิ่ม `recovery_issue`/`recovery_revoke`/`recovery_redeem` ใน audit events + redaction rules (`recoveryCode`, `token`, `code`, `newPassphrase` ต้องถูก redact); audit rows append-only
- CSRF/Origin: admin routes ผ่าน `guardMutationOrigin`; public redeem ผ่าน `guardMutationOrigin` (เหมือน invite redeem)
- Cookie/session: redeem ลบ session ทั้งหมด; ตอบไม่ตั้ง cookie ใหม่; /login ใช้ normal login flow (rate limits เดิม)
- ไม่มี enumeration: generic `RECOVERY_INVALID` สำหรับ token ไม่มี/หมดอายุ/used/revoked/code ผิด/inactive/ไม่มี credential; ไม่คืนชื่อ user/Family ในหน้า recovery

## 7. Acceptance / tests (ร่าง)

**Backend unit/integration:**
- secrets: token/code hash+verify, plaintext ไม่ปรากฏใน DB/audit/log, effective status resolver
- issue: SA + fresh session สำเร็จ → 201 secrets ครั้งเดียว, DB เก็บ hash เท่านั้น, expiresAt ~24h, attempts 0; ไม่ใช่ SA → 403; stale session → 403 REAUTH_REQUIRED; inactive → 409; pending user ไม่มี credential → 409; ไม่มี user/ไม่ใช่ UUID → 404; K2 replay → redacted ไม่มี secret; reuse payload ต่าง → 409; issue ซ้ำ auto-revoke token เดิม pending + audit + single active
- revoke: pending → 204 + revokedAt + audit; revoked ซ้ำ → 204 ไม่ audit เพิ่ม; expired/used → 409; missing → 404
- reissue: pending/expired/revoked → 201 secret ใหม่ + old revoked + audit; used → 409; target inactive → 409
- redeem happy path: 200 `{ recovered: true }`, รหัสใหม่ login ได้/รหัสเดิม login ไม่ได้, ทุก session ถูกลบ, realtime revoke ถูกเรียก (mock/spy), audit `recovery_redeem` ไม่มี secret, Member/roles/status/accountRevision ไม่เปลี่ยน, token consumedAt set
- redeem errors: token ไม่มี/หมดอายุ/revoked/used → 400 RECOVERY_INVALID generic; code ผิด 1–4 ครั้ง attempts เพิ่ม, ครั้งที่ 5 revoke + audit, code ถูกหลังจากนั้น fail; inactive/ไม่มี credential → generic; passphrase ผิด policy → 422 fieldErrors `newPassphrase`; malformed JSON/body ผิด → 400 RECOVERY_INVALID; 429 per-IP + Retry-After; CSRF/Origin 403
- concurrency: สอง redeem พร้อมกัน → สำเร็จ 1 / generic invalid 1 (password/session ถูกเปลี่ยนครั้งเดียว); rollback เมื่อล้มกลาง transaction → รหัสเดิม/sessions/token ไม่เปลี่ยน
- logs/audit: spies/logs ไม่มี plaintext token/code/passphrase; access log coverage ผ่าน; mutation rate-limit/CSRF coverage tests ผ่าน (route ใหม่)
- migration: `prisma migrate dev`/deploy test บน dev DB; schema integration tests ผ่าน

**UI smoke (แยก increment):**
- admin `/admin/accounts`: ปุ่มออกรหัสกู้คืนเฉพาะ eligible; alertdialog focus/Escape restore; issued notice แสดง secret ครั้งเดียว, dismiss/reload หาย; revoke/reissue dialogs + conflict/error states; full-page axe 0 violations, mobile 390, 200% zoom, cleanup DB 0; keyboard-only flow ตาม pattern ADR-0178/0187
- public `/recovery`: no token → help card; with token → form validation, generic invalid, wrong code attempts, expired/used/revoked, success → login link; token removed from URL after success; full-page axe 0, mobile 390, 200% zoom; cleanup DB 0

## 8. Increment / commit split (ข้อเสนอ)

1. `feat(auth): add admin-issued recovery link backend (Phase 2)` — schema/migration + service + admin issue/revoke/reissue API + public redeem API + tests/coverage
2. `docs: record recovery link backend (ADR-xxxx)` — เอกสาร/ADR + อัปเดต STATUS/PROGRESS/work-plan/implementation-tasks/shared-code-registry/README
3. `feat(admin): add recovery link management UI on /admin/accounts` — UI increment (ใช้ API เดิม) + tests/smoke + ADR
4. `feat(auth): add public recovery redeem UI on /recovery` — UI increment + tests/smoke + ADR

(ทุก increment หยุดส่งตรวจ/รอ `ok` ก่อน commit/push ตามกฎเดิม)

## 9. ข้อตัดสินใจที่ต้องยืนยันก่อนเริ่ม implement

| # | เรื่อง | ข้อเสนอเริ่มต้น (แนะนำ) | ทางเลือก/หมายเหตุ |
| --- | --- | --- | --- |
| D1 | **ขอบเขต recovery codes 10 รหัส (`auth_recovery_code`)** | **พักไว้ก่อน** — รอบนี้ทำเฉพาะ admin-issued recovery link+code; `recovery-codes.ts` คงเป็น core ที่ยังไม่ผูก route/UI | หากต้องการรวม: ต้องตัดสินใจเพิ่มว่าใครออกชุด 10 รหัสให้ใคร/เมื่อไร (SA เห็น/พิมพ์เก็บ?), ผู้ใช้ใช้อย่างไร, หน้า UI ไหนแสดง/พิมพ์ครั้งเดียว, การ rotate หลัง redeem — งานเพิ่มมากและควรเป็นดีไซน์แยก |
| D2 | **เงื่อนไข target ที่ออก recovery ได้** | Active + มี credential password (`hasCredential`); inactive/pending/no-password → 409 STATE_CONFLICT; SA ออกให้ตัวเองได้ | ถ้าอยากให้ออกให้ inactive ได้แล้วแต่ redeem ต้อง active: ต้องกำหนดข้อความ/สถานะ token ที่ค้าง; เริ่มต้นไม่แนะนำ |
| D3 | **จำนวน active link ต่อ user** | 1 อัน — การออก/ออกใหม่ auto-revoke token เดิมที่ยัง pending (audit `recovery_revoke` reason `reissued`/`replaced`) | ทางเลือก: คืน 409 ให้ใช้ปุ่มออกใหม่ในรายการ; เริ่มต้น auto-revoke สะดวกกว่าและกันสับสน |
| D4 | **กฎ revoke/reissue** | mirror invitations: revoke pending→204, revoked→204, expired/used→409; reissue pending/expired/revoked→201, used→409 | ต้องการให้ revoke expired ได้ (204) หรือไม่? เริ่มต้น mirror invitation |
| D5 | **Redeem สำเร็จต้อง login ใหม่ (ไม่ auto session)** | ใช่ — ตอบ `{ recovered: true }` เท่านั้น, UI พาไป `/login`, ลบทุก session | ตรง contract "สำเร็จ/ต้อง login ใหม่"; ถ้าต้องการ auto-login ต้องสร้าง session cookie ใหม่ซึ่งขัดข้อความ "ต้อง login ใหม่" |
| D6 | **Audit actions** | เพิ่ม `recovery_issue`, `recovery_revoke`, `recovery_redeem` (audit draft มี `recovery_issue`/`recovery_redeem`; `recovery_revoke` เป็น addendum) | ยืนยันชื่อ/เพิ่มใน audit draft |
| D7 | **Token/code delivery** | ไม่มี email/SMS/LINE — SA คัดลอกลิงก์ `/recovery?token=...` และรหัส 6 หลักแยกช่องทาง; แสดงครั้งเดียวใน UI (memory state) | ตรง ADR-0009 |
| D8 | **Recovery request จาก Owner** | ไม่ทำ inbox ในรอบนี้ — ใช้การติดต่อนอกระบบ (help card บอกให้ติดต่อเจ้าของครอบครัว/ผู้ดูแล) | ถ้าต้องการ inbox ต้องมี model/route ใหม่ + UI ทั้ง owner/SA |

> ยืนยัน 2026-12-31: ผู้ใช้ตอบ `ok` ยอมรับค่าเริ่มต้น D1–D8 (D1 พัก recovery codes 10 รหัสไว้ก่อน) — increment 1 (backend/schema/API) committed `d306964` (ADR-0189); increment 2 (admin UI) committed `5c6d8ff` (ADR-0190); increment 3 (public `/recovery` UI) implemented + verified + committed 2026-12-31 (code `99be580`; docs commit แยก topic) (ADR-0191)
