# ADR-0166 — Quality re-check after focus/Escape changes + invite/error/archived state axe audit

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (docs-only; no code change)
เกี่ยวข้อง: [ADR-0159](0159-boards-full-page-axe-and-account-avatar-label-fix.md), [ADR-0160](0160-remaining-pages-full-page-axe-and-passphrase-toggle-fix.md), [ADR-0161](0161-board-escape-add-form-first.md), [ADR-0162](0162-inline-delete-confirm-keyboard-and-escape.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ADR-0160 บันทึกข้อจำกัดว่ายังไม่ได้ตรวจ invite/recovery, validation/error, archived states และ error pages; ADR-0161/0162 เปลี่ยน keyboard/focus flow ของ Boards overlay (Escape ปิด add-object form ก่อน, inline delete confirm alertdialog focus/Tab/Escape) และบันทึกว่ายังไม่ได้รัน full-page axe ซ้ำหลังเปลี่ยน focus flow
- รอบนี้เป็น quality/a11y increment ต่อเนื่อง (ไม่ใช่ IT-016/ฟีเจอร์ใหม่):
  - **Re-check Boards flows** ด้วย full-page axe (WCAG 2 A/AA + 2.1/2.2 AA) หลัง ADR-0161/0162 รวม state ใหม่: object delete confirm alertdialog, board delete confirm alertdialog, archived board overlay/overview
  - **Formalize + audit error/invite/archived states** ที่เคยเป็น probe ชั่วคราว ให้เป็น script ที่มี assertion ทุก state (ไม่ skip เงียบ) ครอบ recovery, invite empty/token/client-validation/API-error, login validation/invalid credentials, member new + validation, memory new + validation, memories archived filter, archived memory detail, memories list API error + retry, 404 not-found (member/memory/family/unknown path) ทั้ง desktop และ mobile
- ผลคือ **ไม่พบ axe violation ทั้ง 41 states** และ **ไม่มี code change** (docs/evidence-only increment); ไม่มี dependency/schema/migration/Worker change

## การตัดสินใจ / Implementation

### 1. Boards re-check script (`C:/Users/Mink/AppData/Local/Temp/opencode/smoke-quality-boards-a11y-rerun.mjs` — temp ไม่ commit)

- Temp board `A11Y-AUDIT-<run>` + image object สร้างผ่าน API จริง; archived ผ่านปุ่ม UI จริง "เก็บเข้าคลัง" → รอปุ่ม "เปิดกลับมาใช้งาน" (ไม่เขียน DB ตรง); cleanup ลบ board/outbox/idempotency + `auth_rate_limit` แล้ว
- **17 states full-page axe:**
  - Desktop 1280×900 (unarchived): boards overview; overlay initial; image selected (crop form); replace-media picker; add-text form; object delete confirm (`role="alertdialog"` "ยืนยันลบวัตถุ"); board delete confirm (`role="alertdialog"` "ยืนยันลบบอร์ดถาวร")
  - Desktop archived: overlay archived (read-only note "บอร์ดในคลังอ่านได้อย่างเดียว" + unarchive button); overview archived (sheet badge "อยู่ในคลัง")
  - Mobile 390×844 touch: overview; overlay; image selected; object delete confirm; overview archived; overlay archived
  - Reduced-motion desktop: overview; overview archived
- Assertions: Escape บน add-text form ปิด form ก่อนโดย overlay ยังอยู่; Escape บน confirm alertdialog ทั้ง object/board ปิด confirm เท่านั้น overlay ยังอยู่; archived overlay มี read-only note; archived sheet มี badge; shuffle/resize/placement handles 44×44 ทั้ง desktop/mobile; mobile `scrollWidth - innerWidth = 0`

### 2. Invite/error/archived states script (`C:/Users/Mink/AppData/Local/Temp/opencode/smoke-quality-states-axe-rerun.mjs` — temp ไม่ commit)

- Read-only audit กับ dev DB fixture (`foundation_dev`: family `7546f770-…`, archived memory `677138f6-…`, owner fixture); 404 states ตรวจข้อความ Next not-found UI; memories error state ใช้ Playwright route interception ตอบ 500 ชั่วคราวแล้วยืนยัน retry กลับมาปกติ; cleanup `auth_rate_limit`
- **24 states full-page axe:**
  - Signed-out desktop 7: recovery; invite empty; invite token form; invite client validation error (`รหัสเปิดใช้งานต้องเป็นตัวเลข 6 หลัก`); invite API error (`ตรวจสอบคำเชิญไม่สำเร็จ` / `คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว`); login validation errors; login invalid credentials error
  - Signed-in desktop 11: member new; member new validation errors; memory new; memory new validation errors; archived memory detail (badge "เก็บถาวร"); memories list archived filter (archived card); memories list load error (500 interception + retry clears error); 404 member not found; 404 memory not found; 404 unknown family; 404 unknown path
  - Mobile 390×844 6: recovery; invite empty; invite token form; login validation errors; archived memory detail; memories list archived filter
- ทุก state มี assertion ว่า state นั้นแสดงจริง (alert/message, archived badge/card, error panel, not-found text) ก่อนเรียก axe

### 3. Regression keyboard smokes

- Re-run `smoke-quality-confirm-escape.mjs` และ `smoke-quality-board-escape.mjs` เพื่อยืนยัน focus/Escape flow เดิมยังทำงานหลังการตรวจ axe

## หลักฐาน

- **Boards re-check run1** (`smoke-quality-boards-a11y-rerun-run1.log`): PASS — 17 states, **0 violations**; measurements shuffle/resize/placement 44×44 desktop+mobile; mobile overflow 0; archived readonly note 1; no page errors; cleanup สำเร็จ (`AUDIT FINISHED … clean:true`)
- **States audit run3** (`smoke-quality-states-axe-rerun-run3.log`): PASS — 24 states, **0 violations**; invite error texts verified (`รหัสเปิดใช้งานต้องเป็นตัวเลข 6 หลัก`, `ตรวจสอบคำเชิญไม่สำเร็จ … คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว`); retry after list 500 recovers; 404 UI verified; no page errors
- **Total: 41 full-page axe states, 0 violations**
- **Regression smokes:** `smoke-quality-confirm-escape-run2.log` PASS (object + board confirm focus/Tab/Escape/focus restore, errors 0); `smoke-quality-board-escape-run6.log` PASS (Escape closes add form first then overlay, errors 0)
- **Cleanup checker:** fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0
- **Checks:** ไม่มี code change ใน increment นี้ → ไม่มี unit/lint/typecheck/build รันใหม่; `pnpm format:check` ผ่านหลังแก้เอกสาร; `git diff --check` ผ่าน
- **ยังไม่รัน:** manual screen reader/keyboard-only full flow, Firefox/Safari/200% zoom, real device/perf, full e2e/integration/security suites, CI axe job

## ข้อจำกัด / ต่อไป

- **Dynamic not-found routes คืน HTTP 200:** `/families/[familyId]/members/[unknown]`, `/memories/[unknown]`, `/families/[unknown]/boards` ผ่าน streaming SSR แล้ว render Next not-found UI (`404 This page could not be found.`) แต่ response status เป็น 200; unknown top-level path (`/no-such-page`) คืน 404 ตามปกติ — axe ผ่าน 0 violations ทั้งคู่ แต่ควรพิจารณา HTTP status ที่ถูกต้องในงาน SEO/observability อนาคต (ไม่ได้แก้รอบนี้)
- Invite states ที่ตรวจเป็น client validation + invalid/expired invitation API error; ยังไม่ครอบคลุม flow ตอบรับคำเชิญสำเร็จ/ปฏิเสธ/สร้างบัญชีใหม่ หรือ recovery-code redeem (ยังไม่มี UI)
- Memories list error state เกิดจาก route interception 500 ชั่วคราว ไม่ได้ทดสอบ server outage จริง; retry recovery ผ่าน
- Archived board ใช้ temp fixture สร้าง+archive ผ่าน UI จริงแล้ว cleanup; archived memory ใช้ fixture เดิมแบบ read-only (ไม่ mutate)
- Axe เป็น automated checks เท่านั้น (steady state หลังรอ animation settle 1900ms บนหน้า auth/list, 300–400ms บน Boards) — ยังต้องมี manual screen reader/keyboard audit, Firefox/Safari/200% zoom, device/perf, full e2e/integration/security suites และ CI axe ตาม Phase 6 QA
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
