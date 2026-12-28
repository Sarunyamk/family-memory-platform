# ADR-0115 — Motion backlog M2.5: Verified checkmark rollout

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `26e224f`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §15.11 M2.5; [ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md) (TreeSavedNotice), [ADR-0081](0081-it015-slice6c-lifecycle-delete-actions-ui.md), [ADR-0066](0066-member-management-ui-create-and-edit-profile.md), [ADR-0114](0114-motion-like-heart-bloom.md)

## Decision note

- **Extract shared `VerifiedNotice`** (`src/components/motion/verified-notice.tsx`) จาก pattern ของ `TreeSavedNotice`: `role="status"` + `aria-live="polite"`, `motion.svg` spring scale/opacity + `motion.path` วาดเส้น (`pathLength 0→1`, duration `MOTION_DURATIONS.check`, delay 0.08s); reduced motion = `initial={false}`/duration 0 (เครื่องหมายปรากฏนิ่ง); `TreeSavedNotice` กลายเป็น wrapper บาง ๆ เรียก `VerifiedNotice` (API/ข้อความ/สไตล์เดิม)
- **Rollout เฉพาะหลัง server ยืนยัน (ควบคู่ notice ข้อความเดิม):**
  1. **Memory draft save:** `MemoryDraftMetadataForm` ใช้ `VerifiedNotice` กับ notice เดิม `draftEditSaved` (“บันทึกข้อมูลฉบับร่างแล้ว”) หลัง `requestUpdateMemoryDraft` สำเร็จ; pending/error ไม่มี notice/checkmark
  2. **Scene upload/add complete:** `MemorySceneManager` ใช้ `VerifiedNotice` เมื่อ `noticeVerified` (ตั้ง true เฉพาะ `run()` สำเร็จ = add/upload→addScene/reorder/save text/delete) กับข้อความเดิม `sceneSavedNotice` (“บันทึกฉากแล้ว”); `cancelUpload` ตั้ง false → แสดง plain `role=status` เดิม (“ยกเลิกการอัปโหลดแล้ว”) ไม่มี checkmark
  3. **Member profile save:** `MemberProfileForm` edit สำเร็จ navigate ไปโปรไฟล์พร้อม `?profileSaved=1`; create flow สำเร็จ navigate พร้อม `?profileCreated=1`; profile page แสดง `VerifiedNotice` ข้อความใหม่ `profileSavedNotice` (“บันทึกโปรไฟล์สมาชิกแล้ว”) / `profileCreatedNotice` (“สร้างโปรไฟล์สมาชิกแล้ว”) — เดิมไม่มี persistent notice เพราะ navigate ทันที; เพิ่ม `MemberImageManager` ใช้ `VerifiedNotice` กับ `manager.message` เดิม (บันทึกรูป/ใช้รูปจากคลัง/ลบรูปสำเร็จ)
- **ไม่วาดก่อน 200:** ทุกจุดแสดง notice/checkmark เฉพาะหลัง response ok; pending และ error ไม่มี checkmark; reduced motion static; ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/components/motion/verified-notice.tsx` (+`.test.ts`): shared `VerifiedNotice({message, className})` — checkmark circle/path เดิม, `min-w-0` span ข้อความ; unit tests +2 (source/CSS wiring + coverage ใน 4 flow components)
- `src/features/tree/components/tree-saved-notice.tsx`: refactor เป็น `<VerifiedNotice message={message} />` (พฤติกรรม/คลาสเดิม)
- `src/features/memories/components/memory-draft-metadata-form.tsx`: success notice เดิมใช้ `<VerifiedNotice message=... className="rounded-xl border border-success/40 bg-success-soft/60 px-3 py-2.5" />`
- `src/features/memories/hooks/use-memory-scene-manager.ts` + `src/features/memories/components/memory-scene-manager.tsx`: state `noticeVerified`, reset ครบทุกจุดเริ่ม/ยกเลิก/refresh, return + render VerifiedNotice vs plain status
- `src/features/members/constants/member-management-content.ts`: `profileCreatedNotice`, `profileSavedNotice`; `src/features/members/hooks/use-member-profile-form.ts`: navigate query `?profileCreated=1` / `?profileSaved=1`; `src/app/families/[familyId]/members/[memberId]/page.tsx`: รับ `searchParams` + แสดง `VerifiedNotice`; `src/features/members/components/member-image-manager.tsx`: `manager.message` ใช้ `VerifiedNotice` (ข้อความ/คลาสเดิม)

## Evidence

- Unit: `pnpm test` → **291 passed / 47 skipped** (90 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-verified-checkmark.mjs`; สร้าง draft memory ชั่วคราวและลบทุก case; fixture memories กลับเหลือ 2 รายการ):
  - **Desktop 1280×1000 memory draft:** PATCH `/draft` หน่วง 300ms — ระหว่าง pending ปุ่ม “กำลังบันทึก...”, ยังไม่มี response/role=status; 200 → notice `DIV role=status aria-live=polite` ข้อความ “บันทึกข้อมูลฉบับร่างแล้ว”, มี `svg`/`circle`/`path`, animation recorder (25ms) เห็น checkmark animate; **scene add via picker:** POST `/draft/scenes` หน่วง 250ms → 200 → notice “บันทึกฉากแล้ว” พร้อม `svg`/`circle`/`path` + animation seen; overflow 0; axe `main` 0; no page errors
  - **Desktop 1280×1000 member profile save:** PATCH member หน่วง 220ms → navigate `/members/4fbef469…?profileSaved=1`; notice “บันทึกโปรไฟล์สมาชิกแล้ว” (`role=status`, `aria-live=polite`, `svg`/`circle`/`path`, animation seen); API occupation อัปเดตเป็นค่าทดสอบ; restore ผ่าน UI edit ครั้งที่สอง → occupation `null`; PATCH ทั้งหมด 2 ครั้ง; overflow 0; axe `main` 0; no page errors
  - **Reduced motion desktop:** draft save + scene add แสดง notice/`svg`/`path` ครบ แต่ `svgAnimations: 0`, `svgTransform: none`, animation recorder ไม่ถูกตั้งเลย; overflow 0; no page errors
  - **Mobile 390×844 touch:** draft save notice “บันทึกข้อมูลฉบับร่างแล้ว” มี `svg`/`path`, animation seen; notice อยู่ภายใน section (left 33/right 357 ใน section 16–374), overflow 0, axe `main` 0; ตรวจ screenshot (`verified-notice-mobile.png`) — เห็นเครื่องหมายถูกในกรอบเขียว; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; scene upload/upload+add flow ใน browser รอบนี้ (library add ครอบ `run()` success path เดียวกัน; uploadAndAdd จบที่ `addScene`), upload-cancel plain notice; `?profileCreated=1` notice (ทดสอบเฉพาะ edit save); reduced motion กับ member profile save; tree root save smoke regression ไม่ได้รันซ้ำ (TreeSavedNotice เป็น wrapper ของ VerifiedNotice เดิม; unit source test ตรวจ); desktop screenshot; axe scope `main`; fixture member `profileRevision` เพิ่มขึ้นจากการแก้/คืน 2 ครั้ง (เนื้อหากลับเป็น `occupation: null` เหมือนเดิม)

## สถานะ backlog

- ปิด §15.11 **M2.5 Verified checkmark rollout** และอัปเดต §4 “บันทึกสำเร็จ → Checkmark ถูกวาด” เป็น shared `VerifiedNotice` ครอบ tree root + memory draft/scene + member profile save
- ถัดไป: **M2.6 MediaImage load-in settle** → M2.7 notice enter/leave micro-motion → M2.8 scene player closing card → M2.9 memory detail scroll reveal → M2.10 seasonal/time variants → M2.11 mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
