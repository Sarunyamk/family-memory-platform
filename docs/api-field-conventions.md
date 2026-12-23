# Field, ID, revision และ validation conventions — ร่าง (ticket 19)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวม convention ระดับ field ที่ใช้ร่วมทุก action ต่อจาก [api-action-contract.md](api-action-contract.md) หมวด 1 และ [api-action-contract-modules.md](api-action-contract-modules.md) เพื่อปิดช่องว่าง “field/schema/IDs/revisions/date precision/unknown fields/partial update/projection”. **สถานะ 2026-12-22: v1 freeze candidate (technical, agent-decided) — ผู้ใช้ sign-off D5a–d + schema S1:** UUIDv4 opaque ID, Instant RFC3339 UTC ms, `Idempotency-Key` header เท่านั้น, paging 20/100, body 64 KiB/1 MiB, decimal MB/GB + bytes integer, ปี พ.ศ. บน wire, NFC substring search; **ชื่อ field/ค่า enum ตาม [api-enums-fields-draft.md](api-enums-fields-draft.md) เป็น v1 candidate; string limits/error enum/proof ยังต้องปิด และไม่มี runtime test.**

## 1. JSON และ identifier

| เรื่อง | ข้อเสนอ |
| --- | --- |
| Media type/encoding | JSON UTF-8 (`application/json`) สำหรับ endpoint ปกติ; upload/media ใช้ flow แยก; ไม่มี form/query แทน mutation; unknown/invalid content-type → 415/400 ตาม error catalog |
| ชื่อ field | `camelCase` ฝั่ง JSON; ชื่อ route path เป็น `kebab-case`/plural ตาม map ร่าง; ชื่อคอลัมน์/ตารางภายในไม่ผูกกับ wire |
| Enum บน wire | ค่า domain enum เป็น lowercase string (เช่น `"family"`, `"group"`, `"allow"`, `"deny"`, `"draft"`, `"sealed"`) แบบ snake/camel เดียวกันทั้งระบบ; error code เป็น `UPPER_SNAKE`; รายการค่าจริงต่อ field ต้อง freeze ก่อน implementation |
| ID | opaque string UUID v4 (schema S1 2026-12-22) เท่านั้น; ห้าม client เดา/แกะ/สร้างเอง; server ตรวจ existence + scope + สิทธิ์ทุกครั้ง; ID ของ entity ต่างชนิด/ต่าง Family ใช้แทนกันไม่ได้; ห้ามใช้ username/ชื่อเล่น/ปีเป็น ID |
| Composite/lineage | ไม่มี public composite key ที่เปิดความสัมพันธ์/ตัวเลขภายใน; relation อ้างด้วย ID ของ entity ปลายทางและตรวจว่าอยู่ Family/scope เดียวกัน |
| Booleans/numbers | JSON boolean จริง (`true`/`false`) ไม่รับ `"true"`; จำนวนเต็มใช้ JSON integer ไม่มี string/ทศนิยมปน; bytes/จำนวน/ปี/ขนาดเป็น integer; ห้าม NaN/Infinity/leading zero แบบ string |
| Null/omitted | ในการเขียน: **omit** = ไม่แก้ field เดิม; `null` = ล้างค่าได้เฉพาะ field ที่ประกาศ nullable เท่านั้น; field ที่ไม่ nullable ส่ง `null` → 422; ในการอ่าน: field ที่ไม่มีสิทธิ์ **omit** ออกจาก projection (ไม่ใช้ `null` บอกใบ้ว่ามี field ซ่อน) |
| Unknown fields | mutation payload ที่มี field ไม่รู้จัก/ไม่ใช่ allowlist ของ action → 422 `VALIDATION_FAILED` (ไม่ mass-assign); client ฝั่งอ่านต้อง ignore field ใหม่ที่ไม่รู้จัก (forward-compatible); response ไม่ส่ง internal/DB field |
| Partial update | PATCH ต่อ action มี allowlist ชัดเจน (ดูตาราง action); ห้าม patch อ้อม field ที่มี action เฉพาะ เช่น status/owner/role/audience/consent/openAt/creator credit; ส่ง field เดียวกันซ้ำ/ขัดกันเอง → 422 |
| Plain text | ข้อความจาก client เป็น plain text; ไม่ตีความเป็น HTML/script/markdown โดย server; UI escape ตามบริบท; ปฏิเสธ/ไม่เก็บ control character ที่ไม่เหมาะสมตาม field (รอ freeze รายการ); passphrase ไม่ trim; ข้อความทั่วไปจะ trim หรือไม่ให้ freeze ต่อ field |
| String limits | ต้องมี max length ต่อ field (ชื่อ/คำอธิบาย/ข้อความ Memories/Capsule/ชื่อเล่น/เหตุผล ฯลฯ) — ตัวเลขยังเปิดให้ freeze กับ QA/UX; เกิน → 422 ไม่ตัดเงียบ; NFC ใช้กับ passphrase ตาม authentication; ข้อความไทย/search ใช้ normalization/collation ที่จะ freeze |
| Secrets/logs | passphrase, activation code, recovery code, invite token, session id, signed URL, export download token ไม่อยู่ใน response ที่ไม่จำเป็น/log/audit/error/analytics; คืน secret เฉพาะครั้งที่ออก; `requestId` เป็น opaque trace id |

## 2. เวลา วันที่ และหน่วย

| เรื่อง | ข้อเสนอ/สถานะ |
| --- | --- |
| Instant (ระบบ) | เก็บ/ส่งเป็น ISO-8601/RFC3339 UTC (`...Z`) string (ms, D5a/S1 2026-12-22); server clock เป็น authority สำหรับ due/expiry/rate/time gates; client time ใช้แสดงผลเท่านั้น |
| Business timezone | Family เก็บ IANA timezone; OD round/การแสดงวัน-เดือน/ life book display ใช้ Family timezone; การเปลี่ยน timezone ไม่เปลี่ยน Instant เดิม (Capsule `openAt` ไม่เลื่อน) และไม่เปลี่ยนค่า Event Date ที่เก็บแยก |
| EventDate | object `{ precision: "unknown" \| "year" \| "month" \| "day", year?: int, month?: int, day?: int }`; precision กำหนด component ที่ต้องมี: year = year; month = year+month; day = year+month+day; unknown ไม่มี fabricated component; ตรวจเดือน 1–12/วันตามเดือนจริง (leap year); **D5c 2026-12-22: year เก็บ/ส่งเป็น พ.ศ. ตามที่กรอก (ไม่แปลงเป็น ค.ศ.)**; ชื่อ field/serialization สุดท้าย freeze กับ API; ห้ามเติมเดือน/วัน/วันที่ upload แทน |
| วันเกิด/เสียชีวิต | เก็บเป็นปี (พ.ศ.) หรือ `birthYearUnknown` ตาม Member contract; ไม่มี full birth/death date; `photoDate` ของ Media แยกจาก Memories Event Date และไม่เปลี่ยน Event Date/ลำดับ Life Book |
| Clip/Media | concrete caps ที่ยืนยันแล้ว: image input ≤20MB, main ≤2048px/≤2MB, clip ≤100MB และ ≤10 นาที (ต้องผ่านทั้งคู่); **D5b 2026-12-22:** เก็บ bytes integer จริง; แสดง MB/GB แบบ decimal (1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes); การปัดเศษ/เพดาน GB/OQ-11 ยังเปิด; duration เก็บเป็น integer วินาที (ข้อเสนอหน่วย freeze) |
| TTL/expiry | ทุก `expiresAt` ต้องเป็น instant เดียวกันที่ server ใช้ตัดสิน; server ตรวจ expiry ซ้ำทุกครั้ง ไม่เชื่อ `expiresAt` จาก client; ค่า TTL ดู [api-parameter-register.md](api-parameter-register.md) |
| Date sorting | comparator ใช้เฉพาะ component ที่รู้ + tie-breaker (`id`) ตาม cross-cutting §3.2; ห้าม sort ด้วยวันที่ upload แทน Event Date |

## 3. Revision units รวม (ชื่อเป็นข้อเสนอ)

| หน่วย | ครอบคลุม | เอกสาร |
| --- | --- | --- |
| `User.accountRevision` | status/platform role | Foundation §1.3 |
| `Family.settingsRevision` | ชื่อ/timezone/ตั้งค่า Family | Foundation §1.3 |
| `Family.authorizationRevision` | membership/roles/owner/group membership+role/creation grant/capability override | Foundation/Modules/Capability |
| `Family.treeRevision` | Member create/delete/restore, relationship CRUD/restore, sibling order, generation override, tree root | Foundation §1.3 |
| `Group.revision` | name/description/owner/membership | Foundation §1.3 |
| `Member.profileRevision` | profile fields + portrait/cardImage refs | Foundation §1.3 |
| `Member.custodyRevision` | owner/helper/custodian binding และการยืนยัน helper | Foundation §1.3 |
| `UserQuota.revision` | เพดานจำนวนต่อ User/Family/feature | Foundation §1.3 |
| `QuotaRequest.revision` | state ของคำขอโควตา | Foundation §1.3 |
| `Family.storage.revision` | storage cap (ค่าจริง/OQ-11 ยังเปิด) | Foundation §1.3 |
| `Board.revision` | metadata/theme/archive/delete | Modules §1 |
| `Board.spaceRevision` | ตำแหน่ง/ขนาดแผ่นบนพื้นที่รวม | Modules §1 |
| `BoardObject.revision` | เนื้อหา/transform/crop/style/lock/layer | Modules §1 |
| `Memory.draftRevision` | working draft/metadata/scenes/tags/audience | Modules §1 |
| `Memory.publishedRevision` | ฉบับเผยแพร่ที่ผู้ชมเห็น | Modules §1 |
| `Memory.statusRevision` | publish/unpublish/archive/delete state | Modules §1 |
| `Media.revision` | source metadata + hidden/consent-hold state | Modules §1 |
| `PrivacyRequest.revision` | state/assignedRole/outcome ของ privacy request | [api-privacy-request-flow.md](api-privacy-request-flow.md) §3–4 (`expectedRequestRevision`) |
| `Capsule.revision` | title/content/recipients/openAt/status | Modules §1 (`sealedRevision` ใน mechanism ร่างเป็น internal snapshot concept ต้องตั้งชื่อแยกไม่ปนกับ client `Capsule.revision` ตอน freeze) |

- `Reaction`/`Like`/`OnThisDayDismissal` ไม่มี revision: ใช้ unique key/state (natural idempotency) ตาม Modules.
- ชื่อ request field ที่ส่งมาเป็น precondition เป็นข้อเสนอ `expected<Unit>` (เช่น `expectedDraftRevision`, `expectedRevision` เมื่อ action มีหน่วยเดียว); response ส่ง revision ล่าสุดเมื่อ actor มีสิทธิ์อ่าน; conflict → 409 `REVISION_CONFLICT` + latest projection เฉพาะที่อ่านได้ (ถ้าไม่มีสิทธิ์อ่าน → 404 ไม่มี latest)
- Revision ไม่ใช่ authorization/idempotency/time gate; ทุกคำสั่งตรวจทั้งสี่แยกกัน; revision bump atomic กับ state change/audit ใน transaction เดียวกัน (รายละเอียดต่อ action)

## 4. Envelope, Paging, Idempotency fields

- Success: `{ "ok": true, "data": <object|array>, "requestId": "..." }`; list ใช้ `{ ok: true, data: [...], pageInfo: { nextCursor: string|null, hasMore?: bool }, requestId }` ตาม Foundation §1.1 (ชื่อ field เป็นข้อเสนอ).
- Error: `{ "ok": false, "error": { "code": "UPPER_SNAKE", "message": "...", "fieldErrors"?: [{ "field": "path", "code": "..." }], "retryable"?: bool, "retryAfterSeconds"?: int }, "requestId": "..." }` — `fieldErrors` ไม่มีค่าที่ผู้ใช้ส่ง/ข้อมูลที่ไม่มีสิทธิ์; ข้อความ 403/404 ตาม ADR-0006.
- Idempotency: header `Idempotency-Key` เท่านั้น (D5a 2026-12-22) + fingerprint actor/action/context/payload; replay minimal result; `K0`–`K3` และ TTL ตาม cross-cutting §1/parameter register (K1 24 ชม./K2 7 วัน accepted baseline); **ไม่ใส่ `idempotencyKey` ซ้ำใน body** — action rows เดิมถูก clean แล้ว.
- Pagination: cursor opaque, ผูก actor/scope/filter/sort/round; `limit` default 20/max 100 (D5a 2026-12-22); `pageInfo.hasMore` ยังเป็นข้อเสนอชื่อ field; ไม่มี total count เว้นแต่ผู้เรียกมีสิทธิ์เห็นจำนวนนั้น; ก่อนส่งทุกหน้าตรวจสิทธิ์ปัจจุบัน.
- Query params ที่ยอมรับเป็น allowlist ต่อ endpoint; unknown/ไม่ถูกต้อง → 422 (ไม่ silent ignore); filter/sort/cursor validation ต้องไม่ leak แถวที่มองไม่เห็น.

## 5. Projection และ error precedence (ข้อเสนอ)

- ทุก response ใช้ **server-side projection** ตาม actor/action/สถานะปัจจุบัน; client ไม่มี `fields=` ที่ข้ามการตรวจสิทธิ์; field ที่ซ่อน omit; ถ้าอ่าน resource ไม่ได้เลย → 404 ข้อความรวม ไม่คืน metadata/fieldErrors ที่บอกการมีอยู่.
- Blind restore (OQ-09) คืนเฉพาะ metadata ที่ไม่ใช่เนื้อหา; Capsule ก่อนเวลา/Family ถูกลบไม่คืน body/preview/URL; Family export/User export กรองตามสิทธิ์; audit/log redact.
- ลำดับตรวจที่เสนอ (ไม่เปิดเผย existence): (1) session/auth 401 (2) request รูปแบบ/key/route 400 (3) อ่าน target/scope ได้หรือไม่ → 404 (4) action/reauth → 403 (5) validation/field → 422 (6) state/revision/idempotency conflict → 409 (7) ข้อจำกัดระบบ/provider ชั่วคราว → 429/5xx ตามสาเหตุ — ต้องทดสอบว่า validation/fieldErrors ไม่เปิดชื่อ/สถานะของ target ที่ผู้เรียกอ่านไม่ได้.
- Error ต้องไม่คืน stack trace, SQL/DB error, internal ID, path/provider detail หรือ rejected payload เต็ม; `retryable`/`retryAfterSeconds` ใช้เมื่อทราบ; client ไม่ auto-retry destructive/unknown result โดยไม่ตรวจสถานะ/command identity.

## 6. Field-level scenarios (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | Scenario/expected |
| --- | --- |
| FIELD-01 | ID ปลอม/ข้ามชนิด/ข้าม Family/ใช้ ID ผู้อื่น → 404/403 generic ไม่เปิด existence; opaque ID ไม่ถูกตีความ/เดาจาก client; response ไม่มี internal key |
| FIELD-02 | Unknown field/partial update: field นอก allowlist/ส่ง owner-role-status-ผ่าน PATCH ธรรมดา/unknown query → 422 ไม่ mass-assign; omit vs null ทำงานตาม contract; response อ่าน ignore field ใหม่ได้ |
| FIELD-03 | ตัวเลข/บูล/วันที่ผิดรูป: numeric string, NaN/Infinity, `"true"`, null ใน non-nullable, วันที่ไม่มีจริง/29 ก.พ. ปีอธิกสุรทิน, EventDate precision ไม่ตรง component, ปีย้อนอนาคตตามกฎ Capsule → 422 ไม่เดาค่า/ไม่เติมเดือนวัน |
| FIELD-04 | Instant/timezone: server time ตัดสิน due/expiry; เปลี่ยน Family timezone ไม่เลื่อน `openAt`/Instant; OD round ใช้ timezone; `expiresAt` เก่า/Client time ผิดไม่ข้าม time gate; sort Life Book ใช้ EventDate precision + tie-breaker ไม่ใช้ upload date |
| FIELD-05 | Revision/Idempotency contract: `expected<Unit>` ผิด → 409 latest เฉพาะผู้มีสิทธิ์อ่าน; `expectedRevision` ไม่แทน authorization; header key เดิม/payload ต่าง/in-flight ทำงานตาม cross-cutting; body ไม่มี key ซ้ำสองที่จนกำกวม |
| FIELD-06 | Projection/error precedence: ผู้ไม่มีสิทธิ์อ่าน target ได้ 404 ก่อนเผย fieldErrors/validation; error envelope ไม่มี secret/stack/internal; fieldErrors ไม่มีค่าที่ส่ง/ข้อมูลซ่อน; blind restore/Capsule/export projection ไม่มี field เนื้อหา/ชื่อ/preview/URL |

## 7. ยังเปิดก่อน final freeze/proof

- v1 freeze candidate ของชื่อ field/enum/precision/units/search/serialization อยู่ใน [api-enums-fields-draft.md](api-enums-fields-draft.md) (agent-decided 2026-12-22) — ต้อง sync กับ schema/implementation และผ่าน proof; ที่ยังเปิด: string max length ต่อ field, query length limit, cursor expiry/`pageInfo` representation, duration หน่วย/timeout realtime, TTL/rate numbers, error precedence edge cases; Ops20/QA21 proof ยังไม่มี.
- Trace: [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-cross-cutting-contract.md](api-cross-cutting-contract.md), [api-routing-conventions.md](api-routing-conventions.md), [api-enums-fields-draft.md](api-enums-fields-draft.md), [api-audit-events-draft.md](api-audit-events-draft.md), [api-parameter-register.md](api-parameter-register.md), [api-trace-matrix.md](api-trace-matrix.md), ticket 21.
- **ไม่มี product decision ใหม่; D5a–d sign-off + v1 freeze candidate 2026-12-22; mechanism/proof ยังไม่ final freeze; ไม่ resolve ticket 19; ไม่เริ่ม code.**
