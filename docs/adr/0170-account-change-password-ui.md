# ADR-0170 — Account change-password UI (Phase 2)

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `847ec35`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [ADR-0058](0058-english-only-passphrase-minimum-8.md), [ADR-0146](0146-it014c-worker-cron-outbox-status-profile-avatars-password-change.md), [ADR-0154](0154-it016-csrf-double-submit-and-cookie-policy.md), [ADR-0169](0169-it016-access-log-actor-id-context.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- Phase 2 ยังขาด UI เปลี่ยนรหัสผ่านบน `/account` (ADR-0058 บันทึกว่ามีเพียง guard ที่ auth boundary ของ Better Auth `/api/auth/change-password`) ทั้งที่ backend พร้อมแล้ว: Better Auth changePassword + auth boundary ตรวจ `validatePassphrase` (422 `fieldErrors[{field:"newPassword"}]`), Origin/CSRF (`handleAuthRequest`), rate limit 5/15 นาที, revoke realtime hook `password_changed` (ADR-0146), access log `api.request` + `actorId` (ADR-0167/0169)
- รอบนี้เป็น real feature UI increment: เพิ่มฟอร์มเปลี่ยนรหัสผ่านในหน้า `/account` โดยใช้ API เดิม; **ไม่แก้ backend/schema/migration/dependency/Worker** และไม่เปลี่ยน contract ของ API
- ไม่มีหน้า recovery/reset-password UI หรือ session management UI ในรอบนี้ (ยังเป็นงานค้าง Phase 2)

## การตัดสินใจ / Implementation

### 1. Content / API path / types / request helper

- `src/features/auth/constants/change-password-content.ts` — copy ไทยทั้งหมด (หัวข้อ/คำอธิบาย/field labels/placeholders/note/validation/error/success)
- `src/features/auth/constants/auth-api-paths.ts` — เพิ่ม `changePassword: "/api/auth/change-password"`
- `src/features/auth/types.ts` — `ChangePasswordInput { currentPassword, newPassword, revokeOtherSessions }`
- `src/features/auth/utils/request-change-password.ts` — เรียก `postBetterAuthRequest(AUTH_API_PATHS.changePassword, {...})` (มี CSRF header + credentials same-origin ผ่าน helper เดิม)

### 2. Client schema + error mapping

- `src/features/auth/schemas/change-password-schema.ts`:
  - `currentPassphrase`: `validatePassphraseFormat` (ASCII printable, 8–128) + ข้อความเฉพาะ (`currentRequired`/`currentNonAscii`/`currentTooShort`/`currentTooLong`) — ไม่ trimpassphrase
  - `newPassphrase`: `validatePassphrase` เต็มรูปแบบ (ASCII 8–128, blocklist/variety) + `PASSPHRASE_ERROR_MESSAGES` เดิม (ใช้ร่วมกับ invite/change-password server policy)
  - `confirmPassphrase`: required + ต้องตรงกับ `newPassphrase` หลัง NFC (`PASSPHRASE_CONFIRM_MISMATCH`)
- `src/features/auth/utils/resolve-change-password-error.ts` (+test):
  - normalized `MALFORMED_REQUEST` (400 จาก Better Auth เมื่อ current passphrase ผิด — error envelope ไม่ echo body) → field error `currentPassphrase` "รหัสผ่านปัจจุบันไม่ถูกต้อง"
  - `INVALID_CREDENTIALS`/`UNAUTHENTICATED` (401 เมื่อ session ใช้งานไม่ได้) → form notice "เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง"
  - อื่นๆ → `formatApiErrorNotice` (เช่น 429 แสดง `retryAfterSeconds`, 422/500 generic)
- หมายเหตุ: server ยังเป็น authority ทั้งหมด; client mapping เป็นเพียง UX copy และไม่เปลี่ยน envelope/status

### 3. Hook + component + account page

- `src/features/auth/hooks/use-change-password-form.ts`: react-hook-form + zodResolver; submit → `requestChangePassword({ currentPassword, newPassword, revokeOtherSessions: true })`:
  - success → `reset()` + `successMessage` (role=status), ฟิลด์ว่าง; current session cookie ใหม่จาก Better Auth (`revokeOtherSessions: true` สร้าง session ใหม่ให้อุปกรณ์นี้ และลบ session อื่นทั้งหมด → ตรง ADR-0046 "revoke/change-password ตัด session ทันที")
  - server `fieldErrors` → `mapFieldErrors` + `resolvePassphraseErrorMessage` ไปที่ `newPassphrase`
  - error อื่น → `resolveChangePasswordError`; ถ้า `field === "currentPassphrase"` ไปที่ field error, ไม่งั้น `submitError` (AuthErrorSummary role=alert)
- `src/features/auth/components/change-password-card.tsx` (`"use client"` leaf): Card + form 3 × `PassphraseField` (id `change-password-current`/`change-password-new`/`change-password-confirm`, autocomplete current-password/new-password, toggle แสดง/ซ่อนใช้ accessible name เดิม) + hint `PASSPHRASE_HINT` + note + role=status success + `AuthErrorSummary` + submit "บันทึกรหัสผ่านใหม่" / pending "กำลังบันทึกรหัสผ่าน..."
- `src/features/families/components/account-page-view.tsx` (Server Component เดิม) แทรก `<ChangePasswordCard />` ระหว่าง `AccountOverviewCard` และ families section; ไม่เพิ่ม `"use client"` ที่หน้า account

### 4. Tests

- `src/features/auth/schemas/auth-form-schemas.test.ts` +1 test: valid, empty 3 fields, Thai current, common new, confirm mismatch
- `src/features/auth/utils/resolve-change-password-error.test.ts` (+3 tests): 400 → current field, 401/unauthenticated → session expired, 429/500 formatted
- `src/features/auth/components/change-password-card.test.tsx` (+1 test): SSR markup มี heading/3 fields/autocomplete/submit/3 toggle buttons

## หลักฐาน

- Unit: **560 passed / 50 skipped** (178 passed / 14 skipped files; +5 tests: schema +1, error resolver 3, component 1) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser smoke `smoke-change-password-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp user `it_chpw_ui_<run>` คัดลอก password hash จาก owner fixture; server stdout `server-changepw-access.log`; log `smoke-change-password-ui-run1.log`) — **PASS**:
  - login temp user → `/account` มีฟอร์ม; ฟิลด์ autocomplete current-password/new-password ถูกต้อง, toggle แสดง 3 ปุ่ม, note แจ้งออกอุปกรณ์อื่น
  - **6 full-page axe states 0 violations**: default desktop, validation errors (3 error messages ตรง), wrong-current error, success, 200% zoom equivalent (640×450), mobile 390×844
  - client validation: ว่าง → "กรุณากรอกรหัสผ่านปัจจุบัน" / "กรุณาตั้งรหัสผ่านใหม่" / "กรุณายืนยันรหัสผ่านใหม่"
  - current passphrase ผิด → field error "รหัสผ่านปัจจุบันไม่ถูกต้อง" (400 จาก auth boundary), ฟอร์มไม่ reset, ไม่มี success
  - สำเร็จ: role=status "เปลี่ยนรหัสผ่านแล้ว …", ฟิลด์ถูกล้าง, reload `/account` ยังอยู่ + `GET /api/me` 200 (session cookie ใหม่), secondary session ที่ login ไว้ก่อนหน้า `GET /api/me` → 401, login รหัสผ่านเก่า → 401, login รหัสผ่านใหม่ → 200
  - 200% zoom overflow 0; mobile 390 overflow 0; page errors 0
  - server access log: `POST /api/auth/change-password` 400 `client_error` + 200 `success` มี `actorId = tempUserId`; log ไม่มี passphrase เก่า/ใหม่/ผิด หรือ username
  - cleanup temp user + sessions + session_policy + account + `auth_rate_limit`; cleanup checker 0 ทุกตัว (`existingMedia` 1)
- **ยังไม่รัน:** full e2e/integration/security suites, Firefox/Safari/device/real screen reader/perf, manual keyboard-only flow ของฟอร์มนี้ (reuse `PassphraseField`/`Button`+axe 6 states), server 422 new-passphrase field error ผ่าน browser (client schema บล็อกก่อนในกรณีปกติ — unit schema + server tests เดิมครอบ), recovery-code redeem/session management UI

## ข้อจำกัด / ต่อไป

- ฟอร์มส่ง `revokeOtherSessions: true` เสมอ — เพื่อให้ตรง ADR-0046 (change-password ตัด session ทันที) และไม่มี checkbox ให้ผู้ใช้เลือกคงอุปกรณ์อื่น; อุปกรณ์นี้ได้ session cookie ใหม่จาก response และยังใช้งานต่อ
- wrong current passphrase อาศัย normalized 400 (`MALFORMED_REQUEST`) → field copy "รหัสผ่านปัจจุบันไม่ถูกต้อง"; ถ้า Better Auth ตอบ 400 ด้วยสาเหตุอื่น (เช่น credential account ไม่พบ) จะได้ copy เดียวกัน (ไม่ echo รายละเอียดจาก auth body)
- 401 แสดง notice "เซสชันหมดอายุ..." แต่ไม่ redirect อัตโนมัติไป `/login`; การนำทางถัดไปจะถูก guard นำไป login
- ยังไม่มี dedicated audit event ของ change-password (มี access log `api.request` + actorId/status); audit expansion อยู่ใน IT-024
- ยังไม่มี recovery-code redeem/reset-password UI, session list/revoke UI, admin จัดการบัญชี; manual screen reader/Firefox/Safari/real device/perf/full e2e/integration/security ยังค้าง Phase 6 QA
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
