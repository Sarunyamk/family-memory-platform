# ADR-0159 — Boards full-page axe audit + app-shell account avatar label fix

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `4d2137f`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [ADR-0147](0147-it013e-board-image-crop-and-replace-media-ui.md), [ADR-0150](0150-it014b-sheet-resize-handle-and-size-undo.md), [ADR-0151](0151-m4-boards-card-shuffle-and-mood-triggers.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ADR-0137/0138 บันทึกว่า axe ผ่านเฉพาะ scope `main` และยังมี **pre-existing app-shell account link `label-content-name-mismatch`** นอก `main`; ADR-0151 ยังไม่ได้รัน axe ของ shuffle/deal-in; ADR-0150 resize handle และ ADR-0147 crop/replace-media UI ผ่าน axe เฉพาะ state ที่ smoke ตรวจ
- รอบนี้เป็น quality/a11y increment (ไม่ใช่ IT-016): รัน **full-page axe** (WCAG 2 A/AA + 2.1/2.2 AA) ครอบ Boards flows ใหม่ + desktop/mobile/reduced-motion แล้วแก้ violation ที่พบ; ไม่มี backend/schema/migration/dependency/Worker change
- ขอบเขต:
  - Boards overview: shuffle button, sheet drag (placement) handle, sheet resize handle, sheet history controls, account link/avatar ใน app shell
  - Board detail overlay: initial, image object selected (crop form), replace-media picker, add-text form open
  - Mobile 390×844 touch (overview/overlay/image selected), reduced-motion overview
  - Axe ทุก state เป็น full-page (ไม่ใช่แค่ `main`) + วัด target size ของ shuffle/resize/drag handles และ horizontal overflow บนมือถือ

## การค้นพบ / การแก้

### 1. พบ violation: `label-content-name-mismatch` (serious) ที่ account link ใน app shell

- `AccountAvatar` (`src/components/app-shell/account-avatar.tsx`) เดิม render ตัวอักษรไทย `บ` เป็น visible text ข้างใน link ที่มี `aria-label={accountLabel}` (username ของผู้ใช้)
- `AccountLink` (desktop) มี visible text = `บ` + username แต่ accessible name = username → visible text `บ` ไม่อยู่ใน accessible name → axe `label-content-name-mismatch` (พบทุก state บน desktop; mobile avatar link มี visible text แค่ 1 ตัวอักษรจึงไม่ถูก flag ใน run แรก แต่โครงสร้างเดียวกัน)
- **แก้:** เปลี่ยน `AccountAvatar` เป็น inline SVG person silhouette แบบ decorative (`aria-hidden="true"`, `focusable="false"`, `fill="none"`, `stroke="currentColor"`) ไม่มีข้อความ visible; คงขนาด/สี/คลาสเดิม (`rounded-full border border-border bg-primary-soft text-primary`) — desktop link visible text = username ตรงกับ `aria-label`; mobile link icon-only + `aria-label` (link-name ยังผ่าน); ไม่มี raw hex, ไม่มี `if (` ใน `.tsx`, ไม่เพิ่ม dependency/asset
- Unit test ใหม่ `src/components/app-shell/account-avatar.test.tsx`: renderToStaticMarkup → มี `<svg` + `aria-hidden="true"` และไม่มี `>บ<`

### 2. Transient color-contrast ระหว่าง transition (ไม่ใช่ violation จริง)

- Run แรกของ audit พบ `color-contrast` ที่ปุ่ม "เพิ่มข้อความ" ใน add-text form state เมื่อ axe รันทันทีหลังคลิก (while 150ms `transition-[color,background-color]` ยังเล่นอยู่ → computed colors อยู่ระหว่าง secondary→primary)
- รอให้ state นิ่ง 300ms ก่อน axe (steady state) → ผ่าน 0 violation โดยไม่ต้องแก้สี/ปุ่ม; บันทึกเป็นหมายเหตุของ audit (axe ควรวัดหลัง transition settle)

### 3. States ที่ตรวจผ่าน (full-page, 0 violations)

- Boards overview desktop; board overlay initial desktop; image object selected (crop form) desktop; replace-media picker desktop; add-text form desktop
- Boards overview mobile 390×844; board overlay mobile; image object selected mobile
- Boards overview reduced-motion desktop
- วัด target: shuffle button 44×44, sheet resize handle 44×44, sheet drag handle 44×44 ทั้ง desktop/mobile; mobile `scrollWidth - innerWidth = 0`
- Escape: กด Escape ขณะ add-text form เปิด → form/overlay ปิด (observed; ยังเป็นพฤติกรรมเดิมของ overlay ที่ปิดทั้ง dialog รวม form — ดูข้อจำกัด)

## หลักฐาน

- Unit: **526 passed / 50 skipped** (167 passed / 14 skipped files; +1 test account-avatar) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser audit `smoke-quality-boards-a11y.mjs` (Playwright + `@axe-core/playwright`, production build + dev DB `foundation_dev`; owner fixture + temp board `A11Y-AUDIT-%` + image object; log `smoke-quality-boards-a11y-run1.log` เป็น run ก่อนแก้, `run2.log` เป็น run หลังแก้) — **PASS (run2):**
  - Run1 (ก่อนแก้): 7 violations รวม 1 rule `label-content-name-mismatch` ที่ `.hover:bg-gold-pale/60[aria-label="...username..."][href$="account"]` ทุก state desktop (6 states) + transient `color-contrast` 1 state; mobile/reduced overview 0
  - Run2 (หลังแก้): **0 violations ทุก 9 states** (desktop overview/overlay/image-selected/replace-picker/add-text-form; mobile overview/overlay/image-selected; reduced overview); target measurements 44×44 ครบ; mobile overflow 0; Escape ปิด form/overlay (`formOpenAfterEscape=0`, `dialogAfterEscape=0`); no page errors
  - Cleanup temp board/idempotency/rate limit → `check-it013d-cleanup.mjs`: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0
- **ยังไม่รัน:** real screen reader/manual keyboard-only full flow, Firefox/Safari/200% zoom, full-page axe ของหน้าอื่นนอก Boards (เช่น home/tree/memories/profile), real device/performance, full e2e/integration suites

## ข้อจำกัด / ต่อไป

- Axe เป็น automated checks เท่านั้น; ยังต้องมี manual screen reader/keyboard audit และ browser/device matrix ก่อนปิด Phase 6 QA
- Escape ขณะ add form เปิดอยู่ปิด board detail overlay ทั้งอัน (form ถูก unmount ไปด้วย) — ไม่ใช่ axe violation แต่เป็น UX ที่อาจปรับให้ Escape ปิดเฉพาะ form ก่อนในรอบถัดไป
- AccountAvatar ยังเป็น generic person icon (ไม่ใช่รูปโปรไฟล์จริง); profile-photo upload UI ยังเป็นงาน IT-014C increment 7/Ops
- Audit run1 เจอ transient contrast ระหว่าง 150ms button transition — steady state ผ่าน; ไม่ได้แก้ duration/easing ของปุ่ม
- ยังไม่ปิด full QA: ต้องตรวจหน้าอื่น, Firefox/Safari/200% zoom, real screen reader, perf/free-tier, full e2e/integration/security suites
