# ADR-0114 — Motion backlog M2.4: Like heart bloom after confirmed Like/Unlike

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `d373d76`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §15.11 M2.4; [ADR-0080](0080-it015-slice6b-memory-detail-ui.md), [ADR-0079](0079-it015-slice6a-memories-list-ui.md), [ADR-0113](0113-motion-memory-found-after-publish.md)

## Decision note

- **Success effect หลัง server ยืนยันเท่านั้น:** สร้าง `MemoryLikeBloom` (`nonce`, `liked`) และ advance nonce ด้วย `nextMemoryLikeBloom(previous, liked)` **หลัง** `requestSetMemoryLike` คืน ok (200) เท่านั้น; ระหว่าง pending ไม่เปลี่ยน nonce/ไม่เริ่ม animation และถ้า request ล้มเหลว nonce เดิม+ไม่ replay
- **ใช้ร่วมกันทั้ง Memories list + detail:** เพิ่ม shared `MemoryLikeChip` (FilterChip + heart icon + spark elements) ใช้ใน `MemoryCard` และ `MemoryLikeControl`; label/pending/`aria-pressed`/ตัวเลขจาก server คงเดิม (pending list = “กำลังบันทึก...”, detail = “กำลังบันทึก... N”)
- **Heart bloom:** heart SVG เปลี่ยนสีตาม liked/unliked; เมื่อ nonce ใหม่ heart inner span ถูก key remount (focus ยังอยู่ที่ปุ่ม) → CSS `our-like-heart-beat` scale 1→1.32→0.92→1 420ms; กรณี Like สำเร็จเพิ่ม 3 จุด spark burst (`our-like-spark-burst` 480ms translate/opacity ตาม CSS vars); Unlike สำเร็จมีเฉพาะ heart beat ไม่มี spark burst
- **Reduced motion:** อยู่ใน `@media (prefers-reduced-motion: no-preference)` เท่านั้น; reduced → `animation: none !important` และซ่อน spark (`display: none`) แต่สถานะ pressed/สีหัวใจ/ตัวเลขยังอัปเดตทันที
- **List state:** เก็บ bloom ต่อ `memoryId` ใน `useMemoriesExplorer` และล้างเมื่อเปลี่ยน filter/reload; error ไม่แตะ bloom เดิม/no replay; detail เก็บ bloom ใน `useMemoryLikeControl`
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/features/memories/utils/memory-like-bloom.ts` (+`.test.ts`): type `MemoryLikeBloom`, `nextMemoryLikeBloom`; unit tests +2
- `src/features/memories/components/memory-like-chip.tsx`: shared `MemoryLikeChip` — FilterChip + keyed bloom wrapper (`data-like-bloom="idle"|"liked"|"unliked"`, `data-like-bloom-nonce`, `our-like-bloom--active`) + heart SVG + 3 `our-like-spark` + label; `data-like-state` บน inner wrapper
- `src/features/memories/hooks/use-memory-like-control.ts`: state `bloom`, advance หลัง success, return `bloom`; `src/features/memories/hooks/use-memories-explorer.ts`: `likeBloomByMemoryId` record, advance ต่อ memory หลัง success, clear ตอนเริ่ม filter/reload, return map
- `src/features/memories/components/{memory-card,memories-explorer,memory-like-control}.tsx`: ใช้ `MemoryLikeChip` + ส่ง bloom prop/state
- `src/app/globals.css`: `.our-like-bloom`, `.our-like-heart`, `.our-like-spark*` + `@keyframes our-like-heart-beat`, `@keyframes our-like-spark-burst` + reduced-motion overrides

## Evidence

- Unit: `pnpm test` → **289 passed / 47 skipped** (89 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-like-heart-bloom.mjs`; สร้าง published memory ชั่วคราวผ่าน API + ลบถาวรทุก case, fixture กลับเหลือ 2 memories เดิม):
  - **Desktop 1280×1000 list:** initial pressed false “ถูกใจ 0”, nonce 0/idle; click (route หน่วง 350ms) → ระหว่าง pending “กำลังบันทึก...”, nonce 0, ไม่มี active bloom, ยังไม่มี response; PUT 200 → “ถูกใจแล้ว 1”, nonce 1, `data-like-bloom="liked"`, heart `our-like-heart-beat`, 3 sparks `our-like-spark-burst`, bloom animations 4, heart color เป็น accent; wait 550ms แล้ว unlike (delay 220ms) → pending nonce ยัง 1; DELETE 200 → “ถูกใจ 0”, nonce 2, `"unliked"`, heart beat, sparks `none`, bloom animations 1; error 503 → alert “ดำเนินการถูกใจไม่สำเร็จ: ทดสอบถูกใจไม่สำเร็จ”, nonce ยัง 2, bloom animations 0, pressed/count ไม่เปลี่ยน; overflow 0; axe `main` 0; no page errors
  - **Desktop 1280×1000 detail:** pending “กำลังบันทึก... 0” nonce 0; PUT 200 → “ถูกใจแล้ว 1”, nonce 1, liked bloom + 3 sparks, ชื่อผู้ถูกใจ `tmp_tree_ui_owner_my1ly9ig` แสดง; DELETE 200 → “ถูกใจ 0”, nonce 2, unliked bloom, กลับเป็น “ยังไม่มีใครถูกใจ”; overflow 0; axe `main` 0; no page errors
  - **Reduced motion desktop detail:** PUT 200 → pressed true/“ถูกใจแล้ว 1”, nonce 1, `liked`, heartAnimation `none`, sparkAnimations `none`, sparkDisplay `none`, bloom animations 0; overflow 0; no page errors
  - **Mobile 390×844 touch list:** Like 200 → “ถูกใจแล้ว 1”, nonce 1, liked, heart beat + sparks; overflow 0; axe `main` 0; ตรวจ screenshot (`like-bloom-mobile.png`) — หัวใจ+ข้อความในปุ่มแสดงผลถูกต้อง; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; desktop screenshot; reduced-motion list; unlike failure; filter/reload clearing bloom ใน browser; keyboard focus preservation ระหว่าง remount heart (key อยู่ที่ inner span ไม่ใช่ปุ่ม) ไม่ได้ทดสอบตรง; axe scope `main`

## สถานะ backlog

- ปิด §15.11 **M2.4 Like heart bloom** และอัปเดต §4 “กด Like → หัวใจกระจายออกมา” เป็น Implemented สำหรับ Memories (Boards/M4 ยัง Planned)
- ถัดไป: **M2.5 Verified checkmark rollout** (memory draft save, scene upload/add, member profile save) → M2.6 MediaImage load-in settle → M2.7 notice enter/leave micro-motion → M2.8 scene player closing card → M2.9 memory detail scroll reveal → M2.10 seasonal/time variants → M2.11 mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
