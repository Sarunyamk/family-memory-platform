# 19 — สัญญา API, error, idempotency และ rate limits

Type: grilling
Status: claimed
Blocked by: 09, 11, 12, 13, 14, 15, 17, 18, 23
Created: 2026-12-17

## Question

รวมข้อตัดสินใจทั้งหมดเป็น API contract เดียวที่ implement ได้ (HITL — agentร่างcontractและขอคำตอบเฉพาะproduct gaps):

รายการด้านล่างเป็นbaseline questions ไม่ใช่การยืนยันZod/route/framework/OTPหรือcoding conventions. ใช้authenticationปัจจุบันlocal invite/passphrase/sessionแทนemail OTP; libraryและแนวทางเขียนcodeต้องรอคุยหลังdocsพร้อมตามผู้ใช้.

- โครงสร้าง route ภายใต้ `/api/families/{familyId}/...` และ route auth/media/realtime/cron/webhook/export: ครอบคลุมทุกโมดูลและทุก operation; naming, nested vs flat, bulk operations, query params/filter/sort/pagination (cursor), field selection ถ้าจำเป็น
- JSON envelope สำเร็จ/ผิดพลาด, error code taxonomy, `fieldErrors`, `requestId`; mapping 400/401/403/404/409/413/429/5xx และหลัก 403 vs 404 สำหรับ resource ที่ไม่มีสิทธิ์
- versioning/concurrency: `version`/`expectedVersion` ต่อ entity/board, ETag/If-Match ถ้าใช้, การจัดการ conflict; คำสั่ง realtime ใช้ REST หรือ channel ใด, การออก token/room auth
- idempotency: `Idempotency-Key` สำหรับ mutation ใด (สร้าง entity, media finalize, capsule open, invites, webhook/cron), TTL/การเก็บผล, retry semantics; batch object updates
- validation: Zod เป็น source of truth ร่วม client/server, shared schemas/types, การ validate response; การ reject HTML/script และ unsafe payload
- auth/session/CSRF/origin/rate limits: นโยบายต่อ endpoint (auth OTP, invite, upload, access URL, realtime token, export, unlock capsule), ค่า limit, response header, 429 retry-after
- webhook/cron security: signature, secret header, replay protection, idempotency; signed URL TTL/scope
- สรุปเป็น route table/OpenAPI-compatible contract หรือ typed schema mapping และ test matrix; ADR สำหรับ conventions ที่ยืนยง

## Answer

<!-- เติมเมื่อ resolved -->

## Progress

- 2026-12-22 Owner OpenCode: ร่าง [สัญญาต่อ action รอบ Modules](../../../docs/api-action-contract-modules.md) ต่อจาก Foundation: groups D Boards+Realtime, E Memories, F Media, H On This Day เว็บ, I Time Capsule, J Privacy/export/admin ops; ระบุ revision/state units, validation, atomic/concurrency, idempotency/errors และ OQ ที่ยังเปิด (OQ-02/04/07/08/09/11/12/13, break-glass, technical values) โดยไม่ตัดสินแทนผู้ใช้; ยังไม่ freeze/ไม่ resolve19/ไม่เริ่ม code/library. Next: ปิด product gaps/OQ ที่ค้างก่อน freeze, capability catalog/sibling-order/storage units/rate limits/TTL/URL revoke/cleanup, per-action test trace→Ops20/QA21. ตรวจรอบนี้: relative linksในไฟล์ที่แตะ 375ผ่าน (ยกเว้นเทมเพลต HTML comment เดิมของ map 1 จุด), tracker20resolved/1claimed/2open active19 deps resolved, API-C-01–12ต่อเนื่อง, ตาราง action map/Foundation/Modules consistent, whitespaceผ่าน; ไม่มี runtime/security tests และไม่ freeze contract/library.

- 2026-12-22 Owner OpenCode: ผู้ใช้ยืนยันเพิ่ม 2 ข้อ — Owner เชิญ User เดิมด้วย username แบบตรงตัว ไม่มี directory/search/partial match ข้าม Family และตอบ generic เมื่อไม่พบ/Inactive/ไม่มีสิทธิ์; explicit deny ใช้เฉพาะ adjustable capability เหนือ grant แต่ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety. ร่าง [สัญญาต่อ action รอบ Foundation](../../../docs/api-action-contract.md): envelope/error/idempotency classes/revision units/atomic/paging ร่วม + per-action กลุ่ม A บัญชี/เชิญ/Family creation, B Family/กลุ่ม/สิทธิ์, C Member/โปรไฟล์/ผัง/Life Book read, G Quotas/พื้นที่; ระบุ open เช่น capability catalog/sibling-order/storage units/rate limits/TTL/exact fields; ยังไม่ freeze/ไม่ resolve19/ไม่เริ่ม code/library. Next: รายละเอียด groups D/E/F/H/I/J + security/rate-limit/paging/URL/cleanup trace→Ops20/QA21. ตรวจรอบนี้: relative linksในไฟล์ที่แตะ 490ผ่าน (ยกเว้นเทมเพลต HTML comment เดิมของ map 1 จุด), tracker20resolved/1claimed/2open active19 deps resolved, API-C-01–12ต่อเนื่อง, ตาราง action map/contract consistent, whitespaceผ่าน; ไม่มี runtime/security tests และไม่ freeze contract/library.

- 2026-12-22 Owner OpenCode (รับช่วงจาก Codex ตามคำสั่งผู้ใช้): ผู้ใช้ยืนยันข้อความ 404/403 หลังlogin — อ่านไม่ได้แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่เผยชื่อ/รูป/preview/การมีอยู่; อ่านได้แต่แก้ไม่ได้แสดง “ไม่มีสิทธิ์แก้ไข”; หน้าlogin/activation/คำเชิญคงgeneric. บันทึก ADR-0006/requirements/api-contract/open-questions แล้ว. ร่าง [route/action map](../../../docs/api-action-map.md) ครบทุกกลุ่มใน inventory พร้อม actor/guards/trace Planned และรายการที่ยังเปิด/ห้ามสมมติ endpoint. ยังไม่ freeze route/field/TTL/limits/library ไม่ resolve19. Next: ทำ per-action field/validation/revision/atomic/idempotency/result retention/error code table, explicit-deny scope ตาม OQ-02, paging/security/rate limits แล้วส่ง Ops20/QA21; ตรวจ links/metadata/diff รอบนี้ (ผลตรวจดูบันทึกส่งต่อ STATUS/HANDOFF).

- ตรวจรอบAPIกลาง2026-12-22: links345ผ่าน, tracker20resolved/1claimed/2open active19 depsทั้งหมดresolved, API-C-01–12IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments/baseline/research/diff whitespaceผ่าน. ไม่มีruntime/security tests ไม่freezecontract.

- 2026-12-22 Owner Codex: สร้าง [ร่างสัญญากลาง](../../../docs/api-contract.md): current authorization/source-target guards, response/error proposals, revision/idempotency/result replay/atomic boundaries และAPI-C-01–12Planned. ยังไม่freeze endpoints/schema/TTL/rate limits/libraryหรือresolve19.
- Next: รอยืนยัน: หากเปิดลิงก์ไปยังเนื้อหาที่ไม่มีสิทธิ์อ่าน ให้แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่แสดงชื่อ/รูปหรือบอกว่ารายการนั้นยังอยู่จริง; ถ้ายังอ่านได้แต่แก้ไม่ได้ จึงบอกว่าไม่มีสิทธิ์แก้ไข. เป็นข้อเสนอUXสำหรับ403/404 ยังไม่ถือว่าผู้ใช้ตอบแล้ว. จากนั้นขยายroute/action/request/response table และtraceตามinventory; explicit-deny scope/field contractsยังเปิด.

- ตรวจรอบปิดOD/เริ่มAPI: links400ผ่าน, tracker20resolved/1claimed/2open active19 depsทั้งหมดresolved, OTD-01–13IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments/baseline/research/diff whitespaceผ่าน. ยังไม่มีruntime/QA/contract endpointพร้อมใช้.

- ผลเริ่มaudit: OQ-03roleเฉพาะกลุ่มขัดFamily defaultถูกแทนด้วยADR-0017/0024แล้ว; OQ-02ไม่เปิดprivate/allowlistในBoard/Memoriesกลับมา สิทธิ์อ่านไม่ให้payload/source/profile-edit. explicit-deny scope/representation/contractยังเปิด. บันทึกinventory/auditในapi-contract-plan ไม่ใช่finalschemaหรือเลือกlibrary.

- 2026-12-21 Owner Codex: claimหลัง17resolvedเฉพาะเว็บและตรวจdeps09/11/12/13/14/15/17/18/23resolvedแล้ว เป็นdecision ticketเดียวที่active. เริ่ม [แผนจัดทำcontract](../api-contract-plan.md) และauditOQ-02/OQ-03กับspecsที่ยืนยันแล้วก่อนถามซ้ำ. ยังไม่เลือกroute/error/rate-limit/schema/libraryจากbaselineเป็นข้อตัดสินใจ.
- Next: inventory operations/guardsและตารางsupersessionของสิทธิ์; ร่างcontractที่ไม่ผูกlibrary แล้วถามเฉพาะพฤติกรรมที่ยังไม่มีคำตอบ. ไม่คุยcoding conventionsหรือlibraryจนรอบหลังdocsพร้อมตามผู้ใช้.

## Comments

- 2026-12-21 — Capsule 18 ยืนยัน popup ปิดชั่วคราวได้แต่รายการแจ้งเตือนค้างจนผู้รับเข้าหน้า Capsule และโหลดเนื้อหาสำเร็จ ไม่ใช่แค่คลิก/ไม่ต้องดูวิดีโอครบ. สถานะต่อ recipient ใช้ทุกอุปกรณ์ ไม่ล้างของคนอื่นจากการเปิด/เจ้าของ preview. โหลด/authorization ล้มเหลวไม่ mark opened. รับ acknowledgement/retry/idempotency/per-recipient/cross-device consistency และ partial-load/error mapping ก่อน freeze fields; ไม่เพิ่ม read-receipt dashboard/mark-unread/LINE เอง. CAP-01–18 Planned ยังไม่รันจริง; ข้อความรอ popup/นิยาม opened รอบเก่าตอบแล้วใน ADR-0027.

- 2026-12-21 — Capsule 18 ยืนยัน timezone Family เริ่ม Asia/Bangkok/เวลา server เป็นเกณฑ์ เปิดให้ผู้รับของ sealed Capsule เมื่อถึงกำหนดไม่ขึ้นกับแจ้งเตือน. เจ้าของแก้ผู้รับ-วันก่อนกำหนดได้แม้ sealed ต้องเหลือ User Family เดียว ≥1/วันอนาคต ห้ามย้อนหลังหรือเปิดทันที; ครบกำหนดล็อกผู้รับและวันทุก role ไม่ใช้เลื่อนเวลาเพื่อกลับมาแก้ body. เว็บแจ้งเตือนค้างต่อ recipient จนคนนั้นเปิด ไม่ล้างเมื่อคนอื่นเปิด/เจ้าของ preview. Popup/dismiss/นิยามเปิด/cross-device acknowledgement ยังรอ 18 ห้าม freeze openedAt จากข้อเสนอ. รับ time-write/revoke/notify races และ action matrix ตาม ADR-0027/CAP-01–15 Planned ไม่ใช่ runtime evidence; LINE ทีหลัง.

- 2026-12-21 — Capsule 18 ยืนยันทุก active Family member รวม Viewer สร้างได้ เจ้าของอ่าน/แก้ข้อความและสื่อก่อนกำหนดแม้ sealed ถึงกำหนดเนื้อหาอ่านอย่างเดียว; แทน baseline sealed ห้ามเจ้าของแก้ทุกอย่างตาม ADR-0027 ฉบับล่าสุด. ต้องตรวจเวลา/authorization ที่ server ขณะรับคำสั่งเขียน ไม่ใช้ปุ่มหน้าเว็บหรือหน้าที่เปิดค้างเป็นเกณฑ์; source Media/consent ยังใช้สิทธิ์เดิม. CAP-01–11 Planned ยังไม่รันจริง; รอวันเวลา/timezone/เปลี่ยนผู้รับ-วัน/ลบก่อน freeze contract ไม่ตีความให้ร่างเผยแพร่เองเพียงเวลาผ่าน.

- 2026-12-21 — Capsule/สิทธิ์ผู้ดูแลล่าสุด ADR-0027/0028: FO ที่ไม่ใช่เจ้าของดู/แก้วันเปิดก่อนกำหนดเป็นอนาคต ห้ามย้อนหลัง/เปิดทันที แจ้งเจ้าของบนเว็บ; ไม่มี role grant อ่าน body ก่อนเวลา หรือแก้ payload/ผู้รับ. SA ดูภาพรวมบัญชี/Family/กลุ่ม/สิทธิ์/พื้นที่/audit และ metadata Capsule ของคนอื่น (เจ้าของ/ผู้รับ/วัน/สถานะ) ไม่เปิด body ก่อนเวลา หลังเวลาต้องเป็นผู้รับที่มีสิทธิ์. การรวม SA+FO ไม่ bypass guards หรืออ่านข้ามกลุ่มในโมดูลอื่น. ต้องแยก metadata/body/preview/URL/export responses และตรวจ authorization/time/revision จริง; ยังรอ creation/owner editing/lifecycle ก่อน freeze contract. CAP-01–08 Planned ไม่ใช่ runtime tests.

- 2026-12-21 — Capsule 18 ยืนยันเนื้อหาข้อความ/หลายรูป/หลายคลิป ไม่มีเสียงแยก ผู้รับ User ใน Family เดียวหนึ่ง/หลายคนรวมตัวเอง ไม่มี outside invite/auto group recipients/Member ไม่มี User. ADR-0027 แยกเจ้าของ Capsule แก้เนื้อหา กับ Family Owner ดู/แก้วันเปิด ไม่ให้ role แก้ payload ภายในหรือเปลี่ยนผู้รับจากสิทธิ์วันเพียงอย่างเดียว. ยังรอสิทธิ์อ่าน/ช่วงวันและสถานะที่เปลี่ยนได้; ไม่ freeze field permissions หรืออนุมานอ่านก่อนเวลาเอง. CAP-01–04 Planned ไม่ใช่ runtime tests.

- 2026-12-21 — ผู้ใช้ชี้แจง OD บนเว็บยังทำหลัง main features เช่นเดียวกับ Capsule; LINE ทีหลัง. คืน dependency 17 สำหรับสเปกเว็บตาม ADR-0026 ล่าสุด ไม่ยกเว้นคำถาม OD ทั้งหมดจากเอกสาร. แยกส่งมอบ core ก่อนโมดูลภายหลัง และไม่รอ LINE เพื่อเปิดเว็บ; ประวัติถอน dependency รอบก่อนถูกแทน.

- 2026-12-21 — On This Day deferred-by-user (17) ตาม ADR-0026 แนวทางอนาคตเป็นความทรงจำย้อนหลังบนเว็บ ไม่เดิน LINE ของฟีเจอร์นี้ตอนนี้. ถอน dependency 17 สำหรับ API รุ่นปัจจุบัน ไม่ออกแบบ OD schema/routes/jobs/LINE linking เพื่อผ่าน Phase 0. เมื่อผู้ใช้กลับมาทำให้เปิด dependency/กฎ/acceptance ใหม่ก่อน implementation ของฟีเจอร์นี้; ไม่ถือว่า 17 resolved และไม่เปลี่ยน notification ของ Capsule เอง.

- 2026-12-20 — ผู้ใช้สั่ง “Legacy ตัดออก ไม่ทำ” ตาม ADR-0025. ถอน dependency 16 และงาน schema/routes/permissions/search/structured recipe/source references ของ Legacy ออกจาก contract; ไม่ย้ายไป Should/backlog หรือโมดูลอื่นเอง. ข้อเสนอ Legacy/ADR-0023 ใน Comments เก่าเป็นประวัติที่ถูกแทน ไม่ต้องถาม recipe/ผู้ถ่ายทอดหรือออกแบบ API โมดูลนี้.

- 2026-12-20 — Ticket 15 resolved รอบ Memories แล้ว: ตาราง action/lifecycle และ MM-01–18/ST trace ครบ 20 กรณีใน stories/ADR-0024. Like ในคลังแสดงยอด/ชื่อเล่นแต่เพิ่มหรือยกเลิกไม่ได้; unpublish/soft delete ซ่อนผลและกดไม่ได้ เก็บ Like เดิมตาม retention; restore เป็นร่างคงคลัง ไม่เผยแพร่เอง; publish ใหม่คำนวณ Like ตามสิทธิ์ล่าสุด. รับ atomic publish/revoke/Like/counts-list-cache และ actor/archived guards จริง ไม่ใช้ผลเอกสารเป็น runtime. ไม่สร้าง private audience หรือเปลี่ยนสิทธิ์กู้; ข้อความรอคำตอบ 15 รอบเก่าเป็นประวัติในส่วนที่ปิดแล้ว.

- 2026-12-20 — Ticket 15 ยืนยัน catalog/default Memories: หนึ่งใน 5 หมวดกิจกรรมครอบครัว/ไปเที่ยว/วันสำคัญ/ชีวิตประจำวัน/อื่น ๆ (เริ่มกิจกรรมครอบครัว), 3 ธีมสมุดภาพ/โพลารอยด์/เรียบง่าย (เริ่มสมุดภาพ), ทุกธีมรองรับอัลบั้ม default และภาพเป็นฉาก. แก้หมวด/ธีม/รูปแบบของ published ผ่าน working draft/publish ใหม่ตาม ADR-0021 ไม่เปลี่ยน live จาก save ร่างหรือรีเซ็ต Like. ยังรอ Like ตาม lifecycle ก่อนปิด 15; ไม่กำหนด enum/field/schema/routes/library จากชื่อผลิตภัณฑ์เอง.

- 2026-12-20 — Ticket 15 ยืนยันเพิ่ม: เปลี่ยน audience ผ่าน publish ใหม่ ตรวจ source Media และยืนยันก่อนขยาย; ลิงก์/preview/Life Book/API ใช้สิทธิ์ปัจจุบัน. Like ของผู้หมดสิทธิ์ดูคงข้อมูลแต่ซ่อนชื่อ/ไม่นับ เมื่อมีสิทธิ์อีกครั้งแสดง/นับหนึ่งครั้ง. ใช้ ADR-0024/stories ฉบับล่าสุด ต้องตรวจ race ระหว่าง publish/revoke/Like และการไม่เปิดชื่อผ่าน counts/list/cache ตาม QA; ไม่ถือว่าข้อเสนอสิทธิ์ของรอบเก่ายังค้าง. ยังรอหมวด/ธีมเริ่มต้นและ Like lifecycle ก่อน freeze API.

- 2026-12-20 — Memories (ชื่อใหม่ Story), ticket 15 ยัง claimed: ADR-0024 ยืนยันเผยแพร่ Family หรือหนึ่งกลุ่มที่ผู้สร้างอยู่ ไม่มี published private/allowlist; ร่างแยกเผยแพร่. Like ทั้งรายการหนึ่งครั้งต่อ User รวมผู้สร้าง กดซ้ำยกเลิก ดูจำนวน/ชื่อเล่นเฉพาะผู้มีสิทธิ์ดู ไม่มี dislike/แยกรูปคลิป. รับหมวด/ธีม/อัลบั้ม-ภาพเป็นฉากแยกกัน เปลี่ยนรูปแบบคงข้อมูล/Like ตาม stories. ยังรอเปลี่ยนผู้ชม/Like เมื่อสิทธิ์เปลี่ยน/lifecycle ต้องปิดต่อก่อน freeze API ไม่เลือกชื่อ field/route หรือสรุป retry/race mapping จากเอกสารนี้.

- 2026-12-20 — Input 16 ยัง claimed/ADR-0023: Legacy หมวดอาหาร/ประเพณี/กิจกรรม-เกม/คำสอน/อื่น ๆ แนบรูป/คลิปได้ ทุก active Family member รวม Viewer สร้าง ผู้สร้าง/Family Owner ที่ดูได้แก้และจัดการเท่านั้น ไม่ใช่ Editor ทั่วไป ไม่มี private/groups bypass สิทธิ์กู้เดิม. Actor/creator/visibility/capability checks ต้องใช้ข้อยกเว้นนี้ ไม่ใช้ role matrix Legacy เก่า; recipe/ผู้ถ่ายทอด/field/lifecycle/concurrency ยังรอคำตอบ ไม่ freeze schema/Story workflow โดยอัตโนมัติ.

- 2026-12-20 — Ticket 15 resolved ด้านโมเดล/พฤติกรรม: [stories](../../../docs/stories.md)/ADR-0021/0022/ST-01–20 เป็น source ปัจจุบัน. รับ draft/published refs/atomic publish/version/save conflict/Actor Creator-Owner/visibility/lifecycle/restore-as-draft/validation/error mapping. ไม่มี narration/เพลง/ซับ-transcript/Story crop-trim/duplicate และ publish ไม่ตรวจ required transcript/speech flag จากข้อเสนอที่ user ปฏิเสธ. Metadata ชื่อ/Media readiness ตาม spec; schema/limits/URL revoke/consent matrix ยังร่วม 23/20/21 ไม่ freeze จาก resolved 15.

- 2026-12-20 — Input 15/ADR-0022 ยืนยัน creation/lifecycle/private แล้ว: active Family members รวม Viewer สร้าง Story; ผู้สร้าง/Family Owner ที่ดูได้ทำ edit/publish/unpublish/archive/เปิดกลับ/ลบเท่านั้น. Owner ไม่มี private/groups bypass, allowlist/tag ไม่ให้คนอื่นแก้อัตโนมัติ; restore ถังขยะสิทธิ์เดิม/OQ-09 ไม่เพิ่ม private read. ตรวจ Actor/creator/membership/visibility/สถานะ/version ก่อน retry/publish ไม่ใช้ Editor role เดิมหรือ cache ให้สิทธิ์เพิ่ม. Story conflict เป็นตรวจตอน save ไม่ยก Board reservation/local-draft-24h มาใช้เอง.

- 2026-12-20 — Input 15/ADR-0022 เปลี่ยน Story edit ให้เฉพาะผู้สร้าง/Family Owner ที่ผ่านสิทธิ์เข้าถึงและสถานะล่าสุด ไม่ใช่ Editor/Group Owner/ผู้ถูกแท็กทั่วไป. Draft conflict ต้องให้รายหลังคงงานทบทวนกับล่าสุด ไม่ silent overwrite/auto-merge และไม่ใช้ Board reservation อัตโนมัติ. Tags เป็นระดับเรื่องไม่เพิ่ม view/edit/กลุ่ม/allowlist. Creation/publish/lifecycle/private mapping ยังเป็นคำถาม 15 ไม่ freeze เพิ่ม grant หรือ private bypass; ตรวจ Actor/creator immutable/role+membership+visibility/version ในงาน API.

- 2026-12-20 — Input 15 ยืนยัน restore Story กลับร่าง ไม่เผยแพร่เอง คงคลังเดิมถ้ามี และไม่มีทำสำเนาทั้ง Story. Restore สิทธิ์/30 วันตาม ADR-0007 และไม่ให้ผู้กู้ได้อ่าน private เพิ่ม; ออกแบบการคง working draft/ฉบับเดิม/refs โดยไม่ทิ้งข้อมูลหรือเปิด published เก่าอัตโนมัติ. สร้างเรื่องใหม่/reuse Media ยังต้องตรวจสิทธิ์แยก; tags/concurrency ยังเป็นคำถาม 15 ไม่ freeze schema จาก input นี้.

- 2026-12-20 — Input 15 ยืนยัน Story archive อ่าน published edition จากคลังตามสิทธิ์แต่เนื้อหา read-only จนเปิดกลับ; unpublish ซ่อนจากผู้ชมโดยเก็บข้อมูล/ร่าง. API state/transition ต้องแยกการจัดเก็บ การเปิดเผยแพร่ และ draft/published edition ไม่ทำให้ archive เปิด draft หรือใช้ลิงก์เก่าข้าม unpublish. Restore-after-delete/duplicate ยังเป็นข้อเสนอ 15 ไม่ freeze จาก input นี้; ส่วน private blind restore ยัง OQ-09/ops ตามเดิม.

- 2026-12-20 — Input 15 ยืนยัน publish readiness: ชื่อ/อย่างน้อยหนึ่งฉาก/ทุกสื่อพร้อมและมีสิทธิ์ตามกฎต้นทาง ก่อนเปลี่ยน published edition. ร่างเก็บงานไม่เสร็จได้แต่ไม่ข้ามสิทธิ์/consent; publish ที่ไม่ผ่านต้องคงร่าง/ฉบับเดิม. Runtime failure หยุดฉาก retry/skip ไม่ข้ามเงียบ fallback เฉพาะข้อมูลที่ดูได้. รับ atomic validation/การแก้ซ้อน/publish rollback/error mapping ร่วม 23/21; ticket 15 ยัง claimed และไม่ freeze route/schema/library จาก input นี้.

- 2026-12-20 — Input ticket 15 ยัง claimed: [ADR-0021](../../../docs/adr/0021-story-published-edition-and-working-draft.md)/[stories](../../../docs/stories.md) ยืนยันแก้ Story published ผ่าน working draft ผู้ชมยังเห็นฉบับเดิมจนผู้มีสิทธิ์ publish ใหม่. รับออกแบบ draft/published references และ validation สื่อ/consent/สิทธิ์ปัจจุบันเมื่อเผยแพร่ ไม่ให้การคงฉบับเดิมเลื่อนการถอนสิทธิ์หรือ consent. ยังไม่ freeze จำนวนสื่อต่อฉาก/schema/autosave/concurrency หรือสิทธิ์ preview/publish และไม่ resolve API.

- 2026-12-20 — Ticket 14 resolved เฉพาะ semantics/logical architecture: [collaboration](../../../docs/board-collaboration.md), ADR-0019/0020 และ [logical contract](../../../docs/board-realtime-contract-draft.md). รับ version/atomic ordering/reservation ที่กัน client เก่า/คำสั่งผลไม่ทราบ/idempotency/snapshot-catch-up/draft cleanup/revoke/expiry/error mapping และหนึ่ง gesture หรือจบแก้เป็นหนึ่ง Undo (ไม่เท่าหนึ่ง network message). ผู้ออก API ต้องกำหนดค่าพารามิเตอร์และ expected result เชิงคำสั่งร่วม QA ก่อน implementation; ไม่เลือก provider/library จากการ resolved 14 และไม่ใช้ Neon/route/schema baseline เป็นของยืนยันแล้ว.

- 2026-12-20 — Input 14 ยัง claimed: draft อุปกรณ์/บัญชีเดิม ≤24 ชั่วโมง ข้าม refresh ล้างเมื่อบันทึก/ยกเลิก/logout/เปลี่ยนบัญชีและตรวจสิทธิ์ก่อนคืน/ส่ง; User เดียวหลายหน้า/เครื่องไม่ bypass ชิ้น busy, Undo/Redo แต่ละหน้าแยก. รับออกแบบ cleanup/revoke/ordering/คำสั่งผลไม่ทราบและการกู้ undo-delete เทียบ trash permission. [Realtime contract draft](../../../docs/board-realtime-contract-draft.md) ยังเป็นข้อเสนอ ไม่ freeze route/schema/token/storage/provider จากการรับ input นี้.

- 2026-12-19 — รับ input ความคืบหน้า ticket 13: [boards](../../../docs/boards.md)/ADR-0018/[แผน MBT](../../../docs/board-acceptance.md). รวมอำนาจ Family Owner ทุกบอร์ด/ทุกวัตถุ แต่เปลี่ยน reaction แทนคนอื่นไม่ได้; ตรวจ actor/ผู้เพิ่ม/Family/role/lock/คลัง/soft-delete ฝั่ง serverและ revoke ทุก mutation. Crop/transform เป็นของวัตถุ ไม่ใช่แก้ original; reaction หนึ่งสถานะต่อบัญชีต่อวัตถุ (ยกเว้นสติ๊กเกอร์) ต้องรับ retry/race/restore อย่างสอดคล้องกับ ticket 14. ขอบเขต Media/แท็กยังรอคำตอบ 13/23; ไม่ freeze schema/route หรือเปลี่ยนสถานะ ticket นี้.

- 2026-12-19 — รับ input จาก ticket 12: [tree-layout](../../../docs/tree-layout.md) และ ADR-0014–0016 กำหนด root scope/lifecycle, profile ownership/custodian/helper/reapproval, conflict UX และปีเกิดบังคับหรือ explicit unknown. ต้องกำหนด atomic version/transaction/idempotency, root replacement/deletion races, sibling order persistence, User binding+helper suspension และ recheck permissions/graph invariants; ยังไม่ freeze schema/ETag/validation library จากเอกสารนี้.

- 2026-12-21 — Capsule 18 ยืนยันยกเลิกก่อนกำหนดกลับเป็นร่างคงเนื้อหา/ไม่เปิดตามกำหนดเดิม ต้องตั้งเวลาอนาคตตรวจผู้รับและปิดกล่องใหม่; stale notification/retry ต้องไม่เปิดร่างหรือแจ้งผู้รับจาก revision เดิม. เจ้าของ Inactive/ถูกถอด Family หลังปิดกล่องยังเปิดแก่ผู้รับที่มีสิทธิ์ตามกำหนด ไม่โอนเจ้าของหรือให้ FO/SA อ่านก่อนเวลา. รับ cancel-time/edit-date/revoke/source-access races จริงก่อน implementation ตาม ADR-0027/CAP-01–21 Planned ไม่ใช่ runtime evidence. ยังรอลบ/restore/ผู้รับหมดสิทธิ์และ retention.

- 2026-12-21 — Capsule 18/ADR-0029 ยืนยันเจ้าของที่ยังมีสิทธิ์ลบก่อน/หลังถึงกำหนด soft delete 30 วัน ซ่อน body/list/notify ไม่ลบ shared Media. ผู้รับ Inactive/ถูกถอด Family หยุดอ่าน/แจ้งเตือน แต่คงรายชื่อ/สถานะเปิด เมื่อคืนสิทธิ์ใช้กำหนดเดิมและเตือนเฉพาะยังไม่เปิด; แม้หมดสิทธิ์ทุกคนไม่โอนให้อื่น/ไม่เปิดแก่ผู้ดูแล. ต้องแยก frozen recipients จาก current eligibility และตรวจ delete/revoke/open/notify/cache/reference-safe purge จริง. Restore state/สิทธิ์ลบผู้ดูแลยังรอ 18 ไม่กำหนดจากกฎ Memories; CAP-01–24 Planned ไม่ใช่ runtime evidence.

- 2026-12-21 — Capsule 18 ยืนยัน restore FO/SA ภายใน 30 วันตามสถานะตอนลบ: ลบก่อนถึงกำหนดคืน draft แม้กำหนดเดิมผ่านขณะอยู่ถังขยะ ต้องตั้งอนาคต/seal ใหม่; ลบหลังถึงกำหนดคืน read-only/วัน-ผู้รับ-opened เดิม เตือนเฉพาะผู้มีสิทธิ์ที่ยังไม่เปิด ไม่เพิ่ม body access ให้ผู้กู้. เปลี่ยน Family timezone ไม่เปลี่ยน instant ของ Capsule เดิม เปลี่ยนเฉพาะการแสดงเวลา รายการใหม่ใช้ timezone ใหม่. ต้องแยก readiness ตอนลบออกจากผู้รับเคยคลิกจริง/เวลาปัจจุบัน และตรวจ restore-revoke-notify/retry จริง ตาม ADR-0027/0029/CAP-01–27 Planned ไม่ใช่ runtime evidence. ยังรอ seal validation/ผู้ดูแลลบ/preview.

- 2026-12-21 — Capsule 18 ยืนยัน seal มีชื่อ/เนื้อหา ≥1/ผู้รับ ≥1/อนาคต/สื่อพร้อมและมีสิทธิ์ครบ ร่างไม่ครบเก็บได้. FO ใน scope/SA soft delete พร้อม audit เมื่อจำเป็นได้โดยไม่อ่านก่อนเวลา/แก้ payload/ผู้รับ/เจ้าของ; restore ตาม ADR-0029 ไม่ bypass body access. ผู้สร้างเลือกตนเองคนเดียวหรือร่วมผู้อื่นได้ preview ก่อนกำหนดไม่ mark opened ในฐานะผู้รับ. CAP-01–30 Planned ไม่ใช่ runtime evidence; ยังรอ preview ข้อความและ validation การแก้ sealed ที่มีสื่อใหม่ไม่พร้อมก่อนปิดรอบ 18 ไม่สร้าง working edition/library เองจากข้อเสนอ.

- 2026-12-21 — Capsule 18 resolved โมเดล/พฤติกรรมแล้ว: time-capsule/ADR-0027/0028/0029/CAP-01–32/TC-AC trace. Notify เฉพาะชื่อเล่นผู้ส่ง/วันเปิด/ปุ่ม ไม่มี body/thumbnail. แก้ sealed ไม่ผ่าน readiness/สิทธิ์/เวลาคงฉบับพร้อมส่งและ input; เมื่อถึงกำหนดไม่รับคำสั่งเขียนช้า. รวม actor-state-time/delete-restore/revoke/open-ack/retry/idempotency/partial-load/cache/timezone validation ตามสเปก ไม่ยก Board Undo หรือ Story working edition มาทั้งชุด. ต้องปิด fields/routes/limits/atomicity/error mapping และพิสูจน์จริง ไม่ใช้ resolved 18 เป็น runtime evidence.

- 2026-12-21 — ผู้ใช้เพิ่ม quota: ค่าเริ่มต้น5 Board/5 Memories/5 Capsuleต่อคนรวมadmin, Memories20รูป/2คลิป/10นาทีตามADR-0030/quotas; ขอเพิ่มรายบุคคลรอ FO/SA ปรับ ผู้ดูแลเพิ่มตนเองได้แต่ไม่ bypass quota จาก role. 23 claimedรับscope/ผสมสื่อ/นับtrashและbytesก่อนfreeze. ต้องตรวจ atomic quota usage/override/create/upload/restore/retryพร้อมpermissionโดยไม่ให้ quota grants เปลี่ยนเนื้อหา/ผู้ชม/ผู้รับ/time guard หรือ grant สร้างFamily. QT-01–04 Plannedไม่ใช่runtime/หลักฐานพื้นที่ฟรีพอ.

- 2026-12-21 — Q1/Q2/Q3 quotaยืนยันแล้วและคำชี้แจงล่าสุด ADR-0031: ต่อ User/Family รวมDraft/คลัง, Memories20รูป+2คลิปคลิปละ10นาที. ลบทั้งBoard/Memories/Capsuleถามยืนยันถาวรไม่มีtrash/restore คืนโควตาจำนวนเมื่อaccepted deleteสำเร็จ ไม่คืนจากcancel/failure/retryซ้ำ และไม่ลบsharedMedia. ยกเลิกส่งCapsuleกลับDraftยังนับquota. actorลบเดิม/role-body-time guardsไม่เปลี่ยน; FOปรับquotaทุกคนในFamilyใหญ่รวมกลุ่มย่อยได้ ไม่ใช่ทุกคนเป็นFO. ต้องถอนrestore routes/flowsของ3modulesจากcontractและทดสอบatomic create-delete/upload/unknown ack. ขอบเขตoverride/ลดค่า/bytesยังรอ23 QT-01–07 Planned.

- 2026-12-21 — Quota23ผู้ใช้ยืนยันoverrideรายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ ไม่เพิ่มเพดานMemories20รูป+2คลิป/คลิปละ10นาทีที่ใช้ทุกrole. ลดเพดานต่ำกว่าusageไม่ลบหรือซ่อนของเดิม บล็อกเฉพาะสร้างเพิ่มจนมีช่อง ไม่คิดslotใหม่จากแก้รายการ/เปลี่ยนDraftเป็นสถานะอื่น. ต้องตรวจquota/version/permissionพร้อมatomiccreate/deletionและusageจริง ไม่ติดลบหรือยกเว้นจากrole. QT-01–09Planned; workflowคำขอ/ค่าใหม่/bytesยังรอไม่freezefieldหรือautoapproveเอง.

- 2026-12-21 — Quota23ยืนยันrequest feature/requested total ceiling/optional reason หนึ่งpendingต่อUser-Family-feature; adminกำหนดgranted totalอื่นได้ ใช้ต่อเนื่องจนปรับใหม่ ผู้ขอเห็นapproved/rejectedและยอดจริงบนเว็บ. ใช้ค่าแทนเพดานไม่บวกซ้อน ไม่auto-create/billing/rolegrant. ตรวจcurrent request/approver scope/current ceiling/versionก่อนเปลี่ยนทุกครั้งและเก็บrequester/requested/granted/decider/auditต่างกัน. QT-01–11Planned; cancellation/auto-fulfilmentจากmanualchange/expiry/bytesยังรอคำตอบ ไม่freezeenum/schemaเอง.

- 2026-12-21 — Quota23ยืนยันผู้ขอยกเลิกเฉพาะpending/ยื่นใหม่หลังcancel-reject/ไม่มีauto-expiry. Manual ceilingถึงหรือเกินrequested totalปิดpendingว่าได้รับแล้วไม่บวกเพิ่ม (ขอ10ปรับ12คง12); ปรับ8ยังไม่ถึง10คงpending ต่างจากApprove8ที่ปิดพร้อมgranted8. ต้องตรวจcurrentstate/scope/ceiling/versionและdedup approve-cancel-manual-adjust/retry ไม่ให้ย้อนterminalหรือคืนapprovedquotaจากcancel. อย่าใช้request historyเป็นcurrentceilingแทนค่าล่าสุด. QT-01–14Planned ไม่ใช่runtime/storage-fit. Request basic decisionsครบ แต่Board/Capsule media/bytes/Media-LifeBookยังรอ23.

- 2026-12-21 — Quota23ยืนยัน Capsule20รูป+2คลิปคลิปละ10นาที/ข้อความล้วนยังได้. Boardไม่กำหนดจำนวนรูปหรือวัตถุภายใน หลังถามclarificationผู้ใช้ยืนยันรวมรูปด้วย จึงไม่ใช้ข้อเสนอBoard20รูปหรือQA200objectsเป็นhardcap. จำนวนบอร์ดยังค่าเริ่มต้น5ต่อUser/Family สิทธิ์วัตถุ/source/ไฟล์ยังตรวจเดิม. อัปเดตCapsule media validationทุกsave/sealตามเพดานใหม่ ไม่เพิ่มBoardvideo. QT-01–16Planned ยังรอbytes/พื้นที่รวม/processing/source/reuseก่อนfreeze ไม่ใช่unlimitedstorageหรือruntimeevidence.

- 2026-12-21 — Quota23ยืนยันพื้นที่ไฟล์เต็มบล็อกuploadใหม่ แต่ยังอ่าน/ย้าย/แก้ข้อความ/ลบตามสิทธิ์-สถานะ; แยกCountQuotaFullกับFileStorageFullและไม่แนะนำเพิ่มจำนวนเพื่อแก้พื้นที่. Adminเห็นusage/ceiling/remainingตามscope ไม่ได้body/previewเพิ่ม; normalmemberเห็นเหตุผล. เพิ่มจำนวนไม่เพิ่มGB คืนจำนวนหลังdeleteไม่เท่าคืนbytesก่อนcleanup; reuseไม่มีไฟล์ใหม่ยังตรวจsourceสิทธิ์และmodulecaps/derivedspace. Allocation/GBauthority/ตัวเลขและreservation-reconciliationยังรอ23 QT-01–19Plannedไม่ใช่runtime evidence.

- 2026-12-21 — Quota23ยืนยันFileStorageFamily poolใช้ร่วมกันไม่แบ่งGBคน CountQuotaยังแยกUser/Family/feature. SAเท่านั้นปรับFamilyGBภายใต้systemcap FOดูแล/ขอเพิ่มไม่แก้GBเว้นSAด้วย ต้องแยกauthorization count-adjust vs storage-adjust และตรวจFamily/system/currentusage+pending reservationsตามcontractที่จะปิด. เพิ่มcountไม่เพิ่มGB ไม่paidupgrade/bodygrant. QT-20–22Planned; defaultFamilybudget/actualMB-GB/original-web-source/processingยังรอ ไม่เลือกschemaหรือproviderจากคำตอบนี้.

- 2026-12-21 — Media23/ADR-0032ยืนยันรูปเก็บweb-optimized primaryไม่คงfull-resolutionoriginalซ้ำถาวร ดาวน์โหลด/exportตามฉบับที่เก็บ ไฟล์ในเครื่องไม่แก้. คำว่าoriginalในreuse/cropให้หมายถึงstoredprimary;ภาพinputชั่วคราว/derivedมีcleanup-usageจริงไม่fallbackเปิดraw. Videoไม่ผ่านsize/type/durationแจ้งuploadใหม่ ไม่มีauto large-video conversion/trimเพื่อผ่าน. ต้องปรับphoto download/export/ready/source metadata contractและcountsโดยคงauth/visibility/consent/Capsuletime ไม่เลือกcodec/libraryหรือMB-GBจากข้อเสนอ. QT25/MED4Plannedไม่มีruntimeevidence.

- 2026-12-21 — ผู้ใช้ยืนยันขนาดตาม ADR-0032/media: รูปไฟล์หลักขอบยาว≤2048px และ≤2MB รักษาสัดส่วนไม่crop/upscale; วิดีโอ≤100MB และ≤10นาทีต่อคลิปต้องผ่านทั้งคู่รวมชนิดไฟล์ที่รองรับ ไม่autoแปลงใหญ่เพื่อผ่าน. QT-26/MED-05–06เพิ่มแผนตรวจขอบเขตและการแจ้งเหตุ; ยังไม่มีผลruntime/คุณภาพ/free-tier fit. Inputภาพ20MBและรับเฉพาะภาพนิ่งไม่รับanimated/RAWยังเป็นคำถามไม่อนุมัติ; format/quality/decoded bounds/library/GBรวมยังไม่ปิด. อ่าน HANDOFF/STATUS ก่อนต่อ ticket23.

- 2026-12-21 — Ticket23ยืนยันภาพinput≤20MBและภาพนิ่งเท่านั้น ไม่รับanimated/camera RAW แจ้งเหตุไม่ตัดframeเงียบ แยกinput20MBจากmain≤2048px/2MB. เพิ่มMED-07–08Planned; ตรวจbytes/typeจริงไม่เชื่อextensionอย่างเดียว ส่วนsupported formats/decoded bounds/output quality/GBรวม/libraryยังต้องปิด ไม่ใช่ผลruntime/free-tier fit.

- 2026-12-21 — ADR-0033/ticket23ยืนยันคลังกรองสิทธิ์ปัจจุบันและreuseผ่านsource/target/audience/consent/status/Capsuletime ไม่เพิ่มผู้ชมอัตโนมัติ เช่น group-only→Family Boardปฏิเสธ. MED-09–11Plannedตรวจpicker/read/thumbnailและถอนสิทธิ์ระหว่างเลือก-บันทึก ไม่เชื่อcachedclient/ไม่copyเพื่อเลี่ยง. Source ownership/default audience/revocation UXยังเปิด ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaเพิ่มเติม: source metadataแก้ได้ผู้เพิ่มไฟล์+FOที่เห็นไฟล์ตามสิทธิ์ปัจจุบัน; reuseไม่ให้source-edit. แทนรูปBoard/Memoriesเฉพาะreferenceที่เลือก ต้องผ่านสิทธิ์แก้จุดนั้นและsourceใหม่ ไม่แก้ทุกreference/ไม่ลบไฟล์เก่าที่ยังใช้. MED-12–14Plannedรวมfailed/unready replacementคงvalidเดิม; ไม่ข้ามกฎCapsule/Profile/default audienceหรือfreezecontract.

- 2026-12-21 — ADR-0033/mediaยืนยันuploadใหม่รับaudience/statusพื้นที่ต้นทาง ร่างไม่เปิดผ่านคลัง; hidden/revoked fileแสดงplaceholderคงlayout/ข้อความอื่น ไม่แสดงthumbnail/metadataแก่ผู้ไม่มีสิทธิ์. ถ้าtargetทั้งรายการเข้าไม่ได้ต้องซ่อนทั้งรายการ ไม่คืนcount/bytesจากplaceholder. MED-15–17Planned; ตรวจread/preview/cache/current authorizationและpublish/seal readinessเดิม. Profile source/เปลี่ยนaudience/retention/กลับมามีสิทธิ์ยังเปิด ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034ยืนยันProfile sourceทั้งFamilyหรือuploadใหม่ระบุFamily ไม่ขยายไฟล์กลุ่ม/ก่อนเวลาCapsule. Profileเปลี่ยนตามOwner/Custodian/Helperไม่ใช่FOจากroleอย่างเดียว. Life BookรวมProfile+Memoriesที่แท็กMemberอัตโนมัติ กรองsource rights/statusไม่ทำหนังสือ/บทแก้แยก; LB-01–06/MED-18–19Planned. Query/preview/cache/tag updatesต้องไม่เปิดชื่อ/Like/ภาพรายการที่ไม่มีสิทธิ์. Ordering/คลังยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034/Life BookยืนยันEvent Dateล่าสุดก่อน ไม่เดาวัน/เดือน/ใช้uploadแทน unknownแยกท้าย; published+archivedแสดงตามสิทธิ์readonly ร่าง/unpublish/ลบซ่อนจากผู้ชมทั่วไป ไม่แทนvalidpublishedด้วยeditdraft. LB-07–10Planned; query/page/cacheต้องคงsource rights/status และระบุprecision comparison/tie-breakerโดยไม่แสดงวันสมมติ. สิทธิ์ถอดแท็กตนยังเป็นคำถาม ไม่freezeAPI/อ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034เพิ่มเติม self-untag: linkedProfileOwner active+Family/current viewและไม่archived ถอดเฉพาะMembertagตนได้ ไม่เพิ่มcontent-edit/view/ผู้ช่วยรับสิทธิ์แทน. LB-11–13PlannedตรวจforgedMemberId/ผู้อื่น/archive/permissionเปลี่ยนและLifeBookอ้างอิงtagปัจจุบัน ไม่ลบcontent/Like/ไฟล์/คืนquota. Retag/old draft restore tagยังรอผู้ใช้ ไม่freezecontractหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034/member-tagsยืนยันหลังอธิบายscope: self-untagบล็อกretagเฉพาะMemories–Memberเดิมจนเจ้าตัวยินยอมใหม่ creator/FO/ร่างเก่า/publish/retry/concurrencyไม่ข้าม. LB-14–16Plannedจำกัดscopeไม่blockFamily/global/Boardtagหรือเพิ่มview. flowยินยอมใหม่/ผู้ทำต่อไม่ได้ยังเปิด ไม่ให้roleยินยอมแทน/ใช้clientclaim. ไม่freezecontractหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034/member-tagsยืนยันเจ้าตัวกดอนุญาตแท็กกลับเอง view/Family/notarchivedผ่าน creator/FOที่ยังมีสิทธิ์จึงเพิ่มใหม่ ไม่auto-add/old draft replay/adminproxy. LB-17–19Planned: forgedactor/Member/target, permissionเปลี่ยน, retagหลังallow, self-untagใหม่ห้ามoldconsent/requestข้าม. ธุรกรรม/revision/idempotencyยังต้องปิด ไม่เลือกprotocolหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันsource metadataชนกันต้องเตือน+latest+คงinputให้ทบทวนก่อนส่งใหม่ ไม่silentoverwrite. MED-20–21Plannedตรวจstale submission/แก้ต่อระหว่างreview/view-edit revoked/FOไม่forceoverwrite; clientไม่ได้เลือกชนะด้วยrole. Revision/atomic write/field comparison/idempotencyยังส่งcontract ไม่ยกBoardUndoหรือเลือกlibrary/runtimeผ่านจากข้อนี้.

- 2026-12-21 — ADR-0033/mediaยืนยันnewuploadผ่านBoard/Memories/Profile/Capsule contextเท่านั้น คลังไม่มีstandaloneupload. MED-22–23Plannedตรวจcontextปลอม/ข้ามFamily/module rights/type/status/quota+storage/readiness, source metadata rightไม่ใช่target edit/upload. Stagingยังต้องมีcontext/cleanup/accountbytes ไม่กลายpublicเมื่อcancel/fail. Duplicate-warningยังรอผู้ใช้ ไม่freezeAPI/เลือกproviderหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันduplicate warningเฉพาะไฟล์เดิมที่มีview+reuseในtarget ให้use existing/upload new ไม่auto mergeownership/metadataหรือเผยhidden/cross-Family/ก่อนเวลาCapsule. MED-24–26Plannedตรวจrightsเปลี่ยนหลังwarning/target limits+new-derived bytes/normalupload checks. วิธีตรวจ/physical deduplicationและfeasibilityยังต้องปิด ไม่freezecontract/providerหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันไม่มีsource audience editจากคลัง; targetเปลี่ยนผู้ชมตามflowเดิมตรวจsource rights/consent/readinessก่อนpublish ไม่ผ่านคงvalidpublished+แจ้งเหตุ ไม่auto-widen/editdraft leak. MED-27–28Planned UI/direct request/role+metadataeditไม่ข้าม; ไม่เพิ่มprivate/groupให้Boardหรือเปลี่ยนCapsuleguards. สิทธิ์ซ่อน/ลบsourceกระทบหลายrefsยังเป็นข้อเสนอ ไม่freezecontractหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันuploader/FOที่เห็นsource+scopeตรงซ่อนหลังยืนยันผลทุกrefs. MED-29–31Planned currentrights/confirmation/ref metadata noleak/main+derived+cached links/reuse deny; targetที่ยังเห็นใช้placeholder ไม่ลบrefs/bytes/countหรือให้Capsulebody access. Hideกับobject-removeแยก; unhide/consenthold/source deleteยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันunhideทั่วไปโดยuploader/FOที่ผ่านmanage+current audience/scope confirmได้ consentถอน/คำขอข้อมูลค้างต้องตรวจ+ความยินยอมจำเป็นก่อน ไม่roleoverride. MED-32–34Planned reasonsซ้อนกัน/currentrightsrace/refremoved/cleanup/no draftpublish/archivewritable/Capsuletimebypass. No directsource deleteยังเป็นข้อเสนอ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันคลังไม่มีdirect source-delete useraction ลบที่targetตามสิทธิ์แล้วorphan cleanupตามretentionเดิม. MED-35–36Plannedรวมcurrent refsทุกสถานะ/draft/archive/unpublish/hidden/Capsule+new refsระหว่างcleanup/count-vs-bytes/no permanentrestorevia backup. No orphan-delete cadence/retention/providerเลือกจากข้อนี้ และไม่ให้sourceownershipลบtargetคนอื่น. วันที่ไฟล์แยกMemoriesEventDateยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันsource dateต่างMemoriesEventDate/uploadtime แก้sourceไม่synceventdates/LifeBookorder; reuseหนึ่งไฟล์หลายเรื่องวันแต่ละเรื่องแยก แก้EventDateไม่แก้source/เรื่องอื่น. MED-37–38/LB-20Plannedตรวจside effects/permissions/precisionไม่เติมวันเงียบ. Optionalsourcefields/sourceformat/importยังเปิด ไม่freezefield names/libraryหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันชื่อ/วันที่/แท็กsourceoptionalเติมทีหลังตามสิทธิ์ ไม่บังคับก่อนupload/reuseแต่ไม่ยกเว้นconsent/AI declarationตามเงื่อนไขเดิม/system fields/file validation/readiness/requiredtarget. MED-39–40Planned blank metadata/fallback noleak/ไม่มีtag-dateguess/source rights+conflict. Input form/nullability/metadata import/มือถือformatsต้องปิดต่อ ไม่freezeAPI/libraryหรืออ้างruntimeผ่าน.

- 2026-12-21 — ผู้ใช้มีทั้งiPhone/Androidยืนยันแล้ว อ่านresearch/23-mobile-media-input.md(Apple/MDN)หลังresearch04เดิม. MED-41–42Plannedจริงpicker-returned format/cancel/cross-device/container-codec-vs-extension/no rawfallbackภายใต้caps/rightsเดิม ไม่รับรองHEIF/HEVCหรือaccepted listจากOS alone. PP-01–02current requirementsแก้book chapter UIเก่าให้ตรงADR-0034LifeBookderivedviewแล้ว; paging/a11yส่งQAไม่เพิ่มบท. HEIFphoto goalยังรอผู้ใช้ ไม่เลือกlibrary/providerหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0032/mediaยืนยันเป้ารับภาพนิ่งHEIF/HEICแล้วแปลงwebmainเพื่อiPhone/Android ภายใต้input20MB/main2048px2MB/สัดส่วน/ไม่rawซ้ำเดิม MED-43–44Planned. ต้องพิสูจน์decode/resource/orientation/quality/cross-device/privacy/readiness ไม่rawfallback/ทับvalid/auto HEVCvideo. Goalไม่ใช่ผลfree fit/libraryหรือaccepted formatsอื่นที่เลือก หากทำไม่ได้ต้องยกข้อจำกัดก่อนลดscope/paidservice. InputlistJPEG/PNG/WebPยังรอผู้ใช้.

- 2026-12-21 — ADR-0032/mediaยืนยันinputภาพนิ่งJPEG/JPG/PNG/WebP/HEIF-HEICเท่านั้น ชนิดอื่น/RAW/animatedปฏิเสธ ไม่ตัดframeเงียบ. MED-45–46Plannedจริงtype/PNGanimation/WebPanimation/ปลอมextension/caps/readiness/validเดิม. Outputformat/library/variantsและงบยังต้องพิสูจน์; videoMP4H264AACยังเป็นข้อเสนอ ไม่ใช้ภาพlistอนุมัติvideo formats/runtimeผ่าน.

- 2026-12-21 — ADR-0032/mediaยืนยันvideo inputMP4/H264/AACถ้ามีเสียง/ไม่มีเสียงได้ size100MB+duration10นาทีพร้อมtarget limits/rights/consent/readiness. MED-47–48Plannedcodec/container actual+profile/playback/corrupt/MOV/HEVC/ปลอมextensionไม่auto-convert/trim/rename ไม่ทับvalid. ผู้ใช้รับทราบiPhoneบางคลิปต้องเตรียมcompatibleก่อน; outputรูปJPEG/PNGยังเป็นข้อเสนอ ไม่เลือกlibrary/providerหรืออ้างruntime/free fitผ่าน.

### 2026-12-21 — รับช่วง Media/Life Book23 ปิดโมเดลแล้ว

รับrevision/atomic refs/source-target lifecycle/visibility matrix/byte units/readiness/errors/LifeBook queries ตามspec ไม่ขยายสิทธิ์จากreuseหรือrole และไม่ยึดschema/libraryเก่าที่ยังไม่ยืนยัน. อ่าน [ผลทบทวนและtrace](../media-life-book-review.md). ยังไม่claimงานนี้หรือเริ่มcode/library; ต้องผ่านรอบคุยก่อนimplementationตามผู้ใช้.

### 2026-12-21 — ODเพิ่มprecisionเดือนกับปี

17ยังclaimed: ผู้ใช้เพิ่มEvent Dateเดือน+ปีไม่ทราบวันให้เข้าเกณฑ์เดือนเดียวกันในปีก่อน ไม่เดาวันที่1หรือใช้upload timestamp. วันที่ครบยังจับคู่วันเดือน/29ก.พ.จริง; หลายรายการเรียงปีล่าสุดก่อน. [สเปก](../../../docs/on-this-day.md)/OTD-01–07Planned. Queryต้องรักษาprecision/Family timezone/สิทธิ์ปัจจุบัน; UXระยะเวลาแสดงรายเดือนยังรอคำตอบ ไม่เลือกlibraryหรือออกแบบแจ้งซ้ำรายวันเอง.

### 2026-12-21 — ODซ่อนเฉพาะตัวและpublished archive

17claimed: [สเปก](../../../docs/on-this-day.md)/OTD-01–11Planned. ผู้ชมซ่อนการ์ดเฉพาะตัวได้ในรอบนี้: รายวันจนจบวัน รายเดือนจนจบเดือนตามFamily timezone ไม่กระทบผู้ชมคนอื่นหรือต้นฉบับ ปีถัดไปเข้าเกณฑ์ได้ใหม่. รวมMemoriesที่เผยแพร่แล้วและเก็บเข้าคลังเมื่อผู้ชมยังมีสิทธิ์ดู เปิดต้นฉบับแบบอ่านอย่างเดียว. ร่าง/unpublish/ลบ/ถอนสิทธิ์ไม่แสดง. Query/การ์ด/เปิดต้นฉบับต้องตรวจสิทธิ์และสถานะล่าสุดทั้งรายการกับแต่ละsource ไม่ให้cacheเปิดเผยpreviewที่ถอนสิทธิ์. ระบุdismissalต่อUser/Memory/รอบวันหรือเดือนตามFamily timezone ไม่แก้ต้นฉบับหรือทำให้หายสำหรับทั้งFamily. UXempty/error/ข้ามรอบยังรอคำตอบ ไม่เริ่มimplementation.

### 2026-12-21 — รับODเว็บที่ปิดข้อกำหนดแล้ว

[review17](../on-this-day-review.md)/[สเปก](../../../docs/on-this-day.md) และOTD-01–13Plannedส่งต่อquery/precision/paging/เวลาFamily/dismissal/rights/cache/error/refreshข้ามรอบ. LINEภายหลังไม่ใช้authOTP/emailเป็นข้อกำหนดปัจจุบันหรือถือว่าเลือกlibraryแล้ว.

### 2026-12-22 — ร่างAPIกลางก่อนaction table

ผู้ใช้ถามทำอะไรต่อและให้ทำต่อจากเดิม. จัดทำdraftที่ไม่ผูกlibraryในdocs/api-contract.mdตามข้อกำหนดปัจจุบัน ไม่ถามเลือกlibrary/coding conventionsหรือเริ่มcode. HTTP/fields/identity/revision/TTLเป็นdesign draftไม่ใช่คำตอบผู้ใช้.

รอยืนยัน: หากเปิดลิงก์ไปยังเนื้อหาที่ไม่มีสิทธิ์อ่าน ให้แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่แสดงชื่อ/รูปหรือบอกว่ารายการนั้นยังอยู่จริง; ถ้ายังอ่านได้แต่แก้ไม่ได้ จึงบอกว่าไม่มีสิทธิ์แก้ไข. เป็นข้อเสนอUXสำหรับ403/404 ยังไม่ถือว่าผู้ใช้ตอบแล้ว.

### 2026-12-22 — ผู้ใช้ยืนยันข้อความ 403/404 และ OpenCode รับช่วงจาก Codex

ผู้ใช้ยืนยันข้อเสนอ UX ทั้งหมดเมื่อ 2026-12-22: เปิดลิงก์เนื้อหาที่ไม่มีสิทธิ์อ่านแสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” (404) โดยไม่แสดงชื่อ/รูป/preview หรือบอกว่ามีอยู่จริง; อ่านได้แต่แก้ไม่ได้แสดง “ไม่มีสิทธิ์แก้ไข” (403); ใช้กับ resource หลัง login ส่วน login/activation/คำเชิญคง generic errors. บันทึกใน [ADR-0006](../../../docs/adr/0006-authorization-permission-matrix-and-audit.md)/[requirements](../../../docs/requirements.md)/[api-contract](../../../docs/api-contract.md)/[open-questions](../../../docs/open-questions.md); ยังไม่ resolve 19.

ผู้ใช้ขอให้ OpenCode รับช่วงจาก Codex บน main. เริ่ม [route/action map ร่าง](../../../docs/api-action-map.md) จาก inventory ครบทุกกลุ่ม; route/field/TTL/limits/library ยังไม่ freeze และไม่เริ่ม code/library/coding conventions.

### 2026-12-22 — ยืนยันคำเชิญ User เดิม, explicit deny และร่างสัญญาต่อ action (Foundation)

- **Owner เชิญ User เดิมเข้า Family:** ผู้ใช้เลือกให้ Owner ระบุชื่อเข้าใช้ (username) แบบตรงตัวที่รู้เอง; ไม่มี list/search/directory/partial match ข้าม Family; ไม่พบ/Inactive/ไม่มีสิทธิ์ตอบ generic “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่บอกว่าบัญชีมีจริงหรือไม่; คำเชิญผูก Family/Member/role และผู้รับใช้บัญชีเดิมยอมรับโดยไม่ตั้ง/รีเซ็ตรหัส. บันทึก [ADR-0009](../../../docs/adr/0009-local-invite-login-and-device-sessions.md)/[authentication](../../../docs/authentication.md)/[account lifecycle](../../../docs/account-lifecycle.md)/[requirements](../../../docs/requirements.md)/[permissions](../../../docs/permissions.md).
- **Explicit deny:** ผู้ใช้ยืนยันขอบเขตว่าใช้เฉพาะ adjustable capability ที่ปรับรายคนได้ เหนือ role/capability grant; ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family (ดู Member Profile/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเองตาม ADR-0008/0016) และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety. Representation/catalog/inheritance/ผู้ตั้ง deny ระดับ FO-SA ยังเปิดตาม OQ-02. บันทึก [ADR-0006](../../../docs/adr/0006-authorization-permission-matrix-and-audit.md)/[permissions](../../../docs/permissions.md)/[requirements](../../../docs/requirements.md)/[open-questions](../../../docs/open-questions.md).
- ร่าง [api-action-contract.md](../../../docs/api-action-contract.md) (Foundation tranche): ข้อกำหนดร่วม envelope/error/idempotency/revision/atomic/paging + รายละเอียดต่อ action กลุ่ม A/B/C/G; ยังไม่ freeze field/route/TTL/ตัวเลข/rate limit/library และไม่ใช่ Phase 0 exit.

### 2026-12-22 — รายละเอียดต่อ action รอบ Modules

ร่าง [api-action-contract-modules.md](../../../docs/api-action-contract-modules.md) ต่อจาก Foundation: Boards+Realtime (board/object/reaction/active edit/command/Undo/snapshot/presence), Memories (draft/scenes/publish/unpublish/archive/delete/Like/self-untag/tag-consent), Media (upload/complete/retry/cancel/duplicate/library/source metadata/hide-unhide/replace/access), On This Day เว็บ, Time Capsule (metadata/content/recipients/open-at/seal/cancel/delete/open/ack/notifications), Privacy/export/admin ops. ระบุ revision/state units, request/validation, guards, atomic/concurrency, idempotency/error และ OQ ที่ยังเปิด (OQ-02/04/07/08/09/11/12/13, break-glass, technical values/TTL/limits/rate limits/field names). รอบนี้ไม่มีการตัดสินผลิตภัณฑ์ใหม่ ไม่ resolve19 และไม่เริ่ม code/library.
