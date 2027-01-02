# ADR-0226 — IT-017 increment 10: Tree PDF export backend routes and service

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `0b49c69`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0225](0225-it017-tree-pdf-renderer-core.md), [ADR-0214](0214-it017-user-export-backend-increment-1.md), [ADR-0215](0215-it017-family-export-backend-increment-2.md), [ADR-0216](0216-it017-export-cleanup-retention-increment-3.md), [ADR-0014](0014-shared-tree-layout-and-personal-view.md), [api-access-export-contract.md](../api-access-export-contract.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-017 increment 9 (renderer core, ADR-0225) เป็น **increment 10 backend API**: เพิ่ม routes/services สำหรับ tree PDF ตาม contract (`POST /api/families/{familyId}/tree/exports`, `GET .../tree/exports/{exportId}`, `POST .../tree/exports/{exportId}/download`) — สมาชิก Family active ทุกคนรวม **Viewer** ส่งออก/ดาวน์โหลดผังที่ตนมีสิทธิ์ดูได้ (ไม่ใช้ `export.family` ของ FO/SA และไม่ใช่ ZIP export)
- ใช้ **ExportJob เดิม** (kind `tree_pdf`, format `pdf`; partial unique active slot ต่อ actor ร่วมกับ user/family export), TTL 7 วัน, `options` เก็บ scope input, cleanup Worker เดิมลบไฟล์ expired/failed — **ไม่มี schema/migration/dependency/Worker/UI change**
- Reauth assumption: create ใช้ `requireFreshUserSession` (fresh ≤10 นาที) ตาม cross-cutting export actions; download ใช้ `requireCurrentUserSession` + origin/CSRF + ตรวจสิทธิ์ปัจจุบันทุกครั้ง; screen contract ระบุ reauth policy ยังรอ freeze — บันทึกเป็น assumption ให้ยืนยันภายหลัง
- **ไม่อยู่ในรอบนี้:** tree PDF UI/preview/scope selector/ปุ่มดาวน์โหลด, รูปโปรไฟล์/ภาพใน PDF, list route ของ tree PDF, cancel/delete, visual/Thai shaping QA, production deploy/font packaging proof

## การตัดสินใจ / Implementation

1. **Schema (`src/domain/schemas/tree.ts`):** `treeExportCreateSchema` strict —
   `{ scope: "whole" | "branch" | "generation_range", rootContext?: "family" | "group", groupContext?: uuid, generationFrom?: int 0..99, generationTo?: int 0..99 }`
   - `whole`: ห้าม rootContext/groupContext/generation fields
   - `branch`: เลือก context ได้; `rootContext:"group"` ต้องมี `groupContext`, `rootContext` อื่นห้ามมี groupContext; ห้าม generation fields
   - `generation_range`: ต้องมี generationFrom/generationTo (from ≤ to); ห้าม root/group context
2. **Idempotency/storage/helper:**
   - `IDEMPOTENCY_ACTIONS.createTreeExport = "families.tree.exports.create"` (K2 required **Idempotency-Key**; replay authorize ตรวจ `requireFamilyReadAccess`; payload hash = scope input; targetContext = familyId)
   - `createTreeExportArtifactKey` → `exports/family/<familyId>/<exportId>/tree.pdf`
   - `createQueuedExportJob` รับ optional `options` (Prisma JSON) เก็บ scope input ใน ExportJob.options (ไม่กระทบ caller เดิม)
3. **Model loader (`src/server/exports/tree-pdf-export.ts`):** `loadTreePdfModelForScope({ db, actor, familyId, input, now? })` — ตรวจ `requireFamilyReadAccess` (FO/Editor/Viewer/SA ตาม membership ปัจจุบัน; non-member 404, invalid UUID 404), `loadActiveFamilyGraph` + siblingOrder, `computeTreeLayout`:
   - **whole:** rootMemberIds = active members ทั้งหมด → ผังทั้งครอบครัว (ทุก active member)
   - **branch:** root ตาม `TreeRoot` ของ family (`scopeKey:"family"`) หรือ group (`rootContext:"group"` + group ต้องอยู่ family นั้น + `scopeKey:"group:<id>"`); ถ้า root ยังไม่ตั้ง → members ว่าง (PDF empty state); scopeLabel "สาขา" / "สาขา: <ชื่อกลุ่ม>"
   - **generation_range:** ใช้ whole layout แล้วกรอง specific effectiveGeneration ตาม `[generationFrom, generationTo]`, กรอง relationships ที่ปลายทั้งสองอยู่ในชุด, normalize row/column/position/layout metrics ให้เริ่มที่ 0; scopeLabel "ช่วงรุ่น X–Y" (Thai digits)
   - map graph members → `TreePdfMemberView` (nickname/alias/birth/death/lifeStatus/effectiveGeneration/position) + relationships (kind/subtype/roleLabel) → `TreePdfModel`; **source digest** SHA-256 ของ `{familyId, familyName, scope input, members, relationships, layout}` (ไม่รวม timestamp) — ใช้ invalidate เมื่อข้อมูลผัง/ชื่อครอบครัว/scope เปลี่ยน
4. **Service (`src/server/exports/tree-pdf-export.ts`):**
   - `createTreePdfExportJob({ db, storage, actor, familyId, input, requestId, now? })`: load model ก่อน (ให้ 403/404/422 เกิดก่อนสร้าง job) → `createQueuedExportJob` (active slot ร่วม/audit create) → `renderTreePdf` → ตรวจ `EXPORT_MAX_ARTIFACT_BYTES` → put R2 artifact (`application/pdf`) → update job ready (`artifactKey`, `artifactBytes`, `artifactSha256`, `sourceDigest`, `options`); fail → mark failed + errorCode (`export_failed`/`export_too_large`) + audit `export_failed` (คืน job view failed; route ยังตอบ 202 ตาม pattern existing user/family exports)
   - `getTreePdfExport`: current access + lazy expire actor + find own job (`actorUserId`, familyId, kind tree_pdf, format pdf) → view; ไม่ใช่ของตน/ไม่มี → 404
   - `downloadTreePdfExport`: ตรวจ access ปัจจุบัน (403/404 + audit deny `access_revoked` ถ้ามี job ของตน) → lazy expire + find own job → invalidated/expired/not_ready checks → re-load model จาก `row.options` + digest เทียบ `row.sourceDigest`; ไม่ตรง → transaction mark expired/`invalidationReason:"source_changed"` + audit `export_invalidate` + ลบ R2 artifact best-effort + clear refs + throw 409 `EXPORT_INVALIDATED`; artifact missing/not found/integrity mismatch → audit deny + 404/409 ตามแบบ family export; สำเร็จ → audit `export_download` + คืน bytes `{contentType:"application/pdf", filename:"our-roots-tree-export-<exportId>.pdf"}`
5. **Routes:**
   - `src/app/api/families/[familyId]/tree/exports/route.ts` POST: origin/CSRF guard → `requireFreshUserSession` → `guardExportCreateUserRateLimit` (bucket export create 10/ชม./user ร่วม) → `readJsonBody` + `treeExportCreateSchema` → `executeIdempotentMutation` K2 required → `createTreePdfExportJob` → 202
   - `.../tree/exports/[exportId]/route.ts` GET: `requireCurrentUserSession` → `getTreePdfExport` → 200
   - `.../tree/exports/[exportId]/download/route.ts` POST: origin/CSRF guard → `requireCurrentUserSession` → `downloadTreePdfExport` → 200 binary (`content-type application/pdf`, `content-length`, `content-disposition attachment; filename="..."`, `cache-control private, no-store`, `x-content-type-options nosniff`)

## ไฟล์

- Schema/idempotency/keys/helper: `src/domain/schemas/tree.ts`, `src/domain/constants/idempotency.ts`, `src/server/exports/export-storage-keys.ts`, `src/server/exports/export-job-helpers.ts`
- Service/routes: `src/server/exports/tree-pdf-export.ts` (+ `tree-pdf-export.integration.test.ts`), `src/app/api/families/[familyId]/tree/exports/route.ts`, `.../[exportId]/route.ts`, `.../[exportId]/download/route.ts`
- Docs: ADR-0226, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/Worker/UI change

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **763 passed / 79 skipped** (+2 skipped integration จากไฟล์ใหม่; ไม่มี unit test ใหม่), `pnpm build` ผ่าน
- Targeted integration `tree-pdf-export.integration.test.ts` (dev DB, InMemory storage) **2 passed** (47.87s):
  - whole model 5 members/5 relationships; branch family-root (root m1) เห็น m1,m2,m3,m4 (ไม่รวม m5 ลูกของ partner); branch group-root เห็นเฉพาะ m3 + scopeLabel มีชื่อกลุ่ม; generation_range 2..2 เห็น 3 members gen2 + layout rowCount 1; group ที่ไม่มี/ผิด family → 404; outsider → 404
  - viewer create ready tree_pdf/pdf PDF artifact key `.../tree.pdf` + `options={scope:"whole"}` + audit create 1; create ระหว่าง active → 409; get detail เฉพาะเจ้าของ job (owner/other → 404); download คืน PDF `%PDF-` + `application/pdf` + audit download 1; แก้ชื่อ member → download 409 `EXPORT_INVALIDATED` + job expired/source_changed/artifactKey null + audit invalidate 1; create ใหม่หลัง invalidate สำเร็จ; ลบ membership viewer → download 404 + audit `export_deny` access_revoked 1
- API smoke `smoke-tree-pdf-export-api.mjs` **PASS run2** (production build + dev DB + real R2 + temp owner/viewer/outsider/family 4 members):
  - guards: anon create (valid CSRF no session) 401, anon download 401, outsider create 404, missing Idempotency-Key 400 `IDEMPOTENCY_KEY_REQUIRED`; validation bad scope/missing generationTo/groupContext missing → 422
  - viewer create `{scope:"whole"}` → 202 ready tree_pdf/pdf fileSize 7841; DB artifactKey/sourceDigest/options ถูกต้อง; replay key เดิม → 202 exportId เดิม + audit create 1; key เดิม payload ต่าง → 409 `IDEMPOTENCY_KEY_REUSED`; create ซ้ำขณะ active → 409 `EXPORT_ALREADY_ACTIVE`
  - detail: viewer 200, owner/outsider อื่น 404; download → 200 `application/pdf` + filename `our-roots-tree-export-<id>.pdf` + cache-control private,no-store + nosniff + PDF reload ได้ 1 หน้า + audit download 1
  - แก้ชื่อ member → download 409 `EXPORT_INVALIDATED`; job expired/source_changed/artifactKey+artifactBytes null/audit invalidate 1; create ใหม่ `{scope:"generation_range",1..2}` → 202 ready
  - cleanup jobs/users/families/members/roots/rateLimit = 0
  - หมายเหตุ run1: smoke ยิง unauth POST โดยไม่มี Origin/CSRF จึงได้ 403 จาก guard (เหมือน route mutation อื่น) → แก้ smoke ให้ใช้ anonymous CSRF client เพื่อทดสอบ 401; ไม่ใช่บั๊กแอป
- **ยังไม่รัน:** visual PDF/Thai shaping/print QA, full e2e/integration suites, production deploy/font tracing proof

## ข้อจำกัด / ต่อไป

- **UI ยังไม่ทำ:** ยังไม่มีปุ่ม/หน้า preview/เลือก scope/ดาวน์โหลดในหน้า `/families/[familyId]/tree`; routes เหล่านี้ยังไม่ถูกเรียกจาก UI
- **Async:** create สร้าง PDF synchronously ใน request (เหมือน user/family export ปัจจุบัน) — ผังใหญ่มากอาจใช้เวลา/หน่วยความจำมากบน serverless; ยังไม่มี queue/timeout/limit นอกเหนือ `EXPORT_MAX_ARTIFACT_BYTES` (50 MiB)
- **Scope semantics (assumption):** `whole` = active members ทั้งหมด; `branch` = configured root ของ family/group (root unset → empty PDF); `generation_range` = whole layout filtered ตาม effectiveGeneration แล้ว normalize; ยังต้องยืนยันกับ UI/QA/TR-16 (preview/ขอบเขต)
- **Reauth:** create ต้อง fresh session ≤10 นาที (ตาม export actions อื่น) — contract ระบุ policy ต้อง freeze; viewer ต้อง login ใหม่ถ้า session เก่า; ถ้าต้องการผ่อนปรนต้องมี decision
- **Rate limit:** create ใช้ bucket export create 10/ชม./user ร่วมกับ user/family export (ไม่แยก tree PDF); download ใช้ mutation 120/min/วิ/user + origin/CSRF
- **Digest invalidation:** เปลี่ยนชื่อครอบครัว/สมาชิก/relationship/generation/root/sibling order แล้ว tree PDF เดิม invalidate (409) — ต้องสร้างใหม่; การเปลี่ยนรูป/media ไม่มีผลเพราะยังไม่ embed รูป
- **Visibility/privacy:** ใช้ `readFamilyTree`/active graph rules (active members, deleted excluded, secret/body/media ไม่เข้า PDF); ยังไม่มีรูป/media/consent; SA non-member ผ่าน `requireFamilyReadAccess` ได้; ผู้ถูกถอด membership ถูกปฏิเสธทันที + audit
- ยังไม่ทำ list route (`GET .../tree/exports`), cancel/delete, cleanup DB row retention, portrait images, UI, visual QA; งาน IT-016/IT-018/IT-024/Ops/production migration ยังค้าง
