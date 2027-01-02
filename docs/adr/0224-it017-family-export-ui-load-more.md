# ADR-0224 — IT-017 increment 8: Family export UI load more (cursor pagination)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `a2c4cc8`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0218](0218-it017-family-export-ui.md), [ADR-0223](0223-it017-family-export-list-api.md), [ADR-0217](0217-it017-user-export-ui.md), [work-plan.md](../work-plan.md) IT-017

## บริบท / ขอบเขต

- ADR-0218 family export UI (`/families/[familyId]/exports`) ใช้ Server Component loader query Prisma เอง 20 รายการล่าสุดของ actor และไม่มี load more; ADR-0223 เพิ่ม `GET /api/families/[familyId]/exports` พร้อม cursor pagination (`{ exports, pageInfo:{nextCursor,hasMore} }`) แล้ว
- รอบนี้เป็น **IT-017 increment 8 real feature UI**: ต่อ UI เข้ากับ list API ใหม่ — initial page มาจาก server loader/service เดิม (limit 20) + `pageInfo`, ปุ่ม "โหลดเพิ่มเติม" เรียก API ต่อหน้าถัดไปและ append แบบไม่ซ้ำ; **ไม่มี backend/API/schema/migration/dependency/Worker change**; Server Components First (`'use client'` เฉพาะ explorer/hook เดิม), ไม่มี preview/mock route

## การตัดสินใจ / Implementation

1. **Types/util:** `src/features/family-exports/types.ts` เพิ่ม `FamilyExportPageInfo` (`nextCursor/hasMore`) + `FamilyExportListData`; ใหม่ `src/features/family-exports/utils/request-list-family-exports.ts` — `getJsonEnvelope<FamilyExportListData>(GET /api/families/{familyId}/exports?cursor=&limit=)` (GET safe ไม่ต้อง CSRF)
2. **Server loader (`load-family-exports-page-data.ts`):** เรียก service `listFamilyExports` (ADR-0223) แทน query Prisma เอง — `query: { limit: 20 }`, `requestId: randomUUID()`; คืน `{ canAccess: true, exports, pageInfo }`; จับ `ApiError` 403/404 เป็น `{ canAccess: false }` (พฤติกรรม no-access เดิม); lazy expire/access อยู่ใน service
3. **Hook (`use-family-exports.ts`):** รับ `initialPageInfo`; state `pageInfo`, `loadingMore`, `loadMoreError`; `loadMore()` guard `loadingMore || !nextCursor`, เรียก `requestListFamilyExports({ familyId, cursor, limit: EXPORT_LIST_DEFAULT_LIMIT })`, error → `formatApiErrorNotice`, สำเร็จ → `appendUnique` (dedupe ตาม exportId) + update `pageInfo`; `createExport` prepend/upsert เดิม; `hasActiveExport` คงเดิม
4. **Explorer (`family-exports-explorer.tsx`):** รับ `initialPageInfo`; render error alert (`role="alert"`) + ปุ่ม "ลองอีกครั้ง" เมื่อ `loadMoreError`; render ปุ่ม "โหลดเพิ่มเติม" (disabled/ข้อความ "กำลังโหลดเพิ่มเติม...") เมื่อ `pageInfo.hasMore` — รูปแบบเดียวกับ `MyExportsExplorer` (ADR-0217); ไม่มี `if (`/`switch (` ใน `.tsx`
5. **Page/Content:** `src/app/families/[familyId]/exports/page.tsx` ส่ง `initialPageInfo={data.pageInfo}`; `family-exports-content.ts` ปรับ `listDescription` เป็น "แสดงไฟล์ส่งออกที่คุณสร้างสำหรับครอบครัวนี้ เรียงจากล่าสุด" + เพิ่ม `loadMoreLabel`/`loadMorePendingLabel`/`loadMoreErrorPrefix`/`retryLabel`
6. **Tests:** `family-exports-explorer.test.tsx` อัปเดต prop `initialPageInfo` + เพิ่ม test "shows the load more control when more family exports are available" (+1); assertions empty ยังไม่มี "โหลดเพิ่มเติม"

## ไฟล์

- Feature UI: `src/features/family-exports/types.ts`, `utils/request-list-family-exports.ts` (ใหม่), `hooks/use-family-exports.ts`, `components/family-exports-explorer.tsx` (+test), `constants/family-exports-content.ts`, `server/load-family-exports-page-data.ts`
- Route: `src/app/families/[familyId]/exports/page.tsx`
- Docs: ADR-0224, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** backend/API/schema/migration/dependency/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **760 passed / 77 skipped** (+1), `pnpm build` ผ่าน
- Browser smoke `smoke-family-exports-loadmore-ui.mjs` **PASS run1** (Playwright Chromium + AxeBuilder, production build + dev DB + temp owner/family + seed 25 expired/failed export_job rows via SQL):
  - initial page: 20 การ์ด (newest first = seed id 0) + ปุ่ม "โหลดเพิ่มเติม" 1 ปุ่ม; overflow 0; axe 0
  - click "โหลดเพิ่มเติม" → GET `/api/families/<id>/exports?cursor=...&limit=20` 200 → 25 การ์ด, ปุ่มโหลดเพิ่มเติมหาย, seed id 24 (เก่าสุด) แสดง; axe 0
  - reload → กลับเป็น 20 การ์ด; กด load more อีกครั้ง → 25 การ์ดไม่ซ้ำ
  - mobile 390 หลัง load more → overflow 0; axe 0
  - axe **3 states 0 violations**, overflow **2 checks 0**, pageErrors 0; cleanup users/families/jobs/rateLimit = 0
  - หมายเหตุ: smoke นี้ใช้ seed rows expired/failed เพื่อทดสอบ pagination เท่านั้น (ไม่มีการสร้าง/download ZIP/R2; increment 5 smoke ครอบคลุม create/download ไปแล้ว)

## ข้อจำกัด / ต่อไป

- ปุ่ม load more เป็น append-only; ไม่มี polling/auto-refresh; ถ้า job ใหม่ถูกสร้างหลัง initial page จะถูก prepend โดย create flow และ cursor ยังชี้ที่รายการท้ายหน้าเดิม (API กรอง createdAt < cursor จึงไม่ทับซ้ำ; appendUnique ป้องกันซ้ำอีกชั้น)
- ถ้าสิทธิ์ family export ถูกถอนระหว่างใช้งาน ปุ่ม load more จะได้ error จาก API (403/404) แสดงใน alert พร้อมปุ่ม retry; ยังไม่มี auto-redirect/no-access state แบบ dynamic (ต้อง reload)
- Content/loader ยังเป็นของ family export เท่านั้น; user export UI (`/account/exports`) มี load more อยู่แล้ว; family export ไม่มี download ZIP ใน smoke นี้เพราะ seed เป็น expired/failed
- ยังไม่ทำ tree PDF UI/route, cancel/delete export job, polling, detail page แยก, deletion ledger hooks, storage accounting Ops20, DB export_job retention purge, production migration/deploy
