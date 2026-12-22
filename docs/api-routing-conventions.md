# Routing, URL, versioning และ bulk/field-selection conventions — ร่าง (ticket 19)

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวมข้อเสนอระดับ route/namespace/HTTP method/versioning/query/header/bulk/field-selection ให้สอดคล้องกับ [api-action-map.md](api-action-map.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-cross-cutting-contract.md](api-cross-cutting-contract.md) และ [api-field-conventions.md](api-field-conventions.md). **ทุกข้อเป็นข้อเสนอร่างก่อน freeze** ชื่อ route/method/header/code/library ยังไม่เลือกและไม่มี runtime test.

## 1. Namespace และรูป URL

| เรื่อง | ข้อเสนอ |
| --- | --- |
| Base | `/api` (ในเอกสารร่างทั้งหมดใช้ `/api/...`; version strategy ดู §3); JSON UTF-8; ไม่มี file extension ใน route |
| `/api/auth/*` | เฉพาะ flow ก่อน login/public (login/logout/invitation inspect+redeem/recovery redeem); จำกัดด้วย token/code/session; generic errors; ไม่มี list/search User/Family ก่อนผ่านเงื่อนไข |
| `/api/me/*` | ข้อมูล/รายการของ actor ปัจจุบันเท่านั้น (profile/sessions/exports/notifications/creation-grants/families); **ห้ามมี `{userId}` ของคนอื่นใน path**; actor มาจาก session ไม่ใช่ body/query |
| `/api/admin/*` | งาน platform ของ Platform Super Admin (users/families/audit/status/platform-role); ไม่ให้สิทธิ์อ่าน private/body/Capsule ก่อนเวลาหรือแก้เนื้อหาโดยอัตโนมัติ |
| `/api/families/{familyId}/*` | resource ทั้งหมดใน Family เดียว (members/groups/relationships/tree/life-book/boards/memories/media/quotas/capsules/exports/audit/invitations/creation-grants/capability-overrides/privacy-requests); URL `familyId` ไม่ใช่หลักฐานสิทธิ์ ต้องตรวจ membership/status/scope/current authorization ทุกครั้ง |
| Subresource ซ้อน | ใช้เมื่อ scope/ownership ผูกกับ parent จริง เช่น `/families/{familyId}/boards/{boardId}/objects/{objectId}`, `/families/{familyId}/memories/{memoryId}/draft/scenes/{sceneId}`, `/families/{familyId}/groups/{groupId}/memberships/{userId}`; parent-child ต้องตรงกัน ถ้าไม่ตรง/ข้าม Family ตอบ 404 generic; หลีกเลี่ยง nesting ลึกเกินจำเป็น (รายละเอียด freeze) |
| Group scope | resource ของกลุ่มอยู่ใต้ `/families/{familyId}/groups/{groupId}/...` (เช่น tree root, memberships); Group ไม่ใช่ tenant แยก; ตรวจ membership Family + group scope ปัจจุบัน |
| ID path | เป็น opaque string ตาม [api-field-conventions.md](api-field-conventions.md) §1; ห้ามเดา/แกะ/ใช้ ID ข้ามชนิด; path case-sensitive |
| Trailing slash/case | canonical ไม่มี trailing slash; path lowercase (ยกเว้น ID opaque); ไม่ redirect mutation ข้าม slash/method; `/api/...` ผิด case → 404 generic |

## 2. HTTP methods และ action subresources

| Method | ใช้กับ | ข้อเสนอ |
| --- | --- | --- |
| `GET` | อ่าน/list/สถานะ/URL ที่ไม่เปลี่ยน state | ต้องไม่มี side effect สำคัญ (ไม่ mark opened/ack/dismiss/start export); list ใช้ cursor/limit/filter ตาม endpoint; cache ตาม scope (`no-store` สำหรับข้อมูลส่วนตัว) |
| `HEAD` | optional | ถ้ารองรับต้องให้ผลเหมือน GET โดยไม่มี body; ไม่ mutate |
| `POST` | สร้าง resource หรือสั่ง lifecycle/action ที่ไม่ใช่ idempotent set | เช่น `.../memories/{id}/publish`, `.../capsules/{id}/seal`, `.../cancel`, `.../restore`, `.../export`, `.../download` (download audit); ใช้ `Idempotency-Key` ตาม class ของ action |
| `PUT` | set/replace/idempotent state | เช่น `sheet-layout`, `recipients`, quota ceiling, capability override, reaction, profile image; ต้องนิยาม replace semantics ให้ชัดและคืน state/revision |
| `PATCH` | partial update ตาม allowlist | เฉพาะ field ที่ action นั้นอนุญาต; omit ≠ null ตาม field conventions; ห้ามใช้ PATCH อ้อม lifecycle/ownership/role/time/audience |
| `DELETE` | ลบ/ถอน/ล้าง/ออก | ต้องยืนยันถาวร/confirm ตาม action; permanent delete ของ Board/Memories/Capsule ไม่มี restore; idempotency/status ตาม action |
| Action subresource | `POST` หรือ `DELETE` ไปที่ `.../{id}/<action>` | ใช้กับ publish/unpublish/archive/unarchive/seal/cancel/restore/hide/unhide/retry/approve/reject/revoke/leave/change root/etc. ตาม action map; ไม่ทำ generic `PATCH { status }` ข้าม state machine; action path/ชื่อเป็นข้อเสนอ/*must freeze* |
| Status สำเร็จ | 200 read/update สำเร็จ, 201 create (มี Location/resource), 202 async job (คืน jobId/status), 204 no-content (delete/logout/revoke สำเร็จ) | ไม่มี 3xx redirect สำหรับ API mutation; async job ต้องมีวิธีดูสถานะที่ตรวจสิทธิ์; response body/error ตาม envelope |
| Unknown route/wrong method | **ยังไม่ freeze** | ข้อเสนอ: unknown route → 404 generic error envelope; รู้จัก path แต่ method ผิด → 405 `METHOD_NOT_ALLOWED` (เพิ่มใน error catalog) โดยไม่เผย resource existence/Allow beyond method; หลีกเลี่ยง redirect/405 ที่เปิดเผย route ภายในก่อน login |

- PATCH ที่เป็น single-purpose action (`/api/admin/users/{userId}/platform-role`, `/api/families/{familyId}/memberships/{userId}`, `.../members/{memberId}/generation`, `.../storage-cap`) ต้อง freeze ว่าเก็บเป็น PATCH allowlist แคบ ๆ หรือย้ายเป็น action subresource/PUT; ต้องมี role/scope/last-owner/last-SA/audit guards และห้าม generic PATCH ข้าม lifecycle/ownership/time.
- Bulk/multi-action: **ไม่มี generic bulk/multi-item transaction ใน v1**; หนึ่งคำสั่งต่อหนึ่ง resource/command (Board command หนึ่ง gesture ต่อหนึ่ง command ตาม ADR-0019/0020; reorder scenes/capabilities ใช้ payload รายการที่ action กำหนดเท่านั้น). ถ้าภายหลังเพิ่ม bulk ต้องมี contract แยก: atomicity, per-item result/error, partial success policy, idempotency key scope, สิทธิ์/quota ต่อรายการ.
- Field selection/expansion: **ไม่มี client-driven `fields=`/`include=`/`expand=` เพื่อข้าม projection ใน v1**; server คุม projection ตาม actor/action/สถานะ (§5 field conventions); filter/sort/paging ผ่าน query allowlist เท่านั้น; เพิ่ม expansion ภายหลังต้องมี contract/ADR และตรวจสิทธิ์ทุก field.

## 3. Versioning และ compatibility — ข้อเสนอ

- Draft ปัจจุบันใช้ `/api` ไม่มีเลข version ใน path; ให้ถือเป็น **v1 contract ที่ยังไม่ freeze**. ก่อน implementation ต้อง freeze วิธีระบุ breaking change: ข้อเสนอคือ major version ใน path (`/api/v2/...`) สำหรับ breaking change เท่านั้น; additive field/endpoint ที่ไม่ทำให้ client เดิมพังทำได้โดยไม่ bump; ไม่ใช้ header version หรือ content negotiation ใน v1 เว้นแต่ frozen.
- Response evolution: client ต้อง ignore field ใหม่ที่ไม่รู้จัก (field conventions §1); server ห้ามลบ/เปลี่ยนความหมาย field เดิมโดยไม่เพิ่ม major version; enum ใหม่ต้องมีค่า default/unknown handling ที่ไม่ทำให้ client พัง และไม่เปิดข้อมูลเกินสิทธิ์.
- Deprecation: เมื่อ freeze แล้วต้องมี announce/deprecation window/เอกสาร migration/Ops monitoring; v1 ลบ endpoint โดยไม่แจ้งไม่ได้; endpoint ที่ไม่ทำ (break-glass, LINE, billing ฯลฯ) ไม่มี route.
- Header/version อื่น: `requestId` คืนทั้ง body และ response header (ชื่อ header freeze ทีหลัง); `Idempotency-Key` ตาม action class; CSRF header/cookie ชื่อ freeze ทีหลัง; ไม่มี custom auth token header นอกเหนือ cookie/flow ที่ตัดสิน (realtime token transport แยก).

## 4. Query/parameter/header policy — ข้อเสนอ

| เรื่อง | ข้อเสนอ |
| --- | --- |
| Query allowlist | แต่ละ endpoint ระบุ allowed query/filter/sort/limit/cursor; unknown/ซ้ำ/ผิดรูป → 422 `VALIDATION_FAILED` (หรือ 400 ตาม frozen error map); ไม่ silent ignore; query ห้ามใส่ secret/body |
| Mutation body | ใช้ JSON body; ไม่รับ mutation ผ่าน query แม้เป็น field เดียว; idempotency ผ่าน header (ไม่ซ้ำใน body; ดู field conventions §4) |
| Content-Type | endpoint JSON ต้องเป็น `application/json`; อื่น → 415/400 ตาม frozen map; upload/processing แยก flow |
| CORS/CSRF | same-origin เป็นค่าเริ่มต้น; ไม่มี wildcard origin กับ credential; CSRF ตาม cross-cutting §2.1 (กลไก freeze) |
| Headers อ่าน | `Cache-Control`/`Vary`/`ETag`/`If-Match`/`Retry-After` เป็นข้อเสนอ/existing บางส่วน; `ETag`/`If-Match` ยังไม่ freeze ว่าจะใช้คู่กับ revision; `Retry-After` ใช้กับ 429/409 in-progress เมื่อทราบ; ห้ามเปิด stack/provider header |

## 5. Scenario ตรวจรับ (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | Scenario/expected |
| --- | --- |
| ROUTE-01 | Namespace/scope: `/api/me/*` เข้าถึง resource คนอื่นไม่ได้; `/api/admin/*` ต้อง SA; `/api/families/{familyId}/*` และ `/api/families/{familyId}/groups/{groupId}/*` ตรวจ membership/status/parent-child ทุกครั้ง; `familyId`/groupId ปลอม/ข้าม Family → 404 generic ไม่เผย existence/ชื่อ; URL ไม่ใช่ authorization |
| ROUTE-02 | Methods/lifecycle: ไม่มี mutation สำคัญผ่าน GET/HEAD; lifecycle ใช้ action subresource ตาม rights/state; PATCH อ้อม state/owner/time/role ไม่ได้; scenario action ที่ต้อง confirm/idempotency ทำงานตาม action class |
| ROUTE-03 | Status/async/edge: 200/201/202/204 ตรง semantics; async job ตรวจสิทธิ์ทุกครั้งที่ดูสถานะ; 204 ไม่มี body; ไม่มี 3xx redirect ของ API mutation; unknown route/wrong method ตาม policy ที่ freeze และไม่ leak route/resource ภายใน; trailing slash/case ผิดปฏิเสธ/ไม่ redirect |
| ROUTE-04 | Query/bulk/fields: unknown/ซ้ำ/ผิดรูป query → 422/400 ตาม map; ไม่มี client `fields=`/`include=` ข้ามสิทธิ์; ไม่มี bulk/multi-item endpoint ใน v1; Board command หนึ่ง gesture ต่อหนึ่ง command; payload รายการที่อนุญาตตรวจสิทธิ์/quota ต่อรายการ |
| ROUTE-05 | Version/headers/compat: client ignore field ใหม่; ไม่มี breaking change ปิดบัง; requestId คืน trace ได้; ไม่มี secret ใน URL/query/log; CORS/CSRF/header ตาม frozen policy; error envelope/enum mapping สม่ำเสมอทุก namespace |
| ROUTE-06 | Concrete routes/RF freeze: media upload intake/lifecycle ใช้ concrete/flat paths ตาม RF-01/02; export/tree PDF download ใช้ route ตรวจสิทธิ์ทุกครั้งตาม RF-03; blind restore มีเฉพาะ Member/Relationship per-type ไม่มี wildcard ตาม RF-04; Capsule ใช้ content/preview/opened แยกกันตาม RF-05; privacy routes/RF-09 ตาม flow; PATCH exceptions/RF-06 และ DELETE body/header/RF-07 ทดสอบตาม policy ที่ freeze; ไม่มี `...`/placeholder หลงเหลือใน route table สุดท้าย |

## 6. Trace และยังเปิดก่อน freeze

- Trace: [api-action-map.md](api-action-map.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §2/§4, [api-field-conventions.md](api-field-conventions.md), [api-trace-matrix.md](api-trace-matrix.md), [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md), ticket 21.
- ยังเปิด: ชื่อ route/method ต่อ action ทั้งหมด (action map ยังมีชื่อร่าง), unknown route/wrong method policy + เพิ่ม `METHOD_NOT_ALLOWED` ใน error catalog หรือไม่, versioning strategy (`/api` vs `/api/v1` vs `/api/v2` breaking), `ETag`/`If-Match` vs revision, bulk/field-selection future contract, query allowlist สุดท้ายต่อ endpoint, header names (`X-Request-Id`, CSRF, idempotency), trailing slash policy, permission for `OPTIONS`, provider/CDN behavior; media upload context path shorthand (`{board-detail}/{memory-draft}/{member-profile}/{capsule}`) และ blind restore `{soft-deletable-resource}` route catalog ต้อง freeze เป็น route จริงต่อชนิด — ดูรายการ/ข้อเสนอที่ [api-route-freeze-inventory.md](api-route-freeze-inventory.md) (RF-01–10).
- ไม่มี product decision ใหม่; ไม่ freeze route/field/mechanism/library; ไม่ resolve ticket 19; ไม่เริ่ม code.
