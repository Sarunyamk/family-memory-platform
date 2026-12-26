# Mascot, Motion และลวดลายธีมบอร์ด — v1 design direction

> **สถานะเอกสาร (2026-12-26):** v1 frozen specification ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) — เอกสารนี้เป็นข้อกำหนด/แนวทาง ไม่ใช่สถานะงานปัจจุบัน; ถ้อยคำเช่น “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่ freeze” ในเนื้อหาเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze. สถานะ implement และงานที่เหลือดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

อัปเดต: 2026-12-23 — ผู้ใช้ยืนยันแนวทาง v2 ([ADR-0047](adr/0047-mascot-and-motion-design.md)); ใช้คู่กับ [ui-theme-direction-draft.md](ui-theme-direction-draft.md) (สี/ตัวอักษร/contrast ของ Theme A Modern Heritage 2.0) และ [test-plan-draft.md](test-plan-draft.md). **ยังไม่ implement UI ในรอบเอกสารนี้** — เป็น design/motion spec สำหรับงาน UI ใน Phase 2–5; ภาพต้นแบบตัวการ์ตูน/motion: [docs/design/attee-mascot-concept.html](design/attee-mascot-concept.html); ภาพต้นแบบธีมบอร์ด v2: [docs/design/board-themes-concept.html](design/board-themes-concept.html)

> **อัปเดต implementation 2026-12-24:** เริ่มใช้จริงแล้วบางส่วน — shared `AtteeMascot` (`src/components/mascot/attee-mascot.tsx`, original SVG + idle bob, reduced-motion static), motion tokens (`src/lib/constants/ui/motion.ts`), button/chip squash-stretch, และ motion ของ Family Tree (card entrance/hover tilt, view switch morph, search camera focus, save checkmark, mascot empty/loading) ตาม [motion-requirements.md](motion-requirements.md) + [ADR-0059](adr/0059-real-family-tree-ui-react-flow-and-root-setter.md); ส่วนที่เหลือในตารางยัง Planned ตามหน้าจอ/ฟีเจอร์

## 1. ทิศทางภาพรวม

- **Modern Heritage 2.0 × Playful Modern**: คงสีกระดาษอุ่น เขียวป่า อิฐแดง ทอง ของ Theme A แต่บุคลิกสนุก เฮฮา ชอบเล่นการ์ด/ของตื่นเต้น ทันสมัย ไม่หัวโบราณ
- **ไม่มีกลิ่นไทยจ๋า**: ไม่ใช้ผ้าขาวม้า ลายไทย/ลายวัด ชุดประจำชาติ หรือสัญลักษณ์ไทยจัดเต็ม; ลูกครึ่งจีน–ไทยแสดงแบบนุ่ม ๆ ผ่านสีอุ่น แว่นทองกลม ป้ายส้มมงคล สร้อยข้อมือแดง/ลูกปัดทอง โดยไม่มีลวดลายจีนจัดเต็มหรือ stereotype
- **Photo & story first**: ตัวการ์ตูนและลวดลายเป็นตัวประกอบ/ผู้นำทาง ไม่แย่งความสนใจจากภาพและเนื้อหา
- **ทุกอย่าง original**: สร้างจากรูปทรงพื้นฐาน (SVG/CSS) ในโปรเจกต์; ห้ามคัดลอก/เทรซภาพอ้างอิง ตัวการ์ตูน แบรนด์ เกม หรือภาพ AI/stock; ฟอนต์ใช้ OFL ที่มีอยู่; ไลบรารี/ไอคอนใหม่ต้องตรวจ license และบันทึก third-party notices

## 2. ตัวการ์ตูน “อาตี๋” (`attee`)

- **ชื่อ:** อาตี๋ (โค้ด/id: `attee`) — chibi เด็กผู้ชายหัวโต ตัวเล็ก ผิวอุ่น ยิ้มจริงใจ บุคลิกอบอุ่น ขี้เล่น ขี้สงสัย ชอบความสนุก
- **สีหลัก:**

| ส่วน | สี |
| --- | --- |
| เส้นขอบ | `#302018` |
| ผิว | `#F4C9A4` (แก้ม `#E98973` opacity ~.45) |
| ผม | `#2B1C16` |
| หมวก | อิฐ `#B45438`, ปีกหมวก `#8F3E2C`, ปุ่มทอง `#E0B458` |
| แว่น | ทองกลม `#D7A84E` (กรอบนอก `#302018`) |
| เสื้อยืด | มัสตาร์ด `#E3AA45`, เงา `#C98D2E`, กระเป๋าครีม `#FFF2DC` |
| กางเกง | โอลีฟ/เขียว `#456B5C` |
| รองเท้า | ครีม `#FFF2DC`, พื้น `#B78A5A`, แถบอิฐ `#B45438` |
| เครื่องประดับ | ป้ายส้มมงคลบนหมวก/กระเป๋า `#E8B24A` + ใบ `#6E9B72`; สร้อยข้อมือแดง `#C44D3F` + ลูกปัดทอง `#E6B85A` |

- **โครงสร้าง/anatomy ที่ล็อก:** แขนต่อเนื่องจากในปลอกเสื้อสั้นแยกทรงจากลำตัว ปลายปลอกคลุมต้นแขนพอดี มือกลมกลืนกับข้อมือ — ห้ามใช้ชายเสื้อเป็นสามเหลี่ยมหรือแขนลอย; ภาพต้นแบบ/viewBox อยู่ที่ [design/attee-mascot-concept.html](design/attee-mascot-concept.html)
- **สีเสื้อผ้าตามธีม:** ใช้ชุดหลักชุดเดียวเป็นค่าเริ่มต้น; จะเพิ่ม variant สีตามธีมบอร์ดได้ในอนาคตโดยไม่เปลี่ยนโครงสร้าง/ใบหน้า
- **การใช้งาน:** เป็น guide/helper ในหน้าแรก onboarding/auth, empty state, loading, toast/ผลลัพธ์ และ activity feedback; ไม่บังข้อความ/ปุ่ม/ฟอร์ม; ขนาดมือถือไม่ใหญ่เกินพื้นที่เนื้อหา
- **การเข้าถึง:** ถ้าเป็นภาพประดับใช้ `aria-hidden="true"`; ถ้าสื่อความหมายต้องมีข้อความ/alt ภาษาไทยกำกับ; ห้ามใช้ตัวการ์ตูนสื่อสถานะอย่างเดียว

## 3. Motion และ Scroll Storytelling

### 3.1 หลักการ

- ใช้ Motion (ติดตั้งอยู่แล้ว) + CSS transform/opacity + SVG/CSS; **ไม่ใช้ video/WebGL/Lottie หนัก** และไม่ใช้บริการเสียเงิน
- อนุญาต **scroll-linked motion แบบควบคุม** ที่หน้าแรก/onboarding/auth และ storytelling บางหน้า; ไม่บังคับ scroll (scroll-jacking), ไม่เลื่อนความเร็ว/content หลัก, ไม่มี auto-carousel/auto-loop บนเนื้อหา
- ระยะเวลา feedback: micro 120–180ms, activity สำคัญ 0.5–0.9 วิ, sheet/dialog 220–260ms; easing `cubic-bezier(.2,.8,.2,1)` หรือ `ease-out`
- **ไม่บล็อกงาน:** animation เล่นหลัง/interactive คู่กับ state จริง; ถ้าบันทึกไม่สำเร็จ ให้ย้อน/animation ผิดพลาดพร้อม error ที่อ่านได้; ห้ามแสดง saved ก่อน server ยืนยัน
- **Reduced motion:** `prefers-reduced-motion: reduce` → ปิดการวิ่ง/บิน/parallax/scroll-linked ทั้งหมด เหลือ fade ≤120ms หรือแสดงสถานะสุดท้ายทันที; ยังต้องเห็น feedback ว่าเกิดอะไรขึ้น (aria-live/ข้อความ)
- **Performance:** ใช้เฉพาะ transform/opacity, `will-change` เท่าที่จำเป็น, หยุด animation เมื่ออยู่นอกจอ (IntersectionObserver), lazy โหลดของหนักใต้ fold, เป้า LCP ≤3s p75 มือถือ 4G, interaction ~30fps ขึ้นไป, ไม่มี layout shift (reserve ขนาดกรอบ/area ล่วงหน้า)

### 3.2 หน้าแรก (ตัวอย่าง scroll storyboard)

1. Hero: ต้นไม้ครอบครัวเส้นหมึก/Nodes; อาตี๋ยืน/วิ่งอยู่บนเส้นรากไม้
2. เมื่อ scroll: อาตี๋วิ่งไปตามเส้นทางราก/เถาวัลย์ (sticky path บน desktop; บนมือถือเล็กลง/ย้ายไปช่องว่างระหว่าง section ไม่บังข้อความ) และดึงเชือก/ริบบิ้นที่ผูกกับกรอบรูป → การ์ดภาพ/โพลารอยด์สไลด์เข้ามาเอียงเบา ๆ
3. แต่ละ section: ใบไม้/กิ่งไม้ค่อย ๆ งอก, การ์ดฟีเจอร์ reveal แบบนุ่มนวล, เส้นความคืบหน้าเป็นเถาวัลย์โตตาม scroll
4. ช่วงท้าย: อาตี๋ถือกล้อง/การ์ดรูป/ธงชูชวนเริ่มใช้งาน — ข้อความ/CTA ต้องอ่านได้โดยไม่ต้องรอ animation

### 3.3 Activity feedback ในแอป

| Activity | Idea (ไม่บังคับรายละเอียดposes จนถึงตอน implement) |
| --- | --- |
| สร้างบอร์ด | อาตี๋**ถือบอร์ดในมือ** (บอร์ดผูกกับการเคลื่อนที่ของตัวการ์ตูน) เดิน/ยกเข้ามา → วางลง “ปัง!/ปึก!” → บอร์ด settle เข้าที่; **ไม่ใช่บอร์ดโผล่หรือร่วงเอง** |
| สร้าง User/เชิญสมาชิกสำเร็จ | อาตี๋แตะ/ปั๊มการ์ดสมาชิก หรือโบกมือต้อนรับ |
| สร้าง Memory/Memories | อาตี๋ปักรูป/การ์ดลงสมุดภาพ หรือดึงรูปเข้าฉาก |
| สร้าง/แก้ Member | อาตี๋วางป้ายชื่อ/รูปโปรไฟล์ลงการ์ด |
| Seal Capsule | ตราประทับขี้ผึ้ง/แสตมป์กดลง (อาจมีอาตี๋ช่วยกด) |
| Empty/Loading/Error | อาตี๋ยืนงง/ถือแว่น/ชี้ทาง; error ต้องมีข้อความและวิธีแก้ที่ชัดเจน |

- Activity ที่กรอกข้อมูลยาว (auth/form) ใช้ motion เบา/สุภาพ เล่นเฉพาะจุดสำคัญ ไม่รบกวนการพิมพ์
- Activity ระหว่างอ่าน/แก้บอร์ด/Memories ใช้เฉพาะ micro-interaction (การ์ดเข้าที่, ปุ่มตอบสนอง, presence) ไม่มี animation หนัก

### 3.4 เสียง (Optional SFX)

- **ค่าเริ่มต้นปิด**; มีปุ่มเปิด-ปิดเสียงเอฟเฟกต์ใน settings/แถบเครื่องมือ (เก็บค่าที่เครื่องผู้ใช้)
- เสียงสังเคราะห์เองในโค้ด (Web Audio oscillator/noise envelope) เช่น “ปึก/ปัง/ฟูป/แสตมป์”; ไม่ใช้ไฟล์เสียง/เพลงจากที่อื่น; ไม่มีเพลงพื้นหลัง/autoplay; เปิดได้เฉพาะหลัง user gesture; ถ้า browser บล็อกก็ไม่ error รบกวน
- เสียงไม่ใช่ช่องทางเดียวของ feedback; ต้องมี visual + accessible status

## 4. ธีมบอร์ด 3 แบบ — v2 layered paper-cut (ไม่ใช่สีพื้น/ลายเด็ก ๆ)

ชื่อ wire คงตาม [api-enums-fields-draft.md](api-enums-fields-draft.md) และ [boards.md](boards.md): `good_memories` (ค่าเริ่มต้น), `good_days`, `travel`; ธีมเปลี่ยนเฉพาะ CSS variables/background layers — ไม่เปลี่ยนตำแหน่ง ขนาด ฟอนต์ metric หรือข้อมูลวัตถุ

> **อัปเดต 2026-12-23 (ผู้ใช้ยืนยันหลังดูตัวอย่าง):** เปลี่ยนจากกรอบลายจุด/ลายทางแบบแบนเป็น **layered paper-cut + ภาพประกอบ editorial** — ทรง organic blob + ขอบกระดาษครีมซ้อน + เงา paper-cut + ชิ้นงานวาดประกอบรอบขอบ; คุมโทนอุ่น Modern Heritage ไม่ใช่สีสดแบบสระว่ายน้ำ และไม่ดูเด็กเกินไป. ภาพต้นแบบ: [design/board-themes-concept.html](design/board-themes-concept.html)

| ธีม | พื้นหลัง/central blob | ภาพประกอบ/ของตกแต่ง | หมายเหตุการอ่าน |
| --- | --- | --- | --- |
| **ความทรงจำดีดี** `good_memories` (default) | พื้นนอกกระดาษอุ่น `#F7F3E9`; central blob ทรง organic เขียวป่า `#3B6753→#24473B` ขอบครีม `#FFF7E8` + เงา; ลายจุด/ใบบาง ๆ opacity ต่ำ | ใบไม้ + ส้มมงคลมุมบนซ้าย, การ์ดรูปโพลารอยด์มุมบนขวา, การ์ดรูปซ้อนมุมล่างซ้าย, ใบไม้/ประกายทองมุมล่างขวา; หัวเรื่องสีครีม serif + ป้ายรอง | การ์ดภาพ/โน้ตใช้พื้นครีม/ขาว; ข้อความ/content ต้องผ่าน contrast; dots/ใบไม้/ประกายเป็น decorative เท่านั้น |
| **วันดีดี** `good_days` | พื้นนอกครีมเนย `#FBF1DA`; central blob อิฐ/ส้มอาทิตย์ `#D47B50→#B25538` ขอบครีม + เงา; ลายจุด/เส้นโค้งอุ่น opacity ต่ำ | ดวงอาทิตย์มุมบนซ้าย, ว่าวมุมบนขวา, ลูกโป่งอิฐ/ทองมุมล่างขวา, ดอกไม้ 5 กลีบมุมล่างซ้าย; โน้ตมัสตาร์ด/ครีม | ห้ามภาพประกอบบังข้อความ/content; การ์ดเนื้อหาบนพื้นอ่อน; ตรวจ contrast ทุกคู่สี |
| **ไปเที่ยว** `travel` | พื้นนอกทราย `#F1E7D4`; central blob เขียวทะเล `#3F7071→#254C52` ขอบครีม + เงา; เส้นชั้นความสูง/จุดแผนที่ opacity ต่ำ | เครื่องบินกระดาษ + เส้นทาง dashed มุมบนซ้าย, แสตมป์ไปรษณีย์มุมบนขวา, เข็มทิศมุมล่างซ้าย, ตั๋ว/โปสการ์ดมุมล่างขวา | เส้นทาง/แสตมป์/เข็มทิศ decorative; การ์ด/content อยู่เหนือ pattern; ข้อความเข้มบนพื้นอ่อนเท่านั้น |

- **Contrast/readability:** ข้อความ/content ต้องผ่าน WCAG 2.2 AA บนทุกธีม; ภาพประกอบ/pattern ต้องเบาพอไม่ทำให้ตัวอักษรอ่านยาก; ห้ามใช้สีอย่างเดียวบอกสถานะ
- **Implementation:** ใช้ `[data-board-theme]` + CSS variables/SVG layers เบา ๆ (ไม่เพิ่ม asset หนัก); ภาพประกอบและ blob เป็น SVG/CSS original; ทุกธีมต้องมี snapshot/visual regression และ axe check
- **IP:** แนว layered paper-cut/illustration ได้แรงบันดาลใจจากสไตล์การ์ดเชิญ/บอร์ดประกาศทั่วไป แต่ **วาด/เขียน SVG/CSS ใหม่ทั้งหมด ไม่คัดลอกภาพตัวอย่าง ตัวละคร หรือแบรนด์ใด**

## 5. แผนผูกกับ implementation และ tests

- **ตำแหน่งไฟล์ในอนาคต:** mascot shared component ที่ `src/components/mascot/` (component หลัก 1 ไฟล์/1 component + shared animation helpers ที่แยกไฟล์/ลงทะเบียนใน [shared-code-registry.md](shared-code-registry.md)); theme tokens/board patterns ที่ `src/features/boards/` หรือ `src/lib/constants/` ตามที่ตกลง; ห้าม hardcode สีใน component
- **Tests ที่ต้องมีเมื่อ implement:** unit/token contrast script, Playwright visual/reduced-motion/scroll/keyboard, axe WCAG 2.2 AA, performance (LCP/CLS), keyboard/focus/zoom 200%, no horizontal overflow 360/390/768/1440; ทุก activity animation ต้องไม่บล็อก action และไม่ทำให้ saved ผิดสถานะ
- **ยังไม่ต้องทำในรอบเอกสารนี้:** production SVG component/animation rig/SFX/board backgrounds; จะทำใน UI slices ตาม roadmap และต้องส่งตรวจก่อน commit ตาม [coding-conventions.md](coding-conventions.md) §3.3
