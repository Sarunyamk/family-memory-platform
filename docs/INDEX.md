# ดัชนีเอกสาร Our Roots (Documentation Index)

> **สถานะ 2026-12-23:** Phase 0 gate ผ่าน + v1 frozen — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md). แถว “ร่าง/ยังไม่ freeze/Planned” ด้านล่างเป็นสถานะก่อน freeze และให้ยึด ADR-0046/contract ที่ freeze แล้ว; ยังไม่มี scaffold/code ใน repo.

ภาพรวมโปรเจกต์และวิธีเริ่มต้นสำหรับคนทั่วไปดูที่ [README หลักของโปรเจกต์](../README.md)

Agent ใหม่เริ่มที่ [STATUS — ทำต่อจากตรงไหน](STATUS.md) → [กฎการทำงานและส่งต่อ](agents/workflow.md) → [ข้อกำหนดปัจจุบัน](requirements.md) และ [คำถามที่ยังเปิด](open-questions.md) แล้วเปิดเฉพาะ ticket/ADR ที่เกี่ยวข้อง ก่อนลงมือให้ตรวจสถานะ Git/tickets จริงเสมอ

## แหล่งอ้างอิง

| เอกสาร | หน้าที่ |
| --- | --- |
| [STATUS](STATUS.md) | Snapshot ล่าสุด: phase/ขั้น, งานเสร็จ, คำถามค้าง, next action และ checklist ความพร้อม |
| [PROGRESS](PROGRESS.md) | Checklist ความคืบหน้ากลางสำหรับผู้ใช้: ทำถึงไหนแล้ว/งานถัดไป/สิ่งที่รอตรวจ-อนุมัติ + กติกาอัปเดตทุกครั้งที่ส่งงาน |
| [Agent workflow](agents/workflow.md) | ลำดับอ่าน, วิธี claim/ทำ/resolve งาน, skills ตามงาน และ checklist ก่อนส่งต่อ; ดู [Domain docs](agents/domain.md) และ [Issue tracker](agents/issue-tracker.md) |
| [Tech Stack ที่ยืนยัน](tech-stack.md) | ผลรอบ techstack 2026-12-22: Next.js/TS full-stack, Vercel Hobby, Prisma/Neon, Cloudflare R2/DO+WebSocket, Better Auth + ตารางเราเอง, Sharp/FFmpeg, Vitest/Playwright/axe; บัญชี/คีย์ผู้ใช้ถือเอง; ยังไม่ install/มี proof §5 |
| [แผนพิสูจน์ Phase 0 ร่าง](phase0-proof-plan-draft.md) | แผนพิสูจน์ OQ-13 Better Auth, dependency/license/Windows, OQ-11 free-tier/ความจุ, OQ-12 backup/restore, media, realtime, jobs/DB/CI + evidence template (PROOF-01–07; ยังไม่มี install/บัญชี/MCP/ผลรัน) |
| [Desk check เอกสารทางการ 2026-12-22](desk-check-official-2026-12-22.md) | ข้อเท็จจริงเบื้องต้นจากเอกสารทางการ (Better Auth, Vercel Hobby/Schedules, Cloudflare DO/R2 Free, Neon Free) สำหรับเตรียม proof — ไม่ใช่ผลรัน/บัญชีจริง |
| [Proof evidence log](proof-evidence-log.md) | บันทึกหลักฐานการพิสูจน์ Phase 0 (EV-001 environment, EV-002 registry metadata — partial; ยังไม่มี install/บัญชี/runtime) |
| [Checklist เตรียมบัญชี/สิทธิ์เพื่อเริ่มพิสูจน์](proof-setup-checklist.md) | สิ่งที่เจ้าของบัญชีต้องเตรียม (Vercel/Cloudflare/Neon ฟรี + MCP/สิทธิ์) และสิ่งที่ agent จะทำต่อ — ยังไม่ใช่ผลพิสูจน์ |
| [Coding Conventions & Scaffold](coding-conventions.md) | กฎโครงสร้าง/การเขียนโค้ด: แยกไฟล์ตามหน้าที่, kebab-case, component 1 ไฟล์/1 component (ตระกูลเดียวกันรวมได้), shared util 1 ไฟล์/1 ฟังก์ชัน, Zod env, Server Components First, constants แยกโฟลเดอร์/ไฟล์ตามเรื่อง, ก่อน/หลังเขียนโค้ด และส่งตรวจก่อน commit (อัปเดต 2026-12-23) |
| [Shared Code Registry](shared-code-registry.md) | ทะเบียนกลางของ shared util/hook/component — ค้นก่อนสร้างและอัปเดตทุกครั้งที่เพิ่ม/แก้ (อัปเดต 2026-12-23) |
| [Implementation task breakdown ร่าง](implementation-tasks-draft.md) | Phase 0.3 draft: IT-001–025 แยก task ตาม Phase/Milestone พร้อม acceptance/trace และ dependencies — stack/tooling ยืนยันแนวทางแล้ว (ADR-0035) แต่ยังไม่เริ่ม/ไม่ estimate/รอ freeze+proof |
| [FR/AC → Task → Test trace ร่าง](fr-ac-task-test-trace-draft.md) | Phase 0.3 draft: matrix FR/AC/spec → IT task → test/acceptance IDs → milestone (P1–P5) + Definition of Ready/Done — Planned ทั้งหมด |
| [Architecture & logical data model ร่าง](architecture-data-model-draft.md) | Phase 0.3 draft: logical layers, entity/relations/invariants/state machines; stack direction confirmed (ADR-0035) + **ข้อเสนอ schema S1–S11 (2026-12-22) ใน §5.1** — ยังไม่ freeze schema/DB/field/index/ไม่ใช่ Prisma schema หรือ migration |
| [UX flows ร่าง](ux-flows-draft.md) | Phase 0.3 draft: flows ที่ขาดใน prototype (login/invite/Family switch/Member/Group/roles/media/Memories/Boards/privacy/OD/Capsule) + loading/empty/error/a11y — ยังไม่ freeze UI |
| [UI / Theme Direction](ui-theme-direction-draft.md) | ข้อเสนอภาพจำ 4 แนวทาง + design tokens/typography/contrast, Board themes 3 แบบ และ Memories themes 3 แบบ; **ผู้ใช้เลือก A — Modern Heritage 2.0 แล้ว 2026-12-22 (ADR-0040)**; **อัปเดต 2026-12-23 (ADR-0047):** ตัวการ์ตูนอาตี๋ + motion/scroll + ลวดลายธีมบอร์ดยืนยันแล้ว — รายละเอียด/ทดสอบก่อน implement |
| [Mascot, Motion & Board Themes Design](mascot-design-and-motion.md) | Design direction ยืนยัน 2026-12-23 (ADR-0047): ตัวการ์ตูนอาตี๋ (original SVG), กติกา motion/scroll/reduced-motion, ธีมบอร์ด v2 layered paper-cut 3 แบบ, optional SFX ค่าเริ่มต้นปิด; **implement shared `AtteeMascot` + motion tokens/primitives + Family Tree motion (ADR-0059), polish pass home/login/page transition/profile book (ADR-0060) และ Animation System expansion (ambient/scroll story/mascot state machine/motion levels/DoD — ADR-0061) committed+pushed 2026-12-25 (`b71a492`…`3cc63da`)**; ภาพต้นแบบ [mascot](design/attee-mascot-concept.html) / [board themes](design/board-themes-concept.html) |
| [Motion / Animation Requirements](motion-requirements.md) | **Requirement 2026-12-24, expanded 2026-12-25:** Ambient Animation, Scroll Storytelling, Mascot Behavior System (14 states), Physical Interaction/Modern Skeuomorphism, Signature Animations, Family Tree animation priorities, Emotional Animation moods, Easter Eggs, Motion Levels, Definition of Done + สถานะ implement/planned + reduced-motion/no-blocking/no-paid-library + 3D CSS guidelines + §15 Backlog งาน Motion/Animation ที่ยังไม่เสร็จ + **แผน Motion รอบถัดไป 2026-12-26 (§15.10 M1–M5: Family Tree Must → Mascot/micro-delight → Memories/Life Book → Boards → token/QA proof) และไอเดียที่เสนอเพิ่ม (§15.11)** |
| [Test plan ร่าง](test-plan-draft.md) | Phase 0.3 draft สำหรับ ticket 21: test layers, fixtures/environments/browser matrix, a11y/perf เป้าหมาย, CI gates, DoD/evidence; tooling เบื้องต้น Vitest/Playwright/axe/GitHub Actions/Neon branch (ADR-0035) — Planned ไม่มีผลรัน |
| [Ops / go-live plan ร่าง](ops-go-live-draft.md) | Phase 0.3 draft สำหรับ ticket 20: environments/secrets, backup media 1+1/DB weekly 2 snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md))+restore drill, retention/jobs, observability/incident, go-live checklist; stack/provider direction confirmed (Vercel/Cloudflare/Neon — ADR-0035) แต่ owner/runbook/capacity/key/proof ยังเปิด |
| [Requirements](requirements.md) | รวม requirement ปัจจุบันและตารางแทนที่ข้อความเก่า; ยังไม่ใช่ schema/API ที่ freeze แล้ว |
| [ผลทบทวน Media/Life Book](../.scratch/product-docs/media-life-book-review.md) | เทียบขอบเขตticket23กับคำตอบ/ข้อค้าง แยกproduct decisionsจากcontract/QA; ไม่resolveหรือผ่านgateแทนผู้ใช้ |
| [หลักฐานไฟล์จากมือถือ](../.scratch/product-docs/research/23-mobile-media-input.md) | Apple/MDNและแผนทดสอบเลือกไฟล์/codec/แสดงข้ามiPhone-Android ยังไม่ใช่allowlist/libraryหรือruntimeที่ผ่าน |
| [กรอบพื้นที่ไฟล์](storage-planning.md) | ประมาณ30บัญชี/12คนใช้งานจริง ไม่ใช่concurrent; เริ่มต้น1ตระกูลใหญ่/อาจ3กลุ่มย่อยพื้นที่เดียวกัน ผู้ใช้ยังไม่ทราบรูป/วิดีโอเริ่มต้น แยกสูตรสถานการณ์จากปริมาณใช้จริง/GB/providerที่ยังไม่เลือก |
| [โควตาและขอเพิ่ม](quotas.md) | Ticket23ปิดโมเดล; นับจำนวน/พื้นที่/คำขอและไฟล์หลักยืนยันแล้ว main image2048px/2MB video100MB/10นาทียืนยันแล้ว input20MBภาพนิ่งยืนยันแล้ว รอGBรวม/processing;QT-01–26Planned |
| [สื่อและไฟล์หลัก](media.md) | Ticket23ปิดโมเดล: upload/สิทธิ์source/reuse/ซ่อน-แสดงกลับ/metadata/รูปซ้ำ/แก้ชน; inputตามADR-0032, outputJPEG/PNGหนึ่งรูปแบบต่อภาพ; MED-01–50 Planned. API19/Ops20/QA21รับcontract/processing/GB/ผลทดสอบต่อ |
| [Life Book](life-book.md) | หน้ารวมโปรไฟล์+Memoriesที่แท็กMemberอัตโนมัติตามADR-0034 กรองสิทธิ์ต้นทาง; ลำดับEvent Dateล่าสุดก่อน/ไม่ทราบวันที่ท้ายและรวมคลังยืนยันแล้ว ถอดแท็กตนเฉพาะรายการที่เห็นและไม่อยู่คลังยืนยันแล้ว ป้องกันแท็กกลับรายการเดิมยืนยันแล้ว เจ้าตัวกดอนุญาตเอง/ไม่เพิ่มแท็กทันที/ไม่adminแทนยืนยันแล้ว วันที่sourceไม่เปลี่ยนEventDate/ลำดับLife Bookอัตโนมัติ รอรายละเอียดquery LB-01–20Planned |
| [แท็กสมาชิก](member-tags.md) | อธิบายแท็กMemories/Board/ข้อมูลไฟล์ พร้อมถอดแท็กตนและป้องกันแท็กกลับในMemoriesรายการเดิม; ปุ่มอนุญาตโดยเจ้าตัวก่อนผู้จัดการเพิ่มแท็กใหม่ยืนยันแล้ว |
| [ร่างสัญญาAPIกลาง](api-contract.md) | Active19: guards/errors/revision/idempotency/result replay; ข้อความ403/404หลังloginยืนยันแล้ว; API-C-01–12Planned ไม่ใช่finalcontract/library choice |
| [Route/action map ร่าง](api-action-map.md) | Active19: route/action ครบกลุ่มในinventory พร้อมactor/guardsและtrace Planned; fields/limits/TTL/deny scope/securityยังเปิด ไม่ใช่final routes/library |
| [สัญญาต่อ action ร่าง](api-action-contract.md) | Active19 Foundation: envelope/error/idempotency/revision/atomic/paging + per-action กลุ่มบัญชี/Family/สิทธิ์/Member/ผัง/Life Book read/โควตา; deny เฉพาะ adjustable capability ยืนยันแล้ว; ไม่ใช่final/library |
| [สัญญาต่อ action รอบ Modules ร่าง](api-action-contract-modules.md) | Active19 Modules: per-action Boards/Realtime, Memories, Media, On This Day เว็บ, Time Capsule, Privacy/export/admin ops พร้อม revision/atomic/idempotency/error และ OQ ที่ยังเปิด; ไม่ใช่final/library |
| [Cross-cutting contract ร่าง](api-cross-cutting-contract.md) | Active19: idempotency/result retention TTL ต่อ action (`K0–K3`), security/session/reauth/rate-limit buckets, paging/cursor/tie-breakers, canonical error catalog, §6 webhook/cron/internal jobs boundary + JOB-01–04; ยังไม่ freeze ค่าตัวเลข/header/algorithm/library |
| [Capability override contract ร่าง](api-capability-contract.md) | Active19 OQ-02: catalog 7 capabilities, role presets, evaluation/inheritance/deny precedence, endpoints/audit/K2, tests CAP-OV-01–14; ยังไม่ freeze enum/field/UI/guard interaction/library |
| [API traceability matrix ร่าง](api-trace-matrix.md) | Active19: map API-C-01–12 + module acceptance → contract rows → QA/Ops scenarios, action-group cross-reference §2.1 และ scenario ID index §4 (Planned ไม่มี runtime test) |
| [Reference/cleanup/storage contract ร่าง](api-reference-cleanup-contract.md) | Active19 OQ-04: reference graph, cleanup eligibility/races, count quota vs bytes/reservation, retention/export/backup/restore, tests CLEAN-01–12; ยังไม่ freeze schedule/provider/GB/library |
| [Capsule หลังลบ Family + blind restore ร่าง](api-capsule-restore-mechanism.md) | Active19 OQ-08/OQ-09: preserved sealed Capsule/frozen recipients/owner cancel-delete/purge/no-recipient, blind restore metadata-only/no extra rights, tests CAP-RS-01–08; ไม่ freeze schema/scheduler/library |
| [Media access URL + export download contract ร่าง](api-access-export-contract.md) | Active19 OQ-07: signed URL ≤5 นาที/ทางเลือก proxy/cache, export download ตรวจสิทธิ์ทุกครั้ง/ไม่ใช่ bearer 7 วัน/invalidations, tests URL-EXP-01–10; ไม่ freeze mechanism/provider/library |
| [Parameter register ร่าง](api-parameter-register.md) | Active19: แยกค่ายืนยันแล้ว/ข้อเสนอ/เปิด (session/auth/quota/media/retention/TTL/limits/rate/GB) + tests PARAM-01–08; ไม่ freeze ค่าเทคนิค/GB/library |
| [Field/ID/revision conventions ร่าง](api-field-conventions.md) | Active19: JSON/ID/null-omit/unknown fields/partial update/time-zone/EventDate/revision units/envelope/projection/error precedence + tests FIELD-01–06; ไม่ freeze schema/enum/library |
| [Routing/URL/versioning conventions ร่าง](api-routing-conventions.md) | Active19: namespace `/api/auth`, `/api/me`, `/api/admin`, `/api/families`, action subresource/HTTP method, status/async, versioning, query/header/bulk/field-selection policy + tests ROUTE-01–06; ไม่ freeze route/header/library |
| [Route freeze inventory ร่าง](api-route-freeze-inventory.md) | Active19: รายการ route ที่ยัง placeholder/ต้อง freeze (RF-01–10: media upload/complete/retry, export/tree PDF download, blind restore, Capsule open/preview/ack, PATCH exceptions, DELETE body, notifications/OD/tree, privacy, ops/no-public) + completion checklist; ไม่ freeze route |
| [Enum/field naming register ร่าง](api-enums-fields-draft.md) | Active19: รวม enum/field wire ที่เสนอเทียบความหมายที่ยืนยันแล้ว (identity/roles/capability/quota/Profile/tree/Board/Memories/Media/Capsule/OD/export/audit) + จุดที่ต้อง freeze; ไม่ freeze ชื่อ/enum/schema/library |
| [Audit event catalog ร่าง](api-audit-events-draft.md) | Active19: แยก audit event ที่ ADR-0006/0007 บังคับ vs ข้อเสนอเพิ่ม (account/family/content/Capsule/quota/media/export/privacy) + envelope/fields/outcome, allowlist ไม่มี surface รุ่นแรก, no body/secret, FO/SA scope, retention 1 ปี; ไม่ freeze event/field |
| [Privacy/consent request flow ร่าง](api-privacy-request-flow.md) | Active19: ข้อเสนอ intake/route/schema/state machine (received→triage→awaiting_requester?→in_progress→resolved/rejected/withdrawn), mapping ไป action เดิมของโมดูล (ไม่ bypass consent/delete/export rules), audit/SLA 7 วันตามปฏิทิน/projection + tests PRIV-01–10; ยังไม่ freeze owner/SLA/route/enum |
| [แผนรวมสัญญาAPI](../.scratch/product-docs/api-contract-plan.md) | Active19: operation inventory/guards/auditOQ-02–03และลำดับร่างcontract ยังไม่มีfinal endpoints/schema/library; [freeze checklist ร่าง](../.scratch/product-docs/api-freeze-checklist.md) สรุปช่องว่างก่อน freeze/เงื่อนไขปิด 19 + [decision brief ร่าง](../.scratch/product-docs/api-freeze-decisions-brief.md) ทางเลือก D1–D6 + [sign-off sheet ร่าง](../.scratch/product-docs/api-signoff-sheet.md) ใบลงนามรวม D1–D4/RF-01–10/technical/evidence + [phase0-exit-checklist ร่าง](../.scratch/product-docs/phase0-exit-checklist.md) |
| [Roles / สิทธิ์ / actions](permissions.md) | ภาพรวม 7 roles, เจ้าของ/ผู้ช่วยรายโปรไฟล์, feature actions ที่ตรวจสิทธิ์ และประเด็นที่ยังเปิด |
| [ผังต้นไม้ / แผนตรวจรับ](tree-layout.md) | รวมกฎผังที่ยืนยันแล้ว flows, review navigation/a11y และแผน TR-01–18 ที่ยังไม่รัน พร้อมงานส่งต่อ API/realtime/QA/media |
| [บอร์ดความทรงจำ](boards.md) | ธีม/เครื่องมือ/mobile/crop/reaction/lifecycle/ข้อมูลวัตถุ สิทธิ์ตาม ADR-0017/0018 และ flows/งานส่งต่อ |
| [แผนตรวจรับบอร์ด](board-acceptance.md) | MBT-01–29 เชื่อมกฎบอร์ด/สิทธิ์/mobile/reaction กับงาน realtime/media/API/QA; ทุกกรณียังไม่ได้รันกับระบบจริง |
| [การแก้บอร์ดร่วมกัน](board-collaboration.md) | พฤติกรรมที่ยืนยันครบใน ticket 14: active edit/conflict/undo/network/presence/draft และงานส่งต่อ |
| [Logical contract ของ realtime](board-realtime-contract-draft.md) | ทิศทางส่วนกลางยืนยันบันทึก/กันแก้ตาม ADR-0020 + ข้อเสนอ logical API surface (snapshot/handshake/event/commands/presence/draft) และ REALTIME-01–06; transport/token/expiry/provider และผลทดสอบจริงยังต้องปิด |
| [ความทรงจำ (Memories)](stories.md) | ticket 15 resolved รอบโมเดล/พฤติกรรม: 5 หมวด/3 ธีม/สองรูปแบบ/Family-หนึ่งกลุ่ม/Like และ lifecycle; MM-01–18/ST trace ครบ 20 กรณี Planned ไม่ใช่ผลทดสอบ |
| [Legacy — ประวัติฟีเจอร์ที่ตัดออก](legacy.md) | ผู้ใช้สั่งไม่ทำตาม ADR-0025; ticket 16 resolved เพราะตัด scope ไม่ใช่งานส่งมอบ/คำถามที่ต้องทำต่อ |
| [Authentication](authentication.md) | วิธีเข้าใช้ที่เลือกแล้ว: invite รายคน/รหัสส่วนตัว/จำเครื่อง โดยไม่ผูก email/LINE พร้อม recovery ของผู้ดูแลคนเดียว |
| [Account lifecycle](account-lifecycle.md) | วงจรบัญชี/คำเชิญ/หลาย Family/กลุ่ม, creation grants, Inactive และป้องกันขาดผู้ดูแล |
| [Phases / Roadmap](roadmap.md) | ขอบเขตและเกณฑ์ผ่าน Phase 0–7; สถานะล่าสุดดู STATUS |
| [On This Day บนเว็บ](on-this-day.md) | 17ปิดข้อกำหนดเว็บแล้ว date precision/รายเดือน/ซ่อนเฉพาะตัว/คลัง/empty-error/ข้ามรอบ; OTD-01–13Planned [review/งานรับช่วง](../.scratch/product-docs/on-this-day-review.md) หลังmainfeatures LINEภายหลัง |
| [Time Capsule](time-capsule.md) | ticket 18 resolved เฉพาะโมเดล/พฤติกรรม; ADR-0027/0028/0029/CAP-01–34/TC-AC trace ยัง Planned; API/Media/ops/QA รับรายละเอียดและหลักฐานต่อ |
| [Open questions](open-questions.md) | ดัชนีประเด็นที่ยังต้องคุย/วิจัย พร้อมเจ้าของการตัดสินใจและ ticket ที่ต้องรับคำตอบ |
| [Glossary](../GLOSSARY.md) | คำศัพท์โดเมนกลาง |
| [ADRs](adr/) | ข้อตัดสินใจและเหตุผลที่ตกลงแล้ว; ใช้ร่วมกับ requirements |
| [Wayfinder Map](../.scratch/product-docs/map.md) | Destination, ข้อตกลงการทำงาน และลิงก์ผลของ tickets |
| [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md) | ลำดับการปิดคำถามและผลลัพธ์ที่ต้องได้แต่ละรอบ |
| [SRS baseline](../Our_Roots_SRS.md) | ที่มาของ FR/AC และข้อเสนอเริ่มต้น; มีข้อความที่ถูกแทนที่แล้ว ห้ามใช้เดี่ยว ๆ เป็นข้อกำหนดล่าสุด |
| [Prototype](../prototype/README.md) | แนวทาง UI และข้อจำกัดของ mock; ไม่ใช่หลักฐานว่าระบบจริงผ่าน acceptance |

## วิธีดูเมื่อข้อความต่างกัน

ใช้ requirements เป็นจุดเริ่มต้นและตามไปดู ADR/คำตอบของ ticket ที่อ้างไว้ คำตอบที่ยืนยันภายหลังแทนข้อความเก่าได้เฉพาะขอบเขตที่ระบุ; `Question`/`Progress` ใน ticket ที่ resolved เป็นประวัติ ไม่ใช่คำถามเปิดทั้งหมดในปัจจุบัน

ถ้า ADR หรือคำตอบที่ยืนยันแล้วยังขัดกัน ให้ดู open questions และขอข้อตัดสินใจจากผู้ใช้ก่อนนำส่วนนั้นไป implement ห้ามใช้ prototype หรือผล research ตัดสินกฎผลิตภัณฑ์แทนผู้ใช้

ผล research เป็นข้อมูลบริการ/เวอร์ชัน ณ วันที่ในรายงาน ไม่ใช่การยืนยันเลือกบริการหรือหลักฐาน install/build/test ผ่าน การปรับเอกสารรอบนี้ไม่ได้ตรวจสอบข้อมูลภายนอกซ้ำ
