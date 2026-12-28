# ADR-0096 — Motion backlog §15: Polaroid arrival for newly added Memory scenes

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`28f20cd`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §15.4; [ADR-0087](0087-it015-slice6d-b2b2b1-draft-media-upload-ui.md); [ADR-0095](0095-motion-memory-bloom-memories.md)

## การตัดสินใจ

- เมื่อเพิ่มฉากใหม่ใน `MemorySceneManager` (ทั้งอัปโหลดไฟล์ใหม่และเลือกจากคลังสื่อ ซึ่งใช้ `run` → `addScene` เดียวกัน) ฉากใหม่จะปรากฏแบบ **Polaroid arrival**:
  - CSS `@keyframes scene-polaroid-arrive`: opacity 0→1, translateY 12px→-4px→0, rotate -2.4deg→1.2deg→0, scale 0.96→1.01→1; duration 0.6s `cubic-bezier(0.2, 0.8, 0.2, 1)` (ตรงกับ `MOTION_LEVELS.signature` / `MOTION_EASING.out`); transform/opacity only
  - ภายใต้ `prefers-reduced-motion: no-preference`; `reduce` → `animation: none; opacity: 1; transform: none`
- ตรวจจับฉากใหม่ด้วย pure helper `findAddedScene(previous, next)` (`src/features/memories/utils/find-added-scene.ts` + test) — edit/reorder/delete ไม่ trigger arrival
- เนื่องจาก `MemorySceneManager` ถูก remount ตาม key `draft-scenes-{draftRevision}` หลัง `router.refresh()` จึงส่ง arrival ข้าม remount ผ่าน `sessionStorage` marker key `our-roots:memory-scene-arrival:{memoryId}` เก็บ `{sceneId, draftRevision}`:
  - `apply(view, arrivedSceneId)` บันทึก marker เมื่อมีฉากใหม่/ล้างเมื่อไม่มี แล้ว `router.refresh()`
  - hook อ่าน marker ใน lazy initializer เมื่อ `draftRevision` ตรงกัน แล้วล้าง marker ใน effect หลัง mount (ไม่ replay ตอน remount ด้วยสาเหตุอื่น/conflict refresh)
  - `MemorySceneManager` เติม class `memory-scene-polaroid` + `data-scene-arrival="polaroid"` ให้ `<li>` ของฉากนั้น
- รักษา `key` เดิมของ `MemorySceneManager` และ logic conflict refresh เดิม ไม่แก้ API/backend

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**237 passed / 46 skipped**, 74 passed / 14 skipped files; +2 tests), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB ผ่าน:
  - เพิ่มฉากจาก `MediaLibraryPicker` → POST `/draft/scenes` 200 → หน้า refresh/remount → `.memory-scene-polaroid` ตรงกับฉากใหม่, `animationName=scene-polaroid-arrive`, duration `0.6s`, play state `running`
  - intermediate frame (pause 140ms): opacity `0.916`, transform matrix rotate/scale/translateY; หลัง 750ms settled opacity `1` + identity matrix
  - ลบฉากใหม่ผ่าน UI → DELETE 200 → scene count กลับเป็น 1 เดิม, ไม่มี `.memory-scene-polaroid`
  - `prefers-reduced-motion: reduce` → เพิ่มฉากใหม่แล้ว `animationName=none`, opacity `1`, transform `none`
  - ไม่มี page errors
  - rerun regression smoke ของ B3c (draft/scene conflict refresh + mobile/axe) ผ่านทั้งหมด (conflict 409/refresh โหลดค่าล่าสุด, mobile 390 overflow 0, axe WCAG 2.2 AA 0 violations, no page errors)
  - restore fixture memory `draftRevision=14`, scene count 1, title/tags/owner/rateLimit ครบ
- **ไม่ได้รัน e2e/integration รอบนี้ตามกฎ lightweight**; รอบ smoke นี้ทดสอบ path เลือกจากคลังสื่อ (path อัปโหลดจริงใช้ `addScene`/`run` เดียวกันแต่ไม่ได้อัปโหลด R2 ซ้ำเพื่อเลี่ยง orphan object เพิ่ม); ยังไม่มี real-device performance proof

## สถานะ backlog

- §4 “อัปโหลดรูป → Polaroid”: Memories scene add/upload ทำแล้ว (2026-12-26, ADR-0096); Member image upload manager (§15.4) ยังไม่ทำ จึงคง §15.4 เปิดไว้พร้อมหมายเหตุ
- ยังไม่ทำ: Phase Curl/Cover Closing, Fan Spread/Pull-out, Living Stories ambient, Family Tree motion, mascot triggers, emotional triggers, Easter eggs, device performance proof
