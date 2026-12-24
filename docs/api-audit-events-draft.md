# Audit event catalog — ร่างสำหรับ ticket 19

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวบ **รายการ audit event ที่ ADR กำหนด และข้อเสนอเพิ่ม** จาก [ADR-0006](adr/0006-authorization-permission-matrix-and-audit.md)/[ADR-0007](adr/0007-privacy-consent-retention-export-deletion.md) และ contract ร่าง ([api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-capability-contract.md](api-capability-contract.md), [api-access-export-contract.md](api-access-export-contract.md)) เพื่อเตรียม freeze/implementation. **ผู้ใช้ยืนยัน D3 2026-12-22 ([ADR-0038](adr/0038-audit-tiers-and-capability-guard-boundaries.md)):** เก็บ Tier 1 + Tier 2 ครบ; Tier 3 เฉพาะ `export_deny` และ `blind_restore_denied`; denied/failed บันทึกเฉพาะกรณี security/privacy-sensitive ไม่เก็บ failed validation ทั่วไป; audit retention 1 ปี/FO Family only/SA all/no body-secret-URL. **v1 freeze candidate 2026-12-22 (agent-decided):** ชื่อ event/field/outcome/action ตามเอกสารนี้ (Tier 1+2 catalog ตาม ADR-0038); **ที่ยังเปิด:** Ops20 immutable storage/purge/retention, audit viewer UI/filter, proof; ไม่มี runtime test.

## 1. กติกาที่ยืนยันแล้วจาก ADR

- **ADR-0006:** บันทึกเหตุการณ์สำคัญ — เปลี่ยน role/permission, เพิ่ม/ถอดสมาชิก, สร้าง/ลบกลุ่ม, เปลี่ยน allowlist (ตาม feature ที่มีจริง — รุ่นนี้ Board ไม่มี private/group และ Memories ไม่มี private/allowlist ตาม ADR-0017/0024 จึงไม่มี allowlist surface ในรุ่นแรก), publish/unpublish/delete เนื้อหา, export/delete Family, เปิด Capsule, invite/accept/revoke; **ไม่ log การอ่านเนื้อหาปกติทุกครั้ง** ใน v1
- **ADR-0007:** export ทุกครั้งมี audit; blind restore บันทึก audit ทุกครั้ง; คำขอ privacy/consent ถูกบันทึกและมี audit; audit retention **1 ปี**
- **ผู้อ่าน:** Platform Super Admin เห็นทั้งหมด; Family Owner เห็นเฉพาะ Family ตน (scope Family/Group ภายใน Family นั้น); ไม่มีสิทธิ์อ่าน audit ของ Family อื่น; การมี audit ไม่ให้สิทธิ์อ่าน body/content/secret (ไม่มี break-glass ในแอปรุ่นแรก)
- **ห้ามเก็บ:** body/ข้อความ Memories/Capsule/Profile, ไฟล์/media bytes, passphrase, activation/recovery/invite token, session id, signed URL/download token, secret, rejected payload เต็ม
- **actor:** มาจาก session/server เท่านั้น; system job/internal job ต้องใช้ service identity + jobId แยกจาก User (ข้อเสนอเชิงกลไก)

## 1.1 ข้อเสนอเชิงเทคนิค (ยังไม่ freeze)

- immutable/append-only audit store (ไม่แก้/ลบผ่าน API), purge ตาม retention 1 ปีผ่าน internal job + audit ของ ops; read ใช้ cursor/pagination ตรวจสิทธิ์ทุกหน้า + `Cache-Control: no-store`
- audit เขียน atomic กับ mutation หลัก; ถ้า audit ล้มเหลวต้องไม่ทำให้ mutation สำเร็จเงียบโดยไม่มี trace (freeze กับ Ops20/architecture)
- `outcome`/การบันทึก denied/failed; `changeSummary` แบบ old/new ที่ไม่ใช่เนื้อหา; `actorRoleSummary` snapshot; audit read filter/UI; ทั้งหมดเป็นข้อเสนอ ต้อง freeze กับ Ops20/QA21

## 2. Envelope ร่วม (ข้อเสนอ)

`{ auditEventId, occurredAt, action, actorUserId, actorRoleSummary, familyId?, groupId?, targetType, targetId, outcome ("success"|"denied"|"failed"), reason?, requestId, changeSummary? }`

- `changeSummary` มีเฉพาะ field names/old-new แบบไม่ใช่เนื้อหา (เช่น role/ceiling/status/effect/revision) — ห้ามมี body/ข้อความ/URL/secret; ซ่อนรายละเอียดที่ผู้เรียกไม่มีสิทธิ์
- `outcome` (`success`/`denied`/`failed`; v1 candidate): บันทึก denied/failed เฉพาะกรณี security/privacy-sensitive (เช่น `export_deny`, `blind_restore_denied`, authz/consent/time/ownership); **ไม่บันทึก failed validation ทั่วไป** (D3/ADR-0038); Tier 1+2 catalog ด้านล่างเป็น v1 candidate; Tier 3 เฉพาะ `export_deny` และ `blind_restore_denied`; ต้อง freeze schema/Ops proof ว่าการบันทึก denied/failed ไม่เป็น enumeration channel.
- Capability override ใช้ generic envelope §2 + `changeSummary` เฉพาะตาม [api-capability-contract.md](api-capability-contract.md) §5 (`targetType: "user"`, `targetId: targetUserId`, `capability`/`scope`/`groupId?`/`previousEffect`/`newEffect`/`authorizationRevisionBefore/After`; replay key เดิมไม่สร้าง audit ซ้ำ)
- ตัวอย่าง `changeSummary` ต่อ event (ห้ามมี body/URL/secret): privacy request = `{ state, outcomeCode?, assignedRole? }` (ไม่มี summary/ไฟล์); export = `{ kind, outcome/expiresAt? }` (ไม่มี URL/ไฟล์); `capsule_open` = `{ recipientUserId, openedAt }`; `blind_restore` = `{ resourceType, deletedAt, originalOwner?, refCount? }` — ชื่อ field ต้อง freeze

## 3. Event catalog ร่าง (ชื่อ action เป็นข้อเสนอ)

สถานะในตารางหมายถึง “ADR กำหนดให้มี audit ของเหตุการณ์นั้นหรือไม่” ไม่ได้หมายถึงชื่อ wire ถูก freeze.

| กลุ่ม | event action (ข้อเสนอ) | สถานะ | target/ข้อมูลขั้นต่ำ | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- | --- |
| Account/admin | `invite_create`, `invite_redeem`, `invite_revoke` | ยืนยันตาม ADR-0006 | userId/invitationId, familyId, actor | ไม่เก็บ token/code |
| Account/admin | `account_status_change`, `platform_role_change`, `recovery_issue`, `recovery_redeem` | ข้อเสนอเพิ่ม | userId, old/new status/role, actor SA | ADR-0006/0009/0010/0012; ไม่เก็บรหัส/recovery code |
| Family/access | `membership_add`, `membership_remove`, `role_change`, `family_owner_add`, `family_owner_remove`, `group_create`, `group_delete`, `group_owner_change`, `group_membership_change`, `capability_override` | ยืนยันตาม ADR-0006 (role/permission/member/group) | familyId/groupId/userId/MemberId, roles/effect/revision | ADR-0004–0006/0013; Role/Group changes + capability override; Active User ≥1 Family guard สำคัญ |
| Family/access | `family_create`, `family_delete`, `creation_grant_issue`, `creation_grant_revoke`, `creation_grant_use` | `family_delete` ยืนยันตาม ADR-0006; ที่เหลือข้อเสนอเพิ่ม | familyId/userId/old-new, grantId | ADR-0006/0011/0013; delete ต้องไม่ทำให้คืนข้อมูลได้ |
| Family/access | `profile_access_change` (Profile helper/custodian/owner binding/confirm/revoke) | ข้อเสนอเพิ่ม | memberId/userId, role/action, old/new | ADR-0008/0016; ต้อง freeze ว่า audit ทุกการเปลี่ยนหรือเฉพาะหลังผูกบัญชี |
| **allowlist** | `allowlist_change` | **ไม่ใช้ในรุ่นแรก** | — | ADR-0006 ระบุไว้ก่อน supersession; รุ่นนี้ไม่มี private/allowlist Board/Memories — ถ้า reintroduce ต้องมี event/ADR ใหม่ |
| Content lifecycle | `content_publish`, `content_unpublish`, `content_delete` | ยืนยันตาม ADR-0006 | memoryId/boardId/capsuleId? ตามชนิด, สถานะเดิม/ใหม่ | ห้ามเก็บเนื้อหา/ชื่อที่ผู้เรียกดูไม่ได้; delete ถาวรไม่คืนข้อมูล |
| Content lifecycle | `content_archive`, `board_archive`, `board_unarchive`, `member_create`, `member_delete`, `relationship_change`, `profile_update`, `profile_access_change`, `sibling_order_change`, `generation_override`, `tree_root_change` | ข้อเสนอเพิ่ม — IT-008 ใช้ชื่อชุดนี้แล้ว (2026-12-24; `profile_update` เพิ่มสำหรับ field/image edits, `member_create`/`member_delete`/`relationship_change` ตาม draft) รอ freeze field | targetId, fields/revisions/old-new metadata เท่านั้น (ห้าม nickname/bio/รูป/URL/เนื้อหา) | ADR-0006/0050; [ADR-0050](adr/0050-it008-members-tree-life-book-assumptions.md) |
| Capsule | `capsule_open` (per recipient สำเร็จ) | ยืนยันตาม ADR-0006 | capsuleId/recipientUserId, openedAt | opened record แยก domain state; **ไม่เก็บ body/preview/URL** |
| Capsule | `capsule_seal`, `capsule_cancel`, `capsule_delete`, `capsule_recipient_change`, `capsule_open_at_change` | ข้อเสนอเพิ่ม | capsuleId, old/new status/openAt/recipient summary | ADR-0027–0029, Modules I; ไม่เก็บผู้รับที่ไม่ควรเปิดเผยต่อผู้เรียก |
| Quota/storage | `quota_request`, `quota_request_cancel`, `quota_decision`, `quota_change`, `storage_cap_change` | ข้อเสนอเพิ่ม — IT-012 ใช้ชื่อชุดนี้แล้ว (2026-12-24) รอ freeze field | feature, requestedCeiling/grantedCeiling/ceiling เดิม-ใหม่, requester/decider, status/revision — ไม่มีข้อมูลเนื้อหา/secret | ADR-0030; storage cap SA only; [ADR-0049](adr/0049-quotas-and-storage-accounting-assumptions.md) |
| Media/consent | `media_hide`, `media_unhide`, `consent_withdraw`, `consent_hold` | ข้อเสนอเพิ่ม | mediaId/reason category, old/new state | ADR-0007/0033; ไม่เก็บไฟล์/ชื่อไฟล์ที่ผู้เรียกไม่มีสิทธิ์ |
| Media upload | `media_upload_initiate`, `media_upload_complete`, `media_upload_cancel`, `media_upload_retry` | ข้อเสนอจาก IT-010 (2026-12-24) | mediaId/uploadId/type/purpose/bytes/dimensions/variants/previousStatus — ไม่มี URL/storage key/ชื่อไฟล์/เนื้อหา | [ADR-0048](adr/0048-media-foundation-r2-and-processing-assumptions.md); sync/freeze ชื่อ action/field ก่อนปิด catalog |
| Media source (IT-011) | `media_source_metadata_update`, `media_source_hide`, `media_source_unhide` | ใช้งานจริงแล้วใน IT-011 Slice 2A (2026-12-25, working tree รอตรวจ; [ADR-0063](adr/0063-it011-slice2a-media-library-reuse-metadata-hide.md)) — ยังต้อง sync ชื่อ/field ก่อนปิด catalog | mediaId, fields (เฉพาะชื่อ field metadata), visibilityBefore/After, revisionBefore/After, visibleReferenceCount — ไม่เก็บชื่อ/วันที่/แท็ก, URL, storage key หรือเนื้อหา | [ADR-0033](adr/0033-media-library-visibility-and-bounded-reuse.md), [ADR-0063](adr/0063-it011-slice2a-media-library-reuse-metadata-hide.md) |
| Export | `export_create` | ยืนยันตาม ADR-0007 (“ทุก export มี audit”) | exportId, kind, actor, scope | OPS-01 |
| Export | `export_download`, `export_deny`, `export_expire`, `export_invalidate` | ข้อเสนอเพิ่ม | exportId, outcome, kind | [api-access-export-contract.md](api-access-export-contract.md); ไม่เก็บ URL/ไฟล์ |
| Privacy/restore | `blind_restore` | ยืนยันตาม ADR-0007/OQ-09 — IT-008 ใช้กับ Member/Relationship (metadata-only) | resourceType/resourceId/deletedAt/deletedByUserId?/originalOwner/refCount/restoredAt/treeRevision | response ต้องไม่มีเนื้อหา; audit ไม่มีชื่อ/preview/URL; [ADR-0050](adr/0050-it008-members-tree-life-book-assumptions.md) |
| Privacy/restore | `blind_restore_denied` | Tier 3 (ADR-0038) — IT-008 ใช้เมื่อ actor ไม่มีสิทธิ์ blind restore | resourceType/resourceId, outcome denied, attemptedAction | ไม่เปิดเผยการมีอยู่ต่อผู้เรียก; [ADR-0050](adr/0050-it008-members-tree-life-book-assumptions.md) |
| Privacy/restore | `blind_restore_denied`, `restore_request`, `privacy_request_created`, `privacy_request_transition` | ข้อเสนอเพิ่ม (flow privacy ยังเปิด) | resourceType/id, old/new state, outcome, requestId | ร่าง flow ที่ [api-privacy-request-flow.md](api-privacy-request-flow.md); flow/owner/SLA ยังเปิด Ops20; ห้ามเก็บข้อความคำขอที่มีข้อมูลส่วนตัวเกินจำเป็น |

## 4. Trace/ตรวจรับ

- Trace: [api-action-contract.md](api-action-contract.md) (atomic/audit rows), [api-action-contract-modules.md](api-action-contract-modules.md), [api-privacy-request-flow.md](api-privacy-request-flow.md) (PRIV-01–10), [api-capability-contract.md](api-capability-contract.md) §5/CAP-OV-10, [api-access-export-contract.md](api-access-export-contract.md) URL-EXP-09, [api-enums-fields-draft.md](api-enums-fields-draft.md) §7, [api-trace-matrix.md](api-trace-matrix.md), ticket 20/21; scenarios ที่เกี่ยวข้อง `API-C-10`, `FIELD-06`, `CAP-OV-10`, `URL-EXP-09`, `CLEAN-10/11`, `PRIV-01–10` (Planned)
- ต้องพิสูจน์: audit atomic กับ mutation; no body/secret/URL; FO scope แยก Family; SA เห็นทั้งหมด; pagination cursor/สิทธิ์เปลี่ยน; retention 1 ปี/immutable/purge; event deny/failed ไม่รั่วการมีอยู่; system job actor แยก; capability audit no-op/replay ไม่ซ้ำ
- **สถานะ v1 candidate (agent-decided 2026-12-22):** event/action names/fields/outcome ตาม catalog นี้ (Tier 1+2 ตาม ADR-0038); `allowlist_change` ไม่มี surface; immutable storage/purge/retention 1 ปี, audit viewer UI/filter, atomic audit failure behavior และ proof เป็น Ops20/QA21 ที่ยังเปิด; `changeSummary` ห้ามมี body/URL/secret และ replay ไม่สร้าง audit ซ้ำ.
- **ไม่มี product decision ใหม่; D3 v1 candidate catalog บันทึก 2026-12-22; ไม่ freeze schema/storage; ไม่ resolve ticket 19; ไม่เริ่ม code.**
