# ADR-0128 — Motion priority: decorative motion / Easter eggs เป็น required + แผน M6 Living Tree & Delight

วันที่: 2026-12-28 (อัปเดตทิศทาง/ลำดับ 2026-12-28)
สถานะ: accepted — ทิศทาง/แผน M6 (REQUIRED) ตามผู้ใช้ 2026-12-28; **M6.7 Life Book open-book implemented + committed 2026-12-28 (ADR-0129, code `57d6f33`)**; M6.1–M6.6 และ M6.8 **ยังไม่เริ่ม implement**
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §8, §11, §12, §13, §15.2, §15.4, §15.6, §15.7, §15.9, §15.10 M6; [ADR-0047](0047-mascot-and-motion-design.md), [ADR-0061](0061-animation-system-ambient-scroll-mascot-and-dod.md), [ADR-0126](0126-motion-token-adoption.md), [ADR-0127](0127-motion-feedback-repeat-direction-audit.md), [ADR-0129](0129-motion-life-book-open-book-experience.md), [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md)

## บริบท / คำสั่งผู้ใช้ 2026-12-28

- ผู้ใช้ย้ำว่า **Easter eggs ไม่ใช่ optional** — ความสวยงาม, motion และ animation เป็นเรื่องที่ผู้ใช้ให้ความสำคัญมาก ไม่ใช่ของแถม
- ผู้ใช้ต้องการ **แผนผังในรูปแบบของต้นไม้แตกกิ่งก้านสวย ๆ** (Living Tree) และยืนยันเพิ่มเติม 2026-12-28 ว่า **ต้องการให้รูปสมาชิกเป็นใบ/ผลบนกิ่งจริง ๆ** พร้อม animation ที่สวยสมจริง; ให้ research ตัวอย่างจากเว็บและส่งภาพ reference ให้ดูก่อน — **ไม่ต้องทำ prototype** และยังไม่ implement จนกว่าผู้ใช้จะ approve visual direction
- ผู้ใช้ต้องการให้ **Life Book ดูเป็นหนังสือจริงมากกว่านี้** (พิจารณาเต็มจอ/ใหญ่ขึ้น/เสียงเปิดหนังสือ/ปัดพลิกหน้า) ให้ research reference เช่น scrolltide.co และเสนอแนวทาง/ทางเลือกก่อน — **ยังไม่เปลี่ยนจนกว่าผู้ใช้ยืนยัน**
- ผู้ใช้ตัดสินวันเกิด 2026-12-28: **บังคับเดือนเกิด + ปีเกิด, วันที่ไม่บังคับ**; ถ้ามีแค่เดือนให้ใช้ช่วงเดือนเกิดเป็นเงื่อนไขแจ้งเตือน/อีสเตอร์เอก, ถ้ามีวันให้ตรงวัน → บันทึกเป็น [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md) (OPEN-04 resolved)
- ผู้ใช้อนุมัติหลักการ **WebGL/Three.js และเสียง** (“ได้ ok”) ภายใต้เงื่อนไขฟรี/ไม่เพิ่มค่าใช้จ่าย, ไม่ autoplay เสียง, มี mute, reduced motion = static, และประเมิน bundle/perf/fallback ต่อ increment
- ผู้ใช้ถามลำดับงาน: ควรทำ Motion/Visual ให้เสร็จก่อน Boards หรือทำ Boards ก่อนแล้วค่อยกลับมา — ข้อเสนอที่บันทึกใน ADR นี้คือ **ปิด Motion/Visual M6 บนหน้าจอที่มีอยู่ให้เสร็จก่อน Boards** (ดูข้อ 3) แล้วจึงเริ่ม Boards IT-013/014 + M4; ส่วนที่ผูก Phase 7 (On This Day/Time Capsule + set pieces) เลื่อนไปทำพร้อม Phase 7
- เอกสารเดิม (#motion-requirements §12/§15.7 และ README/work-plan) ใช้คำว่า “optional / ไม่บล็อกฟังก์ชันหลัก” กับ Easter eggs/decorative motion — แก้เป็น **required quality scope** และจัดเข้าแผน M6 แล้ว

## การตัดสินใจ

1. **Easter eggs, decorative motion และ emotional/celebration animation เป็น REQUIRED scope (ไม่ใช่ optional):**
   - ไม่ตัดออกจาก backlog และไม่ถือว่า Motion/Visual สมบูรณ์ถ้ายังไม่ทำ
   - ทุก increment ยังคงกฎเดิม: ไม่เพิ่ม dependency/บริการเสียเงินโดยไม่คุย, reduced motion = static final, ไม่บัง interaction/การอ่าน, ใช้ transform/opacity เป็นหลัก, performance 300–1,000 สมาชิก/usability ต้องผ่าน visual review
   - **WebGL/Three.js (อนุมัติหลักการ 2026-12-28):** ใช้ได้เมื่อจำเป็นต่อผลลัพธ์ (เช่น หนังสือ/ต้นไม้/3D set piece) โดยต้องเป็นไลบรารีฟรี/opensource, โหลดแบบ lazy/ไม่ติดทุกหน้า, มี fallback CSS/SVG, reduced motion static, พิสูจน์ bundle/perf บนมือถือ และขออนุมัติต่อ increment ก่อนเพิ่ม dependency; **เสียง** ใช้ได้แบบ user-initiated เท่านั้น (ไม่ autoplay), มีปุ่ม mute/จำค่า, reduced motion ไม่บังคับปิดเสียงแต่ภาพต้อง static, ใช้เสียงสังเคราะห์ (Web Audio) หรือ asset ที่เราสร้างเอง/ได้รับอนุญาต (original work)
   - **สิทธิ์ทรัพย์สินทางปัญญา:** reference จากเว็บ (เช่น Scrolltide, Wensity, Avara, React Bits Pro) ใช้เป็นแรงบันดาลใจเชิงแนวคิดเท่านั้น — **ห้ามคัดลอกโค้ด/ภาพ/วิดีโอ/prompt** ที่มีลิขสิทธิ์หรือเป็นสินค้า paid; งานจริงใช้ SVG/CSS/เสียง/ภาพที่วาด/สร้างใหม่ในโปรเจกต์ หรือ asset ที่อนุญาตชัดเจน (MIT/CC0)

2. **Motion track M6 — Living Tree & Delight (required)**

| ID | Increment | แนวทาง / ขอบเขต | Dependencies | Acceptance / หลักฐาน |
| --- | --- | --- | --- | --- |
| M6.1 | **Living Tree branching form** — แผนผังแบบต้นไม้แตกกิ่งก้าน + รูปสมาชิกเป็นใบ/ผล | ออกแบบ Family Tree เป็นต้นไม้จริง: ราก→ลำต้น→กิ่งตามรุ่น/สาขา (SVG paths/CSS layers) และ **รูปสมาชิกเป็นใบ/ผล/ดอกบนกิ่ง** (มีรูป = ใบ/ผลรูปบุคคล, ไม่มีรูป = ใบไม้/ดอกไม้ประจำตัว, ผู้ล่วงลับใช้ motif ต่างกันได้เช่น golden leaf/locket) — ใช้ reference research (ดูภาคผนวก) + **ให้ผู้ใช้ approve visual direction ก่อน implement (ไม่ต้องทำ interactive prototype ตามผู้ใช้ 2026-12-28)**; คง interaction เดิม (select, zoom/pan, fold/unfold, group/root switch, temporary view, card detail) และ list fallback; คง performance 300/1,000 | ใช้ React Flow เดิมเป็นฐานถ้าเหมาะสม; ต้องรอ visual approve; ใช้ asset ที่สร้างใหม่ (SVG/art) | visual review desktop/mobile โดยผู้ใช้; tree 300/1,000 ยังใช้งานได้; keyboard/axe/overflow 0; reduced static; ไม่มี dependency ใหม่ (หากใช้ WebGL ต้องอนุมัติแยก) |
| M6.2 | **Tree decorative motion & ambient** | ใบไม้/ใบรูปสมาชิก sway เบา ๆ, ใบไม้ร่วง, แตะต้นไม้ → ใบไม้ร่วง (`§15.7`), กิ่ง/ใบแตกยอดเมื่อเพิ่มสมาชิก (ต่อจาก Growing Roots), แสง/ละอองตกแต่งเบา ๆ; pause offscreen/hidden; reduced static; ต้องไม่บัง pointer/การ์ด; ระวังภาพ portrait ในใบไม้ (CLS/ decode/ lazy) | M6.1 + tree perf baseline | unit/source test + targeted smoke desktop/mobile/reduced; ใบไม้/แอนิเมชันไม่ทำให้ layout shift/overflow; tap target ไม่ชนการ์ด |
| M6.3 | **Easter eggs & return moments (required)** | เปิดในวันเกิด → ลูกโป่ง/confetti ที่ Profile **ตามกติกา ADR-0130** (มีวัน = ตรงวัน; มีแค่เดือน = eligible ตลอดเดือนเกิด; living/unknown); เพิ่มความทรงจำแรก → ปลดล็อกภาพต้นอ่อน; กลับมาใช้งานอีกครั้ง → อาตี๋กล่าวต้อนรับ (local cue เบา ๆ ไม่กวน); เปิดอัลบั้ม/Life Book หน้าสุดท้าย → ข้อความพิเศษท้ายเล่ม; `birthday`/`timeCapsule` mascot state triggers เมื่อข้อมูล/ฟีเจอร์พร้อม; ต่อยอด festival/night ที่ทำแล้ว | ข้อมูลวันเกิด increment ADR-0130 (ต้องทำก่อน); Time Capsule = Phase 7 | แต่ละ trigger มี unit/smoke + reduced static + ไม่บัง/ไม่กลบเนื้อหา; ไม่มี queue/rapid repeat ค้าง; user visual review |
| M6.4 | **Emotional / celebration triggers** | เพิ่มสมาชิกใหม่ (leaf sprout), วันเกิด (cake/confetti ตาม ADR-0130), วันครบรอบ, On This Day (ปฏิทิน/images, Phase 7), พบภาพเก่า, อ่านเรื่องผู้ล่วงลับ (soft fade), เปิด Time Capsule (Phase 7), บันทึกเรื่องราวแรก — ใช้ `MOTION_MOODS`/`MOTION_LEVELS` + server-confirm gating | ข้อมูลวันเกิด ADR-0130; วันครบรอบ (ถ้าต้องมี); On This Day/Time Capsule = Phase 7 | mood/trigger mapping ชัดเจน; reduced static; success effect หลัง server 200; visual review |
| M6.5 | **Physical / 3D set pieces** | Envelope Unfold (capsule/จดหมาย), Film Unroll (แถบฟิล์มจริง), Lid Opening (Time Capsule); 3D richness: CSS 3D/SVG ก่อน; **WebGL/Three.js อนุมัติหลักการ 2026-12-28 ภายใต้ guardrails** (ฟรี, lazy, fallback, reduced static, perf proof, request อนุมัติต่อชิ้น) | Time Capsule/Phase 7 (ส่วนใหญ่); decision/approval ต่อ set piece | prototype/approval ก่อน; reduced static/fallback; ไม่เพิ่ม dependency โดยไม่คุย; หลักฐาน bundle/perf |
| M6.6 | **Mascot/state wiring & delight polish** | ตรวจ state wiring ครบทุกหน้า (`welcome/searching/uploading/saving/success/error/loading/empty`), rapid state transitions/queue audit ใน flow ใหม่, เก็บรายละเอียด decorative micro-delight ที่ยังขาด | ต่อเนื่องกับทุก increment ใหม่ | audit matrix + tests/smokes; ไม่มี state ค้าง/queue ซ้อน; reduced static |
| M6.7 | **Life Book — open book experience (required ตามผู้ใช้ 2026-12-28)** | เปลี่ยน Life Book เป็นหนังสือปกแข็งจริง: ปกมีสัน/กรอบ/ornament/ชื่อสมาชิก, เปิดเป็นสองหน้าคู่ (มือถือหน้าเดียว) มี gutter/ribbon/ขอบหนังสือ, ภาพปกความทรงจำจริง + fallback bookplate, page curl เดิม; คง list fallback/data hooks/handoff | **implemented + committed 2026-12-28 (ADR-0129, code `57d6f33`)** | unit + targeted smoke desktop/mobile/reduced + regression M3.2/M3.4 (ADR-0129) |
| M6.8 | **Life Book — book-realism upgrade (planned, รอผู้ใช้ยืนยันแนวทาง)** | ต่อยอด M6.7 ให้เหมือนหนังสือจริงขึ้น: พิจารณา **เต็มจอ/เวทีหนังสือใหญ่ขึ้น**, ปกและสันหนาเหมือนหนังสือจริง, layered paper edges, spine shift ตอนเปิด/ปิด, พลิกหน้าด้วย **ลาก/ปัด (drag/swipe) + คลิก + ลูกศรคีย์บอร์ด + ปุ่ม** (มี peek/lift เล็กน้อยเฉพาะ motion-safe), ribbon bookmark, **เสียงเปิดหนังสือ/พลิกหน้า** (user-initiated, มี mute, ไม่ autoplay), keyboard shortcuts + focus management; reduced motion = instant/static; คง fallback list/data hooks/handoff เดิม | ต้องเสนอ reference/ตัวเลือกให้ผู้ใช้ก่อนและได้ confirm (2026-12-28 ยังไม่เปลี่ยน); reference: Scrolltide Bookshelf/Quarto (แนวคิดเท่านั้น—paid/ลิขสิทธิ์ ห้ามคัดลอก), Subframe Specimen Book (MIT), Wensity/Avara/React Bits Pro (แนวคิด) | หลังผู้ใช้เลือก: unit + targeted smoke desktop/mobile/reduced + visual review/approval; swipe ไม่ชน vertical scroll; a11y labels/status; performance/CLS; sound ไม่ autoplay/มี mute |

3. **ลำดับงาน (ปรับ 2026-12-28 — ปิด Motion/Visual บนหน้าจอที่มีอยู่ก่อน Boards):**
   - **เสร็จ + committed แล้ว:** M1 (Family Tree M1.1–M1.7), M2 (Mascot M2.1–M2.11), M3 (Memories/Life Book M3.1–M3.4), M5.1/M5.2 (token adoption + feedback/repeat audit), **M6.7 Life Book open-book** (ADR-0129); Memories targeted closure + IT-011 2C-3a done
   - **ก่อน Boards (Pre-Board Motion closure รอบใหม่):**
     1. **ข้อมูลวันเกิด Member (ADR-0130):** schema/migration/validation/API/UI/profile display/export/tests — ต้องทำก่อน M6.3/M6.4 และก่อน Boards (member data contract)
     2. **M6.8 Life Book book-realism upgrade:** เสนอ reference/ตัวเลือกให้ผู้ใช้ → ผู้ใช้ confirm → implement
     3. **M6.1 + M6.2 Living Tree photo leaves/fruits + motion:** ส่ง reference/visual direction ให้ผู้ใช้ approve → implement (ไม่ต้อง prototype)
     4. **M6.3/M6.4 trigger บนหน้าจอที่มีอยู่ + M6.6 state wiring/polish** (birthday ADR-0130, first memory sprout, welcome back, last page, new member leaf sprout, anniversary, old photo, deceased soft fade, first story)
   - **เหตุผลที่ทำ Motion/Visual ก่อน Boards:** ล็อกภาษา visual/motion + Member data contract ก่อนสร้าง Boards ที่ใช้ motion tokens/moods/cards/scenes/member_tag และ living tree เดียวกัน; หลีกเลี่ยงการแก้หน้าจอเดิมซ้ำสองรอบ; ตรงกับลำดับความสำคัญด้านความสวยงาม/motion ของผู้ใช้ (สลับลำดับได้หากผู้ใช้สั่ง)
   - **จากนั้น:** Boards **IT-013A→D + Motion M4** (`drag/rotate/release spring`, `Card Shuffle`, `Like heart on board`, event mood triggers) → **IT-014 Realtime + capacity proof**
   - **Phase 7 / Should:** On This Day, Time Capsule + M6.4 trigger ที่ผูก Phase 7 + **M6.5 set pieces** (Envelope Unfold, Film Unroll, Lid Opening) — WebGL/Three.js ตาม guardrails
   - **Phase 6 / final QA:** M5 device/visual/performance/Firefox/Safari/200% zoom/user approval หลังจบ motion ทั้งหมด + Phase 6 Ops/QA/deploy ตามแผนเดิม

4. **ข้อตัดสินใจ/ข้อมูลที่ยังต้องมี:**
   - **M6.1 Living Tree:** ผู้ใช้ approve visual direction จาก reference ที่นำเสนอ (ไม่ต้องทำ prototype) — รายละเอียด/ภาพ reference 2026-12-28 ดูภาคผนวก
   - **M6.8 Life Book:** ผู้ใช้เลือกแนวทาง (เต็มจอ/ใหญ่ขึ้น/เสียง/ปัดพลิกหน้า และระดับความสมจริง) หลังดู reference/ทางเลือก
   - **ยังเปิดอยู่ (ไม่เปลี่ยน):** OPEN-01 (IT-011 2C consent/cleanup/audience), OPEN-02 (Ops20/D1–D4), OPEN-05 (device/proof inputs), OPEN-06 (runtime baseline values); Time Capsule/On This Day contract ใน Phase 7
   - `OPEN-04` (birthday data) resolved แล้ว → [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md)

5. **การแก้เอกสาร:** ลบคำว่า “optional / ไม่บล็อกฟังก์ชันหลัก” ของ Easter eggs/decorative motion; เพิ่ม M6.8/ทิศทาง/ลำดับใหม่ใน `motion-requirements.md` §4/§8/§11/§12/§13/§15.4/§15.6/§15.7/§15.9/§15.10/§15.11, `work-plan.md`, `STATUS.md`, `PROGRESS.md`, `roadmap.md`, `README.md`, `INDEX.md`, `implementation-tasks-draft.md`, `open-questions.md`

## ภาคผนวก — แนวทางอ้างอิงจากการ research 2026-12-28 (ใช้เป็นแรงบันดาลใจเท่านั้น ไม่คัดลอกโค้ด/ภาพ/วิดีโอ)

**Living Tree — รูปสมาชิกเป็นใบ/ผลบนกิ่ง + animation สวยสมจริง**
- [Reactive Family Tree](https://familytree.reactatomics.com) ([repo MIT](https://github.com/georgekhananaev/reactive-family-tree)) — ต้นไม้มีชีวิต: ราก/ลำต้น/กิ่งหมึก, ใบไม้=คน, สลับใบเป็นภาพบุคคลวงกลมได้, พับเป็นกิ่ง/กางคืน, เคารพ reduced motion; แนวคิดที่เหมาะ: photo-as-leaf toggle + branch fold.
- [PapaGeekLab — A family tree drawn like a real tree](https://papageeklab.com/en/carnet/arbre) — รุ่นอาวุโสเป็นราก, รุ่น youngest เป็นใบ, รูปบนทุกกิ่ง, ฤดูกาลเปลี่ยนสี, ผู้ล่วงลับเป็น golden locket, แตะรูป→เปิดการ์ด; แนวคิดที่เหมาะ: photo leaves + seasonal palette + golden leaf/locket.
- [FamBranch — Beautiful Family Tree](https://www.fambranch.com/beautiful-family-tree) — template Bloom: SVG tree งอกจากลำต้น→กิ่ง→บุปผา; แนวคิด: growth animation/stagger.
- [GeneaCanvas — Animated Family Story](https://wptreecanvas.com/demo-family-story/) — กิ่งงอกเมื่อเกิด, การ์ดผลิบาน, wedding rings, year captions; แนวคิด: member-arrival leaf sprout.
- [Twigs](https://www.ourtwigs.com/) — zoomable tree + living profile cards; แนวคิด: photo/profile card cohesion.

**Life Book — หนังสือจริง/physical book**
- [Scrolltide — Bookshelf (3D template)](https://www.scrolltide.co/templates/bookshelf) — แนวคิด: ชั้นหนังสือ 3D มีแสง, หยิบหนังสือมาพลิกดู, เปิดอ่านทีละหน้า, ribbon bookmark, drag/pointer/keyboard, reduced motion (Three.js; เป็น template paid/ลิขสิทธิ์ — ใช้แนวคิดเท่านั้น ห้ามคัดลอก).
- [Scrolltide — Quarto (3D book component)](https://www.scrolltide.co/components/quarto) — แนวคิด: หนังสือปกผ้าปกแข็งเปิดทีละแผ่นด้วย CSS 3D, ปิดกลับทีละแผ่น, keyboard, reduced motion (paid — แนวคิดเท่านั้น).
- [Subframe — Specimen book](https://www.subframe.com/motion/specimen-book) (MIT) — หน้าเปิดคู่, gutter shadow, layered paper edges, reduced motion/keyboard.
- [Wensity UI — Interactive 3D Book](https://ui.wensity.com/components/dimensional-book-cover) — matte cover tilt/open, weighted hinge flip, gutter shadow, Enter/Space/Arrow/Escape, reduced motion (Pro — แนวคิด).
- [Avara UI — Book Flip](https://avaraui.com/docs/nextjs/book-flip) — CSS 3D leaves, spine shift, hover peek, controls/keyboard, no autoplay (แนวคิด).
- [SunUI — 3D Book](https://sunui.synvize.com/blocks/book-3d) — หนังสือ 3D อ่านได้: เปิดปก, page fold รอบสัน, ปิดกลับปกหลัง, swipe/drag (free block; ใช้แนวคิด/เขียนเอง).
- [React Bits Pro — Page Flip](https://pro.reactbits.dev/docs/components/page-flip) — drag page flip, thickness/curl, reduced motion (Pro — แนวคิด).

## สถานะ backlog

- **M6.7 Life Book open-book experience:** implemented + committed 2026-12-28 (ADR-0129, code `57d6f33`)
- **ยังไม่เริ่ม implement:** M6.1–M6.6 (required) + M6.8 (Life Book book-realism upgrade — รอผู้ใช้ confirm) + increment birth data ADR-0130; M4 Boards (พร้อม IT-013/014); M5 device/performance/visual QA (Phase 6); dependencies Phase 7 (On This Day/Time Capsule/Envelope/Film/Lid)
- รายละเอียดเชิง checklist อยู่ใน [motion-requirements.md](../motion-requirements.md) §15.10 M6
