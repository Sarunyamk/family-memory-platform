# User-held recovery codes (10 รหัส) — decision brief & scope draft

สถานะ: confirmed 2027-01-01 (D1.1–D1.11 ใช้ค่าเริ่มต้นที่แนะนำ) — increment 1 backend implemented + verified + committed 2027-01-01 (code `cd540f3`; docs commit แยก topic) (ADR-0193); increment 3 account UI (`/account/recovery-codes`) implemented + verified + committed 2027-01-01 (code `70830dd`; docs commit แยก topic) (ADR-0194); increment 4 public `/recovery/codes` implemented + verified + committed 2027-01-01 (code `8cd9e1b`; docs commit แยก topic) (ADR-0195)
วันที่: 2027-01-01
อ้างอิง: [authentication.md](../../docs/authentication.md) §ลืมรหัสและการช่วยเหลือ/§Super Admin คนเดียว, [ADR-0009](../../docs/adr/0009-local-invite-login-and-device-sessions.md), [ADR-0058](../../docs/adr/0058-english-only-passphrase-minimum-8.md), [ADR-0189](../../docs/adr/0189-recovery-link-and-redeem-backend.md), [ADR-0190](../../docs/adr/0190-admin-recovery-link-management-ui.md), [ADR-0191](../../docs/adr/0191-public-recovery-redeem-ui.md), `src/server/auth/recovery-codes.ts`, `prisma/schema.prisma` (RecoveryCode), [proof-evidence-log](../../docs/proof-evidence-log.md) EV-015 (Recovery codes), [api-audit-events-draft.md](../../docs/api-audit-events-draft.md)

## 1. บริบท / ข้อกำหนดที่ freeze แล้ว

จาก authentication.md:

- แสดง **recovery codes 10 รหัส** ที่สุ่มเดาไม่ได้ (≥128 bits/รหัส) **ครั้งเดียว** ให้ผู้ใช้เก็บนอกเว็บ (พิมพ์เก็บ/password manager) — ไม่ใส่ Git/log/User export, DB เก็บเฉพาะ hash
- แต่ละรหัส **ใช้ได้ครั้งเดียว** เพื่อเข้าสู่ flow ตั้งรหัสใหม่ที่จำกัดสิทธิ์ **ไม่เปิด administrative session เต็มทันที**
- เมื่อตั้งรหัสใหม่แล้ว: **revoke ทุก session + revoke recovery codes เก่าทั้งชุด + ออกชุดใหม่พร้อม audit โดยไม่ log รหัส**; ต้องยืนยันรหัสใหม่ก่อนทำ admin actions
- หากสูญเสียทั้งรหัสผ่าน session และ recovery codes → ใช้ offline recovery runbook (ops) เท่านั้น; ไม่ใช้คำถามชื่อญาติ/วันเกิดเป็นรหัสกู้
- Super Admin คนเดียวก่อน + private bootstrap/offline recovery codes; ไม่มี public shortcut สร้าง admin
- AUTH-PROOF-05: 10 รหัส/ชุด, ≥128 bits, ใช้ครั้งเดียว, แสดงครั้งเดียว, ตั้งรหัสใหม่แล้วเพิกถอน batch เก่า/session เดิม

## 2. สิ่งที่มีในโค้ดแล้ว (core ที่ยังไม่ผูก route/UI)

- ตาราง `auth_recovery_code` (`RecoveryCode`): `id`, `userId` (FK auth_user Cascade), `codeHash`, `batchId`, `usedAt?`, `revokedAt?`, `createdAt`; index `[userId, batchId]`
- `src/server/auth/recovery-codes.ts`:
  - `generateRecoveryCodes()` = 10 รหัส จาก `randomBytes(16).toString("base64url")` → 128-bit, 22 ตัวอักษร (case-sensitive, มี `-`/`_` ได้)
  - `hashRecoveryCode(code)` = SHA-256 hex (ไม่มี salt/HMAC; 128-bit entropy ทำให้ brute force ไม่ feasible)
  - `issueRecoveryCodes(db, userId, { count?, now? })`: revoke รหัสเดิมที่ยัง active (`revokedAt=now`) + สร้าง batch ใหม่ (`batchId` ใหม่) + คืน plaintext 10 รหัสครั้งเดียว
  - `consumeRecoveryCode(db, userId, code, now?)`: `updateMany where { userId, codeHash, usedAt:null, revokedAt:null } data usedAt=now` → true เมื่อ count=1
  - `revokeRecoveryCodes(db, userId, now?)`: revoke รหัส active ทั้งหมด
- `recovery-codes.integration.test.ts` ทดสอบ hash-only, ใช้ครั้งเดียว, revoke batch เก่า, generate 10 รหัส unique
- **ยังไม่มี:** route/API/UI, audit events สำหรับ user-held codes, การเชื่อมกับ admin-issued recovery link (ADR-0189) หรือหน้า `/account`, `/recovery`
- หมายเหตุ audit: ADR-0189 ใช้ชื่อ `recovery_issue` / `recovery_revoke` / `recovery_redeem` สำหรับ **admin-issued recovery link** ไปแล้ว — user-held codes ต้องใช้ชื่อแยกเพื่อไม่ให้ปนกัน

## 3. ขอบเขตที่เสนอ (ยังไม่ implement — รอคำตอบ D1.1–D1.11)

### 3.1 หลักการ

- **ไม่ต้องเพิ่ม dependency/บริการเสียเงิน; ไม่มี email/SMS/LINE**
- ใช้ตาราง `auth_recovery_code` + ฟังก์ชัน core เดิมเป็นฐาน (ไม่ต้อง migration ใหม่ ถ้าไม่เพิ่ม index/คอลัมน์)
- ใช้ pattern เดิม: `hashPassword` (Better Auth), `validatePassphrase`, `requireFreshUserSession` (reauth ≤10 นาที), `executeIdempotentMutation` K2, `guardMutationOrigin` (Origin/CSRF), rate-limit bucket, audit `writeAuditEvent`, realtime `revokeBoardRoomConnectionsForUser` แบบ best-effort, public error generic
- **ไม่มี administrative session ถูกสร้างจาก recovery code** — flow เป็น public reset เท่านั้น; หลังสำเร็จต้อง login ใหม่ด้วยรหัสใหม่

### 3.2 Flow ที่เสนอ (single-step reset, ไม่ mint session)

1. **ผู้ใช้สร้าง/หมุนชุดรหัสของตน** (ขณะ login อยู่):
   - UI ที่ `/account/recovery-codes` (ลิงก์/การ์ดจาก `/account`) แสดงสถานะ: ยังไม่มีชุด / มีรหัสใช้ได้ N รหัส (สร้างเมื่อ …)
   - ปุ่ม "สร้างชุดรหัสกู้คืน" / "สร้างชุดใหม่" → alertdialog ยืนยัน (สร้างชุดใหม่จะเพิกถอนชุดเดิมทั้งหมด) → `POST /api/me/recovery-codes` (K2 idempotency, CSRF, fresh session) → API เรียก `issueRecoveryCodes` + audit → คืน **10 รหัส plaintext ครั้งเดียว** → UI แสดง notice รายการรหัส (monospace), copy-all, note "แสดงเพียงครั้งเดียว บันทึกไว้ในที่ปลอดภัย" + dismiss; reload/dismiss แล้ว secret หายจาก state/DOM; replay K2 = redacted (ไม่คืนรหัสอีก)
   - ไม่มี GET API ใหม่: หน้า `/account/recovery-codes` ใช้ server loader อ่าน metadata จาก DB (`activeCount`, `latestBatchCreatedAt`) แบบเดียวกับ admin accounts
2. **ผู้ใช้กู้บัญชีด้วย recovery code** (public):
   - `/recovery/codes` (หรือ route ที่ตัดสิน) — ฟอร์ม: username, recovery code, รหัสผ่านใหม่, ยืนยันรหัสผ่านใหม่ (ไม่ต้องมี token/link)
   - `POST /api/auth/recovery-codes/redeem` body `{ username, code, newPassphrase }` → ตรวจ Origin/CSRF + public rate limit
   - ตรวจ username (normalize/trim ตาม login) + `consumeRecoveryCode`/transaction; code ผิด/ไม่มี/ถูกใช้/ถูกเพิกถอน/inactive/ไม่มี credential → `400 RECOVERY_INVALID` generic
   - รหัสผ่านผิด policy → `422 VALIDATION_FAILED` field `newPassphrase`
   - Atomic transaction: consume code (ครั้งเดียว) + `hashPassword` update account + `session.deleteMany` ทุก session + `revokeRecoveryCodes` ชุดเก่า + `issueRecoveryCodes` ชุดใหม่ (10 รหัส, batchId ใหม่) + audit; ล้มเหลว rollback ทั้งหมด
   - หลัง commit: realtime revoke best-effort; สำเร็จ `200 { ok:true, data:{ recovered:true, recoveryCodes: string[] } }` (รหัสชุดใหม่แสดงครั้งเดียว) — **ไม่ตั้ง session cookie / ไม่ auto-login**; UI แสดง success + รายการรหัสชุดใหม่ (ต้องบันทึก) + ปุ่มไป `/login`
   - ถ้าผู้ใช้ปิดหนี้ก่อนบันทึกรหัสชุดใหม่ → login ด้วยรหัสใหม่แล้วสร้างชุดใหม่ได้ที่ `/account/recovery-codes`; admin-issued recovery link ยังเป็นทางกู้สำรอง

### 3.3 API ที่เสนอ (ต้องยืนยันชื่อ/ขอบเขต)

- `POST /api/me/recovery-codes` — ผู้ใช้ที่ login (fresh session) สร้าง/หมุนชุด 10 รหัสของตน; K2 `Idempotency-Key` (replay redacted: `{ batchId?, count, createdAt? }` ไม่มีรหัส); response 201 `{ recoveryCodes: string[], count: 10, createdAt }`; audit `recovery_codes_issue` (หรือชื่อที่ยืนยัน)
- `POST /api/auth/recovery-codes/redeem` — public; body `{ username, code, newPassphrase }`; K3/no generic replay (domain guard single-use); response 200 `{ recovered: true, recoveryCodes: string[], count: 10 }`; audit `recovery_codes_redeem`; generic `400 RECOVERY_INVALID`, `422`, `429`
- **ไม่มี** GET API คืนรหัส; ไม่มี route ให้ SA ดู/ออกรหัสแทนผู้ใช้ (SA ใช้ admin-issued recovery link เดิม; ถ้าต้องการให้ SA rotate แทนต้องเป็น scope/decision เพิ่ม)

### 3.4 การเชื่อมกับ recovery link ของ SA (ADR-0189)

- เสนอ: เมื่อ **admin-issued recovery link redeem สำเร็จ** ให้ `revokeRecoveryCodes` (เพิกถอนชุด user-held codes ที่ยัง active ของ user นั้น) ใน transaction เดียวกัน — ไม่ออกชุดใหม่ใน response ของ admin link; ผู้ใช้ login ด้วยรหัสใหม่แล้วสร้างชุดใหม่ที่ `/account/recovery-codes` ได้
- เหตุผล: หลัง reset รหัสผ่าน รหัสเก่าที่อาจรั่วไหลต้องใช้ไม่ได้ตาม authentication
- ทางเลือก: ไม่แตะ user-held codes (churn น้อยกว่า แต่ขัดหลัก "revoke recovery codes เก่าทั้งชุดเมื่อตั้งรหัสใหม่")

### 3.5 UI ที่เสนอ

- **`/account/recovery-codes`** (real UI increment): server loader (metadata), การ์ดสถานะ + count, ปุ่มสร้าง/สร้างชุดใหม่ + alertdialog (shared `useInlineConfirmDialog`), issued notice รายการ 10 รหัส + copy-all + note once + dismiss, error/conflict (REAUTH_REQUIRED ข้อความให้ login ใหม่), mobile/200%/axe/keyboard ตามมาตรฐาน
- **หน้า `/account`:** เพิ่มการ์ด/ลิงก์ "รหัสกู้คืนบัญชี" → `/account/recovery-codes` (ไม่แสดงรหัสในหน้า `/account`)
- **`/recovery` help card:** เพิ่มลิงก์/ปุ่ม "ใช้รหัสกู้คืน 10 หลัก" → `/recovery/codes`; หน้า `/recovery/codes` มีฟอร์ม username/code/new passphrase/confirm + error mapping + success (รหัสชุดใหม่ + login link)
- **Admin UI:** ไม่เปลี่ยน (admin-issued link อยู่แล้ว)

### 3.6 Audit / rate limit / security

- Audit ใหม่ (แยกจาก admin link): `recovery_codes_issue` (actor user; targetType `user`; changeSummary `{ count, batchId?  }` — **ห้ามมี code/hash**), `recovery_codes_redeem` (actor userId; actorRoleSummary `recovered_user`; changeSummary `{ sessionsRevoked, newBatchId? }` — ห้ามมี code/hash), `recovery_codes_revoke` (กรณี replace/revoke; reason `replaced` | `admin_recovery_redeem`); redaction key ต้องไม่ตั้งชื่อมี `recoveryCode`/`hash`/`token`
- Rate limit: per-IP bucket ใหม่ `recoveryCodesPublicByIp` (30/15m; แนะนำแยกจาก `recoveryPublicByIp` ของ admin link) + generic `RECOVERY_INVALID`; รหัส 128-bit ทำให้ brute force ไม่ feasible; ไม่แนะนำ per-account lockout (เลี่ยง DoS ล็อกบัญชีผู้ใช้)
- Token/code/plaintext ไม่ลง log/audit/error/URL; copy-all ใช้ Clipboard API (fallback select text?) — ตรวจ CSP/hydration
- Fresh session: `POST /api/me/recovery-codes` ใช้ `requireFreshUserSession` (reauth ≤10 นาที) — ยังไม่มี reauth UI endpoint; ถ้า session เก่าจะได้ 403 REAUTH_REQUIRED ให้ผู้ใช้ login ใหม่ (ข้อความแนะนำ)

## 4. ข้อตัดสินใจที่ต้องยืนยัน (D1.1–D1.11)

| # | เรื่อง | ข้อเสนอเริ่มต้น (แนะนำ) | ทางเลือก/ผลกระทบ |
| --- | --- | --- | --- |
| D1.1 | **ใครมี user-held recovery codes** | **ผู้ใช้ active ทุกคนที่มี credential** (รวม SA) | SA-only: ตรงบริบท Super Admin เดี่ยว แต่ผู้ใช้ทั่วไปไม่มี self-recovery; ทุกคนช่วยลดภาระ SA |
| D1.2 | **ได้ชุดแรกอย่างไร** | ผู้ใช้ login แล้วกดสร้างเองที่ `/account/recovery-codes` (ต้อง fresh session); ไม่ auto-issue ตอนสมัคร/bootstrap | auto-issue ตอนสร้างบัญชี/ครั้งแรกต้องเก็บ plaintext ไว้แสดงภายหลัง (ขัดหลักแสดงครั้งเดียว) หรือบังคับหน้าแรก (เพิ่ม flow) — ไม่แนะนำ |
| D1.3 | ** redeem ต้องกรอก username หรือไม่** | **username + recovery code** (generic error ทั้งคู่) | code อย่างเดียวต้อง lookup hash ทั้งระบบ + เพิ่ม index/unique; username ช่วยแยกและตรง `consumeRecoveryCode(userId, code)` เดิม |
| D1.4 | **single-step reset หรือ two-step restricted session** | **single-step public POST** (code + newPassphrase) — ไม่ mint session ใด ๆ จึงไม่มีความเสี่ยง admin session | two-step ต้องมีตาราง/โทเคน reset จำกัดสิทธิ์เพิ่ม + TTL; spec เขียน "เข้าสู่ flow ตั้งรหัสใหม่ที่จำกัดสิทธิ์" — single-step ตอบโจทย์ว่าไม่มี session เลย |
| D1.5 | **หลัง redeem สำเร็จ** | revoke ทุก session + revoke batch เก่า + **ออก batch ใหม่ 10 รหัสทันทีและคืนใน response ครั้งเดียว**; UI แสดง + ต้อง login ใหม่ | ถ้าไม่ auto-issue: revoke เก่าแล้วให้ login ไปสร้างใหม่เอง (ผิดคำว่า "ออกชุดใหม่พร้อม audit" เล็กน้อย); ถ้า auto-issue ต้องเตือนผู้ใช้บันทึกก่อนปิดหน้า |
| D1.6 | **admin-issued recovery link redeem ต้อง revoke user-held batch ด้วยไหม** | **ใช่** — revoke ชุดเก่าใน transaction เดียวกัน (ไม่ออกชุดใหม่ใน response; สร้างใหม่ได้หลัง login) | ไม่แตะ: รหัสเก่าอาจยังใช้ได้หลัง reset ซึ่งเสี่ยง; ถ้า revoke ต้องแก้ `recoveries.ts` + test เพิ่ม |
| D1.7 | **รูปแบบ/แฮชรหัส** | คงรูปแบบเดิม **22 ตัวอักษร base64url (128-bit), SHA-256 hex, 10 รหัส/ชุด** — ไม่เปลี่ยน schema/ฟังก์ชัน core | เปลี่ยนเป็น HMAC ด้วย `BETTER_AUTH_SECRET` หรือ base32 อ่านง่ายขึ้นต้องแก้ `recovery-codes.ts`/proof เดิม; 128-bit + plain SHA-256 เพียงพอต่อ brute force |
| D1.8 | **ชื่อ audit actions** | `recovery_codes_issue`, `recovery_codes_redeem`, `recovery_codes_revoke` (แยกจาก `recovery_issue/redeem/revoke` ของ admin link) | ใช้ชื่อเดิมปนกันทำให้แยกไม่ออกว่าเป็น link หรือ code; ต้องอัปเดต api-audit-events-draft |
| D1.9 | **Rate limit / error code** | bucket ใหม่ `recoveryCodesPublicByIp` 30/15m; ใช้ `RECOVERY_INVALID` เดิม (generic) + `422 newPassphrase`; ไม่มี per-account lockout | แชร์ bucket `recoveryPublicByIp` เดิม (รวมกับ admin link) หรือเพิ่ม error code ใหม่ `RECOVERY_CODE_INVALID`; per-account lockout เสี่ยง DoS |
| D1.10 | **Fresh session สำหรับสร้าง/หมุนรหัส** | ใช้ `requireFreshUserSession` (≤10 นาที) + ข้อความ 403 ให้ login ใหม่; UI แสดง note | ใช้ session ปกติ (ไม่ fresh) สะดวกกว่าแต่เข้มงวดน้อยกว่ากับการออกรหัสลับที่อ่อนไหว; ยังไม่มี reauth UI endpoints |
| D1.11 | **UI placement/route** | หน้าใหม่ `/account/recovery-codes` + การ์ดลิงก์ใน `/account`; public `/recovery/codes` + ลิงก์ใน help card; success แสดงรหัสใหม่ + copy-all + login link | ฝังใน `/account` เลย (หน้ายาวขึ้น) หรือรวมใน `/recovery` เป็น tab (ซับซ้อนกับ `?token=`) — ไม่แนะนำ |

> หมายเหตุ: D1.4/D1.5/D1.6 เป็นข้อเทคนิคที่ผมแนะนำตาม spec เดิม; ถ้าไม่ระบุเป็นอย่างอื่น ผมจะยึดข้อเสนอแนะนำในตารางหลังได้รับ `ok` แล้วเริ่ม increment 1 (backend/API + tests) ก่อน UI แยก increment ตามกฎ

> ยืนยัน 2027-01-01: ผู้ใช้ตอบ `ok` ยอมรับค่าเริ่มต้น D1.1–D1.11 — increment 1 (backend/schema เดิม/API) implemented + verified + committed 2027-01-01 (code `cd540f3`; docs commit แยก topic) (ADR-0193); increment 3 (`/account/recovery-codes`) implemented + verified + committed 2027-01-01 (code `70830dd`; docs commit แยก topic) (ADR-0194); increment 4 (`/recovery/codes`) implemented + verified + committed 2027-01-01 (code `8cd9e1b`; docs commit แยก topic) (ADR-0195)

## 5. Acceptance / tests (ร่าง)

- Backend unit/integration: generate 10 รหัส 128-bit hash-only; issue/rotate revoke batch เก่า + audit no secret; consume ใช้ครั้งเดียว/atomic; redeem สำเร็จ → password hash ใหม่ (login เก่า 401/ใหม่ 200) + sessions 0 + batch เก่า revoked + batch ใหม่ 10 รหัส hash-only + audit; wrong/used/revoked/inactive/no credential → generic 400; weak passphrase 422; rollback เมื่อล้มกลาง transaction; simulated admin link redeem revokes user-held batch; rate limit 429; K2 replay redacted; log/audit/error ไม่มี secret
- UI smoke (แยก increment): `/account/recovery-codes` สร้าง/สร้างใหม่ + alertdialog focus/Escape restore + notice 10 รหัสแสดงครั้งเดียว dismiss/reload หาย + copy-all + REAUTH_REQUIRED message + mobile 390/200% zoom/axe/keyboard; `/recovery/codes` validation/wrong code generic/redeem success แสดงชุดใหม่ครั้งเดียว + login link + ลบ code/passphrase จาก state + mobile/200%/axe/keyboard; cleanup DB 0

## 6. Increments ที่เสนอ

1. `feat(auth): add user-held recovery codes API (Phase 2)` — `POST /api/me/recovery-codes`, `POST /api/auth/recovery-codes/redeem`, audit actions/rate limit, admin-link revoke integration, schema/functions เดิม + tests/coverage
2. `docs: record user-held recovery codes backend (ADR-0193)` — เอกสาร/spec/STATUS/PROGRESS/work-plan/registry/README
3. `feat(account): add recovery codes management UI (/account/recovery-codes)` — UI + link จาก `/account` + tests/smoke/ADR
4. `feat(auth): add public recovery code redeem UI (/recovery/codes)` — UI + link จาก help card + tests/smoke/ADR

(ทุก increment หยุดส่งตรวจ/รอ `ok` ก่อน commit/push)
