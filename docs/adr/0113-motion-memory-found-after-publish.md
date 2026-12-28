# ADR-0113 — Motion backlog M2.3: AtteeMascot memoryFound after successful Memory publish

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `9d9a964`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.2, §15.11 M2.3; [ADR-0111](0111-motion-mascot-pointer-gaze.md), [ADR-0112](0112-motion-mascot-sign-out-goodbye.md), [ADR-0081](0081-it015-slice6c-lifecycle-delete-actions-ui.md) (Memory lifecycle actions UI)

## Decision note — surface ที่เลือก

- **เลือก surface: inline success notice ใน `MemoryLifecycleActions` บนหน้า Memory detail หลัง publish สำเร็จ (server 200) เท่านั้น**
  - Trigger เกิดที่ action site โดยตรง: เมื่อ `requestPublishMemory` สำเร็จ (response ok) hook ตั้ง `noticeMessage = "เผยแพร่ความทรงจำแล้ว"` + `noticeAction = "publish"`; component แสดง `AtteeMascot state="memoryFound"` (photo accessory) ขนาด `sm` ภายใน banner `role="status"` เดิมร่วมกับข้อความ
  - **ไม่เลือก surface “เปิดความทรงจำที่เพิ่งเผยแพร่”:** ต้องมี cross-route marker (sessionStorage) และจะเล่นซ้ำทุกครั้งที่เปิด; รอบนี้เลือก feedback หลัง server ยืนยันตรงจุดที่ publish เพื่อให้ success effect ผูกกับ 200 ชัดเจน ไม่เพิ่ม state ข้ามหน้า และไม่บัง/ไม่กลบเนื้อหา (inline ไม่ใช่ overlay)
  - **ไม่แสดงบน failure/action อื่น:** error หรือ success ของ unpublish/archive/unarchive/delete ไม่แสดง mascot; เมื่อเริ่ม action ใหม่/refresh notice ถูกล้างและ mascot หายไปพร้อม notice
  - Mascot เป็น decorative (`aria-hidden` default เมื่อไม่ส่ง label) โดยมีข้อความ `role="status"` เป็นตัว announcement; reduced motion → mascot static (ไม่ animate) แต่ยังแสดง inline ตามปกติ

## การเปลี่ยนแปลง

- `src/features/memories/utils/memory-found-notice.ts` (+`.test.ts`): `shouldShowMemoryFoundMascot({ noticeMessage, noticeAction })` → true เฉพาะ `noticeMessage !== null && noticeAction === "publish"`; unit tests +2
- `src/features/memories/hooks/use-memory-lifecycle-actions.ts`: เพิ่ม state `noticeAction` (`MemoryLifecycleAction | null`) เคลียร์เมื่อเริ่ม action/confirm/refresh, ตั้งเป็น action ที่สำเร็จพร้อม `noticeMessage`, return `noticeAction`; flow/API เดิมไม่เปลี่ยน
- `src/features/memories/components/memory-lifecycle-actions.tsx`: import `AtteeMascot` + `shouldShowMemoryFoundMascot`; เปลี่ยน success notice จาก `<p>` เป็น `<div role="status" className="flex flex-wrap items-center gap-3 ...">` ที่มี `AtteeMascot size="sm" state="memoryFound" className="shrink-0"` เฉพาะ publish success + ข้อความ `min-w-0 flex-1`; error/confirm/actions เดิมไม่เปลี่ยน
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## Evidence

- Unit: `pnpm test` → **287 passed / 47 skipped** (88 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-mascot-memory-found.mjs`; สร้าง draft memory ชั่วคราวผ่าน API + ลบถาวรผ่าน API หลังจบทุก case, fixture กลับเหลือ 2 memories เดิม):
  - **Desktop 1280×1000 success (real publish, route หน่วง 350ms เพื่อดูช่วง pending):** ระหว่าง pending ไม่มี `memoryFound`/ข้อความสำเร็จ; publish response 200 → mascot ปรากฏใน ~130ms หลัง response; notice text “เผยแพร่ความทรงจำแล้ว”; mascot 69×96 อยู่ในขอบ notice 918×118, photo accessory (`rect[width=66][height=80]`) มีจริง, `aria-hidden="true"`, มี 2 running animations; overflow 0; axe `main` 0; no page errors
  - **Desktop failure 503 (mocked 150ms):** error alert แสดง, ไม่มี mascot, ปุ่ม “เผยแพร่” กลับกดได้, overflow 0; no page errors
  - **Reduced motion desktop (real publish):** mascot `memoryFound` + notice แสดง, computed transform `none`, animations ใน subtree 0, eyes/accessory `animationName: none`; overflow 0; no page errors
  - **Mobile 390×844 touch (real publish):** notice + mascot 69×96 อยู่ในขอบ notice 324×118, overflow 0, axe `main` 0; ตรวจ screenshot (`memory-found-mobile.png`); no page errors
  - ยืนยัน cleanup: หลัง smoke fixture มีเฉพาะ 2 memories เดิม (`ทริปเชียงใหม่` published, `วันเกิดคุณยาย` archived)
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; ไม่มี desktop screenshot; axe scope `main`; ไม่ได้ทดสอบ surface “เปิดความทรงจำที่เพิ่งเผยแพร่” เพราะไม่ได้เลือก; การเปลี่ยน action ต่อเนื่องใน browser (เช่น publish → unpublish) ไม่ได้ทดสอบเพิ่มนอกจาก gating unit test

## สถานะ backlog

- ปิด §15.11 **M2.3 Mascot `memoryFound` after successful publish / first memory moment** (surface: inline notice หลัง publish success); อัปเดต §15.2 ว่า `memoryFound` มี trigger จริงแล้ว (เหลือ `birthday`, `timeCapsule`; `goodbye` ทำแล้ว ADR-0112)
- ถัดไป: **M2.4 Like heart bloom หลัง Like/Unlike 200** → M2.5 verified checkmark rollout → M2.6 MediaImage load-in settle → M2.7 notice micro-motion → M2.8 scene player closing card → M2.9 memory detail scroll reveal → M2.10 seasonal/time variants → M2.11 mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
