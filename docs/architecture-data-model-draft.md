# Architecture และ Logical Data Model — ร่างสำหรับ Phase 0.3

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

> **สถานะ 2026-12-26:** physical Prisma schema + migrations ถูก implement แล้วใน `prisma/schema.prisma` + ADRs (0048–0050, 0074–0078) และอยู่ระหว่าง Phase 2–5; เอกสารนี้เป็น logical model/reference ไม่ใช่ schema ปัจจุบันทั้งหมด — ถ้อยคำ “ยังไม่ใช่ Prisma schema/migration” ด้านล่างเป็นสถานะก่อน implement.

อัปเดต 2026-12-22 — เอกสารประกอบ [ticket 19](../.scratch/product-docs/issues/19-api-contract.md)/Phase 0.3 ตาม [requirements](requirements.md), [permissions](permissions.md), ADRs และ contract ร่าง. **stack/library เบื้องต้นยืนยันแล้ว (ADR-0035: Next.js/Vercel, Prisma/Neon, Cloudflare R2/DO, Better Auth — ยังรอ OQ-13/proof); sign-off D1–D5 (ADR-0036–0039) บันทึกแล้ว; §5.1 มีข้อเสนอ schema-level S1–S11 (2026-12-22) เพื่อ review/freeze — ยังไม่ใช่ Prisma schema/migration และไม่มี runtime test**.

## 1. ภาพรวมชั้นระบบ (logical)

```mermaid
flowchart LR
  C[Web Client: Family/Member/Boards/Memories/Media/Should] --> API[HTTP API: auth/me/admin/families]
  C <--> RT[Realtime logical channel: Board rooms]
  API --> AUTH[Session/Auth local invite+passphrase]
  API --> DB[(Relational core store logic)]
  API --> OBJ[(Object storage: retained media/artifacts)]
  API --> JOBS[Internal jobs: cleanup/export/notification/backup/retention]
  API --> AUD[Audit/Idempotency records]
  JOBS --> DB
  JOBS --> OBJ
```

- stack/บริการที่ยืนยัน 2026-12-22 (ADR-0035): Next.js full-stack บน Vercel Hobby, Prisma + Neon Postgres, Cloudflare R2 object storage, Cloudflare Durable Objects + WebSocket realtime, Better Auth (OQ-13 proof pending) — logical boundary นี้ยังใช้ตรวจ invariant/สิทธิ์ก่อน implementation/schema freeze
- Client ไม่ถือเป็น source of truth ของสิทธิ์/saved state; Server ตรวจ session/account/membership/role/ownership/visibility/time/consent/quota ทุกคำสั่ง; realtime ต้อง re-evaluate ตาม [board-realtime-contract-draft.md](board-realtime-contract-draft.md)

## 2. Logical entities และ key relations

| Entity (logical) | Field สำคัญ (ข้อเสนอ) | Relation/invariant หลัก |
| --- | --- | --- |
| User | id, username (unique), status active/inactive, platformRole?, accountRevision, recovery codes hash, createdAt | เป็นบัญชีเข้าใช้แยกจาก Member; Active ต้องมี Family ≥1 (ยกเว้น pending/unactivated); ห้าม Active SA คนสุดท้ายหาย/ถูกระงับ |
| Session | id/hash, userId, rememberDevice, absoluteExpiresAt, idleExpiresAt, revokedAt | server-side revoke ได้ทันที; 30d+14d remembered / 12h+1h non-remembered; logout/reset/Inactive ตัดทันที |
| RecoveryCode | id, userId, codeHash, batchId, usedAt?, createdAt | 10 รหัส/ชุด ใช้ครั้งเดียว ≥128 bits แสดงครั้งเดียว; ตั้งรหัสใหม่/ใช้แล้วเพิกถอนชุดเดิม; ไม่เก็บ plaintext |
| AuthThrottleCounter (logical) | key (account/IP/token), windowStart, count, lockedUntil? | rate-limit login/invite/reauth/actions; ไม่ใช้ IP เป็นตัวแทน User/ไม่ล็อกทั้งครอบครัวจาก Wi-Fi เดียวกัน; ที่เก็บจริง/provider เปิด |
| Invitation | id, tokenHash, activationCode hash/attempts, familyId, memberId?, targetUserId?, roles[], status, expiresAt, consumedAt/revokedAt, createdBy | token 24h single-use, ผิด 5 ครั้งเพิกถอน; Owner เชิญ User เดิมด้วย username exact; accepted/revoked/expired/declined; เก็บ record 30 วัน |
| Family | id, name, timezone, settingsRevision, authorizationRevision, treeRevision, storage ceiling/revision?, createdAt | เป็นขอบเขตหลักของข้อมูลในระบบ; ลบ Family ต้องกัน Active User ≥1 Family; sealed Capsule คงตาม OQ-08 |
| Group | id, familyId, name, description?, ownerMemberId?, revision | กลุ่มแบนใน Family เดียว; GO 1 คน/กลุ่มต้องเป็น Member ที่ผูก User; ไม่ใช่ tenant |
| Membership | id, familyId, userId, roles[] (family scope), createdAt | role additive; ไม่มี self-leave Family; ถอด membership ต้องไม่ทำให้ Active เหลือศูนย์ Family |
| GroupMembership | groupId, userId, roles[] (group scope) | เฉพาะ User ที่เป็นสมาชิก Family แล้ว; ออกกลุ่มไม่กระทบ Family/กลุ่มอื่น; last-GO guard |
| CapabilityOverride | id, familyId, userId, capability, scope family/group, groupId?, effect allow/deny, reason?, updatedBy, timestamps | เฉพาะ catalog 7 รายการ; FO ตั้ง/ถอนเฉพาะ non-FO; SA ได้ทุก target รวม FO; พ้น membership ลบ override + audit; ไม่มี auto-expire |
| CreationGrant | id, issuedBy, issuedToUserId?, familyId?, status, consumedAt?, revokedAt? | single-use, ไม่หมดอายุเอง, ใช้แล้ว/ถอนแล้วใช้ซ้ำไม่ได้; consume + create Family atomic |
| Member | id, familyId, nickname, alias?, birthYear?, birthYearUnknown, deathYear?, lifeStatus, occupation?, hobbies?, catchphrase?, likes?, dislikes?, bio?, portraitMediaId?, cardImageMediaId?, ownerUserId?, custodianUserId?, profileRevision, custodyRevision, deletedAt? | Member ไม่มี User ได้; Member ผูก User ได้ 1:1 ภายใน Family; soft delete 30 วัน; ไม่เก็บชื่อจริง/full birth date; Profile ownership ตาม ADR-0016 |
| ProfileHelper | memberId, userId, status, confirmedAt? | helper เป็น User ที่ยังอยู่ใน Family; มอบต่อไม่ได้; หลังผูกบัญชีเจ้าของต้องยืนยันรายชื่อ |
| Relationship | id, familyId, kind parent_child/partner, fromMemberId, toMemberId, subtype, roleLabel?, startedYear?, endedYear?, deletedAt? | parent_child from=parent→child; partner คู่เดียวต่อคู่; reject self/duplicate/cross-family/parent cycle; soft delete/restore ตรวจ invariants |
| GenerationState | memberId, overrideValue? | คำนวณจากกราฟทุกครั้งยกเว้น override; recompute ลูกหลานเมื่อ edge เปลี่ยน |
| SiblingOrder | familyId, parentSetKey, orderedChildMemberIds[] | permutation ของลูกในกลุ่ม parent set; สมาชิกใหม่ท้าย; canonical key ต้อง freeze |
| TreeRoot | familyId, groupId?, rootMemberIds[1-2] | Family root ตั้งโดย FO; Group root ตั้งโดย GO; ก่อนลบ root ต้องเปลี่ยน reference ก่อน |
| Quota | familyId, userId, feature boards/memories/capsules, ceiling, revision | count quota per User/Family; ลด ceiling ไม่ลบของเดิม; ปรับ/อนุมัติ atomic กับ pending request |
| QuotaRequest | id, familyId, userId, feature, requestedCeiling, status, grantedCeiling?, decidedBy?, timestamps, revision | one pending per user/family/feature; request ceiling = total ใหม่ไม่ใช่บวกเพิ่ม; approve/reject/direct adjust ตรวจ current state |
| StoragePool | familyId, ceilingBytes?, usedBytes (derived), pendingBytes (derived), revision | bytes/physical accounting แยกจาก count; reservation/cleanup ตาม OQ-04/OQ-11 |
| Board | id, familyId, name, description?, theme, creatorUserId, revision, spaceRevision, status active/archived, archivedAt?, createdAt | ทุกสมาชิก active เห็นทุกบอร์ด; ไม่มี private/group board; creator/FO จัดการตาม ADR-0017/0018 |
| BoardObject | id, boardId, type, payload, transform x/y/width/height/rotation, layer, locked?, creatorUserId, revision | 5 ชนิด; object ต้องอยู่ในขอบแผ่น; lock/busy/archived guards; credit immutable |
| Reaction | objectId, userId, value like/dislike, updatedAt | unique (objectId,userId); sticker ไม่มี reaction; counts/names กรองสิทธิ์ผู้ชม |
| ActiveEditSession | id, objectId, actorUserId, connectionId, expiresAt, releasedAt? | หนึ่ง active editor ต่อ object รวม User เดียวหลายหน้า; release ตอน save/cancel/หลุด/archive/delete/revoke |
| Memory | id, familyId, creatorUserId, workingDraft, draftRevision, publishedEdition?, publishedRevision?, statusRevision, status | working draft แยก live edition; published audience Family/หนึ่งกลุ่ม; archived readonly; delete permanent/no restore |
| MemoryScene | id, memoryId, position, mediaId?, text?, mediaType? | 1 รูปหรือ 1 คลิปต่อฉาก (ไม่มีฉากข้อความล้วน); รวม ≤20 รูป+2 คลิป/10 นาที; ลำดับใช้ร่วม preview/player |
| MemoryPublishedEdition | memoryId, publishedRevision, snapshot fields/scenes[] | คงฉบับผู้ชมจน publish ใหม่; unpublish/archive/delete มีผลกับ live edition |
| MemoryTagGuard | memoryId, memberId, tagged?, selfUntaggedAt?, reconsentAt? | หลัง self-untag ห้าม tag กลับจนเจ้าตัวกดยินยอมใหม่; ไม่ข้าม draft เก่า/retry/publish |
| Like | memoryId, userId, createdAt | unique (memoryId,userId); current rights กำหนดการแสดง/นับ; ไม่มี dislike |
| Media | id, familyId?, uploaderId, type image/video, purpose, status, primaryKey/bytes/dimensions/duration, sourceMetadata{name?,photoDate?,tagMemberIds?}, revision, visibility/consentHold, createdAt | ไฟล์หลักเว็บหนึ่งไฟล์ (JPEG/PNG หรือ MP4 ที่เก็บ); ไม่เก็บ raw original ถาวร; source metadata ไม่เปลี่ยน audience/owner |
| MediaUpload | id, uploaderId, familyId, contextType/contextId, purpose, status, tempKeys[], expiresAt, declared metadata?, duplicateCandidates? | pending→uploading→processing→ready/failed/cancelled/expired; failed cleanup 24 ชม.; ไม่มี upload ลอยเข้าคลังกลาง |
| MediaVariant | id, mediaId, kind primary/thumbnail/preview/poster, storageKey, bytes, dimensions? | derived จาก primary ที่ยังเก็บ; access ตรวจสิทธิ์เดียวกับ primary |
| MediaReference | id, mediaId, ownerType/ownerId, placement?, sortOrder? | คงไฟล์เมื่อมี ref; hide/consent hold ไม่ลบ refs; cleanup ตรวจ ref ปัจจุบันทุกแหล่ง |
| Capsule | id, familyId?, originalFamilyId, ownerUserId, title, content{text?,mediaIds[]}, status draft/sealed/cancelled/deleted, revision, openAt?, sealedAt?, cancelledAt?, familyDeletedAt?, deletedAt? | recipients เป็น User ใน Family ตอน seal; owner แก้ก่อนถึงกำหนดได้แม้ sealed; หลังถึงกำหนดล็อกการเขียน; cancel ปกติกลับ draft; Family ถูกลบ + cancel = `cancelled` owner-only A1-editable (D1/ADR-0036); delete permanent/no restore |
| CapsuleRecipient | capsuleId, recipientUserId, openedAt? | unique (capsuleId,recipientUserId); openedAt เมื่อ content โหลดสำเร็จเท่านั้น; ไม่มี read receipts; frozen recipients คงหลัง Family ถูกลบตาม OQ-08 |
| CapsuleNotification | derived state (capsuleId, recipientUserId, openAt, sealedSnapshot?) | derived จาก sealed Capsule + recipient openedAt; ปิด popup ไม่ล้าง server state; ไม่มี body/thumbnail; LINE ภายหลัง |
| OnThisDayDismissal | userId, memoryId, precision day/month, roundKey, createdAt | unique(User,Memory,precision,roundKey); ซ่อนเฉพาะ User ต่อรอบ; round เปลี่ยนตรวจใหม่ |
| ExportJob | id, actorUserId, familyId?, kind user/family/tree_pdf, format, scope/options?, status pending/processing/ready/failed/expired, artifactKey?, expiresAt, createdAt, errorCode? | 1 active export ต่อ User (ต้อง freeze ว่า tree PDF นับร่วม); artifact 7 วัน; download ตรวจสิทธิ์/audit ทุกครั้ง; deletion ledger กัน restore |
| PrivacyRequest | id, type, requesterKind, requesterUserId?, subjectMemberId?, familyId?, channel, targetRefs[], summary?, state, assignedRole?, requestRevision, timestamps, outcome? | intake 3 ช่องทาง; mapping ไป action เดิม; ไม่ bypass rights/consent; duplicate open → 409; SLA 7 วันตามปฏิทิน; audit no body |
| AuditEvent | auditEventId, occurredAt, action, actorUserId, actorRoleSummary, familyId?, groupId?, targetType, targetId, outcome, reason?, requestId, changeSummary? | immutable/append-only (ข้อเสนอ); retention 1 ปี; FO เห็น Family ตน/SA ทั้งหมด; ไม่มี secret/body; generic envelope + event-specific changeSummary |
| IdempotencyRecord | keyHash, actorId, action, targetFingerprintHash, state, status/resourceId/revision/errorCode, createdAt, expiresAt | unique fingerprint; replay ตามสิทธิ์ปัจจุบัน; minimal result only; cleanup ตาม TTL K1/K2 (ตัวเลขยังไม่ freeze) |
| DeletionLedger/Tombstone | entityType, entityId, familyId?, deletedAt, permanent, requestId, restoredAt? | ใช้ purge/backup/restore กันคืน Board/Memories/Capsule ที่ลบถาวร; blind restore ใช้ deletedAt/owner/refCount แบบ metadata-only |

### 2.1 ER diagram ร่าง (logical, ยังไม่ freeze field/type/index)

```mermaid
erDiagram
  USER ||--o{ SESSION : has
  USER ||--o{ RECOVERYCODE : owns
  USER ||--o{ MEMBERSHIP : joins
  FAMILY ||--o{ MEMBERSHIP : has
  FAMILY ||--o{ GROUP : has
  GROUP ||--o{ GROUPMEMBERSHIP : has
  USER ||--o{ GROUPMEMBERSHIP : in
  FAMILY ||--o{ MEMBER : has
  USER |o--o| MEMBER : links
  MEMBER ||--o{ PROFILEHELPER : helpers
  FAMILY ||--o{ RELATIONSHIP : has
  MEMBER ||--o{ RELATIONSHIP : endpoints
  FAMILY ||--o{ BOARD : has
  BOARD ||--o{ BOARD_OBJECT : contains
  BOARD_OBJECT ||--o{ REACTION : receives
  FAMILY ||--o{ MEMORY : has
  MEMORY ||--o{ MEMORYSCENE : scenes
  MEMORY ||--o{ MEMORYPUBLISHEDEDITION : publishes
  MEMORY ||--o{ MEMORYTAGGUARD : tags
  FAMILY ||--o{ MEDIA : stores
  MEDIA ||--o{ MEDIAUPLOAD : processed_from
  MEDIA ||--o{ MEDIAVARIANT : derived
  MEDIA ||--o{ MEDIAREFERENCE : referenced_by
  FAMILY ||--o{ CAPSULE : has
  USER ||--o{ CAPSULE : owns
  CAPSULE ||--o{ CAPSULERECIPIENT : recipients
  FAMILY ||--o{ QUOTA : limits
  USER ||--o{ QUOTAREQUEST : requests
  USER ||--o{ EXPORTJOB : requests
  USER ||--o{ PRIVACYREQUEST : submits
  FAMILY ||--o{ AUDITEVENT : records
  USER ||--o{ IDEMPOTENCYRECORD : owns
```

- แผนภาพนี้เป็น logical overview เท่านั้น; field/constraint/index/relation resolution ต้อง freeze ตาม §2/§5 (S1–S11) — stack/DB/provider เลือกแนวทางแล้ว (ADR-0035) แต่ schema/field/type/index ยังไม่ freeze

## 3. State machines สำคัญ (logical)

- **Member/Relationship:** active → soft-deleted (30 วัน, restore ได้ถ้า invariant ผ่าน) → purged; Board/Memories/Capsule รายตัว delete = permanent ทันที (ไม่มี restore/trash)
- **MediaUpload:** pending → uploading → processing → ready/failed/cancelled/expired; retry/cancel ตาม state; cleanup temp 24 ชม.; ready เท่านั้นที่ใช้ในเนื้อหา
- **Memory:** working draft ↔ published (live edition) → archived (readonly) → unpublish/archive กลับ draft/แก้ต่อ; delete permanent; Like/tag guards แยกจาก status
- **Capsule:** draft → sealed → (cancel ปกติก่อนถึงกำหนด → กลับ draft คงเนื้อหา/ผู้รับ ต้องตั้งเวลา/seal ใหม่; หลัง Family ถูกลบ cancel → `cancelled` owner-only cancelled draft แก้/ลบได้ตาม D1/ADR-0036) → deleted (permanent/no restore); หลังถึงกำหนด sealed = read-only; opened เป็น per-recipient record ไม่ใช่ status กลาง; sealed Capsule ที่ Family ถูกลบและยังไม่ถึงกำหนดคง `sealed` + internal `familyDeletedAt`/`originalFamilyId` ตาม OQ-08/S7
- **PrivacyRequest/Export/QuotaRequest/Invitation/CapabilityOverride:** ตาม state ที่ระบุใน [api-privacy-request-flow.md](api-privacy-request-flow.md), [api-access-export-contract.md](api-access-export-contract.md), [api-action-contract.md](api-action-contract.md), [api-capability-contract.md](api-capability-contract.md)

## 4. Cross-cutting invariants (ต้องบังคับทุก action)

1. **Identity/auth:** User กับ Member คนละ entity; Member ไม่มี User ไม่ login/ไม่ใช่ actor; 1 User ผูกได้ 1 Member ต่อ Family; session/role/authorization ตรวจจาก server เสมอ
2. **Family/roles:** Active User ≥1 Family; FO ≥1 คน; Active SA ≥1 คน; GO 1 คน/กลุ่ม; role additive + capability allow/deny เฉพาะ catalog; last-owner/last-SA/last-GO/Family invariant ต้องกัน race ใน transaction
3. **Graph:** reject self/duplicate/cross-family/cycle; >2 biological parent หรือ partner ที่เป็นญาติเลือด warn+confirm ไม่ block; partner คู่เดียว; root deletion reference guard; override generation ไม่ถูกคำนวณทับ
4. **Quota/storage:** count quota (5/5/5 เริ่มต้น รวม draft/archive/sealed) แยกจาก bytes/storage pool; media caps 20 รูป+2 คลิป/10 นาที; lowering ceiling ไม่ลบของเดิม; storage เต็มบล็อก upload ใหม่แต่ไม่บล็อกดู/แก้/ลบ; ลบ container คืน count ทันทีแต่ bytes หลัง cleanup จริง; reservation กันเกิน/quota ติดลบ
5. **Media/reference:** source audience ต้องครอบคลุม target; คลังไม่มี direct source-delete/audience change; hide/consent hold คงไฟล์/ref; unhide ผ่าน consent hold; cleanup ลบเฉพาะเมื่อไม่มี refs ทุกสถานะ + retention ครบ; shared media อยู่ต่อ
6. **Memories/Life Book:** published edition แยก draft; audience Family/หนึ่งกลุ่มที่ creator อยู่; Like/ชื่อผู้ถูกใจกรองสิทธิ์ปัจจุบัน; archived readonly; self-untag/re-tag guard; Life Book derive จาก published+archived ตามสิทธิ์ ไม่สร้าง entity หนังสือแยก; Event Date precision ไม่เดา
7. **Boards/realtime:** บอร์ด Family-wide ไม่มี private/group; active edit 1 คน/object; commands atomic ordered + revision/precondition; archive=readonly; delete=permanent/no restore; presence ephemeral ไม่เก็บ draft; draft local 24 ชม. ตรวจสิทธิ์ก่อนคืน/ส่ง
8. **Capsule/time:** ใช้ server time + Instant; timezone เปลี่ยนไม่เลื่อน openAt; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา; recipient frozen+Active; openedAt per recipient หลัง content สำเร็จ; Family ถูกลบ preserve ตาม OQ-08; ไม่มี break-glass
9. **Privacy/export/audit/restore:** export/FO scope ตามสิทธิ์ผู้ขอ + download ตรวจสิทธิ์ทุกครั้ง (7 วันเป็น artifact); audit ไม่มี body/secret/URL, retention 1 ปี; blind restore metadata-only/no extra rights; privacy request ทำงานผ่าน action เดิม; permanent delete ไม่คืนผ่าน backup/restore ledger
10. **Error/projection/race:** 404 generic ไม่เปิด existence; 403 copy ตาม ADR-0006; token/receipt fields ตาม field conventions; unknown fields reject; idempotency/revision/authorization/time check แยกกัน; in-flight/retry ต้อง re-evaluate latest state

## 5. Schema-level questions ที่ต้องตัดสินก่อนเขียน ER/migration

| # | คำถาม | ทางเลือก/ข้อเสนอ | ต้อง freeze กับ |
| --- | --- | --- | --- |
| S1 | รูปแบบ ID/ timestamp/ revision | ID opaque (UUID/ULID ฯลฯ ตัดสินตาม stack); Instant เก็บ UTC; revision เป็น integer increment หรือ opaque token — ต้อง freeze | architecture/library |
| S2 | Published edition ของ Memory | ข้อเสนอ: `Memory` เป็น container/working draft + แถว `MemoryPublishedEdition` immutable ต่อ revision; เก็บเฉพาะ edition ปัจจุบันหรือเก็บประวัติย้อนหลังต้อง freeze (audit/restore/rollback) | API/stories/QA |
| S3 | MediaReference | ข้อเสนอ: ตาราง ref ชัดเจน (ownerType/ownerId) อัปเดต transactional กับ owner + cleanup claim/delete state + unique constraint; ทางเลือกคำนวณจาก owner tables (เสี่ยง race) | OQ-04/Ops20/QA |
| S4 | Quota/storage accounting | ข้อเสนอ: count/usage ledger + reservation rows + pending cleanup bytes แยก; unique pending QuotaRequest; ต้อง freeze วิธี reconcile กับ entity rows | OQ-04/OQ-11/Ops20 |
| S5 | GroupMembership/roles | ข้อเสนอ: membership + role assignment (array หรือ join table) แยก Family/Group scope; capability override unique `(familyId,userId,capability,scope,groupId-or-null)` — NULL uniqueness ต้องจัดการ | permissions/API freeze |
| S6 | Audit/idempotency storage | ข้อเสนอ: append-only audit (immutable) + idempotency records minimal result/TTL cleanup index; partition/retention 1 ปี; ต้อง freeze immutability/keys | Ops20/QA/CAP-OV-10 |
| S7 | Capsule preserved | ข้อเสนอ: เก็บ capsule + frozen recipient/openedAt แยกจาก Family membership โดยมี marker/ตาราง preservation + deletion ledger; public status representation ต้อง freeze (D1) | OQ-08/Ops20 |
| S8 | PrivacyRequest fields | SLA pause/reason/outcome/staff assignment/internal note? ข้อเสนอ: ไม่เก็บ internal note ที่มีข้อมูลส่วนตัวเกินจำเป็น; SLA fields ตาม flow §8 ต้อง freeze | D2/Ops20 |
| S9 | Board command/event log | ข้อเสนอ: command identity + committed result/sequence/retention (K1 + commandId) + snapshot version; ไม่เก็บ raw draft/preview | ADR-0019/0020/QA/Ops |
| S10 | Export/invalidation | ข้อเสนอ: ExportJob + artifact metadata + invalidation/revocation watermark หรือ rebuild policy; download audit record; deletion ledger | OQ-07/RF-03/QA |
| S11 | Deletion ledger/tombstone | ขอบเขต entity types/fields (permanent vs soft delete), retention/immutability, ใช้ purge/restore/backup filtering | OQ-04/07/08/09/Ops20 |

## 5.1 ข้อเสนอ freeze schema S1–S11 (2026-12-22) — ยังต้อง review/proof ก่อน final

> หลักร่วม: PostgreSQL บน Neon + Prisma 7 (ตรวจ version/adapter ก่อน pin); Prisma model PascalCase/field camelCase และ map ชื่อจริงเป็น snake_case (`@@map`/`@map`); enum เก็บค่าตาม wire (lowercase snake_case) เพื่อลด mapping; FK ระบุ `onDelete/onUpdate` ชัดเจนทุกเส้น; **ไม่เก็บไฟล์/body ใน DB** (ไฟล์อยู่ใน R2; DB เก็บ metadata/key/ref); migration SQL เพิ่ม partial unique index/check constraint/trigger ที่ Prisma schema แสดงไม่ได้; ยังไม่มี schema/migration จริงหรือการรันทดสอบ.

| # | ข้อเสนอ freeze | เหตุผล/ข้อควรระวัง/หลักฐานที่ต้องมี |
| --- | --- | --- |
| **S1** | **ID:** UUID v4 (`uuid` native) จาก `gen_random_uuid()`/Prisma `uuid()`; เป็น opaque string ใน API/URL; token (session/invite/activation/recovery/idempotency key) สุ่ม ≥128 bits (แนะนำ 256) และเก็บเฉพาะ hash; object key สุ่มแยกจาก id. **เวลา:** `DateTime @db.Timestamptz(3)` UTC (ms) + API RFC3339 UTC; EventDate แยก `eventYear` (พ.ศ.), `eventMonth?`, `eventDay?` + `precision` (`unknown`/`year`/`month`/`day` โดย `month`=เดือน+ปี, `day`=วัน+เดือน+ปี ตาม field/enum conventions) ไม่เดาค่า; system time ตาม D5c. **Revision:** integer counters เริ่ม 1, bump เฉพาะ commit สำเร็จ, ตรวจ `expected<Unit>Revision` ใน transaction (conditional update/row lock/SERIALIZABLE retry เมื่อหลายแถว); bump parent scope revisions ใน transaction เดียวกัน; **ไม่ใช้ ETag/If-Match ใน v1** — conflict → 409 `REVISION_CONFLICT`; revision fields ตาม contract (เช่น Family `settingsRevision`/`authorizationRevision`/`treeRevision`, Board `revision`/`spaceRevision`, BoardObject `revision`, Memory `draftRevision`/`publishedRevision`/`statusRevision`, Member `profileRevision`/`custodyRevision`, PrivacyRequest `requestRevision`, Quota `revision`) — ชื่อสุดท้าย freeze กับ API | UUIDv4 พอสำหรับขนาดนี้และไม่ต้องเพิ่ม dependency/ส่วนขยาย; หลีกเลี่ยง sequential id ที่เดา/เรียงได้; row lock/Serializable ต้องทดสอบ race (quota/graph/last-owner/capsule/export); timestamp precision ตรงกับ API; ตรวจ `gen_random_uuid()`/partial index/trigger บน Neon ตอนตั้ง environment; ไม่มี runtime test |
| **S2** | **Published edition ปัจจุบันแบบ 1:1:** `MemoryPublishedEdition` หนึ่งแถวต่อ `Memory` (snapshot fields + `publishedRevision`) และ `MemoryPublishedScene` เป็น child แถวเรียงลำดับ (mediaId/text/mediaType) สำหรับผู้ชม; `Memory` + `MemoryScene` เป็น working draft; publish/re-publish แทนที่ edition + published scenes ใน transaction เดียว; unpublish/archive เก็บ edition ปัจจุบันไว้; ลบ Memory ถาวรลบ edition/scenes/refs; **ไม่เก็บประวัติ edition เก่าใน v1** (audit เก็บ publish/unpublish; ถ้าต้องการ version history ต้องมี ADR/ตารางใหม่) | ลดความซับซ้อน/พื้นที่; ป้องกันการเห็น draft ปน published; normalized published scenes ทำให้ MediaReference/cleanup ตรง; ต้องทดสอบ publish/unpublish/archive/re-publish/deletion + refs + Like/tag guard |
| **S3** | **`MediaReference` เป็นแหล่งนับ ref:** `id`, `mediaId` FK `Restrict`, `ownerType` enum, `ownerId` uuid (polymorphic ไม่มี FK), `slotKey` string (เช่น `single`, `portrait`, `card`, `cover`, `scene:{n}`, `capsule:{n}`), `createdAt`; unique `(ownerType, ownerId, slotKey)` + index `mediaId`; owner rows ยังเก็บ mediaId เพื่อ render; service แก้ owner + refs ใน transaction เดียว; hide/consent hold ไม่ลบ ref; cleanup ตรวจ ref ทุก owner type/status ก่อนลบ; **reconciliation job** เทียบ owner rows ↔ refs และรายงาน/ซ่อมพร้อม audit | polymorphic ไม่มี DB FK จึงต้องมี invariant tests/transaction + reconcile; owner types ที่รองรับ: `board_object_image`, `member_portrait`, `member_card_image`, `memory_draft_scene`, `memory_published_scene`, `capsule_content`; export artifact ไม่ใช่ ref; cleanup proof Ops20/QA21 |
| **S4** | **Count quota:** `Quota` ต่อ `(familyId,userId,feature)` (`feature`: board/memory/capsule) เก็บ `ceiling`, `revision`; count คำนวณจาก domain rows ใน transaction ใต้ lock ของ quota row (draft/archive/sealed/cancelled draft นับ; permanent delete แล้วไม่นับ) — ไม่เก็บ count ค้าง; ค่าเริ่มต้น 5/5/5 สร้าง lazily; ลด ceiling ไม่ลบของเดิม; `QuotaRequest` เก็บ `requestedCeiling` (ยอดรวมใหม่) + `openKey? @unique` กัน pending ซ้ำ, approve/reject/direct adjust atomic + audit. **Bytes:** `StoragePool` ต่อ Family (`ceilingBytes BigInt?`, `usedBytes BigInt`, `reservedBytes BigInt`, `pendingCleanupBytes BigInt`, `revision`) + `StorageReservation` (`kind`, `refId`, `bytes BigInt`, `expiresAt`, `state`); upload/export/processing จองก่อน, finalize/release/expire ใน transaction; ตรวจ `used+reserved+new ≤ ceiling`; bytes คืนเฉพาะหลัง physical delete สำเร็จ; reconciliation job คำนวณใหม่จาก file rows/reservations; export artifact แยก tracked/reservation ตามนโยบาย Ops20/OQ-11 (fields รองรับ) | ต้องล็อก quota/pool row กัน oversubscription; BigInt serialize ใน API ต้อง freeze encoding (number/string) ตอน field freeze; policy ว่า export artifact นับ Family cap หรือไม่ + reservation/reconcile cadence เป็น Ops20/QA21; tests QT/CLEAN/PARAM |
| **S5** | **Roles:** `User.platformRole?` เก็บเฉพาะ platform role (enum `platform_super_admin`); `Membership.roles` เป็น enum array `FamilyRole[]` (`family_owner`/`family_editor`/`family_viewer`) unique `(familyId,userId)`; `GroupMembership.roles` เป็น `GroupRole[]` (`group_owner`/`group_editor`/`group_viewer`) unique `(groupId,userId)`; service บังคับอย่างน้อย 1 role/ไม่มีซ้ำ/Group ต้องเป็น Family member; role-only powers ไม่อยู่ใน override. **CapabilityOverride:** `familyId,userId,capability` enum 7 รายการ, `scope` (`family`/`group`), `groupId?`, `effect` (`allow`/`deny`), `reason?`, `updatedByUserId`, timestamps + **`scopeKey` string non-null** (`'family'` หรือ groupId) + unique `(familyId,userId,capability,scopeKey)`, check `(scope='family' AND groupId IS NULL) OR (scope='group' AND groupId IS NOT NULL)`; ลบ override เมื่อพ้น membership; ไม่มี auto-expire; audit ใน transaction | ใช้ array เพราะ role additive ชุดเล็กและลด join; ถ้าต้อง role metadata ภายหลังค่อย normalize; `scopeKey` เลี่ยง NULL uniqueness ของ Postgres และ Prisma จัดการ unique ได้; partial unique index เป็นทางเลือกแต่ไม่เลือก; ต้องทดสอบ FO target guard/last-owner/Group member + partial/check constraint (raw migration) |
| **S6** | **Audit:** `AuditEvent` append-only ตาม envelope + event-specific `changeSummary` (JSONB ที่ redact ที่ write); actor/system job แยกผ่าน field ภายในที่ freeze กับ API (actorUserId nullable + system identity); index `(familyId, occurredAt)`, `(occurredAt)`, `(targetType,targetId)`; เขียนใน transaction เดียวกับ mutation (audit ล้มเหลว = mutation rollback); ห้าม UPDATE/DELETE จาก app role — ใช้ DB trigger/privilege + purge role สำหรับ retention 1 ปี (batch ตาม occurredAt); ไม่ partition ใน v1; **Idempotency:** `IdempotencyRecord` เก็บ `keyHash` (ไม่เก็บ key ดิบ), `actorScope`, `action`, `requestHash`, unique `(actorScope, action, keyHash)`, `state` (`processing`/`completed`), `leaseUntil`, minimal result fields (`resultStatus`, `resultResourceId?`, `resultRevision?`, `errorCode?`, `resultJson?` แบบไม่มี secret/URL), `expiresAt` ตาม K0–K3 (K0 ไม่เก็บ; K1 24 ชม.; K2 7 วัน accepted baseline; K3 ตามโดเมน); cleanup index `expiresAt`; replay ตรวจสิทธิ์ปัจจุบันก่อนคืนผล; in-flight lease 60s → 409 + `Retry-After` | D3 tiers กำหนด event subset; event/field/action names ต้อง freeze กับ API; partition/immutability/purge ต้องพิสูจน์ Ops20/QA21 (CAP-OV-10 ฯลฯ); no raw key/secret/signed URL; race tests idempotency/lease/cleanup |
| **S7** | **Capsule preserved:** `Capsule` เก็บ `originalFamilyId` UUID (immutable, ไม่ FK เพื่อไม่ให้ Family deletion ถูก block), `familyId?` FK `SetNull`, `familyDeletedAt?`, `ownerUserId` FK `Restrict`, `title`, `text?`, state (`draft`/`sealed`/`cancelled`), `openAt?`, `sealedAt?`, `cancelledAt?`, revision, timestamps; media refs เป็น `capsule_content` slot; `CapsuleRecipient` (`capsuleId`, `recipientUserId`, `addedAt`, `openedAt?`, unique คู่) ไม่ FK กับ Membership/Family; **ไม่ cascade Media/MediaReference ตอนลบ Family**; Family deletion ตั้ง `familyId=null`, `familyDeletedAt=now` ให้ capsule ที่ยังไม่ถึงกำหนด/ cancelled draft; D1: cancel ตอน `familyDeletedAt != null` → `state=cancelled` owner-only แก้/ลบได้ ไม่ re-seal/ไม่เพิ่มผู้รับ/ไม่แจ้งเตือน/ไม่เปิดตามกำหนดเดิม/นับโควตาจนลบ; normal cancel (Family ยังอยู่) → `draft` ตาม CAP-19/20; ไม่มีผู้รับ eligible เหลือคงถึงกำหนดแล้ว purge; notification derives จาก capsule/openedAt (ไม่มี body/thumbnail; ไม่มีตาราง notification ถ้า derive ได้) | ต้องพิสูจน์ retention/ref cleanup ไม่ลบ media ของ preserved capsule/cancelled draft; deletion ledger/tombstone กัน backup restore คืน capsule ที่ลบ; ทดสอบ race due/cancel/delete/Family delete/Inactive-reactivate; schema/field/route/CAP-RS/Ops20/QA21 proof ยังเปิด |
| **S8** | **PrivacyRequest:** `id`, `type` enum (`access_export`/`correction`/`deletion`/`hide`/`consent_withdraw`/`other`), `requesterKind` (`user`/`member_without_user`/`contact`), `requesterUserId?`, `subjectMemberId?`, `familyId?`, `submittedByUserId?`, `channel`, `summary?` (plain text จำกัด, ไม่เก็บ body/เอกสาร/อีเมลเต็ม), `state` enum ตาม flow, `assignedToUserId?` (SA/ผู้รับมอบหมาย), `slaTargetAt?`, `slaPausedAt?`/`slaResumedAt?`/`slaPauseReason?` (pause awaiting ครั้งเดียว), `firstResponseAt?`, `closedAt?`, `outcomeCode?`, `outcomeSummary?`, `requestRevision`, timestamps; `PrivacyRequestTarget` child rows (`resourceType`, `resourceId`) สำหรับ targetRefs; `openKey String? @unique` (hash ของ subject/type/targets) กันคำขอเปิดซ้ำ; ไม่มี internal notes/ไฟล์แนบฟรี; retention metadata/audit 1 ปีหลังปิด + purge/redact | D2 accepted (ADR-0037); SLA 7 วันตามปฏิทิน (168 ชม.) pause awaiting ครั้งเดียวตาม [ADR-0041](adr/0041-privacy-sla-calendar-days.md); route/field/enum เป็น v1 candidate; เขตเวลา/รูปแบบแสดงผล/alert Ops20; purge/redact + audit proof; ห้ามเก็บข้อมูลเกินจำเป็น; สิทธิ์ SA/FO/Editor ตรวจ service + audit |
| **S9** | **Board/realtime:** committed state/`Board`/`BoardObject`/reaction/layer ฯลฯ อยู่ใน Neon ตาม revision ปกติ; **`BoardCommand`** เก็บ command identity/ผลขั้นต่ำ (`commandId` UUID, `boardId`, `actorUserId`, `action`, `requestHash`, `resultRevision`, `resultResourceId?`, `errorCode?`, `createdAt`, `expiresAt`) เพื่อ retry/ตรวจผลเดิม; **`ActiveEditSession`** (`id`, `boardId`, `objectId`, `actorUserId`, `connectionId`, `acquiredAt`, `expiresAt`, `releasedAt?`) + partial unique index หนึ่ง active ต่อ object (`WHERE released_at IS NULL`); **ไม่มี BoardEvent log ถาวรใน Neon v1** — event sequence/cursor buffer อยู่ใน Cloudflare DO room แบบ bounded/ephemeral, snapshot จาก Neon; cursor เก่า/ไม่รู้ → `SNAPSHOT_EXPIRED` แล้วโหลด snapshot ใหม่; presence/draft/preview ไม่เก็บใน DB; cleanup session หมดอายุ/release ตาม disconnect/revoke/archive/delete | ต้องพิสูจน์ handshake/snapshot+stream/ordering/replay buffer/DO restart/database transaction กับ race; exact TTL/timeout/field names freeze กับ API19/QA21; DO ไม่ใช่ source of truth ของ committed content; ไม่เก็บ raw draft/preview |
| **S10** | **ExportJob:** `id`, `actorUserId`, `familyId?`, `kind` (`user`/`family`/`tree_pdf`), `format` (`zip`/`pdf`), `options Json?` (validated), `status` (`pending`/`processing`/`ready`/`failed`/`expired`), `artifactKey?` (R2 private), `artifactBytes BigInt?`, `artifactSha256?`, `expiresAt` (7 วัน), `invalidatedAt?`, `invalidationReason?`, `errorCode?`, timestamps; partial unique index active ต่อ actor (`pending`/`processing`/`ready` จนหมดอายุ — ทุก kind รวม tree PDF) → 409 `EXPORT_ALREADY_ACTIVE`; download route ตรวจสิทธิ์ปัจจุบัน/state/expiry ทุกครั้ง; invalidate เมื่อสิทธิ์/เนื้อหาเปลี่ยน (consent/hide/delete/deletion ledger) และ cleanup ลบ artifact หลัง 7 วัน/expired; ไม่เก็บ static URL/token; capture `sourceRevision`/metadata ที่ต้องใช้ revalidate ตาม Ops/API proof | active status set/one-per-user semantics ต้องยืนยันกับ API freeze/QA; invalidation watermark/rebuild algorithm ยังต้อง freeze (fields รองรับ); storage accounting policy Ops20/OQ-11; ต้องทดสอบ URL-EXP-05–10/CLEAN-09 |
| **S11** | **DeletionLedger (append-only events):** `id`, `entityType`, `entityId`, `familyId?`, `actorUserId?`, `kind` (`soft_delete`/`restore`/`purge`/`permanent_delete`), `occurredAt`, `requestId?`, `metadata Json?` (ไม่มีเนื้อหา/secret; เช่น refCount/owner); index `(entityType,entityId,occurredAt)`, `(familyId,occurredAt)`; ใช้ purge/cleanup/backup restore filtering; permanent delete ไม่คืนจาก backup/restore; retention ของ ledger อย่างน้อยจนกว่า backup/restore window ทั้งหมดหมดอายุ (Ops20 กำหนด; fields/rules รองรับ); ไม่มี FK polymorphic; soft-deleted rows ยังมี `deletedAt` ใน domain + ledger event | Ops20 ต้อง freeze retention horizon/backup restoration filter; ต้องทดสอบ Board/Memories/Capsule permanent delete, sealed capsule OQ-08, export artifact, privacy deletion races; ledger append/immutability คล้าย audit |

## 6. สิ่งที่ยังเปิดก่อน freeze schema/architecture

- ข้อเสนอ S1–S11 ใน §5.1 ต้อง review/freeze กับ API/architecture/Ops20/QA21; ยังไม่มี Prisma schema/migration/seed จริง; field/enum/route names สุดท้ายยังต้อง freeze; auth Better Auth + OQ-13 proof; realtime Cloudflare DO + WebSocket (lease/expiry/token/replay buffer ยังเปิด); media Sharp/FFmpeg proof; ER details
- Media processing implementation/quality/decoded bounds, cleanup/reservation/reconciliation schedule (OQ-04), URL/export mechanism proof (OQ-07), storage/GB/free-tier (OQ-11), backup capacity/operator/drill (OQ-12)
- D1–D4 และ D5a–e baseline บันทึกแล้ว (ADR-0036–0039); ที่ยังต้องปิด: ค่า TTL/timeout/field/route/enum สุดท้าย, mechanism/proof, rate-limit numbers หลัง Ops20/QA21 วัดจริง, ปฏิทิน/timezone SLA, immutable audit/backup ledger proof และ OQ-11/OQ-12/OQ-13
- **D1/OQ-08 route และ accounting ที่ยังเปิด:** preserved Capsule หลัง Family ถูกลบไม่มี route ใน RF-05 เดิม (family-scoped ใช้ไม่ได้เมื่อ Family ถูกลบ) — ข้อเสนอ RF-11 `/api/me/capsules/...` อยู่ใน [api-route-freeze-inventory.md](api-route-freeze-inventory.md) และ [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md) §2.1; **ตัดสินแล้ว v1:** ไม่รับอัปโหลด/เพิ่มสื่อใหม่เข้า cancelled draft และไม่มี route media-uploads ของ preserved capsule ([ADR-0042](adr/0042-cancelled-capsule-no-new-media-v1.md)); แก้ข้อความ/ลบ/เรียงสื่อเดิมเท่านั้น. **ยังเปิด:** ชื่อ route/field/guard สุดท้ายของ RF-11 (ยังไม่ sign-off) และขอบเขตโควตา/พื้นที่เมื่อ Family เดิมถูกลบ (S4/S7/RF-01/02)
- **ไม่มี product decision ใหม่ในเอกสารนี้; stack/library ตาม ADR-0035; sign-off D1–D5/Theme ตาม ADR-0036–0040; schema/field/index ยังไม่ freeze; ไม่ resolve ticket 19/20/21.**
