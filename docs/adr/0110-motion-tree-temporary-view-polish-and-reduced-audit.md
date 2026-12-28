# ADR-0110 — Motion backlog M1.7: Outside-branch temporary view polish + Family Tree canvas reduced-motion audit

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `ca9483b`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.1, §15.10 M1.7; [ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md) (temporary view เดิม), [ADR-0106](0106-motion-tree-camera-root-group.md), [ADR-0108](0108-motion-tree-growing-roots-card-deal.md), [ADR-0109](0109-motion-card-to-book-shared-element.md)

## Decision note

- **ไม่เพิ่ม dependency / ไม่เปลี่ยน architecture ของ temporary view:** คง React Flow canvas เดียวที่ mount ไว้ (ซ่อนด้วย `hidden`) ตาม ADR-0059/0106 เพื่อรักษา viewport/zoom/fold/selected เดิม; รอบนี้เพิ่ม choreography ฝั่ง Motion/CSS + visual polish + reduced-motion audit เท่านั้น
- **เปิด temp view:** fade/slide/scale เบา ๆ (opacity 0→1, y 12→0, scale 0.985→1, 220ms ease-out) ตามรูปแบบ panel เดิมของ workspace
- **กลับผังเดิม:** temp view lift/fade ออก (opacity 1→0, y 0→-8, scale 1→0.99, 180ms) แล้วค่อยเผย board เดิมพร้อม fade opacity 0→1 (220ms) — ระหว่าง exit ของ temp view ยังคงซ่อน board ไว้เพื่อไม่ให้ layout กระโดด; canvas ไม่ unmount จึงไม่เสีย state
- **Reduced motion:** ทุกอย่าง instant/static — temp view `initial=false` + exit identity + duration 0; board opacity 1 ทันที; ไม่มี fade/slide; canvas audit แก้จุดที่ยังผูก tilt style/handler ไว้แม้ reduced

## การเปลี่ยนแปลง

- `src/features/tree/constants/tree-display.ts`: `TREE_TEMP_VIEW_ENTER_DURATION_MS = 220`, `TREE_TEMP_VIEW_EXIT_DURATION_MS = 180`, `TREE_TEMP_VIEW_BOARD_RETURN_MS = 220`
- `src/features/tree/utils/tree-temporary-view-motion.ts` (+`.test.ts`):
  - `buildTreeTemporaryViewMotion(reduceMotion)` → `{initial, animate, exit, transition, exitTransition}`; ปกติ enter `{opacity:0,y:12,scale:0.985}` → identity 220ms, exit `{opacity:0,y:-8,scale:0.99}` 180ms; reduced `initial:false`, exit identity, durations 0
  - `buildTreeBoardReturnMotion(reduceMotion)` → hidden/visible opacity + transition; ปกติ hidden opacity 0 → visible 1 ด้วย 220ms; reduced opacity 1/duration 0
  - unit tests +3 (enter/exit/board fade specs + reduced static)
- `src/features/tree/components/tree-temporary-member-view.tsx`:
  - ใช้ `buildTreeTemporaryViewMotion`, ส่ง `exit` (พร้อม `exitTransition`) ให้ `AnimatePresence` ฝั่ง workspace; `data-tree-temporary-view` ยังคง id เดิม `tree-temporary-view`
  - **Visual polish เทียบ prototype:** `.our-tree-temp-panel` (soft gold corner glow บน surface) + `.our-tree-temp-sheet` (paper gradient + inset border line เหมือนการ์ด heritage) + header flex-wrap ที่ปุ่มย้อนกลับอยู่ขวาบนบน desktop (มือถือ wrap ลงมา), เพิ่มไอคอนลูกศรย้อนกลับ, CTA โปรไฟล์เต็มความกว้าง, `scroll-mt-20 md:scroll-mt-4` กัน sticky mobile header บังตอนโฟกัส section
- `src/features/tree/components/tree-workspace.tsx`:
  - เพิ่ม state `temporaryViewClosing` + `handleTemporaryViewExitComplete`; board wrapper เปลี่ยนเป็น `motion.div` (initial=false, animate opacity ตาม `boardHidden`, class `hidden` เมื่อซ่อน, `data-tree-board-stage`) โดย `boardHidden = temporaryMember !== null || (temporaryViewClosing && !reduceMotion)`
  - ห่อ `<TreeTemporaryMemberView>` ด้วย `<AnimatePresence initial={false} onExitComplete={handleTemporaryViewExitComplete}>`; reset `temporaryViewClosing` ใน identity reset / view mode change / focus member / open temp; reduced motion ไม่รอ exit (board แสดงทันที)
  - canvas ยัง mount ต่อเนื่องทั้งตอนเปิด temp และกลับ; focus ยังย้ายเข้า `#tree-temporary-view` ตอนเปิด และกลับ `#tree-search` ตอนปิดเหมือนเดิม
- `src/app/globals.css`: `.our-tree-temp-panel`, `.our-tree-temp-sheet` (+`::before` inset border), ใช้เฉพาะ CSS variables/color-mix (no raw hex)
- **Canvas reduced-motion audit fix:** `src/features/tree/hooks/use-tree-card-motion.ts` — เมื่อ reduced ไม่ส่ง `tiltStyle` (rotateX/rotateY/transformPerspective) และไม่ผูก `onPointerMove`/`onPointerLeave`; ตรวจโค้ด motion อื่นบน canvas ทั้งหมดแล้วว่าหยุด/instant ภายใต้ reduced: layout morph, fold exit/enter, camera root/group + fit zoom controls, edge draw/fade ghost, zoom detail reveal, member deal/deck, selected ring, ambient leaves, hint/search results/member detail transitions; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี schema/API/migration/dependency ใหม่

## Evidence

- Unit: `pnpm test` → **277 passed / 47 skipped** (85 passed / 14 skipped files; +3 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-tree-temp-view.mjs`, axe scoped `main`) ผ่าน:
  - **Desktop 1280×1000 (normal):** พับกิ่ง (`ซ่อน 7 คน`, rendered 2 nodes) + zoom in (120%); เปิด temp view `คุณทอง` → 12 unique sampled frames ของ enter (opacity/translateY/scale) แล้ว settle; ปุ่มกลับ 140×48 อยู่ขวาบน, profile CTA ≥48px; focus อยู่ `#tree-temporary-view`; axe `main` 0, overflow 0
  - ปิด temp view → 19 frames: temp view exit fade/slide, board กลับพร้อม opacity fade 0→1; temp view ถูก unmount, โฟกัสกลับ `#tree-search`; **viewport style, zoom 120%, selected id, rendered node count 2, fold chip `ซ่อน 7 คน` และ label `ขยายลูกหลาน (แสดง 7 คน)` เท่าเดิมทุกค่า**; overflow 0, axe `main` 0, no page errors
  - **Mobile 390×844 touch (normal):** พับกิ่ง 7 คน + zoom; เปิด temp view → 15 frames enter, section top 143 อยู่ใต้ sticky header bottom 65 (`scroll-mt` ทำงาน), overflow 0, axe `main` 0; ปิด → 27 frames exit + board fade; state ทั้ง viewport/zoom/selected/nodes/folds คงเดิม; overflow 0; **320×700 เปิด temp view overflow 0**; no page errors
  - **Desktop 1280×1000 (reduced motion):** audit — ambient leaf `animationName: none`, การ์ด transform `none` + 0 animations, selected ring `none`, card details opacity 1/transform none, `document.getAnimations()` running 0, stage motion attrs (`morph/fold/camera/edge/deal`) เป็น `false` ทั้งหมด; เปิด temp view → static opacity 1/transform none (1 unique frame), ปิด → temp/board static ไม่มี fade, board opacity 1; state ทั้งหมดคงเดิม; axe `main` 0, overflow 0; no page errors
  - **Mobile 390×844 (reduced motion):** เปิด/ปิด temp view แบบ static (opacity 1, transform none), board opacity 1 ทันที; viewport/zoom/selected/nodes คงเดิม, overflow 0, axe `main` 0; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, visual proof บนอุปกรณ์จริง/วิดีโอ trace, manual screen reader/keyboard traversal; reduced mobile ไม่ได้เก็บ frame trace ละเอียด (ตรวจ computed static + state preservation เท่านั้น); edge flow เปิด temp แล้วกด “ดูในผัง” จากผลค้นหา, เปิด temp ซ้ำ/สลับคนระหว่าง exit; axe scope `main` เพราะมี pre-existing `label-content-name-mismatch` ของ account link ใน app shell (พบใน M1.6; tree smoke รอบก่อนหน้า full-page ผ่าน แต่รอบนี้ไม่ได้ยืนยัน full-page ซ้ำ)

## สถานะ backlog

- ปิด §15.1 bullet “Outside-branch temporary view / กลับจาก temporary view” และ §15.10 M1.7 → **M1.1–M1.7 ครบแล้ว**
- ถัดไปใน Motion: **M2.1 Pointer-aware mascot gaze** → M2.2–M2.11 → M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive) → M5 token/QA; Boards IT-013/014 + M4 เริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26
