# Our Roots — Phases และสถานะการทำงาน

อัปเดต: 2026-12-22 (บันทึกผลรอบ techstack/library/coding conventions/scaffold; ยังอยู่ Phase 0)

สถานะราย session, active ticket, checklist และจุดเริ่มต่ออยู่ที่ [STATUS](STATUS.md); กฎเริ่ม/จบงานอยู่ที่ [workflow](agents/workflow.md) ไฟล์นี้เป็นขอบเขตและเกณฑ์ผ่านของ phases เมื่อมีการเปลี่ยน phase ให้ sync ทั้งสองไฟล์

**ตอนนี้อยู่ Phase 0 — Grill & Documentation**: โมเดล/ข้อกำหนดหลักปิดแล้ว (resolved 20; active 19 API contract; open 20 Ops / 21 QA) กำลังปิด freeze API + ops/QA docs + Phase 0.3 drafts (architecture/data model, UX, test, ops, tasks); รอบ techstack/library/coding conventions/scaffold ([ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md)) และ sign-off D1–D4/RF-01–10/D5a–e/Theme A ([ADR-0036–0040](adr/)) บันทึกผลแล้ว 2026-12-22 แต่ยังต้อง final freeze contract/mechanism/schema และปิด proof/Ops20/QA21; ยังไม่มีงาน implementation ระบบจริงที่เสร็จตาม phase gates ด้านล่าง

แผนนี้แสดงภาพรวมตลอดโครงการ รายละเอียดก่อน coding ดู [pre-code plan](../.scratch/product-docs/pre-code-plan.md), ข้อกำหนดดู [requirements](requirements.md) และเรื่องรอตัดสินใจดู [open questions](open-questions.md) Phases หลัง Phase 0 เป็นลำดับงานเสนอสำหรับแตก implementation tickets ต่อ ไม่ใช่การยืนยันว่าเริ่มทำแล้วหรือกำหนดวันส่งมอบแล้ว

## ภาพรวม

| Phase | ทำอะไร | ผ่านเมื่อ | สถานะ |
| --- | --- | --- | --- |
| 0 — Grill & Documentation | คุยพฤติกรรม/สิทธิ์/lifecycle, วิจัยบริการ, ทบทวน prototype, สรุป requirements/ADR/schema/API/UX/test/ops และแตก implementation tasks | คำถามที่เปลี่ยนโครงสร้างหรือพฤติกรรมปิดครบตาม scope ปัจจุบัน (Legacy ตัดออกตาม ADR-0025; OD/TC ยังวางแผนแต่พัฒนาหลัง main features ตาม ADR-0026); มีสเปกและ acceptance ที่ลงมือได้ | **อยู่ช่วงนี้** |
| 1 — Project Setup | ตั้ง Next.js/TypeScript ตาม ADR-0035, ตรวจและ pin dependencies, lockfile, UI primitives/tokens (Tailwind+shadcn Base UI), env placeholders, Neon branch (dev/test), lint/typecheck/test/build และ CI พื้นฐาน | clean checkout ติดตั้ง/รัน local/ตรวจ CI ได้ตาม README; ไม่มี secrets จริงใน repo; ต้องผ่าน Phase 0 gate ก่อนเริ่ม | ยังไม่เริ่ม |
| 2 — Foundation | Prisma schema/migrations/seed, Better Auth, User/Member linking, Family/Groups/roles/capabilities, invitations, R2/media pipeline, audit/privacy และโครงสร้าง jobs/backup | เข้าระบบและเริ่ม Family ได้จริง; upload/read ผ่านสิทธิ์; cross-Family/private denial และ foundation integration tests ผ่าน | ยังไม่เริ่ม |
| 3 — Family Tree & Life Book | กราฟความสัมพันธ์, layout/ค้นหา/list view, Member Profile, Life Book, Memory/media references และ UI จัดการที่เกี่ยวข้อง | FT/PP acceptance ผ่านพร้อมขนาดผัง/อุปกรณ์ตามเกณฑ์ Phase 0; reload และกลับหน้ารักษาข้อมูล/viewport | ยังไม่เริ่ม |
| 4 — Memory Boards & Realtime | Board objects/editor, persistence, multiplayer, merge/conflict, per-user undo/redo, presence และ reconnect/revoke | MB acceptance และหลาย client ผ่าน; ไม่มี overwrite/data loss เงียบ, Viewer read-only และบล็อก offline editing | ยังไม่เริ่ม |
| 5 — Memories (เดิม Living Stories) | Memories/Scene editor, media playback, album/photo-scene, preview/publish และ links | MM acceptance และ device/voice-after-gesture rules ผ่าน; draft/visibility ทำงานจริง; ไม่มี caption/transcript/narration บังคับ | ยังไม่เริ่ม |
| 6 — MVP Release Readiness | รวม end-to-end, security/a11y/performance checks, staging, migration/rollback, restore drill, monitoring, คู่มือและ review | Must/Foundation ครบ; มีหลักฐานผ่าน release gates และผู้ดูแลพร้อมก่อนเปิดจริง | ยังไม่เริ่ม |
| 7 — Should Features | On This Day บนเว็บและ Time Capsule หลังแผนผัง/บอร์ด/Memories เสร็จ; LINE ภายหลังแยกต่างหาก Legacy ตัดออก | AC-OD/TC และ release checks ของแต่ละโมดูลผ่านก่อนเปิดโมดูลนั้น ไม่ block main release/ไม่รอ LINE | ยังไม่เริ่ม |

## ตำแหน่งปัจจุบันภายใน Phase 0

| ขั้น | งาน | สถานะ / หลักฐาน |
| --- | --- | --- |
| 0.1 — Reconcile docs | รวมแหล่งอ้างอิงปัจจุบัน แยก baseline และข้อขัดแย้ง | เสร็จรอบแรก: requirements/open questions/docs index/map อยู่ใน commit `43831a5`; จะอัปเดตต่อเมื่อมี decisions ใหม่ |
| 0.2 — Close decisions | คุยบัญชี/คำเชิญ, Memory/Media/Life Book, ผัง, บอร์ด/realtime, Stories/Should และ API/ops/QA | **กำลังทำ**: research/บัญชี/ผัง 12/บอร์ด 13/realtime 14/Story 15 resolved ในขอบเขตเอกสาร; 16 Legacyตัดออก; 17ปิดข้อกำหนดเว็บ/18/23ปิดโมเดลแล้ว active19APIcontract; API/ops/QAยังเปิด ไม่ผ่านPhase0 gate. รอบ techstack (ADR-0035) + sign-off D1–D4/RF-01–10/D5a–e/Theme A (ADR-0036–0040) บันทึกแล้ว; final contract/mechanism/field freeze และ OQ-11/12/13 proofs/Ops20/QA21 ยังเปิด |
| 0.3 — Implementation handoff | รวม architecture/data model/API/UX/test/ops docs และ FR/AC → task → test → milestone | ร่างแล้ว: [architecture/data model](architecture-data-model-draft.md) (+ ข้อเสนอ schema S1–S11 §5.1 2026-12-22), [UX flows](ux-flows-draft.md), [test plan](test-plan-draft.md), [ops/go-live](ops-go-live-draft.md), [IT tasks](implementation-tasks-draft.md), [FR/AC trace](fr-ac-task-test-trace-draft.md); stack/conventions/sign-off D1–D5 บันทึกแนวทางแล้ว (ADR-0035–0040) — ยังต้อง review/freeze/sign-off/พิสูจน์ และแตก tickets จริง |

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
- ดำเนินการรอบคุย library/coding conventions/scaffold กับผู้ใช้แล้ว 2026-12-22 และบันทึกผลใน [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [tech-stack](tech-stack.md), [coding-conventions](coding-conventions.md); ยังต้องปิด Phase 0 gate/sign-off/proof ก่อนเริ่ม Phase 1 — ห้ามเริ่ม scaffold/install/code ก่อนผ่าน
- บันทึกสิ่งที่ทำ/หลักฐาน/งานถัดไปเมื่อเปลี่ยน phase; อย่าตั้งสถานะกำลังทำให้ research หรือ implementation ที่ยังไม่ได้เริ่ม

## เรื่องที่อยากคุยก่อนเลือกบริการและลงรายละเอียดต่อ

1. ช่วงเปิดทดลองจะเริ่มกี่ Family, กี่ User ที่เข้าแอปจริง และประมาณกี่คนเปิด/แก้บอร์ดเดียวกันพร้อมกัน (จำนวน User อาจน้อยกว่าจำนวน Member ในผังมาก)
2. งบโฮสติ้ง/สื่อ/อีเมล/realtime/backup รวมต่อเดือนที่ยอมรับได้เป็นเท่าไร และช่วงทดลองต้องใช้ฟรีทั้งหมดหรือยอมจ่ายบางส่วนได้

คำตอบล่าสุด: pilot ประมาณ 10 คนพร้อมกัน ส่วนใหญ่ดู แต่ต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกันได้; เว็บครอบครัวใช้ฟรี ไม่ใช้ library เสียเงิน และยึดงบบริการตั้งต้น 0 บาท ต้องวิจัยความเป็นไปได้ของ free tiers ต่อ ยังไม่เลือกบริการ/ลด scope เอง ดูหลักฐานและคำถามขนาดที่ยังค้างใน [STATUS](STATUS.md) กับ Comments ของ map; รายละเอียด login/invite และสิทธิ์คุยต่อใน ticket บัญชี/คำเชิญ
