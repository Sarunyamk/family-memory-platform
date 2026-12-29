# Our Roots — Phases และสถานะการทำงาน

อัปเดต: 2026-12-29 — สรุป phase/เกณฑ์ผ่าน; รายละเอียดงานค้างและลำดับปัจจุบันอยู่ใน [work-plan](work-plan.md), [STATUS](STATUS.md), [PROGRESS](PROGRESS.md)

**สถานะปัจจุบันโดยสรุป:** Phase 0 ✅ และ Phase 1 ✅ (local/CI; ยังไม่ deploy production); Phase 2, 3, 4 และ 5 อยู่ระหว่างทำ/ยังไม่ผ่าน gate — Phase 4 เริ่มแล้วด้วย IT-013A Board core (implemented + committed 2026-12-29 (`a9e2432`); [ADR-0135](adr/0135-it013a-board-core-api-and-assumptions.md)); Phase 6–7 ยังไม่เริ่ม. ทุก phase gate ต้องมีหลักฐานผลรันจริงตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) §5 — ห้ามถือว่าผ่านจาก targeted smoke หรือเอกสาร

## ตาราง Phase

| Phase | ขอบเขต | เกณฑ์ผ่าน | สถานะปัจจุบัน | งานค้างหลัก |
| --- | --- | --- | --- | --- |
| **0 — Grill & Documentation** | คุย/ยืนยันข้อกำหนด พฤติกรรม สิทธิ์ media privacy ops QA และ freeze v1 | คำถามเปลี่ยนโครงสร้างปิดครบตาม scope; มีสเปก/acceptance ใช้งานได้ | ✅ **ผ่าน gate 2026-12-23** ([ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md)); tickets 01–23 resolved; เอกสาร reconciled 2026-12-28 (ลิงก์เสีย 0) | ไม่มี decision ticket เปิด; decision ใหม่ post-freeze บันทึกเป็น ADR (ADR-0128/0129/0130) |
| **1 — Project Setup** | Next.js/TS/Tailwind/Vitest/Playwright scaffold, env template, lint/test/build, CI | clean checkout ติดตั้ง/รัน local/CI ได้; ไม่มี secret ใน repo | ✅ **เสร็จระดับ local + CI** | production/staging provisioning อยู่ใน Phase 6 |
| **2 — Foundation** | Prisma schema/migrations, Better Auth, invitations, Family/Groups/roles/capability, audit/idempotency, media pipeline, quotas/storage accounting, admin/privacy structure | เข้าระบบ/เริ่ม Family ได้จริง; upload/read ผ่านสิทธิ์; cross-Family/private denial + integration tests ผ่าน; UI/flow ที่จำเป็นครบ | 🔄 **ยังไม่ผ่าน gate** — APIs/schema หลักทำแล้ว (IT-003–IT-007, IT-010, IT-012) | UI บริหารจัดการ (account/admin/invite/family/groups/roles/capability/quota/audit), recovery redeem, IT-016 security hardening, Ops/runtime/free-tier proofs, production proof |
| **3 — Family Tree & Life Book** | Member/Profile/relations/tree/Life Book/media library/profile images + tree/profile UI + motion (รวม Living Tree/Life Book book upgrade ตาม ADR-0128) | TR/LB acceptance ผ่าน; ขนาดผัง/อุปกรณ์/performance ตามเกณฑ์; reload/viewport คงอยู่ | 🔄 **ยังไม่ผ่าน gate** — core/API/UI ส่วนใหญ่ทำแล้ว (IT-008, IT-009, IT-011 Slice 1–2B, Member Management UI, Tree UI/group/fold/temp view, motion M1.1–M1.7 — M1.7 committed `ca9483b`, **M6.7 Life Book open-book committed 2026-12-28**) | IT-011 Slice 2C (consent hold/cleanup/audience), Member UI polish, purge scheduler, perf/device/a11y proof, **ก่อน Boards (work-plan 1C): birth data ADR-0130, M6.8 Life Book Shelf + book-realism upgrade (ADR-0131/0132 — implemented + committed 2026-12-28 (code `98971ab`/`e087461`); หน้า `/families/[familyId]/life-books`, หนังสือทุกเล่ม=สมาชิก 1 คน, dark wooden shelf 2 ชั้นชิดขอบ, overlay เต็มจอ + gesture-only tablet/mobile, Member `lifeBookColor`), M6.1/M6.2 Living Tree relationship branches + growth/decorative motion (ADR-0133 — implemented + committed 2026-12-29 (`3261ebc`); กิ่งไม้พ่อแม่/คู่ครอง/อดีตคู่ + legend 3 แบบ + ระยะห่างกว้างขึ้น; คงการ์ด/พื้นหลัง/detail เดิม), M6.3/M6.4/M6.6 (implemented + committed 2026-12-29 (`dda8d59`), ADR-0134 — committed 2026-12-29 (`dda8d59`): birthday/welcome back/first memory/last page/anniversary/old photo/remembrance + state audit)** | — รอบ 3 (2026-12-29): เอาดิม edges ออก (ทุกกิ่ง opacity เต็ม; selected เน้นเส้นหนาขึ้น), จัดกลุ่มลูกใต้ anchor พ่อแม่ (อรุณ/เพ็ญใต้สมปอง+มาลี), multi-partner กระจายซ้าย-ขวา (mink กลาง chaw/chawwwww); unit 349 passed/47 skipped; smoke v2 อัปเดตผ่าน (screenshots v6-tree-fixes-*)
| **4 — Memory Boards & Realtime** | Board core/objects/reactions/lifecycle + DO/WebSocket multiplayer (10 editors), edit session/undo/presence/reconnect/revoke + M4 motion | MBT-01–29/REALTIME-01–06 ผ่านจริง; free-tier capacity proof | 🔄 **กำลังทำ ยังไม่ผ่าน gate** — Pre-Board Gate (Memories + Motion/Visual M6) ปิดแล้ว; **IT-013A Board core implemented + committed 2026-12-29 (`a9e2432`)** ([ADR-0135](adr/0135-it013a-board-core-api-and-assumptions.md): schema/migration `board` + metadata/theme/sheet-layout/archive/unarchive/delete API + quota/audit/idempotency; migration apply dev DB เท่านั้น; unit 369 passed/47 skipped + targeted smoke) | IT-013B objects/reactions/MediaReference, IT-013C/D UI + Motion M4 (drag/rotate/spring, Card Shuffle, Like heart, mood triggers), IT-014 Realtime + multi-client/free-tier capacity proof |
| **5 — Memories** | Memories draft/scenes/audience/publish/lifecycle/Like/self-untag + media reuse; privacy/export/audit ที่เกี่ยวข้อง | MM-01–18/ST-01–20/LB-11–19 + CLEAN/URL/PRIV ผ่าน; device/a11y/perf | 🔄 **ยังไม่ผ่าน gate** — IT-015 backend + UI Slices 1–6D + IT-011 2C-3a duplicate uploads + targeted closure smokes ทำแล้ว (ADR-0104); Motion M2/M3 + M5.1/M5.2 + M6.7 committed แล้ว | full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 `upload_new`, IT-011 2C consent hold/cleanup/audience, IT-016 security, IT-017 export, IT-018 privacy flow, IT-024 audit expansion |
| **6 — MVP Release Readiness** | Ops jobs/observability, full QA suites/CI gates, staging/prod deploy, migration/rollback, monitoring, backup/restore drill, runtime gates + Motion final QA | Must/Foundation ครบ; หลักฐาน release gates ครบ; ผู้ดูแลพร้อมก่อนเปิดจริง | ⏳ **ยังไม่เริ่ม** | IT-019 Ops, IT-020 QA suites, IT-021 deploy/drill; production/proof migrations (รวม `birthMonth`/`birthDay` ADR-0130), HEIC/iPhone/Android/device proof, free-tier/GB cap, **Motion final QA:** M5 device/visual/perf/Firefox/Safari/200% zoom/user approval หลังจบ motion ทั้งหมด (M6.8/M6.1–M6.4/M6.6 ทำก่อน Boards; M6.5/Phase 7 ทำพร้อม Phase 7) |
| **7 — Should Features** | On This Day เว็บ, Time Capsule (+ preserved capsule/notifications), audit/motion ที่เกี่ยวข้อง | OTD-01–13, CAP-01–34 + release checks ของแต่ละโมดูลผ่าน | ⏳ **ยังไม่เริ่ม** (หลัง main features ตาม ADR-0026) | IT-022, IT-023, audit/motion — รวม M6.4 triggers ที่ผูก On This Day/Time Capsule + **M6.5 Envelope Unfold/Film Unroll/Lid Opening** (WebGL/Three.js + sound ตาม guardrails ADR-0128); LINE ภายหลัง ไม่อยู่ใน scope และไม่ block release (ADR-0025/0026) |

## Milestone เดิม P0–P5 ↔ Phase

| Milestone เดิม | ตรงกับแผนนี้ |
| --- | --- |
| P0 — Mock UI | prototype เดิม เป็น input/reference เท่านั้น ไม่ใช่หลักฐาน acceptance |
| P1 — Foundation | Phase 1 + Phase 2 |
| P2 — Tree/Profile | Phase 3 |
| P3 — Boards | Phase 4 |
| P4 — Stories/MVP | Phase 5 + Phase 6 |
| P5 — Should | Phase 7 |

## วิธีอัปเดตสถานะ

- ใช้ ticket/ADR/spec เป็นแหล่งรายละเอียด; `work-plan`/`STATUS`/`PROGRESS` เป็นแหล่งสถานะปัจจุบัน
- ปิด phase เมื่อมีผลลัพธ์และหลักฐานตาม gate เท่านั้น; การมีไฟล์สเปกหรือ mock ไม่เท่ากับผ่าน; รายละเอียด runtime gates ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) §5
- หากการเปลี่ยนแปลงต้องเปลี่ยนข้อกำหนด/สิทธิ์/เวลา/privacy ให้บันทึก ADR/อัปเดต requirements/open-questions ก่อนทำต่อ; ห้ามลด scope เอง
- ทุก increment อัปเดต STATUS/PROGRESS/work-plan/ADR/spec/registry ตามผลกระทบ
