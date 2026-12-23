# สัญญา API กลาง — ร่างสำหรับ ticket 19

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode รับช่วงจาก Codex. เอกสารนี้เป็นข้อเสนอออกแบบที่ไม่ผูก library รวมกฎผลิตภัณฑ์ที่ยืนยันแล้วจาก [requirements](requirements.md)/[permissions](permissions.md). ยังไม่ใช่ contract ที่ freeze หรือ implement-ready; ช่องที่เป็นข้อเสนอไม่กลายเป็นคำตอบผู้ใช้เพียงเพราะเขียนในเอกสาร. ข้อความ UX 404/403 ผู้ใช้ยืนยันแล้ว 2026-12-22; route/action map อยู่ที่ [api-action-map.md](api-action-map.md) (ร่าง) รายละเอียดต่อ action รอบ Foundation อยู่ที่ [api-action-contract.md](api-action-contract.md) (ร่าง) รอบ Modules (Boards/Realtime, Memories, Media, On This Day, Time Capsule, Privacy/export) อยู่ที่ [api-action-contract-modules.md](api-action-contract-modules.md) (ร่าง) และข้อกำหนดร่วม idempotency/security/paging/error อยู่ที่ [api-cross-cutting-contract.md](api-cross-cutting-contract.md) (ร่าง).

## ขอบเขตและแหล่งอ้างอิง

อ่าน [operation inventory/ผล audit](../.scratch/product-docs/api-contract-plan.md), [OD review](../.scratch/product-docs/on-this-day-review.md), [Media/Life Book review](../.scratch/product-docs/media-life-book-review.md) และ specs ของแต่ละโมดูล. ใช้ local invite/passphrase/session ตาม [authentication](authentication.md); baseline email OTP/ชื่อ library ไม่ใช่สิ่งที่เลือกแล้ว. Legacy ตัดออก LINE ภายหลัง. รอบ library/coding conventions บันทึกแนวทางแล้ว 2026-12-22 ([ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md)); ยังต้องผ่าน Phase 0 gate/sign-off/proof ก่อน setup/code.

## กฎที่ contract ต้องรักษาจากข้อกำหนดเดิม

| กฎ | ผลต่อคำสั่งอ่าน/เขียน |
| --- | --- |
| User/Member/Family/Group เป็นคนละขอบเขต | ตรวจ actor ปัจจุบันกับ Family และ target จริง; Family Group ไม่เป็น tenant ใหม่ และ Member ที่ไม่มี User ไม่ใช่บัญชีเข้าใช้ |
| สิทธิ์ขึ้นกับ action ไม่ใช่ role สูงชนะทุกอย่าง | อ่านได้ไม่เท่ากับแก้ได้, SA/FO ไม่ข้าม Capsule time/recipient หรือสิทธิ์ Profile/source Media; explicit deny ตามขอบเขตที่ยืนยันต้องไม่แพ้ role grant |
| Current authorization | ตรวจ session/account/membership/action/ownership/status/time/consent ขณะใช้ข้อมูลหรือรับคำสั่ง ไม่ยึดหน้าจอเก่าหรือสิทธิ์ตอนเริ่มแก้เป็นคำตอบสุดท้าย |
| Source กับ target แยกกัน | แก้ Board object ไม่ให้สิทธิ์แก้ไฟล์ต้นทาง; การใช้ซ้ำต้องผ่านผู้ชมทั้งต้นทางและปลายทาง ไม่ขยาย audience อัตโนมัติ |
| Version/conflict ตามโมดูล | ข้อมูลแก้ชนที่ตกลงแล้วเตือน latest และคง input ให้ทบทวน ไม่ silent overwrite; Board ใช้ active-edit/command/undo semantics ของตน ไม่ยก whole-form conflict มาทับทุก command |
| Retry ไม่เพิ่มผลซ้ำ | การสร้าง/reaction/ปรับโควตา/ใช้ grant/ack/อ้างอิงไฟล์ต้องไม่ถูกทำซ้ำเพราะคำตอบหาย; ไม่แสดงบันทึกสำเร็จหากยังไม่ทราบผล |
| Lifecycle และ time guards | published valid เดิมไม่ถูกแทนด้วยร่างผิดเงื่อนไข; archive/unpublish/delete แตกต่างกัน; ใช้เวลาอ้างอิงส่วนกลางกับ Family timezone ตามโมดูล |
| Quota กับ storage ต่างกัน | drafts นับจำนวน, grant ใช้ครั้งเดียว, count ceiling ไม่เพิ่ม bytes; การลบสำเร็จคืน count ตามนโยบายแต่ bytes คืนหลัง cleanup จริงที่เคารพ references |
| การลบ Board/Memories/Capsule | ยืนยันแล้วลบถาวร ไม่มี restore/trash API ของทั้งสามโมดูล; ไม่ล้าง shared source ที่ยังใช้ที่อื่นหรือคืนข้อมูลลบผ่าน backup |

## รูปร่างคำสั่งและผล — ข้อเสนอออกแบบ

ร่างนี้เสนอให้คำสั่งระบุ target/context ชัดเจน และแยก read model, metadata edit, lifecycle action, source operation, acknowledgement ไม่ส่ง generic patch ที่เขียน field เกินสิทธิ์ได้. ชื่อ route/verb/field ยังรอ route table; ไม่อ้างชื่อ entity เก่าจาก SRS ว่าต้องเป็น schema จริง.

| ส่วน | ข้อเสนอและขอบเขต |
| --- | --- |
| Context | ระบุ Family/target ตาม action และตรวจความสัมพันธ์จริง ไม่เชื่อ Family ID หรือ actor ID ที่ client อ้างมาอย่างเดียว |
| Mutation identity | คำสั่งที่เสี่ยงผลซ้ำมีตัวระบุคำสั่ง ผูก authenticated actor/context/action/target/payload ที่เกี่ยวข้อง ไม่ใช้เป็นสิทธิ์อ่านผลของคนอื่น |
| Expected revision | action ที่ต้องกัน stale write มี revision ของหน่วยที่แก้; mapping ต่อ Profile/graph/source/Board/Memory/Capsule ต้องทำใน action table |
| Success | เสนอผลที่มีข้อมูลที่อนุญาต, revision เมื่อเกี่ยวข้อง, ตัวอ้างอิงคำขอ และเวลาอ้างอิงเมื่อมี time-dependent state; ไม่คืน token/รหัสผ่าน/รายละเอียด source ที่ไม่มีสิทธิ์ใน diagnostics |
| Error | เสนอ machine-readable code, ข้อความผู้ใช้, field errors เฉพาะที่เปิดเผยได้, ตัวอ้างอิงคำขอ และ retry guidance เมื่อเกี่ยวข้อง; ไม่เปิด stack trace หรือเนื้อหาถูกปฏิเสธ |
| In-flight/unknown | แยกงานกำลังประมวลผลกับสำเร็จ/ล้มเหลว/ยังไม่ทราบผล. เครือข่ายขาดไม่ใช่หลักฐานว่าไม่ได้บันทึก ต้องตรวจคำสั่งเดิมก่อนส่งซ้ำ |
| Response projection | คืนเฉพาะ fields ที่ actor/action นั้นเห็นได้; Capsule metadata ไม่รวม body/preview/access URL, Profile helper ไม่ได้ field หรือ graph actions เพิ่มเอง |

ไม่ถือว่า requestId เป็น mutation identity หรือ revision ในตัวเดียวกัน ทั้งสามมีหน้าที่ต่างกัน. รูปแบบจริง/header/อายุ/ที่เก็บและการเก็บผลต้องออกแบบและตรวจงบต่อ ไม่เลือก library ในขั้นนี้.

## Error และพฤติกรรมผู้ใช้ — ร่าง mapping

ชื่อ code/status ด้านล่างเป็นข้อเสนอสำหรับ route table ไม่ใช่คำตอบผลิตภัณฑ์ใหม่. การกระทำของ UI ใช้กฎโมดูลเดิมเมื่อยืนยันไว้แล้ว. ข้อความ 404/403 หลัง login ยืนยันโดยผู้ใช้ 2026-12-22 ตาม [ADR-0006](adr/0006-authorization-permission-matrix-and-audit.md); ข้อความรวมต้องใช้ทั้งกรณีไม่มีจริง ต่าง Family และถูกซ่อนด้วย visibility.

| กลุ่ม | HTTP ที่เสนอ | สิ่งที่หน้าจอ/ระบบต้องแยก |
| --- | --- | --- |
| Session ใช้ไม่ได้ | 401 | ไม่ส่ง mutation ต่อด้วยสิทธิ์เก่า; ใช้ flow login ปัจจุบัน ไม่ให้อีเมลหรือ invite ใหม่เป็นเงื่อนไขกลับเข้าเครื่อง |
| อ่าน target ไม่ได้/ไม่มีรายการ | 404 | **ยืนยันแล้ว:** แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่เผยชื่อ/รูป/preview/ว่ามีอยู่จริง; ไม่ส่งรายละเอียด latest ที่อ่านไม่ได้ |
| อ่านได้แต่ action ไม่อนุญาต | 403 | **ยืนยันแล้ว:** แสดง “ไม่มีสิทธิ์แก้ไข” เมื่ออ่านได้แต่แก้ไม่ได้; action อื่นที่ไม่อนุญาตอธิบายเท่าที่เปิดเผยได้ ไม่ยกระดับสิทธิ์ด้วยการแสดงปุ่มหรือส่งซ้ำ |
| Validation/field ไม่ผ่าน | 400 หรือ 422 ตามประเภทที่จะกำหนด | บอก field ที่แก้ได้ เก็บ input ที่ยังใช้ได้ตามนโยบายร่างของโมดูล; ไม่สร้าง draft persistence ใหม่ทั้งระบบจากข้อความนี้ |
| Input file ใหญ่เกิน | 413 | แยกจาก Family storage เต็ม/จำนวนรายการเต็ม และไม่รับจาก extension/client MIME เพียงอย่างเดียว |
| Stale revision/busy/status เปลี่ยน | 409 | ใช้ conflict flow ของโมดูล; latest คืนได้เฉพาะมีสิทธิ์อ่าน, active-edit busy ไม่ใช่การยึดงานคนอื่น |
| Count/storage/readiness/เวลาเปิดไม่ผ่าน | 409 พร้อม code เฉพาะที่เปิดเผยได้ | แยก quota count, storage, source not ready และ time gate; ไม่บอกให้เพิ่มจำนวนโควตาเมื่อปัญหาเป็น bytes หรือสิทธิ์ |
| ส่งถี่เกินเกณฑ์ | 429 | มีข้อมูลให้รอก่อนลองเมื่อเกี่ยวข้อง; ไม่เลือกตัวเลข rate limits ใหม่หรือยกเลิก invite-wrong-code 5 ครั้งที่ตกลงแล้ว |
| ระบบชั่วคราว/processing failure | 5xx ตามสาเหตุ | แยก retryable กับไม่ทราบผล mutation; ไม่ auto-repeat destructive action หรือบอกว่าบันทึกแล้วจาก timeout |

ข้อความ 404/403 ใช้กับ resource ภายในเว็บหลัง login (ยืนยันแล้ว 2026-12-22). หน้า login/activation/คำเชิญยังคง generic account errors และกฎคำเชิญของ authentication ไม่ใช้ตารางนี้เผยบัญชีก่อน login. machine-readable code/ชื่อ field/ข้อความ action อื่นยังเป็นข้อเสนอ.

## การส่งซ้ำและความพร้อมกัน — รายละเอียดที่เสนอ

1. คำสั่งใหม่ตรวจ actor/guards/revision/ข้อจำกัดและผล durable ให้สอดคล้องกันก่อนยืนยันสำเร็จ. การเขียนหลายส่วน เช่น consume grant+create Family, count+create draft, refs+publish, recipient+opened ต้องไม่ค้างเพียงครึ่งส่วน.
2. คำสั่งเดิมที่ payload/context ตรงกันต้องตรวจผลเดิม ไม่สร้างรายการ/หักโควตา/ส่งผลแจ้งเตือนซ้ำ; identity เดิมแต่ payload ต่างให้ reject ไม่ใช้เงียบเป็นคำสั่งใหม่. ชื่อ code/TTL ยังต้องกำหนด.
3. ก่อนเปิดผลเดิมตรวจสิทธิ์ปัจจุบันด้วย หากถูกถอดสิทธิ์แล้วไม่ replay body/metadata ที่อ่านไม่ได้ และไม่เรียก command ซ้ำแทนเพียงเพราะส่งผลเดิมไม่ได้.
4. คำสั่งที่ยังไม่ทราบผลใช้ช่องทางตรวจสถานะที่ตรวจสิทธิ์ actor/context ไม่ให้เดา ID เพื่อดูคำสั่งคนอื่น. รูปแบบ endpoint/เก็บผลยังรอออกแบบ ไม่รับรอง exactly-once ระบบภายนอกทั้งหมด.
5. ถ้าเกินช่วงเก็บ identity ต้องมีพฤติกรรมปลอดภัยต่อแต่ละ action ก่อนเปิดให้ retry ไม่สรุปว่าส่งใหม่ได้ทันทีเพราะหมดอายุ. Destructive/lifecycle/quota operations ต้องทบทวนเป็นราย action.
6. Version ไม่ใช้แทน authorization และ active-edit lease ไม่ยกเลิก time/status guard. คำสั่งที่เคยได้รับสิทธิ์แต่หลุด/สิทธิ์ถูกถอน/หมดรอบแก้ต้องไม่ส่งทับงานล่าสุด.

## งานที่ยังเปิดก่อน freeze

> **สถานะ v1 freeze candidate (agent-decided 2026-12-22):** ชื่อ/ค่า wire ตาม [api-enums-fields-draft.md](api-enums-fields-draft.md), mapping 400/422/415/404/405 ตาม [api-cross-cutting-contract.md](api-cross-cutting-contract.md) และ revision/idempotency/paging/security baseline ตาม D5a–e ถือเป็น v1 candidate ให้ implement หลังผ่าน proof; ตารางด้านล่างเป็นบันทึกช่องว่างเดิม — รายการที่ยังเปิดจริงคือ proof/mechanism/ตัวเลขที่ทดสอบจริง (OQ-11/OQ-12/OQ-13, CSRF/CSP/session storage, URL/export mechanism, cleanup/rate numbers, realtime TTL/buffer) และรายการที่ระบุ “ยังเปิด” ใน register.

| งาน | ผลลัพธ์ที่ต้องเพิ่ม |
| --- | --- |
| Routes/action table | ร่างแล้ว: [api-action-map.md](api-action-map.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-routing-conventions.md](api-routing-conventions.md) (ROUTE-01–06). เหลือ freeze ชื่อ route/method/field สุดท้าย; privacy request flow/route/owner (Ops20); unknown route/wrong method/versioning strategy; query allowlist/header names; bulk/field-selection ไม่มีใน v1 |
| Field/schema | ร่างแล้ว: [api-field-conventions.md](api-field-conventions.md) (FIELD-01–06), [api-enums-fields-draft.md](api-enums-fields-draft.md), [api-parameter-register.md](api-parameter-register.md) (PARAM-01–08). เหลือ freeze ชื่อ field/enum wire, serialization/year epoch, string max length, units/timezone representation, `idempotencyKey` body-vs-header, `sealedRevision` naming |
| Explicit deny | ผู้ใช้ยืนยัน 2026-12-22: ใช้เฉพาะ adjustable capability เหนือ role/capability grant ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety; FO ตั้ง/ถอน deny ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role), capability ระดับ FO/platform เป็นของ Super Admin เท่านั้น; รายละเอียด/role presets/guard audit อยู่ที่ [api-capability-contract.md](api-capability-contract.md) (CAP-OV-01–14); เหลือ freeze enum/field/override projection/guard interaction CAP-OV-13/14 |
| Paging/query | [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §3 มี cursor contract/collection filters/sort/tie-breakers/Life Book EventDate/OD roundKey/search/cache; เหลือ freeze limit default-max, search/collation algorithm, tie-breaker ราย collection, cache invalidation proof |
| Concurrency/idempotency | [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §1 (K0–K3/header/scope/replay/cleanup) + revision units [api-field-conventions.md](api-field-conventions.md) §3 + per-action atomic rows Foundation/Modules; เหลือ freeze TTL/cleanup/lease/unknown-result route/header name และ realtime transport/order |
| Session/security/limits | [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §2 (cookie/CSRF/CORS/session/reauth/rate buckets/logs) + [api-parameter-register.md](api-parameter-register.md) §2/§5 + OQ-07 [api-access-export-contract.md](api-access-export-contract.md); เหลือ freeze CSRF mechanism/header/CSP/rate numbers/OQ-13 auth library/URL mechanism proof |
| Realtime/media/time jobs | [api-action-contract-modules.md](api-action-contract-modules.md) D/E/F/H/I/J + [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md) (CLEAN) + [api-access-export-contract.md](api-access-export-contract.md) (URL-EXP) + cross-cutting §6 (JOB-01–04); เหลือ freeze realtime transport/lease/timeout, media/cleanup/reservation/provider, no public webhook/cron v1 |
| Ops/QA | [api-trace-matrix.md](api-trace-matrix.md) (API-C/action map/scenario index), [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md), tickets 20/21; ต้องเพิ่ม implementation test IDs หลัง freeze และ proof runtime/security/device/multi-client/restore/backup/free-tier จริง |

## แผนตรวจรับ API กลาง — Planned

รหัส API-C ใช้เฉพาะสัญญากลางในร่างนี้ ไม่ใช่ผล runtime และยังไม่แทน acceptance ของแต่ละโมดูล.

| ID | สิ่งที่ต้องตรวจ |
| --- | --- |
| API-C-01 | ระบุ Family/target ผิดขอบเขตหรือ actor ปลอมใน payload ไม่เพิ่มสิทธิ์หรือเปิดข้อมูล; Member ไม่มี User ไม่กลายเป็น actor; 404 แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่เผยชื่อ/รูป/preview/การมีอยู่ และ 403 ที่อ่านได้แต่แก้ไม่ได้แสดง “ไม่มีสิทธิ์แก้ไข” ตาม ADR-0006 (หลัง login; public/login/invite คง generic) |
| API-C-02 | อ่านได้แต่แก้ไม่ได้ ไม่รับ field/action เกินสิทธิ์; SA+FO ไม่อ่าน Capsule ก่อนเวลา/ข้ามกลุ่มจาก role; explicit deny เฉพาะ adjustable capability เหนือ grant แต่ไม่ตัดสิทธิ์พื้นฐาน (ดูโปรไฟล์/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเอง) และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety |
| API-C-03 | ถอนสิทธิ์ก่อนบันทึก/เปิดต้นฉบับ/latest/ผลคำสั่งเก่า ไม่ได้ข้อมูลต้องห้ามจาก cache/replay |
| API-C-04 | สองการแก้ revision เดียวกันไม่ทับเงียบ; source/profile/graph กับ Board commands ใช้ conflict semantics ของตน |
| API-C-05 | ผลตอบกลับ create หายแล้วส่ง identity เดิม ไม่ได้ item/count/grant/notice ซ้ำ; identity เดิม payload ต่างถูกปฏิเสธ |
| API-C-06 | ตรวจสถานะคำสั่งไม่เปิดผลหรือการมีอยู่ของคำสั่งคนอื่น; ไม่ถือ timeout เป็น success/failure โดยไม่มีผลยืนยัน |
| API-C-07 | สร้างพร้อมกันที่ขอบโควตา/ใช้ grant ครั้งเดียว/เพิ่ม refs+publish ไม่เกิด half success หรือเกินข้อกำหนดจาก race |
| API-C-08 | count เต็ม/storage เต็ม/file ใหญ่/processing ไม่ ready แยกสาเหตุและทางแก้ ไม่เพิ่มสิทธิ์หรือทำลาย valid เดิม |
| API-C-09 | เก็บ input ตามนโยบายโมดูลเมื่อ validation/conflict และไม่คืน latest หากหมดสิทธิ์ ไม่สร้าง storage ร่างถาวรเอง |
| API-C-10 | read projections/search/paging/export/preview ไม่คืน body/source/ชื่อ/จำนวนที่ไม่มีสิทธิ์; shared Family storage ไม่เท่ากับ shared audience |
| API-C-11 | active edit เก่าหลัง release/reconnect และหน้าเก่าหลัง archive/delete/ถึงเวลา Capsule ไม่ bypass current guards |
| API-C-12 | ลบ container ที่ยืนยันสำเร็จไม่มี restore API/ไม่คืนผ่าน backup แต่ shared source ที่มี refs อื่นยังอยู่; bytes กับ count ไม่คืนปนกัน |

กรณี error UX ที่รอผู้ใช้และรายละเอียด endpoint จะเพิ่ม scenarios หลังยืนยัน/ออกแบบ ไม่ถือว่าตารางนี้ทำให้ 19 resolved หรือผ่าน Phase 0.
