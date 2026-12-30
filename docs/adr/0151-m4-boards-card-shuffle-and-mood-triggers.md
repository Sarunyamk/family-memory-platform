# ADR-0151 — Motion M4 Boards: Card Shuffle + mood triggers

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `7574771`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [ADR-0149](0149-it014b-sheet-placement-undo-and-unified-history.md), [ADR-0150](0150-it014b-sheet-resize-handle-and-size-undo.md), [motion-requirements.md](../motion-requirements.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-013D (`3233a38`, ADR-0138) ซึ่งทำ Motion M4 ชุดแรก (drag/resize/rotate + release spring + Like heart bloom) แล้ว เหลือ **Card Shuffle + mood triggers ตามเหตุการณ์** ตาม [motion-requirements.md](../motion-requirements.md) §8/§15.4/§15.10:
  - **Card Shuffle บน Boards canvas:** ปุ่ม "สับเปลี่ยนการ์ด" (`aria-label` `สับเปลี่ยนการ์ด`, title อธิบายว่าเป็นแอนิเมชันชั่วคราวไม่เปลี่ยนข้อมูล) ใน `.our-board-canvas-controls`; กดแล้วแผ่นบอร์ดทุกแผ่นเล่น one-shot shuffle แบบไล่ stagger (`--board-stagger` ต่อ index) ตามทิศ alternating (`--board-shuffle-x` ±18px, `--board-shuffle-rotate` ±1.8deg) + `--board-tilt` เดิม แล้วกลับสู่ตำแหน่งปกติ; ระหว่างเล่นปุ่ม disabled; ไม่มี request/ไม่เปลี่ยนข้อมูลหรือตำแหน่งที่บันทึก; timer ถูกล้างตอน unmount; reduced-motion ปิด animation/transform ทันที
  - **Mood triggers ตามเหตุการณ์ (playful):** ใช้ `MOTION_MOODS` ผ่าน `buildBoardMoodStyle(mood)` → CSS vars `--board-mood-duration`/`--board-mood-ease`:
    - **Card Shuffle** ใช้ `playful` (`0.42s`, `ease-out`) + stagger สูงสุด 8×40ms + 160ms buffer; ปุ่ม disabled ระหว่างเล่น
    - **Object created (หลัง server ยืนยัน):** วัตถุที่สร้างผ่านแถบเพิ่มวัตถุ (ข้อความ/โน้ต/แท็ก/สติ๊กเกอร์) หรือ media panel (รูปภาพ) แสดง deal-in animation (`our-board-object-deal`: opacity 0 + translateY 14px + scale 0.86 + rotate -2deg → overshoot → settled) ด้วย `playful` 0.42s แล้วล้าง `data-entering` หลัง 420+160ms; reduced-motion static
    - Like heart bloom เดิม (420ms heart beat + 3 sparks) สอดคล้องกับ `playful` 0.42s ของ `MOTION_MOODS` (ไม่เปลี่ยนพฤติกรรมเดิม)
  - **Existing tokens wired:** `buildBoardSheetStyle(index)` (tilt/stagger เดิมที่ยังไม่ถูกใช้ใน canvas) ถูกนำมาใช้บน `.our-board-canvas-sheet-wrap` พร้อมเพิ่ม `--board-shuffle-x`/`--board-shuffle-rotate`
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Object deal-in เฉพาะการสร้างผ่าน UI ของผู้ใช้เอง (add bar/media panel) ไม่รวมวัตถุที่มาจาก realtime event ของ client อื่น/undo-redo/restore
  - ไม่มี sheet deal-in ตอน initial load/สร้างบอร์ดใหม่ (ใช้ tilt/stagger เฉพาะ shuffle); ไม่มี motion สำหรับ archive/resize/layer/delete เพิ่มเติม
  - full e2e/integration, Firefox/Safari/device/real screen reader/perf, reduced-motion axe ของ shuffle/deal-in (smoke ครอบ reduced mobile + no overflow)
  - IT-014C increment 7/production, IT-011 media 2C/consent hold, IT-016 security/CSP, proof/staging/production migration deploy
- **ไม่มีการเปลี่ยน:** backend/schema/migration/dependency/Worker

## การตัดสินใจ / Implementation

### 1. Motion helpers (`board-motion.ts` + test)

- `MOOD_CSS_EASING`: playful/celebratory/neutral → `ease-out`, calm/reflective → `ease-in-out`; `calm` 0.35s, reflective 0.9s ฯลฯ
- `buildBoardMoodStyle(mood)` → `{ "--board-mood-duration": "${MOTION_MOODS[mood].seconds}s", "--board-mood-ease": ... }` (type `BoardCssVariableStyle`)
- `boardMoodDurationMs(mood)` → ms สำหรับ JS timers
- `buildBoardSheetStyle(index)` เพิ่ม `--board-shuffle-x` (±18px ตาม parity) และ `--board-shuffle-rotate` (±1.8deg) — test ปรับ assertions เดิม

### 2. Card Shuffle canvas (`boards-canvas.tsx` + CSS + copy)

- `BoardsCanvas`: `shuffling` state + `shuffleTimerRef`; `handleShuffleCards` ตรวจ `!shuffling && boards.length > 0 && placement.savingBoardId === null` (ไม่ใช้ `if (` ใน TSX ตามกฎ), ตั้ง `shuffling=true` แล้ว reset หลัง `boardMoodDurationMs("playful") + min(max(boards.length-1,0),8)*40 + 160` ms; cleanup timer บน unmount; root div `style={buildBoardMoodStyle("playful")}`; แต่ละ wrap `style={{ ...buildBoardSheetStyle(index), left/top/width/height }}` + `data-shuffling={shuffling ? "true" : "false"}`
- ปุ่ม `.our-board-canvas-shuffle-button` ใน `.our-board-canvas-controls` (หลังปุ่ม fit): 44×44, `aria-label` `สับเปลี่ยนการ์ด`, `title` `shuffleCardsHint`, original SVG shuffle arrows (`aria-hidden`), disabled เมื่อ shuffling/saving; focus-visible outline + hover/disabled styles; copy ใหม่ `shuffleCardsLabel`, `shuffleCardsHint`
- CSS:
  - `.our-board-canvas-sheet-wrap[data-shuffling="true"] .our-board-canvas-sheet { animation: our-board-sheet-shuffle var(--board-mood-duration, 0.42s) var(--board-mood-ease, ease-out) both; animation-delay: var(--board-stagger, 0ms); }`
  - `@keyframes our-board-sheet-shuffle`: 0% base → 35% translate(shuffle-x, -14px) rotate(tilt + shuffle-rotate) scale 1.015 → 70% translate(0,6px) rotate(tilt × -0.5) scale 0.995 → 100% base
  - `.our-board-canvas-shuffle-button`/`-icon` styles
  - reduced-motion block: `.our-board-canvas-sheet-wrap[data-shuffling="true"] .our-board-canvas-sheet` → `animation: none !important; transform: none !important;`

### 3. Object created deal-in (`board-detail-workspace.tsx`, `board-detail-stage.tsx`, `board-editor-object.tsx` + CSS)

- Workspace: `enteringObjectId` state + `enteringTimerRef`; `markObjectEntering(objectId)` ตั้ง id + timer `boardMoodDurationMs("playful") + 160` ms แล้ว clear; cleanup timer บน unmount (ไม่ใช้ `if (` ใน TSX); เรียกใน `handleObjectCreated` และ `handleMediaObjectAdded` (หลัง server 201 สำเร็จ ก่อน/พร้อม `onObjectAdded`); root div `style={buildBoardMoodStyle("playful")}`; ส่ง `enteringObjectId` ให้ `BoardDetailStage`
- `BoardDetailStage`: prop `enteringObjectId?: string | null`; ส่ง `entering={object.objectId === enteringObjectId}` ให้ `BoardEditorObject`
- `BoardEditorObject`: prop `entering?: boolean` → `data-entering={entering ? "true" : undefined}` บน wrapper
- CSS `.our-board-editor-object[data-entering="true"] .our-board-object-content { animation: our-board-object-deal var(--board-mood-duration, 0.42s) var(--board-mood-ease, ease-out) both; }` + keyframes `our-board-object-deal`; reduced-motion block เดิม `.our-board-editor-object .our-board-object-content { animation: none !important; transform: none !important; }` ครอบอัตโนมัติ

## หลักฐาน

- Unit: **475 passed / 47 skipped** (151 passed / 14 skipped files; +2 tests `board-motion.test.ts` + shuffle vars assertions ใน `board-object-preview-style.test.ts`) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/migration/backend/Worker change
- Targeted smoke `smoke-m4-boards-shuffle-mood.mjs` (production build + dev DB `foundation_dev` + dev Worker; owner fixture; log `smoke-m4-boards-shuffle-run1.log`) — **PASS**:
  - ปุ่ม "สับเปลี่ยนการ์ด" 44×44px อยู่ใน `.our-board-canvas-controls`; click → ทุก wrap `data-shuffling="true"`, ปุ่ม disabled; computed animationName `our-board-sheet-shuffle`, duration `0.42s`, easing `ease-out`, delay `0s`/`0.04s` (index 0/1), กลาง animation transform ≠ none; screenshot `boards-smoke-m4-shuffle/01-shuffle-mid.png`; หลัง animation จบ data-shuffling=false, animationName none, ปุ่ม enabled, ตำแหน่งแผ่นใน DOM ไม่เปลี่ยน, ไม่มี request `/sheet-layout` (0 เพิ่ม)
  - สร้างข้อความผ่าน UI (POST 201) → object wrapper `data-entering="true"`, `.our-board-object-content` animationName `our-board-object-deal` duration `0.42s` easing `ease-out`; screenshot `02-object-deal.png`; หลัง ~580ms `data-entering` ถูกล้าง; object ยังอยู่ใน API
  - reduced-motion mobile 390×844 touch: shuffle button 44×44px, tap → `data-shuffling` active แต่ animationName/transform เป็น `none`; สร้างข้อความผ่าน UI → `data-entering="true"` แต่ animationName `none`; no horizontal overflow (`scrollWidth - innerWidth = 0`); screenshot `03-reduced-mobile.png`
  - no page errors; cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox orphans 0, idempotency รอบนี้ 0
- **ยังไม่รัน:** full e2e/integration, axe ของ shuffle/deal-in (smoke ครอบ reduced mobile/no overflow/no errors เท่านั้น), Firefox/Safari/device/real screen reader/perf, production deploy

## ข้อจำกัด / ต่อไป

- **Card Shuffle เป็น decorative one-shot:** ไม่แก้ข้อมูล/ตำแหน่ง/ประวัติ; กดซ้ำระหว่างเล่นไม่ได้ (ปุ่ม disabled); reduced-motion ไม่มี motion
- **Object deal-in:** เฉพาะสร้างผ่าน UI ของผู้ใช้เอง (add-object bar/media panel) หลัง server ยืนยัน; ไม่ animate วัตถุจาก realtime ของ client อื่น, undo/redo restore, หรือ initial load; ระหว่าง 420ms แรกถ้าผู้ใช้ลากวัตถุทันที animation transform อาจทับ drag transform ชั่วคราว (ไม่เปลี่ยนข้อมูล)
- **Mood tokens:** ใช้ `playful` กับ shuffle + deal-in และสอดคล้องกับ Like heart bloom เดิม (420ms); ยังไม่มี motion เพิ่มเติมสำหรับ archive/layer/resize/delete หรือ celebratory/calm/reflective บนบอร์ด; sheet deal-in ตอนโหลด/สร้างบอร์ดยังไม่ทำ
- ยังไม่รัน mobile performance/Firefox/Safari/device/real screen reader/axe ของ motion ใหม่; ไม่มี dependency ใหม่
- **ค้าง:** IT-014C increment 7/production (`ROOM_APP_URL`+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation proof, production Worker deploy/free-tier proof), IT-011 media 2C/consent hold, IT-016 security/CSP, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
