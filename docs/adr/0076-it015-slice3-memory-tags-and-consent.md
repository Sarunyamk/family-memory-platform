# ADR-0076 — IT-015 Slice 3: member tags, self-untag, and re-tag consent guard

วันที่: 2026-12-25
สถานะ: committed 2026-12-26 (`4ea273d`) — implemented + local checks; migration apply dev DB เท่านั้น (production/proof ยังไม่ deploy); เพิ่ม schema/migration + API routes ใหม่
เกี่ยวข้อง: [ADR-0074](0074-it015-memories-foundation-and-draft-metadata-api.md), [ADR-0075](0075-it015-slice2-draft-scenes-and-media.md), [ADR-0034](0034-profile-image-sources-and-derived-life-book.md), [member-tags.md](../member-tags.md), [life-book.md](../life-book.md), [stories.md](../stories.md), [api-action-contract-modules.md](../api-action-contract-modules.md) §3, [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- Ticket 15/23 + ADR-0034 ยืนยันแท็ก Member ระดับ Memories, self-untag และการป้องกันแท็กกลับ:
  - แท็ก Member ได้หลายคนใน Family เดียวกัน (รวม Member ไม่มีบัญชี); แท็กไม่ให้สิทธิ์ดู/แก้/กลุ่ม; ไม่มี hashtag/face detection
  - เจ้าของ Member ที่ผูก User + ยัง active/เข้า Family ถอดแท็กตนจาก Memories ที่ตนมีสิทธิ์เห็นและยังไม่อยู่ในคลังได้ แม้ไม่ได้สร้างรายการ; helper/custodian/FO/SA ไม่มีสิทธิ์ถอดแทน
  - หลังเจ้าตัวถอดแท็ก Creator/Family Owner แท็ก Member นั้นกลับใน Memories เดิมไม่ได้จนเจ้าตัวกดยินยอมใหม่ (`tag-consents`); การยินยอมไม่ใส่แท็กกลับเอง/ไม่คืน Life Book จน Creator/FO เพิ่มผ่าน draft หลัง consent; ถ้าถอดอีกครั้งต้องยินยอมรอบใหม่ (stale consent ใช้ไม่ได้)
  - ดราฟต์/เผยแพร่/retry/concurrent ต้องไม่ทำให้แท็กที่ถูกถอดกลับมาโดยไม่มีความยินยอมใหม่
- Slice 1–2 ยังไม่มี `MemoryTag`, `MemoryTagGuard`, self-untag/tag-consent routes, หรือ `tagMemberIds` ใน draft update

## การตัดสินใจ (Slice 3 scope)

1. **Schema + migration `20261225060000_it015_memory_tags`:**
   - `MemoryTag`: id uuid, memoryId FK `memory` cascade, memberId FK `member` cascade, createdAt; unique `(memoryId, memberId)`, index `memberId`
   - `MemoryTagGuard`: id uuid, memoryId FK cascade, memberId FK cascade, `selfUntaggedAt` (NOT NULL), `reconsentedAt?`, `reconsentedByUserId?` FK `auth_user` SetNull, timestamps; unique `(memoryId, memberId)`, indexes memberId/reconsentedByUserId; CHECK คู่ `reconsentedAt`/`reconsentedByUserId` ต้องมีพร้อมกัน และ `reconsentedAt >= selfUntaggedAt`
   - relations: `Memory.tags`, `Memory.tagGuards`, `Member.memoryTags`, `Member.memoryTagGuards`, `User.memoryTagReconsents`
   - Apply กับ dev DB `foundation_dev` แล้ว; **production/proof ยังไม่ deploy**
2. **Domain (`tag-guard.ts`, constants, schemas):**
   - `MEMORY_LIMITS.tagMembersMax = 50` (provisional); `MEMORY_AUDIT_ACTIONS` เพิ่ม `memory_self_untag`, `memory_tag_consent`
   - `isMemoryRetagBlocked(guard)` pure helper + unit tests: blocked เมื่อ `selfUntaggedAt` มีค่าและ (`reconsentedAt == null` หรือ `reconsentedAt < selfUntaggedAt`)
   - `updateMemoryDraftInputSchema` เพิ่ม `tagMemberIds?: uuid[]` (unique, ≤50); `selfUntagMemoryInputSchema` `{ memberId, expectedDraftRevision? }`; `grantMemoryTagConsentInputSchema` `{ memberId }`; strict ทั้งหมด
   - `MemoryView.tagMemberIds: string[]` เรียงตาม memberId; `memoryWithScenesInclude` โหลด tags มาด้วย; projection tests อัปเดต
   - idempotency actions ใหม่: `memorySelfUntag = "families.memories.selfUntag"`, `memoryTagConsent = "families.memories.tagConsent"`
3. **Draft tag update (`updateMemoryDraft`):**
   - เมื่อส่ง `tagMemberIds`: ตรวจทุก id เป็น active Member (`deletedAt=null`) ใน Family เดียวกัน → ไม่ผ่าน 422 `tagMemberIds INVALID_MEMBER`
   - ตรวจ guard เฉพาะ member ที่ **เพิ่มใหม่** (ไม่อยู่ในชุดเดิม): ถ้า `isMemoryRetagBlocked(guard)` → 422 `tagMemberIds TAG_CONSENT_REQUIRED` พร้อมข้อความไทย; การลบแท็กออกหรือคงแท็กเดิมไม่ติด guard
   - sync `MemoryTag` (ลบที่ไม่ส่ง, สร้างใหม่เฉพาะ added) ใน transaction เดียวกับ metadata + `draftRevision` bump; audit `memory_draft_update` เพิ่ม `tagCountBefore`/`tagCountAfter` (ไม่เก็บชื่อ/ข้อความ; คง pattern เดิม)
   - Creator/Family Owner ยังเป็นผู้แก้ draft ตาม `resolveMemoryAccess`; การลบแท็กผ่าน draft ไม่สร้าง guard (guard เกิดเฉพาะ self-untag)
4. **Self-untag API (`POST /api/families/{familyId}/memories/{memoryId}/self-untag`, K1):**
   - `selfUntagMemory` (`memory-tags.ts`): transaction lock `memory:{id}`; require active Family membership; โหลด Member (`id=input.memberId, familyId, deletedAt=null`) ต้องมี `ownerUserId === actor.id` (ไม่ใช่เจ้าของ/ไม่มี Member/ต่าง Family → 404 generic)
   - ตรวจ `resolveMemoryAccess(...).canView` กับ Memory ปัจจุบัน (draft เฉพาะ creator/FO ใน audience scope; published/archived ตาม audience) → ไม่ผ่าน 404; archived → 409 `STATE_CONFLICT`; ถ้า `expectedDraftRevision` ส่งมาและไม่ตรง → 409 `REVISION_CONFLICT`
   - ถ้า Member ไม่ได้ถูกแท็กอยู่: คืน MemoryView ปัจจุบันแบบ idempotent (ไม่สร้าง guard/ไม่ bump/ไม่ audit)
   - ถ้าถูกแท็ก: ลบ `MemoryTag`, upsert `MemoryTagGuard` (`selfUntaggedAt=now`, `reconsentedAt=null`, `reconsentedByUserId=null` — reset consent รอบก่อน), bump `Memory.draftRevision`, audit `memory_self_untag` (memberId + revisions เท่านั้น), คืน MemoryView
   - helper/custodian/FO/SA ไม่สามารถถอดแทนคนอื่น; Creator/FO ลบแท็กผ่าน draft ได้โดยไม่สร้าง guard
5. **Tag-consent API (`POST /api/families/{familyId}/memories/{memoryId}/tag-consents`, K1):**
   - `grantMemoryTagConsent`: กติกา actor/Member ownership/Family/view/archived เดียวกับ self-untag; ต้องมี `MemoryTagGuard` สำหรับคู่นั้น (ถ้าไม่มี → 409 `STATE_CONFLICT`)
   - ถ้า consent ปัจจุบันยังสด (`reconsentedAt` มีค่าและ `>= selfUntaggedAt`) → คืน consent เดิม idempotent (ไม่ bump/ไม่ audit ซ้ำ); ไม่งั้นอัปเดต `reconsentedAt=now`, `reconsentedByUserId=actor.id`, audit `memory_tag_consent` (memberId, reconsentedAt), คืน `{ memoryId, memberId, reconsentedAt, reconsentedByUserId }`
   - **ไม่ใส่แท็กกลับเอง, ไม่ bump `draftRevision`/published edition** — Creator/Family Owner ต้องเพิ่ม `tagMemberIds` ผ่าน draft update หลัง consent (และจะ bump draftRevision/audit ตามปกติ); consent ใช้ได้เฉพาะรอบ self-untag ปัจจุบัน; self-untag ครั้งใหม่ reset consent
6. **Replay authorization:** route replay ตรวจ active Family membership + Memory exists + `resolveMemoryAccess.canView` (ไม่คืน envelope ให้คนที่หมดสิทธิ์ดู)
7. **ไม่แก้ Media/access/quotas/schemas เดิมนอกเหนือที่ระบุ; ไม่มี UI ในรอบนี้**

## ไฟล์ (เพิ่มจาก `b119464`; committed `4ea273d`)

- Schema/migration: `prisma/schema.prisma` (`MemoryTag`, `MemoryTagGuard` + relations), `prisma/migrations/20261225060000_it015_memory_tags/migration.sql`
- Domain: `src/domain/constants/memories.ts`, `src/domain/constants/idempotency.ts`, `src/domain/memories/tag-guard.ts` + `tag-guard.test.ts`, `src/domain/schemas/memory.ts` + `memory.test.ts`
- Server/API: `src/server/memories/memory-tags.ts`, `src/server/memories/memories.ts` (tags sync/projection/include), `src/server/memories/memories.test.ts`, `src/app/api/families/[familyId]/memories/[memoryId]/self-untag/route.ts`, `.../tag-consents/route.ts`
- Docs: ADR-0076 (ใหม่), `.scratch/it-015/spec.md`, STATUS/PROGRESS/README/coding-conventions/shared-code-registry

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint` (0 warnings/errors), `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **222 passed / 46 skipped** (66 passed / 14 skipped files; +5 unit tests: tag-guard 3 + schema tags/self-untag/consent 1 + projection tags 1)
- Migration `20261225060000_it015_memory_tags` apply กับ dev DB `foundation_dev` แล้ว; **production/proof ยังไม่ deploy**
- ไม่ได้รัน `pnpm test:e2e` / integration suites ตามกฎ lightweight testing
- **HTTP smoke (production build + dev DB, Playwright fetch; ตั้ง `ownerUserId` ของ Member `mink` เป็น fixture user ชั่วคราวแล้ว reset ภายหลัง):**
  - create draft 201 rev1 `tagMemberIds: []`; PATCH draft `tagMemberIds:[mink]` → 200 rev2 tags `[mink]`; GET detail ตรง
  - self-untag `{memberId:mink, expectedDraftRevision:2}` → 200 rev3 tags `[]` (DB guard `selfUntaggedAt` set, `reconsentedAt` null)
  - PATCH draft เพิ่ม `mink` กลับ → 422 `tagMemberIds TAG_CONSENT_REQUIRED`
  - `POST /tag-consents {memberId:mink}` → 200 consent `{reconsentedAt, reconsentedByUserId}`; PATCH draft เพิ่ม `mink` → 200 rev4
  - self-untag รอบ 2 → 200 rev5 reset consent; PATCH draft เพิ่มกลับ → 422 `TAG_CONSENT_REQUIRED`; consent รอบ 2 → 200 เวลาใหม่; PATCH draft → 200 rev6
  - self-untag ด้วย `expectedDraftRevision:999` → 409 `REVISION_CONFLICT`; tags ยังเป็น `[mink]` (ไม่เปลี่ยน)
  - validation: tag Member ไม่มีจริง → 422 `tagMemberIds INVALID_MEMBER`; tag ซ้ำ → 422 `INVALID_VALUE`; self-untag/tag-consent ของ Member ที่ actor ไม่ใช่เจ้าของ (`สมปอง`) → 404
  - multi-tag `[chaw, mink]` → 200 rev7 `tagMemberIds` เรียง `[mink, chaw]`; DB `memory_tag` 2 แถว, `memory_tag_guard` 1 แถว (mink) มี `selfUntaggedAt`, `reconsentedAt`, `reconsentedByUserId`
  - `pageerror` ว่าง
  - Cleanup: restore backup (`memory` 0/quota 0/rateLimit cleared/`memory_tag` 0/`memory_tag_guard` 0/`memory_scene` 0/owned members 0/media refs 0); append-only audit/idempotency คงอยู่; fixture 13 members เดิม
  - หมายเหตุ: ไม่ได้ทดสอบ branch `STATE_CONFLICT` ของ consent เมื่อไม่มี guard ผ่าน Member ที่ actor เป็นเจ้าของ (smoke ใช้ Member ที่ไม่ใช่เจ้าของได้ 404 แทน), archived memory (ยังไม่มีทางสร้างสถานะ archived), published self-untag/Life Book; ไม่มี UI

## ข้อจำกัด / งานถัดไป

- แท็กเป็นข้อมูล working draft ของ `Memory`; ยังไม่มี published edition tags snapshot, Life Book/OD query ตามแท็ก, หรือการ sync self-untag กับ published edition — Slice 4 (publish) ต้องตัดสิน/implement ให้ published edition tags และ Life Book เคารพ self-untag/consent guard ปัจจุบัน (ถ้า published edition snapshot มี tags ต้องอัปเดต/กรองตาม guard เมื่อ publish/self-untag)
- `tag-consents` ไม่ bump revision และไม่ใส่แท็กกลับเอง; Creator/FO ต้อง PATCH draft หลัง consent; consent ซ้ำระหว่างรอบเดิม idempotent; self-untag ใหม่ reset consent
- Guard ตรวจเฉพาะ member ที่เพิ่มใหม่ใน draft update; การลบแท็กผ่าน draft (Creator/FO) ไม่สร้าง guard; helper/custodian/FO/SA ไม่สามารถ self-untag/consent แทนเจ้าของ Member
- `tagMembersMax = 50` เป็น provisional; ไม่มีแจ้งเตือน/คำขอ consent (ตาม member-tags งานเปิด); ไม่มี hashtag/face detection/custom tag
- ยังไม่ได้ทดสอบ: runtime branch consent no-guard → 409, archived → 409, published/archived audience paths, concurrent draft save vs self-untag/consent, e2e/integration/axe/UI
- งานถัดไป: IT-015 Slice 4 — `MemoryPublishedEdition`/`MemoryPublishedScene`, publish/unpublish/archive/unarchive, published tags/audience/ready media checks, list/detail projection + Life Book resolver (ต้องอนุมัติ scope ก่อนเริ่ม)
