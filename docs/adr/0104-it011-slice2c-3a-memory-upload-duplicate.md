# ADR-0104 — IT-011 Slice 2C-3a: Memory draft duplicate uploads + scene manager state continuity

วันที่: 2026-12-27 (เริ่มดำเนินการ 2026-12-26 local)
สถานะ: implemented + local checks + targeted browser/integration smoke — รอตรวจ/อนุมัติ commit; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [it-011 spec](../../.scratch/it-011/spec.md), [it-015 spec](../../.scratch/it-015/spec.md), [work-plan](../work-plan.md), [media](../media.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [ADR-0064](0064-it011-slice2b-duplicate-detection-and-choice.md)

## การตัดสินใจ

- **ขยาย exact-byte duplicate detection ให้ image uploads ของ Memory draft** (`memory_cover`, `memory_scene_image`) นอกเหนือจาก member profile uploads เดิม:
  - `src/server/media/media-duplicate-policy.ts`: กฎกลาง `supportsDuplicateImageCheck`, `isDuplicateCandidateForUpload`, `duplicateCandidatePurposesForUpload`
    - candidate ต้องเป็น `image`, `ready`, `visible`, `consentHold=false`, hash ตรงกัน และใช้กับ target ได้จริง:
      - Family library profile media (`profile_portrait`/`profile_card_image`) ใช้ได้กับ Memory cover/scene
      - media จาก `memory_draft` ของ memory เดียวกันเท่านั้น และ purpose ต้องตรงตาม target role (`memory_scene_image` สำหรับ scene, `memory_cover`/`memory_scene_image` สำหรับ cover)
      - memory อื่น, hidden/held, video และ non-memory/non-profile source ไม่ถูกเสนอ
    - exact SHA-256 เท่านั้น; recompressed/edited images ไม่ match; สูงสุด 5 candidates
  - `src/server/media/media-uploads.ts`: `findMediaDuplicateCandidates` ใช้ policy กลาง; `chooseMediaUploadDuplicate` รองรับ memory draft, `use_existing` ตรวจ candidate/hash/สิทธิ์ซ้ำตาม target, `upload_new` complete ต่อโดย skip duplicate check; replay guards ใช้ `isDuplicateCandidateForUpload` กับ target upload แทน profile-only; `assertMediaUploadCompleteReplayAccess` รับ `authorizeContext` และ complete route ส่ง `authorizeMediaUploadContext` (ตรวจสิทธิ์ context ปัจจุบันตอน replay)
  - ไม่เพิ่ม route/schema/migration/dependency ใหม่
- **UI `MemorySceneManager` + `useMemorySceneManager`:**
  - เมื่อ complete คืน `duplicate_choice_required` แสดง panel `พบไฟล์นี้ในคลังแล้ว` พร้อม candidate thumbnail/ชื่อ/วันที่ และปุ่ม `ใช้ไฟล์เดิม` / `อัปโหลดเป็นไฟล์ใหม่` / `ยกเลิก`; รองรับ `duplicateBusy`, cancel upload (DELETE), error/cancel flow; success หลัง server 200 เท่านั้น
  - `MediaUploadAuthorizationData.purpose` แก้ type เป็น `MediaPurpose` (รองรับ memory purpose)
  - **State continuity fix:** นำ `key={draft-scenes-${draftRevision}}` ออกจาก `MemorySceneManager` ในหน้า detail และให้ hook รับ snapshot ใหม่จาก server เมื่อ `initialDraftRevision` มากกว่า local revision เฉพาะตอนไม่มี pending upload/duplicate; ป้องกัน `router.refresh()` remount ระหว่างอัปโหลด/มี duplicate prompt แล้ว state หาย (พบระหว่าง browser smoke)

## Evidence

- Unit: `src/server/media/media-duplicate-policy.test.ts` (+4 tests: profile/memory support, Family library reuse, same-memory matching/other-memory rejection, hidden/consent/failed/video exclusion); `pnpm test` → **252 passed / 47 skipped** (79 passed / 14 skipped files)
- Migration-free checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Integration (targeted): `RUN_DB_TESTS=1 pnpm exec vitest run src/server/media/media-duplicate.integration.test.ts` ผ่าน **4 passed / 4** (~451s บน `foundation_dev`): profile duplicate/choice/replay + memory case (Family library offered, same memory offered + use_existing resolves, other memory not offered, hidden not offered)
- Targeted browser smoke (production build + dev DB):
  - `smoke-memory-duplicate-ui.mjs`: real R2 upload fixture image → duplicate prompt → `ใช้ไฟล์เดิม` → scene added ด้วย media เดิม, media count ไม่เปลี่ยน; real upload ซ้ำ → `ยกเลิก` → DELETE 204, scenes ไม่เปลี่ยน; mocked `upload_new` → scene ที่ 2 ถูกเพิ่ม; duplicate panel mobile 390 overflow 0; no page errors; cleanup memory 204
  - `smoke-it015-closure.mjs`: Memories list desktop/mobile axe 0 + overflow 0; published detail desktop/mobile axe 0 + overflow 0; temp draft: picker add 2 scenes, player forward/backward class, reorder, delete, per-scene axe 0, mobile axe 0 + overflow 0; cleanup 204; no page errors
  - Existing smokes rerun: `smoke-slice6d-b3c-conflict-mobile-axe.mjs` (conflict refresh + mobile/desktop axe 0), `smoke-slice6d-b3b-tag-actions.mjs` (self-untag/consent/blocked retag 422), `smoke-slice6d-b2b1-scenes.mjs` (scene text save/restore), `smoke-motion-player-transition.mjs` (forward/backward animation + reduced motion); edge API: unauth 401, other member 404, archived 404 generic
- **ไม่ได้รัน:** full e2e/integration/axe ทุกหน้า/device, Firefox/Safari/200% zoom, real HEIC/iPhone, video upload/player transition (image multi-scene transition verified), persistent real-R2 `upload_new` in browser (server path verified with in-memory storage integration + mocked UI `upload_new`), Board/Capsule duplicate/audience (later phase)

## สถานะ backlog

- ปิด IT-011 Slice 2C-3a เฉพาะ Memories (duplicate/audience context ตาม policy ข้างต้น)
- ยังค้าง: consent-hold workflow/UI, reference cleanup/orphan retention/bytes, duplicate/audience ต่อ Board/Capsule, full proofs — ตาม [work-plan](../work-plan.md)
