# ADR-0078 — IT-015 Slice 5: Memory likes and confirmed permanent delete

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`89f5edb`) — implemented + local checks; migration apply dev DB (`foundation_dev`) เท่านั้น (production/proof ยังไม่ deploy)
เกี่ยวข้อง: [ADR-0074](0074-it015-memories-foundation-and-draft-metadata-api.md), [ADR-0075](0075-it015-slice2-draft-scenes-and-media.md), [ADR-0076](0076-it015-slice3-memory-tags-and-consent.md), [ADR-0077](0077-it015-slice4-published-editions-lifecycle-and-life-book.md), [ADR-0024](0024-memories-audience-and-likes.md), [ADR-0031](0031-confirmed-permanent-container-deletion.md), [stories.md](../stories.md), [quotas.md](../quotas.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §3, [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- Slice 4 ทำ published edition/lifecycle/list/detail/Life Book resolver แต่ยังคืน `likeInfo: null` และยังไม่มี Like API/PUT-DELETE, ยังไม่มี permanent delete/no-restore, quota count refund และการล้าง MediaReference ของ Memory ที่ลบ
- ข้อกำหนดยืนยันจาก ADR-0024: Like ระดับ Memories ทั้งรายการ หนึ่งครั้งต่อ User รวมผู้สร้าง กดซ้ำยกเลิกได้ ไม่มี dislike; ผู้มีสิทธิ์ดูเห็นจำนวนและชื่อเล่นผู้ถูกใจ; เมื่อผู้ถูกใจหมดสิทธิ์ดูให้เก็บ Like ไว้แต่ไม่นับ/ไม่แสดงชื่อจนกลับมามีสิทธิ์; archived/unpublished/draft/ลบ/ไม่มีสิทธิ์กดไม่ได้
- ข้อกำหนดยืนยันจาก ADR-0031: ลบ Memories ต้องยืนยันถาวร ไม่มี trash/restore, คืนโควตาจำนวนเมื่อลบสำเร็จ, ไม่ลบ shared Media, ต้องมี tombstone/audit และ replay ไม่คืน/ลบซ้ำ

## การตัดสินใจ

1. **Schema + migration `20261226010000_it015_memory_likes`:**
   - Table `memory_like`: id uuid, `memoryId` FK `memory` cascade, `userId` FK `auth_user` cascade, `createdAt` timestamptz(3)
   - Unique `(memoryId, userId)`, index `userId`; relations `Memory.likes`/`User.memoryLikes`
   - Apply dev DB `foundation_dev` แล้ว; production/proof ยังไม่ deploy
2. **Like API — `PUT/DELETE /api/families/{familyId}/memories/{memoryId}/like` (`K0`, natural idempotent, no body):**
   - ต้อง login + fresh session + active Family membership + origin guard; lock `memory:{id}` ใน transaction
   - เป้าหมายต้องเป็น `published` ที่มี published edition และ actor อยู่ใน live audience ปัจจุบัน (Family ทั้งหมด หรือ group ที่ actor เป็นสมาชิก; FO ไม่ bypass กลุ่ม)
   - draft / unpublished / ถูกลบ / ไม่มีสิทธิ์ดู → 404 `NOT_FOUND_OR_NO_ACCESS`; archived-from-published ที่ยังดูได้ → 409 `MEMORY_ARCHIVED` (ทั้ง like และ unlike)
   - PUT: มี Like อยู่แล้ว → no-op; ยังไม่มี → create + audit `memory_like` (`likeCountAfter`) ; DELETE: ลบ Like ของตนเท่านั้น, ไม่มี Like → no-op; ลบจริง → audit `memory_unlike`; ไม่ bump `draftRevision`/`publishedRevision`/`statusRevision`
   - คืน `MemoryLikeStateView = { memoryId, count, likedByViewer, likedBy: [{ userId, username }] }`; `username` ใช้ `User.username`/`displayUsername` (fallback `"ผู้ใช้"`), ไม่คืน email/ชื่อจริง
   - **การมองเห็น Like ตามสิทธิ์ปัจจุบัน:** นับ/แสดงเฉพาะ Users ที่ `status = active` + ยังมี Membership ใน Family + (ถ้า edition audience เป็น group) ยังเป็นสมาชิก group นั้น; Like ของคนที่หมดสิทธิ์ยังเก็บใน DB แต่ถูกซ่อนจาก count/รายชื่อและ `likedByViewer`; กลับมามีสิทธิ์แล้วนับ/แสดงครั้งเดียวเพราะ unique row เดิม
   - Pure helper `filterVisibleMemoryLikers` + batch loader `loadMemoryLikeSnapshots`/`loadMemoryLikeInfoMap`
3. **Projection:**
   - `MemoryDetailView` เพิ่ม `likes: MemoryLikeStateView | null` — คืนเฉพาะเมื่อ actor เห็น published edition (published หรือ archived-from-published และอยู่ใน live audience); draft/unpublished = null
   - `MemoryListSummaryView` เพิ่ม `likeInfo: { count, likedByViewer }`
   - `Life Book` resolver เติม `likeInfo` จริงจาก batch loader แทน `null` (ยังต้องผ่าน live audience/tag snapshot เดิม)
   - Types `MemoryLikeInfoView`/`MemoryLikerView`/`MemoryLikeStateView` ใน `domain/schemas/memory.ts`
4. **Permanent delete — `DELETE /api/families/{familyId}/memories/{memoryId}` (`K2` required `Idempotency-Key` 7 วัน, action `memoryDelete = "families.memories.delete"`):**
   - Body strict `{ confirmPermanent: true, expectedStatusRevision }`; missing/false/field เกิน → 422 `VALIDATION_FAILED`; ไม่มี key → 400 `IDEMPOTENCY_KEY_REQUIRED`
   - สิทธิ์ใช้ `resolveMemoryLifecyclePermission`/`assertMemoryLifecyclePermission` เดียวกับ lifecycle: creator หรือ Family Owner ตาม draft/live audience ปัจจุบัน (FO ไม่ bypass กลุ่ม); ไม่เห็น → 404, เห็นแต่ไม่มีสิทธิ์จัดการ → 403; stale `expectedStatusRevision` → 409 `REVISION_CONFLICT`; deleted/ไม่พบ/คีย์ใหม่ซ้ำ → 404
   - Transaction lock `memory:{id}`; ลบ `MediaReference` ของ draft scenes (`ownerType=memory_draft_scene`) และ published scenes (`ownerType=memory_published_scene`) ก่อน; `memory.delete` ให้ FK cascade ลบ `memory_scene`/`memory_tag`/`memory_tag_guard`/`memory_published_edition`/`memory_published_scene`/`memory_like`; **ไม่ลบ Media ต้นทาง/shared files**
   - เขียน `DeletionLedger` (`entityType="memory"`, `kind="permanent_delete"`, metadata counts: status/revisions/sceneCount/publishedSceneCount/tagCount/likeCount/mediaReferenceCount/quotaCountReturned) + audit `memory_delete` (ไม่มี title/description/ชื่อไฟล์)
   - คืน **204 No Content**; replay key เดิมคืน 204 โดย `assertMemoryDeleteReplayAccess` ตรวจเพียง active Family membership ของ actor เดิม (คีย์ผูก actor อยู่แล้ว), ไม่ลบซ้ำ/ไม่เขียน ledger/audit ซ้ำ; ไม่มี endpoint restore/trash
   - **Quota count:** usage derive จากจำนวน `Memory` rows (`resolveQuotaUsage`) ดังนั้นแถวหายเมื่อ delete สำเร็จ = count คืนทันที (`quotaCountReturned: 1`); bytes/พื้นที่ยังคืนเมื่อ orphan cleanup จริงตามนโยบาย (ไม่มี scheduler ใน slice นี้)
5. **Refactor เล็กน้อย:** ย้าย `resolveLifecyclePermission`/`assertLifecyclePermission` เป็น `resolveMemoryLifecyclePermission`/`assertMemoryLifecyclePermission` ใน `memory-access.ts` ให้ lifecycle และ delete ใช้ร่วมกัน; ย้าย `memoryArchivedError` ไป `src/server/http/api-errors.ts`; เพิ่ม audit actions `memory_like`/`memory_unlike`/`memory_delete`; `deleteMemoryInputSchema`; `MEMORY_AUDIT_ACTIONS`/`IDEMPOTENCY_ACTIONS` ตามด้านบน

## ไฟล์

- Schema/migration: `prisma/schema.prisma`, `prisma/migrations/20261226010000_it015_memory_likes/migration.sql`
- Domain: `src/domain/constants/{memories,idempotency}.ts`, `src/domain/schemas/memory.ts` (+ `memory.test.ts`)
- Server: `src/server/http/api-errors.ts` (`memoryArchivedError`), `src/server/memories/memory-access.ts` (`resolveMemoryLifecyclePermission`, `assertMemoryLifecyclePermission`), `memory-lifecycle.ts` (ใช้ helper กลาง), `memory-likes.ts` (+ `memory-likes.test.ts`), `memory-delete.ts`, `memory-read.ts` (detail/list/Life Book `likes`/`likeInfo`)
- Routes: `src/app/api/families/[familyId]/memories/[memoryId]/like/route.ts` (PUT/DELETE), `.../memories/[memoryId]/route.ts` (เพิ่ม DELETE)
- Docs: ADR-0078 (ไฟล์นี้), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-26)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **227 passed / 46 skipped** (68 passed / 14 skipped files; +2 tests: `memory-likes.test.ts` visibility filtering 2 + delete schema assertions)
- Migration `20261226010000_it015_memory_likes` apply dev DB `foundation_dev` แล้ว; **production/proof ยังไม่ deploy**
- ไม่ได้รัน `pnpm test:e2e` / integration suites / axe ตามกฎ lightweight testing
- **HTTP smoke (production build + dev DB; Playwright login + fetch; fixture group membership/rate limit/temp users ถูกแก้ชั่วคราวและคืนแล้ว):**
  - Draft memory: PUT/DELETE like → 404 `NOT_FOUND_OR_NO_ACCESS`
  - Published memory: PUT like → 200 `{count:1, likedByViewer:true, likedBy:[{userId,username}]}`, PUT ซ้ำ → ผลเดิม count 1 และ audit `memory_like` มี 1 event; GET detail `likes`, list `likeInfo`, Life Book `likeInfo` ตรงกัน (`count:1, likedByViewer:true`)
  - Liker visibility: เพิ่ม temp active member + inactive user ผ่าน SQL → detail count 2 (ไม่รวม inactive); ถอด membership ของ active liker ชั่วคราว → count 1/ไม่แสดงชื่อ; คืน membership → count 2/แสดงชื่ออีกครั้ง
  - DELETE like → 200 count 1 `likedByViewer:false`, DELETE ซ้ำ → ผลเดิม audit `memory_unlike` 1 event; PUT like กลับ → count 2 `likedByViewer:true`
  - Archive → PUT/DELETE like ได้ 409 `MEMORY_ARCHIVED`; detail/list archived ยังเห็น `count:2, likedByViewer:true`; unarchive แล้ว PUT like ซ้ำได้ 200 count 2
  - Unpublish → detail `published:null`, `likes:null`, list/Life Book ซ่อน, PUT/DELETE like → 404; republish (publishedRevision 2) → Like เดิมกลับมา count 2/likedByViewer true และ Life Book `likeInfo` ตรง
  - Group audience: member Like ได้ count 1; ถอด group membership ของ fixture user ชั่วคราว → PUT/DELETE like 404, detail `published:null`/`likes:null`, list/Life Book ไม่มี; คืน membership → like count 1 กลับมา; DELETE like → count 0
  - Permanent delete: ไม่มี key → 400 `IDEMPOTENCY_KEY_REQUIRED`; `confirmPermanent:false`/ไม่มี field → 422; stale revision → 409 `REVISION_CONFLICT`; สำเร็จ → 204 ไม่มี body; GET/ยิง like ซ้ำ → 404; list/Life Book ไม่มี รายการ; DB memory/likes/tags/guards/scenes/edition/draft+published MediaReference = 0 ทั้งหมด; Media ต้นทางยังอยู่ (1); quota memories used 3→2; `DeletionLedger` 1 row `permanent_delete` + metadata `quotaCountReturned:1`, `likeCount:3`; audit `memory_delete` 1 event
  - Replay DELETE key เดิม → 204, ledger/audit ไม่เพิ่ม, quota used ยัง 2; DELETE key ใหม่ → 404; unauthenticated PUT like → 401; `pageerror` ว่าง
  - Cleanup: restore fixture memory 0 / quota 0 / memory_like 0 / memory_scene 0 / edition 0 / published scene 0 / memory_tag 0 / guard 0 / memory media refs 0 / temp users 0 / owned members 0 / active members 13 / group membership `group_owner` คืน / sibling order 2 / media visible / rateLimit 0 (append-only audit/idempotency/ledger คงอยู่)

## ข้อจำกัด / งานถัดไป

- ยังไม่ได้ทดสอบ: non-creator/FO delete/like 403/404 (smoke ใช้ fixture owner เป็น creator), ผู้ใช้ Inactive เรียก API โดยตรง (ทดสอบผ่าน filter visibility เท่านั้น), concurrency delete-vs-like/publish, media orphan cleanup/bytes จริง, Like บน UI/Player, restore endpoint absence แบบ route-level, R2/HEIC, production/proof migration deploy
- Media orphan cleanup scheduler (Ops20) ยังไม่มี — slice นี้ลบเฉพาะ MediaReference ของ Memory ไม่ลบไฟล์/bytes; เป็นไปตาม ADR-0031/0033
- Life Book `likeInfo` เป็น `{count, likedByViewer}` ตาม type เดิม (ไม่ส่งรายชื่อใน Life Book), detail เท่านั้นที่มี `likedBy` รายชื่อ
- งานถัดไป: IT-015 Slice 6 — UI Memories list/create/detail/editor/player + Life Book integration + conflict/consent states → Boards (IT-013/014) → IT-011 Slice 2C consent hold/cleanup/audience → deploy migrations production/proof + HEIC/device proof
