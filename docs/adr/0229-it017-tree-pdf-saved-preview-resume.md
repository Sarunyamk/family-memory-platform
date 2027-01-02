# ADR-0229 — IT-017 increment 13: Tree PDF saved preview resume

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `f164282`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0228](0228-it017-tree-pdf-profile-photos.md), [ADR-0227](0227-it017-tree-pdf-ui-preview-and-scope.md), [ADR-0226](0226-it017-tree-pdf-export-backend.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก increment 11/12: หลัง reload หน้า `/families/[familyId]/tree` ตัวอย่าง PDF ที่สร้างไว้หายไป แต่ ExportJob ยังกิน active slot 7 วัน ทำให้ผู้ใช้สร้างใหม่ไม่ได้ (`EXPORT_ALREADY_ACTIVE`) และไม่มีทางกลับไปดูไฟล์เดิมทั้งที่ยังไม่หมดอายุ
- Increment 13 เป็น **UI increment** ที่ใช้ API เดิมเท่านั้น: `GET /api/families/[familyId]/tree/exports/[exportId]` (ตรวจสถานะ) และ `POST .../[exportId]/download` (โหลด blob เมื่อผู้ใช้สั่ง)
- **ไม่มี** schema/migration/dependency/API contract/Worker change; ไม่เก็บ PDF bytes หรือ signed URL ฝั่ง client — เก็บเฉพาะ `exportId` (UUID) ใน `sessionStorage` ต่อ family/แท็บ
- ไม่อยู่ในรอบนี้: list route ประวัติ export ทั้งหมด, cross-tab/device sync, cancel/delete, visual QA, production deploy

## การตัดสินใจ / Implementation

1. **Storage helper (`src/features/tree/utils/tree-pdf-preview-storage.ts` + test):**
   - key `our-roots:tree-pdf-preview:<familyId>`; `storeTreePdfExportId`/`readStoredTreePdfExportId`/`clearStoredTreePdfExportId`
   - validate UUID ก่อนเก็บ/อ่าน; กลืน error เมื่อ storage ถูกปิด/เต็ม; ไม่มีข้อมูลส่วนตัว/ไฟล์แนบ
2. **GET detail helper (`src/features/tree/utils/request-get-tree-pdf-export.ts`):** เรียก `getJsonEnvelope<TreePdfExportJobView>` ผ่าน `GET .../tree/exports/<id>`
3. **Hook (`src/features/tree/hooks/use-tree-pdf-export.ts`):**
   - บน mount: ถ้ามี stored exportId → `GET detail`; ถ้า `status === "ready"` และไม่มี `invalidatedAt` → `resumableExportId` ให้ panel แสดงสถานะ resume; ถ้า expired/failed/invalidated หรือ 404/403 → ล้าง stored id; ถ้า network error → คง stored id ไว้แต่ไม่แสดง error รบกวน (ลองใหม่เมื่อ reload)
   - ไม่ดาวน์โหลดอัตโนมัติ: ผู้ใช้กด **“เปิดตัวอย่างที่สร้างไว้”** → `resumeSavedPreview()` → `loadPreview(exportId)` (POST download → blob preview ตามเดิม) และ audit `export_download` เพิ่ม 1 ครั้งเมื่อโหลดจริง
   - หลัง create สำเร็จ: `storeTreePdfExportId` ทันที (ก่อน download) เพื่อให้ reload/resume ได้หาก download ล้มเหลวชั่วคราว; ถ้า download ล้มเหลวแบบ terminal (`NOT_FOUND_OR_NO_ACCESS`/`ACTION_FORBIDDEN`/`EXPORT_INVALIDATED`/`EXPORT_EXPIRED`/`EXPORT_NOT_READY`) → ล้าง stored/resumable/createdExportId; error อื่นเก็บ retry/resume ไว้
   - สำเร็จ preview: ล้าง `resumableExportId`, revoke blob URL เดิม; `preview` แสดง iframe + ปุ่มบันทึกไฟล์เหมือนเดิม
4. **Panel/content (`src/features/tree/components/tree-pdf-export-panel.tsx`, `constants/tree-pdf-content.ts`):**
   - แยก `errorNotice` ใช้ร่วมกันทั้ง resume state และ form state (คง `role="alert"` + retry button)
   - state ใหม่: heading “มีไฟล์ PDF ที่สร้างไว้ก่อนหน้านี้”, คำอธิบายว่าเปิดตัวอย่างเดิมในแท็บนี้, ปุ่ม “เปิดตัวอย่างที่สร้างไว้”/“กำลังโหลดตัวอย่างเดิม...” + active-slot note; ซ่อนฟอร์มสร้างใหม่ขณะมี resumable (เลี่ยงการชน active slot)
   - ยังไม่มี raw hex, ไม่มี `if (`/`switch (` ใน TSX, Server Component page เดิมไม่เปลี่ยน

## ไฟล์

- `src/features/tree/utils/tree-pdf-preview-storage.ts` (+ `.test.ts`)
- `src/features/tree/utils/request-get-tree-pdf-export.ts`
- `src/features/tree/hooks/use-tree-pdf-export.ts`
- `src/features/tree/components/tree-pdf-export-panel.tsx`
- `src/features/tree/constants/tree-pdf-content.ts`
- Docs: ADR-0229, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route/Worker/backend change

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **769 passed / 79 skipped** (+2 unit storage), `pnpm build` ผ่าน
- Targeted unit: `tree-pdf-preview-storage.test.ts` 2 passed + `tree-pdf-export-panel.test.tsx` + `resolve-tree-pdf-error-message.test.ts` รวม 5 passed
- Browser smoke `smoke-tree-pdf-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + real R2 + temp owner/viewer/family) — **PASS run8**:
  - owner desktop: initial form + whole preview + save PDF 8325 bytes (existing flow ยังผ่าน)
  - **reload**: heading “มีไฟล์ PDF ที่สร้างไว้ก่อนหน้านี้” ปรากฏ, ฟอร์มสร้างใหม่ถูกซ่อน, ยังไม่มี iframe (ไม่ auto-download), overflow 0, axe 0
  - click “เปิดตัวอย่างที่สร้างไว้” → POST download 200 → iframe `title="ตัวอย่างไฟล์ PDF ผังครอบครัว"` src `blob:`; audit `export_download` ของ exportId = 2 (preview เดิม 1 + resume 1)
  - viewer mobile 390 generation_range 1..1 preview ยังผ่าน
  - axe **5 states 0 violations**, overflow **5 checks 0**, pageErrors 0, cleanup users/families/jobs/members/roots/rateLimit = 0, ไม่มี passphrase/username ใน server log
- ไม่ได้ rerun integration/API smoke รอบนี้เพราะไม่มีการเปลี่ยน backend/API; existing tree PDF integration (2 passed) ยังเป็นหลักฐานฝั่ง service/renderer

## ข้อจำกัด / ต่อไป

- **Tab-scoped:** เก็บใน `sessionStorage` ต่อครอบครัว/แท็บ — เปิดแท็บใหม่/อุปกรณ์อื่นไม่เห็นรายการเดิม; ยังไม่มี list route (`GET .../tree/exports`) หรือ cross-tab sync
- **ไม่ auto-load:** ต้องกดปุ่มเปิดตัวอย่างเดิม; การโหลด preview นับ audit `export_download` อีกครั้งตาม endpoint เดิม
- **Stale cleanup:** ตรวจ/ล้าง exportId ที่หมดอายุ/ถูก invalidate/ไม่มีสิทธิ์เมื่อ mount หรือตอนกด resume; ถ้า GET detail ล้มเหลวจาก network ระบบเก็บ id ไว้เงียบ ๆ และจะลองใหม่เมื่อ reload
- **Active slot ยัง 7 วัน:** resume ช่วยเปิดไฟล์เดิม แต่ยังไม่มีการยกเลิก/ลบ job หรือเปลี่ยนขอบเขตก่อนหมดอายุ
- ยังไม่ทำ list route/cancel, visual inspect/Thai shaping/print QA, production deploy; งาน IT-016/IT-018/IT-024/Ops ยังค้างตามเดิม
