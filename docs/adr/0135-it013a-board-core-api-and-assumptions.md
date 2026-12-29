# ADR-0135 — IT-013A Board core: schema, metadata/theme/sheet layout, lifecycle API และ assumptions

วันที่: 2026-12-29
สถานะ: implemented + committed 2026-12-29 (code `a9e2432`); migration apply เฉพาะ dev DB `foundation_dev` (ยังไม่ production/proof)
เกี่ยวข้อง: [ADR-0017](0017-family-board-space-and-object-ownership.md), [ADR-0018](0018-family-owner-manages-all-boards.md), [ADR-0019](0019-board-object-edit-reservation-and-safe-undo.md), [ADR-0031](0031-confirmed-permanent-container-deletion.md), [ADR-0038](0038-audit-tiers-and-capability-guard-boundaries.md), [boards.md](../boards.md), [board-acceptance.md](../board-acceptance.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §2, [api-cross-cutting-contract.md](../api-cross-cutting-contract.md), [work-plan.md](../work-plan.md) ขั้น 2, [STATUS.md](../STATUS.md)

## บริบท / ขอบเขต

- หลังผู้ใช้ยืนยันให้เริ่ม Boards หลังปิด 1C.3 (2026-12-29) increment แรกคือ **IT-013A**: Board schema/migration + core metadata/theme/sheet-layout/archive/unarchive/delete API + quota/audit/idempotency + assumptions
- **อยู่ในรอบนี้:** ตาราง/enum `board` ระดับ Family, validation/response projection, routes อ่าน/สร้าง/แก้ metadata/ย้ายขนาดแผ่น/archive/unarchive/ลบถาวร, quota count จาก Board rows, audit, deletion ledger, K1/K2 idempotency, unit tests + targeted HTTP smoke
- **ไม่อยู่ในรอบนี้:** object 5 ชนิด/reaction/MediaReference/schema ของ object (IT-013B), UI/route หน้า Boards (IT-013C/D), realtime/active edit session/commands/Undo/Presence (IT-014), Motion M4, production/proof migration deploy
- ไม่มี dependency/library ใหม่; ใช้ `konva`/`react-konva`/`zustand` ที่มีอยู่แล้วเฉพาะรอบ UI ภายหลัง; ไม่มี `/preview/**` หรือ mock page

## การตัดสินใจ / Implementation

### 1. Schema และ migration

- `prisma/schema.prisma` + `prisma/migrations/20261229000000_it013_board_core/migration.sql`:
  - enum `board_theme` = `memory | good_day | travel`; enum `board_status` = `active | archived`
  - model `Board` (`board`): `id`, `familyId` (FK Family cascade), `creatorUserId` (FK User restrict), `name`, `description?`, `theme` default `memory`, `sheetX/Y` default 0, `sheetWidth` default 960, `sheetHeight` default 640, `boardRevision` default 1, `spaceRevision` default 1, `status` default `active`, `archivedAt?`, `createdAt`, `updatedAt`
  - indexes `[familyId, createdAt]`, `[familyId, status]`, `[creatorUserId]`; checks `board_revisions_check` (revisions ≥1), `board_archive_state_check` (archived ⇔ archivedAt not null), `board_sheet_bounds_check` (bounds ตรงกับ Zod)
  - **ไม่มี** private/group board, board membership, owner แยกจาก creator หรือ object table ในรอบนี้ — บอร์ดเป็น Family-wide ทุกสมาชิก active เห็นเหมือนกัน
- migration นี้ apply กับ dev DB `foundation_dev` แล้วเท่านั้น (ยังไม่ apply production/proof)

### 2. Domain / validation assumptions (server-authoritative และยังเป็นข้อเสนอ)

- constants `src/domain/constants/boards.ts`: `BOARD_THEMES`, `BOARD_STATUSES`, `BOARD_DEFAULTS` (`theme: memory`, sheet `{x:0,y:0,width:960,height:640}`), `BOARD_LIMITS`, `BOARD_AUDIT_ACTIONS`
- `src/domain/schemas/board.ts` (Zod strict): `createBoardInputSchema` (`name` บังคับ trim 1–80, `description?` trim 1–500/null, `theme?` 3 ค่า), `updateBoardInputSchema` (ต้องมีอย่างน้อย 1 field + `expectedBoardRevision`), `boardSheetLayoutInputSchema` (`x/y` ±100000, `width` 320–4096, `height` 240–4096, int, `expectedSpaceRevision`), `boardLifecycleInputSchema` (`expectedBoardRevision`, `confirmActiveEdits?: true`), `deleteBoardInputSchema` (`confirmPermanent: true`, `expectedBoardRevision`), `listBoardsQuerySchema` (`cursor?`, `limit?` 1–100), view types `BoardView`/`BoardListData`/`BoardSheetView`/`BoardCreatorView`
- ชื่อ/คำอธิบายเป็น plain text trim + NFC; ค่า validation/ขนาด/ขอบเขตข้างต้นเป็น **assumption ชั่วคราวของ IT-013A** (ADR นี้) ให้ UI/QA/contract ปรับได้โดยไม่ลด guard ฝั่ง server
- `BoardView`: `boardId`, `familyId`, `name`, `description`, `theme`, `status`, `archived`, `sheet`, `boardRevision`, `spaceRevision`, `creatorUserId`, `creator:{userId, displayName}`, `createdAt`, `updatedAt`, `archivedAt` — ยังไม่คืน object/media counts (จะเพิ่มพร้อม IT-013B)
- list เรียง `createdAt asc, id asc`, default limit 20/max 100, cursor signed HMAC ผูก actor+family, ไม่มี total count

### 3. สิทธิ์และสถานะ

- อ่าน list/detail: สมาชิก Family ที่ active ทุกคน (รวม Viewer), archived อ่านได้; ผู้ไม่มี membership/นอก Family ได้ 404 generic; Super Admin ที่ไม่ใช่สมาชิกไม่ bypass
- สร้าง: สมาชิก active ทุกคนรวม Viewer; ตรวจ quota count `boards` (default ceiling 5 ต่อ User/Family รวม archived) ด้วย `assertQuotaAllowsNewItem` ใน transaction เดียวกับ insert/audit; ไม่มี private/group option
- จัดการ metadata/theme/sheet/archive/unarchive/delete: ผู้สร้างบอร์ด **หรือ** ผู้ถือ effective capability `board.manage_all` (FO preset) จาก `resolveBoardCanManage({ isCreator, hasBoardManageAll })`; สิทธิ์ผู้สร้างไม่ถูกลบด้วย capability deny (CAP-OV-13); ตรวจ membership/actor สดใหม่ทุก mutation
- archived อ่านได้ทุกสมาชิก แต่ mutation ของผู้จัดการถูกปฏิเสธ `409 BOARD_ARCHIVED`; archive ซ้ำ/ unarchive บอร์ด active → `409 STATE_CONFLICT`; revision ไม่ตรง → `409 REVISION_CONFLICT`; ไม่มีสิทธิ์จัดการ → `403 ACTION_FORBIDDEN`; ไม่พบ/ข้าม Family → `404 NOT_FOUND_OR_NO_ACCESS`
- `confirmActiveEdits?: true` รับไว้เพื่อความเข้ากันได้ล่วงหน้า; IT-013A ยังไม่มี active edit session จึงยังไม่เกิด `ACTIVE_EDITS_CONFIRM_REQUIRED` (จะผูกจริงพร้อม objects/realtime)

### 4. Routes และ revision semantics

| Route | Idempotency | Response / behavior |
| --- | --- | --- |
| `GET /api/families/{familyId}/boards` | K0 | `BoardListData`; `?cursor=&limit=`; archived รวมใน list |
| `POST /api/families/{familyId}/boards` | K1 optional | `201 BoardView`; defaults ตาม `BOARD_DEFAULTS`; `409 QUOTA_COUNT_FULL` |
| `GET /api/families/{familyId}/boards/{boardId}` | K0 | `BoardView` รวม archived |
| `PATCH /api/families/{familyId}/boards/{boardId}` | K1 optional | `200 BoardView`; bump `boardRevision` เท่านั้น; เปลี่ยน theme ไม่แตะ sheet/spaceRevision/objects |
| `PUT /api/families/{familyId}/boards/{boardId}/sheet-layout` | K1 optional | `200 BoardView`; bump `spaceRevision` เท่านั้น; ไม่ bump `boardRevision` |
| `POST .../{boardId}/archive` | K2 required | `200 BoardView`; status archived + archivedAt + bump `boardRevision`; `spaceRevision`/sheet คงเดิม |
| `POST .../{boardId}/unarchive` | K2 required | `200 BoardView`; status active + archivedAt null + bump `boardRevision`; คงเนื้อหา/sheet/spaceRevision/creator |
| `DELETE .../{boardId}` | K2 required | `204`; ลบถาวรไม่มี restore; คืน quota count ครั้งเดียว; ลบได้ทั้ง active/archived ตาม `expectedBoardRevision` ปัจจุบัน |

- `Idempotency-Key` header ตาม engine เดิม: K1 optional (ถ้าส่งต้องถูก regex; replay คืนผลเดิมไม่ execute ซ้ำ; payload ต่าง → `409 IDEMPOTENCY_KEY_REUSED`), K2 required (ขาด → `400 IDEMPOTENCY_KEY_REQUIRED`, key ผิด → `400 INVALID_IDEMPOTENCY_KEY`); validation error ไม่เก็บ replay
- replay guard:
  - create → active membership + board ยังอยู่ + actor เป็นผู้สร้าง
  - update/sheet/archive/unarchive → active membership + board ยังอยู่ + ยังมีสิทธิ์จัดการปัจจุบัน; replay ไม่ตรวจสถานะ archived ซ้ำเพราะไม่ execute ใหม่
  - delete → active membership เท่านั้น (row ถูกลบแล้ว) โดย key ผูก actor อยู่แล้ว
- `requireFreshUserSession` + `guardMutationOrigin` ใช้กับทุก mutation; GET ใช้ `requireCurrentUserSession`; response `Cache-Control: no-store` (รวม 204)
- idempotency actions: `families.boards.{create,update,sheetLayout,archive,unarchive,delete}`

### 5. Delete / quota / audit

- DELETE ต้อง `confirmPermanent: true` + `expectedBoardRevision`; ตรวจสิทธิ์/สถานะก่อน; ลบ Board row + เขียน `DeletionLedger` (`entityType: "board"`, `kind: "permanent_delete"`) + audit ใน transaction เดียวกัน; ไม่มี route restore/trash
- `DeletionLedger.metadata` เก็บเฉพาะ metadata: `previousStatus`, `creatorUserId`, `boardRevision`, `spaceRevision`, `theme`, `quotaCountReturned: 1` — ไม่เก็บ name/description หรือเนื้อหา
- **อัปเดตโดย IT-013B ([ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md)):** เมื่อมี objects แล้ว board delete จะลบ MediaReference ของ image objects และเพิ่ม `objectCount`/`reactionCount`/`mediaReferenceCount` ใน ledger/audit; sheet resize ตรวจ bounds ของ objects และคืน `409 STATE_CONFLICT` ถ้าวัตถุจะหลุดขอบ; `GET board`/list เพิ่ม objects/counts — รายละเอียดใน ADR-0136
- `resolveQuotaUsage` นับ `board` rows ตาม `familyId + creatorUserId` (รวม archived); การลบจึงคืน count ทันที; replay ไม่คืนซ้ำ (row ไม่มีแล้ว/ledger เดียว)
- audit actions ที่ใช้จริง: `board_create`, `board_update`, `board_sheet_layout`, `board_archive`, `board_unarchive`, `board_delete` (targetType `board`, targetId boardId; changeSummary มี field names/theme/sheet/revisions/status เท่านั้น ไม่มีชื่อ/คำอธิบาย); audit/ledger เป็น append-only; audit ไม่ถูกเขียนเมื่อ validation/permission/revision ล้มเหลว
- FK `deletionLedger`/audit ไม่ได้ผูก Board เพื่อให้เก็บหลักฐานหลังลบ; object/reaction tables ใน IT-013B จะ FK ไป `board` แบบ cascade (ยังไม่สร้างรอบนี้)

### 6. Shared code ที่เพิ่ม

- `src/domain/constants/boards.ts`, `src/domain/schemas/board.ts` (+`board.test.ts`)
- `src/server/boards/board-projection.ts` (+test: `projectBoard`, `boardCreatorSelect`)
- `src/server/boards/board-access.ts` (+test: `resolveBoardCanManage`, `canManageBoard`, `loadBoardOrThrow`, `requireManagedBoard`, `assertBoardActive`, `assertBoardManageReplayAccess`, `boardActorRoleSummary`)
- `src/server/boards/board-read.ts` (`listBoards`, `getBoard`, `assertBoardCreateReplayAccess`)
- `src/server/boards/boards.ts` (`createBoard`, `updateBoard`, `updateBoardSheetLayout`)
- `src/server/boards/board-lifecycle.ts` (`archiveBoard`, `unarchiveBoard`, `deleteBoard`, `assertBoardLifecycleReplayAccess`, `assertBoardDeleteReplayAccess`)
- routes ใต้ `src/app/api/families/[familyId]/boards/**`; แก้ `src/domain/constants/api-errors.ts` (`BOARD_ARCHIVED`), `src/server/http/api-errors.ts` (`boardArchivedError`), `src/domain/constants/idempotency.ts` (+6 actions), `src/server/quotas/quota-usage.ts` (count `board`)

## หลักฐาน

- Unit: **369 passed / 47 skipped** (118 passed / 14 skipped files) — เพิ่ม `src/domain/schemas/board.test.ts` 6 tests, `src/server/boards/board-projection.test.ts` 2 tests, `src/server/boards/board-access.test.ts` 4 tests (รวม +12 จาก 357)
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน
- Migration `20261229000000_it013_board_core` apply dev DB `foundation_dev` สำเร็จ (`prisma migrate deploy`: 14 migrations, all applied); `prisma validate`/`prisma generate` ผ่าน; **ยังไม่ apply production/proof**
- Targeted HTTP smoke `smoke-it013a-boards.mjs` (production build + dev DB `foundation_dev`; fixture owner + temp `family_viewer`/`family_editor` users; `auth_rate_limit` cleared; cleanup temp users/boards ใน `finally`; append-only audit/ledger คงอยู่ใน dev DB):
  - auth/create/list/get: unauth GET 401 `UNAUTHENTICATED`; owner create A 201 (trim/NFC/theme/defaults), K1 replay 201 ได้ body เดิม, key เดิม payload ต่าง 409 `IDEMPOTENCY_KEY_REUSED`; create B ไม่ส่ง key ได้ default `memory`/description null/960×640; viewer create V 201 (`travel`/null); list เรียง `createdAt/id asc`, limit=2 ได้ 2 หน้า, cursor ของ owner ใช้กับ viewer 400 `INVALID_CURSOR`, `limit=101`/unknown field/theme ผิด 422
  - metadata/sheet: PATCH A ไม่ส่ง key + keyed replay (`boardRevision` 1→3, เปลี่ยน name/description/theme, `spaceRevision`/sheet/creator คงเดิม); stale 409 `REVISION_CONFLICT`; patch ว่าง/unknown field 422; sheet PUT keyed replay (`spaceRevision` 1→2, `boardRevision` 3 คงเดิม), stale conflict 409, bounds x/width 422, viewer 403
  - lifecycle B: archive ไม่ส่ง key 400 `IDEMPOTENCY_KEY_REQUIRED`/key ผิด 400/`confirmActiveEdits:false` 422; archive 200 (`archivedAt`, `boardRevision` 2, sheet/`spaceRevision` คงเดิม), replay ได้ผลเดิม; archived GET เป็น viewer ได้; archived PATCH/sheet 409 `BOARD_ARCHIVED`; archive ซ้ำ/unarchive active 409 `STATE_CONFLICT`; unarchive stale 409, valid 200 (`active`, `archivedAt` null, `boardRevision` 3), replay เหมือนเดิม; re-archive แล้ว DELETE ได้
  - delete/quota: confirm false 422, ไม่มี K2 400, stale revision 409; valid DELETE archived B 204 (no body, `no-store`) + replay 204; GET B 404; viewer สร้าง V, FO update/archive/unarchive, viewer (creator) update ต่อได้; viewer ลบ V 204 + replay 204, quota boards ของ viewer 1→0 และ replay ไม่ลดซ้ำ, GET/PATCH V 404; editor สร้างครบ 5 (ceiling 5) แล้วครั้งที่ 6 409 `QUOTA_COUNT_FULL`, audit create =5; owner (FO) ลบ E1 ของ editor 204 คืน quota editor 5→4, editor สร้างใหม่ได้ 5
  - permissions: viewer/editor PATCH/sheet บอร์ดของ owner 403 และ editor archive/delete A 403; FO จัดการ/archive/unarchive บอร์ดของ viewer ได้โดย creator credit คงเดิม; capability override `deny` viewer → viewer ยังแก้บอร์ด V ของตนได้ (creator rights) แต่แก้ A ไม่ได้ 403; เปลี่ยนเป็น `allow` → viewer แก้ A ได้ 200 (creator ยังเป็น owner, sheet/spaceRevision คงเดิม); ลบ override → 403 อีกครั้ง; ถอด membership editor → existing session GET/POST ได้ 404
  - audit/ledger: audit ของ target ทั้งรอบมี 24 rows, action counts ต่อบอร์ดตรง (A create1/update3/sheet1; B create1/archive2/unarchive1/delete1; V create1/update3/archive1/unarchive1/delete1; E1 create1/delete1; editor create รวม 6), outcome success ทั้งหมด, `changeSummary` ไม่มีชื่อ/คำอธิบายบอร์ด; deletion ledger มี 3 rows (B archived, V active, E1 active) บอร์ดละ 1 row, metadata เฉพาะ `previousStatus/creatorUserId/boardRevision/spaceRevision/theme/quotaCountReturned:1` ไม่มี name/description; ทั้ง 3 browser sessions ไม่มี page errors
- **ยังไม่ได้รัน:** full e2e/integration suites, full axe/device/Firefox/Safari/200% zoom, load/concurrency/free-tier capacity proof, R2/media flow, production/proof migration deploy

## ข้อจำกัด / ต่อไป

- ยังไม่มี object/reaction/media reference counts (IT-013B), UI (IT-013C/D), realtime/edit session/commands (IT-014), M4
- ค่า validation/ขอบเขต/ข้อความ error เป็น assumption ของ increment นี้ ยังไม่ใช่การ freeze contract/product decision ใหม่; `confirmActiveEdits` ยังไม่มี edit session จริงในรอบนี้
- ยังไม่ deploy migration นี้ขึ้น production/proof; ยังไม่รัน full e2e/integration/axe/device/concurrency/free-tier capacity proof
- โค้ด committed แยก topic เป็น `a9e2432` (feat) + docs commit นี้; ถัดไปคือ IT-013B objects/reactions/MediaReference — ยังไม่เริ่มในรอบ IT-013A
