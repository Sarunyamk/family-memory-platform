# ADR-0077 — IT-015 Slice 4: published editions, lifecycle, list/detail projection, and Life Book resolver

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`821f459`) — implemented + local checks; migration apply dev DB (`foundation_dev`) เท่านั้น (production/proof ยังไม่ deploy)
เกี่ยวข้อง: [ADR-0074](0074-it015-memories-foundation-and-draft-metadata-api.md), [ADR-0075](0075-it015-slice2-draft-scenes-and-media.md), [ADR-0076](0076-it015-slice3-memory-tags-and-consent.md), [life-book.md](../life-book.md), [member-tags.md](../member-tags.md), [stories.md](../stories.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §3, [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- Slice 1–3 มี working draft metadata/scenes/tags (`Memory`, `MemoryScene`, `MemoryTag`, `MemoryTagGuard`) แต่ยังไม่มี published edition snapshot, lifecycle (publish/unpublish/archive/unarchive), list/detail projection ตามสิทธิ์ผู้ชม และ Life Book resolver จาก Memories จริง
- ข้อกำหนดยืนยัน: published edition ต้องเป็น snapshot แยกจาก working draft (draft แก้ต่อได้โดยไม่กระทบ live จน publish ใหม่), archived-from-published ยังอ่าน/Life Book ได้แบบอ่านอย่างเดียว, archived-from-draft ต้องไม่หลุดไปผู้ชม, FO ไม่ bypass audience กลุ่ม, self-untag ต้องมีผลกับ published edition/Life Book ทันที
- งานนี้เป็น backend slice เท่านั้น (ยังไม่มี UI/player, Like, permanent delete, production/proof deploy)

## การตัดสินใจ

1. **Schema + migration `20261226000000_it015_published_editions`:**
   - `Memory`: เพิ่ม `archivedFromStatus` (`memory_status?`) และ `archivedAt` (`timestamptz?`) + CHECK ว่า `status = archived` มีทั้งสองค่า และสถานะอื่นเป็น null ทั้งคู่
   - `MemoryPublishedEdition`: id uuid, `memoryId` unique FK cascade, `publishedRevision`, `title` (1–120), `description?`, event date columns (precision/year/month/day), `category`/`theme`/`format`, audience snapshot (`audienceType`/`audienceGroupId` FK restrict), `coverMediaId?` FK set null, `tagMemberIds text[]`, `publishedAt`, timestamps, index `(audienceType, audienceGroupId)`/`publishedAt`
   - `MemoryPublishedScene`: id uuid, `editionId` FK cascade, `position ≥ 0`, `mediaId` FK restrict, `text?` (1–500), timestamps, index `(editionId, position)`/`mediaId`
   - CHECK event date/audience/title/revision/scene text; relations กับ Group/Media; apply dev DB แล้ว
2. **Lifecycle mapping (คง enum `draft/published/archived`):**
   - publish → `published`, bump `publishedRevision` + `statusRevision`, ล้าง archive fields
   - unpublish (published→draft) → เก็บ `MemoryPublishedEdition` ไว้แต่ผู้ชมทั่วไป/list/Life Book ไม่เห็นเพราะ memory เป็น draft; publish ใหม่จะแทนที่ edition เดิม
   - archive → `archived`, เก็บ `archivedFromStatus` (`draft|published`) + `archivedAt`, bump `statusRevision`; archived อ่านได้อย่างเดียว (mutate/self-untag/consent ที่เปลี่ยนข้อมูลถูกปฏิเสธ)
   - unarchive → คืน `published` เฉพาะเมื่อ `archivedFromStatus = published`; จาก draft คืน `draft`; ล้าง archive fields
   - archived ทุกแบบ publish ไม่ได้ → 409 `MEMORY_ARCHIVED` (ต้อง unarchive ก่อน)
3. **Publish service (`memory-lifecycle.ts`):**
   - สิทธิ์: creator หรือ Family Owner ที่ผ่าน draft audience scope (`canManageDraft`); audience กลุ่มต้องเป็นกลุ่มใน Family และ creator ยังเป็นสมาชิก (ตรวจซ้ำตอน publish)
   - Validation: title บังคับ (trim ไม่ว่าง), มีอย่างน้อย 1 scene, สื่อทุกชิ้น (scene + cover ถ้ามี) ต้อง ready/visible/no consentHold และผ่าน `assertMemoryMediaEligible`; ไม่ผ่าน readiness → 409 `PUBLISH_NOT_READY`; field ขาด → 422 `VALIDATION_FAILED` + `fieldErrors`
   - Audience expansion: เทียบกับ edition เดิม (ถ้ามี) — group→family หรือ group→group อื่นต้องส่ง `confirmExpandAudience: true` ไม่งั้น 409 `PUBLISH_CONFIRM_REQUIRED`; family→group (แคบลง) ไม่ต้องยืนยัน; ขยายแล้ว source media ไม่ผ่าน `INVALID_MEDIA_SOURCE` → 409 `AUDIENCE_SOURCE_NOT_ALLOWED`
   - Transaction: lock `memory:{id}` → ตรวจ `expectedDraftRevision` (ไม่ตรง 409 `REVISION_CONFLICT`) → ตรวจสิทธิ์/สื่อ/audience → ลบ `MediaReference` ของ published scenes เดิม (`ownerType=memory_published_scene`) + ลบ edition เดิม → สร้าง edition ใหม่ + published scenes + `MediaReference` (`ownerType=memory_published_scene`, `ownerId=publishedSceneId`, `slotKey=media`) → bump revision/status → audit `memory_publish`; ล้มเหลว rollback ไม่กระทบ draft/live edition เดิม
   - Snapshot tags: copy draft `MemoryTag` ที่ยัง active เป็น `tagMemberIds` (sorted)
4. **Unpublish/archive/unarchive routes (`K2` required Idempotency-Key, 200):**
   - `POST .../memories/{memoryId}/unpublish` `{ expectedStatusRevision }`: published→draft; ถ้าไม่ใช่ published และดูได้ → 409 `STATE_CONFLICT`
   - `POST .../memories/{memoryId}/archive` `{ expectedStatusRevision }`: draft/published→archived (เก็บ `archivedFromStatus`)
   - `POST .../memories/{memoryId}/unarchive` `{ expectedStatusRevision }`: archived→published/draft ตาม `archivedFromStatus`
   - ทุกตัวใช้ advisory lock + `expectedStatusRevision` → 409 `REVISION_CONFLICT`; permission ตรวจ draft/live audience ปัจจุบัน (published/archived-published ต้องอยู่ใน live audience ด้วย, FO ไม่ bypass group); replay ตรวจสิทธิ์/สถานะปัจจุบันก่อนคืนผล
   - Idempotency actions ใหม่: `memoryPublish`/`memoryUnpublish`/`memoryArchive`/`memoryUnarchive` (`families.memories.publish|unpublish|archive|unarchive`); audit actions `memory_publish|memory_unpublish|memory_archive|memory_unarchive`
   - Error codes ใหม่ใน `api-errors.ts`: `PUBLISH_NOT_READY`, `PUBLISH_CONFIRM_REQUIRED`, `AUDIENCE_SOURCE_NOT_ALLOWED`, `MEMORY_ARCHIVED`
5. **Published/media projection (`memory-published-view.ts`):**
   - `projectMemoryMedia`: ready/visible/not consentHold → `{ mediaId, placeholder:false, reason:null }`; hidden/consent_hold/not_ready → `{ mediaId:null, placeholder:true, reason }` (ไม่คืน id ต้นทาง)
   - `resolvePublishedCoverMediaId`: ใช้ `coverMediaId` ถ้ามี ไม่งั้น fallback scene แรก (ตาม position)
   - `projectPublishedEditionView`: snapshot fields + scenes/cover media projection (placeholder ได้) + active tag filter (member ยัง active ใน Family) + status/archived/publishedRevision/statusRevision
6. **Detail/list (`memory-read.ts`):**
   - `MemoryDetailView = { memoryId, familyId, creatorUserId, status, draftRevision, publishedRevision, statusRevision, draft: MemoryView|null, published: MemoryPublishedEditionView|null }`
   - draft เห็นเฉพาะ `canManageDraft` (creator หรือ FO ใน draft audience); published เห็นเฉพาะ live audience (published หรือ archived-from-published) และ edition มีอยู่; ไม่เห็นทั้งคู่ → 404
   - `GET /api/families/{familyId}/memories?status=published|archived&limit&cursor`: default limit 20/max 50; signed cursor scope `memories-list:${actorId}:${familyId}:${status ?? "all"}`, payload `{publishedAt,memoryId}`, เรียง `publishedAt desc, memoryId desc`; คืน summary + cover/sceneCount/tag fields; เห็นเฉพาะ live audience (Family หรือ group ที่ actor เป็นสมาชิก), archived-from-draft ไม่ถูกคืนแม้ query `archived`; invalid query 422
7. **Self-untag/consent กับ published edition (`memory-tags.ts`):**
   - self-untag ลบ `MemoryTag` และ (ถ้า status published) ลบ memberId ออกจาก `MemoryPublishedEdition.tagMemberIds` ทันทีโดยไม่ bump publishedRevision/statusRevision; upsert/reset `MemoryTagGuard` ตามเดิม; bump draftRevision + audit; คืน `MemoryDetailView` (actor-scoped ไม่ leak draft ให้คนที่ไม่มีสิทธิ์)
   - tag-consent ใช้ `getMemoryAudienceContext`/visibility เดียวกัน; ไม่ใส่แท็กกลับเอง/ไม่ bump edition; archived → 409 `STATE_CONFLICT`
8. **Life Book resolver (`life-book.ts` + `memory-read.ts`):**
   - default resolver เปลี่ยนจาก `[]` เป็น `resolveMemoryLifeBookMemories` (test override ยังทำงานก่อน)
   - Query edition ที่ `tagMemberIds has memberId` AND `memory.familyId = familyId` AND status `published` หรือ `archived + archivedFromStatus=published` AND live audience เป็น family หรือ group ที่ actor เป็นสมาชิก; draft/unpublished/draft-only archived ไม่คืน; FO ไม่ bypass group; cover target เป็น placeholder projection; `likeInfo: null` (Like อยู่ Slice 5)

## ไฟล์

- Schema/migration: `prisma/schema.prisma`, `prisma/migrations/20261226000000_it015_published_editions/migration.sql`
- Domain: `src/domain/constants/{api-errors,idempotency,memories}.ts`, `src/domain/schemas/memory.ts` (+ `memory.test.ts`)
- Server: `src/server/memories/memory-access.ts` (`getMemoryAudienceContext`), `memory-published-view.ts` (+ `memory-published-view.test.ts`), `memory-lifecycle.ts`, `memory-read.ts`, `memory-tags.ts`, `memories.ts` (export audience helpers; ลบ `getMemoryDetail` เดิม), `memories.test.ts` (fixture fields), `src/server/members/life-book.ts`
- Routes: `src/app/api/families/[familyId]/memories/route.ts` (+GET list), `.../memories/[memoryId]/route.ts` (import ใหม่), `.../[memoryId]/{publish,unpublish,archive,unarchive}/route.ts`
- Docs: ADR-0077 (ไฟล์นี้), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-26)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **225 passed / 46 skipped** (67 passed / 14 skipped files; +3 tests: schema publish/lifecycle/list 1 + `memory-published-view.test.ts` 2)
- Migration `20261226000000_it015_published_editions` apply dev DB `foundation_dev` แล้ว; **production/proof ยังไม่ deploy**
- ไม่ได้รัน `pnpm test:e2e` / integration suites / axe ตามกฎ lightweight testing
- **HTTP smoke (production build + dev DB; Playwright login + fetch; fixture owner `mink` + group membership/media visibility ถูกแก้ชั่วคราวและคืนแล้ว):**
  - publish validation: ไม่มี title → 422; ไม่มี scene → 422; stale draftRevision → 409 `REVISION_CONFLICT`; ไม่ส่ง Idempotency-Key → 400 `IDEMPOTENCY_KEY_REQUIRED`; media ถูกซ่อนชั่วคราว → 409 `PUBLISH_NOT_READY` และ memory ยัง draft/published edition ไม่ถูกสร้าง
  - publish สำเร็จ: 200 `publishedRevision 1`, `statusRevision 2`, snapshot title/scenes/audience/tags, cover fallback จาก scene แรก, replay key เดิมคืนผลเหมือนเดิมทุก field; list/detail/Life Book แสดง memory ที่ tag Member และ `likeInfo:null`
  - lifecycle: archive stale → 409 `REVISION_CONFLICT`; archive published → 200 status archived/`published.archived true`, list `status=archived` และ Life Book ยังเห็น (`archived true`), list `status=published` ไม่เห็น, replay archive คืนผลเดิม, แก้ draft ขณะ archived ถูกปฏิเสธ 409, publish ขณะ archived → 409 `MEMORY_ARCHIVED`; unarchive stale → 409; unarchive → 200 status published
  - unpublish → 200 status draft `published:null` statusRevision 5, list/Life Book ซ่อน, replay unpublish คืนผลเดิม; republish → `publishedRevision 2`, edition row เดียว (แทนที่เดิม), `MediaReference` published scenes = 3 สำหรับ 3 memories ที่ published
  - self-untag ขณะ published → 200 `draftRevision 5` tags draft/published `[]`, `publishedRevision` ยัง 2, Life Book ไม่มี memory นั้น, guard row 1 (`reconsentedAt:null`)
  - audience expansion: create/publish group audience → patch draft เป็น family (live edition ยัง group) → publish ไม่ส่ง confirm → 409 `PUBLISH_CONFIRM_REQUIRED` และ live revision ยัง 1 → publish + `confirmExpandAudience:true` → 200 `publishedRevision 2` audience family
  - draft-only archive: archived-from-draft ไม่ปรากฏใน list `archived` หรือ Life Book; unarchive คืน draft
  - group visibility: เมื่อ fixture user เป็นสมาชิกกลุ่ม list/Life Book เห็น memory กลุ่ม; เมื่อถอด `group_membership` ชั่วคราว (FO ไม่ bypass) list/Life Book ไม่เห็น และ detail (ในฐานะ creator) `published:null`; คืน membership แล้วเห็น published อีกครั้ง
  - pagination: `limit=1&status=published` คืน `hasMore:true` + `nextCursor`; หน้าถัดไปคืนคนละ memory; unauthenticated list → 401; invalid status → 422; `pageerror` ว่าง
  - Cleanup: restore fixture `memory` 0 / `quota` 0 / `memory_published_edition` 0 / `memory_published_scene` 0 / memory media refs 0 / `memory_tag` 0 / `memory_tag_guard` 0 / owned fixture members 0 / active members 13 / group membership `group_owner` คืน / media visible / sibling order 2 / `auth_rate_limit` 0 (append-only audit/idempotency คงอยู่)

## ข้อจำกัด / งานถัดไป

- ยังไม่ได้ทดสอบ: `AUDIENCE_SOURCE_NOT_ALLOWED` branch (ต้องมี source media ที่หลุด eligibility ตอน expansion), archive/unpublish/unarchive ของ people ที่ไม่ใช่ creator/FO (403/404), FO ที่ไม่ใช่ creator กับ group audience (smoke ใช้ creator เป็น FO), concurrency publish/save/revoke, consent no-guard/archived ผ่าน Member ที่ actor เป็นเจ้าของ, durable R2/HEIC/production migration deploy
- list/detail/Life Book ยังไม่มี Like counts/visible nicknames (`likeInfo:null`), permanent delete/no-restore, cursor TTL/rotation, UI/player
- งานถัดไป: IT-015 Slice 5 — Like PUT/DELETE + counts/visible nicknames ตามสิทธิ์ + permanent delete/no-restore + quota คืน + cleanup/reference behavior → Slice 6 UI/player → Boards (IT-013/014) → IT-011 Slice 2C consent hold/cleanup/audience
