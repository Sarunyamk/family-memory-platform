# Capability override contract — รายละเอียด OQ-02 (ร่าง)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้ขยาย [api-action-contract.md](api-action-contract.md) ข้อ 2 และ [api-action-contract-modules.md](api-action-contract-modules.md) ตามขอบเขต/ผู้มีอำนาจที่ผู้ใช้ยืนยัน 2026-12-22: capability override ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline; deny ไม่ตัดสิทธิ์พื้นฐาน/role-only/ไม่ข้าม privacy-time-ownership-consent-quota-last-owner; FO ตั้ง/ถอน allow/deny เฉพาะสมาชิกที่ไม่ใช่ FO และไม่เกินระดับ/scope; ระดับ FO/platform/Family Owner เป็นของ SA. **ผู้ใช้ยืนยัน D4-A 2026-12-22 ([ADR-0038](adr/0038-audit-tiers-and-capability-guard-boundaries.md)):** guard audit `CAP-OV-13/14` — capability allow/deny ไม่ตัด baseline/creator/object-owner/module ownership; `graph.manage`/`family_editor` ไม่ให้ blind restore (restore เป็น FO/SA ตาม scope หรือเจ้าของ/ผู้มีสิทธิ์เดิม). **ยังเป็นร่างก่อน freeze** ชื่อ enum/route/field/audit schema/UI flow/library ยังไม่เลือกและยังไม่มี runtime test.

## 1. Catalog semantics (enum ชื่อร่าง)

| Capability | Scope ที่อนุญาต | Actions ที่ให้ (ยังต้องผ่าน module guards) | ไม่ให้/ข้อห้าม |
| --- | --- | --- | --- |
| `graph.manage` | `family` | สร้าง/แก้/ลบ Member graph record; เพิ่ม/แก้/ลบ relationship; sibling order; generation override (การกู้คืน/blind restore **ไม่อยู่ใน capability นี้**: ต้องเป็น FO/SA ตาม ADR-0007/OQ-09 หรือเจ้าของ/ผู้มีสิทธิ์เดิมกู้คืนของตนตามสิทธิ์ปกติ) | ไม่รวมแก้ข้อมูล Profile fields (Owner/Custodian/Helper ตาม ADR-0016), ไม่แก้ role/บัญชี/ผู้ช่วยโปรไฟล์, ไม่ตั้ง tree root (ใช้ `tree.root.manage`), ไม่ข้าม graph invariants/root deletion guard, ไม่ให้สิทธิ์ blind restore/อ่านเนื้อหา private |
| `tree.root.manage` | `family` (ผังใหญ่) หรือ `group` (ผังสาขา) | ตั้ง/เปลี่ยน tree root ตาม scope | ไม่แก้ graph/relationships/สิทธิ์/สมาชิกกลุ่ม; Member ต้องอยู่ใน Family เดียวกัน; root replacement guard ก่อนลบ |
| `group.manage` | `family` (ทุกกลุ่ม) หรือ `group` (กลุ่มเดียว) | family: สร้าง/แก้/ลบกลุ่ม, assign GO, จัดการสมาชิก/role/metadata ทุกกลุ่ม; group: จัดการ metadata/สมาชิก/role/โอน GO ในกลุ่มนั้น | กลุ่มแบนใน Family เดียว; เพิ่มเฉพาะคนใน Family; GO 1 คน/กลุ่มต้องเป็น Member ที่ผูก User; ลบกลุ่มที่ถูกอ้างอิงไม่ได้; ไม่ข้าม membership ของ actor ในกลุ่มนั้น |
| `board.manage_all` | `family` | จัดการ metadata/ธีม/แผ่น/ทุกวัตถุ/lock/layer/archive/delete ของทุกบอร์ดใน Family โดยไม่ต้องเป็นผู้สร้าง | บอร์ด Family-wide ไม่มี private/group; เครดิตเดิมคงอยู่; archived/busy/lock/current rights/quota/storage/Undo/lifecycle guards คงเดิม; ไม่แก้ Media ต้นฉบับ; **ไม่ตัดสิทธิ์ creator/object owner ตาม ADR-0017/0018** — allow/deny ของ capability นี้มีผลเฉพาะเส้นทางจัดการข้ามบอร์ด/ทุกบอร์ด ไม่ลบหรือแทนที่ ownership/creator rights |
| `quota.manage` | `family` | ปรับเพดานจำนวน Board/Memories/Capsule ต่อ User; อนุมัติ/ปฏิเสธ/ปรับตรงคำขอโควตาใน Family | ไม่รวม media caps, GB/storage cap, paid/billing; scope Family รวมกลุ่มย่อย; ไม่เปลี่ยนสิทธิ์เนื้อหา/ผู้ชม/เวลา Capsule; audit |
| `export.family` | `family` | เริ่ม Family export ตาม ADR-0007 (ต้อง reauth ≤10 นาที) | กรองตามสิทธิ์ผู้ขอ; ไม่รวม private/body/ก่อนเวลา Capsule ของคนอื่น; download ตรวจสิทธิ์ทุกครั้ง; ไม่ให้สิทธิ์อ่านเนื้อหาเพิ่ม |
| `audit.read` | `family` | อ่าน audit log ของ Family (redacted) | ไม่มี body/secret/signed URL/รหัส; ไม่ให้สิทธิ์ดูเนื้อหา; retention 1 ปี/Ops20 |

**Role-only ไม่อยู่ใน catalog:** ตั้งค่า Family (ชื่อ/timezone), membership/invite/role Family, แต่งตั้ง/ถอน Family Owner, creation grant, GB/storage cap, platform role, privacy request handling/reviewer authority, แก้ Memories/Profile/Capsule ของคนอื่น/time/consent/privacy/ความเป็นเจ้าของไฟล์ และสิทธิ์เนื้อหา/Profile/Capsule ตามโมดูล. สิทธิ์พื้นฐานสมาชิก Family ทุกคน (ดู Member Profile/ผัง, สร้าง Board/Memories/Capsule ของตนเอง, แก้โปรไฟล์ตัวเองตาม ADR-0008/0016) ไม่อยู่ใน deny. ห้ามเพิ่ม capability นอก catalog โดยไม่มีข้อตกลงใหม่.

**Guard/ownership ที่ไม่ผ่าน capability (ตรวจตามโมดูลแยก):** ownership/creator rights ตาม ADR-0017/0018 (ผู้สร้างบอร์ด/เจ้าของวัตถุ), ADR-0016 (Profile Owner/Custodian/Helper), ADR-0022/0024 (Memories creator/FO), ADR-0027 (Capsule owner) และ media uploader/FO source guards ยังทำงานตามโมดูล; capability allow ไม่ได้ทำให้ข้ามและ deny ไม่ได้ถอดสิทธิ์เหล่านี้. Blind restore เป็นอำนาจตาม ADR-0007/OQ-09 (FO/SA หรือเจ้าของ/ผู้มีสิทธิ์เดิมตามสิทธิ์ปกติ) ไม่ใช่ผลของ `graph.manage` หรือ `family_editor` preset; การจำกัด creator-specific action ต้องอาศัยกฎ module/ownership แยกที่ยังไม่เปิดในรุ่นนี้ ห้ามใช้ capability deny อ้อม.

## 2. Role presets ↔ catalog

| Role | Catalog capabilities โดย preset | หมายเหตุ |
| --- | --- | --- |
| `platform_super_admin` | ไม่อยู่ใน Family catalog; ใช้ platform admin + ตั้ง/ถอน override ในทุก Family ตามกฎ | ไม่ได้สิทธิ์อ่าน private/body/Capsule ก่อนเวลาหรือแก้เนื้อหาจาก platform role |
| `family_owner` | `graph.manage`, `tree.root.manage` (family), `group.manage` (family), `board.manage_all`, `quota.manage`, `export.family`, `audit.read` ที่ scope family | ครอบคลุม group scope ผ่าน family scope; role-only powers คงเป็นอำนาจ role |
| `family_editor` | `graph.manage` (family) | ไม่ได้ `tree.root.manage`/`group.manage`/`board.manage_all`/`quota.manage`/`export.family`/`audit.read`; สิทธิ์เนื้อหา/Profile ใช้ module guards; `graph.manage` ไม่ให้ blind restore |
| `group_owner` | `group.manage` (group), `tree.root.manage` (group) | ไม่ได้ family-scope capability; ไม่ได้แก้ graph ระดับ Family/profile/role นอกกลุ่ม |
| `group_editor` | ไม่มีใน catalog | สิทธิ์เนื้อหาตาม module guards เดิม |
| `family_viewer` / `group_viewer` | ไม่มีใน catalog | baseline/self exceptions ตามเดิม |

- Role preset เป็น mapping ที่ใช้ร่วมกับ override; capability enum/role mapping ต้อง freeze ก่อน implementation; Role `family_editor`/`group_editor` ที่ยังมีข้อความ role table เก่าให้ยึด module rules ปัจจุบัน (Memories creator/FO, Boards member/creator/Owner, Media, Capsule) ไม่ตีความว่าได้สิทธิ์แก้เนื้อหาผู้อื่นจาก role นี้โดยอัตโนมัติ

## 3. Evaluation, inheritance และ precedence

1. ตรวจ session/account Active + Family membership/current status; ตรวจ visibility/ownership/time/consent/module guards ตาม action
2. คำนวณ `effectiveCapabilities = rolePresets(user, scope) + allowOverrides − denyOverrides` เฉพาะ catalog
   - `scope=family` allow ครอบคลุมทุกกลุ่มใน Family; `scope=family` deny บล็อกทุกกลุ่มและ group-scope allow override ไม่ได้
   - `scope=group` allow/deny มีผลเฉพาะ `groupId` นั้น; actor ต้องมี membership/role ใน scope; deny ที่ group บล็อกเฉพาะกลุ่มนั้น
   - deny ชนะ role preset/allow ของ capability เดียวกัน; deny capability หนึ่งไม่กระทบ capability อื่น/role/ownership/credit
3. Module action ที่ต้องใช้ capability ถ้า deny/ไม่ถือ → 403 `ACTION_FORBIDDEN` ตามข้อความที่เปิดเผยได้; ถ้า actor อ่าน resource ไม่ได้ → 404 `NOT_FOUND_OR_NO_ACCESS` ตาม ADR-0006 (ไม่เผยการมีอยู่)
4. Allow ไม่ให้สิทธิ์อ่าน/แก้ module content ที่อยู่นอก catalog และไม่ข้าม privacy/time/consent/quota/last-owner/last-SA safeguards; role-only powers ยังตรวจจาก role/scope ปกติ; ownership/creator/module guards ตาม §1 ยังตรวจแยกและไม่ถูก deny ตัดทิ้ง
5. Override คงอยู่จนถอน; role เปลี่ยนไม่ล้าง override; ผู้ใช้พ้น membership ของ Family → ลบ override ของ Family นั้นพร้อม audit (กันสิทธิ์ค้างเมื่อกลับเข้าใหม่); ไม่มี auto-expire
6. การเปลี่ยน override/role/ถอด membership มีผลทันทีกับ API/realtime; bump `Family.authorizationRevision`; realtime rooms re-evaluate สิทธิ์/คำสั่งถัดไป; in-flight command ตรวจ authorization ปัจจุบัน

## 4. API endpoints และ validation (ร่าง)

| Endpoint | Request → response | Validation/guards | Error/atomicity/idempotency |
| --- | --- | --- | --- |
| `GET /api/families/{familyId}/capability-overrides?userId=&cursor=&limit=` | → list overrides (`overrideId`, `capability`, `scope`, `groupId?`, `effect`, `updatedAt`, `updatedBy` summary) + cursor | FO (Family scope; target non-FO? อ่าน override ของ FO ได้หรือไม่ต้อง freeze; ข้อเสนอ FO เห็นเฉพาะ non-FO, SA เห็นทั้งหมด), SA; actor active; ไม่คืน override ของ Family อื่น | 401/403/404; 422 filter/cursor; no-store |
| `PUT /api/families/{familyId}/capability-overrides/{userId}` | `{ capability, scope: "family" หรือ "group", groupId?, effect: "allow" หรือ "deny", expectedAuthorizationRevision, reason? }` → `{ override: { overrideId, ... }, authorizationRevision }` | ต้องเป็น catalog enum; scope/groupId ตรง (group ต้องมี groupId และ User เป็นสมาชิกกลุ่มนั้น; family ห้ามส่ง groupId); target มี membership ใน Family; FO ตั้ง/ถอนเฉพาะ target ที่ไม่ใช่ FO และไม่เกินระดับ/scope; SA ตั้ง/ถอนได้ทุก target รวม FO; admin action ต้อง reauth ≤10 นาที; ห้ามแก้ platform role/capability; reason optional plain text | expected `Family.authorizationRevision`; atomic validate+upsert+audit old/new+bump; conflict 409 `REVISION_CONFLICT`; 403 `ACTION_FORBIDDEN`/`REAUTH_REQUIRED`; 404 generic target/no access; 422 validation; **K2 + Idempotency-Key required**; replay ตามสิทธิ์ปัจจุบัน |
| `DELETE /api/families/{familyId}/capability-overrides/{overrideId}` | body `{ expectedAuthorizationRevision, reason? }` → `{ removed: true, authorizationRevision }` | `overrideId` ต้องเป็นของ Family/route นี้; target membership/rights ตรวจจาก override record; authority เดียวกับ PUT (FO เฉพาะ target non-FO; SA ทุก target); **ไม่ส่ง mutation parameters ผ่าน query** ตาม [api-routing-conventions.md](api-routing-conventions.md) §4; override ไม่มีจริง/ต่าง Family → 404 generic | expected revision; atomic delete+audit old/new+bump; 409 conflict; 403/404; **K2 + Idempotency-Key**; replay ไม่ลบซ้ำ; absent/already-deleted semantics ต้อง freeze (404 generic vs idempotent 204) |
| `GET /api/families/{familyId}` context | คืน effective capabilities ของ actor (สรุป) + `authorizationRevision` | ทุก active member; คืนเฉพาะของตน; ไม่คืน mapping ของคนอื่น | อ่าน current; 401/403/404 |

- Route names/HTTP method/body/response fields ยังเป็นร่าง; ห้าม freeze จากเอกสารนี้. `reason` ถ้าเก็บต้องไม่เปิดเผยต่อผู้ไม่มีสิทธิ์และไม่เก็บ secret; audit ต้องเก็บ reason ตามนโยบาย retention 1 ปี. PUT/DELETE ใช้ `overrideId` path + body `expectedAuthorizationRevision` (ไม่ส่ง mutation ผ่าน query); overrideId/enum/field ต้อง freeze.
- `expectedAuthorizationRevision` mismatch → 409 `REVISION_CONFLICT` พร้อม latest revision (ไม่คืน override ของคนอื่นถ้า actor ไม่มีสิทธิ์); concurrent PUT/DELETE/role change ใช้ transaction เดียวกัน.
- สิทธิ์การอ่าน override: FO ควรเห็น non-FO เท่าที่จำเป็นต่อการบริหาร; SA เห็นทั้งหมด; target User เห็น effective capabilities ของตนผ่าน `/api/families/{familyId}`; รายละเอียด projection ต้อง freeze กับ UI/QA.

## 5. Audit record (ข้อเสนอ — ใช้ generic audit envelope + extension)

`{ ...auditEnvelopeFields, action: "capability_override", familyId, groupId?, targetType: "user", targetId: targetUserId, changeSummary: { capability, scope, groupId?, previousEffect: "allow"|"deny"|null, newEffect: "allow"|"deny"|null, authorizationRevisionBefore, authorizationRevisionAfter } }`

โดย `auditEnvelopeFields = { auditEventId, occurredAt, actorUserId, actorRoleSummary, outcome: "success"|"denied"|"failed", reason?, requestId }` ตาม [api-audit-events-draft.md](api-audit-events-draft.md) §2 (ชื่อ field เป็นข้อเสนอ; `action` เดียวครอบ PUT/DELETE/no-op โดยดู previous/new effect — ต้อง freeze enum สุดท้าย)

- ทุก PUT/DELETE (รวม no-op ที่สำเร็จ) บันทึก audit; replay key เดิม/idempotent replay **ไม่ bump/ไม่ audit ซ้ำ**; ไม่มี body/เนื้อหา/ไฟล์/secret; เก็บ 1 ปีตาม ADR-0007; FO อ่าน audit ของ Family ตน, SA ทั้งหมด; retention/immutable/log access ตาม Ops20; การบันทึก denied/failed ตาม D3 policy.
- การลบ override อัตโนมัติเมื่อพ้น membership ต้องบันทึก audit เหตุผล `membership_removed` และไม่คืนสิทธิ์เมื่อ reinvite.

## 6. Test scenarios (Planned; ยังไม่รัน)

| ID | Scenario/expected |
| --- | --- |
| CAP-OV-01 | FO ตั้ง allow `graph.manage` ให้ non-FO → user สร้าง relationship ได้ผ่าน guards; role/ความเป็นเจ้าของ/credit ไม่เปลี่ยน; ผู้ใช้ family อื่นไม่เห็น/ใช้ไม่ได้ |
| CAP-OV-02 | FO ตั้ง deny `graph.manage` ให้ non-FO ที่มี role Family Editor → สร้าง relationship ไม่ได้ (403); baseline ดู Member/ผัง/สร้าง Board/Memories/Capsule/แก้โปรไฟล์ตนเองยังทำได้ |
| CAP-OV-03 | FO ตั้ง/ถอน deny บน target ที่เป็น Family Owner → ปฏิเสธ 403; SA ตั้ง/ถอนได้พร้อม audit; last-owner/last-SA guards ไม่ถูกข้าม |
| CAP-OV-04 | ผู้ถือ capability `board.manage_all` แก้/ย้าย/ลบวัตถุคนอื่น/จัดแผ่น/archive/delete ได้ตาม guards; lock/busy/archived/current rights/quota/credit/Undo ยังบังคับ |
| CAP-OV-05 | `group.manage` family scope จัดการทุกกลุ่มได้; group scope จัดการเฉพาะกลุ่มนั้น; กลุ่มอื่น/ต่าง Family ปฏิเสธ; ลบกลุ่มที่มี refs ถูกบล็อกพร้อม reference ที่ผู้เรียกมีสิทธิ์เห็น |
| CAP-OV-06 | `quota.manage` ปรับจำนวน Board/Memories/Capsule ราย User/อนุมัติคำขอได้แต่แตะ media cap/GB/storage cap/paid plan ไม่ได้; ไม่เปลี่ยน audience/time/role |
| CAP-OV-07 | `export.family` เรียก export ได้แต่ได้เฉพาะเนื้อหาที่ผู้ขอมีสิทธิ์เห็น; `audit.read` อ่าน audit ได้แต่ไม่มี body/secret; ไม่ให้สิทธิ์อ่าน private/content เพิ่ม |
| CAP-OV-08 | inheritance: family allow ครอบคลุม group; family deny ชนะ group allow; group deny เฉพาะกลุ่ม; ถอน override คืนสิทธิ์ตาม role/allow; role change ไม่ล้าง override |
| CAP-OV-09 | concurrent PUT/DELETE + role change/leave membership: expectedAuthorizationRevision mismatch → 409; leave membership ลบ override ของ Family นั้นพร้อม audit; rejoin ไม่ได้สิทธิ์เดิมค้าง |
| CAP-OV-10 | FO พยายาม grant/deny capability นอก catalog/ให้ FO target/ให้ platform capability/แก้ role-only → 403/422; actor/route ปลอม/target ข้าม Family → 404/403 ไม่เปิดข้อมูล; slot audit ไม่มี body/secret |
| CAP-OV-11 | effect ทันที: deny/allow/ถอน role/พ้น membership ระหว่าง API/realtime session → คำสั่งถัดไป/room ถูกประเมินใหม่; in-flight command เก่าที่ไม่ผ่าน authorization ถูกปฏิเสธ; ไม่มี cached capability เก่าต่อ |
| CAP-OV-12 | idempotency K2: retry PUT/DELETE key เดิม → ผลเดิมไม่ bump/audit ซ้ำ; key เดิม payload ต่าง → 409; replay หลัง actor ถูกถอนสิทธิ์ → 403/404 ไม่คืนข้อมูล |
| CAP-OV-13 | deny `board.manage_all`/`graph.manage` ไม่ตัดสิทธิ์พื้นฐาน (ดู Profile/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเอง) และไม่ตัด creator/object-owner/module ownership rights (ผู้สร้างบอร์ดจัดการบอร์ดตน/สมาชิกแก้เนื้อหาตนเอง); allow ไม่ข้าม ownership/module guards; ต้อง freeze ว่า deny ใดถูกออกแบบให้จำกัด ownership ได้หรือไม่ (ข้อเสนอ: ไม่ได้) |
| CAP-OV-14 | `graph.manage`/`family_editor` holder ทำ blind restore ของ private ไม่ได้ (403/404 ตามกรณี); FO/SA ตาม scope restore ได้; เจ้าของ/ผู้มีสิทธิ์เดิม restore ของตนตามสิทธิ์ปกติ; root/relationship invariant ยังบังคับ; ไม่คืน visibility/owner เกินเดิม |

- Trace: [api-action-contract.md](api-action-contract.md) §2, [api-trace-matrix.md](api-trace-matrix.md) (API-C-02/04), ticket 21 และ OQ-02. ต้องเพิ่ม test IDs/implementation tickets หลัง freeze; ทั้งหมดเป็น Planned ไม่มี runtime/security evidence.

## 7. ยังเปิดก่อน freeze

- Exact enum/route/request-response field names, role-preset mapping audit, **guard interaction ยืนยันแล้วหรือยัง**: `graph.manage`/`family_editor` กับ blind restore และ deny `board.manage_all`/`graph.manage` กับ creator/object-owner/module ownership rights (ดู CAP-OV-13/14), override projection (FO เห็น non-FO เท่าไหน), `DELETE` absent override behavior, audit schema/immutability/retention job, UI สำหรับจัดการ override, rate-limit/CSRF ของ endpoint นี้, tests/perf/free-tier proof.
- Audit role presets เทียบ [permissions.md](permissions.md) 2026-12-22: FO/Editor/Group Owner/Group Editor/Viewer mapping สอดคล้องกับตาราง role เดิม; ข้อความ role table เก่าที่ขัด module rules (เช่น Memories creator/FO) ยังใช้ module guards ตามหมายเหตุ §2; ownership/restore guard ที่ระบุใน §1 เป็นข้อเสนอ freeze ไม่ใช่ product decision ใหม่.
- ไม่มีผลต่อ OQ-04/07/08/09/11/12/13 หรือ break-glass; ไม่ resolve ticket 19 และไม่เริ่ม code/library.
