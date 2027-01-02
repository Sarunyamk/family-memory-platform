# ADR-0228 — IT-017 increment 12: Tree PDF profile photos

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `2d40056`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0227](0227-it017-tree-pdf-ui-preview-and-scope.md), [ADR-0226](0226-it017-tree-pdf-export-backend.md), [ADR-0225](0225-it017-tree-pdf-renderer-core.md), [ADR-0032](0032-web-image-primary-and-video-admission.md), [ADR-0034](0034-profile-image-sources-and-derived-life-book.md), [tree-layout.md](../tree-layout.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก increment 11 (UI preview/scope/save, ADR-0227) เป็น **increment 12**: ใส่รูปโปรไฟล์/รูปการ์ดของสมาชิกลงการ์ดใน PDF tree export ตาม TR-16 ("ภาพ") โดยใช้ Media/MediaVariant เดิม
- ใช้กฎเดียวกับหน้าผังจริง: เลือก **cardImage ก่อน portrait** (`resolveMemberDisplayImage`) และใช้ `projectMemberImage` กรอง `ready` + `visible` + ไม่มี `consentHold`; รูปที่ซ่อน/ถูก consent hold/ยังไม่พร้อม/ไม่มี variant ที่ใช้ได้ → ใช้ placeholder monogram
- **ไม่เพิ่ม** schema/migration/dependency/API contract/Worker/UI change; UI preview เดิมแสดง PDF ที่มีรูปได้ทันที
- ไม่อยู่ในรอบนี้: visual inspect/Thai shaping/print QA, รูปในหน้า overview, list route/cancel, persisted preview, production deploy

## การตัดสินใจ / Implementation

1. **Types (`src/server/exports/tree-pdf-types.ts`):**
   - `TreePdfMemberImageView` = `{ mediaId, mediaRevision, storageKey, mimeType }`; `TreePdfImageAsset` = `{ bytes, mimeType }`; `mimeType` จำกัด `image/jpeg | image/png`
   - `TreePdfMemberView.displayImage: TreePdfMemberImageView | null`
2. **Model loader (`src/server/exports/tree-pdf-export.ts`):**
   - หลังได้ `nodes` ตาม scope: โหลด Media ของ `portraitMediaId`/`cardImageMediaId` เฉพาะ `familyId` เดียวกัน พร้อม `id/status/visibility/consentHold/revision` และ variants (`thumbnail`/`preview`/`primary`, เฉพาะ `storageKey/mimeType/bytes`)
   - ใช้ `projectMemberImage` + `resolveMemberDisplayImage` เลือกรูป; ห้าม Media ที่ `hidden`/`consentHold`/ไม่ `ready`/ไม่มี variant JPEG/PNG/`bytes > MEDIA_LIMITS.maxDerivativeBytes` → `displayImage = null`
   - เลือก variant ตามลำดับ **thumbnail → preview → primary** (ลดขนาด/ประหยัด PDF)
   - digest เพิ่ม `displayImage` (`mediaId/mediaRevision/storageKey/mimeType`) ของทุกสมาชิก → เปลี่ยนรูป/ซ่อน/consent hold/สลับ cardImage-portrait แล้ว export เดิม invalidate 409 `EXPORT_INVALIDATED`
3. **Image fetch (`src/server/exports/tree-pdf-export.ts`):**
   - `loadTreePdfImageAssets` dedupe ตาม `storageKey`, อ่าน `storage.getObject({ maxBytes: MEDIA_LIMITS.maxDerivativeBytes })` แบบขนาน; ถ้า object หาย/อ่านไม่ได้/ว่าง → ข้าม (placeholder) ไม่ทำให้ export ล้มเหลว
   - `createTreePdfExportJob` ส่ง `{ imagesByMemberId }` เข้า `renderTreePdf`; download ยังคงตรวจ digest + ส่ง artifact เดิม (ไม่ render ซ้ำ)
4. **Renderer (`src/server/exports/tree-pdf.ts`):**
   - `renderTreePdf(model, { imagesByMemberId? } = {})`; embed JPEG/PNG ครั้งเดียวต่อ `storageKey` (`pdf.embedJpg`/`embedPng`) และ normalize Uint8Array ที่มี byteOffset ก่อนส่ง pdf-lib; asset ผิดพลาด/bytes เสีย → placeholder
   - การ์ดหน้ารายละเอียดเพิ่มกรอบรูปด้านบน (pad 7, สูง `min(72, 38% ของการ์ด)`) แสดงภาพแบบ contain; ถ้าไม่มีภาพวาดวงกลม monogram อักษรแรกของชื่อเล่น; ข้อความชื่อ/ปี/สถานะ/รุ่นเลื่อนลงมาและยังอยู่ในการ์ด
   - หน้า overview คงเป็นแผนที่ย่อข้อความ/สี (ไม่ใส่รูป) เพื่อรักษาขนาด/ความอ่านง่าย; PDF ภาพรวมยังมีชื่อและเลขหน้าเหมือนเดิม
5. **Tests:**
   - Unit `tree-pdf.test.ts` +1 (รวม 4 tests): ส่ง JPEG/PNG จริง (base64 ขนาดเล็ก) → PDF valid มี embedded image XObject 2 รูป; asset bytes เสีย/ไม่มี → placeholder โดยไม่ throw
   - Integration `tree-pdf-export.integration.test.ts` + media fixtures: member1 cardImage JPEG `thumbnail`; member2 portrait PNG `preview` (fallback); member3 hidden; member4 variant ไม่มี object; member5 consentHold → model `displayImage` ถูกต้อง; export whole และ generation_range มี embedded images 2 รูป; เปลี่ยน cardImage ของ member1 → download เดิม 409 `EXPORT_INVALIDATED` + expired `source_changed`; cleanup media/variants เพิ่ม; เพิ่ม timeout 120s ของ tests/afterAll เพราะ dev DB latency (test1 ~14.3s, test2 ~39.7s, file 74.81s)

## ไฟล์

- `src/server/exports/tree-pdf-types.ts`
- `src/server/exports/tree-pdf-export.ts`
- `src/server/exports/tree-pdf.ts`
- `src/server/exports/tree-pdf.test.ts`
- `src/server/exports/tree-pdf-export.integration.test.ts`
- Docs: ADR-0228, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route/Worker/UI component change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **767 passed / 79 skipped** (+1 unit)
- `pnpm build` ผ่าน
- Targeted unit `tree-pdf.test.ts` **4 passed**
- Targeted integration `tree-pdf-export.integration.test.ts` (dev DB + InMemory storage) **2 passed** (74.81s) รวม embedded images และ invalidation เมื่อเปลี่ยนรูป
- ไม่ได้ rerun browser/API smoke รอบนี้ เพราะไม่มีการเปลี่ยน route/contract/UI; targeted integration + unit ครอบคลุมการโหลด variant จาก storage และการ render

## ข้อจำกัด / ต่อไป

- **หน้า overview ไม่มีรูป** (ตั้งใจ); รูปแสดงเฉพาะการ์ดหน้ารายละเอียด
- **ยังไม่ visual inspect/Thai shaping/print QA**; ขนาด/ความคม/ตำแหน่งกรอบรูปยังไม่ผ่านการตรวจด้วยตาหรือพิมพ์จริง
- **Best-effort รูป:** object หาย/อ่านไม่ได้/variant ไม่ใช่ JPEG/PNG/เกิน 2MB → placeholder โดยไม่แจ้ง error; PDF อาจไม่มีรูปบางคนหาก R2 ล้มเหลวชั่วคราว
- **Digest ตรวจจับการเปลี่ยนรูปผ่าน metadata** (`mediaId/mediaRevision/storageKey/mimeType`); หาก bytes เปลี่ยนโดย metadata เดิมจะไม่ invalidate (สมมติว่า media immutable ตาม lifecycle เดิม) — การซ่อน/consent hold/เปลี่ยน media ID ตรวจได้
- **Performance:** create ยัง render synchronously และตอนนี้ดึงรูปทุกคนใน scope พร้อมกัน; ผังใหญ่มากที่มีรูปจำนวนมากอาจใช้เวลา/หน่วยความจำสูงขึ้น ยังไม่มี queue/limit นอกเหนือ `EXPORT_MAX_ARTIFACT_BYTES` และ max 2MB ต่อรูป
- **รูปที่ฝัง** ใช้ variant `thumbnail`/`preview`/`primary` ตามที่มี; ไม่มี alt text แยกใน PDF (มีชื่อเล่น/ข้อมูลอยู่บนการ์ด)
- ยังไม่ทำ list route/cancel/delete, persisted preview, visual/print QA, production deploy/font packaging proof; งาน IT-016/IT-018/IT-024/Ops ยังค้างตามเดิม
