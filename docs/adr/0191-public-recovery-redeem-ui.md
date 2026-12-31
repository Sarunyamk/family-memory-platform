# ADR-0191 — Public recovery redeem UI on `/recovery`

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `99be580`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0189](0189-recovery-link-and-redeem-backend.md), [ADR-0190](0190-admin-recovery-link-management-ui.md), [ADR-0058](0058-english-only-passphrase-minimum-8.md), [spec draft](../../.scratch/recovery-redeem/spec.md), [work-plan.md](../work-plan.md) Phase 2

## บริบท / ขอบเขต

- ต่อจาก ADR-0189 (backend) และ ADR-0190 (admin UI) — **increment 3 (public UI)** ให้ผู้ใช้เปิดลิงก์ `/recovery?token=...` แล้วกรอกรหัส 6 หลัก + ตั้งรหัสผ่านใหม่ผ่าน `POST /api/auth/recovery/redeem` ที่มีอยู่แล้ว (ไม่มี backend/API/schema/migration/dependency/Worker change)
- **ไม่อยู่ในรอบนี้:** user-held recovery codes 10 รหัส (D1 พักไว้), recovery request inbox ของ Owner (D8), email/SMS/LINE, auto-login หลัง redeem (ต้อง login ใหม่), GET/list API
- หน้า `/recovery` เดิมเป็น help card อย่างเดียว ("ยังไม่เปิดให้ตั้งรหัสผ่านใหม่จากหน้านี้โดยตรง") — รอบนี้ให้ help card แสดงเมื่อไม่มี token และแสดงฟอร์มกู้คืนเมื่อมี token

## การตัดสินใจ / Implementation

### 1. Page + flow + token handling

- `src/app/recovery/page.tsx`: async page รับ `searchParams: Promise<{ token?: string | string[] }>`; ถ้า token เป็น string ไม่ว่าง → `<RecoveryRedeemFlow />`; ไม่งั้น → `<RecoveryHelpCard />`; ยังใช้ `AuthScreenLayout` เดิม (`dynamic = "force-dynamic"`, CSP nonce ผ่าน proxy)
- **Token ไม่อยู่ใน client props:** server page ใช้ token เพียงตัดสินว่าจะแสดงฟอร์มหรือ help card; client component ไม่รับ token prop — `useRecoveryRedeemForm` อ่าน token จาก `window.location.search` ตอน submit ผ่าน `readRecoveryTokenFromUrl()` (`RECOVERY_TOKEN_QUERY_PARAM = "token"` ใน `auth-routes.ts`) จึงไม่ฝัง token ลง component props/input; หมายเหตุ: Next RSC payload ยังมี URL/query ปัจจุบันเป็น router state ตามปกติ (เหมือน `/invite?token=`) — ไม่แสดงในข้อความที่มองเห็น/input/error/log
- `RecoveryRedeemFlow` (`"use client"`): state `recovered`; สำเร็จ → `handleSuccess` ตั้ง recovered + เรียก `clearRecoveryTokenFromUrl()` (`utils/clear-recovery-token-from-url.ts`) ซึ่งใช้ `window.history.replaceState(null, "", "/recovery")` ลบ `?token` ออกจาก URL/history ปัจจุบัน; แสดง `RecoveryRedeemSuccessCard`; ย้าย `if (typeof window...)` ไปไว้ใน `.ts` util เพื่อให้ `.tsx` ผ่านกฎ no-`if(` ใน `globals.test.ts`

### 2. Form / schema / request / error mapping

- `constants/recovery-content.ts`: ปรับ help card copy (description ทั่วไป + notice "ต้องมีลิงก์และรหัสกู้คืนจากผู้ดูแลระบบ" แทนข้อความ "ยังไม่เปิด...") และเพิ่ม `RECOVERY_REDEEM_CONTENT` (หัว/คำอธิบายฟอร์ม, labels/hints, validation codes, note ว่าออกจากระบบทุกอุปกรณ์, error title, success title/description/login label) — ข้อความไทยทั้งหมดอยู่ใน constants
- `schemas/recovery-redeem-schema.ts`: zod `code` trim + 6 หลัก (`codeRequired`/`codeInvalid`); `newPassphrase` ใช้ `validatePassphrase` (NFC, ASCII printable 8–128, blocklist) + `PASSPHRASE_ERROR_MESSAGES`; `confirmPassphrase` required + `.refine` ค่า normalized ตรงกัน (`PASSPHRASE_CONFIRM_MISMATCH` path `confirmPassphrase`); type `RecoveryRedeemValues`
- `utils/request-recovery-redeem.ts`: ใช้ shared `postJsonEnvelope<RecoveryRedeemData>(AUTH_API_PATHS.recoveryRedeem, { token, code, newPassphrase })` (CSRF double-submit ผ่าน `withCsrfHeader`); เพิ่ม `AUTH_API_PATHS.recoveryRedeem` และ types `RecoveryRedeemData`/`RecoveryRedeemInput`
- `hooks/use-recovery-redeem-form.ts`: RHF + `zodResolver(recoveryRedeemSchema)`; default ว่าง; `submit` เรียก API ด้วย token จาก URL + trimmed code + `newPassphrase`; สำเร็จ → `onSuccess()`; `fieldErrors.newPassphrase` → `resolvePassphraseErrorMessage` แล้ว `setError("newPassphrase", server)`; error อื่น (`RECOVERY_INVALID` generic, `429 RATE_LIMITED` + retryAfter, network) → `formatApiErrorNotice` เก็บใน `submitError` แสดงผ่าน `AuthErrorSummary` (`role=alert`); client validation ล้มเหลวไม่ยิง API

### 3. Components

- `RecoveryRedeemForm` (`"use client"`): Card "ตั้งรหัสผ่านใหม่"; `TextField id="recovery-code"` (label รหัสกู้คืน 6 หลัก, `inputMode="numeric"`, `autoComplete="one-time-code"`, `maxLength={6}`, `spellCheck={false}`), `PassphraseField` `#recovery-new-passphrase` (hint `PASSPHRASE_HINT`, autoComplete new-password) และ `#recovery-confirm-passphrase`, note "ทุกอุปกรณ์...ถูกออกจากระบบ...ต้องเข้าสู่ระบบใหม่อีกครั้ง", ปุ่ม submit "ตั้งรหัสผ่านใหม่" (pending label "กำลังตั้งรหัสผ่านใหม่...")
- `RecoveryRedeemSuccessCard`: Card "ตั้งรหัสผ่านใหม่แล้ว" + description ว่าออกจากระบบทุกอุปกรณ์แล้ว + `role=status` + `ButtonLink href="/login"` "ไปหน้าเข้าสู่ระบบ" (ไม่ auto-login/ไม่ตั้ง cookie)
- `RecoveryHelpCard`: คงโครงเดิม แสดงเฉพาะเมื่อไม่มี token; notice/noticeBody อัปเดตตาม constants

### 4. Tests

- ใหม่ `schemas/recovery-redeem-schema.test.ts` (+3 tests): valid code trim/passphrase; code required/format; weak/non-ASCII/mismatch/empty confirm
- ใหม่ `components/recovery-redeem-flow.test.tsx` (+3 SSR tests): form fields/labels/note และไม่ฝัง token prop; success card + login link + role=status; help card notice ใหม่ (ไม่มี "ยังไม่เปิด")
- Unit รวม **630 passed / 57 skipped** (+6 tests จาก 624/57); `globals.test.ts` ผ่าน

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **630 passed / 57 skipped**, `pnpm build` ผ่าน; `src/app/globals.test.ts` ผ่าน
- Targeted UI smoke `smoke-recovery-ui.mjs` (production build `next start` + dev DB `foundation_dev`; temp SA + target active มี credential, target 2 sessions; ออก token ผ่าน admin API; log `smoke-recovery-ui-run4.log`) — **PASS run4**:
  - **9 full-page axe states 0 violations**: help desktop, form desktop, client validation desktop, invalid-error desktop, success desktop, form mobile 390, validation mobile 390, form 200% zoom 640×450, help 200% zoom
  - `/recovery` ไม่มี token → help card อย่างเดียว ไม่มีฟอร์ม (`#recovery-code` count 0)
  - `/recovery?token=...` → ฟอร์ม; token ไม่อยู่ในข้อความที่มองเห็น/input values; client validation empty → code required/new passphrase required/confirm required + focus `#recovery-code` + DB attempts ยัง 0; weak passphrase ("short") → field error "อย่างน้อย 8 ตัวอักษร" + attempts ยัง 0
  - wrong code → error summary `role=alert` "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว", DB attempts 1, token ยังไม่ consumed, URL ยังมี token
  - success → การ์ด "ตั้งรหัสผ่านใหม่แล้ว" + ลิงก์ `/login`, URL เปลี่ยนเป็น `/recovery` (search ว่าง) ผ่าน `replaceState`, visible text/inputs ไม่มี token/code/newPassphrase; DB `consumedAt` set, target sessions 0, audit `recovery_redeem` sessionsRevoked 2 ไม่มี secret; session เดิม `/api/me` 401; login รหัสเดิม 401 / รหัสใหม่ 200
  - เปิด token เดิมซ้ำ → generic error เดิม, URL ยังมี token, รหัสผ่านไม่เปลี่ยน (login รหัสใหม่เดิมยัง 200 / anotherPassphrase 401)
  - mobile 390 (form + validation) overflow 0; 200% zoom (form + help) overflow 0; pageErrors 0; server log ไม่มี token/code/newPassphrase
  - cleanup leftoverUsers 0/leftoverTokens 0/rateLimit 0 + cleanup checker 0 (`existingMedia` 1); audit rows append-only remain
- ประวัติ run1–3: run1–2 strict assertion "token not in DOM source" ล้มเพราะ Next RSC payload มี URL/query ปัจจุบันตามปกติ → เปลี่ยนเทสต์เป็นตรวจ visible text/input values + คงการไม่ส่ง token เป็น prop; run3 timeout เพราะ smoke fill code ที่มีช่องว่างหน้า-หลังลง input `maxLength=6` (ถูกตัดเหลือ 5 หลัก) → แก้ smoke; run4 ผ่าน — ไม่พบ defect ใน UI

## ข้อจำกัด / ต่อไป

- Token อยู่ใน URL ของหน้า `/recovery?token=...` ตามดีไซน์ลิงก์ (และถูก serialize ใน Next router/RSC payload ของคำขอแรกเหมือน `/invite?token=`) — ลบออกจาก URL/history ด้วย `replaceState` หลังสำเร็จ; ไม่แสดงใน visible text/input/error/log (server log ตรวจแล้ว); ไม่ได้ทดสอบ referrer header/third-party leakage (ไม่มี resource ภายนอกในหน้านี้)
- Invalid token format ยังแสดงฟอร์ม (ตัดสินจาก token ไม่ว่าง) แล้วให้ server ตอบ generic `RECOVERY_INVALID` ตอน submit; ไม่มี client-side token format precheck
- 429 rate-limit UX ยังไม่ได้ exercise ใน browser smoke (error formatter รองรับ retryAfterSeconds ผ่าน `formatApiErrorNotice`; API/helper ตรวจใน coverage test + API smoke อื่น)
- ยังไม่ทำ user-held 10 recovery codes (D1), owner request inbox (D8), storage cap (OQ-11/12); ไม่ได้ทดสอบ Firefox/Safari/device/real screen reader/perf/full suites; existing login/invite smoke ไม่ได้ rerun (unit tests auth ผ่านครบ)
- Phase 2 management UI/admin recovery flow ครบทั้ง 3 increment แล้ว (backend + admin UI + public UI); งานค้าง Phase 2: user-held recovery codes, storage cap (OQ-11/12), IT-016 ส่วนที่เหลือ; งานอื่น: IT-011 2C (OPEN-01/02), IT-014C increment 7/deploy/production proofs
