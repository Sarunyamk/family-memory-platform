# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-22

ไฟล์นี้เป็น snapshot ส่งต่องาน ให้ตรวจ `git status` และสถานะ ticket จริงก่อนลงมือเสมอ; [roadmap](roadmap.md) กำหนดขอบเขต phases ส่วน ticket เป็นแหล่งสถานะงานย่อย

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation / ขั้น 0.2 — กำลังปิดคำถาม**
- แหล่งข้อกำหนดหลัก: [requirements](requirements.md), [คำถามเปิด](open-questions.md), ADRs และ tickets; baseline SRS/prototype/research ไม่ใช่ข้อกำหนดล่าสุดหรือผลทดสอบระบบจริงเพียงลำพัง
- Active: [19 API contract](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode รับช่วงจาก Codex (2026-12-22). มี [ร่างAPIกลาง](api-contract.md), [route/action map ร่าง](api-action-map.md), [สัญญาต่อ action ร่าง Foundation](api-action-contract.md), [รอบ Modules ร่าง](api-action-contract-modules.md), [Cross-cutting ร่าง](api-cross-cutting-contract.md), [Capability override ร่าง](api-capability-contract.md), [trace matrix ร่าง](api-trace-matrix.md), [Reference/cleanup/storage ร่าง](api-reference-cleanup-contract.md), [Capsule หลังลบ Family/blind restore ร่าง](api-capsule-restore-mechanism.md), [Media access URL/export download ร่าง](api-access-export-contract.md), [Parameter register ร่าง](api-parameter-register.md), [Field/ID/revision conventions ร่าง](api-field-conventions.md), [Routing/URL/versioning conventions ร่าง](api-routing-conventions.md) และ [Enum/field naming register ร่าง](api-enums-fields-draft.md) พร้อม API-C-01–12Planned และ [freeze checklist ร่าง](../.scratch/product-docs/api-freeze-checklist.md); ยืนยัน 2026-12-22 แล้ว: ข้อความ 403/404 หลัง login, Owner เชิญ User เดิมด้วย username ตรงตัวไม่มี directory/search, explicit deny เฉพาะ adjustable capability ไม่ตัดสิทธิ์พื้นฐาน/ไม่ข้าม safeguards + FO ตั้ง/ถอน deny เฉพาะสมาชิกที่ไม่ใช่ FO (ระดับ FO/platform เป็นของ SA), OQ-07 media URL คงเหลือ ≤5 นาที และ export download ตรวจสิทธิ์/ตัดทันทีทุกครั้ง, OQ-08 sealed Capsule หลังลบ Family (CAP-33/34), Active User ต้องมี ≥1 Family, OQ-09 blind restore โดย FO/SA, OQ-02 catalog ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline (ไม่แก้ Memories/Profile/Capsule/time/privacy; role-only powers ไม่อยู่ใน override), ไม่ทำ break-glass ในแอปรุ่นแรก และ OQ-12 backup rotation = 5 weekly snapshots เก็บแต่ละชุด≥30 วัน ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน. ยังเปิด: OQ-02 representation/inheritance/role mapping/revocation, OQ-04, OQ-07/08/09 mechanism/proof, OQ-11 storage/GB, OQ-12 capacity/operator/restore-drill proof, OQ-13, sibling-order/storage units/technical values/TTL/limits/rate-limit, per-action test trace→Ops20/QA21. Tracker20resolved/1claimed/2open; Phase0.2 ไม่ผ่านruntime/free-tier fit. 17เว็บ/23โมเดลปิดแล้ว อ่านreviewในHANDOFF.
- ยังไม่เริ่ม Phase 1 / setup ระบบจริง; prototype เป็น mock ไม่ใช่ระบบ production
- การเพิ่ม checklist/workflow รอบนี้ไม่ใช่การ resolve คำถามผลิตภัณฑ์

**คำสั่งผู้ใช้เพิ่มเติม (2026-12-18):** เรื่อง library และแนวทางเขียนโค้ดให้คุยภายหลัง เมื่อเอกสารพร้อมแล้ว ต้องกลับมาถามผู้ใช้อีกครั้งก่อนเริ่ม code รวมถึง setup/scaffold; ตอนนี้ยังไม่ต้องถามหรือกำหนด coding conventions แทนผู้ใช้

## ทำต่อจากตรงไหน

### งาน OpenCode (อัปเดต 2026-12-22)

- 2026-12-22: ผู้ใช้ขอให้ OpenCode รับช่วงจาก Codex บน repo เดิม main; active ticket 19 owner OpenCode; ไม่เปลี่ยนขอบเขต Phase 0 หรืออนุมัติ implementation/library แทน; อนุญาต local commit ใน scope ตาม AGENTS.md แต่ไม่ push/PR
- งาน OpenCode รอบ 2026-12-19 (model `opencode/deepseek-v4.1-flash-free`, session `ses_d7358f458ffe1VJqD8cfrLI9uP`) อยู่ใน worktree แยก `C:/Users/Mink/Desktop/works/family-memory-book-opencode-phase0` branch `docs/opencode-phase0-prep` จาก `3c98358`; หยุด CLI แล้ว ไม่มีงานเดินต่อและไม่พบ model quota error; drafts 8 ไฟล์ตาม [delegation brief](../.scratch/product-docs/opencode-delegation.md) ยังไม่ตรวจรับ/import/commit ตาม [review notes](../.scratch/product-docs/opencode-review-notes.md) และไม่ใช้ข้อค้นพบ provider เป็นผลยืนยันของโครงการ
- Main `C:/Users/Mink/Desktop/works/family-memory-book` เดินต่อ ticket 19; ห้ามใช้ scope นี้ตอบคำถามผลิตภัณฑ์แทนผู้ใช้หรือเริ่ม code/library ก่อนถึงรอบคุย

### ลำดับงานหลัก

1. อ่าน [workflow](agents/workflow.md) แล้วตรวจ git/tickets ล่าสุด
2. คำตอบ pilot/งบที่ได้รับบันทึกใน `## Comments` ของ [map](../.scratch/product-docs/map.md) แล้ว ส่วนที่ยังไม่ตอบคงไว้ด้านล่าง ไม่ถามซ้ำว่าต้องเผื่อ 10 editors/งบเท่าไร
3. งานบัญชีปิดแล้ว อ่าน [account lifecycle](account-lifecycle.md)/[authentication](authentication.md) แทนเปิดถามซ้ำ: no self-leave Family, optional groups, Inactive คงข้อมูล, grant ครั้งเดียวไม่หมดอายุเอง และป้องกันผู้ดูแลคนสุดท้าย
4. Research R2/media, LINE/cron และ ops resolved แล้ว อ่านรายงานที่ map อ้างก่อนใช้ข้อเท็จจริง ไม่ทำวิจัยซ้ำโดยไม่มีเหตุใหม่; หากเริ่ม ticket อื่นให้ตรวจ frontier สดและหลีกเลี่ยงการเปิด non-research decision หลายเรื่องพร้อมกัน
5. 12/13/14/15/17/18/23ปิดโมเดล/พฤติกรรมแล้ว;16Legacyตัดออก. Active19APIcontract (owner OpenCode รับช่วงจาก Codex): ยืนยัน 403/404, การเชิญ User เดิมด้วย username ตรงตัว, ขอบเขต/ผู้มีอำนาจ explicit deny, ผลกระทบ OQ-07 URL/export, OQ-08 sealed Capsule หลังลบ Family + CAP-33/34, Active User ≥1 Family, OQ-09 blind restore, OQ-02 catalog เฉพาะงานบริหาร/จัดการ, ไม่ทำ break-glass ในแอปรุ่นแรก และ OQ-12 backup rotation (5 weekly snapshots/≥30 วัน) แล้ว; ร่าง action map + สัญญาต่อ action Foundation (A/B/C/G) + Modules (D/E/F/H/I/J); ต่อด้วย OQ-02 representation/inheritance/role mapping/revocation, OQ-07/08/09 mechanism/proof, OQ-04/11/13 + OQ-12 capacity/operator/drill proof + technical values/rate limits/TTL/per-action test trace→Ops20/QA21. Ops20/QA21ยังopen ไม่ผ่านPhase0หรือเริ่มcode.

ได้รับคำตอบครบ: ไม่เปิด self-leave Family ใหญ่แต่ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงอยู่; ออกกลุ่มย่อยไม่กระทบตระกูลใหญ่; grant รอใช้จนถูกถอน; ป้องกัน Active Super Admin คนสุดท้าย ดู account-lifecycle/ADR-0012/0013 ไม่ถามคำตอบเหล่านี้ซ้ำ

ได้รับคำตอบเพิ่ม 2026-12-22: Owner เชิญ User เดิมด้วย username ตรงตัว ไม่มี directory/search/partial match ข้าม Family และตอบ generic เมื่อไม่พบ/Inactive/ไม่มีสิทธิ์; explicit deny ใช้เฉพาะ adjustable capability เหนือ grant ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety; FO ตั้ง/ถอน deny ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role), ระดับ FO/platform เป็นของ SA เท่านั้น; media/preview/thumbnail URL ที่ออกแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent; export download ตรวจสิทธิ์/ตัดทันทีทุกครั้งที่โหลด (ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้); OQ-08 sealed Capsule หลังลบ Family เก็บ Capsule+รายชื่อผู้รับเดิมจนถึงวันเปิด ผู้รับ User เดิม active เปิดได้แม้ไม่มี membership ของ Family ที่ลบ เจ้าของ active ยกเลิก/ลบก่อนกำหนดได้ FO/SA ไม่อ่าน body/preview/URL ไม่เพิ่มผู้รับ/ไม่ฟื้น Family ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge (CAP-33/34); Active User ต้องมี Family ใหญ่ ≥1 Family เสมอ ถอด membership/ลบ Family ที่ทำให้เหลือศูนย์ถูกบล็อกจนกว่าจะเพิ่มเข้า Family อื่น (pending/unactivated exempt; Inactive ก่อนเปิด Active ต้องมี ≥1 Family; ไม่มี auto-move); OQ-09 blind restore โดย FO/SA ภายใน 30 วันเห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา ไม่มีชื่อ/preview/body/สื่อ restore คืน visibility/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์อ่าน/admin audit; OQ-02 capability override ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read`) ไม่มี content-edit/Profile/Capsule ของคนอื่น/time/privacy; role-only powers ไม่อยู่ใน override รุ่นแรก; FO ตั้ง/ถอน allow/deny เฉพาะ non-FO และไม่เกินระดับ/scope, ระดับ FO/platform/Family Owner เป็นของ SA; ไม่ทำ break-glass ในแอปรุ่นแรก (ไม่มี role/ปุ่ม/API; กระบวนการนอกระบบ/offline runbook audit/แจ้งเจ้าของ); OQ-12 backup rotation = 5 weekly snapshots เก็บแต่ละชุด≥30 วัน ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน (RPO≤7วัน/RTOเป้า24ชม.; capacity/operator/drill ยัง Ops20/QA21). ดู ADR-0005/0006/0007/0013/0027/0029, time-capsule, account lifecycle, open-questions; ไม่ถามซ้ำ

สองเส้นทางข้างต้นคือการคุยกับผู้ใช้และการวิจัยข้อเท็จจริง ไม่ใช่การสั่งเริ่มทั้งสองงานจากไฟล์นี้ทันที ยึดคำสั่งผู้ใช้และ scope ของ session ที่กำลังทำ

## คำถาม pilot และคำตอบล่าสุด

- [x] ได้ข้อมูลเบื้องต้น: สัปดาห์แรกประมาณ 10 คนพร้อมกัน ส่วนใหญ่ดู; ตายายมีลูกจริง 8 คน และอยากได้บอร์ดแก้ร่วมกันคล้าย FigJam — หลักฐานใน Comments ของ map
- [x] ผู้ใช้ยืนยันให้ทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้; ต้องใช้เป็น requirement ไม่ใช่แค่ 10 connections ทั้งระบบ
- [x] ผู้ใช้ยืนยันใช้กันเองในครอบครัว ให้ใช้ฟรีและไม่ใช้ library เสียเงิน; ยึดงบบริการตั้งต้น 0 บาท ไม่เลือก paid plan/อัปเกรดเอง ต้องวิจัยความเป็นไปได้จริงก่อนเลือก
- [x] ได้ประมาณการบัญชีทั้งหมด30 และคนคาดใช้งานจริง12 ไม่เปลี่ยนข้อกำหนด10editorsบอร์ดเดียว
- [x] เริ่มต้นตระกูลใหญ่1Family และอาจ3Family Groups ไม่คูณพื้นที่หรือquotaตามกลุ่มย่อย
- [x] ผู้ใช้ตอบว่าจำนวนรูป/วิดีโอเริ่มต้นยังไม่ทราบ ให้ทำเอกสารต่อ; ไม่ใช้0หรือเต็มquotaแทนforecast
- [ ] ข้อมูล/หลักฐานที่ยังไม่มี: viewersพร้อมกันเพิ่ม ปริมาณไฟล์จริง/แนวโน้มอัปโหลด และจำนวนสมาชิกกลุ่มเมื่อจำเป็น; ไม่ต้องถามตัวเลขที่ยังไม่ทราบซ้ำเพื่อเดินเอกสาร

คำถามนี้ช่วยเลือกบริการ ไม่ได้บล็อกการอ่านเอกสารหรือการคุย login/invite ทุกประเด็น รายการข้อขัดแย้งอื่นอยู่ใน [open questions](open-questions.md)

## Checklist ความพร้อม Phase 0

- [x] มี baseline SRS, Glossary, ADRs, map และ decision tickets
- [x] มี prototype สำหรับทบทวน UI ของ Must features พร้อมข้อจำกัด
- [x] รวม requirements ปัจจุบันและตาราง supersession โดยเก็บ baseline เดิม
- [x] แยกคำถามเปิดและลิงก์ไปผู้รับคำตอบ
- [x] มี roadmap, สารบัญ, workflow และ snapshot ส่งต่องาน
- [ ] ได้คำตอบ pilot/งบและข้อจำกัดบริการที่เกี่ยวข้อง
- [x] Research R2/media, LINE/cron และ backup/observability ครบ พร้อมแหล่งทางการ/unknowns; ยังไม่ใช่การเลือก provider หรือผ่าน free-tier feasibility
- [x] ปิดบัญชี/คำเชิญและข้อขัดแย้ง self-profile/account lifecycle พร้อม spec/ADRs และ review
- [x] แตก ticket Memory/Media/Life Book และผูก dependency ไป API contract
- [x] ปิดโมเดล Memory/Media/Life Book รวมreuse/visibility/consent ตาม23/ADR-0032–0034; contract/processing/งบ/ผลจริงส่ง19/20/21
- [x] ปิดผังต้นไม้และพฤติกรรมขนาดใหญ่ในขอบเขตเอกสาร พร้อมแผนตรวจรับ; runtime/benchmark ยังต้องทำใน QA
- [x] ปิดโมเดล/UX บอร์ดและ semantics/logical architecture ของ realtime/conflict/undo ใน tickets 13/14 พร้อม ADRs/แผนตรวจรับ; ยังไม่ใช่ผล runtime ผ่าน
- [ ] ปิด API/พารามิเตอร์/หลักฐาน free-tier fit ของ realtime และคุย provider/library ตามรอบก่อน implementation ที่ผู้ใช้กำหนด
- [x] ปิดโมเดล/พฤติกรรม Capsule พร้อม ADR-0027/0028/0029/CAP-01–34 และ TC-AC trace; ยังไม่ใช่ runtime/contract freeze
- [ ] ปิดโมเดล/พฤติกรรม OD บนเว็บ; พัฒนาหลัง main features ส่วน LINE ภายหลัง
- [ ] ปิด API, ops และ QA/delivery พร้อมแก้ข้อขัดแย้ง authorization ข้ามโมดูล
- [ ] มี architecture/data model/API/UX/media/realtime/ops/test specs ตาม decisions ที่ยืนยัน
- [ ] แตก implementation tasks พร้อม FR/AC → task → test → milestone
- [ ] เมื่อเอกสารพร้อม กลับมาคุย library/แนวทางเขียนโค้ดกับผู้ใช้ และบันทึกข้อสรุปที่ยืนยันก่อน setup/scaffold หรือเขียน implementation
- [ ] ตรวจ phase gate และบันทึกความพร้อมก่อนเริ่ม Phase 1

ติ๊กเมื่อมีหลักฐานที่อ้างถึงได้ งานที่คุยอยู่แต่ยังไม่ยืนยันให้คง `[ ]` และบันทึกความคืบหน้าใน ticket อย่าใช้จำนวนช่องที่ติ๊กเป็นเปอร์เซ็นต์ความเสร็จ

## บันทึกส่งต่อรอบล่าสุด

- ร่าง [Cross-cutting contract](api-cross-cutting-contract.md): idempotency/result retention K0–K3 ต่อ action, security/cookie/CSRF/CORS/session/reauth/rate-limit buckets (ตัวเลขใหม่ยังเปิด), paging/cursor/query/tie-breakers (Life Book EventDate comparator, OD roundKey, search/cache), canonical error catalog, §6 webhook/cron/internal jobs boundary (ไม่มี public webhook/cron ใน v1, LINE deferred, internal job idempotent/lease/latest-state/redact, JOB-01–04); link จาก README/open-questions/api-contract/action map/tickets. ยังไม่ freeze TTL/header/algorithm/library.
- ร่าง [Capability override contract](api-capability-contract.md) (OQ-02 catalog/role presets/evaluation/inheritance/endpoints/audit/K2 + CAP-OV-01–14 + guard audit ownership/creator/blind restore และตรวจ role presets กับ permissions.md แล้วสอดคล้อง) และ [API traceability matrix](api-trace-matrix.md) (API-C-01–12/module acceptance → contract rows → QA/Ops scenarios + open proofs); ยังไม่ freeze enum/field/UI/guard interaction/tests/library.
- ร่าง [Reference/cleanup/storage contract](api-reference-cleanup-contract.md) (OQ-04: refs/cleanup eligibility/races, count vs bytes/reservation/reclaim, retention/export/backup deletion-ledger + tests CLEAN-01–12); ยังไม่ freeze schedule/provider/GB/reservation/library.
- ร่าง [Capsule หลังลบ Family + blind restore mechanism](api-capsule-restore-mechanism.md) (OQ-08/OQ-09: preserved sealed Capsule/frozen recipients/owner cancel-delete/no-membership open/no-recipient purge; blind restore metadata-only/30d/no extra rights + CAP-RS-01–08); ยังไม่ freeze schema/scheduler/fields/UI/library.
- ร่าง [Media access URL + export download contract](api-access-export-contract.md) (OQ-07: signed URL ≤5 นาที/ทางเลือก proxy/cache; export download ตรวจสิทธิ์ทุกครั้ง/ไม่ใช่ bearer 7 วัน/invalidation + URL-EXP-01–10) และ [Parameter register](api-parameter-register.md) (แยกยืนยันแล้ว/ข้อเสนอ/เปิด: auth/session/quota/media/retention/TTL/limits/rate/GB + PARAM-01–08); ยังไม่ freeze mechanism/ค่าเทคนิค/provider/library.
- ร่าง [Field/ID/revision conventions](api-field-conventions.md) (JSON/ID/null-omit/unknown fields/partial update/timezone/EventDate/revision units/envelope/projection/error precedence + FIELD-01–06); ยังไม่ freeze schema/enum/serialization/library.
- ร่าง [Routing/URL/versioning conventions](api-routing-conventions.md) (namespace `/api/...`, action subresource/method/status/async, versioning `/api` v1 + `/api/v2` breaking, query allowlist/no bulk/no client field-selection v1, header/CORS + ROUTE-01–05); ยังไม่ freeze route/method/header/library.
- ร่าง [Enum/field naming register](api-enums-fields-draft.md) (identity/roles/capability/quota/Profile/tree/Board/Memories/Media/Capsule/OD/export/audit · ค่าที่เสนอ vs ความหมายที่ยืนยัน + naming conflicts + open freeze); trace matrix §4 scenario ID index + §2.1 action-group → scenario map; enum register ตรวจกับ boards/stories/ADR แล้ว; §2.1 action trace map และ align relationship `kind` + Member delete/restore guard (FO/SA หรือเจ้าของ; graph.manage ไม่ให้ blind restore); รอบ 2 ระบุ Media visibility/purpose และ Capsule preserved state/Board command enum ที่ต้อง freeze; รอบ 3 เติม OD/Export/Audit fields (`AuditEvent.action` ตัวอย่าง, `CapabilityOverrideAudit`) และปรับ open-work table ใน [api-contract.md](api-contract.md) ให้ link ร่างจริง; เพิ่ม realtime logical API surface + REALTIME-01–06 ใน [board-realtime-contract-draft.md](board-realtime-contract-draft.md); audit ADR-0006/0007: User export = ข้อมูลบัญชี/โปรไฟล์ + เนื้อหาที่ผู้ขอสร้าง (ไม่ใช่ทุกเนื้อหาที่มองเห็น), Family export ตามสิทธิ์ FO/SA, capability audit record มี `action: "capability_override"`, แก้ owner ของ MB-01–08 ใน trace index เป็น requirements.md; ร่าง audit event catalog [api-audit-events-draft.md](api-audit-events-draft.md) + ตรวจ scenario refs ใน trace matrix 75 รายการ unresolved 0; รอบล่าสุดแยก audit event ที่ ADR บังคับ vs ข้อเสนอเพิ่ม, `allowlist_change` ไม่มี surface รุ่นแรก, [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md) §4 decisions แยกเจ้าของ (ผู้ใช้/Ops20/QA21/library) + ร่าง [api-freeze-decisions-brief.md](../.scratch/product-docs/api-freeze-decisions-brief.md) (ทางเลือก D1 OQ-08 cancel, D2 privacy flow, D3 audit tiers, D4 guard audit, D5 technical, D6 proofs; ยังไม่ตัดสิน); ยังไม่ freeze enum/field/schema/transport/library.
- เพิ่ม [API freeze checklist](../.scratch/product-docs/api-freeze-checklist.md) สรุป deliverables → ร่าง → ช่องว่างก่อน freeze → เจ้าของ/เกต + คำถามผลิตภัณฑ์ที่ยังต้องถาม (ยังไม่มี blocking; OQ-08 owner-cancel-after-Family-delete draft location รอ freeze ตอน mechanism) + เงื่อนไขปิด ticket 19/Phase 0; ยังไม่ resolve 19.
- ทำแล้ว: ปรับ [HTML prototype](../prototype/README.md) บอร์ดเป็นพื้นที่เลื่อน/ซูมและแผ่นบอร์ด มีขอบวัตถุ/เครื่องมือ/สิทธิ์ผู้สร้างกับผู้เพิ่ม ตาม [ADR-0017](adr/0017-family-board-space-and-object-ownership.md); ทุกสมาชิกรวม Viewer สร้างบอร์ดได้ ผู้สร้างและ Family Owner จัดแผ่นได้.
- ทดลอง: [เปิดบอร์ด](http://127.0.0.1:5501/prototype/index.html#/boards) เมื่อ local preview server ยังทำงาน; ไฟล์เปิดตรงได้ด้วย. ไม่ reset ข้อมูล localStorage ของผู้ใช้.
- หลักฐานรอบ prototype เดิม: [15 Node tests](../prototype/tests/README.md), JavaScript syntax และ Chrome visual smoke; เป็น mock ก่อนข้อกำหนดล่าสุด ไม่ใช่ mobile device/multi-client/production acceptance.
- ตรวจเอกสารรอบล่าสุด (freeze decisions brief D1–D6): 9 ไฟล์ links 470ผ่าน (ไม่รวมเทมเพลต HTML comment เดิมของ map 1 จุด), tables consistent, foreign-char/trailing whitespace 0, `git diff --check` ผ่าน; เป็นแผน/ร่าง ไม่มีruntime/security/device/QAจริง.
- ล่าสุด: 13/14/15 ปิดเฉพาะโมเดล/พฤติกรรมแล้ว 15 ใช้ชื่อ Memories/สองรูปแบบ/หมวด-ธีม/Like ตาม ADR-0024 พร้อม MM-01–18/ST trace; ยังไม่รันจริง. API/media/limits/provider-fit/QA ยังรับช่วง ไม่เพิ่ม UI หรือเริ่ม implementation.
- Active/ถัดไป: 19claimed owner OpenCode รับช่วงจาก Codex. อ่าน [APIกลาง](api-contract.md)/[route-action map ร่าง](api-action-map.md)/[สัญญาต่อ action ร่าง Foundation](api-action-contract.md)/[สัญญาต่อ action รอบ Modules ร่าง](api-action-contract-modules.md)/[Cross-cutting ร่าง](api-cross-cutting-contract.md)/[แผนaction inventory](../.scratch/product-docs/api-contract-plan.md). ยืนยัน 2026-12-22: 404/อ่านไม่ได้→“ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”โดยไม่เผยชื่อ/รูป/preview/การมีอยู่; 403/อ่านได้แต่แก้ไม่ได้→“ไม่มีสิทธิ์แก้ไข”; Owner เชิญ User เดิมด้วย username ตรงตัวไม่มี directory/search และ generic เมื่อไม่พบ/Inactive/ไม่มีสิทธิ์; explicit deny เฉพาะ adjustable capability ไม่ตัด baseline/ไม่ข้าม safeguards และ FO ตั้ง/ถอนได้เฉพาะสมาชิกที่ไม่ใช่ FO (ระดับ FO/platform เป็นของ SA); media/preview/thumbnail URL ออกแล้วใช้ได้จนหมดอายุ ≤5 นาที, export download ตรวจสิทธิ์/ตัดทันทีทุกครั้งที่โหลด; OQ-08 sealed Capsule หลังลบ Family + CAP-33/34; Active User ต้องมี ≥1 Family; OQ-09 blind restore โดย FO/SA; OQ-02 catalog เฉพาะงานบริหาร/จัดการที่เหนือ baseline (ไม่แก้ Memories/Profile/Capsule ของคนอื่น/time/privacy; role-only powers ไม่อยู่ใน override); ไม่ทำ break-glass ในแอปรุ่นแรก; OQ-12 backup rotation = 5 weekly snapshots เก็บแต่ละชุด≥30 วัน ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน. ต่อไปปิด OQ/product gaps ที่ค้างก่อน freeze (OQ-02 representation/inheritance/role mapping/revocation, OQ-04 cleanup/retention, OQ-07/08/09 mechanism/proof, OQ-11 storage/GB, OQ-12 capacity/operator/drill proof, OQ-13 auth library), technical values/TTL/limits/rate-limit/sibling-order/storage units/URL/cleanup, per-action test trace→Ops20/QA21; ไม่เริ่มcodeหรือคุยlibraryก่อนเอกสารพร้อม.
- Phase 0.2 คงเดิม; การแก้ prototype เป็นงาน UX ที่ผู้ใช้ระบุโดยตรง ไม่ผ่าน Phase 0 gate และไม่ยกเว้นรอบคุย library/coding ก่อน setup ระบบจริง.
- Git: ตรวจ git status/log จริงก่อนรายงาน commit; snapshot นี้ไม่ยืนยัน working tree สะอาด. งาน OpenCode รอบ 2026-12-19 ใน worktree แยกยังหยุดและ drafts ยังไม่ตรวจรับ; main เดิน ticket 19 ต่อ.

หลังทำงานแต่ละรอบ ให้อัปเดตบล็อกนี้และ checklist ที่เกี่ยวข้องตาม [ขั้นตอนส่งต่อ](agents/workflow.md) เพื่อให้ agent ถัดไปเห็นงานล่าสุดและการกระทำถัดไปที่ชัดเจน
