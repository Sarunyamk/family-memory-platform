# IT-015 — Memories (ความทรงจำ)

Type: implementation task (backend foundation slices → UI slices ตาม incremental workflow)
Phase: Phase 5 / P4
Owner: OpenCode
Updated: 2026-12-25
Dependencies: ADR-0021/0022/0024/0031/0034, ADR-0074, IT-008 Life Book read, IT-010/IT-011 Media, IT-012 Quotas

## Slice 1 — Memories foundation schema + draft metadata API (committed 2026-12-25 `3653548`, ADR-0074)

- **Schema/migration:** `prisma/migrations/20261225040000_it015_memories_foundation` — enums `memory_status`, `memory_category`, `memory_theme`, `memory_format`, `memory_audience_type`, `event_date_precision`; table `memory` (creator credit, draft/published/status revisions, event date พ.ศ., category/theme/format/audience/cover, status, timestamps, FKs, indexes, CHECK constraints); dev DB migrate deploy แล้ว (production/proof ยังไม่ deploy)
- **Files:** `src/domain/constants/memories.ts`, `src/domain/schemas/memory.ts` (+ `memory.test.ts`), `src/server/memories/memories.ts` (+ `memories.test.ts`), `src/server/quotas/quota-usage.ts` (count memories), `src/domain/constants/idempotency.ts` (+ `memoryCreate`/`memoryDraftUpdate`), `src/app/api/families/[familyId]/memories/route.ts` (POST create draft), `.../memories/[memoryId]/route.ts` (GET detail), `.../memories/[memoryId]/draft/route.ts` (PATCH draft metadata)
- **Behavior:**
  - Active Family member (รวม Viewer) สร้าง draft ได้; quota นับ memories ต่อ User/Family (default ceiling 5; draft/archive ทุกแถวยังนับ); audience `"family"` หรือ `{type:"group",groupId}` โดย group ต้องอยู่ Family เดียวกันและผู้สร้างต้องเป็นสมาชิกกลุ่ม; coverMediaId ต้องเป็น Media ใน Family ไม่ hidden/consentHold
  - Draft detail/update เห็น/แก้ได้เฉพาะผู้สร้าง หรือ Family Owner ที่ผ่าน audience scope; published/archived ใช้ audience ปัจจุบัน (FO ไม่ bypass กลุ่ม); archived read-only; draftRevision mismatch → 409 `REVISION_CONFLICT`; archived → 409 `STATE_CONFLICT`
  - EventDate precision `unknown|year|month|day` ปี พ.ศ. 1–9999 ตรวจวันจริงในเดือน (leap year CE-543); create/patch strict field validation; K1 idempotency; audit `memory_create`/`memory_draft_update` (ไม่เก็บข้อความเนื้อหา/ชื่อ)
- **Evidence:** unit **212 passed / 46 skipped** (+8 tests: `memory.test.ts` 6 + `memories.test.ts` 2), format/lint/typecheck/build ผ่าน; HTTP smoke production build + dev DB: create 201 defaults, full PATCH 200 rev2, GET 200, stale 409, invalid day/unknown field/empty patch/invalid cover/invalid group 422, idempotent replay same id, quota 5th success/6th 409 `QUOTA_COUNT_FULL`, unauthenticated 401, no page errors; cleanup restore memory/quota/rateLimit fixtures (append-only audit/idempotency คงอยู่); ไม่ได้รัน e2e/integration/axe ตามกฎ lightweight
- **ยังไม่ทำ:** scenes/media uploads/MediaReference, tags/self-untag/tag consent guard, published edition/publish/unpublish/archive/unarchive, permanent delete/no-restore, Like, list/cursor/filter, UI หน้า Memories/Life Book query, production/proof migration deploy

## Next slices (planned; ต้องอนุมัติ scope ก่อนเริ่ม)

1. Slice 2 — `MemoryScene`/draft scenes + media reuse/upload context + media caps (≤20 รูป + 2 คลิป, ≤10 นาที/คลิป) + cover MediaReference
2. Slice 3 — `MemoryTag`/`MemoryTagGuard`, self-untag, tag consent record + draft tag validation
3. Slice 4 — `MemoryPublishedEdition`/`MemoryPublishedScene`, publish/unpublish/archive/unarchive, list/detail projection ตาม audience + Life Book resolver
4. Slice 5 — `MemoryLike` PUT/DELETE + counts/visible nicknames ตามสิทธิ์ + permanent delete/no-restore (ADR-0031) + quota คืนจำนวน + cleanup/reference behavior
5. Slice 6 — UI: `/families/[familyId]/memories` list/create/detail/editor (album/scene view), Life Book integration, conflict/consent states; Motion backlog ที่เกี่ยวกับ Memories (`docs/motion-requirements.md` §15)
6. Ops/QA: production/proof migration deploy, cleanup/retention, e2e/axe/device/performance proofs เมื่อพร้อม
