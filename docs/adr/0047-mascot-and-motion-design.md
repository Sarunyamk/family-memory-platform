# ADR-0047 — Mascot “อาตี๋”, motion และลวดลายธีมบอร์ด

วันที่: 2026-12-23
สถานะ: accepted (ผู้ใช้ยืนยันแนวทาง v2 หลังดูต้นแบบ 2026-12-23)
เกี่ยวข้อง: [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0040](0040-ui-theme-modern-heritage-2.md), [ADR-0046](0046-v1-freeze-and-phase0-gate.md), [mascot-design-and-motion.md](../mascot-design-and-motion.md), [ui-theme-direction-draft.md](../ui-theme-direction-draft.md)

> **อัปเดต 2026-12-24:** ผู้ใช้ยืนยันให้ **Animation เป็น Requirement ของ Design System ตั้งแต่ต้น** (ตาราง [motion-requirements.md](../motion-requirements.md)); เริ่ม implement shared `AtteeMascot`/motion tokens/primitives และ motion ของ Family Tree แล้ว ([ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md)); รายการอื่นในตารางผูกกับหน้าจอ/ฟีเจอร์ที่จะทำถัดไป

## บริบท

- Theme A — Modern Heritage 2.0 ถูกเลือกไว้ 2026-12-22 (ADR-0040); ก่อนหน้านี้เอกสาร theme ยังไม่ finalize ตัวการ์ตูน/มูฟเมนต์/ลวดลายธีมบอร์ด และระบุข้อเสนอเดิมว่าไม่มี auto-moving/parallax.
- ผู้ใช้ระบุ 2026-12-23 ว่าครอบครัวเป็นแนวสนุก เฮฮา ชอบเล่นไพ่/ของตื่นเต้น ไม่หัวโบราณ และต้องการให้แอปดูมีชีวิต ล้ำสมัย ไม่ใช่สีพื้นเรียบ; **ไม่เอาแนวไทยจ๋า/ผ้าขาวม้า/ลายไทยจัดเต็ม**; ต้องการตัวการ์ตูนที่ยก/ถือบอร์ดเข้ามาวางในแอนิเมชัน (ไม่ใช่บอร์ดโผล่มาเอง), แก้ทรงแขน/แขนเสื้อ, ใส่แว่น, โทนอุ่นขึ้น, ชื่อ **“อาตี๋”**, ออกแนวลูกครึ่งจีน–ไทยแบบนุ่ม ๆ และห้ามเสี่ยงลิขสิทธิ์/การถูกแบนจากทุกสิ่งสร้าง.
- ผู้ใช้ยืนยันแนวทาง v2 (อาตี๋ + ธีมบอร์ด 3 แบบมีลวดลาย + แอนิเมชันถือบอร์ด) และตอบรับค่าเริ่มต้น: ธีมบอร์ดใช้ชื่อ wire เดิม, เสียง SFX เป็นแบบเลือกเปิด/ค่าเริ่มต้นปิด, ไม่มีเพลงพื้นหลัง.

## การตัดสินใจ

1. **Visual direction:** Modern Heritage 2.0 × Playful Modern — คงสีกระดาษอุ่น/เขียว/อิฐ/ทองของ Theme A แต่เพิ่มความสนุกสนาน ทันสมัยแบบ editorial/การ์ตูนพรีเมียม; ตัดองค์ประกอบไทยจ๋า (ผ้าขาวม้า/ลายวัด/ชุดประจำชาติ) และไม่มีลวดลายจีนจัดเต็ม/เครื่องแต่งกาย stereotypes.
2. **Mascot:** ชื่อ **อาตี๋** (รหัสในโค้ด `attee`), chibi หัวโต ตัวเล็ก ผิวอุ่น ยิ้มจริงใจ; หมวกอิฐ + ป้ายส้มมงคล, แว่นทองกลม, เสื้อยืดมัสตาร์ดมีกระเป๋าครีมปักส้ม, กางเกงโอลีฟ, รองเท้าครีม, สร้อยข้อมือแดง/ลูกปัดทอง; แขนโผล่จากปลอกเสื้อสั้นแยกทรงอย่างเป็นธรรมชาติ.
3. **Motion:** หน้าแรก + onboarding/auth ใช้ scroll-driven storytelling/ตัวการ์ตูนนำทางได้; ในแอปใช้เบา ๆ แต่อย่างน้อยทุก activity สำคัญต้องมี feedback/animation สั้น ๆ (เช่น สร้างบอร์ด → อาตี๋ถือบอร์ดเดินเข้ามาแล้ววาง “ปัง!”). ต้องไม่บล็อกงาน, ไม่บังข้อความ/ปุ่ม, ไม่บังคับ scroll, เคารพ `prefers-reduced-motion`, ไม่มี layout shift.
4. **Board themes:** คงชื่อ wire `good_memories` (ค่าเริ่มต้น), `good_days`, `travel`; เปลี่ยนเป็น **layered paper-cut + ภาพประกอบ editorial** (central organic blob ขอบกระดาษครีมซ้อน + ภาพประกอบรอบขอบ เช่น ใบไม้/ส้มมงคล/การ์ดรูป; ดวงอาทิตย์/ว่าว/ลูกโป่ง/ดอกไม้; เครื่องบินกระดาษ/แสตมป์/เข็มทิศ/ตั๋ว) — ไม่ใช่สีพื้นหรือลายจุด/ลายทางแบนแบบเด็ก ๆ และไม่เปลี่ยนตำแหน่ง/ขนาด/metric เนื้อหา.
5. **Sound:** optional SFX เท่านั้น (เช่น ปัง/ปึก/ฟูป) ค่าเริ่มต้นปิด มีปุ่มเปิด-ปิด; สังเคราะห์เองในโค้ดด้วย Web Audio หรือไฟล์ที่สร้างเอง ไม่ใช้ตัวอย่างเสียง/เพลงจากที่อื่น; ไม่มี autoplay/background music.
6. **Original/IP safety:** ตัวการ์ตูน/ภาพประกอบ/ลวดลายทั้งหมดสร้างใหม่จากรูปทรงพื้นฐาน (SVG/CSS) ในโปรเจกต์; ห้ามคัดลอก/เทรซภาพอ้างอิงหรือตัวการ์ตูน/แบรนด์/เกมใด; ไม่ใช้ภาพ AI/stock; ฟอนต์ใช้ OFL ที่มีอยู่; ไอคอน/ไลบรารีใหม่ต้องตรวจ license และบันทึกThird-party notices; เก็บ concept ไว้ที่ [docs/design/attee-mascot-concept.html](../design/attee-mascot-concept.html) (ตัวการ์ตูน/motion) และ [docs/design/board-themes-concept.html](../design/board-themes-concept.html) (ธีมบอร์ด v2).

## ผลกระทบ

- อัปเดต [mascot-design-and-motion.md](../mascot-design-and-motion.md) เป็น canonical design spec ของมูฟเมนต์/ตัวการ์ตูน/ธีมบอร์ด; [ui-theme-direction-draft.md](../ui-theme-direction-draft.md) ถูก supersede เฉพาะส่วน motion/character/board patterns ที่ระบุ.
- ไม่เปลี่ยน route/field/enum/สิทธิ์/ข้อมูล/ธีม Memories หรือชื่อ wire ของธีมบอร์ด; เป็น visual/motion layer เท่านั้น.
- การ implement จริง (SVG component, Motion, optional SFX, board theme CSS tokens, scroll storyboard หน้าแรก) จะทำในงาน UI Phase 2–5 และต้องมี Playwright/axe/reduced-motion/contrast/performance tests ตาม [test-plan-draft.md](../test-plan-draft.md) และ [PROGRESS.md](../PROGRESS.md).
