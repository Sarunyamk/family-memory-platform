# ADR-0247 — IT-024 increment 15: Audit filter keyboard Tab/Enter audit

วันที่: 2027-01-03
สถานะ: implemented + verified + committed 2027-01-03 (docs-only; no code change)
เกี่ยวข้อง: [ADR-0246](0246-it024-canonicalize-invalid-audit-url.md), [ADR-0245](0245-it024-audit-server-error-focus.md), [ADR-0244](0244-it024-audit-blur-validation.md), [ADR-0241](0241-it024-audit-filter-focus-and-zoom-audit.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- increment 9/12/13 เพิ่ม focus management สำหรับ validation/clear/error/retry และมี 200% zoom audit แต่ยังไม่มีหลักฐาน **keyboard Tab/Enter** ครบ flow ของ audit filter form (ADR-0241/0244/0245 ระบุเป็นข้อจำกัด)
- รอบนี้เป็น **verification/QA increment** — ตรวจ Tab order + Enter submit/clear บน `/admin/audit` ผ่าน browser smoke และบันทึกหลักฐาน **ไม่มีการแก้ application code**
- ไม่อยู่ในรอบนี้: full-page Tab order (nav/header/event card details), Firefox/Safari/real screen reader/device, actor username resolution, retention/purge

## การดำเนินการ / Evidence

1. **Enter submit:** เปลี่ยน flow action filter ใน `smoke-admin-audit-ui.mjs` จากคลิกปุ่ม "กรอง" เป็น `filterInput.press("Enter")` — ยืนยันว่า form implicit submit ทำงาน (GET `/api/admin/audit?...action=...` 200 + URL action + filtered results + axe)
2. **Tab order:** หลัง filter ถูก apply และ clear button ปรากฏ:

   - `filterInput.focus()` แล้วกด Tab ซ้ำ บันทึก `document.activeElement.id` หรือ text ของปุ่ม (ยุบ element เดียวกันที่ติดกัน)
   - ยืนยันลำดับ: `admin-audit-family-filter` → `admin-audit-from-filter` → `admin-audit-to-filter` → ปุ่ม “กรอง” → ปุ่ม “ล้างตัวกรอง”
   - หมายเหตุ: Chromium `datetime-local` มี internal focus segments หลายจุดภายใน input เดียวกัน ทำให้ activeElement id เดิมซ้ำหลาย Tab — smoke ยุบเฉพาะค่าที่ซ้ำกันต่อเนื่อง ไม่ใช่ defect ของ app
3. **Enter clear + focus restore:** ขณะ focus อยู่ที่ปุ่ม “ล้างตัวกรอง” กด Enter → clear request 200 + URL ว่าง + focus กลับมาที่ `admin-audit-action-filter` (ยืนยัน focus restore เดิม)
4. **Regression:** flow เดิมทั้งหมดยังผ่าน — familyId/date filters, URL persistence/reload, validation (blur/live), manual refresh, server error focus/retry, invalid URL canonicalization, 200% zoom

## ไฟล์

- ไม่มี application code change (repo ไม่มีไฟล์ src เปลี่ยน)
- Smoke evidence อยู่ที่ temp script `smoke-admin-audit-ui.mjs` (นอก repo; log run14)
- Docs: ADR-0247, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft

## หลักฐาน

- Browser smoke `smoke-admin-audit-ui.mjs` — **PASS run14**:
  - Enter ในช่อง action → GET `/api/admin/audit?...action=...` 200 + filtered results + URL action
  - Tab sequence ผ่านทั้ง 5 control ตามลำดับ (`familyId` → `from` → `to` → `กรอง` → `ล้างตัวกรอง`; ยุบ repeated datetime-local segments)
  - Enter บนปุ่ม clear → 200 + URL ว่าง + focus `admin-audit-action-filter`
  - axe **10 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
  - run แรกของ smoke พบว่า Tab จาก `from` ยังอยู่ที่ `admin-audit-from-filter` เพราะ internal segments ของ `datetime-local` → แก้ smoke ให้ยุบ repeated control แล้ว PASS (ไม่ใช่ bug ของ UI)
- App code ไม่เปลี่ยนจาก commit `d3cad9e` (inc14) → ไม่ rerun unit/build/lint/typecheck ในรอบนี้; ผลล่าสุดคือ unit **801 passed / 79 skipped**, format/lint (0 warnings)/typecheck/build ผ่าน
- `pnpm format:check` ผ่านสำหรับ docs; `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- ตรวจเฉพาะ desktop Chromium บน admin viewer และเฉพาะ filter form controls (ไม่ครอบคลุม nav/header/footer/event card `<details>`/pagination load more)
- `datetime-local` เป็น native control ที่มีหลาย focus stop ภายในตัวเดียว — พฤติกรรมขึ้นกับ browser; smoke ยุบ repeated id เพื่อตรวจลำดับ control
- ไม่ได้ทดสอบ Firefox/Safari/real screen reader/device; family viewer ใช้ shared component แต่ไม่มี browser smoke แยก
- ยังไม่ทำ cursor/limit ใน URL, polling/auto-refresh, actor username resolution, retention/purge/export, page/SSR error boundary, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
