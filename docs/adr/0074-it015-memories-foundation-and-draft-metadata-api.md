# ADR-0074 — IT-015 Slice 1: Memories foundation schema and draft metadata API

วันที่: 2026-12-25
สถานะ: committed 2026-12-25 (`3653548`) — implemented + local checks; migration apply dev DB เท่านั้น (production/proof ยังไม่ deploy); เพิ่ม schema/migration + API routes
เกี่ยวข้อง: [ADR-0021](0021-story-published-edition-and-working-draft.md), [ADR-0022](0022-story-creator-and-family-owner-editing.md), [ADR-0024](0024-memories-audience-and-likes.md), [ADR-0031](0031-confirmed-permanent-container-deletion.md), [ADR-0034](0034-profile-image-sources-and-derived-life-book.md), [stories.md](../stories.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §3, [coding-conventions.md](../coding-conventions.md), [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- Ticket 15/23 และ ADR-0021/0022/0024/0031 ยืนยันโมเดล Memories แล้ว แต่ยังไม่มี schema/service/route จริงใน repo (Life Book resolver คืน `[]` จนถึง IT-015)
- ข้อตกลงหลัก:
  - working draft แยกจาก published edition (`draftRevision`/`publishedRevision`/`statusRevision`); แก้ draft ไม่เปลี่ยนฉบับผู้ชมจน publish ใหม่ (ADR-0021)
  - active Family member ทุกคนรวม Viewer สร้าง Memories ของตนได้; ผู้สร้างหรือ Family Owner ที่ผ่านขอบเขตผู้ชมแก้/จัดการ; ไม่มี published private/allowlist (ADR-0022/0024)
  - ผู้ชม published/archived มีสองแบบ: `"family"` หรือหนึ่งกลุ่มที่ผู้สร้างอยู่; Family Owner ไม่ bypass กลุ่ม; archived read-only (ADR-0024)
  - ลบ Memories ถาวรไม่มี restore ตาม ADR-0031 (ทำใน slice ถัดไป)
  - quota count ต่อ User ต่อ Family ค่าเริ่มต้น 5 Memories รวม draft/archive/sealed; Memories ผสม ≤20 รูป + 2 คลิป (≤10 นาที/คลิป) — slice นี้ใช้ quota count สำหรับ création และยังไม่เพิ่ม scenes/media caps
- ยังไม่มี Memory model, `quota-usage` resolver (คืน 0 ทุกฟีเจอร์), route `/api/families/{familyId}/memories`, หรือ UI Memories

## การตัดสินใจ (Slice 1 scope)

1. **Schema + migration `20261225040000_it015_memories_foundation`:**
   - Enums: `MemoryStatus` (`draft`/`published`/`archived`), `MemoryCategory` (`family_activities`/`travel`/`special_occasions`/`daily_life`/`other`), `MemoryTheme` (`photo_book`/`polaroid`/`simple`), `MemoryFormat` (`album`/`scene`), `MemoryAudienceType` (`family`/`group`), `EventDatePrecision` (`unknown`/`year`/`month`/`day`)
   - Model `Memory`: id/familyId/creatorUserId (credit immutable), title?, description?, eventPrecision/eventYear/eventMonth/eventDay (ปี พ.ศ. 1–9999), category/theme/format (defaults `family_activities`/`photo_book`/`album`), audienceType/audienceGroupId (default `family`), coverMediaId?, status (default `draft`), draftRevision (default 1), publishedRevision?, statusRevision (default 1), timestamps
   - FK: family Cascade, creator User Restrict, audience group Restrict, cover Media SetNull; indexes `(familyId,status,updatedAt)`, `(familyId,creatorUserId)`, `(audienceGroupId)`; domain CHECK constraints สำหรับ event date/audience/revisions
   - ยังไม่สร้างตาราง `MemoryScene`, `MemoryPublishedEdition`/`MemoryPublishedScene`, `MemoryLike`, `MemoryTag`, `MemoryTagGuard` — slice นี้โฟกัส container/draft metadata; ตารางเหล่านี้จะมาใน slice ถัดไป (migration แยก) เพื่อไม่ผูกดีไซน์ scenes/tags/publish ล่วงหน้าก่อนข้อตกลงชัด
   - นำ migration ไปใช้กับ dev DB (`foundation_dev`) แล้วผ่าน `prisma migrate deploy`; production/proof DB ยังไม่ deploy
2. **Domain constants/schemas (`src/domain/constants/memories.ts`, `src/domain/schemas/memory.ts`):**
   - `MEMORY_*` catalogs/defaults, `MEMORY_EVENT_YEAR_BOUNDS` 1–9999, `MEMORY_AUDIT_ACTIONS` (`memory_create`, `memory_draft_update`)
   - `MEMORY_LIMITS` ชั่วคราว: title ≤120, description ≤2000 (frozen contract ต้องมี max length แต่ค่าตัวเลขยังเปิดให้ QA/UX ยืนยัน; บันทึกเป็น provisional)
   - `memoryEventDateSchema`: discriminated union `unknown`/`year`/`month`/`day`; ปฏิเสธ component เกิน precision, เดือน 1–12, วันที่ต้องมีอยู่จริงในเดือนนั้นตามปี พ.ศ. ( leap = ปี ค.ศ. year-543)
   - `memoryAudienceSchema`: `"family"` หรือ `{ type: "group", groupId: uuid }`
   - `createMemoryInputSchema` และ `updateMemoryDraftInputSchema` (strict; update ต้องมี `expectedDraftRevision` + อย่างน้อยหนึ่ง draft field; รองรับ `null` เพื่อล้าง nullable fields)
   - `tagMemberIds` ยังไม่อยู่ใน schema รอบนี้ (จะมาพร้อม MemoryTag/self-untag guard) — ส่งเข้ามาจะได้ 422 `UNKNOWN_FIELD`
3. **Service (`src/server/memories/memories.ts`) + routes:**
   - `POST /api/families/{familyId}/memories` — สร้าง draft; require active Family membership (รวม Viewer); `assertQuotaAllowsNewItem(feature:"memories")` ก่อน insert; ตรวจ audience group ต้องอยู่ Family เดียวกันและ **ผู้สร้างเป็นสมาชิกกลุ่ม** (CREATOR_NOT_IN_GROUP/GROUP_NOT_FOUND); ตรวจ `coverMediaId` ต้องเป็น Media ใน Family, ไม่ hidden, ไม่ consentHold (media ready/status ยังไม่บังคับใน draft); ค่า default ตาม catalog; audit `memory_create` (ไม่เก็บข้อความ/ชื่อ-คำอธิบายใน audit); K1 idempotency
   - `GET /api/families/{familyId}/memories/{memoryId}` — active Family member; draft เห็นเฉพาะผู้สร้าง หรือ Family Owner ที่ผ่าน audience scope (family/กลุ่ม), คนอื่น 404; published/archived เห็นตาม audience ปัจจุบัน (family หรือสมาชิกกลุ่ม; Family Owner ไม่ bypass กลุ่ม); archived อ่านได้แต่แก้ไม่ได้; K0 read
   - `PATCH /api/families/{familyId}/memories/{memoryId}/draft` — ผู้สร้าง หรือ Family Owner ที่ผ่าน audience scope; archived → 409 `STATE_CONFLICT`; ตรวจ `expectedDraftRevision` → 409 `REVISION_CONFLICT`; อัปเดต title/description/eventDate/category/theme/format/audience/coverMediaId; ตรวจ audience group ด้วย `creatorUserId` ของ Memory; bump `draftRevision` + audit `memory_draft_update` (เฉพาะชื่อ field/revision ไม่เก็บเนื้อหา); K1 idempotency
   - Replay authorization: create replay ต้องเป็น creator + active member; draft update replay ต้องยังมี edit permission
4. **Quota usage (`quota-usage.ts`):** default resolver นับ `memory` rows ต่อ `(familyId, creatorUserId)` (ทุกสถานะ) แทน 0 สำหรับ memories; boards/capsules ยังคง 0 จนมีโมเดล; `setQuotaUsageResolverForTests` ยังใช้ได้
5. **Idempotency:** เพิ่ม `IDEMPOTENCY_ACTIONS.memoryCreate = "families.memories.create"` และ `memoryDraftUpdate = "families.memories.draftUpdate"` (K1 optional key)
6. **ไม่เพิ่ม dependency/library; ไม่แก้ API contract เดิม; ไม่มี UI ในรอบนี้** — UI Memories จะเป็น increment ถัดไปหลัง API/scenes/publish พร้อม

## ไฟล์ (เพิ่มจาก `1eedb5f`; committed `3653548`)

- Schema/migration: `prisma/schema.prisma` (`Memory` + enums + inverse relations family/user/group/media), `prisma/migrations/20261225040000_it015_memories_foundation/migration.sql`
- Domain: `src/domain/constants/memories.ts`, `src/domain/schemas/memory.ts` + `memory.test.ts`, `src/domain/constants/idempotency.ts`
- Server/API: `src/server/memories/memories.ts` + `memories.test.ts`, `src/server/quotas/quota-usage.ts`, `src/app/api/families/[familyId]/memories/route.ts`, `src/app/api/families/[familyId]/memories/[memoryId]/route.ts`, `src/app/api/families/[familyId]/memories/[memoryId]/draft/route.ts`
- Docs: ADR-0074 (ใหม่), `.scratch/it-015/spec.md` (ใหม่), STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **212 passed / 46 skipped** (64 passed / 14 skipped files; +8 unit tests ใหม่: `memory.test.ts` 6 + `memories.test.ts` 2)
- Migration `20261225040000_it015_memories_foundation` apply กับ dev DB `foundation_dev` สำเร็จ (`prisma migrate deploy`); **ยังไม่ deploy production/proof**
- ไม่ได้รัน `pnpm test:e2e` / integration suites ตามกฎ lightweight testing (2026-12-25)
- **HTTP smoke (production build + dev DB, Playwright page.evaluate fetch พร้อม session fixture):**
  - `POST /memories {}` → 201; defaults `category=family_activities`, `theme=photo_book`, `format=album`, `audience="family"`, `eventDate={precision:"unknown"}`, `status=draft`, `draftRevision=1`, `statusRevision=1`
  - `PATCH /memories/{id}/draft` เต็มรูปแบบ (title/description/eventDate day 2567-12-25/category travel/theme polaroid/format scene/coverMediaId fixture media) → 200, `draftRevision=2`; `GET /memories/{id}` → 200 ข้อมูลตรง; `GET` ซ้ำหลัง update ตรง
  - `PATCH` ด้วย `expectedDraftRevision:1` → 409 `REVISION_CONFLICT`
  - eventDate 30 ก.พ. 2567 → 422 fieldErrors `eventDate.day`; `tagMemberIds` → 422 `UNKNOWN_FIELD` (+body INVALID_VALUE); patch ไม่มี draft field → 422 `body`; coverMediaId ไม่มีจริง → 422 `coverMediaId INVALID_MEDIA`; audience group ไม่มีจริง → 422 `audience GROUP_NOT_FOUND`
  - Idempotency: POST เดิมด้วย Idempotency-Key เดิมสองครั้ง → 201 ทั้งคู่ memoryId เดียวกัน
  - Quota: หลังสร้างสำเร็จ 2 รายการ (empty + idempotent) สร้างเพิ่มได้อีก 3 รายการ (201×3) รวม 5; ครั้งที่ 6 → 409 `QUOTA_COUNT_FULL` (ceiling default 5)
  - `GET /memories/{id}` ไม่มี session → 401; `pageerror` ว่าง
  - Cleanup: restore backup (`memory` 0 rows, `quota` 0 rows, `auth_rate_limit` cleared); append-only audit/idempotency rows คงอยู่ตามข้อกำหนด; fixture 13 active members เดิมไม่เปลี่ยน
  - หมายเหตุ: smoke ใช้ fixture user เดียว (creator=custodian family owner) — ยังไม่ทดสอบสิทธิ์อีกบทบาทผ่าน UI/API (เช่น Viewer/FO นอกกลุ่ม, archived read-only) ใน smoke; unit tests ครอบคลุม schema/projection; service authorization ตรวจด้วยโค้ด/typecheck
- Dev server: production build ใหม่ `pnpm start` ที่ `http://localhost:3000` (`health 200`)

## ข้อจำกัด / งานถัดไป

- ยังไม่มี scenes/media attachments (`POST/PATCH/DELETE .../draft/scenes`, reorder, MemoryScene, MemoryReference/MediaReference), upload context `memory_draft`, media caps (≤20 รูป + 2 คลิป/≤10 นาที/คลิป)
- ยังไม่มี tags (`tagMemberIds`), self-untag + tag consent guard (`MemoryTag`/`MemoryTagGuard`), published edition/scenes (`MemoryPublishedEdition`/`MemoryPublishedScene`), publish/unpublish/archive/unarchive, permanent delete/no-restore (ADR-0031), Like (`PUT/DELETE .../like`), list/cursor/filter (`GET /memories`), UI หน้า Memories/Life Book integration
- `coverMediaId` ตรวจเฉพาะ Media ใน Family/ไม่ hidden/ไม่ consentHold; ยังไม่สร้าง `MediaReference` (enum ยังไม่มี `memory_cover`) และยังไม่บังคับ ready/প্রเภท/Media caps — จะผูกกับ media reference/cleanup slice
- Published/archived visibility code มีใน service แต่ยังไม่มี endpoint เปลี่ยนสถานะ; ยังไม่ทดสอบสิทธิ์หลายบทบาทผ่าน runtime (ต้องมี User/GroupMembership เพิ่มเติมใน fixture)
- `MEMORY_LIMITS` title 120/description 2000 เป็นค่าชั่วคราว; audit action names `memory_create`/`memory_draft_update` ต้อง sync ใน audit catalog ก่อน final
- EventDate เก็บปี พ.ศ. 1–9999 และตรวจ calendar day ด้วย leap year CE-543; ต้องตรวจกับ QA/UX/OD และ integration กับ Life Book resolver + On This Day
- ยังไม่ update `resolveLifeBookMemories` ให้ query Memories จริง (ยัง `[]`) — จะทำเมื่อ published edition/tags พร้อม
- ยังไม่ deploy migration นี้บน production/proof DB; ไม่ได้รัน e2e/integration/axe/device
- งานถัดไป: IT-015 Slice 2 — scenes/draft media + MemoryScene/MediaReference หรือ tags/self-untag ตามลำดับที่ตกลง; ยังต้องขออนุมัติ scope ก่อนเริ่ม tậpถัดไป
