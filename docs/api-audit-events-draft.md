# Audit event catalog — ร่างสำหรับ ticket 19

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวบ **ข้อเสนอรายการ audit event** จาก ADR-0006/0007 และ contract ร่าง ([api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-capability-contract.md](api-capability-contract.md), [api-access-export-contract.md](api-access-export-contract.md)) เพื่อเตรียม freeze/implementation. **ชื่อ event/field ทั้งหมดเป็นข้อเสนอ**; รายการอาจยังไม่ครบ ต้อง freeze เทียบ ADR-0006/0007 และ Ops20; ไม่มี runtime test.

## 1. กติกากลาง (จาก ADR-0006/0007 ที่ยืนยันแล้ว)

- บันทึกเหตุการณ์สำคัญ: เปลี่ยน role/capability/สิทธิ์, เพิ่ม/ถอดสมาชิก, สร้าง/ลบกลุ่ม, publish/unpublish/delete เนื้อหา, export/delete Family, เปิด Capsule, invite/accept/revoke, quota/admin, blind restore, consent/hide ตามนโยบาย; **ไม่ log การอ่านเนื้อหาปกติทุกครั้ง** ใน v1 (ADR-0006)
- ผู้อ่าน: Platform Super Admin เห็นทั้งหมด; Family Owner เห็นเฉพาะ Family ตน (scope Family/Group ภายใน Family นั้น); ไม่มีสิทธิ์อ่าน audit ของ Family อื่น; target user/ผู้ที่ถูกกล่าวถึงไม่มีสิทธิ์อ่าน audit เป็นค่าเริ่มต้น
- ห้ามเก็บ body/ข้อความ Memories/Capsule/Profile, ไฟล์/media bytes, passphrase, activation/recovery/invite token, session id, signed URL/download token, secret ใน audit; fieldErrors/error message ต้อง redact
- `actorUserId` มาจาก session/server เท่านั้น; actor/system job ต้องแยก identity (system job actor = service identity + jobId); ไม่มี client spoof actor/role
- เก็บ retention 1 ปีตาม ADR-0007; immutable (ไม่แก้/ลบผ่าน API), purge ตาม Ops20; audit read ใช้ pagination/cursor ตรวจสิทธิ์ทุกหน้า; `Cache-Control: no-store`
- การเขียน audit ต้อง atomic กับ mutation หลัก (สำเร็จ/ปฏิเสธตามนโยบาย); audit ล้มเหลวไม่ทำให้ mutation สำเร็จเงียบโดยไม่มี trace (freeze กับ Ops20/architecture)

## 2. Envelope ร่วม (ข้อเสนอ)

`{ auditEventId, occurredAt, action, actorUserId, actorRoleSummary, familyId?, groupId?, targetType, targetId, outcome ("success"|"denied"|"failed"), reason?, requestId, changeSummary? }`

- `changeSummary` มีเฉพาะ field names/old-new แบบไม่ใช่เนื้อหา (เช่น role/ceiling/status/effect/revision) — ห้ามมี body/ข้อความ/URL/secret; ซ่อนรายละเอียดที่ผู้เรียกไม่มีสิทธิ์.
- `outcome` เป็นข้อเสนอ; ต้อง freeze ว่าจะบันทึกเฉพาะ success หรือ denied/failed ที่สำคัญ (เช่น export deny, blind restore fail) โดยไม่ทำให้ audit กลายเป็น enumeration channel.
- Capability override ใช้ record เฉพาะตาม [api-capability-contract.md](api-capability-contract.md) §5 (มี `action: "capability_override"`, previous/new effect, authorizationRevisionBefore/After).

## 3. Event catalog ร่าง (ชื่อ action เป็นข้อเสนอ)

| กลุ่ม | event action (ข้อเสนอ) | target/ข้อมูลขั้นต่ำ | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| Account/admin | `account_status_change`, `platform_role_change`, `invite_create`, `invite_redeem`, `invite_revoke`, `recovery_issue`, `recovery_redeem` | userId/invitationId, old/new status/role, actor SA/FO | ADR-0006/0009/0010/0012; ไม่เก็บ token/code/รหัส |
| Family/access | `family_create`, `family_delete`, `membership_add`, `membership_remove`, `role_change`, `family_owner_add`, `family_owner_remove`, `group_create`, `group_delete`, `group_owner_change`, `group_membership_change`, `capability_override`, `creation_grant_issue`, `creation_grant_revoke`, `creation_grant_use` | familyId/groupId/userId/MemberId, roles/effect/revision | ADR-0004–0006/0011/0013; Active User ≥1 Family guard events สำคัญ |
| Content lifecycle | `content_publish`, `content_unpublish`, `content_archive`, `content_delete`, `board_archive`, `board_unarchive` | memoryId/boardId/capsuleId? ตามชนิด, สถานะเดิม/ใหม่ | ADR-0006/0021/0024/0031; delete ถาวรถ้า audit ต้องไม่ทำให้คืนข้อมูลได้ |
| Capsule | `capsule_open` (per recipient สำเร็จ), `capsule_seal`, `capsule_cancel`, `capsule_delete`, `capsule_recipient_change`, `capsule_open_at_change` ตามนโยบาย | capsuleId/recipientUserId/status/openAt เดิม-ใหม่ | ADR-0006/0027–0029, Modules I; **ไม่เก็บ body/preview/URL**; opened record แยก domain state |
| Quota/storage | `quota_request`, `quota_request_cancel`, `quota_decision` (approve/reject), `quota_change`, `storage_cap_change` | feature, ceiling เดิม/ใหม่, requester/decider | ADR-0030; storage cap SA only |
| Media/consent | `media_hide`, `media_unhide`, `consent_withdraw`, `consent_hold` | mediaId/reason category, old/new state | ADR-0007/0033; ไม่เก็บไฟล์/ชื่อไฟล์ที่ผู้เรียกไม่มีสิทธิ์ |
| Export | `export_create`, `export_download`, `export_deny`, `export_expire`, `export_invalidate` | exportId, kind, outcome | ADR-0007/OPS-01, [api-access-export-contract.md](api-access-export-contract.md); ไม่เก็บ URL/ไฟล์ |
| Privacy/restore | `blind_restore`, `blind_restore_denied`, `restore_request`, `privacy_request` (ตาม flow ที่จะ freeze) | resourceType/resourceId/deletedAt/originalOwner/refCount/outcome | ADR-0007, OQ-09; response ต้องไม่มีเนื้อหา; flow/owner ยังเปิด Ops20 |

## 4. Trace/ตรวจรับ

- Trace: [api-action-contract.md](api-action-contract.md) (atomic/audit rows), [api-action-contract-modules.md](api-action-contract-modules.md), [api-capability-contract.md](api-capability-contract.md) §5/CAP-OV-10, [api-access-export-contract.md](api-access-export-contract.md) URL-EXP-09, [api-enums-fields-draft.md](api-enums-fields-draft.md) §7, [api-trace-matrix.md](api-trace-matrix.md), ticket 20/21; scenarios ที่เกี่ยวข้อง `API-C-10`, `FIELD-06`, `CAP-OV-10`, `URL-EXP-09`, `CLEAN-10/11` (Planned).
- ต้องพิสูจน์: audit atomic กับ mutation; no body/secret/URL; FO scope แยก Family; SA เห็นทั้งหมด; pagination cursor/สิทธิ์เปลี่ยน; retention 1 ปี/immutable/purge; event deny/failed ไม่รั่วการมีอยู่; system job actor แยก; cap audit no-op/replay ไม่ซ้ำ.
- ยังเปิดก่อน freeze: ชื่อ event/field/outcome สุดท้าย, รายการ event ครอบคลุม/ไม่ครอบคลุม, actorRoleSummary projection, changeSummary schema, การบันทึก denied/failed, retention/purge/immutable storage, audit viewer UI/filter, Ops20 ownership.
- **ไม่มี product decision ใหม่; ไม่ freeze event/field/schema/library; ไม่ resolve ticket 19; ไม่เริ่ม code.**
