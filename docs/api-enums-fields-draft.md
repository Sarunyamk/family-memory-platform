# Enum และ field naming register — ร่าง (ticket 19)

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวม **ค่าที่ผู้ใช้/ADR/spec ยืนยันแล้ว** กับ **ชื่อ wire enum/field ที่ agent เสนอ** เพื่อเตรียม freeze ชื่อ field/enum ให้ตรงกันทุก contract ก่อนลงมือพัฒนา. **สถานะ 2026-12-22:** sign-off D1–D4/RF-01–10/D5a–e ([ADR-0036–0039](adr/)) + ข้อเสนอ schema S1–S11 ([architecture §5.1](architecture-data-model-draft.md)) บันทึกแล้ว; D5a ยืนยัน lowercase snake_case enum/UPPER_SNAKE error, D5b decimal MB/GB + bytes, D5c ปี พ.ศ. บน wire, D5d NFC substring search, D4/D3 audit tiers — **ชื่อ field/enum/action string สุดท้ายยังเป็นข้อเสนอที่ต้อง freeze กับ API/schema**; ค่าที่อ้างว่า “ยืนยันแล้ว” คือความหมาย/จำนวนตัวเลือก/ป้ายไทยจาก spec/ADR เดิม; ไม่มี runtime test.

## 1. กติกา

- ทุก wire enum ที่เสนอใช้ lowercase snake_case (เช่น `family_owner`, `in_progress`); error code ใช้ `UPPER_SNAKE`; ชื่อ field `camelCase` ตาม [api-field-conventions.md](api-field-conventions.md).
- คอลัมน์ “สถานะความหมาย” = `ยืนยันแล้ว` (spec/ADR/user ระบุตัวเลือก/ความหมาย) หรือ `ข้อเสนอ` (โครงสร้าง/ชื่อ wire ยังต้อง freeze); แม้ยืนยันความหมาย ชื่อ string ก็ยัง freeze ไม่ได้จนกว่าจะตรวจ schema.
- Enum ฝั่ง wire ต้องไม่เปลี่ยนความหมายเดิมแบบเงียบ; เพิ่มค่าใหม่ต้องมี default/unknown handling และไม่เปิดข้อมูลเกินสิทธิ์.

## 2. Identity / account / session / invitation

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `User.status` | `active`, `inactive` | ยืนยันแนวคิด Active/Inactive | authentication, ADR-0010; ชื่อ wire เป็นข้อเสนอ |
| `PlatformRole` | `platform_super_admin` | ยืนยันมี SA role เดียว/ป้องกันคนสุดท้าย | ADR-0012; ชื่อ wire ข้อเสนอ |
| `Role` (7 roles) | `platform_super_admin`, `family_owner`, `family_editor`, `family_viewer`, `group_owner`, `group_editor`, `group_viewer` | ยืนยัน 7 roles ตาม permissions | permissions §1; ชื่อ wire ข้อเสนอ |
| `User.platformRole` | null หรือ `platform_super_admin` | ยืนยันมี/ไม่มี | ADR-0012 |
| `Invitation.status` | `pending`, `accepted`, `declined`, `revoked`, `expired` | ข้อเสนอ (แนวคิดมี pending/ใช้แล้ว/หมดอายุ/ถูกเพิกถอน/ปฏิเสธ) | authentication/account-lifecycle; ชื่อ/ชุดค่าต้อง freeze |
| `Invitation.roles` | array ของ `Role` (เฉพาะ role ใน Family/Group scope) | ยืนยัน role additive | ADR-0004/0006 |
| `User.status`/`accountRevision` | integer | ข้อเสนอ | Foundation §1.3 |
| `rememberDevice` | boolean | ยืนยันมีตัวเลือกจำเครื่อง/ไม่จำ | authentication |
| `Idempotency-Key` header | opaque ≥128 bits; **D5a 2026-12-22:** header `Idempotency-Key` เท่านั้น + `[A-Za-z0-9_-]{22,128}` accepted baseline | ยืนยัน 2026-12-22 (D5a) | cross-cutting §1; proof/field freeze pending |
| `IdempotencyClass` | `K0`, `K1`, `K2`, `K3` | ข้อเสนอชื่อ class; D5a ยืนยัน K1 24 ชม./K2 7 วัน baseline | cross-cutting §1; cleanup/proof pending |

## 3. Family / Group / Membership / Capability / Quota

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `Capability` (7) | `graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read` | ยืนยันชื่อ/semantics 2026-12-22 | ผู้ใช้ยืนยัน; [api-capability-contract.md](api-capability-contract.md) |
| `CapabilityScope` | `family`, `group` | ข้อเสนอตามความหมาย scope | capability contract §3 |
| `Override.effect` | `allow`, `deny` | ยืนยันแนวคิด allow/deny | ผู้ใช้ยืนยัน |
| `Override.reason` | string optional | ข้อเสนอ | capability contract §4 |
| `Membership.roles` | array ของ `Role` (Family/Group scope) | ยืนยัน role additive | permissions, ADR-0004 |
| `Group.owner` | Member ที่ผูก User 1 คน | ยืนยัน 1 GO/กลุ่ม | account-lifecycle |
| `QuotaFeature` | `boards`, `memories`, `capsules` | ยืนยัน 3 ฟีเจอร์นับจำนวน | quotas/ADR-0030; ชื่อ wire ข้อเสนอ |
| `QuotaRequest.status` | `pending`, `approved`, `rejected`, `cancelled`, `received` | ข้อเสนอ (pending/approved/rejected/cancelled/closed-received) | quotas; ชื่อ/ชุดค่าต้อง freeze |
| `QuotaRequest.requestedCeiling` / `grantedCeiling` | integer ≥0 | ยืนยัน requested/granted | Foundation G |
| `QuotaView` fields | `usage: [{ feature, used, ceiling, remaining }]`, `mediaCaps { maxImages: 20, maxVideos: 2, maxVideoDurationSeconds: 600 }` (proposal names), `storage { usedBytes, ceilingBytes?, remainingBytes? }`, `pendingRequests?` | ข้อเสนอชื่อ field; bytes/GB units เปิด OQ-11 | Foundation G/quotas |
| `Family.timezone` | IANA timezone string (เริ่ม `Asia/Bangkok`) | ยืนยันค่าเริ่มต้น | ADR-0026, boards/OD |
| `FamilyInvariant` | Active User ≥1 Family | ยืนยัน 2026-12-22 | ADR-0013/requirements; ไม่ใช่ wire enum |

## 4. Member / Profile / Relationship / Tree / Life Book

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `lifeStatus` | `living`, `deceased`, `unknown` (default `unknown`) | ยืนยันชื่อค่าจาก ADR-0002 | ADR-0002 |
| `birthYear` | integer ปี พ.ศ. | ยืนยัน | ADR-0002/0015 |
| `birthYearUnknown` | boolean (ต้องมี birthYear หรือ true อย่างใดอย่างหนึ่ง) | ยืนยัน | ADR-0015/Foundation C |
| `deathYear` | integer ปี พ.ศ. หรือ null | ยืนยัน | ADR-0002 |
| `Member` profile fields | `nickname`, `alias`, `birthYear`, `birthYearUnknown`, `deathYear`, `lifeStatus`, `occupation`, `hobbies`, `catchphrase`, `likes`, `dislikes`, `bio`, `portraitMediaId`, `cardImageMediaId` | ข้อเสนอชื่อ field (ความหมายตาม ADR-0001/0002/0016) | Foundation C; ไม่มีชื่อจริง/วันเกิดเต็ม |
| `portraitMediaId` / `cardImageMediaId` | media ID หรือ null | ข้อเสนอ | Foundation C, ADR-0034; fallback `cardImage → portrait → placeholder` |
| `ProfileHelper` / custodian fields | `helperUserIds`, `custodianUserId` | ข้อเสนอชื่อ field | Foundation C, ADR-0016 |
| `ParentChild.subtype` | `biological`, `adoptive`, `step`, `foster`, `unknown` | ยืนยันจาก ADR-0003 | ADR-0003 |
| `Relationship.kind` | `parent_child`, `partner` | ข้อเสนอชื่อ field/enum string (ความหมาย parent-child/partner ยืนยัน; action contract ร่างใช้ชื่อ field `kind`) | ADR-0003/0014, Foundation C |
| `Relationship.subtype` | parent_child: `biological`, `adoptive`, `step`, `foster`, `unknown`; partner: `married`, `partnered`, `former` | parent_child ยืนยันจาก ADR-0003; partner เป็นข้อเสนอจาก Foundation C | ADR-0003; Foundation C |
| `Relationship.roleLabel` | string optional | ยืนยัน optional | ADR-0003 |
| `Relationship` endpoints | `fromMemberId`, `toMemberId` (parent_child: from=parent, to=child) | ข้อเสนอชื่อ field | Foundation C/ADR-0003 |
| `Relationship.startedYear` / `endedYear` | integer หรือ null | ข้อเสนอ | Foundation C |
| `Generation.override` | integer หรือ null | ข้อเสนอ | ADR-0002/0014 |
| `Tree.root` | Member ID | ข้อเสนอชื่อ field | ADR-0014 |
| `WorldCalendar` (ปี พ.ศ./C.E.) | **D5c 2026-12-22:** birthYear/deathYear/EventDate year เก็บและส่ง wire เป็น พ.ศ. ตามที่กรอก; system timestamps RFC3339 UTC; UI แสดง พ.ศ. | ยืนยัน 2026-12-22 (D5c) | architecture §5.1 S1; field name final freeze |
| `EventDate.precision` | `unknown`, `year`, `month`, `day` (month=เดือน+ปี, day=วัน+เดือน+ปี) | ยืนยันความหมาย 3 ระดับ + unknown; ชื่อ wire ยังเป็นข้อเสนอ | stories/life-book/OD, API Modules/D5c |

## 5. Boards / Objects / Reactions

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `Board.theme` | `good_memories` (ค่าเริ่มต้น), `good_days`, `travel` | ยืนยัน 3 ธีม (ความทรงจำดีดี/วันดีดี/ไปเที่ยว); ชื่อ wire ข้อเสนอ | boards, ADR-0017 |
| `Board` fields | `boardId`, `name`, `description?`, `theme`, `creatorUserId` (credit immutable), `createdAt`, `updatedAt` | ข้อเสนอชื่อ field | Modules D/ADR-0017 |
| `Sheet` layout | `boardId`, `x`, `y`, `width`, `height` (+ `spaceRevision`) | ข้อเสนอชื่อ field; หน่วย/ขอบเขตเปิด | Modules D/ADR-0017 |
| `BoardObject.type` | `image`, `text`, `sticky`, `member_tag`, `sticker` | ยืนยัน 5 ชนิด | boards, ADR-0017 |
| `Image object payload` | `mediaId`, `crop?` | ข้อเสนอชื่อ field | boards/Modules |
| `text/sticky payload` | `text`, `color`/`backgroundColor`, `textColor`, `fontSize` | ข้อเสนอชื่อ field | Modules D |
| `member_tag payload` | `memberId` | ข้อเสนอ | Modules D |
| `sticker payload` | `stickerAssetId` | ข้อเสนอ | Modules D |
| `Transform` | `x`, `y`, `width`, `height`, `rotation` | ข้อเสนอหน่วย/ช่วงค่า | Modules D; หน่วยพิกัดยังเปิด |
| `BoardObject.layer` | integer ลำดับชั้น | ข้อเสนอ | Modules D |
| `Board.command.action` | `create`, `update`, `delete`, `lock`, `unlock`, `layer`, `move`, `transform`, `crop`, `sheet_move` | ข้อเสนอชื่อ wire | Modules D/ADR-0019/0020 |
| `Reaction.value` | `like`, `dislike` | ยืนยัน like/dislike | boards; ชื่อ field ข้อเสนอ |
| `Board.status` | `active`, `archived` (delete แยก lifecycle) | ข้อเสนอ | boards/ADR-0031 |

## 6. Memories / Media

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `Memory.category` | `family_activities`, `travel`, `special_occasions`, `daily_life`, `other` (default `family_activities`) | ยืนยัน 5 หมวด (กิจกรรมครอบครัว/ไปเที่ยว/วันสำคัญ/ชีวิตประจำวัน/อื่น ๆ); ชื่อ wire ข้อเสนอ | stories |
| `Memory.theme` | `photo_book` (default), `polaroid`, `simple` | ยืนยัน 3 ธีม (สมุดภาพ/โพลารอยด์/เรียบง่าย); ชื่อ wire ข้อเสนอ | stories |
| `Memory.format` | `album` (default), `scene` | ยืนยัน 2 รูปแบบ (อัลบั้ม/ภาพเป็นฉาก); ชื่อ wire ข้อเสนอ | stories |
| `Memory.audience` | `"family"` หรือ `{ "type": "group", "groupId": "..." }` | ยืนยัน Family/หนึ่งกลุ่ม | ADR-0024; shape ข้อเสนอ |
| `Memory` fields | `memoryId`, `title`, `description?`, `eventDate?`, `category`, `theme`, `format`, `audience`, `coverMediaId?`, `tagMemberIds?`, `creatorUserId` (credit immutable), `scenes[]` | ข้อเสนอชื่อ field | Modules E/stories |
| `Memory.status` | `draft`, `published`, `archived` (working draft แยกจาก published edition) | ข้อเสนอชื่อ wire | stories/ADR-0021/0024 |
| `Memory.scene` | 1 media (image/video) + `text?` + `position` | ยืนยันหนึ่งสื่อต่อฉาก | stories |
| `Media.type` | `image`, `video` | ยืนยันภาพ/วิดีโอ | media |
| `Media.status` | `uploading`, `processing`, `ready`, `failed`, `cancelled`, `expired` | ข้อเสนอชื่อ wire | Modules F |
| `MediaUpload.status` | `pending`, `uploading`, `processing`, `ready`, `failed`, `cancelled`, `expired` | ข้อเสนอ | Modules F §1 |
| `Media.variant` | `primary`, `thumbnail`, `preview`, `poster`, `download` | ข้อเสนอชื่อ wire | Modules F/access contract |
| `Media.visibility/state` | `visible`, `hidden`, `consent_hold` | ข้อเสนอชื่อ wire (unhide ต้องผ่าน consent hold); **ห้ามใช้ transition/field เดียวกันข้าม consent hold** กับ hide ทั่วไป | ADR-0033/media; Modules F |
| `Media.purpose` | `board_object_image`, `memory_cover`, `memory_scene_image`, `memory_scene_video`, `profile_portrait`, `profile_card_image`, `capsule_content` | ข้อเสนอชื่อ wire; upload path context ต้องตรง: `board_object_image`→boards; `memory_cover`/`memory_scene_image`/`memory_scene_video`→memories draft; `profile_portrait`/`profile_card_image`→members; `capsule_content`→capsules (RF-01) | Modules F; context path ยังต้อง freeze |
| `MediaUpload.duplicateChoice` | `use_existing`, `upload_new` | ข้อเสนอชื่อ wire | Modules F; idempotency class ต้อง freeze |
| `SourceMetadata` | `name?`, `photoDate?`, `tagMemberIds?` | ข้อเสนอชื่อ field | ADR-0033/media |
| `MediaAccess` | `{ url, expiresAt (≤5 นาที), headers? }` (variant ตาม request) | ข้อเสนอชื่อ field | Modules F/access contract/OQ-07 |
| `MediaUploadResponse` | `{ uploadId, mediaId?, status, uploadAuthorization?: { url?, headers?, expiresAt? }, limits?, duplicateCandidates? }` | ข้อเสนอชื่อ field; provider/authorization ยังไม่เลือก | Modules F/RF-01–02 |
| `consentAttestation` / `aiGenerated` | field/หลักฐาน consent+AI label | ยืนยันต้องมี consent/AI declaration | ADR-0007/0032; shape ข้อเสนอ |

## 7. Time Capsule / On This Day / Export / Audit / Capability audit

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `Capsule.status` | `draft`, `sealed`, `cancelled`, `deleted` (+ internal marker `familyDeletedAt`/`originalFamilyId` สำหรับ preserved OQ-08) | ข้อเสนอชื่อ wire (draft/sealed/cancelled/deleted ตาม Modules; preserved ระหว่างรอถึงกำหนดคง `sealed` + internal marker ไม่ทำ public `preserved` status ตาม schema S7 ข้อเสนอ); **D1 2026-12-22:** หลัง Family ถูกลบ + owner cancel = `cancelled` owner-only cancelled draft (A1-editable แก้/ลบได้; RF-11 route ข้อเสนอ) — public enum ชื่อ string ยังต้อง freeze | Modules I/OQ-08; ADR-0036 |
| `Capsule` fields | `capsuleId`, `title`, `content? { text?, mediaIds? }`, `recipients: userIds[]`, `openAt`, `status`, `revision`, `ownerUserId`/`creatorUserId` (immutable); internal `originalFamilyId`/`familyDeletedAt` (ห้ามหลุดใน projection ที่ไม่มีสิทธิ์) | ข้อเสนอชื่อ field | Modules I/ADR-0027/S7 |
| `Capsule.openAt` | instant อนาคต | ยืนยัน | ADR-0027 |
| `Capsule.recipients` | array ของ User ID (≥1 เมื่อ seal) | ยืนยัน | ADR-0027 |
| `Capsule.openedAt` | ต่อ `(capsuleId, recipientUserId)` — ไม่ใช่ field เดียวบน capsule; ack response `{ capsuleId, recipientUserId, openedAt }` | ยืนยันแนวคิด opened per recipient | Modules I, RF-05 |
| `CapsuleOpenAck` | `{ capsuleId, recipientUserId, openedAt }`; first successful content load sets openedAt; repeat/cross-device idempotent | ข้อเสนอชื่อ field (ความหมายยืนยัน) | Modules I, RF-05 |
| `CapsuleContent` / `CapsulePreview` | `{ title, text?, media[] (variant/placeholder/access ตามสิทธิ์), archived? }` — `preview` owner-only pre-due/หลังถึงกำหนด read-only และ **ไม่ mark opened**; `content` recipient หลังถึงกำหนด; ไม่มี URL ใน projection ของ FO/SA | ข้อเสนอชื่อ field/projection | Modules I, RF-05 |
| `CapsuleNotification` | `{ capsuleId, senderNickname, openAt, button/action?, unread/unopened }` — derived จาก sealed capsule + recipient openedAt; ไม่มี body/thumbnail | ข้อเสนอชื่อ field (ไม่ใช่ content projection) | Modules I/ADR-0028 |
| `CapsulePreserved` (OQ-08) | `capsuleId`, `originalFamilyId`, `ownerUserId`, `state` (`sealed`/`preserved`), `openAt`, `frozenRecipients[]` (`userId`, `openedAt?`), `familyDeletedAt`, `preservationReason` | ข้อเสนอชื่อ field; **D1 2026-12-22:** cancelled หลังลบ Family = owner-only cancelled draft (A1-editable; แก้/ลบได้ นับโควตาจนลบ เก็บจนกว่า owner ลบ); internal marker ไม่ปน public status (schema §5.1 S7) | api-capsule-restore-mechanism §1, ADR-0036 |
| `OnThisDayDismissal` | `memoryId`, `precision` (`day`/`month`), `roundKey?` | ข้อเสนอชื่อ wire (ความหมายซ่อนเฉพาะ User ในรอบวัน/เดือนยืนยัน) | Modules H/OD |
| `OnThisDayRound` | `timezone`, `dayKey?`, `monthKey?`, `boundaryAt?` (+ `roundKey` opaque proposal) | ข้อเสนอชื่อ field | Modules H |
| `Export` | `exportId`, `kind` (`user`/`family`/`tree_pdf`), `format` (`zip`/`pdf`), `status`, `actorUserId`, `familyId?`, `createdAt`, `expiresAt` (7 วัน), `fileSize?` | ยืนยัน ZIP/PDF แยกกัน, retention 7 วัน, 1 active export ต่อ User — **schema S10 ข้อเสนอ:** ทุก kind รวม tree PDF ใช้ slot เดียวกัน (pending/processing/ready จนหมดอายุ; freeze กับ API/QA); tree PDF ใช้ route `/tree/exports` แยกและ download ตรวจสิทธิ์ทุกครั้ง (RF-03); ชื่อ field/enum ข้อเสนอ | ADR-0007/0014/0032, Modules J, ADR-0039 |
| `Export.status` | `pending`, `processing`, `ready`, `failed`, `expired` | ข้อเสนอ | Modules J |
| `Export.format` | `zip` (JSON+manifest+retained web primary) / `pdf` | ยืนยัน ZIP/PDF แยกกัน | ADR-0007/0014/0032 |
| `TreePdfExport` request | `{ scope: "whole"\|"branch"\|"generationRange", rootContext?, options? }` → `{ exportId, status }`; scope/options ยังไม่ freeze | ข้อเสนอชื่อ field | Foundation C/RF-03/FT-08 |
| `ExportDownload` | `{ url?, expiresAt?, headers? }` หรือ stream ผ่าน server-mediated auth; ต้องตรวจสิทธิ์/audit ทุก request (ไม่มี bearer 7 วัน) | ข้อเสนอชื่อ field/mechanism | access/export contract RF-03 |
| `AuditEvent` fields | `auditEventId`, `occurredAt`, `action`, `actorUserId`, `actorRoleSummary`, `familyId?`, `groupId?`, `targetType`, `targetId`, `outcome` (`success`/`denied`/`failed`), `reason?`, `requestId`, `changeSummary?` | ข้อเสนอชื่อ field (sync กับ audit envelope §2) | ADR-0006/0007; action catalog ยังเปิด |
| `AuditEvent.action` (ตัวอย่างข้อเสนอ) | `invite_create/redeem/revoke`, `role_change`, `membership_add/remove`, `group_create/delete`, `content_publish/unpublish/delete`, `export`, `family_delete`, `capsule_open`, `quota_change`, `capability_override`, `blind_restore` | ข้อเสนอชื่อ wire; เหตุการณ์สำคัญตาม ADR-0006 + contract ร่าง; ต้อง freeze รายการสมบูรณ์/ครอบคลุม side effect (ไม่ log การอ่านปกติ) | ADR-0006/0007 |
| `CapabilityOverrideAudit` | generic audit envelope (`auditEventId`, `occurredAt`, `action: "capability_override"`, `actorUserId`, `actorRoleSummary`, `familyId`, `groupId?`, `targetType: "user"`, `targetId`, `outcome`, `reason?`, `requestId`) + `changeSummary` `{ capability, scope, groupId?, previousEffect, newEffect, authorizationRevisionBefore, authorizationRevisionAfter }` | ข้อเสนอ field ตาม capability contract §5 (action เดียวครอบ PUT/DELETE/no-op; replay ไม่ audit ซ้ำ; freeze enum) | [api-capability-contract.md](api-capability-contract.md) §5 |
| `PrivacyRequest.type` | `access_export`, `correction`, `deletion`, `hide`, `consent_withdraw`, `other` | ข้อเสนอ | [api-privacy-request-flow.md](api-privacy-request-flow.md) §3 |
| `PrivacyRequest.state` | `received`, `triage`, `awaiting_requester`, `in_progress`, `resolved`, `rejected`, `withdrawn` | ข้อเสนอ | flow §4 |
| `PrivacyRequest.requesterKind` | `user`, `member_without_user`, `contact` | ข้อเสนอ | flow §3 |
| `PrivacyRequest.channel` | `in_app_user`, `in_app_family`, `email`, `contact` | ข้อเสนอ | flow §2/§3 |
| `PrivacyRequestTarget` | `{ resourceType, resourceId }` | ข้อเสนอ | flow §3 |
| `PrivacyRequest` fields | `requestId`, `type`, `requesterKind`, `requesterUserId?`, `subjectMemberId?`, `familyId?`, `submittedByUserId?`, `channel`, `targetRefs[]`, `summary?`, `state`, `assignedRole?`, `createdAt`, `updatedAt`, `slaTargetAt?`, `firstResponseAt?`, `resolvedAt?`, `outcomeCode?`, `outcomeSummary?`, `requestRevision` | ข้อเสนอ (projection ผู้ขอไม่มี internal notes/staff/ข้อมูลผู้อื่น) | flow §3 |
| `PrivacyRequestTransition` body | `{ expectedRequestRevision, outcomeCode?, outcomeSummary?, reason? }` | ข้อเสนอ; outcome fields ใช้กับ resolve/reject; transition routes เป็น action subresource | flow §2/§4 |
| `Restore.blindProjection` | `resourceType`, `deletedAt`, `deletedBy?`, `originalOwner?`, `refCount` | ยืนยันเฉพาะ metadata ที่ไม่ใช่เนื้อหา (2026-12-22); ชื่อ field ข้อเสนอ | OQ-09/capsule-restore mechanism §4 |

## 8. Field naming ที่ยังขัด/ต้อง freeze

- `idempotencyKey` ใน body ของ action contract เดิมถูกถอดออกและ **D5a ยืนยัน header `Idempotency-Key` เท่านั้น 2026-12-22**.
- `Family.settingsRevision` vs `authorizationRevision` vs `treeRevision` แยกหน่วยตาม field conventions §3 ต้องยืนยันชื่อจริง.
- `Capsule.revision` เป็น client revision; คำว่า `sealedRevision/content refs` ใน mechanism ร่างเป็น internal snapshot ต้องเปลี่ยนชื่อไม่ให้ชน; schema §5.1 S7 ใช้ state `draft`/`sealed`/`cancelled` + `familyDeletedAt` (ต้อง freeze กับ public enum).
- `eventDate` **D5c ยืนยันปี พ.ศ. บน wire 2026-12-22**; ชื่อ field/`precision` string (`unknown`/`year`/`month`/`day`) ยังต้อง freeze กับ API/schema.
- `theme` ของ Board กับ Memories คนละ enum (ห้ามใช้ค่าเดียวกันข้าม entity โดยไม่มี mapping).
- `Media.visibility/state` ต้องแยก consent hold จากการซ่อนทั่วไป และไม่ให้ field นี้เปิด file/thumbnail แทน; ชื่อ enum/field ต้อง freeze กับ media/Ops.
- `Capsule` หลัง Family ถูกลบ: **D1 2026-12-22 ยืนยัน cancelled draft owner-only (A1-editable), ไม่ re-seal/ไม่เพิ่มผู้รับ/ไม่ฟื้น Family/ไม่เปิดตามกำหนดเดิม/นับโควตาจนลบ/เก็บจนกว่า owner ลบ**; public status กับ internal preservation marker ต้อง freeze; `frozenRecipients` เก็บ `openedAt` ต่อผู้รับแยกจาก capsule record; `originalFamilyId`/`ownerUserId`/`preservationReason` ต้องไม่หลุดใน projection ที่ผู้เรียกไม่มีสิทธิ์.
- `Board.command.action` ต้อง freeze ชุดค่าจริง (รวม `unlock`/`sheet_move`) และ payload ต่อ action; ไม่ให้ client ส่ง action นอก allowlist หรือใช้ command ข้าม guard.
- **D3 2026-12-22:** Tier 1+2 ครบ; Tier 3 เฉพาะ `export_deny`/`blind_restore_denied`; denied/failed security/privacy-sensitive เท่านั้น — `AuditEvent.action` catalog/ชื่อ event/field สุดท้ายยังต้อง freeze.
- ชื่อ field ของ request/response ทั้งหมดใน Foundation/Modules ยังเป็นร่าง; เอกสารนี้เป็น **register สำหรับ review** ไม่ใช่ final schema; ต้อง sync กับ schema §5.1 S1–S11 และ final API freeze.

## 9. Trace

- [api-field-conventions.md](api-field-conventions.md), [api-parameter-register.md](api-parameter-register.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-capability-contract.md](api-capability-contract.md), [api-trace-matrix.md](api-trace-matrix.md), [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md), ticket 21.
- **ไม่มี product decision ใหม่; sign-off D1–D5/schema proposal recorded 2026-12-22; enum/field string สุดท้ายยังไม่ final freeze; ไม่ resolve ticket 19; ไม่เริ่ม code.**
