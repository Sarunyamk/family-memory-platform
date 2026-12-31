# ADR-0196 — Quality audit: keyboard-only + 200% zoom for recovery codes UIs + focus restoration fixes

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `0d7e409`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0192](0192-quality-recovery-ui-keyboard-and-zoom-audit.md), [ADR-0193](0193-user-recovery-codes-backend.md), [ADR-0194](0194-account-recovery-codes-ui.md), [ADR-0195](0195-public-recovery-codes-redeem-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิด quality/a11y coverage ของ UI ชุด user-held recovery codes ที่เพิ่มใหม่ (ADR-0194 `/account/recovery-codes`, ADR-0195 `/recovery/codes` + help card `/recovery`) ด้วย **keyboard-only audit** และ **200% zoom/reflow audit** (640×450 CSS, dpr 2) พร้อม clipped text detector + full-page axe
- Audit รอบแรกพบ **keyboard focus-loss 2 จุด** (ปิด issued notice ของ account UI และ success state ของ public redeem) → แก้โค้ด 2 ไฟล์ + ทดสอบซ้ำ; **ไม่มี backend/API/schema/migration/dependency/Worker change**
- **ไม่อยู่ในรอบนี้:** manual screen reader/Firefox/Safari/real zoom/device/perf/full suites, HTTP 429 public bucket UI smoke

## การตัดสินใจ / Implementation

### 1. Defects ที่พบและแก้

1. **Account issued notice dismiss ทำ focus หาย (`BODY`)** — `IssuedRecoveryCodesNotice` ถูก unmount เมื่อกด `ซ่อนรหัสกู้คืน` ทำให้ปุ่มที่ focus อยู่หายไปและ `document.activeElement` ตกเป็น `<body>` (log run1: `[focus after dismiss] {"tag":"BODY",...}`)
   - แก้ `src/features/recovery-codes/hooks/use-account-recovery-codes.ts`: `dismissIssued()` เรียก `triggerRef.current?.focus()` หลัง `setIssued(null)` → focus กลับปุ่ม trigger (`สร้างชุดรหัสกู้คืน`/`สร้างชุดรหัสใหม่`) และไม่หลุดหลังปิด notice
   - ผลตรวจ: keyboard audit run2 checks `account dismiss focus restore` และ `account dismiss rotated focus restore` ผ่าน (focus เป็น `BUTTON` + `:focus-visible` + indicator)
2. **Public redeem success ทำ focus หาย (`BODY`)** — หลัง `POST /api/auth/recovery-codes/redeem` สำเร็จ ฟอร์มและปุ่ม submit ที่ focus อยู่ถูก unmount → focus ตกเป็น `<body>` (log run1: `[focus after redeem] {"tag":"BODY",...}`)
   - แก้ `src/features/auth/components/recovery-code-redeem-flow.tsx`: ห่อ success card ด้วย `<div id="recovery-code-redeem-success" ref={successRef} tabIndex={-1} className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">` + `useEffect(() => { successRef.current?.focus(); }, [issued])` → เมื่อ success แสดง focus ย้ายไปที่ success region (มี visible focus indicator) และ Tab ต่อไปยัง copy-all/login link ได้ต่อเนื่อง
   - ผลตรวจ: keyboard audit run2 check `public success focus` ผ่าน (focus เป็น `DIV#recovery-code-redeem-success`, `:focus-visible` + indicator)
- ไม่พบ defect อื่นเพิ่มเติม; ไม่มีไฟล์อื่นที่แก้

### 2. Keyboard-only audit (`smoke-quality-recovery-codes-keyboard.mjs` — temp ไม่ commit)

- Fixture: temp active target (`it_qrck_*`) ที่มี credential (password hash จาก fixture เดิม); login ผ่าน UI ด้วย `page.keyboard` เท่านั้น; `activeInfo` ตรวจ tag/id/text/`:focus-visible` + focus indicator (`outline-style ≠ none` ≥1px หรือ `box-shadow ≠ none`) + `inAlert`
- Flow ที่ตรวจ:
  1. `/account` → Tab ถึง link `จัดการรหัสกู้คืนบัญชี` (href `/account/recovery-codes`) → Enter ไปหน้า `/account/recovery-codes` (empty state)
  2. ปุ่ม `สร้างชุดรหัสกู้คืน` → Enter alertdialog focus `ยกเลิก` → Tab `ยืนยันสร้างชุดรหัส` → Shift+Tab `ยกเลิก` → Escape ปิด + focus กลับ trigger (DB ยัง 0 รหัส) → เปิดอีกครั้ง Enter + Tab + Enter → issued notice 10 รหัส (DB hash SHA-256 ตรง), Tab ถึง `คัดลอกรหัสทั้งหมด` Enter → clipboard ตรง 10 รหัส + status, Tab ถึง `ซ่อนรหัสกู้คืน` Enter → notice ปิด + **focus กลับ trigger `สร้างชุดรหัสใหม่`**
  3. ปุ่ม `สร้างชุดรหัสใหม่` → Enter alertdialog focus `ยกเลิก` → Tab `ยืนยันสร้างชุดใหม่` → Escape ปิด + focus กลับ trigger → เปิดอีกครั้ง Enter + Tab + Enter → issued notice ชุดใหม่ (10 รหัสไม่ซ้ำ, batch เก่า 10 rows revoked) → Tab `ซ่อนรหัสกู้คืน` Enter → **focus กลับ trigger**
  4. `/recovery` → Tab ถึง link `ใช้รหัสกู้คืน 10 หลัก` → Enter ไป `/recovery/codes`
  5. Public form: Tab `#recovery-codes-username` → `#recovery-codes-code` → `#recovery-codes-new-passphrase` → toggle `แสดง` (Enter เปลี่ยน `type=text`/ปุ่ม `ซ่อน`, Enter กลับ `password`) → `#recovery-codes-confirm-passphrase` → toggle `แสดง` → submit `กู้คืนบัญชีและตั้งรหัสผ่านใหม่`; Enter ว่าง → validation 4 ข้อ + focus `#recovery-codes-username` (ไม่เรียก API); พิมพ์ username + wrong code + รหัสผ่านใหม่/ยืนยันผ่านคีย์บอร์ด + toggle → submit Enter → generic error "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว" (DB active 10/audit redeem 0/session ยัง 1); Shift+Tab กลับ `#recovery-codes-code` → Control+A พิมพ์ code ถูก → Tab submit → Enter → success heading "กู้คืนบัญชีแล้ว" + **focus ไป `#recovery-code-redeem-success`**, inputs ถูก unmount, new batch 10 hash ตรง, session 0, audit `recovery_codes_redeem` 1; Tab `คัดลอกรหัสทั้งหมด` Enter → clipboard ตรง 10 รหัสใหม่; Tab `ไปหน้าเข้าสู่ระบบ` (`href="/login"`) Enter → `/login` heading "เข้าสู่ระบบ"
- **ผล run1 (ก่อนแก้):** assertion ผ่านแต่ log แสดง `[focus after dismiss] BODY` และ `[focus after redeem] BODY` → พบ 2 defects ข้างต้น
- **ผล run2 (หลังแก้):** **PASS** — `tabStops=26`, `focusChecks=38`, `allFocusVisible=true`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverCodes 0`, `leftoverSessions 0`, `rateLimit 0` — log `smoke-quality-recovery-codes-keyboard-run2.log`

### 3. 200% zoom / reflow audit (`smoke-quality-recovery-codes-zoom.mjs` — temp ไม่ commit)

- Context: `viewport {width:640,height:450}`, `deviceScaleFactor:2`; วัด `documentElement.scrollWidth - window.innerWidth` + `body.scrollWidth` + alertdialog `scrollWidth - clientWidth` (ต้อง ≤1) + clipped text detector (`h1,h2,h3,p,a,button,label,span,summary,pre,dt,dd,time,code`; ข้าม `.sr-only`/ellipsis) + full-page axe (WCAG 2 A/AA + 2.1/2.2 AA)
- **9 states:** account recovery codes active (มีรหัส 10 รหัส), account rotate alertdialog, account issued notice (10 รหัสใหม่), `/recovery` help card ที่มี block รหัสกู้คืน, public `/recovery/codes` form, public client validation errors, public generic invalid error, public success (10 รหัสใหม่), public success หลัง copy-all (status)
- **ผล run1 PASS:** 9 states, `overflowPages=[]`, `clippedPages=[]`, `axeStates=9`, `axeViolations=[]`, `pageErrors=0`; DB assertions: batch หลัง rotate ต่างจาก seed, หลัง redeem active 10 hash ตรงกับชุดใหม่, sessions 0, browser `/api/me` 401; cleanup `leftoverUsers 0`, `leftoverCodes 0`, `leftoverSessions 0`, `rateLimit 0` — log `smoke-quality-recovery-codes-zoom-run1.log`

## หลักฐาน

- Checks หลังแก้โค้ด: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **652 passed / 62 skipped** (ไม่เปลี่ยนจำนวน), `pnpm build` ผ่าน (server รัน build ใหม่)
- Keyboard: `smoke-quality-recovery-codes-keyboard-run2.log` — `KEYBOARD RECOVERY CODES PASS {"tabStops":26,"focusChecks":38,"allFocusVisible":true,"pageErrors":0,...}`; `KEYBOARD RECOVERY CODES FINISHED {"clean":true,...}`
- 200% zoom: `smoke-quality-recovery-codes-zoom-run1.log` — `ZOOM RECOVERY CODES DONE {"totalStates":9,"overflowPages":[],"clippedPages":[],"axeStates":9,"axeViolations":[],"pageErrors":0}`; `ZOOM RECOVERY CODES FINISHED {"clean":true,...}`
- Regression smokes หลังแก้:
  - `smoke-account-recovery-codes-ui.mjs` **PASS run5** (axe 13 states 0 violations, overflow 12 checks 0, cleanup 0/0/0/0/0)
  - `smoke-recovery-code-redeem-ui.mjs` **PASS run3** (axe 13 states 0 violations, overflow 11 checks 0, cleanup 0/0/0/0/0/0)
- Cleanup checker `check-it013d-cleanup.mjs` = 0 ทุกตัว (`existingMedia: 1`); audit rows append-only remain

## ข้อจำกัด / ต่อไป

- Keyboard audit ใช้ automated Playwright keyboard events + computed focus indicator ไม่ใช่ screen reader จริง (NVDA/VoiceOver) — ยังต้องมี manual screen-reader/visual keyboard review ก่อน Phase 6 QA
- 200% zoom ใช้ CSS viewport 640×450 + dpr 2 (reflow equivalent) ไม่ได้ทดสอบ browser zoom control จริง / text-only zoom / OS text scaling; clipped detector เป็น heuristic ตาม selector
- Focus fixes ไม่มี unit test โดยตรง (ตรวจด้วย Playwright keyboard audit + regression smokes); `useEffect` focus ใน success wrapper เป็น programmatic focus ไปที่ container `tabIndex={-1}` ไม่ได้ย้าย DOM heading
- ยังไม่ทดสอบ Firefox/Safari/real device/perf/screenshot visual diff/full e2e-integration-security suites; HTTP 429 public bucket UI ยังไม่ exercise
- งานค้าง Phase 2: storage cap/request UI (OQ-11/12), IT-016 ส่วนที่เหลือ; งานอื่น: IT-011 Slice 2C (OPEN-01/02), IT-014C increment 7/deploy/production proofs, Phase 3/5 device/perf proofs
