# ADR-0117 — Motion backlog M2.7: Notice enter/leave micro-motion

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `a19899f`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](motion-requirements.md) §15.11 M2.7; [ADR-0115](0115-motion-verified-checkmark-rollout.md), [ADR-0116](0116-motion-media-image-load-in-settle.md)

## Decision note

- **CSS-only micro-motion สำหรับ notice (`role="status"` / `role="alert"`):** เพิ่ม class `.our-notice-reveal` + `@keyframes our-notice-in` ใน `globals.css` — fade `opacity 0→1` + slide `translateY(-6px → 0)` 220ms `cubic-bezier(0.2, 0.8, 0.2, 1)`, เฉพาะ `@media (prefers-reduced-motion: no-preference)`; transform/opacity เท่านั้น ไม่มี layout shift/blur
- **ไม่หน่วงการอ่าน/aria-live:** เป็น CSS animation ล้วน ไม่มี JS timer/delay/`display:none`/การรอ animation ก่อน mount — ข้อความถูก mount ใน DOM ทันทีที่ state เปลี่ยน (screen reader/aria-live อ่านได้ทันที) และผู้ใช้เห็น fade/slide เบา ๆ; `animation-fill-mode: both` คงสถานะจบ (opacity 1, identity transform)
- **Reduced motion:** `@media (prefers-reduced-motion: reduce) .our-notice-reveal { animation: none; opacity: 1; transform: none; }` — notice แสดงนิ่งทันที ไม่มี animation events
- **Rollout กับ notice ที่มีอยู่:** เพิ่ม class ให้ conditional status/error banner ที่มีอยู่ (ไม่แก้ข้อความ/role/aria-live/โครงสร้าง DOM) — shared `VerifiedNotice` (ครบทุก verified success notice), Memories (lifecycle, scene manager, explorer/like, like control, draft metadata, create, tag actions), Members (profile form, image manager, relationship/generation/custody/sibling managers), Tree root setter, Auth error summary/sign-out error, Media library picker/explorer error; ไม่แตะ field-level inline validation errors, persistent live-region counters/skeletons (ไม่ใช่ notice ที่ enter/leave)

## การเปลี่ยนแปลง

- `src/app/globals.css`: `@keyframes our-notice-in`, `.our-notice-reveal` under motion-safe + reduced override
- `src/components/motion/verified-notice.tsx`: เพิ่ม `our-notice-reveal` ใน root class (ทุก VerifiedNotice ได้ fade/slide นอกเหนือจาก checkmark)
- เพิ่ม `our-notice-reveal` ใน `className` ของ notice เดิม:
  - `src/features/memories/components/{memory-lifecycle-actions,memory-scene-manager,memories-explorer,memory-like-control,memory-draft-metadata-form,memory-create-form,memory-tag-actions}.tsx`
  - `src/features/members/components/{member-profile-form,member-image-manager,member-relationship-manager,member-generation-manager,member-custody-manager,member-sibling-order-manager}.tsx`
  - `src/features/tree/components/tree-root-setter.tsx`
  - `src/features/auth/components/{auth-error-summary,sign-out-button}.tsx`
  - `src/features/media/components/{media-library-picker,media-library-explorer}.tsx`
- `src/components/motion/notice-reveal.test.ts` (+2 tests): CSS keyframes/motion-safe/reduced rules + consumer wiring + no blur/display:none/animation-delay
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## Evidence

- Unit: `pnpm test` → **295 passed / 47 skipped** (92 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-notice-reveal.mjs`; ใช้ published memory เดิม `ทริปเชียงใหม่` กับ mocked 503 like error — ไม่เปลี่ยน like state; temp draft memory สำหรับ status notice และลบถาวรหลังจบ):
  - **Desktop 1280×1000 alert (`MemoriesExplorer` like error):** notice `p[role=alert].our-notice-reveal` ปรากฏทันทีพร้อมข้อความ “ดำเนินการถูกใจไม่สำเร็จ: ทดสอบ notice ถูกใจไม่สำเร็จ”; computed `animationName: our-notice-in`, duration `0.22s`; rAF trace เห็น fade/slide frames เช่น `opacity 0.30 / translateY(-4.17px)` → `0.83 / -1.02px` → จบ `opacity 1 / identity`; `animationstart`/`animationend` elapsed **220ms**; ข้อความ присутใน DOM ระหว่าง animation (mid frame มี text ครบ); overflow 0; no page errors
  - **Desktop status (`VerifiedNotice` หลัง draft save):** notice `div[role=status].our-notice-reveal` (`aria-live=polite`) “บันทึกข้อมูลฉบับร่างแล้ว”; มีทั้ง `our-notice-in` CSS animation และ checkmark animation เดิม; trace fade/slide + animationend 220ms; หลังจบ opacity 1/identity; overflow 0; cleanup draft ผ่าน API; no page errors
  - **Reduced motion desktop (alert):** `animationName: none`, `getAnimations() 0`, opacity 1/transform none, `window.__noticeEvents=[]`, trace ทุก frame static; ข้อความแสดงทันที; overflow 0; no page errors
  - **Mobile 390×844 touch (alert):** fade/slide frames + animationend 220ms + ข้อความระหว่าง animation; notice อยู่ใน viewport (left/right ภายใน 390), overflow 0; screenshot (`notice-motion-mobile.png`) แสดงข้อความ error สีแดงในหน้า Memories; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; browser smoke ครอบ 2 representative notices (alert จาก like error, status จาก VerifiedNotice) + unit source ครอบ consumer อื่น; ไม่ได้ทดสอบทุก notice ที่ patch ใน browser; field-level errors/persistent live-region/skeletons ไม่ได้ animate; ไม่มี desktop screenshot; reduced ทดสอบเฉพาะ alert; ไม่ได้ตรวจ performance/visual regression เต็มรูปแบบ

## สถานะ backlog

- ปิด §15.11 **M2.7 Notice enter/leave micro-motion**
- ถัดไป: **M2.8 Scene player closing card** → M2.9 Memory detail scroll reveal → M2.10 Seasonal/time mascot variants → M2.11 Mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
