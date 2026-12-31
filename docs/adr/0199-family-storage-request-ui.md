# ADR-0199 — Family storage request UI + decimal storage display (`/families/[familyId]/quotas`)

วันที่: 2027-01-01
สถานะ: implemented + verified + committed 2027-01-01 (code `f05c519`; docs commit แยก topic)
เกี่ยวข้อง: [spec draft](../../.scratch/storage-cap/spec.md), [ADR-0197](0197-storage-cap-defaults-and-storage-requests-backend.md), [ADR-0198](0198-admin-storage-management-ui.md), [ADR-0179](0179-quota-storage-request-and-approval-ui.md), [quotas.md](../quotas.md)

## บริบท / ขอบเขต

- **increment 3 (final)** ของ storage cap/request ตาม spec `.scratch/storage-cap/spec.md` (D3.1/D3.2/D4.1/D4.2): FO storage request UI + decimal MB/GB display บน `/families/[familyId]/quotas` + SA link ไป `/admin/storage`
- ใช้ API จาก ADR-0197 (`GET/POST /api/families/{familyId}/storage-requests`, `POST .../{requestId}/cancel`) และ API quotas เดิม — **ไม่มี backend/API/schema/migration/dependency/Worker change**
- ปิดขอบเขต UI ของ storage cap/request ครบทั้ง backend + SA admin UI + FO UI; quality audit เต็มรูปแบบของ storage UIs ยังไม่ทำ

## การตัดสินใจ / Implementation

### 1. Shared storage request status + types/content

- ใหม่ `src/lib/constants/storage-request-status.ts`: `STORAGE_REQUEST_STATUS_META` (`pending` รอพิจารณา / `approved` อนุมัติแล้ว / `rejected` ปฏิเสธแล้ว / `cancelled` ยกเลิกแล้ว / `received` ได้รับพื้นที่แล้ว) ใช้ร่วม admin storage UI + FO storage request card; ลบ `ADMIN_STORAGE_REQUEST_STATUS_META` ออกจาก `admin-storage-content.ts` และอัปเดต `admin-storage-request-card.tsx`
- `src/features/quotas/types.ts`: `StoragePoolView.ceilingBytes`/`remainingBytes` เป็น `number` (non-null ตาม backend ADR-0197); เพิ่ม `StorageRequestView`, `StorageRequestListData`, `StorageRequestCreateInput`
- `src/features/quotas/constants/quotas-content.ts`: `STORAGE_REQUEST_PAGE_SIZE = 20` + ข้อความไทยสำหรับ storage admin note/link, ฟอร์มขอเพิ่มพื้นที่, validation, pending/empty/cancel/status/decision labels

### 2. Request helpers / hooks

- `utils/request-list-storage-requests.ts` (GET + cursor/limit), `request-create-storage-request.ts` (POST K2 + UUID + CSRF, `requestedBytes` + `reason?`), `request-cancel-storage-request.ts` (POST cancel K2 + `expectedRequestRevision`)
- `hooks/use-family-storage-requests.ts`: state `requests`/`pageInfo`/`loadingMore`/`loadMoreError`; `createRequest` prepend request; `cancelRequest` update request; `loadMore` ใช้ signed cursor + limit `STORAGE_REQUEST_PAGE_SIZE` + append unique
- `hooks/use-family-storage-request-form.ts`: prefill ว่าง/หน่วย MB; validate ด้วย shared `parseStorageBytesInput`; ตรวจ `bytes > currentCeilingBytes` (client) → field error `notHigher`; reason trim ≤500; เรียก `onCreate`; map `QUOTA_REQUEST_PENDING` → ข้อความ pending ซ้ำ, `VALIDATION_FAILED` field `requestedBytes` `MUST_EXCEED_CURRENT_CEILING` → field error, อื่น ๆ → `formatApiErrorNotice`; สำเร็จ reset ค่า/หน่วย/reason
- `hooks/use-family-storage-request-cancel.ts`: ใช้ shared `useInlineConfirmDialog` (focus `ไม่ยกเลิก`, Tab trap, Escape + focus restore), pending/error/conflict/success; conflict (`REVISION_CONFLICT`/`STATE_CONFLICT`) → banner + reload; สำเร็จ `role=status` "ยกเลิกคำขอเพิ่มพื้นที่แล้ว"

### 3. Components / loader integration

- `family-storage-card.tsx` (อัปเดต): แสดง `formatStorageBytes` decimal MB/GB + exact bytes แทน `formatQuotaBytes` (ลบ `format-quota-bytes.ts` + test ที่ไม่ใช้แล้ว); เพิ่ม prop `isSuperAdmin`:
  - SA → note "คุณเป็นผู้ดูแลระบบแพลตฟอร์ม..." + `ButtonLink href="/admin/storage"` "จัดการพื้นที่จัดเก็บ" (ไม่มีฟอร์ม FO)
  - non-SA → note "เฉพาะผู้ดูแลระบบแพลตฟอร์มจึงปรับเพดานพื้นที่ได้"
- ใหม่ `family-storage-request-form.tsx` (`"use client"`): `TextField` `#storage-request-bytes` (inputMode decimal) + select `#storage-request-unit` (MB/GB) + hint "เพดานปัจจุบัน: <formatted>" + `TextAreaField` `#storage-request-reason` (maxLength 500) + submit "ส่งคำขอเพิ่มพื้นที่"; error banner + field error
- ใหม่ `family-storage-request-card.tsx` (`"use client"`): badge status shared meta; requested/granted bytes (`formatStorageBytes`), reason/decisionReason, createdAt Bangkok; pending → note + ปุ่ม "ยกเลิกคำขอเพิ่มพื้นที่" + inline `alertdialog` confirm (`storage-cancel-title-{id}`, ปุ่มยืนยัน variant danger + ปุ่มยกเลิก ref); success/conflict/error banners; non-pending → แสดงผลอย่างเดียวไม่มีปุ่ม
- ใหม่ `family-storage-request-section.tsx` (`"use client"`): success banner (role=status) นอกฟอร์ม/รายการ; ถ้ามี pending → แสดง "มีคำขอเพิ่มพื้นที่รอการพิจารณาอยู่แล้ว" แทนฟอร์ม; ไม่มี pending → ฟอร์มขอเพิ่ม; การ์ดรายการคำขอ + EmptyState + load more/error retry; ผ่าน `initialRequests`/`initialPageInfo`
- `server/load-family-quotas-page-data.ts`: select membership `roles`; เพิ่ม `isSuperAdmin`, `canRequestStorage = !superAdmin && roles.includes("family_owner")`, `storageRequests` (initial page จาก `listStorageRequests` เมื่อ `canRequestStorage`; ไม่โหลด/ไม่แสดงสำหรับ member/SA); `page.tsx` ส่ง props ใหม่; `quota-explorer.tsx` ส่ง `isSuperAdmin` ให้ `FamilyStorageCard` และ render `FamilyStorageRequestSection` เฉพาะ `canRequestStorage`
- Tests: อัปเดต `quota-explorer.test.tsx` (5 tests: manager, non-manager, FO form/empty, FO pending+approved history, SA link) + `apply-quota-record.test.ts` fixture; ลบ `format-quota-bytes.test.ts` (2 tests เดิม) ที่ถูกแทนด้วย shared formatter

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **664 passed / 63 skipped** (สุทธิ +1 จาก 663: quota-explorer +3, ลบ format-quota-bytes 2), `pnpm build` ผ่าน
- Targeted UI smoke `smoke-storage-request-ui.mjs` (production build + dev DB, log `smoke-storage-request-ui-run1.log`) — **PASS run1**
  - owner (FO) initial: storage card `500 MB (500,000,000 ไบต์)`, ฟอร์มขอเพิ่มพื้นที่ + empty list; overflow 0; axe 0
  - validation: ว่าง → "กรุณากรอกเพดานพื้นที่ใหม่"; 400 MB (≤ 500 MB) → "เพดานที่ขอต้องมากกว่าเพดานปัจจุบันของครอบครัว" โดยไม่เรียก API (DB requests 0); axe 0
  - create 800 MB + reason → success "ส่งคำขอเพิ่มพื้นที่แล้ว", form ถูกซ่อน, pending note แสดง, การ์ด "รอพิจารณา" + `800 MB (800,000,000 ไบต์)` + reason, DB pending requested 800M/requester owner; axe 0
  - cancel dialog keyboard: เปิดด้วย Enter → focus `ไม่ยกเลิก`, Tab → `ยืนยันยกเลิกคำขอเพิ่มพื้นที่`, Shift+Tab กลับ, Escape ปิด + focus กลับ trigger (DB ยัง pending), axe 0; confirm → "ยกเลิกคำขอเพิ่มพื้นที่แล้ว", badge "ยกเลิกแล้ว", ฟอร์มกลับมา, DB cancelled revision 2; axe 0
  - second request 1.2 GB + approve ผ่าน SA API granted 900M → reload: storage card `900 MB (900,000,000 ไบต์)`, การ์ด `อนุมัติแล้ว` + requested `1.2 GB (1,200,000,000 ไบต์)` + granted `900 MB (900,000,000 ไบต์)`, ฟอร์มกลับมา, ไม่มีปุ่มยกเลิกสำหรับ non-pending; axe 0
  - member (family_editor): storage card อัปเดต, ไม่มีฟอร์ม/หัวข้อรายการ/ปุ่มยกเลิก; axe 0
  - SA: storage card มี link `จัดการพื้นที่จัดเก็บ` → `/admin/storage`, ไม่มีฟอร์ม/รายการ FO; axe 0
  - mobile 390 + 200% zoom 640×450 DPR 2 (pending request 1.5 GB): overflow 0; axe 0
  - **axe 10 states 0 violations**, overflow 7 checks 0, pageErrors 0; server log ไม่มี `or_session=`/`or_csrf=`/passphrase; cleanup leftoverUsers/Families/Requests/Pools/Sessions/Idempotency/rateLimit = 0/0/0/0/0/0/0
- Regression `smoke-storage-admin-ui.mjs` **PASS run4** หลังย้าย status meta ไป shared: axe 12 states 0 violations, overflow 5 checks 0, cleanup 0/0/0/0/0/0/0
- Cleanup checker 0 (`existingMedia: 1`); audit rows append-only remain

## ข้อจำกัด / ต่อไป

- **Quality/a11y audit เต็มรูปแบบของ storage UIs ยังไม่ทำ** (keyboard-only flow ครบ + 200% zoom clipped detector/full-page axe ตามแบบ ADR-0196/0198) — เสนอเป็น increment ถัดไป; smoke รอบนี้ครอบ axe/overflow/mobile/zoom และ cancel dialog keyboard แล้ว
- LOAD MORE path ของ storage requests (initial 20 + cursor) ยังไม่ถูก browser/unit exercise (smoke มี ≤3 requests; code reuse pattern จาก quota requests)
- หน้ากลุ่ม quotas แสดง storage ceiling จาก server loader; หลัง SA อนุมัติ/แก้เพดาน ต้อง reload หน้า (ไม่มี realtime/polling); SA ต้องใช้ `/admin/storage` (ไม่มีฟอร์ม FO บนหน้าครอบครัว); FO ที่ถูกถอด role ไม่สามารถยกเลิกคำขอ pending ได้ (SA reject ได้)
- Parser รับทศนิยม MB/GB ≤2 ตำแหน่ง; legacy cap ที่ไม่ลงตัว granularity 10,000 bytes อาจปัดเมื่อแก้ซ้ำ (ตาม ADR-0198); อนุญาต 0
- ยังไม่ทดสอบ manual screen reader/Firefox/Safari/real device/full suites/HTTP 429; admin request list ยังจำกัด 100 รายการล่าสุด; system cap production 4 GB ยังต้องตั้ง/พิสูจน์ Ops20; `it012` integration upload drift เดิมยังไม่แก้; backup/export artifact ยังไม่นับใน Family pool v1
