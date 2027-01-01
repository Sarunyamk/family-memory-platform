# ADR-0218 — IT-017 increment 5: Family export UI (`/families/[familyId]/exports`)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `8b35fd8`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0215](0215-it017-family-export-backend-increment-2.md), [ADR-0217](0217-it017-user-export-ui.md), [api-access-export-contract.md](../api-access-export-contract.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-017 increment 1–4 เป็น **increment 5 real feature UI**: หน้า `/families/[familyId]/exports` สำหรับ Family Owner/SA สร้างไฟล์ส่งออกข้อมูลครอบครัว ดูรายการ/สถานะ/วันหมดอายุ/ขนาดไฟล์ และดาวน์โหลด ZIP ผ่าน API เดิม ADR-0215 พร้อมลิงก์จาก `FamilyCard` ใน `/account`
- ใช้ API เดิมเท่านั้น: `POST /api/families/{familyId}/exports` (create, fresh session + `Idempotency-Key` + `{}`), `POST /api/families/{familyId}/exports/{exportId}/download` (POST + CSRF, binary) — หน้า Server Component โหลดรายการเริ่มต้นผ่าน server loader ที่ query `exportJob` ของ actor เอง (`actorUserId`, `familyId`, `kind=family`) สูงสุด 20 รายการล่าสุด
- **ไม่มี backend/API/schema/migration/dependency/Worker change**; ไม่มี preview route/mock data; Server Components First (`'use client'` เฉพาะ explorer/create card/export card/hooks)

## การตัดสินใจ / Implementation

1. **Shared UI constants:** ย้าย `EXPORT_STATUS_META` (5 สถานะ), `EXPORT_KIND_LABELS`, `EXPORT_FORMAT_LABELS` → `src/lib/constants/export-status.ts` ใช้ร่วม user export UI (`src/features/exports`) และ family export UI (`src/features/family-exports`); `exports-content.ts` คงเฉพาะ Thai copy
2. **Page + loader (`src/app/families/[familyId]/exports/page.tsx`, `src/features/family-exports/server/load-family-exports-page-data.ts`):**
   - `loadFamilyPageContext` (non-member 404 generic) + `loadFamilyExportsPageData`: ตรวจสิทธิ์ด้วย `requireFamilyExportAccess` (SA หรือ FO + capability `export.family`); ถ้า 403/404 → `{ canAccess: false }` → EmptyState no-access; ถ้าผ่าน → **`expireOverdueExportsForActor` (lazy expire ก่อนอ่าน)** แล้ว query `exportJob` ของ actor เองเฉพาะ family/kind family เรียง `createdAt desc, id desc` take 20 → `toExportJobView`
   - หมายเหตุ: smoke รอบแรกพบว่า loader เดิมไม่ได้ lazy expire ทำให้หน้าแสดงการ์ด `ready` ค้างหลังเลยกำหนด; แก้ loader ให้เรียก `expireOverdueExportsForActor` (ใช้ helper เดิม) ก่อน query — correction อยู่ใน increment นี้ (ไม่มี API/backend change)
3. **FamilyCard link:** `canExportFamilyData(family)` = role `family_owner` และ capability `export.family`; แสดงลิงก์ "ส่งออกข้อมูลครอบครัว" → `/families/{id}/exports` (viewer/editor/owner ที่ถูก deny capability ไม่เห็นลิงก์; SA ที่ไม่เป็นสมาชิกไม่มีลิงก์จากการ์ดแต่เข้า URL ได้ถ้ามีสิทธิ์)
4. **Feature `src/features/family-exports/`:**
   - `types.ts`: `FamilyExportView` (requester-safe projection), `DownloadFamilyExportResult`
   - `constants/family-exports-content.ts`: Thai copy กลางทั้งหมด (create/list/card/notes/stale/errors/reminder)
   - `utils/`: `resolve-family-export-error-message.ts` (REAUTH_REQUIRED/ACTION_FORBIDDEN/EXPORT_ALREADY_ACTIVE → ข้อความเฉพาะ), `request-create-family-export.ts` (`sendJsonEnvelope` POST body `{}` + UUID key), `request-download-family-export.ts` (fetch POST + `withCsrfHeader` + `same-origin/no-store`; สำเร็จรับ blob → `<a download>` ตาม `Content-Disposition` fallback `our-roots-family-export-<id>.zip`; error อ่าน envelope ผ่าน `readApiEnvelope`)
   - `hooks/`: `use-family-exports.ts` (initial list, create prepend/upsert, `hasActiveExport` จาก `EXPORT_ACTIVE_STATUSES`), `use-family-export-create.ts`, `use-family-export-download.ts` (stale เมื่อ `EXPORT_EXPIRED`/`EXPORT_INVALIDATED`/`EXPORT_NOT_READY`/`ACTION_FORBIDDEN`/`NOT_FOUND_OR_NO_ACCESS`; success/error)
   - Components (ไม่มี `if (`/`switch (` ใน `.tsx`):
     - `family-export-create-card.tsx`: active notice + ซ่อนปุ่มสร้างเมื่อมี active export; ไม่งั้นปุ่ม "สร้างไฟล์ส่งออกข้อมูลครอบครัว" + form notice (reauth 10 นาที/1 active ร่วม user export) + reminder ไฟล์นอกระบบเรียกคืนไม่ได้/ตรวจสิทธิ์ทุก download; success (`role=status` focus)/error
     - `family-export-card.tsx`: kind/format heading, exportId, Badge สถานะ, created/expires/fileSize (`formatStorageBytes`), note ตามสถานะ/invalidated, ปุ่มดาวน์โหลดเฉพาะ ready และไม่อยู่ใน stale; success focus, stale panel + reload latest, error alert
     - `family-exports-explorer.tsx`: create card + list card + EmptyState (ไม่มี load more — loader จำกัด 20 รายการล่าสุด)
5. **Tests:** `family-exports-explorer.test.tsx` 4 (empty/create; active ready hides create + download; failed/expired no download + create; pending/processing active) + `resolve-family-export-error-message.test.ts` 2 + `family-card.test.tsx` +1 (owner+capability เห็นลิงก์; owner denied/viewer ไม่เห็น) = +7 passed

## ไฟล์

- Page/loader: `src/app/families/[familyId]/exports/page.tsx`, `src/features/family-exports/server/load-family-exports-page-data.ts`
- Feature: `src/features/family-exports/` — `types.ts`, `constants/family-exports-content.ts`, `utils/` 3 (+test), `hooks/` 3, `components/` 3 (+test)
- Shared/family link: `src/lib/constants/export-status.ts` (ใหม่), `src/features/exports/constants/exports-content.ts`, `src/features/exports/components/export-card.tsx`, `src/features/families/utils/can-export-family-data.ts` (ใหม่), `src/features/families/components/family-card.tsx` (+test), `src/features/families/constants/family-content.ts`
- Docs: ADR-0218, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **742 passed / 75 skipped** (+7 passed จาก 735/75), `pnpm build` ผ่าน (รันซ้ำหลังแก้ loader)
- Browser smoke `smoke-family-exports-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + real R2 + temp family/owner/editor):
  - owner `/account` เห็นลิงก์ "ส่งออกข้อมูลครอบครัว" → `/families/{id}/exports`; empty state + ปุ่มสร้าง; overflow 0, axe 0
  - create → success notice + focus + การ์ด "พร้อมดาวน์โหลด" + active notice + ปุ่มสร้างหาย + DB ready/fileSize>0
  - download ผ่าน UI → `our-roots-family-export-<id>.zip`, ไฟล์ ZIP จริง (`PK`), ขนาดตรง DB, UI "เริ่มดาวน์โหลดไฟล์แล้ว", audit `export_download` 1
  - SQL expiresAt อดีต → reload → การ์ด "หมดอายุแล้ว" ไม่มีปุ่มดาวน์โหลด + ปุ่มสร้างกลับมา (ยืนยัน loader lazy expire fix)
  - create ใหม่ → expire ก่อนดาวน์โหลด → 409 `EXPORT_EXPIRED` → stale panel + reload latest (DB expired/artifactKey null) → reload แสดงการ์ดหมดอายุ
  - mobile 390: create export ใหม่; 200% zoom: overflow 0, axe 0
  - editor: `/account` ไม่มีลิงก์ export; หน้า `/families/{id}/exports` แสดง no-access EmptyState ไม่มีปุ่มสร้าง; overflow 0, axe 0
  - axe **8 states 0 violations**; overflow **5 checks 0**; pageErrors 0; cleanup clean (users/families/exportJobs/rateLimit = 0); server log ไม่มี secrets
  - หมายเหตุ: smoke รอบแรก fails ที่การ์ดหมดอายุหลัง reload เพราะ loader เดิมไม่ lazy expire → แก้ loader + rebuild แล้ว PASS รอบสุดท้าย

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** family export list API/pagination (หน้าแสดงเฉพาะ 20 รายการล่าสุดของ actor; ไม่มี load more), cancel/delete export job, auto-refresh/polling, หน้า detail แยก, tree PDF UI, deletion ledger hooks, export artifact storage accounting Ops20, scheduler wiring, production deploy
- SA ที่ไม่เป็นสมาชิกไม่มีลิงก์จากการ์ด Family (ต้องเข้า URL โดยตรง); editor/viewer/owner ที่ถูก deny `export.family` เห็น no-access; export เป็นของ actor แต่ละคน (job ของ FO คนอื่นใน family เดียวกันไม่แสดงในหน้า)
- Stale/reload ใช้ `window.location.reload()`; download ใช้ blob ทั้งไฟล์ในหน่วยความจำ (limit 50 MiB ปัจจุบัน)
- หน้า loader มี side effect lazy expire + audit `export_expire` (เหมือน user exports list) — ถือเป็น behavior ของ UI data load ไม่ใช่ API ใหม่
- ไม่มี browser smoke สำหรับ Firefox/Safari/real device/manual screen reader; full e2e suite ไม่ได้รัน (ตามคำสั่งผู้ใช้ 2026-12-25)
