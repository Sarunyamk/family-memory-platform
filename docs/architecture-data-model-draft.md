# Architecture และ Logical Data Model — ร่างสำหรับ Phase 0.3

อัปเดต 2026-12-22 — เอกสารประกอบ [ticket 19](../.scratch/product-docs/issues/19-api-contract.md)/Phase 0.3 ตาม [requirements](requirements.md), [permissions](permissions.md), ADRs และ contract ร่าง. **stack/library เบื้องต้นยืนยันแล้ว (ADR-0035: Next.js/Vercel, Prisma/Neon, Cloudflare R2/DO, Better Auth — ยังรอ OQ-13/proof) แต่ entity/field/constraint ทั้งหมดยังเป็นข้อเสนอเชิง logic ยังไม่ freeze schema**; ไม่ใช่ schema จริง ไม่มี migration/runtime test.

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
| Media | id, familyId?, uploaderId, type image/video, purpose, status, primaryKey/bytes/dimensions/duration, sourceMetadata{name?,photoDate?,tagMemberIds?}, revision, hiddenState/consentState, createdAt | ไฟล์หลักเว็บหนึ่งไฟล์ (JPEG/PNG หรือ MP4 ที่เก็บ); ไม่เก็บ raw original ถาวร; source metadata ไม่เปลี่ยน audience/owner |
| MediaUpload | id, uploaderId, familyId, contextType/contextId, purpose, status, tempKeys[], expiresAt, declared metadata?, duplicateCandidates? | pending→uploading→processing→ready/failed/cancelled/expired; failed cleanup 24 ชม.; ไม่มี upload ลอยเข้าคลังกลาง |
| MediaVariant | id, mediaId, kind primary/thumbnail/preview/poster, storageKey, bytes, dimensions? | derived จาก primary ที่ยังเก็บ; access ตรวจสิทธิ์เดียวกับ primary |
| MediaReference | id, mediaId, ownerType/ownerId, placement?, sortOrder? | คงไฟล์เมื่อมี ref; hide/consent hold ไม่ลบ refs; cleanup ตรวจ ref ปัจจุบันทุกแหล่ง |
| Capsule | id, familyId?, ownerUserId, title, content{text?,mediaIds[]}, status draft/sealed/cancelled/deleted, revision, openAt?, sealedAt?, cancelledAt?, deletedAt?, preserved state?(OQ-08) | recipients เป็น User ใน Family ตอน seal; owner แก้ก่อนถึงกำหนดได้แม้ sealed; หลังถึงกำหนดล็อกการเขียน; delete permanent/no restore |
| CapsuleRecipient | capsuleId, recipientUserId, openedAt? | unique (capsuleId,recipientUserId); openedAt เมื่อ content โหลดสำเร็จเท่านั้น; ไม่มี read receipts; frozen recipients คงหลัง Family ถูกลบตาม OQ-08 |
| CapsuleNotification | derived state (capsuleId, recipientUserId, openAt, sealedSnapshot?) | derived จาก sealed Capsule + recipient openedAt; ปิด popup ไม่ล้าง server state; ไม่มี body/thumbnail; LINE ภายหลัง |
| OnThisDayDismissal | userId, memoryId, precision day/month, roundKey, createdAt | unique(User,Memory,precision,roundKey); ซ่อนเฉพาะ User ต่อรอบ; round เปลี่ยนตรวจใหม่ |
| ExportJob | id, actorUserId, familyId?, kind user/family/tree_pdf, format, scope/options?, status pending/processing/ready/failed/expired, artifactKey?, expiresAt, createdAt, errorCode? | 1 active export ต่อ User (ต้อง freeze ว่า tree PDF นับร่วม); artifact 7 วัน; download ตรวจสิทธิ์/audit ทุกครั้ง; deletion ledger กัน restore |
| PrivacyRequest | id, type, requesterKind, requesterUserId?, subjectMemberId?, familyId?, channel, targetRefs[], summary?, state, assignedRole?, requestRevision, timestamps, outcome? | intake 3 ช่องทาง; mapping ไป action เดิม; ไม่ bypass rights/consent; duplicate open → 409; SLA 7 วันทำการ; audit no body |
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
- **Capsule:** draft → sealed → (cancel → draft/cancelled? ต้อง freeze)/deleted; หลังถึงกำหนด sealed = read-only; opened เป็น per-recipient record ไม่ใช่ status กลาง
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

## 6. สิ่งที่ยังเปิดก่อน freeze schema/architecture

- Schema/field types/indexes/migration/seed + S1–S11 — stack ยืนยันแล้ว (ADR-0035) แต่ยังต้อง freeze schema; auth Better Auth + OQ-13 proof; realtime Cloudflare DO + WebSocket (lease/expiry/token/replay buffer ยังเปิด); media Sharp/FFmpeg proof; ER details
- Media processing implementation/quality/decoded bounds, cleanup/reservation/reconciliation schedule (OQ-04), URL/export mechanism proof (OQ-07), storage/GB/free-tier (OQ-11), backup capacity/operator/drill (OQ-12)
- Capsule preserved-state representation/cancel-after-Family-delete behavior (D1/OQ-08), privacy flow owner/SLA/retention (D2), audit event tiers (D3), guard audit (D4), threshold/rate/TTL final values
- **ไม่มี product decision ใหม่ในเอกสารนี้; stack/library เลือกตาม ADR-0035 แล้ว; schema/field/index ยังไม่ freeze; ไม่ resolve ticket 19/20/21.**
