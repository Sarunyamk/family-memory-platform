# ADR-0225 — IT-017 increment 9: Tree PDF renderer core (pdf-lib + fontkit)

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `1e8ca02`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0014](0014-shared-tree-layout-and-personal-view.md), [ADR-0007](0007-privacy-consent-retention-export-deletion.md), [ADR-0214](0214-it017-user-export-backend-increment-1.md), [tree-layout.md](../tree-layout.md), [tech-stack.md](../tech-stack.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- IT-017 tree PDF ยังไม่ได้ทำ; ADR-0014/tree-layout กำหนด PDF เท่านั้น (Should): เลือกทั้งผัง/สาขา/ระดับรุ่น + preview, สมาชิก Family รวม Viewer ส่งออกผังที่ตนมีสิทธิ์ดูได้, ผังใหญ่หลายหน้าพร้อมภาพรวม/จุดเชื่อม/เลขหน้า, ข้อความไทย/legend อ่านได้, ห้ามยืมสิทธิ์ ZIP export ของ FO/SA
- **การตัดสินใจ library (คุยก่อนโค้ดตามกฎ AGENTS):** ผู้ใช้อนุมัติแนวทาง **`pdf-lib` + `@pdf-lib/fontkit`** (2027-01-02, ถามผ่าน question tool) — เป็น dependency ฟรี (MIT, pure JS, zero-baht) ทำงานบน Node runtime; ใช้ฟอนต์ **Noto Sans Thai variable TTF** (SIL OFL 1.1) ที่มีอยู่แล้วใน repo (`src/assets/fonts/noto-sans-thai-variable.ttf`) แบบ embed subset — ไม่เพิ่มบริการเสียเงิน/ไม่ใช้ headless browser
- รอบนี้เป็น **IT-017 increment 9 (renderer core เท่านั้น):** สร้าง PDF A4 landscape จาก `TreePdfModel` (layout/members/relationships ที่ caller เตรียม) — ยังไม่มี route/loader/scope filtering/UI preview/download/portrait image embedding (จะทำ increment ถัดไป); **ไม่มี schema/migration/API/Worker/UI change**
- **ไม่อยู่ในรอบนี้:** `POST/GET/download /api/families/[familyId]/tree/exports`, การ map `scope: whole|branch|generation_range` จาก `readFamilyTree`/loader, ExportJob create/status/download/audit/active-slot, UI preview/selector/download, รูปโปรไฟล์/ภาพสื่อ, cleanup/disk accounting, production deploy

## การตัดสินใจ / Implementation

1. **Dependencies (`package.json`, `pnpm-lock.yaml`):** เพิ่ม `pdf-lib` `1.17.1` + `@pdf-lib/fontkit` `1.1.1` (dependency ฟรี; audit/deprecation check ผ่าน; ยังไม่มี license review ค้างก่อนแจกจ่าย) — `docs/tech-stack.md` ระบุแนวทาง/เวอร์ชัน + สถานะ awaiting review
2. **Constants/content (`src/features/tree/constants/tree-pdf-content.ts`):** Thai copy กลางของ PDF (title/scope labels/overview/legend/page labels/empty state/life status labels/footer) — ไม่มี raw hex ใน UI; สีใช้ `rgb()` ใน server renderer
3. **Types (`src/server/exports/tree-pdf-types.ts`):** `TreePdfModel` (`familyName`, `scopeLabel`, `generatedAt`, `expiresAt`, `members` (`TreePdfMemberView`: nickname/alias/birthYear/birthYearUnknown/deathYear/lifeStatus/effectiveGeneration/position), `relationships` (`TreePdfRelationshipView`: kind/subtype/roleLabel), `layout: TreeLayoutMetrics`)
4. **Font loader (`src/server/exports/tree-pdf-font.ts`):** `loadTreePdfFontBytes()` อ่าน `src/assets/fonts/noto-sans-thai-variable.ttf` จาก `process.cwd()` แบบ cache ต่อ process; หมายเหตุ: production/serverless ต้องมี asset นี้ใน deployment bundle (ยังไม่ยืนยัน tracing/Vercel)
5. **Renderer (`src/server/exports/tree-pdf.ts`):** `renderTreePdf(model): Promise<Uint8Array>` — pdf-lib + fontkit:
   - หน้า **A4 landscape** `841.89 × 595.28` pt; margin 28, header 26, footer 22; embed font subset 1 ครั้ง; ตั้ง metadata title `${documentTitlePrefix} ${familyName} · ${scopeLabel}`, author/creator/producer `Our Roots`, creation/modification date = `generatedAt`
   - **Tiling:** หน้าละ **4 คอลัมน์ × 2 แถว** ของ layout grid (`COLUMNS_PER_PAGE=4`, `ROWS_PER_PAGE=2`); scale = min(หน้า/ tile, 0.95) → การ์ด ~136–148×178–194 pt อ่านข้อความไทยได้; `tileBoundsFor` คำนวณขอบเขตต่อแผ่น (padding/gutter 22)
   - **Overview page:** แสดงเมื่อ detail pages > 1 (หน้าแรก): title/summary (สมาชิก/รุ่น/จำนวนหน้า/created/expires/legend) + miniature ของทั้งผัง (เส้นความสัมพันธ์ + การ์ดสีอ่อน + ชื่อย่อ) + กรอบเส้นประระบุแต่ละแผ่นพร้อมเลขหน้า (`หน้า N`) — หน้า detail เริ่มที่หน้า 2
   - **Detail pages:** header ชื่อครอบครัว/scope + `หน้า X / Y`; วาดเส้นพ่อแม่–ลูก (elbow 3 ช่วงเส้นทึบ), คู่ครอง (เส้นประ), อดีตคู่ (เส้นจุด) ก่อนการ์ด; การ์ดแสดง nickname/alias (ถ้ามี)/ปีเกิด-ปีเสียชีวิต (`formatTreeLifeYears`)/สถานะชีวิต/รุ่น (`formatThaiDigits`); ตัดข้อความด้วย `Intl.Segmenter("th", { granularity: "grapheme" })` + `...` กันตัดสระ/วรรณยุกต์; footer legend + วันที่สร้าง + เลขหน้า
   - **Cross-page connectors:** relationship ที่ปลายหนึ่งอยู่นอกแผ่น → ลากเส้นจาก anchor ไปยังขอบ content (Liang–Barsky clip) + จุดสีอิฐ + ป้าย `หน้า N` ของปลายทาง (dedupe ต่อหน้า/ตำแหน่ง)
   - **Empty state:** ไม่มีสมาชิก → 1 หน้าแจ้ง "ไม่มีสมาชิกในขอบเขตที่เลือก" / "เลือกขอบเขตหรือตรวจสอบข้อมูลผัง แล้วสร้างไฟล์ PDF ใหม่อีกครั้ง"; page size คงที่
6. **Tests (`src/server/exports/tree-pdf.test.ts` 3 tests):**
   - small model (4 members/3 relationships: partner+parent_child+unknown subtype, Thai nicknames/alias/unknown birth/deceased) → 1 page, `%PDF-`, pdf-lib reload สำเร็จ, page size ตรง, title มีชื่อครอบครัว+scope, author `Our Roots`, bytes < 50 MiB
   - large model 6×3 = 18 members + parent-child 15 + partner married/former ข้ามหน้า → **5 pages** (overview + 2 page-columns × 2 page-rows), ทุกหน้าขนาด A4 landscape, โหลดผ่าน
   - empty model → 1 page empty state valid PDF

## ไฟล์

- Deps: `package.json`, `pnpm-lock.yaml`
- Constants: `src/features/tree/constants/tree-pdf-content.ts`; `src/domain/constants/exports.ts` (`EXPORT_PDF_MIME_TYPE = "application/pdf"`)
- Server: `src/server/exports/tree-pdf-types.ts`, `tree-pdf-font.ts`, `tree-pdf.ts`, `tree-pdf.test.ts`
- Docs: ADR-0225, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft/tech-stack
- **ไม่มี:** schema/migration/API route/Worker/UI change

## หลักฐาน

- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` **763 passed / 77 skipped** (+3), `pnpm build` ผ่าน
- Targeted test `tree-pdf.test.ts` **3 passed** (PDF valid/load ผ่าน; page counts/size/metadata ตามด้านบน)
- ยังไม่ได้ visual inspect ไฟล์ PDF บนโปรแกรมอ่าน/พิมพ์จริง หรือ Thai shaping visual QA; ยังไม่ได้ทดสอบ browser/device/print/free-tier PDF size จริง

## ข้อจำกัด / ต่อไป

- **ยังไม่ใช่ฟีเจอร์ครบ:** ยังไม่มี route `POST/GET/download /api/families/[familyId]/tree/exports`, loader/scope mapping (`whole`/`branch`/`generation_range`), ExportJob create/status/download/audit/active slot/shared slot, Digest invalidation, UI preview/selector/download — increment ถัดไป
- **ยังไม่มีรูปโปรไฟล์/ภาพใน PDF:** การ์ดเป็นข้อความ+เส้นความสัมพันธ์เท่านั้น (TR-16 "ภาพ" ยังต้องทำภายหลัง — ต้องดึง media variant/ตรวจสิทธิ์/consent และ pdf-lib รองรับ JPEG/PNG; webp ต้องแปลง)
- **Font path runtime:** `loadTreePdfFontBytes()` ใช้ `process.cwd()/src/assets/fonts/...`; ต้องตรวจ packaging/Vercel output tracing หรือย้ายไปอ่านผ่าน static asset; ยังไม่ test production deploy
- **Thai shaping:** pdf-lib + fontkit วาดข้อความได้ไม่ error และ PDF valid แต่ยังไม่ได้ตรวจภาพจริงว่าตำแหน่งสระ/วรรณยุกต์ถูกต้อง 100% (ควรมี visual QA ก่อนปิด tree PDF)
- **Page size/quality:** เลือก A4 landscape 4×2 cards/หน้า + overview + connectors เป็น design แรก; ค่ากระดาษ/ขอบเขต/ขนาดไฟล์ยังไม่ freeze (Ops/QA); ไม่มีขนาดไฟล์สูงสุด/บีบอัด/limit check ใน renderer (รอ EXPORT_MAX_ARTIFACT_BYTES ที่ service)
- **Dependency/license:** pdf-lib MIT, @pdf-lib/fontkit MIT, Noto Sans Thai OFL 1.1 — ตรวจ license files/headers ก่อน distribute; ไม่เพิ่ม paid service
- ยังไม่ทำ tree PDF UI, portrait images, production deploy; งาน IT-016/IT-018/IT-024/Ops ยังค้างตามเดิม
