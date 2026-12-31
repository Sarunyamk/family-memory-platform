# ADR-0192 — Quality audit: keyboard-only + 200% zoom for recovery link/redeem UIs

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (docs-only; no code change)
เกี่ยวข้อง: [ADR-0187](0187-quality-late-phase2-keyboard-and-zoom-audit.md), [ADR-0188](0188-quality-remaining-phase2-keyboard-audit.md), [ADR-0190](0190-admin-recovery-link-management-ui.md), [ADR-0191](0191-public-recovery-redeem-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ปิด quality/a11y coverage ของ Phase 2 UI ล่าสุด (ADR-0190 admin recovery UI + ADR-0191 public `/recovery`) ด้วย **keyboard-only audit** และ **200% zoom/reflow audit** (640×450 CSS, dpr 2) พร้อม clipped text detector + full-page axe
- เป็น **docs/evidence-only increment** — ผลคือ **ผ่านทุก assertion ไม่พบข้อบกพร่อง** → **ไม่มี code/API/schema/migration/dependency/Worker change**
- **ไม่อยู่ในรอบนี้:** user-held 10 recovery codes (D1), owner request inbox (D8), browser 429 UX, manual screen reader/Firefox/Safari/device/perf/full suites

## การตัดสินใจ / Implementation

### 1. Keyboard-only audit (`smoke-quality-recovery-keyboard.mjs` — temp ไม่ commit)

- Fixture: temp SA (`platform_super_admin`) + temp active target ที่มี credential (password hash จาก fixture เดิม); login ผ่าน UI ด้วย `page.keyboard` เท่านั้น; `activeInfo` ตรวจ tag/id/text/`:focus-visible` + focus indicator (`outline-style ≠ none` ≥1px หรือ `box-shadow ≠ none`) + `inAlert` + context ในการ์ด `article`
- Flow ที่ตรวจ:
  1. **Admin `/admin/accounts`:** Tab ถึงปุ่ม `ออกรหัสกู้คืน` ในการ์ด target → Enter alertdialog focus `ไม่ดำเนินการ` → Tab `ยืนยันออกรหัสกู้คืน` → Escape ปิด + focus กลับ trigger (DB ยังไม่มี token) → เปิดอีกครั้ง Enter + Tab confirm + Enter → issued notice "ลิงก์กู้คืนถูกออกแล้ว" แสดง link; Tab ถึง `ซ่อนข้อมูลลิงก์กู้คืน` Enter ซ่อน
  2. Tab ถึง `เพิกถอนลิงก์` ในการ์ด → Enter dialog focus `ไม่ดำเนินการ` → Tab `ยืนยันเพิกถอนลิงก์` → Shift+Tab → Escape + focus กลับ trigger (DB ยังไม่ revoke) → เปิดอีกครั้ง Enter + Tab confirm + Enter → `เพิกถอนลิงก์กู้คืนแล้ว` + DB revoked
  3. Tab ถึง `ออกลิงก์กู้คืนใหม่` ในการ์ด revoked → Enter dialog focus `ไม่ดำเนินการ` → Escape + focus กลับ trigger → เปิดอีกครั้ง Enter + Tab confirm + Enter → issued notice ใหม่ + DB 2 rows (ใหม่ pending, เก่า revoked) + อ่าน link/code ใหม่
  4. **Public `/recovery?token=...`:** Tab ถึง `#recovery-code` → `#recovery-new-passphrase` → toggle `แสดง` (Enter เปลี่ยน type=text/ปุ่มเป็น `ซ่อน`, Enter กลับ password) → `#recovery-confirm-passphrase` → toggle → submit `ตั้งรหัสผ่านใหม่`; Enter ทั้งที่ว่าง → validation "กรุณากรอกรหัสกู้คืน 6 หลัก"/"กรุณาตั้งรหัสผ่านใหม่"/"กรุณายืนยันรหัสผ่านใหม่" + focus กลับ `#recovery-code` (DB attempts 0); พิมพ์ wrong code + รหัสผ่านใหม่/ยืนยันผ่านคีย์บอร์ด + toggle → submit Enter → generic error "ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว" + DB attempts 1; Shift+Tab กลับ `#recovery-code` → Control+A พิมพ์ code ถูก → Tab ถึง submit → Enter → success card "ตั้งรหัสผ่านใหม่แล้ว", URL เป็น `/recovery` ไม่มี query, Tab ถึงลิงก์ `ไปหน้าเข้าสู่ระบบ` (`href="/login"`), DB token consumed + audit `recovery_redeem` 1 row
- **ผล run1 PASS:** `tabStops=20`, `focusChecks=30`, `allFocusVisible=true`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverTokens 0`, `rateLimit 0` — log `smoke-quality-recovery-keyboard-run1.log`

### 2. 200% zoom / reflow audit (`smoke-quality-recovery-zoom.mjs` — temp ไม่ commit)

- Context: `viewport {width:640,height:450}`, `deviceScaleFactor:2`; วัด `documentElement.scrollWidth - window.innerWidth` + `body.scrollWidth` (ต้อง ≤1) + clipped text detector (`h1,h2,h3,p,a,button,label,span,summary,pre,dt,dd,time,code`; ข้าม `.sr-only`/ellipsis) + full-page axe (WCAG 2 A/AA + 2.1/2.2 AA)
- **8 states:** admin recovery list default (pending card), admin reissue alertdialog, admin issue alertdialog, admin issued notice (secret link/code), public `/recovery?token=` form, public client validation errors, public server invalid error (wrong code, attempts 1), public success card
- **ผล run1 PASS:** 8 states, `overflowPages=[]`, `clippedPages=[]`, `axeStates=8`, `axeViolations=[]`, `pageErrors=0`; cleanup `leftoverUsers 0`, `leftoverTokens 0`, `rateLimit 0` — log `smoke-quality-recovery-zoom-run1.log`

## หลักฐาน

- **Docs-only increment:** ไม่มี code change → ไม่ได้รัน unit/lint/typecheck/test/build ใหม่ (suite ล่าสุด `99be580`: 630 passed/57 skipped); `pnpm format:check` + `git -c core.whitespace=cr-at-eol diff --check` ผ่านหลังอัปเดตเอกสาร
- Keyboard: `smoke-quality-recovery-keyboard-run1.log` — `KEYBOARD RECOVERY PASS {"tabStops":20,"focusChecks":30,"allFocusVisible":true,"pageErrors":0,...}`; `KEYBOARD RECOVERY FINISHED {"clean":true,...}`
- 200% zoom: `smoke-quality-recovery-zoom-run1.log` — `ZOOM RECOVERY DONE {"totalStates":8,"overflowPages":[],"clippedPages":[],"axeStates":8,"axeViolations":[],"pageErrors":0}`; `ZOOM RECOVERY FINISHED {"clean":true,...}`
- cleanup checker: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0; audit rows append-only remain

## ข้อจำกัด / ต่อไป

- Keyboard audit เป็น automated Playwright keyboard events + computed focus indicator ไม่ใช่ screen reader จริง (NVDA/VoiceOver) — ยังต้องมี manual screen-reader/visual keyboard review ก่อน Phase 6 QA
- 200% zoom ใช้ CSS viewport 640×450 + dpr 2 (reflow equivalent) ไม่ได้ทดสอบ browser zoom control จริง / text-only zoom / OS text scaling; clipped detector เป็น heuristic ตาม selector
- ยังไม่ทดสอบ Firefox/Safari/real device/perf/screenshot visual diff/full e2e-integration-security suites; browser 429 UX ของ public redeem ยังไม่ exercise (formatter รองรับ retryAfterSeconds)
- งานค้าง Phase 2: user-held recovery codes 10 รหัส (D1 ต้องตัดสินใจ), storage cap/request UI (OQ-11/12), IT-016 ส่วนที่เหลือ; งานอื่น: IT-011 Slice 2C (OPEN-01/02), IT-014C increment 7/deploy/production proofs, Phase 3/5 device/perf proofs
