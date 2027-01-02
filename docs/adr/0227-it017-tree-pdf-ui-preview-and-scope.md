# ADR-0227 — IT-017 increment 11: Tree PDF UI preview, scope selection, and save

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `92f4c68`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0226](0226-it017-tree-pdf-export-backend.md), [ADR-0225](0225-it017-tree-pdf-renderer-core.md), [ADR-0014](0014-shared-tree-layout-and-personal-view.md), [tree-layout.md](../tree-layout.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก increment 10 (backend routes tree PDF) เป็น **increment 11 real feature UI** บนหน้า `/families/[familyId]/tree`: แผง "ส่งออกผังเป็น PDF" ให้สมาชิก Family ทุกคน (รวม Viewer) เลือกขอบเขต (`whole`/`branch`/`generation_range`) → สร้างตัวอย่าง PDF ผ่าน API เดิม → ดูตัวอย่างในหน้า → บันทึกไฟล์
- ใช้ API เดิมเท่านั้น: `POST /api/families/{familyId}/tree/exports` (fresh session + K2 + UUID Idempotency-Key) และ `POST .../tree/exports/{exportId}/download` (CSRF POST → blob)
- **ไม่มี schema/migration/dependency/API/Worker change**; Server Components First (`'use client'` เฉพาะ panel/hook), ไม่มี preview/mock route; UI copy เพิ่มใน `tree-pdf-content.ts`; ไม่มี raw hex หรือ `if (`/`switch (` ใน `.tsx` ใหม่
- **Bug fix ที่พบระหว่าง smoke (increment 10 service):** `buildTreePdfSourceDigest` เดิม serialize `scope: input` เป็น object ตรง ๆ ทำให้ key order ของ scope object (Zod vs JSONB หลัง round-trip) เปลี่ยน digest → `generation_range` download ถูก invalidate 409 ทันที; แก้ให้ serialize scope fields ชัดเจนตามลำดับคงที่ (`scope/rootContext/groupContext/generationFrom/generationTo`) + เพิ่ม regression assertion download export `generation_range` ใน integration test; ยืนยัน API smoke backend ยัง PASS
- **ไม่อยู่ในรอบนี้:** รูปโปรไฟล์/ภาพใน PDF, list route/cancel/delete tree export, persisted preview หลัง reload, visual inspect PDF/Thai shaping/print QA, production deploy

## การตัดสินใจ / Implementation

1. **Page integration (`src/app/families/[familyId]/tree/page.tsx`):**
   - คำนวณ `generationValues` = union ของ `tree.members` + `outsideMembers` (`effectiveGeneration`) เรียงจากน้อยไปมาก (ครอบคลุมทุก active member)
   - แทรก `<TreePdfExportPanel familyId activeGroupId activeGroupName generationValues branchRootConfigured={tree.context.rootState === "configured"} />` ระหว่าง `TreeBranchSwitcher` กับ `FamilyTreeExperience` (Server Component ยังเป็น server; panel เป็น client leaf)
2. **Types/content (`types.ts`, `tree-pdf-content.ts`):** `TreePdfExportScope`/`TreePdfExportRequestInput`/`TreePdfExportJobView`; Thai copy กลางของแผง (title/description/scope labels/branch hints/root-unset note/generation labels/error title/messages/active-slot note/preview title/save label/iframe title) — header ใช้ `TREE_PDF_CONTENT` เดิม
3. **Utils (`src/features/tree/utils/`):**
   - `request-create-tree-pdf-export.ts` — `sendJsonEnvelope` POST body scope input + `Idempotency-Key`
   - `request-fetch-tree-pdf-export.ts` — fetch POST download พร้อม `withCsrfHeader({accept:"application/pdf"})`, same-origin/no-store; error อ่าน `readApiEnvelope`; สำเร็จคืน `{blob, filename}` (parse `Content-Disposition` fallback `our-roots-tree-export-<exportId>.pdf`)
   - `resolve-tree-pdf-error-message.ts` (+test) — `REAUTH_REQUIRED`/`ACTION_FORBIDDEN`/`NOT_FOUND_OR_NO_ACCESS`/`EXPORT_ALREADY_ACTIVE`/`RATE_LIMITED` → ข้อความไทยเฉพาะ; อื่น ๆ ใช้ `formatApiErrorNotice`
   - `save-tree-pdf-preview.ts` — สร้าง anchor `download` จาก blob URL เพื่อบันทึกไฟล์ (ไม่ยิง API ซ้ำ; การโหลดตัวอย่างเป็น audit download แล้ว)
4. **Hook (`use-tree-pdf-export.ts`):**
   - state: `scope` (default whole), `generationFrom/To` (default min/max), `pending`, `errorMessage`, `preview` ({exportId, blobUrl, filename, fileSizeLabel}), `createdExportId`; revoke blob URL เมื่อ unmount
   - `buildInput`: whole → `{scope:"whole"}`; branch → `activeGroupId ? {scope:"branch",rootContext:"group",groupContext:activeGroupId} : {scope:"branch",rootContext:"family"}`; generation_range → validate from ≤ to (error ไทย) แล้ว `{scope,generationFrom,generationTo}`
   - `createPreview`: POST create → สำเร็จ fetch download → blob URL + preview; ถ้า create สำเร็จแต่ download ล้มเหลว เก็บ `createdExportId` + แสดงปุ่ม `retryPreviewDownload` (ไม่สร้าง job ซ้ำ); error mapping ผ่าน resolver
5. **Panel (`tree-pdf-export-panel.tsx`):**
   - Card + scope `FilterChip` group (`aria-label`), branch hint (group name / ครอบครัว + root-unset note), generation selects (`aria-label` "ตั้งแต่รุ่น"/"ถึงรุ่น" — เพิ่มหลัง smoke พบ accessible name exact label ติด option text), scope note, error alert (`role="alert"`) + retry button, ปุ่ม "สร้างตัวอย่าง PDF"/"กำลังสร้าง PDF...", active-slot note
   - Preview state: heading/ขนาดไฟล์ (`formatStorageBytes`), ปุ่ม "บันทึกไฟล์ PDF", คำอธิบายว่า preview fetch ถูกบันทึกเป็น audit download, `<iframe title="ตัวอย่างไฟล์ PDF ผังครอบครัว" src={blobUrl}>` สูง 360px mobile / 480px sm ขึ้นไป, active-slot note; ฟอร์มเลือก scope ถูกซ่อนเมื่อมี preview
6. **Tests:** ใหม่ `tree-pdf-export-panel.test.tsx` 1 (SSR panel title/scope chips/create button/active-slot note, ไม่มี iframe/preview) + `resolve-tree-pdf-error-message.test.ts` 2; integration `tree-pdf-export.integration.test.ts` เพิ่ม download ของ export `generation_range` (regression digest fix) และแก้ partner fixture ให้ `fromMemberId < toMemberId` (DB check constraint) → 2 passed

## ไฟล์

- UI: `src/app/families/[familyId]/tree/page.tsx`, `src/features/tree/components/tree-pdf-export-panel.tsx` (+test), `src/features/tree/hooks/use-tree-pdf-export.ts`, `src/features/tree/types.ts`, `src/features/tree/constants/tree-pdf-content.ts`, `src/features/tree/utils/request-create-tree-pdf-export.ts`, `request-fetch-tree-pdf-export.ts`, `resolve-tree-pdf-error-message.ts` (+test), `save-tree-pdf-preview.ts`
- Backend fix: `src/server/exports/tree-pdf-export.ts` (deterministic scope digest), `tree-pdf-export.integration.test.ts` (regression + partner fixture)
- Docs: ADR-0227, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API contract/Worker change; ไม่มี preview route

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **766 passed / 79 skipped** (+3 unit), `pnpm build` ผ่าน
- Targeted integration `tree-pdf-export.integration.test.ts` (dev DB + InMemory storage) **2 passed** (52.39s) รวม download export `generation_range`
- API smoke `smoke-tree-pdf-export-api.mjs` re-run **PASS run3** (หลัง digest fix; 7570 bytes PDF)
- Browser smoke `smoke-tree-pdf-ui.mjs` (Playwright Chromium + AxeBuilder, production build + dev DB + real R2 + temp owner/viewer/family 4 members) — **PASS run7**:
  - owner desktop `/families/{id}/tree`: heading แผง "ส่งออกผังเป็น PDF" + chip "ทั้งผัง" aria-pressed true; เลือก "สาขา" แสดง hint "ใช้จุดเริ่มต้นผังของทั้งครอบครัว" แล้วกลับ whole; initial overflow 0, axe 0
  - create preview whole → POST 202 + POST download 200 → iframe `title="ตัวอย่างไฟล์ PDF ผังครอบครัว"` src `blob:`; ฟอร์มหาย; DB row kind `tree_pdf`/format `pdf`/status `ready`/options `{scope:"whole"}`/artifactKey; audit `export_download` = 1; preview overflow 0, axe 0
  - click "บันทึกไฟล์ PDF" → browser download ชื่อ `our-roots-tree-export-<id>.pdf` ขนาด 7903 bytes ขึ้นต้น `%PDF-`
  - viewer mobile 390: panel overflow 0, axe 0; เลือก chip "ช่วงรุ่น" → select "ตั้งแต่รุ่น"/"ถึงรุ่น" เลือก 1..1 → create preview → DB options `{scope:"generation_range",generationFrom:1,generationTo:1}` status ready; iframe แสดง; audit download 1; preview overflow 0, axe 0
  - axe **4 states 0 violations**, overflow **4 checks 0**, pageErrors 0; server log ไม่มี passphrase/username; cleanup users/families/jobs/members/roots/rateLimit = 0
  - หมายเหตุ run1–6: (1) smoke หา select ด้วย label exact ไม่เจอเพราะ `<label>` ครอบ option text → เพิ่ม `aria-label` ให้ select (ปรับ accessibility); (2) fixture partner ชน DB check `fromMemberId < toMemberId` → แก้ fixture sort (และแก้ integration fixture ให้ deterministic); (3) `generation_range` download 409 `EXPORT_INVALIDATED` จาก digest key-order bug จริง → แก้ service + regression → run7 PASS
- **ยังไม่รัน:** visual inspect PDF/Thai shaping/print, full e2e/integration suites, Safari/Firefox inline PDF preview/device/screen reader/perf, production deploy/font tracing proof

## ข้อจำกัด / ต่อไป

- **Preview fetch = audit download:** การโหลด blob มาแสดง iframe เรียก download endpoint ครั้งเดียว → audit `export_download` 1 ครั้ง; ปุ่มบันทึกไฟล์ใช้ blob เดิมไม่ยิง API ซ้ำ; ยังไม่มี preview endpoint แยกที่ไม่ audit
- **Active slot:** เมื่อสร้างตัวอย่างแล้ว job อยู่ในสถานะ `ready` และกินช่อง export active ต่อ actor 7 วัน (ร่วมกับ user/family export) — ฟอร์มถูกซ่อนหลัง preview; ถ้า reload/เปลี่ยน scope จะสร้างใหม่ไม่ได้จนกว่าไฟล์จะหมดอายุ/ถูก invalidate (ยังไม่มี cancel/delete/list route); UI แสดงคำเตือนเรื่องนี้แล้ว
- **ไม่มี persisted preview:** reload แล้ว preview/exportId หาย (ต้องสร้างใหม่/ยังติด active slot); ไม่มีลิงก์ย้อนดู tree export เก่า
- **Branch scope:** ใช้จุดเริ่มต้นผังของ context ปัจจุบัน (family หรือกลุ่มที่กำลังดูผ่าน `?group=`) เท่านั้น ยังไม่มีตัวเลือกสาขาอื่นในแผง; generation options มาจาก effectiveGeneration ของ active members ทั้งหมด
- **PDF content:** ยังไม่มีรูปโปรไฟล์/ภาพ; Thai shaping/print visual QA ยังไม่ทำ; iframe PDF preview ขึ้นกับ browser รองรับ blob PDF viewer (Chrome/desktop ปกติ; Safari/mobile อาจไม่ inline)
- ถ้าสิทธิ์ family ถูกถอนระหว่าง preview: download/create คืน 403/404 → error ไทย; ยังไม่มี dynamic no-access state โดยไม่ reload; log/audit ไม่มี URL/secret
- ยังไม่ทำ tree PDF portraits/images, list route, cancel/delete, persisted preview, visual/print QA, production deploy; งาน IT-016/IT-018/IT-024/Ops ยังค้างตามเดิม
