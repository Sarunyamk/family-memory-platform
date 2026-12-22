# แผนจัดทำสัญญา API — ticket 19

2026-12-21 — [19](issues/19-api-contract.md) claimed, owner Codex. Dependencies 09/11/12/13/14/15/17/18/23 resolved ในระดับที่ระบุใน Answer แล้ว. เอกสารนี้เป็น inventory/งานออกแบบ ไม่ใช่ route table หรือ schema ที่ยืนยันแล้ว ไม่เลือก library/framework/coding conventions.

## แหล่งหลัก

[requirements](../../docs/requirements.md), [permissions](../../docs/permissions.md), [authentication](../../docs/authentication.md), [account lifecycle](../../docs/account-lifecycle.md), ADRs และ specs ที่ลิงก์ด้านล่าง. Baseline SRS/prototype/research ไม่ชนะข้อกำหนดที่ผู้ใช้ยืนยันใหม่. ใช้ [review17](on-this-day-review.md) และ [review23](media-life-book-review.md) สำหรับงานรับช่วง.

## Operation inventory — ยังต้องขยายเป็น contract ราย action

| กลุ่ม | Operations/ขอบเขตที่ต้องครอบคลุม | Guard/แหล่งข้อกำหนด |
| --- | --- | --- |
| บัญชี/session | invite/activate/login/logout/remember device/recovery/revoke/Inactive | authentication/account lifecycle: ไม่ใช้ email OTP/LINE login/public user dropdown; ป้องกัน Super Admin คนสุดท้าย |
| Family/กลุ่ม/สิทธิ์ | อ่านบริบท/จัดสมาชิกและกลุ่ม/roles/สิทธิ์สร้าง Family เพิ่มหนึ่งครั้ง | permissions/account lifecycle: User กับ Member ต่างกัน ไม่มี self-leave Family, กลุ่มย่อยไม่ใช่ tenant เพิ่ม, ตรวจ scope ปัจจุบัน |
| Member/กราฟ/ผัง | create/read/edit, ownership/custodian/helper, relations, tree queries/roots, PDF | [tree](../../docs/tree-layout.md): family/group roots, auto layout, field-level profile guards, version/conflict ไม่ทับเงียบ |
| Boards | create/read/metadata/theme/แผ่น/วัตถุ/transform/lock/layer/reaction/archive/delete | [boards](../../docs/boards.md)/[collaboration](../../docs/board-collaboration.md): ทุก active member สร้างได้; owner/FO จัดการตาม action, ผู้อื่นจัดวัตถุตน; ไม่มี private/group Board |
| Realtime | join/presence/active edit/save/cancel/reconnect/undo-redo | [logical contract](../../docs/board-realtime-contract-draft.md): current rights/status/version, release/retry/order, ไม่ freeze timeout/transport/provider จาก mock |
| Memories | draft/scene/media order/theme/audience/publish revision/archive/unpublish/permanent delete/Like/tag-self-untag/allow-retag | [stories](../../docs/stories.md)/[tags](../../docs/member-tags.md): Family หรือหนึ่งกลุ่ม ไม่มี private/allowlist publish; creator/FO ต้องมีสิทธิ์ดู, self exceptions แยก action |
| Media | contextual upload/processing/finalize/retry/library/reuse/duplicate choice/metadata/conflict/hide-unhide/access/download | [media](../../docs/media.md)/review23: source–target guard แยกกัน ไม่ direct source-audience/delete, temporary/main/derived/readiness/ref cleanup; JPEG/PNG main หนึ่งรูปแบบ |
| Life Book | derive Profile + tagged Memories/date order/archive/paging | [life-book](../../docs/life-book.md): ไม่สร้าง entity บทแยกหรือรวม Board/Capsule อัตโนมัติ; query กรองสิทธิ์และ precision |
| Quotas/storage | count/usage/request/cancel/approve-reject/direct adjust/storage state | [quotas](../../docs/quotas.md): per User/Family/feature, รวม drafts ทุก role, request/parallel ไม่ให้ซ้ำ; count กับ bytes แยกกัน |
| OD เว็บ | daily/monthly query/dismiss per period/open original/refresh/error | review17/OTD-01–13: ไม่ read-ack แบบ Capsule และไม่ LINE job |
| Time Capsule | draft/seal/owner content edit/recipient-time changes/release/open acknowledgement/notice/dismiss/delete | [capsule](../../docs/time-capsule.md): owner payload ต่างจาก FO schedule, server time/recipients/current rights, admin role ไม่เปิด body ก่อนเวลา |
| Privacy/admin/export/ops | consent/คำขอซ่อน/administrative overview/audit/export/backup access | permissions/ADRs: SA ไม่ body bypass, export เฉพาะไฟล์ที่เก็บและมีสิทธิ์, backup ไม่คืน container ที่ลบถาวร; ไม่เพิ่ม Legacy/billing |

## ผลauditข้อความเก่ารอบเริ่มต้น

| ประเด็นเก่า | ข้อกำหนดที่ใช้แทน/งานค้าง |
| --- | --- |
| OQ-03 Group Editor สร้างได้เฉพาะกลุ่มแต่ค่าเริ่มต้นFamily | ADR-0017 Boardอยู่Familyใหญ่และสมาชิกทุกคนสร้างได้; ADR-0024 MemoriesสมาชิกactiveทุกคนรวมViewerสร้างได้ เลือกFamilyหรือหนึ่งกลุ่มที่ผู้สร้างอยู่. ความขัดแย้งเรื่องroleห้ามFamilyตามbaselineถูกแทนแล้ว ไม่ขอผู้ใช้เลือกซ้ำ; route/validationต้องตรวจmembershipกับตัวเลือกที่อนุญาต |
| OQ-02 Editorเห็นprivateผ่านallowlistแล้วแก้ได้ไหม | ไม่มีprivate/allowlist publishในBoard/MemoriesตามADR-0017/0024; Legacyตัดออก. Capsuleผู้รับอ่านไม่ให้payload-edit และadminไม่ข้ามเวลา ตามADR-0027/0028. Profile/helper/source Mediaใช้guardsเฉพาะ ไม่ได้สิทธิ์แก้เพียงเพราะอ่านได้. ยังต้องออกแบบexplicit-deny scope/representation/revocationตามหลักที่ยืนยันแล้ว ไม่เพิ่มprivate publishกลับมา |
| Zod/OTP/cronชื่อเดิมใน19 | เป็นbaseline inputs ไม่ใช่ยืนยันlibrary; authปัจจุบันinvite/passphrase/sessionตามADR-0009. ODเว็บไม่มีLINE-job requirement; เลือกlibraryหลังdocsพร้อมเท่านั้น |

หลักฐานข้างต้นเป็นการใช้supersessionเดิม ไม่ใช่ข้อตัดสินใจผลิตภัณฑ์ใหม่. ถ้าcontractพบactionที่guardsยังไม่มีคำตอบให้แยกถาม ไม่ถือว่าตารางนี้ปิด19.

## ร่างที่มีแล้ว — 2026-12-22

[API contractกลาง](../../docs/api-contract.md) มีguards/error mapping/revision/idempotencyและAPI-C-01–12Planned. [Route/action map ร่าง](../../docs/api-action-map.md) ครอบคลุม operation inventory ทุกกลุ่มพร้อม actor/guards/trace Planned. ยังไม่มี field schema/endpoint contract/per-action atomicity/limits/TTL ครบ ไม่ใช่การเลือกlibraryหรือfreezecontract.

ยืนยัน 2026-12-22: หลังloginหากเปิดลิงก์ไปยังเนื้อหาที่ไม่มีสิทธิ์อ่าน ให้แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” (404) โดยไม่แสดงชื่อ/รูป/preview หรือบอกว่ารายการนั้นยังอยู่จริง; หากอ่านได้แต่แก้ไม่ได้ จึงบอกว่า “ไม่มีสิทธิ์แก้ไข” (403); หน้าlogin/activation/คำเชิญคงgeneric. ตาม ADR-0006/ticket19.

เพิ่มเติม 2026-12-22: [สัญญาต่อ action ร่าง (Foundation)](../../docs/api-action-contract.md) ลงรายละเอียด envelope/error/idempotency/revision/atomic/paging ร่วม + per-action กลุ่มบัญชี/session/คำเชิญ/Family creation, Family/กลุ่ม/สิทธิ์, Member/โปรไฟล์/ผัง/Life Book read, Quotas/พื้นที่. ผู้ใช้ยืนยันเพิ่ม: Owner เชิญ User เดิมด้วย username ตรงตัวไม่มี directory/search และ explicit deny เฉพาะ adjustable capability ไม่ตัด baseline/ไม่ข้าม safeguards. เพิ่มเติม 2026-12-22: [สัญญาต่อ action รอบ Modules](../../docs/api-action-contract-modules.md) ลงรายละเอียด per-action กลุ่ม D Boards/Realtime, E Memories, F Media, H On This Day เว็บ, I Time Capsule, J Privacy/export/admin ops พร้อม revision/state units, validation, atomic/concurrency, idempotency/error และระบุ OQ ที่ยังเปิด (OQ-02/04/07/08/09/11/12/13). ผู้ใช้ยืนยันเพิ่ม 2026-12-22: explicit deny authority — FO ตั้ง/ถอน deny เฉพาะสมาชิกที่ไม่ใช่ FO (รวม Group role), ระดับ FO/platform เป็นของ SA; OQ-07 ผลกระทบ — media/preview/thumbnail URL ออกแล้วใช้ได้จนหมดอายุ ≤5 นาที, export download ตรวจสิทธิ์/ตัดทันทีทุก download, ไฟล์ที่ดาวน์โหลดแล้วเรียกคืนไม่ได้. ผู้ใช้ยืนยันเพิ่ม 2026-12-22: OQ-08 — Family ถูกลบแต่ sealed Capsule ยังไม่ถึงกำหนดเก็บ Capsule+ผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิม active เปิดได้แม้ไม่มี membership ของ Family ที่ลบ; เจ้าของ active ยกเลิก/ลบก่อนกำหนด; FO/SA ไม่อ่าน body/preview/URL; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; CAP-33/34. Family invariant — Active User ต้องมี ≥1 Family; ถอด membership/ลบ Family ที่ทำให้เหลือศูนย์ถูกบล็อกจนกว่าจะเพิ่มเข้า Family อื่น; pending/unactivated exempt; Inactive ก่อนเปิด Active ต้องมี ≥1 Family. OQ-09 — Blind restore โดย FO/SA ภายใน 30 วันเห็นเฉพาะ non-content metadata ไม่มีชื่อ/preview/body/สื่อ; restore คืน visibility/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์/admin; audit. ผู้ใช้ยืนยันเพิ่ม 2026-12-22: OQ-02 capability override ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline — catalog `graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read`; ไม่มี content-edit/Profile/Capsule ของคนอื่น/time/privacy; role-only powers ไม่อยู่ใน override รุ่นแรก; FO ตั้ง/ถอน allow/deny เฉพาะ non-FO และไม่เกินระดับ/scope, ระดับ FO/platform/Family Owner เป็นของ SA. Break-glass — ไม่ทำช่องทางในแอปรุ่นแรก; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ/offline infra runbook พร้อม audit/แจ้งเจ้าของ. เพิ่ม 2026-12-22: [Cross-cutting contract](../../docs/api-cross-cutting-contract.md) รวบ idempotency/result retention K0–K3 ต่อ action, security/cookie/CSRF/CORS/session/reauth/rate-limit buckets (ตัวเลขใหม่ยังเปิด), paging/cursor/query/tie-breakers (Life Book/OD/search/cache) และ canonical error catalog; [Capability override contract](../../docs/api-capability-contract.md) ขยาย OQ-02 catalog/role presets/inheritance/endpoints/audit/tests CAP-OV-01–12; [API traceability matrix](../../docs/api-trace-matrix.md) map API-C-01–12/module acceptance→contract→QA/Ops scenarios + open proofs; [Reference/cleanup/storage contract](../../docs/api-reference-cleanup-contract.md) ร่าง OQ-04 refs/cleanup/count-vs-bytes/retention/export-backup deletion ledger + CLEAN-01–12; [Capsule หลังลบ Family/blind restore mechanism](../../docs/api-capsule-restore-mechanism.md) ร่าง OQ-08/OQ-09 preserved capsule/frozen recipients/blind restore + CAP-RS-01–08; [Media access URL/export download](../../docs/api-access-export-contract.md) ร่าง OQ-07 URL-EXP-01–10; [Parameter register](../../docs/api-parameter-register.md) แยกยืนยัน/ข้อเสนอ/เปิด + PARAM-01–08; [Field/ID/revision conventions](../../docs/api-field-conventions.md) FIELD-01–06; [API freeze checklist](api-freeze-checklist.md) สรุป deliverables/ช่องว่างก่อน freeze/เงื่อนไขปิด 19 (ยังไม่ resolve); [Routing/URL/versioning conventions](../../docs/api-routing-conventions.md) ROUTE-01–05; [Enum/field naming register](../../docs/api-enums-fields-draft.md); scenario ID index ใน [api-trace-matrix](../../docs/api-trace-matrix.md) §4. งานถัดไป: กลไก entitlement/purge/export/backup ของ OQ-08, authorization/transaction ของ blind restore, OQ-02 representation/inheritance/role-preset mapping/revocation/tests, OQ-04, OQ-07 mechanism/proof, OQ-11 storage/GB, OQ-12 capacity/operator/drill proof, OQ-13 auth library, sibling-order/storage units/technical values/rate limits/TTL, ตรวจ per-action tests/trace→Ops20/QA21 และทบทวน field/route ชื่อจริงก่อน final contract; ยังไม่เริ่ม code/library.

## ลำดับงานภายใน19

1. ตรวจ OQ-02/OQ-03 และ guards ของแต่ละ module เทียบ ADR supersession; ไม่เปิดคำถามที่ผู้ใช้ตอบแล้วใหม่จากข้อความเก่า.
2. ขยาย inventory เป็น route/action table พร้อม actor, audience/status/time/consent/ownership guards และผลเมื่อสิทธิ์หมดกลางทาง.
3. ร่าง request/response/error/validation ที่ไม่ผูก library; field/byte/date precision, paging, version conflict, idempotency/retry/race และ bounded limits.
4. เชื่อม action → spec/ADR → acceptance → งาน QA; ส่งค่าที่ต้องวัด/งบ/cleanup/เวลาให้ Ops20/QA21 ไม่ตั้งเป็นผลทดสอบผ่าน.
5. ตรวจ product gaps ที่ยังไม่มีคำตอบ ให้ผู้ใช้ยืนยันเฉพาะพฤติกรรม/ผลกระทบ; technical design drafts ไม่เท่ากับยืนยัน library หรือ coding conventions.

## ข้อจำกัดและสถานะ

- ยังไม่มี contract ราย endpoint, final field schema, rate-limit numbers, URL lifetimes หรือผล security/interoperability/runtime tests. ห้ามอ้างว่า implement-ready จาก inventory นี้.
- ยังไม่กำหนด realtime transport/provider/processing library/encoder จากคำว่า contract. เก็บรายละเอียดที่รอรอบ library ตามผู้ใช้ไว้ให้ชัด ไม่ถามตอนเอกสารนี้.
- LINE/Legacy ไม่ขยายเข้ามาจาก baseline: LINE ภายหลังแยก scope; Legacy ตัดออก. ชื่อ Story/Memory ที่เก่าต้อง map ไป Memories ไม่สร้าง module ซ้ำ.
- ก่อน handoff อัปเดต Progress/STATUS และลิงก์ contract drafts ที่เกิดจริง. ก่อน resolve19 ต้องมีตาราง/trace/คำตอบครบตาม scope ไม่ใช่เพียงแผนนี้.
