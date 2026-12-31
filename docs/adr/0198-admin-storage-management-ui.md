# ADR-0198 — Super Admin storage management UI (`/admin/storage`) + shared decimal byte utilities

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `0854317`; docs commit แยก topic)
เกี่ยวข้อง: [spec draft](../../.scratch/storage-cap/spec.md), [ADR-0197](0197-storage-cap-defaults-and-storage-requests-backend.md), [ADR-0182](0182-admin-accounts-and-invitations-ui.md), [ADR-0179](0179-quota-storage-request-and-approval-ui.md), [quotas.md](../quotas.md)

## บริบท / ขอบเขต

- **increment 2** ของ storage cap/request ตาม spec `.scratch/storage-cap/spec.md` D4.1/D4.2: หน้า `/admin/storage` สำหรับ platform Super Admin + shared decimal byte formatter/parser + link จาก `/account` (SA card) และ `/admin/accounts` header
- ใช้ API จาก ADR-0197 (`GET /api/admin/storage`, `PATCH /api/families/{familyId}/storage-cap`, `POST .../storage-requests/{requestId}/approve|reject`) เท่านั้น — **ไม่มี backend/API/schema/migration/dependency/Worker change**
- FO storage request UI + decimal display บน `/families/[familyId]/quotas` (increment 3) ยังไม่ทำ

## การตัดสินใจ / Implementation

### 1. Shared decimal byte utilities (D4.1)

- ใหม่ `src/lib/constants/storage-units.ts`: `STORAGE_UNITS = ["MB", "GB"] as const`, `StorageUnit`, `STORAGE_UNIT_BYTES = { MB: 1_000_000, GB: 1_000_000_000 }` (D5b decimal)
- ใหม่ `src/lib/format/format-storage-bytes.ts`: `formatStorageBytes(bytes)` — แสดง decimal MB/GB ปัดไม่เกิน 2 ตำแหน่งแบบ half-up ด้วย BigInt (ตัดศูนย์ท้าย) + exact bytes ในวงเล็บ เช่น `500 MB (500,000,000 ไบต์)`, `1.5 GB (1,500,000,000 ไบต์)`, `4 GB (4,000,000,000 ไบต์)`; ค่า < 1 MB แสดง exact bytes อย่างเดียว (`1,024 ไบต์`); clamp ค่าติดลบ/NaN เป็น 0; + test 3
- ใหม่ `src/lib/format/format-storage-input-value.ts`: `formatStorageInputValue(bytes)` → `{ value, unit }` สำหรับ prefill ฟอร์ม MB/GB (≥1 GB ใช้ GB, ต่ำกว่าใช้ MB, ≤2 ตำแหน่ง; ค่า >0 ที่ปัดเป็น 0 ใช้ 0.01) + test 1
- ใหม่ `src/lib/format/parse-storage-bytes-input.ts`: `parseStorageBytesInput(raw, unit, messages)` — trim, regex `^\d+(\.\d{1,2})?$`, คำนวณ exact integer bytes ด้วย BigInt (`hundredths × unit/100`), ตรวจ `Number.MAX_SAFE_INTEGER`, คืน `{ok:true, bytes}` หรือ `{ok:false, message}` (required/invalid/tooLarge) + test 2

### 2. Admin storage feature (`src/features/admin`)

- Types (`types.ts`): `AdminStoragePoolView`, `AdminStorageRequestStatus`, `AdminStorageRequestView`, `AdminStorageSystemView`, `AdminStorageOverview`, `AdminStorageRequestRecord`, `AdminStoragePoolRecord`, `UpdateStorageCapResult`, `ApproveStorageRequestResult`
- Constants (`constants/admin-storage-content.ts`): ข้อความไทยทั้งหมด + `ADMIN_STORAGE_REQUEST_STATUS_META` (`pending` รอพิจารณา / `approved` อนุมัติแล้ว / `rejected` ปฏิเสธแล้ว / `cancelled` ยกเลิกแล้ว / `received` ได้รับพื้นที่แล้ว)
- Request helpers (`utils/`): `requestAdminStorageOverview` (GET `/api/admin/storage` ผ่าน `getJsonEnvelope`), `requestUpdateStorageCap` (PATCH `/api/families/{familyId}/storage-cap` ผ่าน `sendJsonEnvelope` + `Idempotency-Key` + CSRF), `requestApproveStorageRequest` (POST `.../approve`), `requestRejectStorageRequest` (POST `.../reject`, ส่ง `reason` เมื่อมี)
- Hooks (`hooks/`):
  - `use-admin-storage-explorer.ts`: เก็บ `overview` state; `updateCap`/`approveRequest`/`rejectRequest` ใช้ UUID ใหม่ต่อครั้ง → สำเร็จแล้ว reload overview ผ่าน `requestAdminStorageOverview` เพื่อ sync pool revision/requests (รวมกรณี direct cap ปิด pending เป็น `received`) + ตั้ง `successMessage`; เก็บ `reloadPending`/`reloadError` + `retryReload`; error ไม่ mutate state เดิม
  - `use-admin-storage-cap-form.ts`: prefill จาก `formatStorageInputValue(family.ceilingBytes)`; validate ด้วย `parseStorageBytesInput`; เรียก `onSubmit(bytes, family.revision)`; conflict (`REVISION_CONFLICT`/`STATE_CONFLICT`) → conflict banner + `reloadLatest` (`window.location.reload()`); field error `storageCapBytes` → field error; อื่น ๆ → error banner `formatApiErrorNotice` (เช่น `STORAGE_CAP_EXCEEDED`)
  - `use-admin-storage-request-decision.ts`: approve prefill จาก `request.requestedBytes`; validate MB/GB; reject reason trim ≤500; conflict banner + reload; field error `grantedBytes` → ข้อความ `approveMustExceedCurrent`; อื่น ๆ → error banner
- Components (`components/`):
  - `admin-storage-system-card.tsx`: การ์ด system metrics (used/reserved/pending/total/cap/remaining) `formatStorageBytes`; cap null → "ยังไม่ได้กำหนดเพดานรวมระบบ (SYSTEM_STORAGE_CAP_BYTES)" + note ตั้งผ่าน env เท่านั้น (ไม่มีปุ่มแก้ system cap)
  - `admin-storage-family-card.tsx` (`"use client"`): การ์ดต่อ Family แสดงชื่อ/revision + metrics (used/reserved/pending/ceiling/remaining) + ฟอร์มแก้เพดาน (TextField `admin-storage-cap-{familyId}` + select unit `admin-storage-cap-unit-{familyId}` MB/GB + hint + submit) + conflict/error banners
  - `admin-storage-request-card.tsx` (`"use client"`): การ์ดคำขอ (familyName, requester, status badge, requested/granted bytes, reason/decisionReason, decidedBy, createdAt Bangkok); pending → `approve` form (input + unit + hint + button) และ `reject` form (TextAreaField reason + button); non-pending → แสดงผลอย่างเดียวไม่มีฟอร์ม
  - `admin-storage-requests-section.tsx`: Card หัวข้อ + EmptyState เมื่อไม่มีคำขอ + `<ul>` การ์ดคำขอ (key `${requestId}:${revision}`)
  - `admin-storage-explorer.tsx` (`"use client"`): success `role="status"`, reload error alert + retry, system card, families card (EmptyState/list key `${familyId}:${revision}`), requests section
- Loader/server (`server/load-admin-storage-page-data.ts`): `isPlatformSuperAdmin` ไม่ผ่าน → `{ canAccess: false }`; ผ่าน → `getAdminStorageOverview` (catch 403 → no-access); page `src/app/admin/storage/page.tsx` (`dynamic = "force-dynamic"`, `FamilyAppShell activeNav={null}`, back `/account`, link `/admin/accounts`, header, explorer หรือ EmptyState no-access)
- Links: `/account` SA card "พื้นที่จัดเก็บแพลตฟอร์ม" → `/admin/storage` (`family-content.ts` + `account-page-view.tsx`); `/admin/accounts` header link "จัดการพื้นที่จัดเก็บ" → `/admin/storage` (`admin-accounts-content.ts` + page)
- Tests: `format-storage-bytes.test.ts` 3, `format-storage-input-value.test.ts` 1, `parse-storage-bytes-input.test.ts` 2, `admin-storage-explorer.test.tsx` 3 (SSR system/family/request forms/history/empty), `account-page-view.test.tsx` +1 (SA links)

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **663 passed / 63 skipped** (+10 tests จาก 653/63), `pnpm build` ผ่าน (route `/admin/storage` ใน build output)
- Targeted UI smoke `smoke-storage-admin-ui.mjs` (production build + dev DB, log `smoke-storage-admin-ui-run3.log`) — **PASS run3**
  - run1: script selector ผิด (`familyName` ปรากฏใน FamilyAppShell ด้วย) — แก้ assertion เป็นตรวจ absence ของฟอร์ม/heading; run2: strict mode ซ้ำเพราะ `familyName` ปรากฏทั้ง family card และ request card → ใช้ `.first()`; **ไม่มี app defect/app code change**
  - run3 ผ่านครบ:
    - owner (non-SA) `/account` ไม่มีลิงก์/การ์ด admin storage; `/admin/storage` แสดง no-access + back `/account`, ไม่มีฟอร์ม/heading families; axe 0
    - SA `/account` มีการ์ด "พื้นที่จัดเก็บแพลตฟอร์ม" → `/admin/storage`; `/admin/accounts` header มีลิงก์ "จัดการพื้นที่จัดเก็บ" → `/admin/storage`; click เข้าหน้าได้
    - `/admin/storage` initial: system cap unset แสดง `SYSTEM_STORAGE_CAP_BYTES`, family default 500 MB (`500 MB (500,000,000 ไบต์)`), pending request แสดง `800 MB (800,000,000 ไบต์)` + เหตุผล + `val=800`; overflow 0; axe 0
    - client validation `abc` → error "กรุณากรอกตัวเลขทศนิยมไม่เกิน 2 ตำแหน่ง (ไม่ติดลบ)" โดยไม่เรียก API (DB pool 0 rows); axe 0
    - cap update 0.75 GB = 750,000,000 → success status, family card 750 MB + revision 2, request ยัง pending, DB ceiling 750M/rev2, audit closedRequestId/Status null; axe 0
    - conflict reload: bump DB pool revision → PATCH ด้วย rev เดิม → conflict notice "ข้อมูลถูกแก้ไขจากที่อื่น", ceiling ไม่เปลี่ยน, axe 0; click "โหลดข้อมูลล่าสุด" → reload, revision 3, conflict หาย, input prefill 750
    - approve request1 granted 760 MB (ต่ำกว่าที่ขอ 800M, มากกว่าปัจจุบัน 750M) → success, card family 760 MB rev4, request status อนุมัติแล้ว/granted 760M/no forms, DB request approved/granted 760M/rev2/decidedBy SA, pool 760M rev4, audit decision previous 750M→760M; axe 0
    - reject request2 (1.2 GB) reason "พื้นที่รวมไม่พอ" → success, status ปฏิเสธแล้ว + decision reason, DB rejected/granted null/revision2 + audit reason; pool ไม่เปลี่ยน
    - direct adjust 0.85 GB = 850,000,000 ≥ requested 800M → request3 ปิด `received` granted 850M, family 850 MB rev5, audit `storageCapChange` closedRequestId/Status=received; axe 0
    - approve validation: request4 (1.0 GB) อนุมัติ 0.8 GB (800M < current 850M) → error banner "อนุมัติคำขอไม่สำเร็จ" + "เพดานที่อนุมัติต้องมากกว่าเพดานปัจจุบันของครอบครัว", request ยัง pending; axe 0
    - mobile 390: overflow 0, axe 0; 200% zoom 640×450 dpr 2: overflow 0, axe 0
    - server log ไม่มี `or_session=`/`or_csrf=`/passphrase; **axe 12 states 0 violations**; overflow 5 checks 0; pageErrors 0
    - cleanup leftoverUsers/Families/Requests/Pools/Sessions/Idempotency/rateLimit = 0/0/0/0/0/0/0
- Cleanup checker 0 (`existingMedia: 1`); audit rows append-only remain

## ข้อจำกัด / ต่อไป

- **increment 3 ยังไม่ทำ:** FO storage request UI (ฟอร์มขอ/รายการคำขอ/ยกเลิก) + เปลี่ยน `FamilyStorageCard` บน `/families/[familyId]/quotas` เป็น decimal display + link SA ไป `/admin/storage`; `FamilyStorageCard` ปัจจุบันยังแสดง exact bytes (`formatQuotaBytes`)
- Shared input parser รับเฉพาะทศนิยม MB/GB ไม่เกิน 2 ตำแหน่ง; ค่า legacy ที่ไม่ลงตัวกับ granularity 10,000 bytes (MB) อาจถูกปัดเมื่อ prefill/บันทึกซ้ำ (caps ที่ตั้งผ่าน UI ใหม่เป็นทวีคูณ 10,000 bytes); อนุญาตค่า 0 (บล็อกอัปโหลดใหม่)
- Admin requests list ใช้ข้อมูล 100 รายการล่าสุดจาก `GET /api/admin/storage` โดยไม่มี pagination/filter/load-more; conflict reload ใช้ full page reload ตาม pattern เดิม; หลัง mutation ทุกครั้งจะ reload overview ผ่าน GET เพิ่มอีก 1 request (ช้ากว่า dev DB เล็กน้อย)
- 200% zoom smoke ตรวจเฉพาะ doc/body overflow (ยังไม่มี clipped detector/quality audit เต็มรูปแบบ); ยังไม่ทดสอบ manual screen reader/Firefox/Safari/real device/full suites/429
- ไม่มี UI แก้ system cap โดยเจตนา (D4.3 env only); system cap production 4 GB ยังต้องตั้ง/พิสูจน์ Ops20; FO ยังไม่มี UI ขอพื้นที่จนกว่า increment 3
- Storage request status labels สำหรับ admin ใช้ชุดข้อความแยก (`ได้รับพื้นที่แล้ว`) ไม่ได้แก้ status meta ของ count quota UI เดิม
