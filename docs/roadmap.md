# Our Roots — Phases และสถานะการทำงาน

อัปเดต: 2026-12-23 (Phase 0 gate ผ่าน + v1 frozen; Phase 1 scaffold เสร็จระดับ local checks — CI รอผลบน GitHub; ขั้นถัดไป Phase 2 Foundation)

สถานะราย session, active ticket, checklist และจุดเริ่มต่ออยู่ที่ [STATUS](STATUS.md); กฎเริ่ม/จบงานอยู่ที่ [workflow](agents/workflow.md) ไฟล์นี้เป็นขอบเขตและเกณฑ์ผ่านของ phases เมื่อมีการเปลี่ยน phase ให้ sync ทั้งสองไฟล์

**สถานะปัจจุบัน:** ✅ Phase 0 — ผ่าน gate 2026-12-23 ([ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md)); ✅ Phase 1 — scaffold/local checks 2026-12-23 (Next.js/TS/Tailwind/Vitest/Playwright/CI/env; CI workflow รอผลบน GitHub); **กำลังทำ Phase 2 — Foundation:** IT-003 core schema/migrations/seed เสร็จ (Better Auth tables + Family/Group/Membership/CapabilityOverride/CreationGrant/Audit/Idempotency/DeletionLedger; migrate+seed+integration invariants ผ่านบน dev DB แยก), ถัดไป IT-004/005/006 (auth/invite/family/roles/capability). ยังไม่ deploy Vercel/R2/เชื่อม production DB; runtime gates ตาม ADR-0046 §5.

แผนนี้แสดงภาพรวมตลอดโครงการ รายละเอียดก่อน coding ดู [pre-code plan](../.scratch/product-docs/pre-code-plan.md), ข้อกำหนดดู [requirements](requirements.md) และเรื่องรอตัดสินใจดู [open questions](open-questions.md) Phases หลัง Phase 0 เป็นลำดับงานเสนอสำหรับแตก implementation tickets ต่อ ไม่ใช่การยืนยันว่าเริ่มทำแล้วหรือกำหนดวันส่งมอบแล้ว

## ภาพรวม

| Phase | ทำอะไร | ผ่านเมื่อ | สถานะ |
| --- | --- | --- | --- |
| 0 — Grill & Documentation | คุยพฤติกรรม/สิทธิ์/lifecycle, วิจัยบริการ, ทบทวน prototype, สรุป requirements/ADR/schema/API/UX/test/ops และแตก implementation tasks | คำถามที่เปลี่ยนโครงสร้างหรือพฤติกรรมปิดครบตาม scope ปัจจุบัน (Legacy ตัดออกตาม ADR-0025; OD/TC ยังวางแผนแต่พัฒนาหลัง main features ตาม ADR-0026); มีสเปกและ acceptance ที่ลงมือได้ | **✅ ผ่าน gate 2026-12-23** ([ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md)); runtime gates ที่เหลืออยู่ใน Phase 2–6 |
| 1 — Project Setup | ตั้ง Next.js/TypeScript ตาม ADR-0035, ตรวจและ pin dependencies, lockfile, UI primitives/tokens (Tailwind+shadcn Base UI), env placeholders, Neon branch (dev/test), lint/typecheck/test/build และ CI พื้นฐาน | clean checkout ติดตั้ง/รัน local/ตรวจ CI ได้ตาม README; ไม่มี secrets จริงใน repo; ต้องผ่าน Phase 0 gate ก่อนเริ่ม | **✅ scaffold เสร็จ 2026-12-23** — local checks ผ่าน (lint/typecheck/test/format/build/e2e/audit 0); CI workflow สร้างแล้ว รอผลรันบน GitHub; UI primitives เต็มรูปแบบ/DB branch เป็นงาน Phase 2+ |
| 2 — Foundation | Prisma schema/migrations/seed, Better Auth, User/Member linking, Family/Groups/roles/capabilities, invitations, R2/media pipeline, audit/privacy และโครงสร้าง jobs/backup | เข้าระบบและเริ่ม Family ได้จริง; upload/read ผ่านสิทธิ์; cross-Family/private denial และ foundation integration tests ผ่าน | **กำลังทำ** — IT-003 core schema/migrations/seed เสร็จ (migrate/seed/integration 3/3 ผ่านบน dev DB แยก); IT-004/005/006 auth/invite/family/roles ถัดไป |
| 3 — Family Tree & Life Book | กราฟความสัมพันธ์, layout/ค้นหา/list view, Member Profile, Life Book, Memory/media references และ UI จัดการที่เกี่ยวข้อง | FT/PP acceptance ผ่านพร้อมขนาดผัง/อุปกรณ์ตามเกณฑ์ Phase 0; reload และกลับหน้ารักษาข้อมูล/viewport | ยังไม่เริ่ม |
| 4 — Memory Boards & Realtime | Board objects/editor, persistence, multiplayer, merge/conflict, per-user undo/redo, presence และ reconnect/revoke | MB acceptance และหลาย client ผ่าน; ไม่มี overwrite/data loss เงียบ, Viewer read-only และบล็อก offline editing | ยังไม่เริ่ม |
| 5 — Memories (เดิม Living Stories) | Memories/Scene editor, media playback, album/photo-scene, preview/publish และ links | MM acceptance และ device/voice-after-gesture rules ผ่าน; draft/visibility ทำงานจริง; ไม่มี caption/transcript/narration บังคับ | ยังไม่เริ่ม |
| 6 — MVP Release Readiness | รวม end-to-end, security/a11y/performance checks, staging, migration/rollback, restore drill, monitoring, คู่มือและ review | Must/Foundation ครบ; มีหลักฐานผ่าน release gates และผู้ดูแลพร้อมก่อนเปิดจริง | ยังไม่เริ่ม |
| 7 — Should Features | On This Day บนเว็บและ Time Capsule หลังแผนผัง/บอร์ด/Memories เสร็จ; LINE ภายหลังแยกต่างหาก Legacy ตัดออก | AC-OD/TC และ release checks ของแต่ละโมดูลผ่านก่อนเปิดโมดูลนั้น ไม่ block main release/ไม่รอ LINE | ยังไม่เริ่ม |

## ตำแหน่งปัจจุบันภายใน Phase 0

| ขั้น | งาน | สถานะ / หลักฐาน |
| --- | --- | --- |
| 0.1 — Reconcile docs | รวมแหล่งอ้างอิงปัจจุบัน แยก baseline และข้อขัดแย้ง | เสร็จรอบแรก: requirements/open questions/docs index/map อยู่ใน commit `43831a5`; จะอัปเดตต่อเมื่อมี decisions ใหม่ |
| 0.2 — Close decisions | คุยบัญชี/คำเชิญ, Memory/Media/Life Book, ผัง, บอร์ด/realtime, Stories/Should และ API/ops/QA | **✅ เสร็จ 2026-12-23**: tickets 01–23 resolved ครบตาม scope; v1 freeze + final sign-off technical defaults ใน [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) |
| 0.3 — Implementation handoff | รวม architecture/data model/API/UX/test/ops docs และ FR/AC → task → test → milestone | **✅ Frozen 2026-12-23:** [architecture/data model](architecture-data-model-draft.md) S1–S11, [UX flows](ux-flows-draft.md), [test plan](test-plan-draft.md), [ops/go-live](ops-go-live-draft.md), [IT tasks](implementation-tasks-draft.md), [FR/AC trace](fr-ac-task-test-trace-draft.md), [API contracts](api-contract.md) — v1 frozen ตาม ADR-0046; deferred runtime gates ตาม ADR-0046 §5 |

ลำดับเสนอใน 0.2 คือคุยบัญชี/คำเชิญก่อน เพราะ dependencies พร้อม; research ที่เหลือทำตามโหมดของ tickets ขณะคุยต้องแยกสิ่งที่ผู้ใช้ตัดสินใจออกจากข้อเท็จจริงที่ agent หาเอง และไม่เปิดถามข้อที่ตกลงแล้วซ้ำโดยไม่มีเหตุใหม่

## ความสัมพันธ์กับ P0–P5 เดิม

SRS ใช้ P0–P5 เป็น delivery milestones ส่วนไฟล์นี้ใช้ Phase เพื่อแยกช่วงวางแผน/setup/release ให้เห็นง่าย ไม่เปลี่ยน FR/AC หรือขอบเขตเดิม

| Milestone เดิม | ตรงกับแผนนี้ |
| --- | --- |
| P0 — Mock UI | มี prototype แล้ว เป็น input ใน Phase 0; ยังไม่ใช่หลักฐานผ่าน implementation จริงหรือ review ครบทุก flow |
| P1 — Foundation | Phase 1 + Phase 2 |
| P2 — Tree/Profile | Phase 3 |
| P3 — Boards | Phase 4 |
| P4 — Stories/MVP | Phase 5 + Phase 6 |
| P5 — Should | Phase 7 |

## วิธีอัปเดตสถานะ

- ใช้ ticket เป็นแหล่งสถานะงานย่อย ไม่คำนวณเปอร์เซ็นต์ความเสร็จจากจำนวน decision tickets เพราะขนาดงานไม่เท่ากันและยังเกิดคำถามใหม่ได้
- ปิด phase เมื่อมีผลลัพธ์และหลักฐานตาม gate; การมีไฟล์สเปกหรือ mock ไม่เท่ากับ feature ทำงานจริง
- หากทดสอบพบว่าต้องเปลี่ยนกฎที่ตกลงแล้ว ให้ย้อนบันทึก decision/ADR/requirements ที่เกี่ยวข้องก่อนทำต่อ
- ก่อนย้าย Phase 0 → Phase 1 ให้ทบทวน [เกณฑ์พร้อมเริ่ม coding](../.scratch/product-docs/pre-code-plan.md) และระบุคำถามที่ปิดแล้วกับงาน release ที่เลื่อนไปทำได้โดยไม่เปลี่ยนโครงสร้าง
- **Phase 0 gate ผ่าน 2026-12-23 ([ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md))**: รอบคุย library/coding conventions/scaffold บันทึกผลแล้ว (ADR-0035) + final freeze/ops/QA/proofs EV-001–021; **Phase 1 scaffold เสร็จ 2026-12-23** (Next.js/TS/Tailwind/Vitest/Playwright/CI/env placeholders; local checks ผ่าน; ยังไม่ deploy/เชื่อม DB/R2) — Phase 2 Foundation ถัดไป
- บันทึกสิ่งที่ทำ/หลักฐาน/งานถัดไปเมื่อเปลี่ยน phase; อย่าตั้งสถานะกำลังทำให้ research หรือ implementation ที่ยังไม่ได้เริ่ม

## เรื่องที่อยากคุยก่อนเลือกบริการและลงรายละเอียดต่อ

1. ช่วงเปิดทดลองจะเริ่มกี่ Family, กี่ User ที่เข้าแอปจริง และประมาณกี่คนเปิด/แก้บอร์ดเดียวกันพร้อมกัน (จำนวน User อาจน้อยกว่าจำนวน Member ในผังมาก)
2. งบโฮสติ้ง/สื่อ/อีเมล/realtime/backup รวมต่อเดือนที่ยอมรับได้เป็นเท่าไร และช่วงทดลองต้องใช้ฟรีทั้งหมดหรือยอมจ่ายบางส่วนได้

คำตอบล่าสุด: pilot ประมาณ 10 คนพร้อมกัน ส่วนใหญ่ดู แต่ต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกันได้; เว็บครอบครัวใช้ฟรี ไม่ใช้ library เสียเงิน และยึดงบบริการตั้งต้น 0 บาท ต้องวิจัยความเป็นไปได้ของ free tiers ต่อ ยังไม่เลือกบริการ/ลด scope เอง ดูหลักฐานและคำถามขนาดที่ยังค้างใน [STATUS](STATUS.md) กับ Comments ของ map; รายละเอียด login/invite และสิทธิ์คุยต่อใน ticket บัญชี/คำเชิญ
