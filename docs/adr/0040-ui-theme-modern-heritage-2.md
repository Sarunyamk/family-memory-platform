# UI theme หลัก — Modern Heritage 2.0 (สมุดครอบครัวไทย)

วันที่: 2026-12-22; สถานะ: ผู้ใช้เลือกแนวทาง A ในการ sign-off 2026-12-22

## ข้อตัดสินใจ

เลือก **A — Modern Heritage 2.0 “สมุดครอบครัวไทย”** เป็นแนวทางภาพจำหลักของผลิตภัณฑ์: ต่อยอด Modern Heritage เดิม ใช้กระดาษครีมอุ่น เขียวป่าลึก ทองเหลือง และอิฐแดงเป็นจุดเน้น; ฟอนต์หลัก Noto Serif Thai (หัวเรื่อง) + Noto Sans Thai (เนื้อหา/UI) ตามข้อเสนอใน [ui-theme-direction-draft.md](../ui-theme-direction-draft.md)

แนวทาง B (Indigo Loom), C (Sunlit Scrapbook), D (Botanical Calm) ไม่ได้เลือกเป็น theme หลักในรอบนี้ (ยังเก็บเป็นทางเลือกในเอกสารได้)

## รายละเอียดที่บันทึก

- Design tokens/typography/contrast/component guidance อยู่ใน [ui-theme-direction-draft.md](../ui-theme-direction-draft.md) §4; เป็น implementation baseline ที่ต้องผ่าน UI/accessibility review และทดสอบจริงใน Phase 1/QA21 ก่อน freeze รายละเอียดหน้าจอ
- ธีมบอร์ด 3 แบบ (`ความทรงจำดีดี` default, `วันดีดี`, `ไปเที่ยว`) และธีม Memories 3 แบบ (`สมุดภาพ` default, `โพลารอยด์`, `เรียบง่าย`) ยังใช้ชื่อ/ค่าเริ่มต้นตาม requirements และข้อเสนอ palette/โทนในเอกสารข้างต้น โดยต้อง review/freeze ก่อน implement
- หลัก accessibility คงเดิม: WCAG 2.2 AA, body ≥17–18px (ไม่ต่ำกว่า 16), target ≥48px, reduced motion, Thai-first, theme เปลี่ยนโดยไม่กระทบเนื้อหา/ตำแหน่ง

## ข้อจำกัด

- **ยังไม่เริ่ม UI implementation/scaffold/code**; ADR นี้บันทึกการเลือกแนวทางภาพจำ ไม่ใช่ผลทดสอบ a11y/contrast ในระบบจริง
- ก่อน implement ต้องมี design token mapping/Tailwind/shadcn scaffold, asset/license และ test plan ตาม IT-001/IT-020
