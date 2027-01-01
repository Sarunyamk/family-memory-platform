# ADR-0217 — IT-017 increment 4: User self-service export UI (`/account/exports`)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `a98ab32`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0214](0214-it017-user-export-backend-increment-1.md), [ADR-0216](0216-it017-export-cleanup-retention-increment-3.md), [api-access-export-contract.md](../api-access-export-contract.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก IT-017 increment 1–3 เป็น **increment 4 real feature UI**: หน้า `/account/exports` สำหรับผู้ใช้สร้าง export ของตัวเอง ดูรายการ/สถานะ/วันหมดอายุ/ขนาดไฟล์ และดาวน์โหลด ZIP ผ่าน endpoint เดิม พร้อมลิงก์จากการ์ดใน `/account`
- ใช้ API เดิมเท่านั้น: `GET /api/me/exports` (list cursor/limit 20), `POST /api/me/exports` (create, fresh session + `Idempotency-Key` UUID + strict `{}`), `POST /api/me/exports/{exportId}/download` (POST + CSRF, binary stream) — หน้า Server Component โหลด initial list ผ่าน `listUserExports` service เดิม
- **ไม่มี backend/API/schema/migration/dependency/Worker change**; ไม่มี preview route/mock data; Server Components First (`'use client'` เฉพาะ explorer/create card/export card/hooks)

## การตัดสินใจ / Implementation

1. **Page + loader + account link:**
   - `src/app/account/exports/page.tsx` (Server Component): `loadViewerPageContext("/account/exports")` + `listUserExports({ db, actor, query: { limit: 20 }, requestId })` → `MyExportsExplorer initialExports/pageInfo`; `FamilyAppShell` + back link `/account`; header eyebrow/title/description จาก constants
   - `/account` (`AccountPageView`) เพิ่มการ์ด "ส่งออกข้อมูลของฉัน" → `/account/exports` (copy ใน `family-content.ts`; `account-page-view.test.tsx` +1)
2. **Feature `src/features/exports/`:**
   - `types.ts`: `MyExportView` (requester-safe projection: exportId/kind/format/status/familyId/timestamps/expiresAt/fileSize/invalidatedAt/invalidationReason/errorCode), `MyExportPageInfo`, `MyExportListData`, `DownloadMyExportResult`
   - `constants/exports-content.ts`: Thai copy กลางทั้งหมด + `EXPORT_STATUS_META` (5 สถานะ: รอดำเนินการ/กำลังสร้างไฟล์/พร้อมดาวน์โหลด/ล้มเหลว/หมดอายุแล้ว) + `EXPORT_KIND_LABELS`/`EXPORT_FORMAT_LABELS`
   - `utils/`: `is-export-active.ts` ใช้ `EXPORT_ACTIVE_STATUSES`; `resolve-export-error-message.ts` (REAUTH_REQUIRED → ข้อความ fresh session, EXPORT_ALREADY_ACTIVE → ข้อความ slot ซ้ำ, อื่น ๆ ใช้ `formatApiErrorNotice`); `request-list-my-exports.ts` (`getJsonEnvelope`), `request-create-my-export.ts` (`sendJsonEnvelope` POST body `{}` + UUID key), `request-download-my-export.ts` (fetch POST + `withCsrfHeader` + `same-origin/no-store`; สำเร็จรับ blob → สร้าง object URL + `<a download>` ตาม `Content-Disposition` แล้ว revoke; error อ่าน envelope ผ่าน `readApiEnvelope`; ไม่มี static/bearer URL)
   - `hooks/`: `use-my-exports.ts` (list state, create prepend/upsert, load more cursor, `hasActiveExport`), `use-export-create.ts` (pending/success/error + failed job message), `use-export-download.ts` (pending; `EXPORT_EXPIRED`/`EXPORT_INVALIDATED`/`EXPORT_NOT_READY` → stale panel; error อื่นเป็น alert; success notice)
   - Components (ไม่มี `if (`/`switch (` ใน `.tsx`; ใช้ tokens/primitive เดิม):
     - `export-create-card.tsx`: ถ้ามี active export → แสดงข้อความว่าต้องรอให้เสร็จ/หมดอายุก่อน (ซ่อนปุ่มสร้าง); ไม่งั้นปุ่ม "สร้างไฟล์ส่งออกข้อมูล" + form notice (reauth 10 นาที/1 active) + reminder ว่าไฟล์ที่ดาวน์โหลดออกนอกระบบเรียกคืนไม่ได้; success (`role=status` focus) / error notices
     - `export-card.tsx`: kind/format heading, exportId, Badge สถานะ, created/expires/fileSize (ใช้ `formatStorageBytes`), state note (ready/pending/processing/failed/expired/invalidated), ปุ่มดาวน์โหลดเฉพาะ `status=ready` และไม่ถูก invalidated; success status focus; stale panel + reload latest; error alert
     - `my-exports-explorer.tsx`: create card + list card + EmptyState + load more / error retry
3. **Tests:** `my-exports-explorer.test.tsx` 4 (empty/create visible; active ready hides create + download; failed/expired no download + create visible; pending/processing active + hasMore load more) + `resolve-export-error-message.test.ts` 2 + `account-page-view.test.tsx` +1 = +7 passed

## ไฟล์

- Page: `src/app/account/exports/page.tsx`
- Feature: `src/features/exports/` — `types.ts`, `constants/exports-content.ts`, `utils/` 6 ไฟล์ (+test), `hooks/` 3 ไฟล์, `components/` 3 ไฟล์ (+test)
- Account link: `src/features/families/components/account-page-view.tsx` (+test), `src/features/families/constants/family-content.ts`
- Docs: ADR-0217, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **735 passed / 75 skipped** (+7 passed จาก 728/75), `pnpm build` ผ่าน
- Browser smoke `smoke-exports-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + real R2 + temp user):
  - `/account` ลิงก์ "จัดการการส่งออกข้อมูล" → `/account/exports`; empty state + ปุ่มสร้าง; overflow 0, axe 0
  - create → success notice + focus; การ์ด "พร้อมดาวน์โหลด" + ขนาดไฟล์ + ปุ่มดาวน์โหลด; active notice + ปุ่มสร้างหาย; DB export_job ready/fileSize>0
  - download ผ่าน UI (CSRF POST → blob save): `suggestedFilename = our-roots-export-<id>.zip`, ไฟล์จริงเป็น ZIP (PK signature), ขนาดตรง DB `artifactBytes`, UI แสดง "เริ่มดาวน์โหลดไฟล์แล้ว", audit `export_download` 1
  - SQL expiresAt อดีต → reload หน้า → การ์ดเป็น "หมดอายุแล้ว" ไม่มีปุ่มดาวน์โหลด + ปุ่มสร้างกลับมา
  - create ใหม่ → SQL expiresAt อดีตก่อนดาวน์โหลด → กดดาวน์โหลด → API 409 `EXPORT_EXPIRED` → stale panel "ไฟล์นี้ไม่พร้อมให้ดาวน์โหลดแล้ว" + ปุ่ม "โหลดข้อมูลล่าสุด" (DB status expired/artifactKey null); กด reload → การ์ดหมดอายุตามจริง
  - mobile 390: create export ใหม่ + ปุ่มดาวน์โหลดแสดง, overflow 0, axe 0; 200% zoom: overflow 0, axe 0
  - axe **7 states 0 violations**; overflow **4 checks 0**; pageErrors 0; cleanup clean (users/exportJobs/rateLimit = 0); server log ไม่มี secrets

## ข้อจำกัด / ต่อไป

- **ยังไม่มี:** Family export UI (FO/SA), tree PDF UI, cancel/delete export job, soft auto-refresh/polling (งานสร้างเสร็จ synchronous ใน increment นี้; pending/processing แสดงสถานะและ reload เพื่ออัปเดต), download progress/streaming ไปดิสก์ (ใช้ blob ทั้งไฟล์ในหน่วยความจำ — เหมาะกับ limit 50 MiB ปัจจุบัน), การเลือก scope/ประเภทเนื้อหาเพิ่มเติม, หน้า export history แบบ filter
- Stale/expired panel ใช้ `window.location.reload()` (เหมือน UI อื่น); active export ซ่อนปุ่มสร้างจนกว่าจะหมดอายุ/เสร็จในรายการที่โหลด (ถ้า job หมดอายุระหว่างหน้าเปิดอยู่ ต้อง reload)
- Download ใช้ `withCsrfHeader` + blob anchor; ไม่มี bearer/static URL; ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้ (มีข้อความแจ้งในหน้า)
- ไม่มี browser smoke สำหรับ Firefox/Safari/real device/manual screen reader; full e2e suite ไม่ได้รัน (ตามคำสั่งผู้ใช้ 2026-12-25)
