# ADR-0230 — IT-017 increment 14: Tree PDF visual/print QA and connector fix

วันที่: 2027-01-02
สถานะ: implemented + verified + committed 2027-01-02 (code `5359a77`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0229](0229-it017-tree-pdf-saved-preview-resume.md), [ADR-0228](0228-it017-tree-pdf-profile-photos.md), [ADR-0227](0227-it017-tree-pdf-ui-preview-and-scope.md), [ADR-0225](0225-it017-tree-pdf-renderer-core.md), [tree-layout.md](../tree-layout.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก increment 9–13: ยังไม่เคยตรวจ PDF ด้วยตาจริง (TR-16 ระบุ "คำไทย/ภาพ/legend/เลขหน้าอ่านได้") — increment 14 เป็น **visual/print QA** และแก้ข้อบกพร่องที่พบ
- ตรวจ PDF ที่ได้จาก `renderTreePdf` จริงด้วย Chrome PDF viewer (headed ผ่าน Playwright, viewport 1500×900, `#toolbar=0&navpanes=0&page=N`) — หมายเหตุ: Chrome headless screenshot ของ PDF ได้ภาพขาว จึงใช้ headed Chrome; ภาพหลักฐานเก็บชั่วคราวใน `C:/Users/Mink/AppData/Local/Temp/opencode/tree-pdf-visual-*` (ไม่ commit binary)
- **ไม่มีการเปลี่ยน** schema/migration/dependency/API contract/Worker/UI; แก้เฉพาะ renderer + unit test

## Fixture ที่ตรวจ

1. **Small:** 4 สมาชิก 2×2 (รุ่น 1–2) — รูป JPEG + PNG (`displayImage` + `imagesByMemberId`), placeholder monogram 2 คน, ชื่อไทยมีสระ/วรรณยุกต์ (`ปู่สมปอง`, `ย่ามาลี กาญจน์`, `พ่ออรุณ`, `อาเพ็ญ`), alias/ปีเกิด/ปีเสียชีวิต/สถานะ, partner/parent edges
2. **Large:** 6 คอลัมน์ × 3 แถว = 18 สมาชิก 3 รุ่น, รูป 4 คน (JPEG/PNG), parent edges ข้ามแถว + partner ข้ามหน้า → **5 หน้า** (overview + 4 detail)
3. **Empty:** สาขาที่ยังไม่มีสมาชิก → 1 หน้า empty state

## ข้อบกพร่องที่พบและแก้

1. **Cross-page connectors มองไม่เห็น (แก้แล้ว):** `clipSegmentToRect` คืนจุดเริ่ม (`tMin`) แทนที่จะคืนขอบเขตทางออก (`tMax`) เมื่อจุดเริ่มอยู่ใน content rect ทำให้เส้นยาวศูนย์; การ์ดที่วาดทีหลังยังปิดจุด/ป้ายเลขหน้า → ไม่มีเส้นเชื่อม/จุด/`หน้า N` บน PDF จริง
   - แก้ `src/server/exports/tree-pdf.ts`: return `tMax` + export helper เพื่อทดสอบ
   - เพิ่ม unit test `clipSegmentToRect` 3 ทิศ (ขวา/บน/ซ้าย) → คืนขอบเขตถูกต้อง
   - ตรวจซ้ำ: หน้า 2–5 แสดงเส้นประ/จุด/`หน้า ๒`/`หน้า ๓`/`หน้า ๔` ตามปลายทาง ไม่ถูก clipping และไม่อยู่ทับการ์ด
2. **เลขหน้า empty state เป็นเลขอารบิก (แก้แล้ว):** header หน้า empty ใช้ `1 / 1` ขณะหน้าอื่น/footer ใช้เลขไทย → เปลี่ยนเป็น `formatThaiDigits(1)` → `๑ / ๑`; ตรวจซ้ำแล้ว
3. **ตรวจผ่านโดยไม่พบข้อบกพร่องเพิ่ม:**
   - Thai shaping ตัวอย่าง: สระ/วรรณยุกต์/การันต์อ่านถูกต้อง (`ปู่สมปอง`, `ย่ามาลี กาญจน์`, `พ่ออรุณ`, `อาเพ็ญ`) ทั้งชื่อเล่น/alias/ปี/สถานะ
   - กรอบรูป: JPEG/PNG แสดงแบบ contain ไม่ยืด/ไม่บิด, placeholder วงกลม monogram ตรงกัน, ข้อความไม่ทับกรอบ/กันเอง
   - Overview: แผนที่ย่อ 18 การ์ด, ชื่อ/กรอบเส้นประแผ่น `หน้า ๒`–`หน้า ๕`, summary/legend/footer/page number อ่านได้
   - 5 หน้าเป็น A4 landscape เท่ากัน; footer มี credit/วันที่/legend/เลขหน้าไทย; empty state message จัดกลางอ่านได้

## ไฟล์

- `src/server/exports/tree-pdf.ts` (fix `clipSegmentToRect` + empty page header digits)
- `src/server/exports/tree-pdf.test.ts` (unit test `clipSegmentToRect`)
- Docs: ADR-0230, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API/Worker/UI change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- `pnpm test` **770 passed / 79 skipped** (+1 unit)
- `pnpm build` ผ่าน
- Targeted unit `tree-pdf.test.ts` **5 passed** (เพิ่ม `clipSegmentToRect` exit-boundary 3 ทิศ)
- Visual QA (Chrome PDF viewer headed, 2027-01-02): ภาพ `tree-pdf-visual-small-v2-p1.png`, `tree-pdf-visual-large-v2-p1..p5.png`, `tree-pdf-visual-empty-v2-p1.png` — ตรวจด้วยตาแล้วตามข้อ 3
- หมายเหตุ: ก่อน fix เคยเห็นภาพ `tree-pdf-visual-large-fresh-p2/p3.png` ที่ไม่มี connector; หลัง fix ภาพ v2 แสดง connector ครบ

## ข้อจำกัด / ต่อไป

- **Visual QA เป็น manual:** ไม่มี automated pixel regression; ตัวอย่าง Thai shaping จำกัดเฉพาะชื่อที่ทดสอบ ไม่ครอบคลุมทุกตัวอักษร/ทุกฟอนต์
- **Chrome PDF viewer เท่านั้น:** ยังไม่ตรวจ Safari/Firefox/mobile PDF viewer/Adobe Acrobat; ยังไม่ทดสอบพิมพ์จริงบนเครื่องพิมพ์ (paper margin/scale/สี/หมึก) — physical print QA ยังเปิด
- Overview ยังไม่มีรูป (ตั้งใจ) และไม่มี alt text แยกใน PDF
- ยังไม่ทำ tree PDF list route/cancel, persisted preview, production deploy/font packaging proof; งาน IT-016/IT-018/IT-024/Ops ยังค้างตามเดิม
