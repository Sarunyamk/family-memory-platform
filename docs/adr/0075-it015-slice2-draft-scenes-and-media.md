# ADR-0075 — IT-015 Slice 2: draft scenes, bounded media reuse, and memory draft media uploads

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`58b0f1c`) — implemented + local checks; migration apply dev DB เท่านั้น (production/proof ยังไม่ deploy); เพิ่ม schema/migration + API routes ใหม่
เกี่ยวข้อง: [ADR-0074](0074-it015-memories-foundation-and-draft-metadata-api.md), [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [media.md](../media.md), [stories.md](../stories.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §3, [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- หลัง Slice 1 (ADR-0074) มี Memory draft container/metadata API แต่ยังไม่มี scenes, media caps, MediaReference, upload context `memory_draft` หรือ media access restriction
- ข้อตกลง:")
  - หนึ่งรูปหรือหนึ่งคลิปต่อฉาก + ข้อความประกอบ optional; รวม ≤20 รูป + ≤2 คลิป (คลิปละ ≤10 นาที = 600 วินาที); ไม่มีฉากข้อความล้วน; ไม่ crop/trim/narration
  - draft เก็บสื่อ/ฉากไม่ครบได้ แต่ publish ต้องมีอย่างน้อย 1 ฉากและสื่อพร้อม/มีสิทธิ์ (publish เป็น slice ถัดไป)
  - reuse Media ต้องตรวจสิทธิ์/ผู้ชมต้นทาง/consent/readiness ปัจจุบัน; ผู้ชมปลายทางต้องไม่เกินต้นทาง; draft memory media ต้องไม่หลุดผ่านคลัง/access URL ให้คนนอกสิทธิ์
  - draft revision ต้องกัน conflict; scene ops เป็น atomic ใน transaction + audit
- ยังไม่มี `MemoryScene`, route scenes/media uploads, `authorizeMediaUploadContext` สำหรับ memory draft, หรือ media access guard สำหรับ memory draft media

## การตัดสินใจ (Slice 2 scope)

1. **Schema + migration `20261225050000_it015_memory_scenes`:**
   - `MemoryScene`: id uuid, memoryId FK `memory` cascade, position Int ≥0, mediaId FK `media` Restrict, text? (trimmed non-empty ≤500), timestamps; indexes `(memoryId, position)` และ `(mediaId)`; CHECK `memory_scene_position_check`, `memory_scene_text_check`
   - `Memory.scenes` relation + `Media.draftScenes` relation; **ไม่มี unique `(memoryId, position)`** เพราะ reorder/insert อัปเดตตำแหน่งทีละแถวใน transaction; service รับประกันลำดับ 0..n-1 ต่อเนื่อง
   - Apply กับ dev DB `foundation_dev` แล้ว (`prisma migrate deploy`); production/proof ยังไม่ deploy
2. **Domain/schema (`memories.ts` constants, `memory.ts` schemas):**
   - `MEMORY_LIMITS` เพิ่ม `sceneTextMaxLength=500`, `scenesMax=22`, `imageScenesMax=20`, `videoScenesMax=2`, `videoMaxDurationSeconds=600` (ค่า scene limits เป็น provisional)
   - `MEMORY_AUDIT_ACTIONS` เพิ่ม `memory_scene_add`, `memory_scene_update`, `memory_scene_delete`, `memory_scene_reorder`
   - `addMemorySceneInputSchema`: `{ mediaId?, uploadId?, text?, position?, expectedDraftRevision }` strict; ต้องมี `mediaId` หรือ `uploadId` อย่างใดอย่างหนึ่งเท่านั้น (เพิ่ม `expectedDraftRevision` เพื่อ concurrency guard)
   - `updateMemorySceneInputSchema`: `{ mediaId?, text?, position?, expectedDraftRevision }` strict + ต้องมีอย่างน้อย 1 scene field
   - `deleteMemorySceneInputSchema`: `{ expectedDraftRevision }`; `reorderMemoryScenesInputSchema`: `{ orderedSceneIds (unique uuid 1..22), expectedDraftRevision }`
   - `memoryDraftMediaUploadInputSchema`: `{ purpose: memory_cover|memory_scene_image|memory_scene_video, declaredByteSize?, declaredMimeType?, consentAttestation?, aiGenerated?, sourceMetadata? }` strict
   - `MemoryView` เพิ่ม `scenes: MemorySceneView[]` (`sceneId`, `position`, `mediaId`, `mediaType: image|video`, `text`), เรียงตาม position
3. **Media eligibility (`memory-media-eligibility.ts`):**
   - `assertMemoryMediaEligible({ familyId, memoryId, mediaId, role: cover|scene })` ยอมรับเฉพาะ:
     - Family library source: upload `contextType=member`, purpose `profile_portrait`/`profile_card_image`, media type image, status ready, visible, ไม่ consentHold (bounded reuse ตาม ADR-0033)
     - Same-memory draft source: upload `contextType=memory_draft`, `contextId=memoryId`, purpose ตรง role (`memory_scene_image/video` สำหรับ scene; cover รับ `memory_cover`/`memory_scene_image`/`memory_scene_video`) และ purpose ตรงกับ Media
   - ปฏิเสธ: ไม่พบ/ต่าง Family (`INVALID_MEDIA`), hidden (`MEDIA_HIDDEN`), consentHold (`MEDIA_CONSENT_HOLD`), failed (`MEDIA_NOT_READY`), source นอกเหนือ (`INVALID_MEDIA_SOURCE`), วิดีโอ >600 วินาที (`VIDEO_TOO_LONG`); draft รับ media processing ได้ (ยังไม่บังคับ ready จนถึง publish)
   - ใช้ทั้ง cover (`updateMemoryDraft`/`createMemoryDraft`) และ scenes; unit tests `memory-media-eligibility.test.ts` ครอบคลุม source/visibility/consent/status/duration
4. **Scene service (`memory-scenes.ts`) + routes:**
   - `POST /api/families/{familyId}/memories/{memoryId}/draft/scenes` — add scene: ตรวจ edit permission (creator หรือ FO ที่ผ่าน audience scope, ไม่ archived), `expectedDraftRevision`, resolve mediaId/uploadId (uploadId ต้องเป็น upload ของ actor เดียวกัน, context memory_draft, contextId=memoryId, purpose scene_image/video, มี mediaId แล้ว), ตรวจ caps (image <20, video <2), แทรกตาม position (ถ้าไม่ระบุ=ต่อท้าย; position เกินจำนวน scenes → 422 `OUT_OF_RANGE`), shift positions, สร้าง `MediaReference` (`ownerType=memory_draft_scene`, `ownerId=sceneId`, `slotKey=media`), bump `draftRevision`, audit `memory_scene_add`; คืน MemoryView (200)
   - `PATCH .../draft/scenes/{sceneId}` — update mediaId?/text?/position? + `expectedDraftRevision`; ตรวจ media eligibility/caps โดยไม่นับ scene เดิม; reorder position ในลิสต์; sync `MediaReference` เมื่อเปลี่ยน media; bump revision + audit `memory_scene_update`; คืน MemoryView
   - `DELETE .../draft/scenes/{sceneId}` body `{ expectedDraftRevision }` — ลบ `MediaReference` ของ scene, ลบ scene, จัดตำแหน่งที่เหลือให้ต่อเนื่อง, bump revision + audit `memory_scene_delete`; คืน MemoryView (200 ไม่ใช่ 204)
   - `PUT .../draft/scenes/order` body `{ orderedSceneIds, expectedDraftRevision }` — ต้องเป็น permutation ครบของ scenes ปัจจุบัน (ไม่ครบ/ซ้ำ/ไม่รู้จัก → 422 `INVALID_PERMUTATION`), เขียนตำแหน่ง 0..n-1, bump revision + audit `memory_scene_reorder`; คืน MemoryView
   - ทุก route ใช้ K1 optional `Idempotency-Key` ผ่าน idempotency actions ใหม่ (`memorySceneAdd/Update/Delete/Reorder`); replay ตรวจ edit permission ปัจจุบัน; errors: stale revision → 409 `REVISION_CONFLICT`, archived → 409 `STATE_CONFLICT`, draft ที่คนอื่นไม่มีสิทธิ์ → 404, published แต่ไม่มีสิทธิ์แก้ → 403
5. **Memory draft media upload context:**
   - Route `POST /api/families/{familyId}/memories/{memoryId}/draft/media-uploads` (K1, idempotency action `memoryDraftMediaUploadInitiate`) — `initiateMemoryDraftMediaUpload` ตรวจ edit permission แล้วเรียก `initiateMediaUpload` ด้วย `contextType=memory_draft`, `contextId=memoryId`, `authorizeContext=authorizeMemoryDraftMediaUploadContext`; response เป็น upload authorization เดิม (sanitize replay ด้วย `redactMediaUploadResultForReplay`)
   - `src/server/media/media-upload-context.ts` (`authorizeMediaUploadContext`) รวม member rules เดิม + memory_draft rules; generic routes `media-uploads/{uploadId}/{complete,retry,duplicate-choice}` เปลี่ยนมาใช้ combined authorizer (member behavior เดิมคงไว้; memory_draft ตรวจ edit permission ปัจจุบัน); `cancel` route ไม่เปลี่ยน (owner active member เหมือนเดิม)
   - `media-access.ts` (`issueMediaAccessUrl`): Media ที่ upload context เป็น `memory_draft` ต้องผ่าน `resolveMemoryAccess(...).canEditDraft` ของ Memory ใน context นั้น (creator/FO ใน audience scope); คนอื่นได้ 404 — กัน draft media หลุดผ่าน signed URL; (published media reuse ต้องอัปเดตเมื่อมี published edition slice)
6. **Memory service refactor:** แยก `memory-access.ts` (`resolveMemoryAccess` ใช้ร่วม memories/scenes/media upload/media access), `memories.ts` ใช้ `assertMemoryMediaEligible` สำหรับ cover, `projectMemory(memory, scenes)` / `projectMemoryWithScenes`; idempotency actions เพิ่ม `memoryDraftMediaUploadInitiate`, `memorySceneAdd`, `memorySceneUpdate`, `memorySceneDelete`, `memorySceneReorder`

## ไฟล์ (เพิ่มจาก `145710d`; committed `58b0f1c`)

- Schema/migration: `prisma/schema.prisma` (`MemoryScene`, relations), `prisma/migrations/20261225050000_it015_memory_scenes/migration.sql`
- Domain: `src/domain/constants/memories.ts`, `src/domain/constants/idempotency.ts`, `src/domain/schemas/memory.ts` + `memory.test.ts`
- Server: `src/server/memories/{memory-access,memory-media-eligibility,memory-media-uploads,memory-scenes,memories}.ts` (+ tests `memories.test.ts`, `memory-media-eligibility.test.ts`), `src/server/media/media-upload-context.ts`, `src/server/media/media-access.ts`
- Routes: `src/app/api/families/[familyId]/memories/[memoryId]/draft/{scenes/route.ts,scenes/order/route.ts,scenes/[sceneId]/route.ts,media-uploads/route.ts}`; generic media upload routes complete/retry/duplicate-choice ใช้ combined authorizer
- Docs: ADR-0075 (ใหม่), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **217 passed / 46 skipped** (65 passed / 14 skipped files; +5 unit tests จาก Slice 1 baseline 212: schema scenes/upload +1, projection scenes +1, media eligibility +3)
- Migration `20261225050000_it015_memory_scenes` apply dev DB `foundation_dev` สำเร็จ; **production/proof ยังไม่ deploy**
- ไม่ได้รัน `pnpm test:e2e` / integration suites ตามกฎ lightweight testing
- **HTTP smoke (production build + dev DB, Playwright fetch):**
  - สร้าง memory draft 201 rev1 → add scene1 (fixture library image `35d97fab…`, text `ภาพแรก`) 200 rev2 pos0 → add scene2 position0 200 rev3 scenes `[scene2 pos0, scene1 pos1]`
  - validation: uploadId ไม่มีจริง → 422 `uploadId INVALID_UPLOAD`; ส่งทั้ง mediaId+uploadId → 422 `mediaId INVALID_VALUE`; mediaId ไม่มีจริง → 422 `mediaId INVALID_MEDIA`; stale revision → 409 `REVISION_CONFLICT`
  - PATCH scene1 text `แก้ข้อความ` + position0 → 200 rev4 order `[scene1, scene2]`; reorder `[scene2, scene1]` → 200 rev5; reorder ไม่ครบ → 422 `orderedSceneIds INVALID_PERMUTATION`; stale reorder → 409
  - DELETE scene2 → 200 rev6 เหลือ scene1 pos0; GET detail 200 rev6 scenes ตรงกัน; DB `media_reference` ของ scene1 = 1 แถว (`memory_draft_scene`, slotKey `media`), ของ scene2 = 0 แถว
  - `POST .../draft/media-uploads` purpose ผิด → 422 `purpose INVALID_VALUE`; memory ไม่มีจริง → 404 (ตรวจสิทธิ์ก่อนแตะ storage)
  - Caps: สร้าง memory ใหม่เพิ่ม 20 scenes (ทุกครั้ง 200) → ครั้งที่ 21 → 422 `mediaId MEDIA_CAP_REACHED`
  - `pageerror` ว่าง
  - Cleanup: restore backup (`memory` 0, `quota` 0, `media_reference` ownerType memory_draft_scene/memory_published_scene 0, rateLimit cleared); append-only audit/idempotency คงอยู่; fixture 13 active members เดิมไม่เปลี่ยน
  - หมายเหตุ: ไม่ได้ทดสอบ upload initiate/complete/retry/attach-through-uploadId กับ R2 จริงใน smoke (หลีกเลี่ยงการเขียน object จริง/ค่าใช้จ่าย); ทดสอบเฉพาะ validation/authorization paths + unit tests

## ข้อจำกัด / งานถัดไป

- Upload flow จริง (`POST .../draft/media-uploads` → PUT object → `POST /media-uploads/{uploadId}/complete` → add scene ด้วย `uploadId`) ยังไม่ได้รันกับ storage/R2; ต้องมี targeted smoke/mock storage + ตรวจ `authorizeMediaUploadContext` กับ complete/retry/cancel/duplicate-choice (member behavior เดิมไม่ได้รัน integration ซ้ำ)
- `uploadId` scene attach รับเฉพาะ upload ของ actor ปัจจุบัน, context memory_draft, contextId=memoryId, purpose scene_image/video, ที่ complete แล้ว (มี mediaId); ยังไม่มี pending-upload slot ใน scene (draft ยังเก็บงานผ่าน media ที่มีอยู่; publish ต้องตรวจ ready)
- Cover `coverMediaId` ยังไม่สร้าง `MediaReference` (enum ยังไม่มี `memory_cover`); scene refs ใช้ `memory_draft_scene` ownerId=sceneId slotKey=`media`; publish slice ต้องสร้าง `memory_published_scene` refs และ cleanup/retention ต้องรู้จัก memory media refs
- `issueMediaAccessUrl` สำหรับ memory_draft media อนุญาตเฉพาะ canEditDraft; published scene media access/audience ต้องออกแบบใน publish slice
- Caps/limit: scene text ≤500, 20 รูป + 2 คลิป (22 scenes), video ≤600 วินาที เป็น provisional; smoke ทดสอบ cap รูป 20 เท่านั้น (ไม่มี video fixture); reorder/update/delete bump `draftRevision` ทุกครั้งแม้ลำดับไม่เปลี่ยน; add scene ต้องมี `expectedDraftRevision` (แม้ contract draft เดิมไม่ระบุ); delete คืน 200 MemoryView; reorder path เลือก `PUT .../draft/scenes/order`
- ยังไม่มี: tags/self-untag/tag consent guard, published edition/publish/unpublish/archive/unarchive, permanent delete/no-restore (ADR-0031), Like, list/cursor/filter, UI หน้า Memories/Life Book/Player, production/proof migration deploy
- งานถัดไป: IT-015 Slice 3 — tags (`MemoryTag`/`MemoryTagGuard`), self-untag, tag consent record + draft tag validation (ต้องอนุมัติ scope ก่อนเริ่ม)
