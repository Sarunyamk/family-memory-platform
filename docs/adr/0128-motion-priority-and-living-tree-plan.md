# ADR-0128 — Motion priority: decorative motion / Easter eggs เป็น required + แผน M6 Living Tree & Delight

วันที่: 2026-12-28 (อัปเดตทิศทาง/ลำดับ 2026-12-28 รอบ 1 + ยืนยันแนวทางรอบ 2 + ยืนยัน UI/design selections รอบ 3; ปรับ Living Tree รอบ 6 + trigger M6.3/M6.4/M6.6 รอบ 7 2026-12-29)
สถานะ: accepted — ทิศทาง/แผน M6 (REQUIRED) ตามผู้ใช้ 2026-12-28; **ยืนยันแนวทาง M6.1/M6.2 (Living Tree growth animation) และ M6.8 (Life Book Shelf CSS 3D แบบ A) แล้ว 2026-12-28**; **M6.7 Life Book open-book implemented + committed 2026-12-28 (ADR-0129, code `57d6f33`)**; M6.8 implemented + committed 2026-12-28 (ADR-0131/0132, code `98971ab`/`e087461`); M6.1/M6.2 Living Tree implemented + committed 2026-12-29 (`3261ebc`, ADR-0133); M6.3/M6.4 triggers + M6.6 state wiring/polish implemented + committed 2026-12-29 (ADR-0134 — code `dda8d59`); M6.5 **ยังไม่เริ่ม implement** (Phase 7)
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §8, §11, §12, §13, §15.2, §15.4, §15.6, §15.7, §15.9, §15.10 M6; [ADR-0047](0047-mascot-and-motion-design.md), [ADR-0061](0061-animation-system-ambient-scroll-mascot-and-dod.md), [ADR-0126](0126-motion-token-adoption.md), [ADR-0127](0127-motion-feedback-repeat-direction-audit.md), [ADR-0129](0129-motion-life-book-open-book-experience.md), [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md)

## บริบท / คำสั่งผู้ใช้ 2026-12-28

**รอบ 1 — priority/ทิศทางเริ่มต้น**
- ผู้ใช้ย้ำว่า **Easter eggs ไม่ใช่ optional** — ความสวยงาม, motion และ animation เป็นเรื่องที่ผู้ใช้ให้ความสำคัญมาก ไม่ใช่ของแถม
- ผู้ใช้ต้องการ **แผนผังในรูปแบบของต้นไม้แตกกิ่งก้านสวย ๆ** (Living Tree) และ **ต้องการให้รูปสมาชิกเป็นใบ/ผลบนกิ่งจริง ๆ** พร้อม animation ที่สวยสมจริง; ให้ research ตัวอย่างจากเว็บ — **ไม่ต้องทำ prototype**
- ผู้ใช้ต้องการให้ **Life Book ดูเป็นหนังสือจริงมากกว่านี้** และให้ research reference (เช่น scrolltide.co) — ต่อมายืนยันแนวทาง A (CSS 3D + Motion shelf) แล้ว 2026-12-28
- ผู้ใช้ตัดสินวันเกิด: **บังคับเดือนเกิด + ปีเกิด, วันที่ไม่บังคับ**; มีแค่เดือน → ใช้ช่วงเดือนเกิด, มีวัน → ตรงวัน → [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md) (OPEN-04 resolved)
- ผู้ใช้อนุมัติหลักการ **WebGL/Three.js และเสียง** ภายใต้เงื่อนไขฟรี/ไม่เพิ่มค่าใช้จ่าย, ไม่ autoplay เสียง, มี mute, reduced motion = static, ประเมิน bundle/perf/fallback ต่อ increment
- ผู้ใช้ถามลำดับงาน → ข้อเสนอ **ปิด Motion/Visual M6 บนหน้าจอที่มีอยู่ก่อน Boards** แล้วจึงเริ่ม Boards IT-013/014 + M4; ส่วนที่ผูก Phase 7 (On This Day/Time Capsule + M6.5) ทำพร้อม Phase 7 — ผู้ใช้ยืนยันลำดับนี้
- เอกสารเดิมใช้คำว่า “optional / ไม่บล็อกฟังก์ชันหลัก” กับ Easter eggs/decorative motion — แก้เป็น **required quality scope** และจัดเข้าแผน M6 แล้ว

**รอบ 2 — ยืนยันแนวทางimplementation (2026-12-28)**
- **Living Tree (M6.1/M6.2):** ผู้ใช้ approve ทิศทางตามที่เสนอ และเน้นว่าให้อ้างอิง **Reactive Family Tree (MIT)** ในเรื่อง animation:
  - ต้นไม้ค่อย ๆ เติบโตตามกิ่งก้าน/จำนวนสมาชิก
  - เมื่อเพิ่มสมาชิกใหม่เสร็จ (หลัง server ยืนยัน) → **แตกกิ่งใหม่เป็นสมาชิกใหม่** พร้อมใบ/ผลรูปสมาชิก
  - เมื่อเข้ามาในหน้าแผนผัง tree → **แสดง animation การเติบโตทีละขั้นตาม ref Reactive Family Tree** (ไม่กระโดดโผล่ทั้งหมด)
- **Life Book (M6.8):** ผู้ใช้เลือก **แนวทาง A — CSS 3D + Motion shelf** ก่อน (ไม่เริ่ม WebGL/Three.js; B/C เป็น progressive enhancement ในอนาคตถ้าต้องการ):
  - **หน้าใหม่ระดับครอบครัว:** `/families/[familyId]/life-books` (ชั้นหนังสือ Life Book ของครอบครัว) + ลิงก์จาก nav/FamilyCard — แนะนำ/ผู้ใช้ยืนยัน “หน้าใหม่ระดับครอบครัว”
  - **หนังสือทุกเล่ม = Life Book ของสมาชิก active 1 คน** (แสดงทุกคน; คนที่ยังไม่มีความทรงจำ = หนังสือปกว่าง/สมุดใหม่ เปิดแล้วเจอ empty state; จำนวนเรื่อง/เนื้อหาตามสิทธิ์ผู้ชม)
  - **Interaction/การเปิด:** hover/tap ที่หนังสือ → หนังสือขยับ/หยิบออก → เปิด **overlay เต็มจอ** เป็นหนังสือจริง (หน้าคู่ ≥640px / หน้าเดียว mobile) พร้อม **ลาก/ปัด/คลิก/ปุ่ม/ลูกศรคีย์บอร์ด**, ปก/สันหนา, layered paper edges, spine shift, gutter shadow, ribbon bookmark, **เสียงเปิด/พลิกหนังสือ** (WebAudio สังเคราะห์, user-initiated, mute/จำค่า, ไม่ autoplay), focus/status a11y, reduced motion = static/instant; คงหน้า Life Book เดิมใน profile + handoff M3.4
  - **โทนภาพ:** เข้ากับธีม light/dark ของแอป — dark = ชั้นไม้โทนเข้ม/แสงอบอุ่นแบบ cinematic; light = โทน Modern Heritage อบอุ่น/กระดาษครีม; ใช้ design tokens ไม่มี raw hex; มี list fallback + reduced static
  - **ไม่ใช้ WebGL/Three.js ใน increment นี้**; อนุมัติหลักการไว้สำหรับ B/C ในอนาคต (ต้อง lazy-load/fallback/perf proof/อนุมัติแยก)

**รอบ 3 — ยืนยัน UI/design selections จาก prototypes (2026-12-28)**
- **Family Tree (M6.1/M6.2):** เลือก **A — Heritage Living Tree** และปรับให้สมจริงตาม Reactive Family Tree (MIT): ลำต้น/ราก/กิ่งละเอียด + ใบไม้จำนวนมาก (เขียว/ทอง/อำพัน) + ผลรูปสมาชิก; คง entry growth animation (ค่อย ๆ เติบโตตามกิ่ง/จำนวนสมาชิก) + เมื่อเพิ่มสมาชิกใหม่สำเร็จ กิ่งใหม่แตก + ใบ/ผลใหม่ผลิบาน; แตะต้นไม้→ใบไม้ร่วง; คง interactions/perf 300–1,000/reduced static
- **Memories:** เลือก **A — Polaroid Wall** เป็นหน้า gallery/รายการความทรงจำ; ส่วน detail/player คงฟีเจอร์เดิมตามเอกสาร (M2/M3) — เปลี่ยนเฉพาะ skin/motion ของ gallery
- **Life Book Shelf (M6.8):** เลือก **A — Warm Lit Wooden Shelf** โดยระบุเพิ่ม:
  - **ชั้นไม้ 2 ชั้น** (ชั้นบน/ล่าง), หนังสือทุกเล่มเห็นเฉพาะ **สันหนังสือ** (ชื่อ + จำนวนเรื่อง)
  - **Desktop:** hover ที่สัน → หนังสือค่อย ๆ ถูกดึงออก (translateZ + rotateY ~0.55s) เผยหน้าปก; เมาส์ออก → เก็บกลับ; คลิกหน้าปก → เปิด Life Book overlay; focus คีย์บอร์ดดึงออกแบบเดียวกัน
  - **Mobile/touch:** แตะสัน → ดึงออกเผยหน้าปก; แตะหน้าปกอีกครั้ง → เปิด Life Book overlay; แตะเล่มอื่น→สลับ; แตะพื้นที่ว่าง→เก็บกลับ
  - **สถานะปิดหนังสือ Life Book:** แสดงเฉพาะปกหนังสือ **กึ่งกลางเป๊ะ** ไม่มี board/pages/ขอบกระดาษสีเขียวโผล่ด้านซ้าย; ตอนปิดให้ปกหมุนกลับก่อนแล้วจึงซ่อน board/pages
  - คง light/dark theme (dark = ชั้นไม้+แสงโคมอุ่น; light = Modern Heritage กระดาษครีม)
- **Life Book (M6.8):** ใช้ **A + B ผสมกัน** — overlay เต็มจอ (B full-screen stage) + รายละเอียดปกแข็ง/กรอบทอง/ribbon/ขอบกระดาษ (A classic hardcover); เปิด/ปิดปก 3D; **พลิกหน้า CSS 3D เพียว ๆ** ด้วย rigid hinge + lift/translateZ + เงา sweeping + curl shading + layered edges + spine shadow + drag/swipe/click/ปุ่ม/ลูกศรคีย์บอร์ด + เสียง WebAudio สังเคราะห์ (user-initiated, mute ได้, ไม่ autoplay) + reduced motion เปลี่ยนทันที; **ไม่มี dependency ใหม่รอบนี้** — ถ้าทดสอบแล้วยังไม่สมจริงพอ จะเสนอเพิ่ม `grabfold` (MIT, zero-dependency, optional WebGL curl) และขออนุมัติก่อนติดตั้ง
- **Memory Board (IT-013/IT-014):** เลือก **A — Heritage Scrapbook Wall** สำหรับ UI board; ฟังก์ชัน/object/reaction/realtime/undo/audit ทั้งหมดคงเดิมตามเอกสาร
- **ขอบเขต:** ทุก feature และเครื่องมือทำงานเหมือนเดิมตามเอกสาร — เปลี่ยนเฉพาะ UX/UI/design/animation/motion; prototype ทั้งหมดเป็น inline HTML ในแชท (ไม่เพิ่ม `/preview/**` route, ไม่ commit prototype)
- **สถานะ:** ยืนยันแล้ว 2026-12-28 — no pending design approval; พร้อมเริ่ม implement ตามลำดับ 1C.0 → 1C.1 → 1C.2 → 1C.3 → Boards IT-013/014 + M4


**รอบ 4 — ปรับปรุง 1C.1 ก่อน commit (2026-12-28)**
- ผู้ใช้สั่งแก้ Life Book Shelf/book: **เอา light theme และปุ่มสลับ dark/light ออก** (คง dark Warm Lit Wooden Shelf เท่านั้น), **เอาปุ่ม “รายการ”/list view ออก**, สันหนังสือชิดขอบแผ่นไม้ทั้ง 2 ชั้น (gap 0)
- **Desktop:** คงปุ่มควบคุม (ก่อนหน้า/เปิด-ปิด/ถัดไป) + ลาก/ปัดได้; **Tablet/Mobile:** ซ่อนปุ่มควบคุมทั้งหมด gesture-only — แตะปกเปิด, แตะปก/ขอบซ้ายหรือปัดขวาจากหน้าแรกหรือปัดซ้ายจากหน้าสุดท้ายปิด, จับหน้าขวาลากซ้ายไปหน้าถัดไป/หน้าซ้ายลากขวาย้อนกลับ, leaf ตามนิ้ว, ปล่อยเกิน 30% พลิกต่อไม่ถึงเด้งกลับ, reduced instant; mobile เปลี่ยนเป็น spread สองหน้าคู่ compact
- เพิ่ม **Member `lifeBookColor`** (optional `#RRGGBB`, null = palette อัตโนมัติ) เลือกได้ตอนสร้าง/แก้ไขสมาชิก, แสดงบนสัน/ปกบนชั้น+ปก overlay, คำนวณตัวอักษรโทนเข้ม/อ่อนอัตโนมัติด้วย WCAG luminance/contrast → [ADR-0132](0132-member-life-book-color.md)
- รายละเอียด/หลักฐาน: [ADR-0131](0131-motion-life-book-shelf-and-fullscreen-book.md), [ADR-0132](0132-member-life-book-color.md) — ข้อความ light/dark และ list fallback ในรอบ 1–3 เป็นประวัติและถูกแทนที่ด้วยรอบ 4 นี้

**รอบ 5 — Living Tree design clarification (2026-12-29)**
- ผู้ใช้ยืนยันขอบเขตหลังพบว่ารอบแรกแก้เกิน: **เปลี่ยนเฉพาะ design ของต้นไม้ (กิ่ง/ใบ/animation) เป็นแบบ prototype เท่านั้น**; **คงการ์ดสมาชิกเดิม, legend เดิม (เส้นแยก subtype), พื้นหลัง/โทนสีเดิม, controls/toolbar/detail/fold/group/root/temp view/list เดิมทั้งหมด**; เพิ่ม **หัวใจ** ให้คู่สมรส/คู่ครองบนผังได้; **เก็บปุ่ม “เล่นการเติบโต”** ไว้
- รายละเอียด/หลักฐาน: [ADR-0133](0133-living-tree-branches-growth-and-decorative-motion.md) — M6.1/M6.2 implemented + committed 2026-12-29 (`3261ebc`)

**รอบ 6 — Living Tree relationship branches + legend collapse (2026-12-29)**
- ผู้ใช้ตรวจ prototype แล้ว **อนุมัติ** พร้อมสั่งปรับ: ยุบ legend/ผังเหลือ **พ่อแม่ / คู่ครอง / อดีตคู่** (ตัดพ่อแม่สายเลือด/บุญธรรม/เลี้ยง/อุปถัมภ์ และคู่สมรส ออกจากการแสดงผล); เปลี่ยนเส้นความสัมพันธ์ทั้งหมดเป็น **กิ่งไม้ cubic bezier** — พ่อแม่→ลูกพร้อมใบไม้, คู่ครองพร้อมหัวใจ, อดีตคู่พร้อมหัวใจแตก; **ตัวกิ่งต้องลากเส้นค่อย ๆ วาด** ไม่ใช่แค่ใบไม้; เส้นคู่ครองยาวขึ้น + **ระยะห่างระหว่างสมาชิกกว้างขึ้น** (`columnGap 56`, `rowGap 104`); คงการ์ด/พื้นหลัง/controls/detail/fold/group/root/temp/list เดิม; detail panel ยังแสดง subtype เดิม; ปรับ desktop readable min zoom เป็น 0.52 เพื่อให้ fit ต้นไม้กว้างขึ้น
- รายละเอียด/หลักฐาน: [ADR-0133](0133-living-tree-branches-growth-and-decorative-motion.md) — M6.1/M6.2 implemented + committed 2026-12-29 (`3261ebc`); unit 349 passed/47 skipped + targeted smoke desktop/mobile/reduced ผ่าน — รอบ 3 แก้ตาม feedback: เอาดิม edges ออก (ทุกกิ่ง opacity เต็ม; selected เน้นเส้นหนาขึ้น), จัดลูกใต้ anchor พ่อแม่ (อรุณ/เพ็ญใต้สมปอง+มาลี), multi-partner กระจายซ้าย-ขวา (mink กลาง chaw/chawwwww); smoke v2 อัปเดตผ่าน

**รอบ 7 — M6.3/M6.4 triggers + M6.6 state wiring/polish (1C.3, 2026-12-29)**
- ผู้ใช้สั่งเริ่ม 1C.3 ต่อหลัง 1C.2 committed: implement trigger บนหน้าจอเดิม — birthday บน Member Profile ตาม ADR-0130 (exact day / birth month, timezone ครอบครัว, one-shot ต่อวัน, AtteeMascot birthday), welcome back บน Home (ข้ามวัน), first-memory sprout (one-shot, memoryFound), last-page note ทั้ง Life Book profile reader + shelf overlay, memory anniversary (event date day precision ตรงวันนี้ ≥1 ปี), old-photo reveal (≥20 ปี), deceased remembrance soft fade (tag deceased), new-member leaf sprout คงจาก 1C.2; M6.6 audit state wiring/queue/rapid transitions + เพิ่ม AtteeMascot empty บน Life Book Shelf
- รายละเอียด/หลักฐาน: [ADR-0134](0134-motion-triggers-and-state-wiring-1c3.md) — implemented + committed 2026-12-29 (`dda8d59`); unit 357 passed/47 skipped + targeted smoke desktop/mobile/reduced + axe main 0/overflow 0 ผ่าน

## การตัดสินใจ

1. **Easter eggs, decorative motion และ emotional/celebration animation เป็น REQUIRED scope (ไม่ใช่ optional):**
   - ไม่ตัดออกจาก backlog และไม่ถือว่า Motion/Visual สมบูรณ์ถ้ายังไม่ทำ
   - ทุก increment ยังคงกฎเดิม: ไม่เพิ่ม dependency/บริการเสียเงินโดยไม่คุย, reduced motion = static final, ไม่บัง interaction/การอ่าน, ใช้ transform/opacity เป็นหลัก, performance 300–1,000 สมาชิก/usability ต้องผ่าน visual review
   - **WebGL/Three.js (อนุมัติหลักการ 2026-12-28):** ใช้ได้เมื่อจำเป็นต่อผลลัพธ์ โดยต้องเป็นไลบรารีฟรี/opensource, โหลดแบบ lazy/ไม่ติดทุกหน้า, มี fallback CSS/SVG, reduced motion static, พิสูจน์ bundle/perf บนมือถือ และขออนุมัติต่อ increment ก่อนเพิ่ม dependency; **เสียง** ใช้ได้แบบ user-initiated เท่านั้น (ไม่ autoplay), มีปุ่ม mute/จำค่า, reduced motion ไม่บังคับปิดเสียงแต่ภาพต้อง static, ใช้เสียงสังเคราะห์ (Web Audio) หรือ asset ที่เราสร้างเอง/ได้รับอนุญาต (original work)
   - **สิทธิ์ทรัพย์สินทางปัญญา:** reference จากเว็บ (เช่น Scrolltide, Wensity, Avara, React Bits Pro) ใช้เป็นแรงบันดาลใจเชิงแนวคิดเท่านั้น — **ห้ามคัดลอกโค้ด/ภาพ/วิดีโอ/prompt** ที่มีลิขสิทธิ์หรือเป็นสินค้า paid; งานจริงใช้ SVG/CSS/เสียง/ภาพที่วาด/สร้างใหม่ในโปรเจกต์ หรือ asset ที่อนุญาตชัดเจน (MIT/CC0); สำหรับ Reactive Family Tree (MIT) ใช้แนวคิด/animation behavior เป็นแรงบันดาลใจและ implement ใหม่เอง (ไม่คัดลอกไฟล์; หากนำโค้ดใดมาปรับต้องเก็บ license/attribution ตาม MIT)

2. **Motion track M6 — Living Tree & Delight (required)**

| ID | Increment | แนวทาง / ขอบเขต | Dependencies | Acceptance / หลักฐาน |
| --- | --- | --- | --- | --- |
| M6.1 | **Living Tree branching form + photo leaves/fruits + entry growth animation** | แปลง Family Tree เป็นต้นไม้จริง: ราก→ลำต้น→กิ่งตามรุ่น/สาขา (SVG paths/CSS layers) และ **รูปสมาชิกเป็นใบ/ผล/ดอกบนปลายกิ่ง** (มีรูป = ใบ/ผลรูปบุคคล, ไม่มีรูป = ใบไม้/ดอก default, ผู้ล่วงลับ = golden leaf/locket motif) — **อนุมัติทิศทางแล้ว 2026-12-28 (ไม่ต้องทำ interactive prototype)**; อ้างอิง animation แบบ Reactive Family Tree: เมื่อเข้าหน้า tree ให้ต้นไม้/กิ่ง/ใบ **ค่อย ๆ เติบโตตามลำดับรุ่น/จำนวนสมาชิก** (ไม่กระโดดโผล่ทั้งหมด) และเมื่อเพิ่มสมาชิกใหม่สำเร็จ → **กิ่งใหม่แตกออกจากสมาชิกเดิมไปยังสมาชิกใหม่ + ใบ/ผลรูปใหม่ผลิบาน**; คง interaction เดิม (select, zoom/pan, fold/unfold, group/root switch, temporary view, card detail) และ list fallback; คง performance 300/1,000; ใช้ React Flow เดิมเป็นฐานถ้าเหมาะสม; asset วาดใหม่ | ใช้ React Flow เดิม; ใช้ CSS/SVG/Motion ก่อน (WebGL/Three.js อนุมัติแยกถ้าจำเป็น) | visual review desktop/mobile โดยผู้ใช้; tree 300/1,000 ใช้งานได้; keyboard/axe/overflow 0; reduced static (ไม่มี growth animation); entry growth + new-member branch sprout เล่นหลังข้อมูล/server-confirm ตามจริง; ไม่มี dependency ใหม่ |
| M6.2 | **Tree decorative motion & ambient** | ใบไม้/ใบรูปสมาชิก sway เบา ๆ, ใบไม้ร่วง, แตะต้นไม้ → ใบไม้ร่วง (`§15.7`), กิ่ง/ใบแตกยอดเมื่อเพิ่มสมาชิก (ต่อจาก Growing Roots + M6.1 branch sprout), แสง/ละอองตกแต่งเบา ๆ; pause offscreen/hidden; reduced static; ต้องไม่บัง pointer/การ์ด; ระวัง portrait decode/CLS | M6.1 + tree perf baseline | unit/source test + targeted smoke desktop/mobile/reduced; ใบไม้/แอนิเมชันไม่ทำให้ layout shift/overflow; tap target ไม่ชนการ์ด |
| M6.3 | **Easter eggs & return moments (required)** | เปิดในวันเกิด → ลูกโป่ง/confetti ที่ Profile **ตามกติกา ADR-0130** (มีวัน = ตรงวัน; มีแค่เดือน = eligible ตลอดเดือนเกิด; living/unknown); เพิ่มความทรงจำแรก → ปลดล็อกภาพต้นอ่อน; กลับมาใช้งานอีกครั้ง → อาตี๋กล่าวต้อนรับ (local cue เบา ๆ ไม่กวน); เปิดอัลบั้ม/Life Book หน้าสุดท้าย → ข้อความพิเศษท้ายเล่ม; `birthday`/`timeCapsule` mascot state triggers เมื่อข้อมูล/ฟีเจอร์พร้อม; ต่อยอด festival/night ที่ทำแล้ว | ข้อมูลวันเกิด increment ADR-0130 (ต้องทำก่อน); Time Capsule = Phase 7 | แต่ละ trigger มี unit/smoke + reduced static + ไม่บัง/ไม่กลบเนื้อหา; ไม่มี queue/rapid repeat ค้าง; user visual review |
| M6.4 | **Emotional / celebration triggers** | เพิ่มสมาชิกใหม่ (leaf sprout), วันเกิด (cake/confetti ตาม ADR-0130), วันครบรอบ, On This Day (ปฏิทิน/images, Phase 7), พบภาพเก่า, อ่านเรื่องผู้ล่วงลับ (soft fade), เปิด Time Capsule (Phase 7), บันทึกเรื่องราวแรก — ใช้ `MOTION_MOODS`/`MOTION_LEVELS` + server-confirm gating | ข้อมูลวันเกิด ADR-0130; วันครบรอบ (ถ้าต้องมี); On This Day/Time Capsule = Phase 7 | mood/trigger mapping ชัดเจน; reduced static; success effect หลัง server 200; visual review |
| M6.5 | **Physical / 3D set pieces** | Envelope Unfold (capsule/จดหมาย), Film Unroll (แถบฟิล์มจริง), Lid Opening (Time Capsule); 3D richness: CSS 3D/SVG ก่อน; **WebGL/Three.js อนุมัติหลักการ 2026-12-28 ภายใต้ guardrails** (ฟรี, lazy, fallback, reduced static, perf proof, request อนุมัติต่อชิ้น) | Time Capsule/Phase 7 (ส่วนใหญ่); approval ต่อ set piece | prototype/approval ก่อน; reduced static/fallback; ไม่เพิ่ม dependency โดยไม่คุย; หลักฐาน bundle/perf |
| M6.6 | **Mascot/state wiring & delight polish** | ตรวจ state wiring ครบทุกหน้า (`welcome/searching/uploading/saving/success/error/loading/empty`), rapid state transitions/queue audit ใน flow ใหม่, เก็บรายละเอียด decorative micro-delight ที่ยังขาด | ต่อเนื่องกับทุก increment ใหม่ | audit matrix + tests/smokes; ไม่มี state ค้าง/queue ซ้อน; reduced static |
| M6.7 | **Life Book — open book experience (required ตามผู้ใช้ 2026-12-28)** | เปลี่ยน Life Book เป็นหนังสือปกแข็งจริง: ปกมีสัน/กรอบ/ornament/ชื่อสมาชิก, เปิดเป็นสองหน้าคู่ (มือถือหน้าเดียว) มี gutter/ribbon/ขอบหนังสือ, ภาพปกความทรงจำจริง + fallback bookplate, page curl เดิม; คง list fallback/data hooks/handoff | **implemented + committed 2026-12-28 (ADR-0129, code `57d6f33`)** | unit + targeted smoke desktop/mobile/reduced + regression M3.2/M3.4 (ADR-0129) |
| M6.8 | **Life Book Shelf + book-realism upgrade (แนวทาง A — CSS 3D + Motion shelf; ยืนยันแล้ว 2026-12-28)** | **หน้าใหม่ระดับครอบครัว `/families/[familyId]/life-books`** (ชั้นหนังสือ Life Book, ลิงก์จาก nav/FamilyCard) + **หนังสือ 1 เล่ม = สมาชิก active 1 คน** (ทุกคน; 0 ความทรงจำ = หนังสือปกว่าง/สมุดใหม่ + empty state; จำนวน/เนื้อหาตามสิทธิ์ผู้ชม); ชั้นหนังสือ CSS 3D+Motion มีแสง/เงา/ความลึก, ปก-สัน 3D แสดงชื่อ/รูป/จำนวนเรื่อง, hover/tap หยิบ/ขยับหนังสือ; เปิด **overlay เต็มจอ** เป็นหนังสือจริง: หน้าคู่ ≥640px / หน้าเดียว mobile, ปก/สันหนา, layered paper edges, spine shift, gutter shadow, ribbon bookmark, **ลาก/ปัด + click + ปุ่ม + ลูกศรคีย์บอร์ด**, focus/status a11y, **เสียงเปิด/พลิกหนังสือ** (WebAudio สังเคราะห์, user-initiated, mute/จำค่า, ไม่ autoplay), reduced motion static/instant; theme light/dark (dark = ชั้นไม้โทนเข้ม/แสงอบอุ่น; light = Modern Heritage อบอุ่น/กระดาษครีม), tokens/no raw hex; คง Life Book เดิมใน profile + handoff M3.4 + list fallback; reference Scrolltide Bookshelf/Quarto (แนวคิดเท่านั้น—paid/ลิขสิทธิ์), Subframe (MIT), Wensity/Avara/SunUI/React Bits (แนวคิด); **ไม่ใช้ WebGL/Three.js ใน increment นี้** (B/C เป็น progressive enhancement อนาคต) | ยืนยันแนวทาง A + หน้าใหม่ระดับครอบครัว + ทุกสมาชิกมีหนังสือ + light/dark แล้ว 2026-12-28 | unit + targeted smoke desktop/mobile/reduced + visual review/approval; shelf keyboard/a11y/list fallback; swipe ไม่ชน vertical scroll; overflow 0; performance/CLS; sound ไม่ autoplay/มี mute; 300–1,000 สมาชิกยังใช้งานได้ (shelf pagination/virtualize ถ้าจำเป็น) |

3. **ลำดับงาน (ปรับ 2026-12-28 — ปิด Motion/Visual บนหน้าจอที่มีอยู่ก่อน Boards):**
   - **เสร็จ + committed แล้ว:** M1 (Family Tree M1.1–M1.7), M2 (Mascot M2.1–M2.11), M3 (Memories/Life Book M3.1–M3.4), M5.1/M5.2 (token adoption + feedback/repeat audit), **M6.7 Life Book open-book** (ADR-0129); Memories targeted closure + IT-011 2C-3a done
   - **ก่อน Boards (Pre-Board Motion closure รอบใหม่):**
     1. **ข้อมูลวันเกิด Member (ADR-0130):** schema/migration/validation/API/UI/profile display/export/tests — ต้องทำก่อน M6.3/M6.4 และก่อน Boards (member data contract)
     2. **M6.8 Life Book Shelf + book-realism upgrade (แนวทาง A — ยืนยันแล้ว):** หน้า `/families/[familyId]/life-books` + shelf CSS 3D + fullscreen book + swipe/sound/theme light-dark
     3. **M6.1 + M6.2 Living Tree + growth animation (ยืนยันแนวทางแล้ว):** tree growth entry animation + photo leaves/fruits + new-member branch sprout + decorative motion
     4. **M6.3/M6.4 trigger บนหน้าจอที่มีอยู่ + M6.6 state wiring/polish** (birthday ADR-0130, first memory sprout, welcome back, last page, new member leaf sprout, anniversary, old photo, deceased soft fade, first story)
   - **เหตุผลที่ทำ Motion/Visual ก่อน Boards:** ล็อกภาษา visual/motion + Member data contract ก่อนสร้าง Boards ที่ใช้ motion tokens/moods/cards/scenes/member_tag และ living tree เดียวกัน; หลีกเลี่ยงการแก้หน้าจอเดิมซ้ำสองรอบ; ตรงกับลำดับความสำคัญด้านความสวยงาม/motion ของผู้ใช้
   - **จากนั้น:** Boards **IT-013A→D + Motion M4** (`drag/rotate/release spring`, `Card Shuffle`, `Like heart on board`, event mood triggers) → **IT-014 Realtime + capacity proof**
   - **Phase 7 / Should:** On This Day, Time Capsule + M6.4 trigger ที่ผูก Phase 7 + **M6.5 set pieces** (Envelope Unfold, Film Unroll, Lid Opening) — WebGL/Three.js ตาม guardrails
   - **Phase 6 / final QA:** M5 device/visual/performance/Firefox/Safari/200% zoom/user approval หลังจบ motion ทั้งหมด + Phase 6 Ops/QA/deploy ตามแผนเดิม

4. **ข้อตัดสินใจ/ข้อมูลที่ยังต้องมี:**
   - **ยืนยันแล้ว 2026-12-28 (รอบ 2):**
     - M6.1/M6.2 Living Tree: รูปสมาชิกเป็นใบ/ผลบนกิ่ง + entry tree-growth animation ตามแนว Reactive Family Tree + กิ่ง/ใบใหม่ผลิเมื่อเพิ่มสมาชิก (ไม่ต้อง prototype)
     - M6.8 Life Book: แนวทาง **A (CSS 3D + Motion shelf)**; หน้าใหม่ระดับครอบครัว `/families/[familyId]/life-books`; หนังสือทุกเล่ม = Life Book ของสมาชิก 1 คน; overlay เต็มจอ; ธีม light/dark; คง Life Book เดิมใน profile + handoff
     - WebGL/Three.js + sound: อนุมัติหลักการภายใต้ guardrails (B/C เป็น progressive enhancement อนาคต)
   - **ยังเปิดอยู่ (ไม่เปลี่ยน):** OPEN-01 (IT-011 2C consent/cleanup/audience), OPEN-02 (Ops20/D1–D4), OPEN-05 (device/proof inputs), OPEN-06 (runtime baseline values); Time Capsule/On This Day contract ใน Phase 7
   - `OPEN-04` (birthday data) resolved แล้ว → [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md)

5. **การแก้เอกสาร:** ลบคำว่า “optional / ไม่บล็อกฟังก์ชันหลัก” ของ Easter eggs/decorative motion; เพิ่ม M6.8/ทิศทาง/ลำดับใหม่ใน `motion-requirements.md` §4/§8/§11/§12/§13/§15.4/§15.6/§15.7/§15.9/§15.10/§15.11, `work-plan.md`, `STATUS.md`, `PROGRESS.md`, `roadmap.md`, `README.md`, `INDEX.md`, `implementation-tasks-draft.md`, `open-questions.md`, `ADR-0129`

## ภาคผนวก — แนวทางอ้างอิงจากการ research 2026-12-28 (ใช้เป็นแรงบันดาลใจเท่านั้น ไม่คัดลอกโค้ด/ภาพ/วิดีโอ)

**Living Tree — รูปสมาชิกเป็นใบ/ผลบนกิ่ง + growth animation**
- [Reactive Family Tree](https://familytree.reactatomics.com) ([repo MIT](https://github.com/georgekhananaev/reactive-family-tree)) — ต้นไม้มีชีวิต: ราก/ลำต้น/กิ่งหมึก, ใบไม้=คน, สลับใบเป็นภาพบุคคลวงกลมได้, พับเป็นกิ่ง/กางคืน, animation เติบโตตามปี/การเกิด (leaf for each person in the year they were born), เคารพ reduced motion; **แนวคิดหลักสำหรับ M6.1/M6.2: ต้นไม้ค่อย ๆ เติบโตตามกิ่ง/จำนวนสมาชิก + ใบใหม่ผลิ + photo leaves + branch fold**
- [PapaGeekLab — A family tree drawn like a real tree](https://papageeklab.com/en/carnet/arbre) — รุ่นอาวุโสเป็นราก, รุ่น youngest เป็นใบ, รูปบนทุกกิ่ง, ฤดูกาลเปลี่ยนสี, ผู้ล่วงลับเป็น golden locket, แตะรูป→เปิดการ์ด; แนวคิด: photo leaves + seasonal palette + golden leaf/locket
- [FamBranch — Beautiful Family Tree](https://www.fambranch.com/beautiful-family-tree) — template Bloom: SVG tree งอกจากลำต้น→กิ่ง→บุปผา; แนวคิด: growth animation/stagger
- [GeneaCanvas — Animated Family Story](https://wptreecanvas.com/demo-family-story/) — กิ่งงอกเมื่อเกิด, การ์ดผลิบาน, wedding rings, year captions; แนวคิด: member-arrival leaf sprout
- [Twigs](https://www.ourtwigs.com/) — zoomable tree + living profile cards; แนวคิด: photo/profile card cohesion

**Life Book — หนังสือจริง/physical book + shelf**
- [Scrolltide — Bookshelf (3D template)](https://www.scrolltide.co/templates/bookshelf) — แนวคิด: ชั้นหนังสือ 3D มีแสง, หยิบหนังสือมาพลิกดู, เปิดอ่านทีละหน้า, ribbon bookmark, drag/pointer/keyboard, reduced motion (Three.js; template paid/ลิขสิทธิ์ — ใช้แนวคิดเท่านั้น ห้ามคัดลอก; M6.8 ใช้ CSS 3D shelf แนวทาง A แทน)
- [Scrolltide — Quarto (3D book component)](https://www.scrolltide.co/components/quarto) — แนวคิด: หนังสือปกผ้าปกแข็งเปิดทีละแผ่นด้วย CSS 3D, ปิดกลับทีละแผ่น, keyboard, reduced motion (paid — แนวคิดเท่านั้น)
- [Subframe — Specimen book](https://www.subframe.com/motion/specimen-book) (MIT) — หน้าเปิดคู่, gutter shadow, layered paper edges, reduced motion/keyboard
- [Wensity UI — Interactive 3D Book](https://ui.wensity.com/components/dimensional-book-cover) — matte cover tilt/open, weighted hinge flip, gutter shadow, Enter/Space/Arrow/Escape, reduced motion (Pro — แนวคิด)
- [Avara UI — Book Flip](https://avaraui.com/docs/nextjs/book-flip) — CSS 3D leaves, spine shift, hover peek, controls/keyboard, no autoplay (แนวคิด)
- [SunUI — 3D Book](https://sunui.synvize.com/blocks/book-3d) — หนังสือ 3D อ่านได้: เปิดปก, page fold รอบสัน, ปิดกลับปกหลัง, swipe/drag (free block; ใช้แนวคิด/เขียนเอง)
- [React Bits Pro — Page Flip](https://pro.reactbits.dev/docs/components/page-flip) — drag page flip, thickness/curl, reduced motion (Pro — แนวคิด)

## สถานะ backlog

- **M6.7 Life Book open-book experience:** implemented + committed 2026-12-28 (ADR-0129, code `57d6f33`)
- **สถานะ implement:** M6.7 committed 2026-12-28 (ADR-0129); **M6.8 implemented + committed 2026-12-28 (ADR-0131/0132, code `98971ab`/`e087461`; dark shelf only/no list/gesture-only tablet-mobile/lifeBookColor)**; M6.1/M6.2 Living Tree implemented + committed 2026-12-29 (ADR-0133, code `3261ebc`); M6.3/M6.4 triggers + M6.6 state wiring/polish implemented + committed 2026-12-29 (ADR-0134 — code `dda8d59`; birthday/welcome back/first memory/last page/anniversary/old photo/remembrance/new-member sprout + state audit); M6.5/Phase 7 และ M4 Boards ยังไม่เริ่ม
- **ยังไม่เริ่ม implement:** M6.3–M6.6 (required), M4 Boards (พร้อม IT-013/014), M5 device/performance/visual QA (Phase 6), dependencies Phase 7 (On This Day/Time Capsule/Envelope/Film/Lid)
- รายละเอียดเชิง checklist อยู่ใน [motion-requirements.md](../motion-requirements.md) §15.10 M6
