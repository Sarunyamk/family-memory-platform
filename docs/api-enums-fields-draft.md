# Enum และ field naming register — ร่าง (ticket 19)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวม **ค่าที่ผู้ใช้/ADR/spec ยืนยันแล้ว** กับ **ชื่อ wire enum/field ที่ agent ตัดสินเป็น v1 freeze candidate** เพื่อให้ทุก contract ใช้ชื่อเดียวกันก่อนลงมือพัฒนา. **สถานะ 2026-12-22:** sign-off D1–D4/RF-01–10/D5a–e ([ADR-0036–0039](adr/)) + ข้อเสนอ schema S1–S11 ([architecture §5.1](architecture-data-model-draft.md)) บันทึกแล้ว; D5a ยืนยัน lowercase snake_case enum/UPPER_SNAKE error, D5b decimal MB/GB + bytes, D5c ปี พ.ศ. บน wire, D5d NFC substring search, D4/D3 audit tiers. **ฉบับนี้เป็น v1 freeze candidate ด้านชื่อ wire/enum/field (technical, agent-decided 2026-12-22) — ยังไม่ใช่ final freeze จนผ่าน schema/proofs/QA21; ไม่มี runtime test.** คอลัมน์ “สถานะ” ระบุ `ยืนยันแล้ว` (ความหมาย/จำนวน/payload จาก spec/ADR/ผู้ใช้), `v1 candidate` (ชื่อ wire ที่ agent เลือกให้ใช้แทน draft), หรือ `เปิด` (ยังไม่ตัดสิน).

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
| `Invitation.status` | `pending`, `accepted`, `declined`, `revoked`, `expired` | v1 candidate (agent; ความหมายยืนยันจาก authentication/account-lifecycle) | authentication/account-lifecycle |
| `Invitation` fields | `invitationId`, `linkToken?` (แสดงครั้งเดียว), `activationCode?` (แสดงครั้งเดียว), `familyId`, `memberId?`, `targetUserId?`, `roles`, `status`, `expiresAt`, `consumedAt?`, `revokedAt?`, `createdByUserId`, `createdAt` | v1 candidate | Foundation A/ADR-0009; token/code ไม่เก็บ plaintext/ไม่คืนซ้ำ |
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
| `QuotaRequest.status` | `pending`, `approved`, `rejected`, `cancelled`, `received` | v1 candidate (agent; ตรง quotas.md: received = ปรับตรงถึง/เกินเพดานที่ขอ) | quotas; Foundation G |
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
| `EventDate` | `{ precision: "unknown" \| "year" \| "month" \| "day", year?, month?, day? }`; `year` เป็น พ.ศ. ตาม D5c; `month` = year+month; `day` = year+month+day; `unknown` ไม่มี component | v1 candidate ชื่อ field/precision (agent); ความหมาย/ปี พ.ศ. ยืนยันแล้ว | stories/life-book/OD, API Modules, architecture S1 |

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
| `Board.command.action` | `create`, `update`, `delete`, `lock`, `unlock`, `layer`, `move`, `transform`, `crop`, `sheet_move` | v1 candidate ชื่อ wire (agent; coverage ตาม ADR-0019/0020) | Modules D/ADR-0019/0020 |
| `BoardCommand` fields | `commandId`, `boardId`, `action`, `objectId?`, `editSessionId?`, `expectedObjectRevision?`, `payload?`, `resultRevision?`, `createdAt`, `expiresAt` | v1 candidate | Modules D/architecture S9; result เก็บ K1 24 ชม. |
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
| `Media.status` | `processing`, `ready`, `failed` | v1 candidate (agent; แยก lifecycle การประมวลผลไฟล์ออกจาก visibility/consent hold) | Modules F/architecture S3 |
| `MediaUpload.status` | `pending`, `uploading`, `processing`, `ready`, `failed`, `cancelled`, `expired` | v1 candidate | Modules F §1 |
| `Media.variant` | `primary`, `thumbnail`, `preview`, `poster`, `download` | v1 candidate | Modules F/access contract |
| `Media.visibility` / `Media.consentHold` | `visibility`: `visible` \| `hidden`; `consentHold`: boolean + `hiddenAt?` (ISO instant) | v1 candidate (agent): แยก hide ทั่วไปจาก consent hold; unhide ต้องผ่าน `consentHold=false` + สิทธิ์จัดการ/ขอบเขตปัจจุบัน; **ไม่ใช้ field เดียวเป็น transition ข้าม consent hold**; projection `Media` ไม่ให้ field นี้เปิด file/thumbnail เอง | ADR-0033/media; Modules F |
| `Media.purpose` | `board_object_image`, `memory_cover`, `memory_scene_image`, `memory_scene_video`, `profile_portrait`, `profile_card_image`, `capsule_content` | v1 candidate (agent; upload path ต้องตรง: boards→board_object_image; memories draft→memory_cover/scene_image/scene_video; members→profile_portrait/profile_card_image; capsules→capsule_content) | Modules F; RF-01 |
| `MediaUpload.duplicateChoice` | `use_existing`, `upload_new` | v1 candidate | Modules F |
| `SourceMetadata` | `name?`, `photoDate?`, `tagMemberIds?` | v1 candidate | ADR-0033/media |
| `MediaAccess` | `{ url, expiresAt, headers? }` (variant ตาม request; default TTL 60 วินาที, ≤5 นาที) | v1 candidate ชื่อ field; TTL baseline ยืนยัน D5a; signing/provider proof เปิด | Modules F/access contract/OQ-07 |
| `MediaUploadResponse` | `{ uploadId, mediaId?, status, uploadAuthorization?: { url?, method?, headers?, expiresAt? }, limits?, duplicateCandidates? }` | v1 candidate ชื่อ field; provider/authorization mechanism proof เปิด | Modules F/RF-01–02 |
| `consentAttestation` / `aiGenerated` | field/หลักฐาน consent+AI label | ยืนยันต้องมี consent/AI declaration | ADR-0007/0032; shape ข้อเสนอ |

## 7. Time Capsule / On This Day / Export / Audit / Capability audit

| Field/Enum | ค่าที่เสนอ/ยืนยัน | สถานะความหมาย | แหล่ง/หมายเหตุ |
| --- | --- | --- | --- |
| `Capsule.status` | `draft`, `sealed`, `cancelled`, `deleted` (preserved ระหว่างรอถึงกำหนดคง `sealed` + internal marker `familyDeletedAt`/`originalFamilyId`) | v1 candidate ชื่อ wire (agent) + D1 ยืนยัน cancelled = owner-only cancelled draft A1-editable | Modules I/OQ-08; ADR-0036 |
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
| `TreePdfExport` request | `{ scope: "whole"\|"branch"\|"generation_range", rootContext?, options? }` → `{ exportId, status }`; `options`/`rootContext` shape ยังเปิด | v1 candidate `scope` (agent; ใช้ snake_case) | Foundation C/RF-03/FT-08 |
| `ExportDownload` | `{ url?, expiresAt?, headers? }` หรือ stream ผ่าน server-mediated auth; ตรวจสิทธิ์/audit ทุก request | v1 candidate ชื่อ field (agent); mechanism proof เปิด | access/export contract RF-03 |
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
| `Restore.blindProjection` | `resourceType` (`member` \| `relationship` v1), `deletedAt`, `deletedBy?`, `originalOwner?`, `refCount` | v1 candidate (agent; เฉพาะ metadata ไม่มีเนื้อหา; ชนิดอื่นเพิ่มเมื่อมี ADR/retention) | OQ-09/capsule-restore mechanism §4 |

## 8. Naming decisions v1 candidate (technical, agent-decided 2026-12-22) และสิ่งที่ยังเปิด

- **แถวใน §2–§7 ทั้งหมดเป็น v1 freeze candidate** ของชื่อ wire/enum/field ตามค่าที่ปรากฏในเอกสารนี้ ยกเว้นแถวที่ระบุ `เปิด` หรือมีข้อความ “ยังเปิด/ต้อง freeze” ชัดเจน; การเปลี่ยนชื่อภายหลังต้องแก้ทุก contract/ADR ที่เกี่ยวข้องพร้อมกัน.
- `idempotencyKey` ใน body ไม่รับ; ใช้ header `Idempotency-Key` เท่านั้น (D5a) และ pattern `[A-Za-z0-9_-]{22,128}`.
- Revision units ใช้ชื่อตาม [api-field-conventions.md](api-field-conventions.md) §3: `settingsRevision`, `authorizationRevision`, `treeRevision`, `groupRevision`, `profileRevision`, `custodyRevision`, `draftRevision`, `publishedRevision`, `statusRevision`, `revision` (Board/BoardObject/Capsule/Media/User account), `spaceRevision`, `requestRevision`; request ใช้ `expected<Unit>Revision` และ conflict → 409 `REVISION_CONFLICT`; ไม่ใช้ `ETag`/`If-Match` ใน v1.
- ภายใน schema/mechanism ใช้ `sealedSnapshot` แทนคำว่า `sealedRevision` (เดิมใน mechanism ร่าง) เพื่อไม่ชนกับ `Capsule.revision` ของ client; `originalFamilyId`/`familyDeletedAt` เป็น internal marker ไม่คืนใน projection ที่ไม่มีสิทธิ์ (public state ยังเป็น `sealed`/`cancelled`).
- `EventDate` ใช้ shape และ precision ตาม §4; ปีเป็น พ.ศ. ตาม D5c; ชื่อ `eventDate` ใช้ทุก endpoint (Memories/OD/Life Book).
- `theme` แยก enum ต่อ entity: Board `good_memories`/`good_days`/`travel`; Memory `photo_book`/`polaroid`/`simple` — ห้ามใช้ค่าข้าม entity.
- Media: `status` แยก lifecycle (`processing`/`ready`/`failed`), `visibility` (`visible`/`hidden`) และ `consentHold` (boolean) แยกจากกัน; `unhide` ต้องผ่าน `consentHold=false` + สิทธิ์จัดการ/ขอบเขตปัจจุบัน; ห้ามใช้ field เดียวกันข้าม consent hold; `purpose` ต้องตรง context path ตามตาราง §6.
- D1/D3/D4: `Capsule.status` ใช้ `draft`/`sealed`/`cancelled`/`deleted`; cancelled หลังลบ Family = owner-only cancelled draft A1-editable (RF-11 route ยังเป็นข้อเสนอ/ไม่ sign-off). Audit: Tier 1+2 catalog ตาม [api-audit-events-draft.md](api-audit-events-draft.md) เป็น v1 candidate; Tier 3 เฉพาะ `export_deny`/`blind_restore_denied`; denied/failed เฉพาะ security/privacy-sensitive ไม่เก็บ validation ทั่วไป; `allowlist_change` ไม่มี surface รุ่นแรก.
- PrivacyRequest: ชื่อ field/enum/state ตาม §7 + [api-privacy-request-flow.md](api-privacy-request-flow.md) เป็น v1 candidate; default D2b (owner/SLA pause ครั้งเดียว/duplicate/retention/cancel) มาจาก ADR-0037; ที่ยังเปิดคือปฏิทิน-เขตเวลา-วันหยุด/alert และ purge/redact ของ Ops20.
- Blind restore v1 รองรับ `resourceType`: `member`, `relationship` เท่านั้น; ชนิดอื่นต้องมี retention/ADR/route เพิ่มและไม่ใช้ wildcard.
- **ยังเปิด (ไม่ใช่ naming conflict แต่ต้องมีข้อเท็จจริง/การตัดสิน):** string max length ต่อ field/query, cursor expiry, `limit` ต่อ endpoint ที่แคบกว่า 20/100, `TreePdfExport.options`, `uploadAuthorization` mechanism/provider, realtime TTL/cursor/buffer (v1 candidate อยู่ใน [board-realtime-contract-draft.md](board-realtime-contract-draft.md)), rate-limit ตัวเลข (provisional D5e), Ops20 alert/timezone ของการแสดงผล/แจ้งเตือน, OQ-11/OQ-12/OQ-13 proofs, และขอบเขตโควตาของ preserved Capsule หลังลบ Family (ไม่รับอัปโหลดสื่อใหม่ v1 ตาม ADR-0042 แล้ว).

## 9. Trace

- [api-field-conventions.md](api-field-conventions.md), [api-parameter-register.md](api-parameter-register.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-capability-contract.md](api-capability-contract.md), [api-trace-matrix.md](api-trace-matrix.md), [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md), ticket 21.
- **ไม่มี product decision ใหม่; v1 freeze candidate ด้านชื่อ/ค่า wire บันทึก 2026-12-22; ยังไม่ final freeze/ไม่มี runtime proof; ไม่ resolve ticket 19; ไม่เริ่ม code.**
