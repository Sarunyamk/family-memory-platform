# Storage cap / storage request (OQ-11/OQ-12) — decision brief & scope draft

สถานะ: confirmed 2027-01-01 (D2.1–D4.3 ใช้ค่าเริ่มต้นที่แนะนำ) — increment 1 backend/schema/API implemented + verified + committed 2027-01-01 (code `6478cc0`; docs commit แยก topic) (ADR-0197); increment 2 SA `/admin/storage` UI + decimal utilities implemented + verified + committed 2027-01-01 (code `0854317`; docs commit แยก topic) (ADR-0198); increment 3 FO storage request UI + decimal display implemented + verified + committed 2027-01-01 (code `f05c519`; docs commit แยก topic) (ADR-0199)
> ยืนยัน 2027-01-01: ผู้ใช้ตอบ `ok` ยอมรับค่าเริ่มต้น D2.1–D4.3 — increment 1 (backend/schema/API) implemented + verified + committed 2027-01-01 (code `6478cc0`; docs commit แยก topic) (ADR-0197); increment 2 (SA `/admin/storage` UI + decimal utilities) implemented + verified + committed 2027-01-01 (code `0854317`; docs commit แยก topic) (ADR-0198); increment 3 (FO storage request UI + decimal display) implemented + verified + committed 2027-01-01 (code `f05c519`; docs commit แยก topic) (ADR-0199)
วันที่: 2027-01-01
อ้างอิง: [quotas.md](../../docs/quotas.md), [storage-planning.md](../../docs/storage-planning.md), [ADR-0030](../../docs/adr/0030-default-creation-quotas-and-admin-overrides.md), [ADR-0032](../../docs/adr/0032-web-image-primary-and-video-admission.md), [ADR-0045](../../docs/adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md), [ADR-0049](../../docs/adr/0049-quotas-and-storage-accounting-assumptions.md), [open-questions.md](../../docs/open-questions.md) OPEN-02/OQ-11/OQ-12, [api-action-contract.md](../../docs/api-action-contract.md) §6, `src/server/quotas/storage-accounting.ts`, `src/server/quotas/storage-administration.ts`, `src/features/quotas/components/family-storage-card.tsx`

## 1. บริบท / ข้อกำหนดที่ freeze แล้ว (ไม่ถามซ้ำ)

- **OQ-11 (free-tier/storage):** งบ 0 บาท, ไม่มี billing/paid upgrade/auto approve; ใช้แนวทาง Cloudflare R2/Vercel/Neon free-tier; **ตัวเลข GB/Family cap/system cap และ capacity proof ยังเปิด** (OPEN-02/OQ-11)
- **OQ-12 (backup):** นโยบาย freeze แล้วตาม [ADR-0045](../../docs/adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md) — media ของจริง 1 + สำเนาสำรอง 1 ชุด, DB weekly 2 snapshots, RPO ≤7 วัน/RTO เป้า 24 ชม.; **capacity/operator/restore drill ยังเปิด** (OPEN-02) ไม่ใช่ decision ของ brief นี้
- **D5b (2026-12-22):** เก็บ bytes เป็น integer จริง; **แสดง/ระบุ MB/GB แบบ decimal** (1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes); การปัดเศษ/เพดาน GB ยังต้องกำหนด
- **พื้นที่ไฟล์เป็นกองกลางของ Family** ใช้ร่วมกันทุกสมาชิก ไม่แบ่ง GB รายคน; จำนวนรายการยังนับต่อ User/Family/ฟีเจอร์ (5/5/5 เดิม)
- **Super Admin เท่านั้นปรับเพดานพื้นที่ Family** ภายใต้เพดานรวมระบบ; Family Owner ดูแลการใช้/ขอเพิ่มได้แต่ปรับ GB เองไม่ได้ (ถ้าถือ SA ด้วยใช้สิทธิ์ SA); Family Owner/สมาชิกไม่เห็นข้อมูล/file ของ Family อื่น
- **พื้นที่เต็ม:** บล็อกอัปโหลด/จองไฟล์ใหม่ด้วย `STORAGE_FULL` แยกจาก `QUOTA_COUNT_FULL`; ยังดู/แก้/ย้าย/ลบของเดิมตามสิทธิ์; ไม่เพิ่มจำนวน/ขายพื้นที่/auto upgrade
- **นโยบายไฟล์:** รูปฉบับเว็บ ≤2048px/≤2MB, input รูป ≤20MB, วิดีโอ ≤100MB และ ≤10 นาที; 20 รูป + 2 คลิปต่อ Memories/Capsule; Board ไม่จำกัดจำนวนวัตถุแต่ยังคิด bytes
- **นโยบาย backup:** media 1+1 = ประมาณ 2× พื้นที่ media หลัก; R2 free allowance ตามเอกสาร planning/ops = 10 GB-month (ต้องพิสูจน์จริงใน Ops20/Phase 6 ไม่ใช่ผลผ่านจาก brief นี้)

## 2. สิ่งที่มีในโค้ดแล้ว (IT-012 / ADR-0049)

- Schema/migration `20261224010000_it012_quotas_storage`: `StoragePool` (`ceilingBytes BigInt?`, `usedBytes`, `reservedBytes`, `pendingCleanupBytes`, `revision`), `StorageReservation` (`active`/`pending_cleanup`/`released`, `bytes BigInt`, `expiresAt?`), `QuotaRequest` (เฉพาะ count `boards`/`memories`/`capsules`, `requestedCeiling Int`), audit action `storage_cap_change`
- `src/server/quotas/storage-accounting.ts`: advisory locks `storage:system` → `storage:family:{id}`; upload reservation/commit/release/renew; `usedBytes` = ผลรวม `MediaVariant.bytes` ของ ready media; `pendingCleanupBytes` = temp ที่ยังลบไม่สำเร็จ; ตรวจเพดาน Family และ `SYSTEM_STORAGE_CAP_BYTES` (env optional; ถ้าไม่ตั้ง = ไม่จำกัดระบบ) ก่อนจองทุกครั้ง
- `src/server/quotas/storage-administration.ts` + routes:
  - `PATCH /api/families/{familyId}/storage-cap` — SA fresh session, `K2`, `{ storageCapBytes, expectedRevision }` → ตั้ง `StoragePool.ceilingBytes` (ต้อง ≤ system cap ถ้าตั้ง), conflict 409, audit `storage_cap_change`, ลดต่ำกว่า usage ได้
  - `GET /api/admin/storage` — SA only → system usage (used/reserved/pending/total/cap/remaining) + pools ของทุก Family ที่มี row (metadata/bytes เท่านั้น)
- `src/server/env.ts`: `SYSTEM_STORAGE_CAP_BYTES` optional, parse เป็น decimal string 0..safe integer
- UI `/families/[familyId]/quotas`: `FamilyStorageCard` แสดงใช้ไป/จองไว้/รอคืนพื้นที่/เพดาน/คงเหลือ **เป็นจำนวนไบต์ตรง ๆ** + note "เฉพาะผู้ดูแลระบบแพลตฟอร์มจึงปรับเพดานพื้นที่ได้"
- Count quota flow เดิม (IT-012/ADR-0179): คำขอราย User/Family/ฟีเจอร์, pending เดียว, reason ≤500, ไม่หมดอายุ, approve/reject/cancel, direct adjust ปิด `received` เมื่อถึง/เกินยอดที่ขอ, K2, audit แยก actions

## 3. ช่องว่างที่ยังต้องทำ (เป้าหมายของ increment ชุดนี้)

1. **ไม่มีค่าเริ่มต้นเพดาน Family:** `ceilingBytes` เป็น `null` = ไม่จำกัด Family (ใช้ได้แค่ system cap) — ขัดหลัก "ทุก Family ต้องมีเพดานตั้งต้น/เคารพเพดานรวมระบบ"; ไม่มี backfill pool เดิม; `GET /api/admin/storage` ไม่แสดง Family ที่ยังไม่มี pool row
2. **ไม่มีค่าตั้งต้น system cap ใน production:** env optional/unset; ยังไม่มีตัวเลข product cap ที่ตกลง (OQ-11) — ต้องมี candidate + วิธีพิสูจน์กับ R2 free allowance
3. **ไม่มี storage request flow:** `QuotaRequest.feature` มีแค่ boards/memories/capsules และ `requestedCeiling Int` เก็บ bytes 4 GB ไม่พอ (Int สูงสุด ~2.1B); ไม่มีตาราง/API/audit/UI ให้ FO ขอเพิ่มพื้นที่ Family; `PATCH storage-cap` ปัจจุบันไม่ปิด pending storage request
4. **ไม่มี SA storage admin UI:** ยังไม่มีหน้าจอ SA ดู system usage/cap + ตั้งเพดานราย Family จาก `GET /api/admin/storage` / `PATCH .../storage-cap`; ไม่มี UI approve/reject storage request
5. **UI หน่วยยังเป็น bytes ล้วน:** `FamilyStorageCard` แสดง `1,048,576 ไบต์` ไม่เป็น decimal MB/GB ตาม D5b; ไม่มี input แปลง MB/GB → bytes
6. **ยังไม่มี storage request table/status/audit fields และ tests/smoke**; audit `storage_cap_change` ยังไม่มี `closedRequestId/status`; `GET /api/admin/storage` อาจต้องรวม Family ที่ไม่มี pool row + รายการ pending requests

> หมายเหตุ: ตัวเลข/platform caps ใน brief นี้เป็น **ข้อเสนอ product cap** ไม่ใช่การรับรอง free-tier capacity; ต้องผ่าน Ops20/Phase 6 capacity proof และไม่มีการซื้อบริการ/อัปเกรดอัตโนมัติ

## 4. ข้อเสนอ scope / flow

### 4.1 ค่าเริ่มต้นและ semantics

- **Family default cap:** ทุก Family มี effective ceiling ชัดเจนเป็นค่าเริ่มต้น **500 MB decimal (500,000,000 bytes)**; Family ใหม่ได้ค่านี้; pool เดิมที่ `ceilingBytes = null` ถูก backfill เป็น 500,000,000 bytes; Family ที่ SA ตั้งค่าไว้แล้วไม่แก้; ไม่มีโหมด "Family ไม่จำกัด" (เพดานเป็น 0 ได้ = บล็อกอัปโหลดใหม่ทั้งหมด แต่ยังอ่าน/ลบของเดิมได้)
- **System cap:** ตั้งผ่าน `SYSTEM_STORAGE_CAP_BYTES` env เท่านั้น (ไม่มี UI แก้ system cap); production ต้องตั้งเป็น **4,000,000,000 bytes (4 GB decimal)** เป็น candidate แรก (เหลือ headroom จาก R2 10 GB-month สำหรับ backup 2× + temp/DB); dev/test ไม่ตั้งโดยปริยาย (integration tests ตั้งเองเมื่อทดสอบ cap) — ต้องพิสูจน์/ปรับได้หลัง Ops20 capacity proof
- **การนับ:** ใช้ semantics เดิม `usedBytes + reservedBytes + pendingCleanupBytes` ของทุก Family รวมกันเป็น `totalTrackedBytes` เทียบ system cap; `usedBytes` = ready media variant bytes; backup copy/DB dump/export artifact ยังไม่นับรวมใน Family pool ใน v1 (แต่ระบบ cap ตั้งเผื่อ headroom ไว้แล้ว) — ไม่เปลี่ยนสูตร accounting เดิมในรอบนี้
- **Admin overview:** `GET /api/admin/storage` แสดง **ทุก Family** (รวม Family ที่ยังไม่มี pool row โดยแสดง 0/default cap) + system summary + pending storage requests metadata (ไม่ใช่เนื้อหา/ไฟล์)
- **Effective ceiling:** `Pool.ceilingBytes` ที่ไม่มี row/ยังไม่เคยอัปโหลดต้องคืน/ใช้ default 500,000,000 bytes; การสร้าง Family/อ่าน quotas/admin storage ต้องสอดคล้องกัน; การลด cap ต่ำกว่า usage ทำได้ (เหมือนเดิม) และบล็อกเฉพาะ upload/reservation ใหม่

### 4.2 Storage request flow (แยกจาก count quota flow)

- **ตารางใหม่ `StorageRequest`** (หรือชื่อเทียบเท่า) ต่อ Family: `id`, `familyId`, `requesterUserId`, `requestedBytes BigInt`, `reason?` ≤500, `status` (`pending`/`approved`/`rejected`/`cancelled`/`received` — ใช้ชุดเดียวกับ `QuotaRequestStatus`), `grantedBytes BigInt?`, `decidedByUserId?`, `decidedAt?`, `decisionReason?`, `closedAt?`, `openKey @unique` (pending เดียวต่อ Family), `revision`, timestamps; index ตาม family/status; FK Family/User ตาม pattern count quota
- **ผู้ยื่น/ยกเลิก:** **Family Owner เท่านั้น** (รวมผู้ถือ role `family_owner` ใน Family นั้น; ถ้าเป็น SA ด้วยให้ใช้สิทธิ์ SA ปรับตรง/พิจารณาแทน); สมาชิกทั่วไปดู usage/cap/remaining ได้แต่ไม่มีฟอร์มขอ; ผู้ขอต้องเป็น FO ปัจจุบัน; คำขอ pending ยกเลิกได้โดย FO ปัจจุบัน (ถ้าไม่ใช่ FO แล้วต้องให้ SA reject/decide); ผู้ขอยื่นได้หนึ่ง pending ต่อ Family
- **ค่าในคำขอ:** `requestedBytes` = **เพดานรวมใหม่ของ Family** (ไม่ใช่ยอดเพิ่ม) ต้อง **มากกว่า effective ceiling ปัจจุบัน**; reason optional ≤500; ไม่มี auto-approve/auto-expire; ไม่มีการแจ้งเตือนนอกเว็บ (ไม่มี LINE/email) — แสดงผลบนหน้าเว็บ
- **การพิจารณา (SA เท่านั้น):**
  - `approve` ด้วย `grantedBytes` (SA เลือกเองได้ ต่ำกว่าที่ขอได้ แต่ต้อง **มากกว่า effective ceiling ปัจจุบัน** และ **≤ system cap** ถ้าตั้ง system cap) → ตั้ง `StoragePool.ceilingBytes = grantedBytes` (แทนที่ ไม่บวกซ้อน), ปิด request เป็น `approved` + `grantedBytes`, audit; bump pool revision
  - `reject` พร้อม `decisionReason?` ≤500 → ปิด `rejected`, ไม่เปลี่ยน ceiling
  - ต้องตรวจ `expectedRequestRevision` ของ request และ pool/ceiling ปัจจุบันใน transaction เดียว (advisory lock ต่อ Family + storage scope ตามลำดับเดิม), K2 Idempotency-Key required, conflict → 409 `REVISION_CONFLICT`/`STATE_CONFLICT`
- **Direct adjust (`PATCH /api/families/{familyId}/storage-cap`) — SA:**
  - ยังใช้ route เดิม + `expectedRevision` (pool revision) + K2; ตั้ง ceiling ≤ system cap; ลดต่ำกว่า usage ได้
  - ถ้ามี pending storage request ของ Family และ ceiling ใหม่ **≥ requestedBytes** → ปิด request เป็น `received` ด้วย `grantedBytes = ceiling ใหม่` ใน transaction/audit เดียวกัน (ไม่บวกเพิ่ม); ถ้า ceiling ใหม่ยังต่ำกว่า requested → request ยัง `pending`; audit `storage_cap_change` เพิ่ม `closedRequestId`, `closedRequestStatus`
  - เมื่อมี upload/reservation เปลี่ยน pool revision ระหว่างนั้น UI ต้อง reload/re-read แล้วลองใหม่ (409) — ไม่ใช้ค่าเก่าบวกซ้อน
- **Audit actions:** ใหม่ `storage_request`, `storage_request_cancel`, `storage_decision`; ใช้ `storage_cap_change` เดิม (เพิ่ม closed request fields); ไม่มี secret/content/ไฟล์ใน audit; targetType `storage_request`/`family`, targetId ตาม ID; actorRoleSummary ตาม pattern เดิม
- **Routes ที่เสนอ:** `POST /api/families/{familyId}/storage-requests` (FO, K2), `GET /api/families/{familyId}/storage-requests` (FO/SA ของ Family นั้น + SA platform; FO เห็นประวัติ Family ตน), `POST /api/families/{familyId}/storage-requests/{requestId}/cancel` (FO ผู้ขอ, K2), `POST /api/families/{familyId}/storage-requests/{requestId}/approve`/`reject` (SA, K2), คง `PATCH .../storage-cap` + `GET /api/admin/storage` (เพิ่ม requests pending/all ตามที่ตกลง)

### 4.3 UI / หน่วย

- **Shared formatter/parser:** แสดงพื้นที่เป็น decimal MB/GB ตาม D5b (ปัดเศษไม่เกิน 2 ตำแหน่ง ตัดศูนย์ท้าย เช่น `500 MB`, `1.5 GB`, `4 GB`; แสดง exact bytes เพิ่มได้ในวงเล็บ/tooltip); input ใช้ช่องตัวเลข + ตัวเลือกหน่วย **MB/GB** (ทศนิยมไม่เกิน 2 ตำแหน่ง) แปลงเป็น bytes integer (`Math.round`/BigInt หลังตรวจ) ก่อนส่ง API; server ยังรับ/เก็บ bytes integer เท่านั้น; validation 0 ≤ bytes ≤ `Number.MAX_SAFE_INTEGER` (และ ≤ system cap สำหรับ approve/cap; request ต้อง > current ceiling)
- **SA admin page ใหม่ `/admin/storage`** (SA-only, Server Component + client leaves ตาม pattern เดิม): แสดง system usage/cap/remaining + สถานะ cap; รายการ Family pools ทุก Family (ชื่อ/ใช้/จอง/รอคืน/เพดาน/คงเหลือ/revision) + ฟอร์มแก้ cap ต่อ Family (ยืนยัน/K2/409 reload); รายการ pending storage requests ทุก Family (ผู้ขอ/คำขอ/เหตุผล) + อนุมัติ (granted input)/ปฏิเสธ (reason) + conflict reload; link จาก `/account` (SA card) และ `/admin/accounts` header; ไม่มีข้อมูลไฟล์/เนื้อหา/ชื่อไฟล์
- **`/families/[familyId]/quotas`:**
  - `FamilyStorageCard` อัปเดตแสดง decimal + exact bytes; คงข้อมูล usage/reserved/pending/ceiling/remaining ให้สมาชิกทุกคนเห็นเหมือนเดิม
  - **FO** เห็นฟอร์ม "ขอเพิ่มพื้นที่" (จำนวนรวมใหม่ + หน่วย MB/GB + เหตุผล optional) + รายการ storage requests ของ Family (pending/approved/rejected/cancelled/received, cancel pending, granted แสดง) — ไม่มีปุ่มแก้ GB
  - **สมาชิกทั่วไป** เห็นการ์ด/ยอดเท่านั้น; **SA** เห็นลิงก์ไป `/admin/storage` (ไม่ใช้ฟอร์มขอแบบ FO) — ถ้า SA ต้องการปรับ/พิจารณาทำที่ `/admin/storage`
- **ไม่ทำในรอบนี้:** backup/restore scheduler, export artifact accounting (`IT-017`), orphan/consent cleanup (`IT-011/2C`), monitoring/log sink (`IT-016/Ops`), paid plan/billing, LINE/email, storage request attachments/quotas ต่อกลุ่มย่อย

### 4.4 ข้อตัดสินใจที่ต้องยืนยัน (D2.1–D4.3)

| # | เรื่อง | ข้อเสนอเริ่มต้น (แนะนำ) | ทางเลือก/ผลกระทบ |
| --- | --- | --- | --- |
| D2.1 | **เพดานเริ่มต้นของ Family + backfill** | **500,000,000 bytes (500 MB decimal)** สำหรับ Family ใหม่และ pool เดิมที่ `ceilingBytes = null`; ไม่มีโหมดไม่จำกัด; `GET /api/admin/storage` แสดงทุก Family (family ที่ไม่มี pool แสดง 0 + default cap) | 1 GB: เริ่มใจกว้างขึ้นแต่เหลือ headroom ต่อ system cap น้อยลง; ไม่ตั้ง default: ต้องพึ่ง system cap อย่างเดียว ขัดหลักเพดานตั้งต้น; ต้อง backfill + migration |
| D2.2 | **ค่า system cap (production candidate)** | **4,000,000,000 bytes (4 GB decimal)** ตั้งผ่าน `SYSTEM_STORAGE_CAP_BYTES`; dev/test ไม่ตั้งโดยปริยาย; production ต้องพิสูจน์กับ R2 free 10 GB-month/backup 1+1 ก่อน go-live | 4.5 GB (ใกล้ขอบ planning 4.5 GB แต่เหลือ margin น้อยลง), 5 GB (เสี่ยง free-tier), ตั้งหลัง Ops20 proof (ยังไม่มี cap production) — ห้ามถือเป็น free-tier proof |
| D2.3 | **ขอบเขตการนับ bytes ของ Family/system cap** | **คง semantics เดิม** `usedBytes (ready MediaVariant) + reservedBytes (upload active) + pendingCleanupBytes`; backup/DB dump/export artifact ไม่นับรวมใน Family pool ใน v1 (system cap ตั้งเผื่อ headroom) | รวม backup ใน system cap: ต้องรอ backup implementation/ประมาณพื้นที่จริง; แยก reserve สำหรับ backup: เพิ่ม complexity/Ops decision |
| D3.1 | **ใครขอ/ยกเลิก storage request** | **Family Owner เท่านั้น** (FO ปัจจุบันของ Family); สมาชิกทั่วไปดูยอดได้อย่างเดียว; SA ปรับตรง/พิจารณาแทน (ไม่ต้องยื่นขอ); คำขอ pending ยกเลิกได้โดย FO ปัจจุบัน | สมาชิกทุกคนยื่นได้: ตรงกับ count quota แต่ขัดหลัก FO ดูแลกองกลาง/เพิ่มภาระ SA; ต้องกำหนดสิทธิ์ยกเลิก |
| D3.2 | **ความหมาย/กติกาคำขอ storage** | `requestedBytes` = **เพดานรวมใหม่** ต้อง > effective ceiling ปัจจุบัน; pending เดียวต่อ Family; reason optional ≤500; ไม่หมดอายุ/ไม่ auto-approve; FO ยกเลิก pending ได้; SA approve `grantedBytes` (> current, ≤ system cap, ต่ำกว่าที่ขอได้) แทนที่ ceiling เดิม; reject reason optional; K2 + revision conflict | ใช้ยอด "ขอเพิ่ม" (increment): ต้องคำนวณ/บวกซ้อนเสี่ยงและต่างจาก count flow; approve ต่ำกว่า current: ไม่สมเหตุสมผล; หลาย pending: ต้องมี priority/รวมยอด |
| D3.3 | **Direct adjust ปิด pending request** | ถ้า SA ตั้ง cap ผ่าน `PATCH .../storage-cap` ≥ `requestedBytes` → ปิด pending เป็น **`received`** ด้วย `grantedBytes = cap ใหม่` ใน transaction/audit เดียวกัน; ถ้ายังต่ำกว่า → ยัง pending; audit `storage_cap_change` เพิ่ม `closedRequestId`/`closedRequestStatus` | ไม่ปิดอัตโนมัติ: คำขอค้างแม้ได้พื้นที่แล้ว (เหมือน count flow ที่ปิด received) — ไม่แนะนำ |
| D3.4 | **Audit actions/fields ของ storage request** | actions ใหม่ `storage_request`, `storage_request_cancel`, `storage_decision`; `storage_cap_change` เดิมเพิ่ม closed request fields; ไม่มี secret/ไฟล์/เนื้อหา; fields: requestedBytes/grantedBytes/status/revision/requesterUserId/deciderUserId | ใช้ `quota_request*` เดิมปนกับ count: แยก audit ยาก (เหมือน D1.8 recovery codes) — ไม่แนะนำ |
| D4.1 | **หน่วยแสดงผล/กรอกใน UI** | แสดง decimal MB/GB ตาม D5b (≤2 ตำแหน่ง ตัดศูนย์ท้าย) + exact bytes กำกับ; input เลข + หน่วย MB/GB (ทศนิยม ≤2 ตำแหน่ง) แปลงเป็น integer bytes ก่อนส่ง; server เก็บ/รับ bytes integer เท่านั้น | แสดง bytes ล้วนเหมือนเดิม: ไม่ตรง D5b/อ่านยาก; กรอก bytes ตรง: ตัวเลขใหญ่ผิดง่าย; หน่วย binary MiB/GiB: ขัด D5b decimal |
| D4.2 | **ตำแหน่ง UI ของ SA และ FO** | **หน้าใหม่ `/admin/storage`** SA-only (system overview + ทุก family pool + edit cap + storage requests approve/reject) + link จาก `/account` และ `/admin/accounts`; FO ฟอร์มขอ/รายการคำขอใน `/families/[familyId]/quotas` (FamilyStorageCard); สมาชิกทั่วไปดูยอด; SA ดู link ไป `/admin/storage` | ฝัง SA edit ใน FamilyStorageCard อย่างเดียว: ไม่มี system overview/รายการข้าม Family; เพิ่มใน `/admin/accounts`: หน้า admin เดิมยาวเกินไปและปน user/invite/recovery; ไม่มีหน้า admin ใหม่ = ไม่ผ่าน "ผู้ดูแลมีหน้าดูพื้นที่ใช้จริง/คงเหลือ" |
| D4.3 | **ช่องทางตั้ง system cap** | ตั้งผ่าน env `SYSTEM_STORAGE_CAP_BYTES` เท่านั้น (Ops config/runbook; `GET /api/admin/storage` แสดงค่า); ไม่มี UI/DB setting แก้ system cap | Admin UI/DB setting: ต้องเพิ่ม role/audit/config surface/Ops runbook และเสี่ยงตั้งเกิน free-tier; env ตรง ADR-0049 เดิม — แนะนำคงไว้ |

> หมายเหตุ: D3.4/D4.3 เป็นข้อเทคนิค/ops ที่เสนอตาม pattern เดิม; ถ้าไม่ระบุเป็นอย่างอื่นจะยึดข้อเสนอในตารางหลังได้ `ok`

## 5. Acceptance / tests (ร่าง)

- Unit: schemas bytes (BigInt-safe integers, max safe, strict fields), formatter/parser decimal MB/GB (0, 500 MB, 1.5 GB, 4 GB, exact bytes), storage request state rules, audit redaction/no bytes secrets
- Integration (dev DB): default cap สำหรับ Family ใหม่/Family ไม่มี pool/backfill; request create (FO only, pending unique, > current, reason too long, non-FO 403), cancel (FO requester only, terminal 409), approve/reject (SA only, granted validation/current/system cap, replaces ceiling, closes request, pool revision bump, audit), direct adjust closes `received` when ≥ requested and remains pending when below, lowering below usage allowed + upload blocked `STORAGE_FULL`, over system cap `STORAGE_CAP_EXCEEDED`, idempotency replay/conflict, concurrent approve/direct adjust/reject มีผู้ชนะเดียว; admin storage overview ทุก Family + requests metadata; current upload/delete accounting ไม่ regress
- API smoke: FO/SA guards 401/403, CSRF/Origin, K2 required, malformed/extra/validation 422/409, request/create/cancel/approve/reject/direct adjust flows, audit rows no secret, cleanup 0
- UI smoke: `/admin/storage` (desktop/mobile 390/200% zoom/axe/keyboard dialog/conflict reload; system + pools + requests approve/reject/edit cap), `/families/[familyId]/quotas` storage card decimal display + FO request form/list/cancel + non-FO no button + SA link, cleanup 0
- ยังไม่รัน capacity proof/free-tier จริง: Ops20 ต้องทดสอบ R2 allowance/backup/temp/DB/egress กับค่า 4 GB/500 MB ก่อน go-live

## 6. Increments ที่เสนอ (แยก review/อนุมัติทุกขั้น)

1. **Backend/schema increment:** `StorageRequest` model + migration (backfill default 500 MB/ทุก Family effective cap) + default system cap docs/env guidance + storage request service/routes/cancel/approve/reject + direct adjust integrate close `received` + admin storage overview ปรับปรุง + audit actions/validation/tests/integration/API smoke
2. **SA storage admin UI increment:** `/admin/storage` + decimal byte formatter/parser shared + edit cap form + storage requests approve/reject + links `/account`/`/admin/accounts` + tests/UI smoke (ADR)
3. **FO storage request UI increment:** `FamilyStorageCard` decimal display + FO request form/list/cancel + SA link + non-FO behavior + tests/UI smoke/quality audit (ADR)

หรือถ้าต้องการรวม backend + UI เป็นรอบเดียวสามารถแยก commit ตาม topic ได้ แต่ยังต้องมี review gate ต่อ increment ตามกฎ UI

## 7. สิ่งที่ไม่อยู่ใน scope / ยังเปิดแยก

- **OQ-12 / OPEN-02:** backup capacity/operator/restore drill/key custody, R2 free allowance proof, staging/production env; ไม่ใช่ decision ใน brief นี้
- **OQ-11 free-tier proof:** ตัวเลข 500 MB/4 GB ต้องพิสูจน์กับ R2/Vercel/Neon จริง; หากไม่พอต้องกลับมาคุยผู้ใช้ ไม่ซื้อ/อัปเกรดเอง
- **Media/IT-011 2C:** cleanup cadence/orphan/consent hold (`OPEN-01`) — accounting hook มีอยู่แต่ scheduler/ops ยังไม่ทำ
- **IT-017/TBD:** export artifact accounting/reservation ยังไม่ implement; **IT-016/Ops:** log sink/monitoring/alerting ยังไม่ทำ
- **Beyond v1:** paid plan/billing, per-user storage allocation, group-specific storage pool, LINE/email notifications
