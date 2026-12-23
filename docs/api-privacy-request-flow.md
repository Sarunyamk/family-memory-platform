# Privacy / consent request flow — ร่างสำหรับ ticket 19

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้แปลง [api-freeze-decisions-brief.md](../.scratch/product-docs/api-freeze-decisions-brief.md) D2 เป็น contract ร่างสำหรับคำขอ privacy/consent (รับคำขอ → ตรวจสอบ → ดำเนินการผ่าน action เดิมของโมดูล → ปิดคำขอ). ยึด [ADR-0007](adr/0007-privacy-consent-retention-export-deletion.md)/[ADR-0006](adr/0006-authorization-permission-matrix-and-audit.md) และ consent/media rules. **ผู้ใช้ยืนยัน D2a/D2b 2026-12-22 ([ADR-0037](adr/0037-privacy-consent-request-flow.md)):** unified request record + manual Ops workflow; SA owner/ภาพรวม/ข้อขัดแย้ง; FO/Editor ช่วยเฉพาะ Member ไม่มี User ใน scope; triage/resolve SA หรือ delegate ผ่าน runbook/audit; SLA 7 วันตามปฏิทินจาก `received` หยุดนับเมื่อ `awaiting_requester` ครั้งเดียวพร้อมเหตุผล; duplicate `409 PRIVACY_REQUEST_OPEN`; retention metadata/audit 1 ปีหลังปิด + redact/purge summary ตาม Ops20; Member ไม่มี User ส่งมอบผ่าน SA/Ops runbook+audit (ไม่สร้าง User/ไม่ใช้ User export API); ยกเลิกได้จนกว่า irreversible action; คำขอลบ Member ที่ผูก User ไม่ลบ/ปิด User/membership อัตโนมัติ; ไม่มี automated email/SMS/LINE v1. **v1 freeze candidate 2026-12-22 (agent-decided):** ชื่อ field/enum/state/route ตามเอกสารนี้ (routes accepted ตาม RF-09; ชื่อ action subresource `triage/await-requester/start/resolve/reject/withdraw`); default D2b ตาม ADR-0037 เป็น baseline; **ที่ยังเปิด:** ปฏิทินวันหยุด/timezone/alert ของ Ops20, purge/redact ของ Ops20, PRIV-01–10/QA/Ops proof; ไม่มี runtime test. Field/validation/null-omit/unknown fields/error precedence ใช้ [api-field-conventions.md](api-field-conventions.md) §4–5.

## 1. หลักที่ยืนยันแล้ว (ADR-0007/0006/media/ADR-0033)

- User ทุกคนยื่นคำขอ **export / ลบ / ซ่อน / แก้ไขข้อมูลของตน** ได้; Member ที่ไม่มี User ทำคำขอผ่าน Family Owner/Family Editor หรือช่องทางติดต่อ; ช่องทาง = ฟอร์มในแอป + อีเมลที่ประกาศ; เป้าหมายตอบกลับภายใน **7 วันตามปฏิทิน**; ข้อขัดแย้งให้ **Platform Super Admin** ตัดสิน; ทุกคำขอบันทึก/มี audit (ADR-0007)
- คำขอ privacy/consent **ไม่ใช่สิทธิ์หรือ bypass ใหม่**: การ export/แก้/ลบ/ซ่อน/ถอน consent ต้องทำผ่าน action/สิทธิ์ของโมดูลนั้นตามปกติ; ผู้จัดการคำขอไม่มีสิทธิ์อ่าน private/body/Capsule ก่อนเวลาหรือแก้แทนเจ้าของจาก role; ไม่มี break-glass ในแอปรุ่นแรก
- **ถอน consent → ซ่อนเนื้อหาชั่วคราวจนตรวจสอบ; unhide ต้องผ่าน consent hold/คำขอที่จำเป็น** ไม่มี role/ปุ่มข้าม; hide/unhide source ทำโดย uploader/FO ที่มีสิทธิ์ตาม ADR-0033; คำขอไม่มีผล auto-delete/unhide เอง
- Board/Memories/Capsule รายตัวยืนยันลบถาวรไม่มี trash/restore (ADR-0031); Member/Relationship soft delete 30 วัน + restore/ purge ตาม ADR-0007 (ยกเว้นการลบถาวรตาม module rules); privacy deletion ต้องไม่ bypass retention/ownership/last-owner guards
- v1 ไม่มี automated email/SMS/LINE sending สำหรับ auth/invite/recovery (ADR-0009) และไม่มี public guest link/ฟอร์มไม่ล็อกอินที่เปิดเผยข้อมูล; การตอบ Member ไม่มี User ผ่านช่องทางที่ประกาศ/เจ้าหน้าที่/Ops

## 2. Intake channels และ route ร่าง

| ช่องทาง | Actor | Route (ข้อเสนอ) | ข้อกำหนด |
| --- | --- | --- | --- |
| User ในแอป | User active | `POST /api/me/privacy-requests`; `GET /api/me/privacy-requests(/{requestId})`; `POST .../{requestId}/withdraw` | เฉพาะคำขอของตน; ไม่เห็นคำขอ/ข้อมูลผู้อื่น; ไม่ต้องมี reauth (แต่การดำเนินการภายในเช่น export ใช้ reauth ตาม action นั้น) |
| Member ไม่มี User ผ่าน FO/Editor | FO/Family Editor ตาม scope | `POST /api/families/{familyId}/privacy-requests` (ระบุ `memberId`); `GET .../privacy-requests/{requestId}`; `POST .../privacy-requests/{requestId}/triage` (ตามที่ freeze ว่า FO/Editor ทำได้หรือส่งต่อ SA) | ส่งแทน Member ในscope ได้เท่านั้น; ไม่สร้าง User/ไม่ให้สิทธิ์เข้าถึงข้อมูล Member เกินกว่า role มี; verify ตัวตนตาม Ops process |
| ช่องทางติดต่อ/Ops (อีเมล/ฟอร์มนอกระบบ) | SA/Ops ที่รับเรื่อง | `POST /api/admin/privacy-requests` (source=`email`/`contact`); `GET /api/admin/privacy-requests(/{requestId})`; action subresource `POST .../{requestId}/triage`, `.../await-requester`, `.../start`, `.../resolve`, `.../reject` (ชื่อ/ชุด action เป็นข้อเสนอ) | บันทึกเฉพาะ metadata/สรุปคำขอ ไม่เก็บอีเมลทั้งฉบับ/เอกสารแนบในระบบ; ตรวจสอบตัวตน/ช่องทางตอบกลับนอกระบบ; **ไม่มี generic `PATCH { state }`** ตาม routing conventions |
| สาธารณะ (ไม่ล็อกอิน) | — | **ไม่มี public API** | หน้าเว็บประกาศอีเมล/ช่องทางติดต่อเป็นข้อความ; ไม่มี public form endpoint ที่สร้างข้อมูลก่อนยืนยันตัวตนใน v1 |

- Route/ชื่อ field ทั้งหมดเป็นข้อเสนอ; ต้อง freeze กับ routing/field conventions. Form ในแอปสำหรับ Member ไม่มี User ใช้ route Family scope หรือ admin ตามที่ freeze; ผู้ยื่นต้องไม่เห็นเนื้อหาที่ตนไม่มีสิทธิ์.
- Transition request body (ข้อเสนอ): `{ expectedRequestRevision, outcomeCode?, outcomeSummary?, reason? }` — `outcomeCode/outcomeSummary` ใช้กับ resolve/reject; ทุก transition ต้องมี `expectedRequestRevision`; create ใช้ field ตาม §3; **unknown fields → 422**, invalid/foreign/ของผู้อื่น → **404 generic** ไม่มี fieldErrors ที่เปิดเผย existence; อ่านได้แต่ไม่มีสิทธิ์ทำ action → **403**; error precedence 401→400→404→403→422→409 ตาม field conventions §5.
- Intake validation: ประเภทคำขอ, target ref (resourceType/resourceId หรือ memberId), ช่องทาง, ผู้ยื่น, วันที่; ข้อความอธิบาย optional แบบ plain text จำกัดความยาวและห้ามใส่ข้อมูลอ่อนไหวเกินจำเป็น; unknown fields reject; rate limit ต่อ actor/IP; duplicates รวม/ไม่รวมเป็นข้อเสนอ (ห้าม auto merge ข้ามคน).

## 3. Schema ร่างของ PrivacyRequest

`{ requestId, type, requesterKind ("user"|"member_without_user"|"contact"), requesterUserId?, subjectMemberId?, familyId?, submittedByUserId?, channel ("in_app_user"|"in_app_family"|"email"|"contact"), targetRefs: [{ resourceType, resourceId }], summary?, state, assignedRole?, createdAt, updatedAt, slaTargetAt?, firstResponseAt?, resolvedAt?, outcomeCode?, outcomeSummary?, requestRevision }`

- `type` (ข้อเสนอ): `access_export`, `correction`, `deletion`, `hide`, `consent_withdraw`, `other`.
- `summary` เป็น plain text สั้นสำหรับเจ้าหน้าที่ ไม่ใช่ที่เก็บเนื้อหา/ไฟล์/users' secrets; projection ต่อผู้ขอไม่มี internal notes/assigned staff/ข้อมูลผู้อื่น; ผู้ขอเห็น state/outcomeSummary ที่เปิดเผยได้เท่านั้น.
- `slaTargetAt` = `receivedAt` + 7 วันตามปฏิทิน (168 ชั่วโมง; ไม่หักเสาร์-อาทิตย์/วันหยุด — ผู้ใช้ยืนยัน 2026-12-22, [ADR-0041](adr/0041-privacy-sla-calendar-days.md)); เมื่อหยุดนับที่ `awaiting_requester` ครั้งเดียว (D2b) ให้เลื่อน `slaTargetAt` ตามระยะเวลาที่หยุดพร้อม reason/audit; เขตเวลา/รูปแบบการแสดงผล/alert เป็น Ops20; `requestRevision` กัน stale transition และ bump ทุกครั้งที่ state เปลี่ยน.

## 4. State machine ร่าง

`received → triage → awaiting_requester? → in_progress → resolved | rejected | withdrawn`

| State/transition | Actor ที่ทำได้ (ข้อเสนอ) | Guard/ผลข้างเคียง | Audit (ข้อเสนอ) |
| --- | --- | --- | --- |
| `received` (สร้าง) | User เอง / FO-Editor ในscope (Member ไม่มี User) / SA (contact) | validation/intake; ยังไม่เปลี่ยนข้อมูล/สิทธิ์ใด; ต้องไม่ auto-delete/auto-unhide | `privacy_request_created` |
| `received → triage` | SA/Ops ผู้รับผิดชอบ (หรือ FO/Editor สำหรับ Member ตามที่ freeze) | ยืนยันประเภท/ขอบเขต/ช่องทางตอบ; ไม่ให้สิทธิ์อ่าน private เพิ่ม | `privacy_request_transition` |
| `triage → awaiting_requester` | ผู้รับผิดชอบ | รอข้อมูล/ยืนยันตัวตนเพิ่มผ่านช่องทางที่ตกลง; หยุดนับ SLA ได้ครั้งเดียวพร้อม reason/audit (D2b/ADR-0037); ไม่เปิดเผยข้อมูลคนอื่น | transition + audit ของ pause |
| `triage/awaiting_requester → in_progress` | ผู้รับผิดชอบ | เริ่มดำเนินการผ่าน action ของโมดูล; ตรวจสิทธิ์/สถานะปัจจุบัน ณ เวลาทำจริง | transition |
| `in_progress → resolved` | ผู้รับผิดชอบตามประเภท/scope | บันทึก outcome/หลักฐานที่เปิดเผยได้; ต้องมี action ผลลัพธ์จริง (export job/แก้/ลบ/ซ่อน/consent hold) หรือเหตุผลว่าไม่ต้องเปลี่ยน; ปิดคำขอแล้วแก้ไม่ได้ (ไม่มี note เพิ่มหลังปิด; ถ้าจำเป็นให้เปิดคำขอใหม่) | `privacy_request_transition` + audit ของ action นั้น |
| `triage/awaiting/in_progress → rejected` | ผู้มีอำนาจตัดสิน (ข้อขัดแย้ง = SA) | ต้องมี reason code/summary ที่เปิดเผยได้; ไม่เปลี่ยนข้อมูล; ผู้ขอเห็นผลตามช่องทาง | transition |
| `received/triage/awaiting_requester/in_progress → withdrawn` | ผู้ขอ/ผู้ส่งแทน (ตามสิทธิ์) | ยกเลิกได้จนกว่าจะเริ่ม irreversible action เช่น permanent delete (D2b/ADR-0037); หลังจากนั้นปฏิเสธพร้อม state/audit | transition |

- การเปลี่ยน state ต้อง atomic + ตรวจ `requestRevision`/สิทธิ์ actor + audit; ล้มเหลวไม่เปลี่ยน state; concurrent transition มีผู้ชนะเดียว → 409 `REVISION_CONFLICT`/`STATE_CONFLICT`; route ต่อ action (v1 candidate ชื่อ): `POST .../triage`, `.../await-requester`, `.../start`, `.../resolve`, `.../reject`, `.../withdraw` (action subresource; ไม่มี generic `PATCH state`).
- Idempotency class (v1 candidate ตาม [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §1): create `K1` (optional key), non-terminal transitions (`triage`/`await-requester`/`start`) `K1`, terminal mutation (`resolve`/`reject`/`withdraw`) `K2` + `Idempotency-Key` required; retry/replay ตรวจสิทธิ์ปัจจุบันและไม่เปลี่ยน state ซ้ำ.
- Duplicate open request (D2b accepted): `409 PRIVACY_REQUEST_OPEN` เมื่อมีคำขอเปิดอยู่แล้วสำหรับ `(subject, type, targetRef)` ที่ผู้เรียกมีสิทธิ์เห็น; ไม่เปิดเผย requestId ของผู้อื่น.
- ปิดคำขอ (`resolved`/`rejected`/`withdrawn`) แล้วแก้ไม่ได้/ไม่กลับstate (ADR-0037); ถ้าต้องการใหม่ให้เปิดคำขอใหม่.

### 4.1 Race/edge กับ delete, consent, capability และ export

| กรณี | ข้อเสนอ/ข้อกำหนด |
| --- | --- |
| Privacy deletion vs retention ของ Member/Relationship | ใช้ retention เดิม (soft delete 30 วัน + restore/purge) ไม่ purge ก่อน 30 วันเอง เว้นแต่มีข้อกำหนด/Ops นโยบายที่ freeze; การขอลบไม่ยกเลิกสิทธิ์ restore ตามกฎเดิม/ไม่ข้าม root/last-owner/Family invariant; ถ้าต้องการให้คำขอลบเร่ง purge ก่อนกำหนดเป็น **ประเด็นให้ผู้ใช้/Ops ยืนยัน** |
| Privacy deletion vs Board/Memories/Capsule | ใช้ permanent delete/no restore ตาม ADR-0031; คืน count เมื่อสำเร็จครั้งเดียว; bytes คืนหลัง cleanup จริง; shared Media/refs คงอยู่; ไม่คืนผ่าน backup/deletion ledger; คำขอไม่ auto ลบ Family ทั้งก้อนจากผู้ใช้คนเดียว (Family delete เป็น action ของ FO/SA + guard) |
| Privacy deletion vs Member ที่ผูก User | การลบ Member/profile ตาม flow ไม่ลบ/ปิด User/membership/role หรือบัญชีอัตโนมัติ (ยึดข้อเสนอเดิม Foundation C ที่ต้อง freeze กับ account/QA); คำขอ privacy ของ User ไม่ลบเนื้อหาผู้อื่น/Family |
| Correction vs concurrent edit/conflict | ต้องแก้ผ่าน action เดิมที่มี expected revision; ถ้าข้อมูลเปลี่ยนระหว่างคำขอ/ผู้ขอแก้เอง ใช้ latest + คง input ไม่ทับเงียบ; คำขอไม่ bypass ownership/Profile helper/custodian guards |
| Consent withdraw/hide vs unhide/access URL | ตรวจ state ล่าสุดใน transaction/cleanup; ถอน consent → ซ่อนชั่วคราว/placeholder; unhide ต้องผ่าน consent hold; URL ที่ออกแล้วหมดอายุ ≤5 นาทีตาม OQ-07 ไม่ต่ออายุ; cleanup ต้องไม่ลบไฟล์ที่ยังมี ref/consent hold |
| Export request vs deletion/permission | Export สร้าง/ดาวน์โหลดผ่าน flow เดิม ตรวจสิทธิ์ปัจจุบันทุกครั้ง; ถ้าผู้ขอถูกลบ/ถอนสิทธิ์/ปิดบัญชีก่อน download → ตัดทันที; ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้; request resolved ไม่ได้แปลว่าไฟล์นอกระบบถูกลบ |
| Capability override กับ privacy requests | `capability.manage`/catalog ไม่ครอบคลุม privacy request handling; override ไม่ให้สิทธิ์ดูคำขอ/เนื้อหาของ Family อื่นหรือข้าม consent/time/privacy; การจัดการคำขอใช้ platform role/scope (SA) + FO/Editor เฉพาะ Member ไม่มี User ตามที่ freeze |
| Request ปิดแล้ว/ทรัพยากรถูกลบไปก่อน | ถ้า target ถูกลบถาวร/ไม่มีสิทธิ์แล้วระหว่างดำเนินการ → ตรวจ state ล่าสุด; ปิดเป็น resolved (ดำเนินการแล้ว/ไม่มีอะไรต้องทำ) หรือ rejected ตามเหตุ โดยไม่คืนข้อมูล/ไม่ปิดหลอก; audit เหตุผล |

## 5. การเชื่อมกับ action เดิมของโมดูล (ห้าม bypass)

| ประเภทคำขอ | ดำเนินการผ่าน action เดิม | ข้อจำกัด/guard ที่คงอยู่ |
| --- | --- | --- |
| `access_export` | User export (`POST /api/me/exports`) หรือ Family export (`POST /api/families/{familyId}/exports` FO/SA + reauth) | ขอบเขต ADR-0007: User export = ข้อมูลบัญชี/โปรไฟล์ + เนื้อหาที่ผู้ขอสร้าง; Family export กรองสิทธิ์ FO/SA; download ตรวจสิทธิ์ทุกครั้ง; 7 วัน/1 active; Member ไม่มี User ต้องตกลงวิธีส่งมอบกับ Ops (ไม่สร้าง User อัตโนมัติ) |
| `correction` | Profile edit (ADR-0008/0016), Member edit, account fields ตามสิทธิ์ | คำขอไม่ให้สิทธิ์แก้เกิน role; helper/custodian/FO แก้แทนได้เฉพาะที่กฎอนุญาต; conflict latest+คง input |
| `deletion` | Board/Memories/Capsule permanent delete (ADR-0031/no restore) หรือ Member/Relationship soft delete+restore 30 วัน/purge ตาม ADR-0007 | ไม่ bypass retention/ownership/root/last-owner/Family invariant; ไม่ลบ shared Media ที่ยังมี ref; privacy request ไม่คืนข้อมูลที่ลบถาวร/backup |
| `hide` | Media hide/unhide ตาม ADR-0033 (uploader/FO มีสิทธิ์) หรือซ่อนเนื้อหาตาม action ของโมดูล | ซ่อนชั่วคราว/placeholder; ไม่ลบไฟล์/refs; ไม่คืน count/bytes; unhide ต้องผ่าน consent hold |
| `consent_withdraw` | consent/ซ่อน source + consent hold | ซ่อนชั่วคราวจนตรวจ; unhide ต้องตรวจ consent; ไม่ auto-delete/auto-restore; ผู้ถอน/เจ้าของเนื้อหา/Ops ตรวจสอบตาม flow; ไม่ให้ role ข้าม consent |
| `other` | ติดต่อ/Ops ตัดสิน; ไม่มี side effect อัตโนมัติ | บันทึก/ตอบผ่านช่องทางที่ประกาศ |

- การกระทำจริงทุกครั้งใช้ revision/idempotency/quota/current rights ของ action นั้น; ถ้าผู้ดำเนินการไม่มีสิทธิ์ตาม action นั้น → ทำแทนไม่ได้ (403/404) และต้องมอบหมายให้ผู้มีสิทธิ์/Ops ตาม flow ที่ freeze.
- `Member` ไม่มี User: การลบ/แก้โปรไฟล์ต้องผ่าน FO/Editor/SA ตาม ADR-0007 โดยไม่สร้าง User; export/คำขอที่เกี่ยวกับข้อมูล Member ต้อง freeze วิธีส่งมอบ (ในแอปผ่าน FO/Editor หรือช่องทางติดต่อ).

## 6. Authorization / projection / audit / SLA

- **ผู้ขอ (User):** เห็นเฉพาะคำขอของตน (state/outcome ที่เปิดเผยได้/เวลา); ไม่เห็นคำขอผู้อื่น/internal notes; ถ้าไม่มีจริง/ไม่ใช่ของตน → 404 generic.
- **FO/Editor:** เห็น/ส่งคำขอแทน Member ไม่มี User ใน Family/scope ที่ตนมีสิทธิ์ดูแล หรือตามที่ freeze; ไม่ได้สิทธิ์อ่านเนื้อหา/คำขอของ User อื่น; ข้อขัดแย้งส่ง SA.
- **SA/Ops:** เห็นภาพรวม/จัดการ state/assignedRole ตาม scope (ไม่เห็น body/private เพิ่มจาก role); audit read ตาม ADR-0006 (SA ทั้งหมด/FO เฉพาะ Family ตน).
- **Audit:** บันทึก creation/transition/resolution/withdraw/reject + actor/old-new state/requestId; เชื่อม audit ของ action ผลลัพธ์ (export/delete/hide/consent/blind restore) แยก; ไม่มี body/ไฟล์/อีเมลเต็ม/token/secret; เก็บ 1 ปีตาม ADR-0007; ใช้ generic audit envelope และ `changeSummary` (state/outcomeCode?/assignedRole?; ไม่มี summary/body) ตาม [api-audit-events-draft.md](api-audit-events-draft.md) §2 (proposal เพิ่ม event ตระกูล privacy_request)
- **SLA:** เป้าหมายตอบ 7 วันตามปฏิทิน (168 ชั่วโมง; ไม่หักเสาร์-อาทิตย์/วันหยุด) จาก `received`; หยุดนับได้ครั้งเดียวที่ `awaiting_requester` พร้อม reason/audit แล้วนับเวลาที่เหลือต่อ (ADR-0037/ADR-0041); เขตเวลา/รูปแบบแสดงผล/alert เป็น Ops20; ไม่มี automated email ใน v1 — User เห็นสถานะในแอป; Member/Ops ตอบผ่านช่องทางที่ประกาศ.
- **Retention ของ request record:** ยังไม่ freeze (Ops20; ข้อเสนอ ≥ audit retention 1 ปี หรือตามนโยบาย); ลบ/ไม่เก็บข้อมูลส่วนเกินหลังปิด; purge ต้องเก็บ audit ที่เกี่ยวข้องตาม retention.

## 7. Test scenarios (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | Scenario/expected |
| --- | --- |
| PRIV-01 | User ยื่น/ดู/ถอนคำขอของตนได้; เห็นเฉพาะของตน; requestId ของคนอื่น/ปลอม/ข้าม Family → 404 generic ไม่มีข้อมูล; intake validation/unknown fields/rate limit ทำงาน |
| PRIV-02 | Member ไม่มี User: FO/Editor ในscope ส่งคำขอแทนได้; ไม่สร้าง User/ไม่ให้สิทธิ์เข้าใช้/ไม่เห็นเนื้อหาเกินrole; ผู้ไม่มีสิทธิ์ส่งแทน → 403/404; contact channel บันทึกโดย SA/Ops โดยไม่เก็บอีเมลเต็ม/เอกสารแนบ |
| PRIV-03 | ทุก transition ตรวจ actor/state/requestRevision; concurrent transition → 409 ผู้ชนะเดียว; closed state แก้ไม่ได้; audit creation/transition/resolution ครบ; ไม่มี body/secret ใน audit/error |
| PRIV-04 | `access_export` ใช้ export flow เดิม: User export = ข้อมูลบัญชี/โปรไฟล์ + เนื้อหาที่ผู้ขอสร้าง; Family export FO/SA + reauth; download ตรวจสิทธิ์ทุกครั้ง; Member ไม่มี User ไม่ได้ไฟล์ข้ามสิทธิ์ |
| PRIV-05 | `deletion`: Board/Memories/Capsule ลบถาวร/no restore ตาม ADR-0031; Member/Relationship soft delete 30 วัน/purge ตาม ADR-0007; ไม่ข้าม root/last-owner/Family invariant; shared Media/refs/backup ตามกฎ |
| PRIV-06 | `hide`/`consent_withdraw`: ซ่อนชั่วคราว/placeholder; ไม่ลบไฟล์/คืน count/bytes; unhide ต้องผ่าน consent hold/คำขอ; role/admin ข้ามไม่ได้; ไม่ auto-delete/unhide; media/role เดิมบังคับ |
| PRIV-07 | Projection/SLA: ผู้ขอเห็น summary/outcome ที่เปิดเผยได้ ไม่เห็น internal note/staff/ข้อมูลผู้อื่น; SLA 7 วันตามปฏิทิน (168 ชั่วโมง)/การหยุดนับครั้งเดียวที่ awaiting_requester/Ops alert ทำงานตามที่ freeze; ไม่มี automated email claims |
| PRIV-08 | Race/abuse: สิทธิ์ถูกถอน/บัญชี Inactive/เนื้อหาถูกลบ/consent เปลี่ยนระหว่างคำขอ → ตรวจ state/สิทธิ์ปัจจุบันก่อนทำ; action ไม่สำเร็จไม่ปิด resolved หลอก; retry/duplicate/intake rate ทำงาน |
| PRIV-09 | Deletion races: คำขอ deletion กับ soft delete 30 วัน/purge/permanent delete/quota cleanup; Member ที่ผูก User ไม่ลบ User/membership อัตโนมัติ; Family ไม่ถูกลบจากคำขอของ User คนเดียว; target ถูกลบไปก่อนไม่ปิดหลอก/ไม่คืนข้อมูล |
| PRIV-10 | Export/consent/capability races: export ระหว่าง deletion/สิทธิ์เปลี่ยนตัดตาม flow เดิม; consent withdrawal/unhide race ใช้ state ล่าสุดและ URL ≤5 นาที; capability override ไม่ให้สิทธิ์ดูคำขอ/เนื้อหา/ข้าม consent; duplicate open request/409 ไม่เปิดข้อมูลคนอื่น |

## 8. ข้อเสนอ default — ผู้ใช้ยืนยันแล้ว 2026-12-22 (ADR-0037); รายละเอียด Ops ยังเปิด

> **ผล sign-off 2026-12-22 (D2b):** SA เป็นเจ้าของภาพรวม/ข้อขัดแย้ง; FO/Editor ใน scope ส่งคำขอแทน Member ไม่มี User; triage/resolve โดย SA หรือ delegate ผ่าน runbook/audit; SLA 7 วันตามปฏิทิน (168 ชั่วโมง; ไม่หักเสาร์-อาทิตย์/วันหยุด ตาม ADR-0041) จาก `received` หยุดนับเมื่อ `awaiting_requester` ครั้งเดียวพร้อม reason/audit (เขตเวลา/รูปแบบแสดงผล/alert ให้ Ops20 กำหนด); duplicate หนึ่งคำขอเปิดต่อ `(subject, type, targetRef)` → 409 เฉพาะผู้มีสิทธิ์เห็น; retention metadata/audit 1 ปีหลังปิด + redact/purge summary ตาม Ops20; Member ไม่มี User ส่งมอบผ่าน SA/Ops runbook+audit (ไม่สร้าง User/ไม่ใช้ User export API); ยกเลิกได้จนกว่า irreversible action; คำขอลบ Member ที่ผูก User ไม่ลบ/ปิด User/membership อัตโนมัติ; User เห็นสถานะในแอป, Member/Ops ผ่านช่องทางประกาศ, ไม่มี automated email/SMS/LINE v1. **ยังต้อง freeze:** field/enum/route names สุดท้าย, calendar/timezone/alert, purge/audit schema, PRIV-01–10/Ops/QA proof.

| หัวข้อ | ข้อเสนอ default | ทางเลือก/ต้องยืนยัน |
| --- | --- | --- |
| เจ้าของ process | SA เป็นเจ้าของภาพรวม/ผู้ตัดสินข้อขัดแย้ง; FO/Editor ในscope ส่งคำขอแทน Member ไม่มี User ได้; ไม่สร้าง role ใหม่ใน v1 | ถ้าต้องการ Ops role แยก ต้องเพิ่ม role/scope ใน ADR/permissions (ไม่ทำเงียบ) |
| ผู้ทำ triage/resolve | SA (หรือผู้ที่ SA มอบหมายผ่านบัญชี/runbook ที่ audit ได้) | FO/Editor ช่วยเฉพาะคำขอของ Member ที่ตนส่งหรือในscope; ไม่เห็นคำขอ/เนื้อหาของ User คนอื่น |
| SLA | 7 วันตามปฏิทิน (168 ชั่วโมง) นับจาก `received` (ยืนยัน 2026-12-22, [ADR-0041](adr/0041-privacy-sla-calendar-days.md)); หยุดนับเมื่อ `awaiting_requester` ได้ครั้งเดียวพร้อม reason/audit แล้วนับเวลาที่เหลือต่อ | เขตเวลา/รูปแบบการแสดงผล/alert ของ Ops20; ระยะเวลาที่หยุดต้องบันทึก/audit |
| การตอบกลับ | User เห็นสถานะ/outcome ในแอป; Member ไม่มี User/Ops ตอบผ่านช่องทางที่ประกาศ; **ไม่มี automated email/SMS/LINE ใน v1** | ถ้าเพิ่มอัตโนมัติภายหลังต้องมี ADR/ops แยก |
| Duplicate | ข้อเสนอ: หนึ่งคำขอเปิดอยู่ต่อ `(subject, type, targetRef)` — ซ้ำ → 409 `PRIVACY_REQUEST_OPEN` เฉพาะผู้มีสิทธิ์เห็นคำขอเดิม | หรือรวมเป็น note ในคำขอเดิม/Ops triage; ห้าม auto merge ข้ามคน |
| Retention ของคำขอ | ข้อเสนอ: เก็บ metadata/audit ตาม audit 1 ปีหลังปิดคำขอ; summary ที่อาจมีข้อมูลส่วนตัวลบ/redact ตาม Ops20 | ระยะเก็บจริง/ผู้ลบ/purge job ต้อง freeze กับ Ops20 |
| Member ไม่มี User: การส่งมอบข้อมูล/export | ข้อเสนอ v1: SA/Ops จัดทำ/ส่งมอบผ่านช่องทางที่ยืนยันตัวตนแล้วตาม runbook + audit (ไม่ใช้ User export API/ไม่สร้าง User อัตโนมัติ) | ทางเลือก: เพิ่ม export job สำหรับ subjectMemberId + ช่องทางส่งมอบ (ต้อง freeze/extend contract) |
| การยกเลิกหลัง in_progress | ข้อเสนอยกเลิกได้จนกว่าจะเริ่ม irreversible action (เช่น permanent delete); หลังจากนั้นปฏิเสธด้วย state/audit | freeze กับ UX/Ops |
| Member ที่ผูก User ถูกขอลบ | คงข้อเสนอเดิม: ไม่ลบ/ปิด User/membership อัตโนมัติ; ทำตาม privacy ของ User/profile แยก | ต้องยืนยันผลกับ account/QA ตาม Foundation C |

> **สถานะ v1 candidate 2026-12-22:** ข้อเสนอ default ทั้งตารางได้รับการยืนยันตาม ADR-0037 แล้ว (owner SA, triage/resolve SA หรือ delegate ผ่าน runbook/audit, SLA 7 วันตามปฏิทิน (168 ชั่วโมง; ไม่หักเสาร์-อาทิตย์/วันหยุด ตาม ADR-0041) หยุดครั้งเดียว, duplicate, retention 1 ปีหลังปิด + redact, Member ไม่มี User ผ่าน SA/Ops, ยกเลิกจนกว่า irreversible action, Member ที่ผูก User ไม่ลบ User/membership อัตโนมัติ, ไม่มี automated email/SMS/LINE v1); ชื่อ route/field/enum/transition ตามเอกสารนี้เป็น v1 candidate. **ที่ยังเปิด:** เขตเวลา/รูปแบบการแสดงวันครบกำหนด/ช่องทางและเกณฑ์ alert ของ Ops20 และ purge/redact implementation ของ Ops20.

## 9. ยังเปิดก่อน final freeze/proof

- รูปแบบการแสดงวันครบกำหนด/เขตเวลา/ช่องทางและเกณฑ์ alert ของ Ops20; purge/redact ของ Ops20; UI/ข้อความสถานะ; PRIV-01–10/QA/Ops proof. (SLA 7 วันตามปฏิทิน/ชื่อ route/field/enum/state/default D2b เป็น v1 candidate แล้ว — ดู [ADR-0041](adr/0041-privacy-sla-calendar-days.md), [api-enums-fields-draft.md](api-enums-fields-draft.md) §7/§8 และ [api-route-freeze-inventory.md](api-route-freeze-inventory.md) RF-09.)
- Trace: [api-freeze-decisions-brief.md](../.scratch/product-docs/api-freeze-decisions-brief.md) D2, [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md) §4, [api-audit-events-draft.md](api-audit-events-draft.md), [api-trace-matrix.md](api-trace-matrix.md), [permissions.md](permissions.md), ADR-0006/0007/0008/0016/0031/0033/0037, ticket 21.
- **ไม่มี product decision ใหม่; v1 freeze candidate 2026-12-22; ยังไม่มี runtime proof; ไม่ resolve ticket 19; ไม่เริ่ม code.**
