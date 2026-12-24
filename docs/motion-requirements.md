# Motion / Animation Requirements — Our Roots

อัปเดต: 2026-12-24 — บันทึกข้อกำหนด **Animation เป็นส่วนหนึ่งของ Design System ตั้งแต่ต้น** ตามคำสั่งผู้ใช้ (2026-12-24) และตาราง “4. กำหนด Animation ให้เป็น Requirement ของระบบ”; ใช้คู่กับ [ADR-0047](adr/0047-mascot-and-motion-design.md), [mascot-design-and-motion.md](mascot-design-and-motion.md) และ [ui-theme-direction-draft.md](ui-theme-direction-draft.md)

## 1. กติกากลาง

- **ไม่ทำ animation แยกเป็นของแถมทีหลัง:** ทุกหน้าจอ/flow ใหม่ต้องออกแบบ motion ตั้งแต่วันแรก โดยใช้ token/primitive กลาง
- **ไม่บล็อกงานหลัก:** animation เล่นหลัง/ระหว่าง state จริง; ถ้าบันทึกไม่สำเร็จต้องย้อน/หยุดพร้อม error ที่อ่านได้; ห้ามแสดง saved ก่อน server ยืนยัน
- **Reduced motion:** `prefers-reduced-motion: reduce` → ปิดการวิ่ง/บิน/เด้ง/เอียง/parallax/scroll-linked ทั้งหมด เหลือสถานะสุดท้าย/ข้อความ aria-live ทันที; ปุ่มยังมี feedback ข้อความ/สี
- **Performance:** ใช้ transform/opacity เป็นหลัก, ไม่ทำให้เกิด layout shift, ไม่เพิ่ม library เสียเงิน (Motion `motion` 15.0.3 ติดตั้งใน stack แล้วตาม ADR-0035; ยังไม่ได้วัด LCP/CLS/30fps จริง)
- **ภาษา/accessible:** ชื่อไทย, 48px targets, ไม่ใช้ animation/สีอย่างเดียวสื่อสถานะ, ไม่ autoplay เสียง
- **Original assets:** ตัวการ์ตูน/ภาพ/ลวดลายวาดใหม่ในโปรเจกต์ (SVG/CSS); ไม่คัดลอก prototype/แบรนด์/เกม/ภาพ stock/AI
- **Design tokens:** `src/lib/constants/ui/motion.ts` (durations/easing/springs/stagger) + CSS `motion-safe:` utilities + `src/components/mascot/attee-mascot.tsx` (อาตี๋); ดู [shared-code-registry](shared-code-registry.md)

## 2. ตาราง Requirement (จากผู้ใช้ 2026-12-24)

| User Action | Animation ที่ต้องการ | สถานะ/เจ้าของ |
| --- | --- | --- |
| เปิดเว็บไซต์ | Logo ค่อย ๆ แตกกิ่งเป็นต้นไม้ | Planned — home/landing (ยังไม่ทำในรอบ Family Tree) |
| Login | เปิดประตูเข้าสู่บ้านครอบครัว | Planned — auth/login (ยังไม่ทำในรอบ Family Tree) |
| เปลี่ยนเมนู | Morphing Page Transition | Partial — tree view switch (`การ์ด/รายชื่อ`) ใช้ Motion `layoutId` morphing pill แล้ว; app-wide nav/page transition ยัง Planned |
| Hover การ์ด | การ์ดลอยขึ้นและเอียงตามเมาส์ | **Implemented (Family Tree):** `useTreeCardMotion` lift + pointer tilt บน mouse; touch/reduced motion ปิด tilt |
| กดปุ่ม | Squash & Stretch ยืดแล้วเด้งกลับ | **Implemented (shared primitives):** `Button`/`ButtonLink`/`FilterChip` ใช้ `motion-safe:active:scale-x/y` + transition transform; reduced motion ปิด |
| เพิ่มสมาชิก | การ์ดใบใหม่ถูกแขวนเข้าสู่ Family Tree | Planned — ต้องมี member creation UI; ปัจจุบัน tree cards มี entrance stagger spring เมื่อโหลดผัง |
| เปิด Profile | การ์ดขยายและเปลี่ยนเป็นหนังสือ | Planned — shared-element transition tree card → profile/Life Book (ยังไม่ทำ) |
| เปลี่ยนหน้าหนังสือ | พลิกกระดาษ | Planned — Life Book (ยังไม่มีหน้าเปลี่ยนหน้า) |
| อัปโหลดรูป | ภาพค่อย ๆ ปรากฏเหมือนรูป Polaroid | Planned — media upload/IT-011 |
| ลากรูป | เอียงและเลื่อนไหวตามแรงลาก | Planned — Memory Boards (Phase 4) |
| ปล่อยรูป | เด้งกลับเล็กน้อย | Planned — Memory Boards (Phase 4) |
| กด Like | หัวใจกระจายออกมา | Planned — Memories/Boards future |
| บันทึกสำเร็จ | Checkmark ถูกวาดขึ้น | **Implemented (Family Tree root save):** `TreeSavedNotice` animated circle/check path หลัง server 200; shared pattern พร้อมใช้กับ save อื่น |
| ค้นหาสมาชิก | กล้องเคลื่อนไปหาการ์ดบุคคล | **Implemented (Family Tree):** เลือกผลค้นหา → `setCenter` smooth camera + selected card pulse ring + spring scale (reduced motion static) |
| Loading | ตัวละครกำลังเติบโต | Partial — `TreePageSkeleton` ใช้ `AtteeMascot` bob + skeleton; growth animation จริง planned |
| Empty State | ตัวละครเล็ก ๆ ชวนให้เพิ่มข้อมูล | **Implemented (Family Tree):** `AtteeMascot` bob ใน root-unset/list empty/detail prompt; empty states อื่นยังใช้ generic (planned adopt) |
| เปิด Time Capsule | กล่องเปิดออกพร้อมแสง | Planned — Time Capsule (Phase 7) |
| เล่น Living Stories | ฟิล์มเคลื่อนผ่านหน้าจอ | Planned — Living Stories (LS) |

## 3. สิ่งที่ implement ในรอบ Family Tree (2026-12-24)

- Shared: `MOTION_DURATIONS`/`MOTION_EASING`/`MOTION_SPRINGS`/`MOTION_STAGGER_SECONDS` (`src/lib/constants/ui/motion.ts`), `AtteeMascot` (original SVG อาตี๋ + idle bob, reduced-motion static), `EmptyState.illustration`, button/chip squash-stretch active states
- Tree: portrait card entrance stagger + hover lift/tilt + selected spring/pulse (`useTreeCardMotion`), morphing card/list switch (`TreeViewSwitch`), smooth search focus camera, animated save checkmark (`TreeSavedNotice`), mascot empty/loading states, view fade transition (`AnimatePresence`)
- Visual: portrait card 156×204 (paper gradient, double gold inset border, illustrated paper-cut placeholder, Thai generation pip, root mark, memorial star, life years), dotted paper canvas stage, floating hint, round floating controls + live zoom %, legend below canvas, generation-grouped list, compact mobile header
- Tests: unit/flow helpers; full-stack Playwright ตรวจ hover transform, focus/persistence, save check, mobile 390 no overflow, axe 0 violations Desktop/Mobile/root-set; reduced-motion ทดสอบ static transform (ไม่มีการเคลื่อนไหว); ยังไม่ทำ performance/FPS/200% zoom/screen-reader/device proof

## 4. งานต่อเนื่อง

- ปรับใช้ shared motion กับหน้า home (logo แตกกิ่ง/scroll storytelling), login (ประตูบ้าน), app-wide page transition, profile → Life Book book transition, Life Book page flip, media upload reveal (IT-011), Boards drag/release, Like heart, Time Capsule, Living Stories ตามลำดับฟีเจอร์
- วัด LCP/CLS/INP/30fps บนมือถือจริง + reduced-motion Playwright/axe เพิ่มเมื่อมีหน้าจอเหล่านั้น
- ห้ามเพิ่ม animation ที่บล็อกการอ่าน/พิมพ์หรือใช้สี/animation อย่างเดียวสื่อสาร

## 5. สถานะความสมบูรณ์ล่าสุด (2026-12-24 หลัง bugfix รอบสอง)

- **Business/Flow:** ทำงานจริง — tree read/position, search/focus, list+filters, root setter PUT, permissions, persistence
- **Visual/Prototype/Theme:** ปรับรอบแก้แล้ว (portrait 156×204, illustrated placeholder, pip/root/star, paper stage, overlays, grouped list) แต่ **ยังไม่ผ่าน final visual review ของผู้ใช้**; ภาพจริงยังรอ IT-011; bugfix รอบสอง: เส้น React Flow กลับมาแสดง (global `svg max-width` เคยทำให้ SVG width 0), mascot มีแขนครบ (`attee-arms-down`), partner line offset พ้น label pill
- **Motion:** **Partial** — implemented: shared button/chip squash, AtteeMascot idle bob, card entrance/hover tilt/selected spring, view switch morph, search camera focus, save checkmark, view fade, mascot loading/empty, reduced-motion static. **Planned:** logo แตกกิ่ง/home scroll storytelling, login door, app-wide page transition, add-member card drop, profile→book, page flip, Polaroid upload/drag/release, like heart, Time Capsule, Living Stories
- **ข้อสรุป:** งานนี้ **ยังไม่เสร็จสมบูรณ์ด้าน UI/Motion** — ต้องบอกผู้ใช้ทุกครั้งว่านี่คือ functional slice + visual revision ที่ยังรอตรวจ ไม่ใช่ final polished UI; ห้าม commit/push หรือเริ่ม increment ถัดไปจนกว่าผู้ใช้จะอนุมัติ
- **Edge routing round 3 (2026-12-24):** เอาข้อความกำกับบนเส้นออกทั้งหมดจากผัง; คู่สมรสเป็นเส้นแกนพ่อแม่, ลูกbranช์จากจุดกลางเส้นคู่สมรสผ่าน stem/bus + ลูกศรและ subtype dash (mixed subtype = parallel branches); legend/detail ยังอธิบาย; unit 151 passed/39 skipped
- **Branch folding round 4 (2026-12-24):** พับ/ขยายกิ่งลูกหลานราย parent-set + badge จำนวนที่ซ่อน + จำต่ออุปกรณ์ + search/list ขยายเฉพาะทางที่จำเป็น + fitView หลัง toggle; unit 151 passed/39 skipped; ยัง Planned: ค้นหานอกสาขา/มุมมองชั่วคราว, รูปจริง IT-011, performance proof (group root UI ทำแล้วใน round 5; motion polish ยังพักไว้)
- **Group branch/root UI round 5 (2026-12-24, functional increment — decoration deferred):** group switcher/route `?group=<groupId>`, group-scoped loader/root setter PUT, storage scope แยก family/group, fit หลังพับใน group scope; unit 151 passed/39 skipped; motion polish/animation ที่เหลือยัง Planned/พักไว้ตามคำสั่งผู้ใช้
- **Outside-branch temporary view round 6 (2026-12-24, functional increment):** ค้นหานอกสาขา + การ์ดมุมมองชั่วคราว + กลับผังเดิม (viewport/selection/root คงเดิม), ใช้ motion fade เดิมพร้อม reduced-motion; conflict 409 notice+refresh; unit 151 passed/39 skipped; visual/motion polish ยังค้างตามแผน
