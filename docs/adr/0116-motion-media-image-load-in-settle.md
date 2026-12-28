# ADR-0116 — Motion backlog M2.6: MediaImage load-in settle

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `569eaf3`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.11 M2.6; [ADR-0065](0065-r2-real-upload-proof-and-sigv4-header-auth-fix.md), [ADR-0094](0094-motion-ambient-photo-float-memories.md), [ADR-0096](0096-motion-polaroid-scene-arrival.md), [ADR-0098](0098-motion-member-image-polaroid.md)

## Decision note

- **Settle จาก fallback ไป signed image ด้วย opacity/transform เท่านั้น (ไม่มี blur filter):**
  - `MediaImage` คง fallback เดิมไว้ข้างใต้เสมอใน wrapper `.our-media-fallback` (`display: contents`) เพื่อไม่ให้ layout เปลี่ยน; เมื่อมี signed URL และ image แสดง wrapper ถูกทำ `aria-hidden="true"` กัน announce ซ้ำ; เมื่อ URL ไม่มี/failed/broken จะเหลือ fallback ตามเดิม
  - `next/image` (`fill`, `unoptimized`) mount ด้วย class `our-media-image` → `opacity: 0; transform: scale(0.985)`; เมื่อ `onLoad` ทำงาน หลัง 2 rAF ตั้ง `settledUrl` → เพิ่ม `our-media-image--settled` (`opacity: 1; transform: none`) ทำให้ CSS transition `420ms cubic-bezier(0.2, 0.8, 0.2, 1)` ทั้ง opacity และ transform ทำงาน; ไม่มี `filter: blur(...)`; `onError` ตั้ง `brokenUrl` → ถอด image ออกเหลือ fallback; URL เปลี่ยน → class pending ใหม่โดยอัตโนมัติ
  - **Reduced motion:** CSS `.our-media-image { opacity: 1; transform: none; transition: none; }` ใน `prefers-reduced-motion: reduce` (global reduced rule ทำให้ computed duration `1e-05s`); image ปรากฏนิ่ง ไม่มี transition event; `onError`/fallback logic เดิม
  - ครอบทุก consumer ของ `MediaImage` (Memories covers/scenes/player/forms, Members avatars/managers, Tree portraits, Media library/picker) โดยไม่ต้องแก้ caller; ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/features/media/components/media-image.tsx`:
  - เพิ่ม state `settledUrl`, `handleLoad` (double `requestAnimationFrame` → `setSettledUrl(url)`), class `our-media-image`/`our-media-image--settled`; คง fallback ใน `<span className="our-media-fallback" data-media-fallback="true" aria-hidden={showImage ? "true" : undefined}>`; `onError` behavior เดิม
  - ลบ logic เดิมที่ return Image เดี่ยวหรือ fallback เดี่ยวออก; เพิ่ม import `joinClassNames`
- `src/features/media/components/media-image.test.ts` (+2 tests): source/CSS wiring (fallback mounted, aria-hidden, onLoad/onError, settle class, double rAF; CSS opacity/transform only, no blur, reduced static)
- `src/app/globals.css`: `.our-media-fallback { display: contents }`, `.our-media-image` (opacity 0 + scale .985 + transition 420ms), `.our-media-image--settled` (identity), reduced-motion override; ไม่มี blur
- Docs: ADR-0116 + STATUS/PROGRESS/work-plan/roadmap/README/INDEX/implementation-tasks/motion-requirements/shared-code-registry/it-015/member spec

## Evidence

- Unit: `pnpm test` → **293 passed / 47 skipped** (91 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-media-image-settle.mjs`; mock `/media/{id}/access` → same-origin mock SVG URL, image route หน่วงเวลาเพื่อดู pending/settle; สร้าง published memory ชั่วคราวสำหรับ Memories cover และลบถาวรหลังจบ):
  - **Desktop 1280×1000 Members list avatar (สมปอง):** pending `opacity: 0`, `transform: matrix(0.985, 0, 0, 0.985, 0, 0)`, `filter: none`, `transitionDuration: 0.42s, 0.42s`, fallback `aria-hidden="true"` + visible, layout `54×54`; settled `opacity: 1`, `transform: none`, `naturalWidth: 320`, layout `54×54` เท่าเดิม; events: transitionrun opacity / transitionstart transform (elapsed 0), transitionend transform elapsed **420ms**; overflow 0; no page errors
  - **Desktop Tree group root card portrait (สมปอง):** pending scale .985, `filter: none`, fallback visible/aria-hidden, layout `142×141`; settled opacity 1/transform none/naturalWidth 320, layout `142×141` เท่าเดิม; transitionend transform **420ms**; overflow 0; no page errors
  - **Desktop Memories list card cover (temporary published memory, cover media):** pending scale .985, fallback visible/aria-hidden, layout `307×229`; settled opacity 1/transform none/naturalWidth 320, layout `307×229` เท่าเดิม; transitionend transform **420ms**; overflow 0; no page errors; ลบ memory ทดสอบผ่าน API แล้ว (image requests 3 ครั้ง)
  - **Reduced motion desktop Members list:** pending `opacity: 1`, `transform: none`, `transitionDuration: 1e-05s`, fallback aria-hidden/visible; settled opacity 1/transform none; `window.__mediaEvents = []` (ไม่มี transition); overflow 0; no page errors
  - **Mobile 390×844 touch Members list:** pending opacity 0/scale .985, settled opacity 1/transform none, transitionend transform 420ms; overflow 0; ตรวจ screenshot (`media-image-settle-mobile.png`) — รูป avatar ของสมปองแสดงผลในกรอบกลมถูกต้อง; no page errors
  - Cleanup: fixture memories กลับเหลือ 2 รายการ (`ทริปเชียงใหม่` published, `วันเกิดคุณยาย` archived)
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; browser smoke ใช้ mocked signed access URL + mock SVG image ไม่ได้พิสูจน์ R2 load จริงรอบนี้ (R2/SigV4 proof เดิม ADR-0065), ไม่ได้รัน axe, ไม่มี desktop screenshot, broken image `onError` fallback, memory detail scene player/grid (ใช้ component เดียวกัน; ทดสอบ list cover), URL change/media swap, วัด decode/performance จริง; reduced motion ทดสอบเฉพาะ Members list

## สถานะ backlog

- ปิด §15.11 **M2.6 MediaImage load-in settle** (ใช้กับ Memories/Members/Tree ผ่าน `MediaImage` เดิม; no blur; reduced static; layout ไม่เปลี่ยน)
- ถัดไป: **M2.7 Notice enter/leave micro-motion** → M2.8 Scene player closing card → M2.9 Memory detail scroll reveal → M2.10 Seasonal/time mascot variants → M2.11 Mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
