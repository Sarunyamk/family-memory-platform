# IT-015 — Memories (ความทรงจำ)

Type: implementation task
Phase: Phase 5 / P4
Status: **implementation + UI Slices 1–6D + Slice 2C-3a duplicate uploads implemented; targeted closure smokes ผ่าน; Motion M2–M3 + M5.1/M5.2 + M6.7 committed; real-R2 upload_new + video upload/player proof verified + committed 2027-01-01 (ADR-0204, docs-only/no code change); ยังไม่ปิด Phase 5 gate (full suites/device/perf + Phase 6 QA)**
Updated: 2027-01-01
Dependencies: ADR-0021/0022/0024/0031/0034/0074–0093, IT-008 Life Book read, IT-011 media context, IT-012 quota/storage

> รายละเอียดสถานะ/งานค้างปัจจุบันดู [docs/STATUS.md](../../docs/STATUS.md) · [docs/PROGRESS.md](../../docs/PROGRESS.md) · [docs/work-plan.md](../../docs/work-plan.md); ไฟล์นี้สรุปหลักฐานของ IT-015.

## Backend slices (committed)

| Slice | สาระ | Commit / ADR |
| --- | --- | --- |
| 1 — Foundation | migration `memory`/enums/check, create draft, GET detail, PATCH draft metadata (title/description/eventDate precision/category/theme/format/audience/cover), quota count, K1 | `3653548` / ADR-0074 |
| 2 — Draft scenes & media | migration `memory_scene`, scene add/edit/delete/reorder, caps 20 images + 2 videos (≤10 min), `POST draft/media-uploads`, MediaReference sync, eligibility (Family library profile media or same-memory draft media; reject hidden/consentHold/failed/other source), media access guard | `58b0f1c` / ADR-0075 |
| 3 — Tags & consent | migration `memory_tag`/`memory_tag_guard`, `tagMemberIds` sync, self-untag (owner Member only + visible/not archived), re-tag consent guard (`TAG_CONSENT_REQUIRED`), audit | `4ea273d` / ADR-0076 |
| 4 — Published editions & lifecycle | migration `memory_published_edition`/`memory_published_scene` + snapshot; publish validation/media readiness/audience expansion confirm/source guard; unpublish/archive/unarchive state mapping; `listMemories` signed cursor; Life Book resolver ใช้ Memories จริง; self-untag sync published edition | `821f459` / ADR-0077 |
| 5 — Likes & permanent delete | migration `memory_like`; PUT/DELETE like (idempotent, visibility filter, archived 409, no revision bump); permanent delete K2 (`DELETE .../memories/{id}` 204) + MediaReference cleanup + DeletionLedger/audit + quota count return + replay guard; list/detail/Life Book likeInfo | `89f5edb` / ADR-0078 |

## UI slices (committed)

| Slice | สาระ | Commit / ADR |
| --- | --- | --- |
| 6A — List/nav/like | `/families/[familyId]/memories` Server Component + skeleton, nav `ความทรงจำ`/FamilyCard link, tabs ทั้งหมด/เผยแพร่/เก็บถาวร, cursor load more, loading/error/empty, `MemoryCard` cover `MediaImage`/fallback + วันที่ พ.ศ./badges/archived read-only, Like toggle published, Life Book like summary | `9a36b55` / ADR-0079 |
| 6B — Detail/player base | `/memories/[memoryId]`: published snapshot/draft-only display, badges/date/tags, scenes `MediaImage` poster/preview + placeholder, Like control + visible liker names, archived read-only | `333fbee` / ADR-0080 |
| 6C — Lifecycle/delete actions | `MemoryLifecycleActions` + confirm dialogs (unpublish/archive/delete permanent), notice/error + refresh, delete redirect `?memoryDeleted=1` + banner | `644b015` / ADR-0081 |
| 6D-A — Create draft | `/memories/new` + CTA + `MemoryCreateForm`/hook (title/description/eventDate/category/theme/format/audience group) → detail | `3a86ca0` / ADR-0082 |
| 6D-B1 — Edit draft metadata | draft metadata form + PATCH `/draft` (expectedDraftRevision) + notice/refresh; published snapshot unchanged until republish | `4ae003a` / ADR-0083 |
| 6D-B2a — Edit draft tags | checkbox active Members → `tagMemberIds` via PATCH draft | `d6d7813` / ADR-0084 |
| 6D-B2b1 — Draft scene manager | `MemorySceneManager` + hook: add from library picker, edit text, delete, move up/down, update state/refresh | `fa636a5` / ADR-0085 |
| 6D-B2b2a — Scene player UI | `MemoryScenePlayer` + hook: prev/next, counter, text, image preview/video controls, placeholder | `07c7048` / ADR-0086 |
| 6D-B2b2b1 — Draft scene media upload UI | `MemorySceneManager` file input + consent + `uploadAndAdd` (`draft/media-uploads` → signed PUT → `complete` → `draft/scenes`); **อัปเดต:** duplicate choice/cancel/upload_new ทำเพิ่มแล้วใน Slice 2C-3a (ADR-0104); ยังเหลือ consent-hold/retry/cancel path ที่ไม่ใช่ duplicate | `df660b1` / ADR-0087 + ADR-0104 |
| 6D-B3a-1 — Draft audience edit | Family/group select ใน draft metadata form + loader groups | `c87d28f` / ADR-0088 |
| 6D-B3a-2 — Draft Event Date edit | precision unknown/year/month/day + ปี/เดือน/วัน พ.ศ. | `200d220` / ADR-0089 |
| 6D-B3a-3 — Draft cover edit | Cover Media preview + `MediaLibraryPicker` + clear | `81a1085` / ADR-0090 |
| 6D-B3b — Self-untag/tag consent UI | `MemoryTagActions`/hook: confirm self-untag → `/self-untag`, consent → `/tag-consents`; loader owned Members + guards | `88f0ed9` / ADR-0091 |
| 6D-B3c — Conflict refresh + mobile/axe smoke | draft metadata form + scene manager alert + `โหลดข้อมูลล่าสุด` (`refreshLatest`); mobile 390/axe 0 บนหน้า detail | `b1ae8cc` / ADR-0092 |
| 6D closure verification | targeted browser smoke audience (family→group), event date (day→month), cover picker (real library media → save/clear) published snapshot unchanged, restore fixture; **no code change** | `c911fdd` / ADR-0093 |

## Motion ที่ทำแล้ว (Memories related)

- ADR-0094 Ambient photo float (list covers/detail scene photos/player photo) — `6bd0f1e`
- ADR-0095 Memory Bloom entrance on Memory cards — `237b96b`
- ADR-0096 Polaroid arrival for newly added scenes — `28f20cd`
- ADR-0097 Scene player prev/next transition — `62d05fe`
- ADR-0103 Family Tree layout morph (M1.1; tree, not Memories) — `d8d2693` + docs `eb2285d`
- ADR-0113 Mascot `memoryFound` inline notice after publish success (M2.3) — `9d9a964` + docs `d2d9c5c`
- ADR-0114 Like heart bloom after confirmed Like/Unlike (M2.4) — `d373d76`
- ADR-0115 Verified checkmark rollout (M2.5) — `26e224f`
- ADR-0116 MediaImage load-in settle (M2.6) — `569eaf3`
- ADR-0117 Notice enter/leave micro-motion (M2.7) — 2026-12-27 committed `a19899f`
- ADR-0118 Scene player closing card (M2.8) — 2026-12-27 committed `5a8a2a1`
- ADR-0119 Memory detail scroll reveal (M2.9) — 2026-12-27 committed `a9b6fd3`
- ADR-0120 Seasonal & time-based mascot variants (M2.10) — 2026-12-27 committed `5327535`
- ADR-0121 Mascot peek on Memory empty states (M2.11) — 2026-12-27 committed `1bf0088`
- ADR-0122 Memory scene fan spread & pull-out photo (M3.1) — 2026-12-27 committed `53efa35`
- ADR-0123 Life Book reader page curl & cover closing (M3.2) — 2026-12-27 committed `fbd6b67`
- ADR-0124 Living Stories reader ambient & scroll (M3.3) — 2026-12-27 committed `634bf69`
- ADR-0125 Life Comes Alive card-to-cover handoff (M3.4) — 2026-12-27 committed `41e2c97`
- ADR-0126 Motion token adoption (M5.1) — 2026-12-27 committed `6015863`
- ADR-0127 Feedback & repeat-direction QA audit (M5.2) — 2026-12-28 committed `5dc3490`
- ADR-0128 Motion priority & M6 Living Tree & Delight plan (REQUIRED — tree/decorative/easter eggs; Motion/Visual M6 on existing surfaces before Boards) — 2026-12-28 accepted
- ADR-0129 Life Book open-book experience (M6.7) — 2026-12-28 committed
- ADR-0130 Member birth month required + day optional + birthday trigger — 2026-12-28 accepted; implementation planned

## งานที่ยังค้าง (ต้องปิดก่อนไป Boards ตาม work-plan)

1. **Verification closure (updated 2026-12-27):** targeted closure ผ่านรอบนี้ — list/detail desktop/mobile axe 0 + overflow 0; temp draft picker add/reorder/delete, player forward/backward class, per-scene axe 0, mobile axe 0; conflict refresh + mobile/desktop axe 0 (rerun); self-untag/consent/blocked retag (rerun); scene text save/restore; player animation forward/backward + reduced motion (rerun); edge API unauth 401/other member 404/archived 404; duplicate uploads real R2 use_existing/cancel + mocked upload_new UI + integration 4/4. **ยังไม่ได้รัน:** full e2e/integration/axe ทุกหน้า/device, video upload/player transition, persistent real-R2 upload_new (server ผ่าน integration in-memory), Firefox/Safari/200% zoom/real HEIC; พบ/แก้ bug state remount ระหว่าง `router.refresh()` (ADR-0104)
2. **IT-011 2C-3a — duplicate/audience สำหรับ Memories uploads (DONE 2026-12-27, ADR-0104):** exact-byte duplicate detection/choice สำหรับ `memory_cover`/`memory_scene_image` (Family library profile media + same-memory draft; other memory/hidden/video excluded); UI duplicate prompt/cancel/upload_new; unit +4, integration 4/4, browser smokes ผ่าน — เหลือ consent hold/cleanup/Board/Capsule audience ที่ยังค้างด้านล่าง
3. **Motion Memories/Life Book ที่ยังค้าง:** M2 (M2.1–M2.11 committed ครบแล้ว), M3 (M3.1 Fan Spread/Pull-out, M3.2 Page Curl/Cover Closing committed แล้ว; M3.3 Living Stories ambient/scroll committed `634bf69`; M3.4 Life Comes Alive committed `41e2c97` (ADR-0125); M5.1 token adoption committed `6015863` (ADR-0126); M5.2 feedback/repeat-direction QA audit committed `5dc3490` (ADR-0127)), M5 token/QA ที่ทำได้ — รายละเอียด [motion-requirements](../../docs/motion-requirements.md) §15.10–§15.11
4. **หลักฐานที่ยังเปิดจริง:** production/proof migration deploy (`20261225040000`–`20261226010000`), device/HEIC proof, ไฟล์วิดีโอยาว/ใกล้ 100MB/10 นาที, full accessibility/manual review, concurrency/race/edge-case integration tests — **ปิดแล้วรอบนี้ (ADR-0204, committed 2027-01-01, docs-only/no code change):** real-R2 scene upload duplicate `upload_new` persisted + video upload/player transition (controls/signed URL/forward-backward/reduced) proof

## ข้อจำกัดที่ทราบ

- `MemorySceneManager` upload UI มี duplicate choice/cancel/upload_new แล้ว (ADR-0104) — ยังเหลือ consent-hold/retry/cancel path ที่ไม่ใช่ duplicate ให้ตรวจ/อัปเดตก่อนปิด Phase 5
- Coverage ของ targeted smokes ไม่ครอบคลุมทุก flow/ทุก viewport; automated axe ไม่แทน manual a11y
- Draft-only/media ที่ยังไม่ ready ต้องผ่าน publish validation; archived read-only ตามกฎ
- หลักฐานเต็ม (full suites, perf, device) ยังเป็น Phase 6 IT-020 — ไม่อ้างว่าผ่าน

