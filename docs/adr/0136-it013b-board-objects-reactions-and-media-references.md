# ADR-0136 — IT-013B Board objects, reactions และ MediaReference/audience rules

วันที่: 2026-12-29
สถานะ: implemented + committed 2026-12-29 (code `39dbb25`); migration apply เฉพาะ dev DB `foundation_dev` (ยังไม่ production/proof)
เกี่ยวข้อง: [ADR-0017](0017-family-board-space-and-object-ownership.md), [ADR-0018](0018-family-owner-manages-all-boards.md), [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0031](0031-confirmed-permanent-container-deletion.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [ADR-0038](0038-audit-tiers-and-capability-guard-boundaries.md), [ADR-0135](0135-it013a-board-core-api-and-assumptions.md), [boards.md](../boards.md), [board-acceptance.md](../board-acceptance.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §2, [api-reference-cleanup-contract.md](../api-reference-cleanup-contract.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- หลัง IT-013A committed (`a9e2432` code, `375045c` docs) ผู้ใช้อนุมัติให้เริ่ม **IT-013B**: Board objects 5 ชนิด + transform/bounds/lock/layer/crop/replace-media + reactions Like/Dislike (ยกเว้น sticker) + MediaReference/audience/state rules + tests
- **อยู่ในรอบนี้:** ตาราง `board_object`/`board_object_reaction` + enum; CRUD วัตถุ 5 ชนิด; transform/rotation bounds; aspect ratio ของรูป/สติ๊กเกอร์; crop; lock/unlock; layer front/back; replace-media เฉพาะจุด; reactions รายวัตถุ; MediaReference sync; projection วัตถุ/ชื่อ/ภาพ/media placeholder/member placeholder; board detail objects/counts + list counts; sheet resize guardเมื่อวัตถุจะหลุดขอบ; board delete ลบ refs/objects/reactions + ledger counts; Board upload context route RF-01 (`POST .../boards/{boardId}/media-uploads`) + combined authorizer + media-access board check; audit/idempotency
- **ไม่อยู่ในรอบนี้:** realtime/active edit session/commands/Undo/Presence/snapshot-cursor (IT-014), UI Boards/editor/Motion M4 (IT-013C/D), source hide/unhide + media-library inclusion ของ Board uploads (IT-011/013C), sticker artwork/license จริง (IT-013C/D), production/proof migration deploy
- ไม่มี dependency/library ใหม่; ใช้ `zod`/`Prisma`/`Next.js` เดิม; ไม่มี `/preview/**` หรือ mock page

## การตัดสินใจ / Implementation

### 1. Schema / migration

- `prisma/schema.prisma` + `prisma/migrations/20261229010000_it013_board_objects/migration.sql`:
  - enum `board_object_type` = `image | text | sticky | member_tag | sticker`; enum `board_reaction` = `like | dislike`
  - `BoardObject` (`board_object`): `id`, `boardId` (FK Board cascade), `creatorUserId` (FK User restrict), `type`, transform `x/y/width/height/rotation` (floats, sheet-relative), `layer` int, `locked` bool default false, `payload` JSONB object, `mediaId?` (FK Media restrict), `memberId?` (FK Member set null), `revision` int default 1, `createdAt`, `updatedAt`; indexes `[boardId, layer, createdAt]`, `[boardId, createdAt]`, `[creatorUserId]`, `[mediaId]`, `[memberId]`
  - `BoardObjectReaction` (`board_object_reaction`): `id`, `objectId` (FK BoardObject cascade), `userId` (FK User cascade), `reaction` enum, `createdAt`, `updatedAt`; unique `[objectId, userId]`, index `[userId]`
  - checks: revision ≥1; `x/y` ±100000, `width/height` 16–4096, rotation -360–360, layer ±2,000,000,000; type refs (`image` ต้องมี mediaId และไม่มี memberId; `member_tag` mediaId null; อื่น ๆ ไม่มีทั้งคู่); `jsonb_typeof(payload) = 'object'`
  - relations: `Board.objects`, `User.createdBoardObjects`/`boardObjectReactions`, `Media.boardImageObjects`, `Member.boardTaggedObjects`
- migration apply dev DB `foundation_dev` แล้วเท่านั้น (15 migrations; ยังไม่ production/proof)

### 2. Domain assumptions (OPEN-08; server-authoritative)

- `src/domain/constants/board-objects.ts`: `BOARD_OBJECT_TYPES`, `BOARD_REACTION_VALUES`, `BOARD_STICKER_ASSET_IDS` (10 original built-in ids: heart/star/sparkle/flower/smile/home/gift/cake/camera/balloon; v1 square ratio 1:1; artwork/licensing finalize ใน IT-013C/D), `BOARD_OBJECT_LIMITS` (transform x/y ±100000, size 16–4096, rotation -360..360, layer ±1e9 create / safe ±2e9, text ≤2000, fontSize 8–256, crop ≥0.01, aspect tolerance 1%), `BOARD_OBJECT_AUDIT_ACTIONS`
- `src/domain/schemas/board-object.ts` (strict Zod):
  - create discriminated by `type`: `image` `{mediaId, crop?/null}`; `text` `{text, color, fontSize}`; `sticky` `{text, backgroundColor, textColor, fontSize}`; `member_tag` `{memberId}`; `sticker` `{stickerAssetId}`; common transform `{x,y,width,height,rotation}` + optional `layer`; ข้อความ plain text trim/NFC/control chars拒否 (ไม่ parse HTML), สี `#RRGGBB` normalize lowercase, fontSize int, crop normalized 0..1 (`x+width≤1`, `y+height≤1`)
  - update `{expectedObjectRevision, transform? partial, payload?, locked?}`; ต้องมีอย่างน้อยหนึ่ง field; ห้ามรวม `locked` กับ transform/payload; payload ตรวจ strict ตามชนิดวัตถุใน service; image PATCH payload เฉพาะ `crop` (รวม `null` reset); member_tag เปลี่ยน `memberId` ได้; sticker เปลี่ยน `stickerAssetId` ได้
  - `deleteBoardObjectInputSchema` `{expectedObjectRevision}`; `setBoardObjectLayerInputSchema` `{position:"front"|"back", expectedObjectRevision}`; `replaceBoardObjectMediaInputSchema` `{mediaId, expectedObjectRevision}`; `boardObjectReactionInputSchema` `{reaction:"like"|"dislike"}`; `boardMediaUploadInputSchema` `{purpose:"board_object_image", declaredByteSize?, declaredMimeType?, consentAttestation?, aiGenerated?, sourceMetadata?}`
- **Geometry** `src/domain/boards/board-object-geometry.ts`: transform เป็นพิกัด relative กับแผ่น (sheet) ในหน่วยร่วม; rotation องศารอบ center; ตรวจ AABB หลังหมุนต้องอยู่ใน `[0,sheetWidth]×[0,sheetHeight]` (tolerance 1e-6); รูป/สติ๊กเกอร์ต้องคง aspect ratio (tolerance 1%); replace image fit ใหม่ให้อยู่ภายในกรอบเดิมโดยคง center/rotation และ crop reset เป็น null

### 3. สิทธิ์และ lifecycle

- อ่าน: สมาชิก Family active ทุกคน (รวม Viewer) อ่าน detail + objects + reactions ได้; archived อ่านได้
- สร้าง object: สมาชิก active ทุกคนรวม Viewer, บอร์ดต้อง active; ตรวจ payload/media/member/sticker/aspect/bounds + MediaReference ใน transaction เดียวกัน; creator credit immutable
- แก้/ย้าย/ย่อ/หมุน/crop/lock/ layer/ delete / replace-media: **object creator ∪ board creator ∪ ผู้ถือ `board.manage_all`** (`resolveBoardObjectCanManage`); สมาชิกอื่น 403; creator credit ไม่เปลี่ยน; capability deny ไม่ตัดสิทธิ์ object creator/board creator; archived ทุก mutation ปฏิเสธ `409 BOARD_ARCHIVED`
- manual lock: ล็อกแล้วแก้ transform/payload/crop/layer/delete/replace-media ไม่ได้ `409 OBJECT_LOCKED`; ปลดได้เฉพาะเจ้าของ/ผู้จัดการด้วย PATCH `{expectedObjectRevision, locked:false}`; reaction ยังทำได้บน object ที่ล็อก (locked ไม่ห้าม reaction); lock/unlock ไม่รวมกับ field อื่น (422)
- optimistic concurrency: `expectedObjectRevision` ต่อ object; stale → `409 REVISION_CONFLICT`; create/update/layer/replace/delete เป็น K1 optional idempotent; replay guard ตรวจสิทธิ์/ existence ปัจจุบัน; delete replay ตรวจ membership + parent board ยังอยู่
- **ไม่มี** active edit session/busy/command log/Undo/Presence ในรอบนี้ (IT-014); ยังไม่มี `editSessionId` field

### 4. Media / Member references

- `MediaReference` ownerType `board_object_image`, ownerId objectId, slotKey `"image"`: สร้างกับ image create, เปลี่ยนกับ replace-media (ลบ ref เดิม + สร้างใหม่), ลบกับ object delete/board delete; crop/transform/lock/layer ไม่แตะ refs/Media ต้นฉบับ
- **image source eligibility (ADR-0033 bounded reuse):** รับเฉพาะ ready + visible + non-consent-hold + type image จาก (ก) Family profile library (`upload.contextType="member"`, purpose `profile_portrait`/`profile_card_image`) หรือ (ข) upload context ของบอร์ดเดียวกัน (`upload.contextType="board"`, `contextId=boardId`, purpose `board_object_image`) — group/draft/memory/Capsule/other-board/video ปฏิเสธ (`INVALID_MEDIA_SOURCE`/`INVALID_MEDIA_TYPE` 422; hidden 422 `MEDIA_HIDDEN`; consent hold `409 CONSENT_HOLD`; not ready `409 SOURCE_NOT_READY`)
- **projection:** image payload `{media: {mediaId|null, placeholder, reason, width, height}, crop}`; ถ้า source ถูกซ่อน/consent hold/ไม่พร้อม → `mediaId/width/height` เป็น null และ placeholder reason (`hidden`/`consent_hold`/`not_ready`) โดย object/ตำแหน่ง/ข้อความอื่นคงอยู่; member_tag ดึงข้อมูลMember ปัจจุบัน (nickname/alias/ชื่อเล่น/รูป card→portrait ผ่าน media state) ไม่ copy เก็บ; Member ถูกลบ/หาย → `memberId/nickname/alias/image=null`, placeholder reason `deleted`; สติ๊กเกอร์ stickerAssetId จาก catalog; ไม่มี signed URL/ไฟล์ใน projection
- **Board upload context (RF-01):** `POST /api/families/{familyId}/boards/{boardId}/media-uploads` (K1 optional) สำหรับสมาชิก active ทุกคน, บอร์ด active, purpose `board_object_image`; ใช้ storage/reservation/audit ชุดเดียวกับ Media foundation; generic complete/retry/duplicate-choice authorizer รู้จัก context `board` (ตรวจ membership + board exists/active); `media-access` ตรวจ board context ว่าบอร์ดยังอยู่ (archived ยังอ่านได้)
- ข้อจำกัดที่ยังเปิด: Board upload media ยังไม่เข้า Family media library และยังไม่มี hide/unhide source ผ่านคลัง (จะทำพร้อม IT-011/013C); source consent/hidden states แสดง placeholder แล้ว

### 5. API Routes

| Route | Idempotency | Response / behavior |
| --- | --- | --- |
| `GET .../boards/{boardId}` (เดิม) | K0 | `BoardDetailView` = BoardView + `counts:{objects,images}` + `objects: BoardObjectView[]` เรียง `layer asc, createdAt asc, id asc`; archived อ่านได้ |
| `GET .../boards` (เดิม) | K0 | items เพิ่ม `counts:{objects,images}` (ไม่มี objects array) |
| `POST .../boards/{boardId}/objects` | K1 optional | `201 BoardObjectView`; สร้าง 5 ชนิด; validation 422; archived 409; media errors 409/422 |
| `PATCH .../objects/{objectId}` | K1 optional | `200 BoardObjectView`; transform/payload/locked; bump object revision; archived/locked/stale guards |
| `DELETE .../objects/{objectId}` | K1 optional | `204`; ต้อง `expectedObjectRevision`; lock/archived/stale guards; ลบ MediaReference + object (reactions cascade) |
| `PUT .../objects/{objectId}/layer` | K1 optional | `200 BoardObjectView`; `{position:"front"|"back", expectedObjectRevision}`; front = max+1, back = min-1; lock/archived/stale guards |
| `POST .../objects/{objectId}/replace-media` | K1 optional | `200 BoardObjectView`; image only; `{mediaId, expectedObjectRevision}`; replace ref + crop=null + fit aspect ในกรอบเดิม; locked/archived/stale/source guards |
| `PUT .../objects/{objectId}/reaction` | K0 | `200 BoardObjectReactionStateView`; `{reaction:"like"|"dislike"}`; own account only; same value idempotent, opposite switches; sticker → `409 REACTION_NOT_ALLOWED`; archived → `409 BOARD_ARCHIVED`; lock allowed |
| `DELETE .../objects/{objectId}/reaction` | K0 | `200 BoardObjectReactionStateView`; clears own state idempotently; sticker/archived rejected |
| `POST .../boards/{boardId}/media-uploads` | K1 optional | `201 MediaUploadAuthorizationView` (replay redacts uploadAuthorization); active Board + purpose board_object_image; archived `409 BOARD_ARCHIVED` |
- object create/update/delete/layer/replace ใช้ `guardMutationOrigin` + `requireFreshUserSession`; reactions/media-upload ใช้ guard เดิม; response `Cache-Control: no-store`; idempotency actions `families.boards.objects.{create,update,delete,layer,replaceMedia}` + `families.boards.mediaUploads.initiate`
- errors新增 `OBJECT_LOCKED`, `REACTION_NOT_ALLOWED` (409); ใช้ `BOARD_ARCHIVED`, `REVISION_CONFLICT`, `ACTION_FORBIDDEN`, `NOT_FOUND_OR_NO_ACCESS`, `CONSENT_HOLD`, `SOURCE_NOT_READY`, `VALIDATION_FAILED` เดิม

### 6. Reactions / projection / audit

- Reaction หนึ่งสถานะต่อ `(objectId, userId)`; นับ/แสดงชื่อเฉพาะ active User ที่ยังเป็นสมาชิก Family ปัจจุบัน (คนที่ถูกถอด/inactive ถูกซ่อนจนกว่าจะกลับมามีสิทธิ์); `BoardObjectReactionStateView` `{objectId, viewerReaction, likeCount, dislikeCount, likedBy[], dislikedBy[]}` ชื่อจาก username/displayUsername; sticker `reactions:null`; PUT/DELETE sticker ปฏิเสธ `REACTION_NOT_ALLOWED`; creator/FO ไม่มี endpoint กดแทนคนอื่น
- Sheet resize (`PUT .../sheet-layout`) ตรวจ object ทุกชิ้นกับขนาดใหม่ก่อน commit; ถ้ามีวัตถุจะหลุดขอบ → `409 STATE_CONFLICT` (ไม่ย้าย/ย่อวัตถุอัตโนมัติ)
- Board delete: under board lock query objects/reactions, delete `MediaReference` ownerType `board_object_image` ของ objects ทั้งหมด, ลบ Board (cascade objects → reactions), ledger metadata เพิ่ม `objectCount`, `reactionCount`, `mediaReferenceCount` (เหนือ fields เดิมจาก ADR-0135) และ audit `board_delete` มี counts เดียวกัน; Media ต้นฉบับไม่ถูกลบ
- Audit actions ที่ใช้จริง: `board_object_create`, `board_object_update`, `board_object_delete`, `board_object_layer`, `board_object_replace_media`, `board_object_reaction_set`, `board_object_reaction_clear`; targetType `board_object`; changeSummary เก็บเฉพาะ field names/type/revisions/layer/locked/reaction values/counts — ไม่เก็บข้อความ, สี, crop, nickname, ชื่อบอร์ด/URL/เนื้อหา; audit/ledger append-only; validation/permission/locked/conflict ไม่เขียน audit

### 7. Shared code ที่เพิ่ม

- `src/domain/constants/board-objects.ts`, `src/domain/boards/board-object-geometry.ts` (+test), `src/domain/schemas/board-object.ts` (+test)
- `src/server/boards/board-object-access.ts` (+test), `board-media-eligibility.ts` (+test), `board-object-reactions.ts` (+test), `board-object-projection.ts`, `board-objects.ts`, `board-object-lifecycle.ts`, `board-media-uploads.ts`
- routes ใต้ `src/app/api/families/[familyId]/boards/[boardId]/{objects,media-uploads}`; แก้ `board-read.ts` (detail objects/counts, list counts), `boards.ts` (sheet resize object bounds), `board-lifecycle.ts` (delete refs/counts), `media-upload-context.ts` (board authorizer), `media-access.ts` (board context existence), `domain/schemas/board.ts` (BoardListView/BoardDetailView/BoardCountsView), `domain/constants/{api-errors,idempotency}.ts`, `server/http/api-errors.ts`

## หลักฐาน

- Unit: **385 passed / 47 skipped** (123 passed / 14 skipped files) — เพิ่ม 16 tests จาก 369: `src/domain/boards/board-object-geometry.test.ts` 4, `src/domain/schemas/board-object.test.ts` 5, `src/server/boards/board-media-eligibility.test.ts` 3, `src/server/boards/board-object-access.test.ts` 1, `src/server/boards/board-object-reactions.test.ts` 3
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน
- Migration `20261229010000_it013_board_objects` apply dev DB `foundation_dev` สำเร็จ (`prisma migrate deploy`: 15 migrations, all applied); `prisma validate`/`prisma generate` ผ่าน; **ยังไม่ apply production/proof**
- Targeted HTTP smoke `smoke-it013b-board-objects.mjs` (production build + dev DB `foundation_dev`; fixture owner + temp `family_viewer`/`family_editor` users + temp Member + temp profile media fixtures; cleanup temp fixtures ใน `finally`; append-only audit/ledger คงอยู่ใน dev DB):
  - validation: type ผิด, fontSize 7, control char, sticker ratio 120×100, sticker id นอก catalog, image ratio 300×300 กับ media 400×500, image out-of-bounds, video media, memory-draft media, memberId ไม่มีจริง → 422 `VALIDATION_FAILED` ตาม field/field code; ไม่สร้าง object/MediaReference
  - create/read: viewer/editor/owner สร้าง 7 objects ครบ 5 ชนิด (text/sticky/imageA/member_tag/sticker/member_tag/imageB), K1 create replay คืนผลเดิม, `GET board` คืน objects เรียง layer/createdAt/id + `counts:{objects:7,images:2}`, list item counts ตรง, DB `media_reference` ownerType `board_object_image` 2 rows
  - ownership/capability: viewer แก้ text ของตนได้, capability `board.manage_all` allow ให้ editor แก้ text ได้ (creator credit คงเป็น viewer), remove override → editor 403; capability deny viewer → viewer ยังแก้ text ของตนได้ (creator rights) แต่แก้ sticky ของ editor 403; board creator/FO แก้ sticky ของ editor ได้ credit คงเดิม; editor แก้ sticky ของตนได้; viewer แก้ sticky 403; editor layer text 403
  - geometry/crop/replace: crop reset, ratio mismatch 422 `INVALID_ASPECT_RATIO`, out-of-bounds 422 `OUT_OF_BOUNDS`, move, replace-media media2 (ratio 2) fit เป็น 400×200 centered ในกรอบเดิม (x100 y250) crop null + K1 replay + ref เปลี่ยน media2 และ Media เดิมยังอยู่, replace-media บน text 422 `INVALID_OBJECT_TYPE`
  - lock/reactions: lock ผสม transform 422; lock → transform/payload/owner delete/layer 409 `OBJECT_LOCKED`; reaction บน locked ยังได้; editor ปลด reaction ตนเอง; owner unlock → viewer transform ได้; reactions: PUT like ซ้ำไม่เพิ่ม, owner dislike, editor like, viewer switch dislike, DELETE เคลียร์ + DELETE ซ้ำ idempotent, sticker PUT/DELETE 409 `REACTION_NOT_ALLOWED`, body ผิด 422, object ไม่มีจริง 404
  - member_tag/layer: soft-delete temp Member → payload.member เป็น `{memberId:null,nickname:null,alias:null,image:null,placeholder:true,reason:"deleted"}`, owner retarget ไป mink สำเร็จ; sticky `layer:"back"` ได้ต่ำกว่า object อื่นทั้งหมด, text `layer:"front"` ได้สูงสุด, ordering detail ตรง
  - media upload context: `POST .../boards/{boardId}/media-uploads` (viewer, purpose `board_object_image`) 201 + `uploadAuthorization.url` (ไม่ log URL), K1 replay 201 ตัด `uploadAuthorization` ออก, DB upload row 1 แถว context board/boardId; purpose ผิด 422; บอร์ด archived 409 `BOARD_ARCHIVED`
  - placeholders/archive: media2 hidden → imageA payload.media `{mediaId:null,placeholder:true,reason:"hidden",width:null,height:null}`; consentHold true → reason `consent_hold`; คืน visible/consentHold false กลับแสดง mediaId; archive อ่าน objects ได้แต่ create/PATCH/delete/replace/reaction/media-upload 409 `BOARD_ARCHIVED`; unarchive กลับมาแก้ได้
  - delete/ledger: editor ถูกถอด membership → GET/PATCH 404 และ reaction editor ถูกซ่อนจาก counts/names (likeCount 0, dislikeCount 1 จาก owner); imageA delete 204 + K1 replay 204 + MediaReference ลบ 0 + Media media1/media2 ยังอยู่; board delete 204 + replay 204 + GET 404 + board_object/reaction/media_reference ของบอร์ดเป็น 0 + Media fixtures 4 ยังอยู่; deletion_ledger 1 row metadata `{previousStatus:"active",creatorUserId,boardRevision:3,spaceRevision:1,theme:"good_day",quotaCountReturned:1,objectCount:6,reactionCount:3,mediaReferenceCount:1}`
  - audit: 34 rows exact action counts — `board_create`1, `board_object_create`7, `board_object_update`11, `board_object_layer`2, `board_object_replace_media`1, `board_object_delete`1, `board_object_reaction_set`6, `board_object_reaction_clear`2, `board_archive`1, `board_unarchive`1, `board_delete`1 — changeSummary ไม่มีข้อความ/ชื่อบอร์ด/media/path; ทั้ง 3 browser sessions ไม่มี page errors
- **ยังไม่ได้รัน:** full e2e/integration suites, full axe/device/Firefox/Safari/200% zoom, load/concurrency/free-tier capacity proof, real sticker artwork/license review, Board upload media library/hide flow, production/proof migration deploy

## ข้อจำกัด / ต่อไป

- ยังไม่มี realtime active edit session/busy/commands/Undo/Presence/snapshot/cursor (IT-014), UI Boards/editor/M4 (IT-013C/D), sticker artwork/license จริง, source hide/unhide + media-library inclusion ของ Board uploads (IT-011/013C)
- ค่า validation/transform/sticker catalog/upload rules เป็น assumption ของ IT-013B (OPEN-08) ยังไม่ใช่ final freeze; board upload media ยังไม่ปรากฏในคลังกลาง
- ยังไม่ deploy migration นี้ขึ้น production/proof; ยังไม่รัน full e2e/integration/axe/device/concurrency/free-tier capacity proof
- โค้ด committed แยก topic เป็น `39dbb25` (feat) + docs commit นี้; ถัดไปคือ IT-013C/D UI + M4 และ IT-014 Realtime — ยังไม่เริ่มในรอบ IT-013B
