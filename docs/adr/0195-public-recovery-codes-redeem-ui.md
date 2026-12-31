# ADR-0195 — Public recovery codes redeem UI (`/recovery/codes`) + shared recovery code batch list

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `8cd9e1b`; docs commit แยก topic)
เกี่ยวข้อง: [spec draft](../../.scratch/recovery-codes/spec.md), [ADR-0193](0193-user-recovery-codes-backend.md), [ADR-0194](0194-account-recovery-codes-ui.md), [ADR-0191](0191-public-recovery-redeem-ui.md), [authentication.md](../authentication.md)

## บริบท / ขอบเขต

- **increment 4 (public UI)** และ increment สุดท้ายของ user-held recovery codes spec `.scratch/recovery-codes/spec.md` (D1.3–D1.5, D1.11) ต่อจาก backend (`cd540f3`, ADR-0193) และ account UI (`70830dd`, ADR-0194)
- ใช้ `POST /api/auth/recovery-codes/redeem` และ service เดิมเท่านั้น — **ไม่มี backend/API/schema/migration/dependency/Worker change**
- เพิ่มหน้า public `/recovery/codes` (ฟอร์ม username + code + รหัสผ่านใหม่/ยืนยัน → สำเร็จแสดงชุดรหัสใหม่ 10 รหัสครั้งเดียว + copy-all + ปุ่มไป `/login`; ไม่มี session ถูกสร้าง) และลิงก์จาก help card `/recovery`
- แตก `RecoveryCodeBatchList` เป็น shared component ใช้ร่วมกับ issued notice ของ `/account/recovery-codes` (ลดโค้ดซ้ำของรายการ 10 รหัส + copy-all)

## การตัดสินใจ / Implementation

### 1. Shared batch list + refactor account notice

- ใหม่ `src/lib/constants/recovery-codes.ts`: `RECOVERY_CODE_BATCH_COPY` = `listAriaLabel` ("รายการรหัสกู้คืน 10 รหัส"), `copyAllLabel` ("คัดลอกรหัสทั้งหมด"), `copyAllSuccessLabel` ("คัดลอกรหัสทั้งหมดแล้ว"), `copyAllErrorLabel` ("คัดลอกไม่สำเร็จ กรุณาเลือกรหัสและคัดลอกด้วยตนเอง")
- ใหม่ `src/components/recovery-codes/recovery-code-batch-list.tsx` (`"use client"`): props `codes: readonly string[]`; state `copyState` (`idle`/`copied`/`error`); `<ol aria-label>` 10 `<li>` (เลขลำดับ + `<code className="break-all font-mono ...">`); ปุ่ม copy-all เรียก `navigator.clipboard.writeText(codes.join("\n"))`; สำเร็จ `role="status"`, ล้มเหลว `role="alert"`; unit SSR test 1 (`recovery-code-batch-list.test.tsx`)
- แก้ `src/features/recovery-codes/components/issued-recovery-codes-notice.tsx` ให้ใช้ `RecoveryCodeBatchList` แทน ol/copy state เดิม; ลบ key ที่ซ้ำออกจาก `src/features/recovery-codes/constants/recovery-codes-content.ts` (`issuedListAriaLabel`, `copyAllLabel`, `copyAllSuccessLabel`, `copyAllErrorLabel`); ข้อความ/พฤติกรรมของหน้า account คงเดิม (regression smoke ผ่าน)
- Shared code ใหม่บันทึกใน `docs/shared-code-registry.md`

### 2. Public redeem flow (`src/features/auth`)

- `AUTH_ROUTES.recoveryCodes = "/recovery/codes"`; `AUTH_API_PATHS.recoveryCodeRedeem = "/api/auth/recovery-codes/redeem"`
- `types.ts`: `RecoveryCodeRedeemInput` (`username`, `code`, `newPassphrase`); `RecoveryCodeRedeemData` (`recovered: true`, `recoveryCodes: string[]`, `count: number`)
- ใหม่ `constants/recovery-code-redeem-content.ts`: ข้อความไทยทั้งหมด (page/form labels/hints/note/error/validation/success/login link)
- ใหม่ `schemas/recovery-code-redeem-schema.ts`: username trim + min 1 + 3–30 + regex `^[a-zA-Z0-9_.]+$`; code trim + min 1 + regex `^[A-Za-z0-9_-]{22}$`; newPassphrase `validatePassphrase` + `PASSPHRASE_ERROR_MESSAGES`; confirmPassphrase required + NFC match; + test 3
- ใหม่ `utils/parse-recovery-code-redeem-data.ts`: รับเฉพาะ `recovered === true`, `count === 10`, `recoveryCodes` เป็น array 10 รหัส 22-char base64url ไม่ซ้ำ → คืน typed data; อย่างอื่น `null` + test 2
- ใหม่ `utils/request-recovery-code-redeem.ts`: `postJsonEnvelope<RecoveryCodeRedeemData>(AUTH_API_PATHS.recoveryCodeRedeem, { username, code, newPassphrase })` (CSRF ผ่าน `withCsrfHeader` เดิม)
- ใหม่ `hooks/use-recovery-code-redeem-form.ts`: RHF + `zodResolver`; บน success parse response (malformed → error `malformedResultError`) แล้ว `reset` ทั้ง 4 field ก่อน `onSuccess(issued)`; บน error: field `newPassphrase` → `resolvePassphraseErrorMessage` + `setError(..., { shouldFocus: true })`, อื่น ๆ → `formatApiErrorNotice` (รวม `retryAfterSeconds` ของ 429)
- ใหม่ `components/recovery-code-redeem-form.tsx` (`"use client"`): `TextField` username (`#recovery-codes-username`, autoComplete username), code (`#recovery-codes-code`, autoComplete one-time-code, maxLength 64, hint "1 รหัสจากชุด 10 รหัส..."), `PassphraseField` new/confirm (`#recovery-codes-new-passphrase`, `#recovery-codes-confirm-passphrase`) + `PASSPHRASE_HINT`, `AuthErrorSummary`, note แจ้ง revoke sessions/ออกชุดใหม่, submit "กู้คืนบัญชีและตั้งรหัสผ่านใหม่"
- ใหม่ `components/recovery-code-redeem-success-card.tsx`: title "กู้คืนบัญชีแล้ว", description, `role="status"` success, warning บันทึกชุดใหม่ก่อนออกจากหน้า, `<RecoveryCodeBatchList codes={issued.recoveryCodes} />`, usage note, `CardFooter` `ButtonLink href="/login"` "ไปหน้าเข้าสู่ระบบ"
- ใหม่ `components/recovery-code-redeem-flow.tsx` (`"use client"`): state `issued: RecoveryCodeRedeemData | null`; ternary แสดง form หรือ success card (ไม่มี `if (` ใน `.tsx`); plaintext codes อยู่เฉพาะ client memory หลัง POST สำเร็จ
- ใหม่ `src/app/recovery/codes/page.tsx`: `dynamic = "force-dynamic"`, `AuthScreenLayout` title "กู้คืนบัญชีด้วยรหัสกู้คืน" + description + topAction กลับ `/recovery` ("กลับหน้ากู้คืนบัญชี"), render `RecoveryCodeRedeemFlow`
- แก้ `components/recovery-help-card.tsx` + `constants/recovery-content.ts`: อัปเดต description ให้กล่าวถึงรหัสกู้คืนที่ผู้ใช้สร้างเอง; เพิ่ม block "มีรหัสกู้คืน 10 หลักอยู่แล้ว?" + `ButtonLink href="/recovery/codes"` "ใช้รหัสกู้คืน 10 หลัก"; คงข้อความ/ปุ่ม admin link เดิมทั้งหมด; อัปเดต test (`recovery-redeem-flow.test.tsx`) + flow/success SSR test ใหม่ (`recovery-code-redeem-flow.test.tsx` 2 tests)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **652 passed / 62 skipped** (+9 unit จาก 643/62; 220 test files passed / 17 skipped), `pnpm build` ผ่าน (route `/recovery/codes` ใน build output); `globals.test.ts` ผ่าน
- Targeted UI smoke `smoke-recovery-code-redeem-ui.mjs` (production build + dev DB `foundation_dev`; log `smoke-recovery-code-redeem-ui-run2.log`) — **PASS run2**
  - run1: script expectation ผิด (`audit.changeSummary.sessionsRevoked` ที่ mobile คาด 1 แต่ desktop verification login สร้าง session เพิ่มเป็น 2) — แก้ script ให้ assert ตาม session count จริง; ไม่มี app defect/ไม่มีการแก้ app code
  - run2 ผ่านครบ (temp target active credential + 2 API sessions + seed batch 1 ผ่าน `POST /api/me/recovery-codes`):
    - `/recovery` help card: แสดง block รหัสกู้คืน 10 หลัก + link "ใช้รหัสกู้คืน 10 หลัก" href `/recovery/codes`, overflow 0, axe 0; click ไปหน้า `/recovery/codes` ได้
    - `/recovery/codes` form desktop: h1/page title, back link `/recovery`, fields/labels/ids/autocomplete, overflow 0, axe 0
    - empty submit: validation 4 ข้อ (username/code/new passphrase/confirm), focus ไป `#recovery-codes-username`, ไม่เรียก API (sessions ยัง 2, audit redeem 0), overflow 0, axe 0
    - weak passphrase "short": error "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" ฝั่ง client, code ยัง active 10, audit redeem 0
    - wrong code 22 ตัวอักษร: server generic error "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว" + title "กู้คืนบัญชีไม่สำเร็จ", URL ไม่มี secret, sessions ยัง 2, audit redeem 0, active batch ยัง 10, overflow 0, axe 0
    - success (trim username/code รอบ ๆ): heading "กู้คืนบัญชีแล้ว", status "กู้คืนบัญชีและตั้งรหัสผ่านใหม่แล้ว", login link `/login` "ไปหน้าเข้าสู่ระบบ", new batch 10 รหัส 22-char unique (ไม่ซ้ำ batch เดิม), form inputs ถูก unmount, old code/old passphrase ไม่ค้างใน DOM/text/inputs, URL ไม่มี secret, browser `/api/me` = 401 (ไม่ mint session), DB active 10 rows hash SHA-256 ตรง/no plaintext, batch เก่า 10 rows ถูกใช้/เพิกถอนทั้งหมด (code ที่ใช้มี `usedAt`), sessions target = 0 + API clients เดิม `/api/me` 401, audit `recovery_codes_redeem` actorRole `recovered_user`/`sessionsRevoked: 2`/ไม่มี code หรือ passphrase, login รหัสเก่า 401/รหัสใหม่ 200; overflow 0, axe 0
    - copy-all บน success card: clipboard ตรงทั้ง 10 รหัส (normalize CRLF), status "คัดลอกรหัสทั้งหมดแล้ว", axe 0
    - reload `/recovery/codes`: ฟอร์มว่าง กลับมา, ไม่มี code/passphrase ใน DOM/text/HTML/inputs, axe 0
    - mobile 390×844: form/validation/success overflow 0, axe 0 ทุก state; redeem batch 2 สำเร็จ, DB active hash ตรง, sessions 0, audit `sessionsRevoked` ตรงกับ session count ก่อนหน้า (≥2)
    - 200% zoom 640×450 DPR 2: form/validation/success overflow 0, axe 0 ทุก state; redeem batch 3 สำเร็จ, DB active hash ตรง, sessions 0, audit `sessionsRevoked: 1`
    - server log `server-recovery-code-redeem-ui.log` ไม่มี recovery code/passphrase ใด ๆ; axe รวม **13 states 0 violations**; overflow **11 checks 0**; pageErrors 0
    - cleanup leftoverUsers/Codes/Tokens/Idempotency/Sessions/rateLimit = 0/0/0/0/0/0
- Regression หลังแชร์ `RecoveryCodeBatchList`:
  - `smoke-account-recovery-codes-ui.mjs` **PASS run4** (axe 13 states 0 violations, overflow 12 checks 0, cleanup 0/0/0/0/0, checker 0 existingMedia 1)
  - `smoke-recovery-ui.mjs` **PASS run5** (admin-issued recovery link flow + help card ที่มี block ใหม่: axe 9 states 0 violations, mobile/zoom overflow 0, cleanup clean)
- Cleanup checker `check-it013d-cleanup.mjs` = 0 ทุกตัว (`existingMedia: 1`); audit rows append-only remain

## ข้อจำกัด / ต่อไป

- Client validation ใช้ schema เดียวกับ server (`validatePassphrase`) จึงกันรหัสผ่านอ่อนก่อนถึงเซิร์ฟเวอร์ → path `422 VALIDATION_FAILED` field `newPassphrase` ของ UI ไม่ได้ browser-exercised (ใช้ `resolvePassphraseErrorMessage` เดียวกับฟอร์มอื่น + backend API smoke ทดสอบ 422 ไว้แล้ว)
- HTTP 429 (`recoveryCodesPublicByIp` 30/15m) UI ไม่ได้ยิงใน browser smoke; `formatApiErrorNotice` แสดง retryAfterSeconds ตาม pattern กลาง และ backend rate-limit helper ยังไม่ได้ยิง 429 ใน smoke รอบนี้
- Copy-all ใช้ Clipboard API; ถ้าถูกปฏิเสธจะแสดงข้อความให้คัดลอกเอง (ไม่มี auto-select fallback); Windows clipboard คืน CRLF (smoke normalize)
- ชุดรหัสใหม่แสดงครั้งเดียวใน memory; reload/ออกจากหน้าแล้วหายตามดีไซน์ — ต้องบันทึกก่อนออก หรือ login ด้วยรหัสผ่านใหม่แล้วสร้างชุดใหม่ที่ `/account/recovery-codes`
- Public flow ไม่มี session; ถ้าผู้ใช้ login อยู่แล้วมา redeem สำเร็จ backend จะ revoke ทุก session (รวม session ปัจจุบัน) — ไม่ได้แยก UI กรณี logged-in
- Shared extraction แก้ `IssuedRecoveryCodesNotice` (account UI) — regression smoke ผ่าน; ไม่มี backend/API/schema/migration/dependency/Worker change
- ไม่ได้รัน full e2e/integration/security/Firefox/Safari/screen reader/real device/perf
- งานค้าง Phase 2: storage cap (OQ-11/12), IT-016 ส่วนที่เหลือ; งานอื่น: IT-011 2C (OPEN-01/02), IT-014C increment 7/deploy/production proofs
