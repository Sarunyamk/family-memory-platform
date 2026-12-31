# ADR-0194 — Account recovery codes management UI (`/account/recovery-codes`)

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `70830dd`; docs commit แยก topic)
เกี่ยวข้อง: [spec draft](../../.scratch/recovery-codes/spec.md), [ADR-0193](0193-user-recovery-codes-backend.md), [ADR-0186](0186-account-session-management-ui.md), [ADR-0192](0192-recovery-ui-keyboard-and-zoom-audit.md), [authentication.md](../authentication.md)

## บริบท / ขอบเขต

- **increment 3 (account UI)** ของ user-held recovery codes spec `.scratch/recovery-codes/spec.md` (D1.1–D1.11 confirmed defaults) ต่อจาก backend increment 1 (`cd540f3`, ADR-0193)
- ใช้ `POST /api/me/recovery-codes` และตาราง `auth_recovery_code` เดิมเท่านั้น — **ไม่มี backend/API/schema/migration/dependency/Worker change**
- สร้างหน้าใหม่ `/account/recovery-codes` + การ์ดลิงก์ใน `/account`; หน้า public `/recovery/codes` (increment 4) และลิงก์ใน help card `/recovery` ยังไม่ทำ
- ไม่มี GET API ใหม่: server component/loader อ่านเฉพาะ metadata (`activeCount`, `latestBatchCreatedAt`) จาก active rows; plaintext codes ไม่เคยถูกส่งจาก server page load

## การตัดสินใจ / Implementation

### 1. Types / constants / server loader

- ใหม่ `src/features/recovery-codes/types.ts`: `AccountRecoveryCodesStatus` (`activeCount`, `latestBatchCreatedAt`); `IssuedRecoveryCodesResult` (`recoveryCodes?`, `count`, `createdAt` — `recoveryCodes` optional เพราะ K2 replay ถูก redact); `IssuedRecoveryCodesData` (มี `recoveryCodes` ครบ); `RecoveryCodesErrorNotice` (`kind`: `reauth`/`unauthenticated`/`error`, `title`, `message`)
- ใหม่ `src/features/recovery-codes/constants/recovery-codes-content.ts`: ข้อความไทยทั้งหมด (page/card/empty/active/confirm issue-rotate/error/reauth/session expired/issued notice/copy-all/dismiss)
- ใหม่ `src/features/recovery-codes/server/load-account-recovery-codes-page-data.ts`: `loadAccountRecoveryCodesPageData({ actor })` — `recoveryCode.count({ where: { userId, usedAt: null, revokedAt: null } })` + `findFirst` active row ล่าสุด orderBy `createdAt desc, id desc` select `createdAt` → ISO string หรือ `null`; ไม่มี `codeHash`/plaintext/รหัส
- แก้ `src/features/families/constants/family-content.ts` เพิ่ม `recoveryCodesTitle` ("รหัสกู้คืนบัญชี"), `recoveryCodesDescription`, `recoveryCodesLinkLabel` ("จัดการรหัสกู้คืนบัญชี")
- แก้ `src/features/families/components/account-page-view.tsx`: เพิ่มการ์ด "รหัสกู้คืนบัญชี" + `ButtonLink` ไป `/account/recovery-codes` หลัง `AccountSessionsCard` (ไม่แสดงรหัส/สถานะในหน้า `/account`)

### 2. Request / pure utils

- ใหม่ `utils/request-issue-own-recovery-codes.ts`: `sendJsonEnvelope<IssuedRecoveryCodesResult>({ url: "/api/me/recovery-codes", method: "POST", idempotencyKey })` — ไม่มี body; CSRF ผ่าน `withCsrfHeader` ใน `sendJsonEnvelope`; ใช้ UUID ใหม่ (`globalThis.crypto.randomUUID()`) ต่อการยืนยันหนึ่งครั้ง
- ใหม่ `utils/resolve-issued-recovery-codes.ts`: รับเฉพาะ `recoveryCodes` เป็น array ครบ `AUTH_POLICY.recoveryCodeCount` (10) รหัส แต่ละรหัสตรง `/^[A-Za-z0-9_-]{22}$/` (22-char base64url) และไม่ซ้ำกัน; ถ้าไม่มี/ผิดรูป/ซ้ำ → `null` (K2 replay redacted ไม่มี `recoveryCodes` → `null`)
- ใหม่ `utils/resolve-issue-recovery-codes-error.ts`: `REAUTH_REQUIRED` → `{ kind: "reauth", title: "ต้องยืนยันตัวตนอีกครั้ง", message: ข้อความให้ออกจากระบบแล้วเข้าสู่ระบบใหม่ }`; `UNAUTHENTICATED` → `{ kind: "unauthenticated", title: "เซสชันหมดอายุ", ... }`; อื่น ๆ → `{ kind: "error", title: "สร้างชุดรหัสกู้คืนไม่สำเร็จ", message: formatApiErrorNotice(error) }` (รวม retryAfterSeconds)

### 3. Hook / components

- ใหม่ `hooks/use-account-recovery-codes.ts` (`"use client"`): state `status` (initial จาก loader), `issued` (memory only), `confirming`, `pending`, `errorNotice`; ใช้ shared `useInlineConfirmDialog({ open, busy, onCancel, triggerRef, containerRef, cancelRef })` (focus ปุ่มยกเลิกตอนเปิด, Tab trap, Escape ยกเลิกเมื่อไม่ busy, คืน focus trigger); `openConfirm` เคลียร์ error; `confirmIssue` กันซ้ำขณะ pending → เรียก request helper → ถ้า fail set error notice (ไม่แก้ status/issued เดิม); ถ้า success แต่ resolver คืน `null` (replay redacted/ข้อมูลไม่ครบ) → ล้าง `issued`, อัปเดต status จาก `{count, createdAt}` ที่ได้ และแสดง error `replayMissingCodesMessage`; ถ้าปกติ → `setIssued(resolved)` + `setStatus({ activeCount: resolved.count, latestBatchCreatedAt: resolved.createdAt })`; `dismissIssued` ล้าง `issued`; ไม่มี effect setState (copy reset ใช้ `key={issued.createdAt}` remount ของ notice)
- ใหม่ `components/issued-recovery-codes-notice.tsx` (`"use client"`): แสดง `issued.recoveryCodes` เป็น `<ol aria-label="รายการรหัสกู้คืน 10 รหัส">` 10 `<li>` (เลขลำดับ + `<code className="font-mono ...">`), created date Bangkok, note "แสดงเพียงครั้งเดียว...บันทึกไว้ในที่ปลอดภัยนอกเว็บ", usage note, ปุ่ม "คัดลอกรหัสทั้งหมด" (`navigator.clipboard.writeText(codes.join("\n"))`; สำเร็จ `role="status"` "คัดลอกรหัสทั้งหมดแล้ว"; ล้มเหลว `role="alert"` ข้อความให้เลือก/คัดลอกเอง), ปุ่ม "ซ่อนรหัสกู้คืน" (dismiss → component unmount/secret หายจาก DOM/state); secret อยู่ใน memory state เท่านั้น ไม่เขียน storage/URL/log
- ใหม่ `components/account-recovery-codes-explorer.tsx` (`"use client"`): refs (`triggerRef`, `confirmRef`, `cancelRef`) + hook; แสดง `IssuedRecoveryCodesNotice` (keyed by createdAt) เหนือการ์ดสถานะ; การ์ด "ชุดรหัสกู้คืนของคุณ": empty state (ยังไม่มีรหัส + description) หรือ active block ("มีรหัสกู้คืนที่ใช้งานได้ N รหัส" + "สร้างชุดล่าสุดเมื่อ <Bangkok date>"), fresh-session note (ต้อง login ภายใน 10 นาที), error banner `role="alert"` (title + message), ปุ่ม trigger ("สร้างชุดรหัสกู้คืน" ถ้า empty / "สร้างชุดรหัสใหม่" ถ้ามี active), inline `role="alertdialog" aria-labelledby` ยืนยัน issue/rotate (คำอธิบายเตือนชุดเดิมถูกเพิกถอนเมื่อ rotate; ปุ่มยืนยัน variant primary/danger + busy label; ปุ่มยกเลิก ref)
- ใหม่ `src/app/account/recovery-codes/page.tsx`: server component `dynamic = "force-dynamic"` → `loadViewerPageContext("/account/recovery-codes")` → `loadAccountRecoveryCodesPageData({ actor: session.user })` → `FamilyAppShell activeNav={null} viewer={viewer} family={viewer.families[0]}` + back `ButtonLink href="/account"` ("กลับหน้าบัญชีของฉัน") + header (eyebrow "บัญชีของฉัน", h1 "รหัสกู้คืนบัญชี", description) + `<AccountRecoveryCodesExplorer initialStatus={initialStatus} />`

### 4. Tests

- ใหม่ `utils/resolve-issued-recovery-codes.test.ts` (3 tests): valid 10 distinct 22-char base64url; replay redacted/null → null; malformed/duplicate/incomplete/extra-char → null
- ใหม่ `utils/resolve-issue-recovery-codes-error.test.ts` (3 tests): REAUTH_REQUIRED, UNAUTHENTICATED, other with retryAfterSeconds
- ใหม่ `components/account-recovery-codes-explorer.test.tsx` (3 tests): empty state SSR (ปุ่มสร้าง/ไม่มี rotate/alertdialog/notice); active state SSR (count 10 + Bangkok date + rotate); `IssuedRecoveryCodesNotice` SSR (10 `<li>` codes, monospace, once note, copy-all/dismiss)
- ใหม่ `src/features/families/components/account-page-view.test.tsx` (1 test): `/account` มีการ์ด "รหัสกู้คืนบัญชี" + link `/account/recovery-codes` + label และไม่มี issued notice
- coverage เดิม `globals.test.ts` (no raw hex / no `if (`/`switch (` ใน `.tsx`) ผ่าน; ไม่มี `if (`/`switch (` ในไฟล์ `.tsx` ใหม่

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **643 passed / 62 skipped** (+10 unit จาก 633/62; 216 test files passed / 17 skipped), `pnpm build` ผ่าน (route `/account/recovery-codes` ใน build output)
- Targeted UI smoke `smoke-account-recovery-codes-ui.mjs` (production build + dev DB `foundation_dev`; log `smoke-account-recovery-codes-ui-run3.log`) — **PASS run3**
  - run1: script error `column "createdAt" does not exist` (audit_event ใช้ `occurredAt`) — แก้ query ใน smoke
  - run2: assertion clipboard ต่างกันเพราะ Windows clipboard คืน CRLF (`\r\n`) — normalize line endings ใน assertion ของ smoke; ไม่มี app defect/ไม่มีการแก้ app code หลัง run1
  - run3 ผ่านครบ:
    - `/account` การ์ด "รหัสกู้คืนบัญชี" + link `จัดการรหัสกู้คืนบัญชี` href `/account/recovery-codes` + axe desktop overflow 0; click link ไปหน้าใหม่ได้
    - `/account/recovery-codes` empty state: heading h1, back link `/account`, empty title, ปุ่ม "สร้างชุดรหัสกู้คืน", DB codes 0, axe + overflow 0
    - keyboard alertdialog: เปิดด้วย Enter → focus `ยกเลิก`; Tab wraps ไป `ยืนยันสร้างชุดรหัส`; Shift+Tab กลับ `ยกเลิก`; Escape ปิด dialog + focus คืน trigger; DB ยัง 0 (ไม่เรียก API)
    - confirm issue: notice heading, 10 รหัส 22 ตัวอักษร unique (`<ol aria-label>` 10 `<li>`), DB active 10 rows hash SHA-256 ตรงทุก code/no plaintext, audit `recovery_codes_issue` count 10/revokedPreviousCount 0/no secret, status "มีรหัสกู้คืนที่ใช้งานได้ 10 รหัส", axe + overflow 0
    - copy-all: clipboard ตรงทั้ง 10 รหัส (normalize CRLF), status "คัดลอกรหัสทั้งหมดแล้ว", axe 0
    - dismiss: notice unmount, ไม่มี code ใน DOM/text/HTML; reload → notice ไม่กลับ, status active 10, ไม่มี code ใน DOM, axe + overflow 0
    - rotate: dialog title `ยืนยันสร้างชุดรหัสใหม่` + description เตือนชุดเดิม, confirm → ชุดใหม่ 10 รหัสไม่ซ้ำ, batch ใหม่ 10 active hash ตรง, batch เก่า 10 rows revokedAt ทั้งหมด, audit `revokedPreviousCount: 10`, allCodeCount 20, no secret ใน audit
    - mobile 390×844: active/dialog/issued notice doc/body/dialog overflow 0, axe 0 ทุก state
    - 200% zoom 640×450 dpr 2: active/dialog/issued notice overflow 0, axe 0 ทุก state
    - stale session (`auth_session.createdAt` = now() - 11m): confirm rotate → 403 `REAUTH_REQUIRED` → error banner "ต้องยืนยันตัวตนอีกครั้ง" + ข้อความให้ login ใหม่, dialog ปิด, ไม่มี notice, DB active rows เดิม/allCodeCount เดิม/audit issue count เดิม, axe + overflow 0
    - server log `server-account-recovery-codes-ui.log` ไม่มี plaintext recovery code ใด ๆ; axe รวม **13 states 0 violations**; overflow **12 checks 0**; pageErrors 0
    - cleanup leftoverUsers/Codes/Tokens/Idempotency/rateLimit = 0/0/0/0/0; cleanup checker `check-it013d-cleanup.mjs` = 0 (`existingMedia: 1`); audit rows append-only remain ใน dev DB

## ข้อจำกัด / ต่อไป

- **increment 4 ยังไม่ทำ:** public redeem UI `/recovery/codes` (ฟอร์ม username + code + passphrase ใหม่/ยืนยัน + success แสดงชุดใหม่ 10 รหัส + login link) และลิงก์/ปุ่มใน help card `/recovery`; รอ review/อนุมัติ increment นี้ก่อน
- ไม่มี reauth endpoint/reauth UI — เมื่อ session เก่าเกิน 10 นาที UI แสดงข้อความให้ออกจากระบบแล้วเข้าสู่ระบบใหม่ (ไม่ mint session ใหม่/ไม่ auto-logout)
- copy-all ใช้ Clipboard API ตรง ๆ; ถ้าเบราว์เซอร์ปฏิเสธ/ไม่รองรับจะแสดงข้อความให้ผู้ใช้เลือกคัดลอกเอง (ยังไม่มี auto-select fallback); บน Windows clipboard อาจ normalize `\n` เป็น `\r\n` (smoke normalize ก่อนเทียบ)
- K2 replay redacted (ไม่มี `recoveryCodes`) ถูกกันใน resolver + hook (แสดง error ให้สร้างใหม่) แต่ UI สร้าง UUID ใหม่ทุกครั้งจึงไม่เกิด replay ปกติ — path นี้มี unit test ของ resolver เท่านั้น ยังไม่ browser test
- metadata สถานะอ่านตอน server render (ไม่ realtime/polling) และอัปเดตจากผล issue ในหน้า; ไม่มี GET API/ไม่มีหน้าแสดงรหัสเดิม; secret อยู่ใน memory ของ component เท่านั้น
- ไม่มี backend/API/schema/migration/dependency/Worker change; ไม่ได้รัน full e2e/integration/security/Firefox/Safari/screen reader/real device/perf; HTTP 429 bucket UI ไม่ได้ทดสอบ
- งานค้าง Phase 2: increment 4 public `/recovery/codes` UI, storage cap (OQ-11/12), IT-016 ส่วนที่เหลือ; งานอื่น: IT-011 2C (OPEN-01/02), IT-014C increment 7/deploy/production proofs
