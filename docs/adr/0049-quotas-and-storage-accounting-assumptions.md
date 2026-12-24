# ADR-0049 — Quotas, count usage, and storage accounting assumptions (IT-012)

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (`2102bae`…`3f031f4` แยก 5 topic; GitHub Actions run `51513736101` success; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md))
เกี่ยวข้อง: [ADR-0007](0007-privacy-consent-retention-export-deletion.md), [ADR-0030](0030-default-creation-quotas-and-admin-overrides.md), [ADR-0031](0031-confirmed-permanent-container-deletion.md), [ADR-0038](0038-audit-tiers-and-capability-guard-boundaries.md), [ADR-0048](0048-media-foundation-r2-and-processing-assumptions.md), [quotas.md](../quotas.md), [api-action-contract.md](../api-action-contract.md) §6, [api-reference-cleanup-contract.md](../api-reference-cleanup-contract.md), [architecture-data-model-draft.md](../architecture-data-model-draft.md) S4

## บริบท

IT-012 ต้องปิดรากฐานโควตาจำนวนและพื้นที่ไฟล์ต่อจาก IT-010: schema/count quota ต่อ User/Family/ฟีเจอร์ (ค่าเริ่มต้น 5/5/5), คำขอ/อนุมัติ/ปฏิเสธ/ยกเลิก/ปรับตรง, storage pool/reservation ของ Family และ routes ตามกลุ่ม G. ยังไม่มีโมเดล Board/Memories/Capsule (ทำให้ count usage จริงยังคำนวณจากตารางเหล่านั้นไม่ได้) และค่าตัวเลข GB/เพดานพื้นที่รวมระบบยังเปิดใน OQ-11/Ops20. ADR นี้บันทึกข้อสมมติระดับ implementation เพื่อให้ตรวจ/แก้ก่อน commit โดยไม่ถือว่าปิด runtime gates หรือกำหนดค่าตัวเลขที่ยังไม่ยืนยัน.

## สิ่งที่ implement ใน slice นี้

1. **Schema/migration `20261224010000_it012_quotas_storage`:**
   - Enums `QuotaFeature` (`boards`/`memories`/`capsules`), `QuotaRequestStatus` (`pending`/`approved`/`rejected`/`cancelled`/`received`), `StorageReservationKind` (`media_upload`/`export_artifact`), `StorageReservationState` (`active`/`pending_cleanup`/`released`).
   - `Quota` unique `(familyId, userId, feature)` เก็บ `ceiling` (default 5), `revision`.
   - `QuotaRequest` เก็บ `requestedCeiling` (ยอดรวมใหม่), `reason?`, `status`, `grantedCeiling?`, `decidedByUserId?`, `decidedAt?`, `decisionReason?`, `closedAt?`, `openKey? @unique` (pending เดียวต่อ user/family/feature), `revision`, timestamps.
   - `StoragePool` ต่อ Family (`ceilingBytes BigInt?`, `usedBytes`, `reservedBytes`, `pendingCleanupBytes`, `revision`) + `StorageReservation` (`kind`, `refId` unique ต่อ kind, `state`, `bytes BigInt`, `expiresAt?`).
   - Check constraints ใน migration: จำนวนโควตา/ไบต์ไม่ติดลบ, `openKey` ไม่ null เฉพาะ `pending`, reservation `released` ต้อง `bytes = 0`.
2. **Domain:** `src/domain/constants/quotas.ts` (features/statuses/defaults 5/5/5, `QUOTA_MEDIA_CAPS` 20 รูป/2 คลิป/600 วิ, audit action names ตาม catalog), `src/domain/schemas/quota.ts` (Zod strict สำหรับ create/cancel/approve/reject/list/direct-adjust/view query/storage cap), `src/domain/quotas/quota-rules.ts` (remaining/can-create/ceiling-satisfies-request/storage-remaining), error codes `QUOTA_REQUEST_PENDING`, `STORAGE_CAP_EXCEEDED` และใช้ `QUOTA_COUNT_FULL`/`STORAGE_FULL` เดิม, idempotency actions `families.quotaRequests.*`, `families.quotas.adjust`, `families.storageCap.update`.
3. **Count quota service/routes:**
   - `GET /api/families/{familyId}/quotas?userId=` — สมาชิกดูของตน; FO/SA (หรือผู้ถือ `quota.manage` ผ่าน allow override) ดูของสมาชิกใน Family ได้; คืน `quotas[]` (`feature`, `used`, `ceiling`, `remaining`, `revision`), `mediaCaps`, `storage` pool summary; ไม่มีรายชื่อ/ไฟล์/private data.
   - `POST /api/families/{familyId}/quota-requests` (K2) — requester ยื่นให้ตัวเอง, `requestedCeiling` ต้องมากกว่า ceiling ปัจจุบัน, pending เดียว (`openKey` unique + advisory lock ต่อ Family), reason optional, audit `quota_request`.
   - `GET /api/families/{familyId}/quota-requests` — ผู้ขอเห็นเฉพาะของตน; FO/SA/quota.manage holder เห็นใน Family; filter `status`/`feature`/`userId`, signed cursor/limit ตาม pattern เดิม.
   - `POST .../quota-requests/{requestId}/cancel` (K2, requester เท่านั้น, pending เท่านั้น, `expectedRequestRevision?`) → `cancelled` + audit `quota_request_cancel`, ไม่แก้โควตา.
   - `POST .../quota-requests/{requestId}/approve` (K2, ต้องมี `quota.manage`/SA, `expectedRequestRevision`, `grantedCeiling`) → ใช้ `grantedCeiling` แทน ceiling เดิมของฟีเจอร์เดียว (ไม่บวกซ้อน), ปิด request เป็น `approved` + audit `quota_decision`.
   - `POST .../quota-requests/{requestId}/reject` (K2) → `rejected`, ไม่เปลี่ยน ceiling, reason optional, audit `quota_decision`.
   - `PUT /api/families/{familyId}/quotas/{userId}/{feature}` (K2, `quota.manage`/SA, `expectedRevision`, `ceiling`) → ปรับ ceiling เดิมให้เท่าค่าใหม่; ถ้ามี pending request ของเป้าหมาย/ฟีเจอร์นั้นและ `requestedCeiling <= ceiling ใหม่` ปิดเป็น `received` พร้อม `grantedCeiling` = ceiling ที่ปรับจริงใน audited transaction; ถ้ายังต่ำกว่า requested คง pending; audit `quota_change`.
   - `GET /api/admin/storage` (SA) — system tracked bytes/cap/remaining + pools ของทุก Family (metadata/bytes เท่านั้น ไม่มีไฟล์/เนื้อหา).
   - `PATCH /api/families/{familyId}/storage-cap` (K2, SA เท่านั้น, `expectedRevision`, `storageCapBytes`) → ตั้ง `StoragePool.ceilingBytes`; ตรวจ `<= SYSTEM_STORAGE_CAP_BYTES` ถ้าตั้งค่าไว้; audit `storage_cap_change`.
4. **Storage accounting/reservation service (`src/server/quotas/storage-accounting.ts`):**
   - ใช้ PostgreSQL advisory locks `storage:system` → `storage:family:{id}` ตามลำดับเดียวทุก mutation กัน oversubscription/race; `BigInt` ใน DB, แปลงเป็น JSON number ผ่าน safe-integer check.
   - `StoragePool` เก็บยอด `usedBytes` (ready media = ผลรวม `MediaVariant.bytes` รวม primary/derived), `reservedBytes` (upload ที่ยัง uploading/processing), `pendingCleanupBytes` (failed/cancelled ที่ temp ยังอยู่), `revision` bump ทุกครั้งที่ยอด/เพดานเปลี่ยน.
   - **Upload lifecycle integration (IT-010):**
     - `initiateMediaUpload` จองไบต์ `declaredByteSize ?? maxInputBytesForPurpose` (20MB/100MB ตาม purpose) ก่อนออก presigned URL; ถ้าเกินเพดาน Family/ระบบ → 409 `STORAGE_FULL` ก่อนสร้าง upload row.
     - `completeMediaUpload` ปรับ reservation เป็นไบต์จริงของ temp input หลัง fetch, ตรวจ/จอง peak `input + output` ก่อนเขียน derivative ลง storage, แล้วใน transaction เดียวกับการสร้าง `Media`/`MediaVariant` ปล่อย reservation และเพิ่ม `usedBytes = output` (ผลรวมทุก variant); ถ้า storage put/delete temp/DB ล้มเหลว จะ release/convert เป็น pending cleanup ตามว่า temp ยังอยู่หรือไม่; temp ถูกลบก่อน mark ready เหมือนเดิม.
     - `cancelMediaUpload`: ลบ temp ทันที; ถ้าสำเร็จ release reservation; ถ้าลบไม่ได้/ไม่มี storage adapter ย้ายเป็น `pending_cleanup` และคง tempKey ให้ cleanup job ลบภายหลัง.
     - `retryMediaUpload`: ลบ temp เก่า, renew reservation เป็น `declaredByteSize ?? max input`; ถ้าพื้นที่ไม่พอจะ release reservation เก่า (temp ถูกลบไปแล้ว) ล้าง tempKey และคืน 409 `STORAGE_FULL` โดยไม่ค้างไบต์.
     - `cleanupExpiredMediaUploads`: หลังลบ temp สำเร็จจึง release `pending_cleanup`/active reservation (bytes คืนเฉพาะหลัง physical delete สำเร็จ); ถ้าลบ object ไม่สำเร็จคง key/pending ไว้รอบถัดไป.
   - **System cap:** `SYSTEM_STORAGE_CAP_BYTES` optional ใน `src/server/env.ts` (`parseStorageEnv`/`getStorageEnv` ตรวจเฉพาะค่านี้โดยไม่บังคับ secrets); ถ้าไม่ตั้ง = ยังไม่มีเพดานรวมระบบ (ไม่แต่งตัวเลข GB เอง); ตั้งได้เมื่อ Ops20/OQ-11 ตกลงค่า; ตรวจผลรวมทุก pool + reservation ข้าม Family.
   - **Reconciliation hook:** `reconcileFamilyStoragePool` recompute `usedBytes` จาก `MediaVariant` ของ ready media ใน Family และ `reservedBytes`/`pendingCleanupBytes` จาก reservation rows (internal; ยังไม่มี scheduler).
5. **Count usage/enforcement hooks:**
   - `resolveQuotaUsage` ค่าเริ่มต้นคืน 0 สำหรับทุกฟีเจอร์จนกว่า Board/Memories/Capsule models จะถูกเพิ่ม (มี test override hook); `assertQuotaAllowsNewItem` เป็น helper ให้โมดูลสร้าง container ใน transaction ภายหลัง (lock `quota-family:{id}`, ตรวจ `used < ceiling` ไม่งั้น 409 `QUOTA_COUNT_FULL`); `QUOTA_MEDIA_CAPS` เปิดเป็นค่ากลางให้โมดูลบังคับ 20 รูป/2 คลิป/600 วิ.
   - `quota.manage` ตรวจผ่าน capability evaluation (preset FO + allow/deny override; SA ผ่าน platform role); การปฏิเสธ/ถอนสิทธิ์มีผลกับ request/approve/reject/adjust และ authorizeReplay ทันที.
   - ทุก mutation ใช้ `Idempotency-Key` K2 required, envelope เดิม, fresh session (reauth window เดิม), guard Origin, audit append-only; replay ตรวจสิทธิ์/สมาชิกภาพ/ตัวตนปัจจุบัน; `assignments` ของ direct/approve ไม่บวกซ้อนและไม่ bump/audit ซ้ำเมื่อ replay.

## ข้อจำกัด/สิ่งที่ยังต้องทำต่อ

- **ยังไม่มี Board/Memories/Capsule models:** count usage ทั้งหมดเป็น 0 ใน production routes; ยังไม่มีการบังคับ count ceiling/คืนโควตาในโมดูลจริง หรือ media caps 20+2/10 นาที (expose ค่า/helper เท่านั้น); เมื่อสร้างโมดูลต้องแทน `resolveQuotaUsage` ด้วยการ sum แถวจริงทุกสถานะ (draft/archive/sealed/cancelled draft) และเรียก `assertQuotaAllowsNewItem` ใน transaction สร้าง; การลบถาวรสำเร็จต้องคืน count ทันที, bytes คืนเมื่อ cleanup จริง.
- **Storage cap ตัวเลขจริงยังไม่กำหนด (OQ-11/Ops20):** `StoragePool.ceilingBytes` nullable; `SYSTEM_STORAGE_CAP_BYTES` optional/unset; ยังไม่มีการตั้งค่า production/Free-tier capacity proof; ลด family cap ต่ำกว่า usage ทำได้และบล็อกเฉพาะ upload/reservation ใหม่ (ไฟล์เดิมอ่าน/แก้/ลบได้ตามสิทธิ์); PATCH ใช้ `expectedRevision` ของ pool ซึ่ง bump ทุก ledger change (อาจ conflict ระหว่างมี upload ค้าง; ต้อง re-read แล้วลองใหม่).
- **ยังไม่มี scheduler/Ops20:** cleanup hook เป็นฟังก์ชันภายใน ไม่มี cron จริง; reconciliation เป็น hook; orphan objects/DB-pool drift จาก crash ระหว่างสลับ transaction/storage ต้องรอ reconciliation job; `Media` ที่ familyId ถูก SetNull (sealed Capsule หลังลบ Family OQ-08) และ export artifact ยังไม่นับใน Family pool; `StorageReservationKind.export_artifact` ยังไม่ถูกใช้จนกว่า IT-017.
- **Count API projections:** ยังไม่มี endpoint list สมาชิกทั้งหมดพร้อม quotas (ปัจจุบันดูราย `userId`/ของตน; ต้องมี membership listing/UI ภายหลัง); `GET quotas` คืน storage pool ของ Family ให้สมาชิกที่ดู quotas เห็น (ไม่รวมไฟล์/ชื่อไฟล์) — ต้อง freeze การแสดงผลกับ UI/QA; admin storage แสดงเฉพาะ Family ที่มี pool row (ยังไม่รวม Family ที่ไม่เคยมี upload) แต่ system totals ครอบ pool ทั้งหมด.
- **Quota membership lifecycle:** ยังไม่ auto-cancel pending quota request หรือลบ/โอน quota เมื่อ membership ถูกถอด/reactivate; approval ตรวจว่า requester ยังเป็นสมาชิก; direct adjust ตรวจ target membership; cancel ต้องเป็นสมาชิกปัจจุบัน.
- **Runtime proof:** unit/integration ใช้ synthetic DB/dev + in-memory storage; ยังไม่ทดสอบ race จริงหลาย instance ที่ระดับ PostgreSQL isolation (advisory locks + transactions ผ่าน integration tests บางส่วน), free-tier capacity, latency/Neon, UI/rate-limit (rate-limit สำหรับ quota routes ยังไม่เพิ่ม; D5e ตัวเลขยังไม่ freeze), R2 จริง.
- Audit actions ใช้ชื่อ catalog เดิม (`quota_request`, `quota_request_cancel`, `quota_decision`, `quota_change`, `storage_cap_change`) — sync/freeze field names กับ audit catalog/QA21 ต่อ.

## ผลกระทบ

- ไม่เปลี่ยนข้อกำหนดผลิตภัณฑ์ 5/5/5, 20 รูป+2 คลิป/10 นาที, แยก count/bytes, storage กองกลาง Family, SA-only GB cap, FO/SA ปรับจำนวนรายบุคคล, คำขอ pending เดียว/ไม่หมดอายุ/อนุมัติแทนที่/ปรับตรงปิด received.
- ขั้นถัดไปหลัง IT-008 (committed `297d61f`…`f3e75b5`, CI `51537732431` success): IT-009 — เริ่มช่วง 3A tree read/layout API + performance dataset 300/1,000 members ก่อน UI slices (เริ่ม UI slice 0 ตามกฎ incremental UI), IT-011 media library/reuse/refs, IT-015 เติม Life Book resolver/tag/consent และ quota usage resolvers ของ Board/Memories/Capsule; UI slices แยกทีละส่วน.
