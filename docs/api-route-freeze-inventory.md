# Route freeze inventory — ticket 19 (ร่าง)

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวบ **route ที่ยังเป็น placeholder/ทางเลือก และข้อเสนอชื่อจริงก่อน freeze** จาก [api-action-map.md](api-action-map.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-access-export-contract.md](api-access-export-contract.md), [api-privacy-request-flow.md](api-privacy-request-flow.md) และ [api-routing-conventions.md](api-routing-conventions.md). **ทุกข้อเสนอเป็นร่างก่อน freeze**; ไม่เลือก framework/library/provider; ไม่มี runtime test.

## 1. หลักการ freeze route

- ทุก action ใน [api-action-map.md](api-action-map.md) ต้องมี **method + concrete path** ไม่มี `...`/placeholder ต่อ action จริง; path ที่ยังขึ้นกับชนิด resource ต้องมีรายการชนิดที่รองรับชัดเจน.
- ไม่มี public route สำหรับ ops/internal jobs/webhook/cron/LINE ใน v1; ไม่มี mutation ผ่าน GET/HEAD/query; ไม่มี generic `PATCH { state/role/owner/time }` ข้าม guard; action subresource ใช้ `POST .../{id}/<action>` ตาม [api-routing-conventions.md](api-routing-conventions.md).
- ทุก path ต้องผูก request/response field, projection, error codes และ trace scenario; URL ไม่ใช่หลักฐานสิทธิ์ (ตรวจ scope/parent-child ทุกครั้ง).
- การ freeze route ต้องไม่เพิ่ม endpoint สำหรับสิ่งที่ตัดออกแล้ว: ไม่มี break-glass, restore Board/Memories/Capsule, direct source-delete/audience change ในคลัง, public guest link, private/group Board, published private Memories, Legacy, billing/paid, LINE job.

## 2. Route ที่ต้องตัดสิน/เติมชื่อจริง

| ID | เรื่อง | ร่างปัจจุบัน | ข้อเสนอ freeze | ทางเลือก/ผลกระทบ | เจ้าของ |
| --- | --- | --- | --- | --- | --- |
| RF-01 | Media upload intake ตาม context | `POST /api/families/{familyId}/{board-detail}/{memory-draft}/{member-profile}/{capsule}/media-uploads` (placeholder) | แยก concrete ต่อ context: `POST /api/families/{familyId}/boards/{boardId}/media-uploads`, `POST /api/families/{familyId}/memories/{memoryId}/draft/media-uploads`, `POST /api/families/{familyId}/members/{memberId}/media-uploads`, `POST /api/families/{familyId}/capsules/{capsuleId}/media-uploads`; `purpose` ใน body ต้องตรง context | ทางเลือก: route กลางเดียว + context ใน body (เสี่ยง validation/สิทธิ์/ขอบเขตไม่ชัด); ต้องตรวจสิทธิ์ context/พื้นที่/quota/consent/ready และไม่ให้ upload ลอยเข้าคลัง | API freeze |
| RF-02 | Media upload lifecycle/status/retry/duplicate | `GET/DELETE .../media-uploads/{uploadId}`; `POST .../{uploadId}/complete`, `.../retry`, `.../duplicate-choice` (ใช้ `...` นำหน้า) | ข้อเสนอ flat ใต้ Family หลังสร้าง: `GET/DELETE /api/families/{familyId}/media-uploads/{uploadId}`, `POST /api/families/{familyId}/media-uploads/{uploadId}/complete`, `.../retry`, `.../duplicate-choice`; uploadId opaque ผูก owner/context/Family; server ตรวจ context เดิม/สิทธิ์ปัจจุบัน | ทางเลือก: คง nested ใต้ context เดิม (path ยาว/ต้องส่ง context ซ้ำ); ต้อง freeze body/token ของ complete และ idempotency key | API freeze |
| RF-03 | Export download + tree PDF routes | `POST /api/me/exports`; `POST /api/families/{familyId}/exports`; `POST /api/families/{familyId}/tree/exports`; `GET .../exports/{exportId}`; download method `GET/POST` ยังเป็นร่าง | ข้อเสนอ: ใช้ `POST /api/me/exports/{exportId}/download` และ `POST /api/families/{familyId}/exports/{exportId}/download` (ตรวจสิทธิ์/audit/ออก token สั้นหรือ stream ทุกครั้ง; ไม่มี static bearer 7 วัน); tree PDF เพิ่ม `POST /api/families/{familyId}/tree/exports/{exportId}/download` หรือใช้ route ตรวจสิทธิ์เดียวกัน; job list/status ใช้ GET | ทางเลือก method GET (browser-friendly แต่มี side-effect audit/token; ต้อง freeze cache/no-store) vs POST; retention/7 วันเป็นของ artifact ไม่ใช่ link; ต้อง freeze token/range/error | API freeze + Ops/QA proof |
| RF-04 | Blind restore routes ต่อชนิด | `POST /api/families/{familyId}/{soft-deletable-resource}/{id}/restore` (placeholder) | Concrete เฉพาะชนิดที่รองรับ: `POST /api/families/{familyId}/members/{memberId}/restore`, `POST /api/families/{familyId}/relationships/{relationshipId}/restore` (เพิ่มชนิดในอนาคตเมื่อ retention policy ระบุพร้อม route/audit); **ไม่มี wildcard route** | ต้อง freeze รายชื่อ resource types/field projection/สิทธิ์ FO-SA หรือเจ้าของ/OQ-09; ห้ามใช้กับ Board/Memories/Capsule ที่ลบถาวร/no restore | API freeze + Ops20 |
| RF-05 | Capsule open/preview/ack | ร่างมี `GET .../capsules/{capsuleId}/content` และ `?preview=true` (ชื่อ/จังหวะเป็นข้อเสนอ) + `POST .../capsules/{capsuleId}/opened` | ข้อเสนอ: แยก `GET /api/families/{familyId}/capsules/{capsuleId}/content` (recipient หลังถึงกำหนด; ไม่ auto-mark opened), `GET /api/families/{familyId}/capsules/{capsuleId}/preview` (owner pre-due; ไม่ mark opened) และ `POST /api/families/{familyId}/capsules/{capsuleId}/opened` (ack หลัง content โหลดสำเร็จ); ไม่มี `POST /open` แยกหรือ query flag ที่เสี่ยงทำ mark ผิด | ทางเลือก: คง `?preview=true` query (ต้อง freeze ว่าไม่มี side effect/สิทธิ์ต่างกัน); ต้อง freeze response projection/media access/partial-load failure; OQ-08 Family ถูกลบใช้ route/entitlement เดิม | API freeze + QA21 |
| RF-06 | Single-purpose PATCH routes | `PATCH /api/admin/users/{userId}/platform-role`, `PATCH /api/families/{familyId}/memberships/{userId}`, `PATCH .../members/{memberId}/generation`, `PATCH .../storage-cap` | ต้อง freeze ว่าเก็บเป็น PATCH allowlist แคบ (field เดียว/guard/audit/expected revision) หรือย้ายเป็น action subresource/PUT; ห้าม PATCH ทั่วไปแก้ role/owner/status/time | ทางเลือก PATCH (สอดคล้อง action map เดิม) vs `POST .../<action>` (ชัดกว่า lifecycle); ต้องไม่ขัด ADR-0004/0006/0012/0013/0030 | API freeze |
| RF-07 | DELETE body (expected revision) | `DELETE /api/families/{familyId}/capability-overrides/{overrideId}` body `{ expectedAuthorizationRevision, reason? }` | ต้อง freeze ว่า API รองรับ JSON body บน DELETE (และ proxy/client ทำได้) หรือใช้ header precondition (`If-Match`/`expectedRevision` header) แทน; **ห้ามย้าย mutation ไป query** | ทางเลือก body JSON (ตรง field conventions), header precondition (เลี่ยง DELETE body), หรือ action `POST .../remove`; ต้อง freeze error/412/409 mapping | API freeze + QA21 |
| RF-08 | Notifications/OD/tree routes | `GET /api/me/capsule-notifications`; `GET/POST /api/families/{familyId}/on-this-day` + `/dismissals`; `PUT .../tree/root`, `PUT .../groups/{groupId}/tree/root`; `POST .../tree/exports` | freeze ชื่อ/plural/action subresource สุดท้าย; ยืนยันไม่มี public LINE/webhook/cron/read-ack/unread endpoint; OD คำนวณตอน request ไม่มี job endpoint; tree root ใช้ PUT idempotent set | ต้องตรวจ path/parent-child/สิทธิ์/audit และไม่เปิด route สำหรับสิ่งที่ตัดออก | API freeze |
| RF-09 | Privacy request routes | [api-privacy-request-flow.md](api-privacy-request-flow.md) §2: `/api/me/privacy-requests`, `/api/families/{familyId}/privacy-requests`, `/api/admin/privacy-requests` + `triage/await-requester/start/resolve/reject/withdraw` | freeze route/field/enum/owner/SLA ตาม D2 (`api-freeze-decisions-brief.md`); ยืนยันไม่มี public unauthenticated API | ขึ้นกับ D2 (unified vs per-module vs email-only) | ผู้ใช้/Ops20 + API freeze |
| RF-10 | Internal jobs/ops/no public API | `POST/DELETE/GET` ต่าง ๆ ใน Modules J Ops row ไม่มี route สาธารณะ | freeze ว่า manual ops trigger ใช้ private runbook/CLI ไม่มี public endpoint; audit/log ตาม Ops20 | ไม่มี LINE/cron/webhook endpoint ใน v1 | Ops20 + API freeze |

## 3. Route freeze completion checklist

- [ ] ทุก action ใน action map/Foundation/Modules/Privacy flow มี method + concrete path ไม่มี `...` หรือ placeholder (`{board-detail}`, `{soft-deletable-resource}` ฯลฯ)
- [ ] ไม่มี route สำหรับ Board/Memories/Capsule restore, direct source-delete/audience change ในคลัง, public guest link, private/group Board, private Memories, Legacy, break-glass, billing, LINE job/read-ack
- [ ] Mutation สำคัญไม่ผ่าน GET/HEAD/query; DELETE body/header policy ถูก freeze (RF-07); unknown route/wrong method policy + versioning ถูก freeze
- [ ] Request/response field, projection, errors, idempotency class, revision unit และ trace scenario ของทุก route เชื่อมกัน (ROUTE-01–06 + module scenarios)
- [ ] Media upload/complete/retry/cancel/duplicate + export/tree-PDF download + Capsule preview/open/ack + blind restore + privacy request routes ถูก freeze พร้อม owner sign-off
- [ ] Traces/implementation test IDs ถูกเพิ่มหลัง freeze; ไม่มีข้อใดอ้างว่า runtime/security test ผ่าน

## 4. Route acceptance trace (Planned; ยังไม่รัน)

| RF | scenario IDs ที่ต้องอ้าง | หมายเหตุ |
| --- | --- | --- |
| RF-01–02 | ROUTE-01/02/06; MED-01–50; CLEAN-07/08/12; PARAM-04; PARAM-08; API-C-03/07/08/12 | upload context/สิทธิ์/flat lifecycle/complete-retry-cancel-duplicate/cleanup/idempotency |
| RF-03 | ROUTE-02/06; URL-EXP-05–10; PARAM-06; CLEAN-09; FIELD-01/05 | export/tree PDF create-status-download ตรวจสิทธิ์ทุกครั้ง/audit/7 วัน/one-active |
| RF-04 | ROUTE-01/02/06; CAP-RS-07/08; CLEAN-10; FIELD-01/02/06; CAP-OV-14 | blind restore Member/Relationship only/no wildcard/retention/blind projection |
| RF-05 | ROUTE-01/02/06; CAP-17/30; CAP-RS-01–06; URL-EXP-04/08; PARAM-06; FIELD-04 | preview/content/opened แยกกัน, partial-load ไม่ mark, time gate, Family-deleted entitlement |
| RF-06 | ROUTE-02; API-C-02/04/07; CAP-OV-03/09/10; PARAM-01 | single-purpose PATCH allowlist/guard/audit/last-owner-last-SA |
| RF-07 | ROUTE-06; CAP-OV-09/12; API-C-04/05; FIELD-05 | DELETE body/header precondition/idempotency/revision conflict |
| RF-08 | ROUTE-01/02/04/06; OTD-01–13; CAP-01–34; LB-01–20; FIELD-04 | notifications/OD/tree routes, ไม่มี LINE/read-ack job |
| RF-09 | ROUTE-01/02/06; PRIV-01–10; API-C-01/03/10; FIELD-06 | privacy routes/owner/SLA/projection/no public API |
| RF-10 | ROUTE-03; JOB-01–04 | internal jobs/no public webhook-cron/ops runbook |

- ทุกแถวเป็น Planned ไม่มี runtime/security test; หลัง freeze route ให้เพิ่ม implementation test IDs/แทรกใน QA21. รายละเอียด RF อยู่ §2; scenario index อยู่ [api-trace-matrix.md](api-trace-matrix.md) §4.

## 5. เอกสารอ้างอิง

[api-action-map.md](api-action-map.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-routing-conventions.md](api-routing-conventions.md), [api-access-export-contract.md](api-access-export-contract.md), [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md), [api-privacy-request-flow.md](api-privacy-request-flow.md), [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md), [api-freeze-decisions-brief.md](../.scratch/product-docs/api-freeze-decisions-brief.md), ticket 19/21.

**สถานะเอกสารนี้:** เป็น inventory สำหรับ freeze route เท่านั้น ไม่ใช่ final route table; ไม่ freeze/ไม่ resolve ticket 19; ไม่เริ่ม code.
