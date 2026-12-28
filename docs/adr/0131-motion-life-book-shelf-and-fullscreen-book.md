# ADR-0131 — Life Book Shelf (M6.8 / 1C.1): ชั้นไม้ 2 ชั้น + หนังสือ CSS 3D เต็มจอ + gesture-only บน tablet/mobile

วันที่: 2026-12-28
สถานะ: implemented + committed 2026-12-28 (code `e087461`; color `98971ab`, ADR-0132); ไม่มี dependency ใหม่ (CSS 3D + Web Audio); migration applied dev DB `foundation_dev` เท่านั้น
เกี่ยวข้อง: [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [ADR-0129](0129-motion-life-book-open-book-experience.md), [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md), [ADR-0132](0132-member-life-book-color.md), [motion-requirements.md](../motion-requirements.md) §15.10 M6.8, [work-plan.md](../work-plan.md) 1C.1

## บริบท / คำสั่งผู้ใช้

- ผู้ใช้ยืนยัน design selections (2026-12-28): **Shelf A — Warm Lit Wooden Shelf** เป็น **ชั้นไม้ 2 ชั้น เห็นเฉพาะสันหนังสือ**; desktop hover/focus ที่สัน → หนังสือค่อย ๆ ถูกดึงออกเผยหน้าปก, mobile แตะสัน → ดึงออก, แตะหน้าปกอีกครั้ง → เปิด Life Book; keyboard focus ดึงออกได้
- **Life Book ใช้ A+B:** overlay เต็มจอ + ปกแข็งกรอบทอง/ribbon/ขอบกระดาษ + เปิด/ปิดปก + พลิกหน้า CSS 3D เพียว ๆ (ไม่เพิ่ม dependency), เสียง WebAudio สังเคราะห์แบบ user-initiated + mute, reduced motion เปลี่ยนทันที; ตอนปิดหนังสือให้เหลือเฉพาะปกกึ่งกลาง ไม่มี board/pages โผล่; คง Life Book เดิมใน Member profile + handoff M3.4
- **คำสั่งปรับปรุงรอบ 4 (2026-12-28 — ก่อน commit 1C.1):**
  1. **เอา light theme และปุ่มสลับ dark/light ออกทั้งหมด** — คงเฉพาะธีมชั้นไม้โทนเข้ม Warm Lit Wooden Shelf (dark) อย่างเดียว
  2. **เอาปุ่ม “รายการ” และมุมมอง list ออกทั้งหมด** — ใช้ชั้นหนังสือเป็นมุมมองเดียว (ยังคง keyboard focus/accessible name ที่สันหนังสือ)
  3. **Desktop:** คงปุ่มควบคุมด้านล่าง (ก่อนหน้า / เปิด-ปิดหนังสือ / ถัดไป) สำหรับ mouse/keyboard และเพิ่มการลาก/ปัดได้; **Tablet/Mobile:** ซ่อนปุ่มควบคุมทั้งหมด ใช้ gesture ล้วน:
     - แตะปกเพื่อเปิดหนังสือ (closed → open)
     - ตอนเปิดอยู่: แตะปก/หน้าซ้ายหรือขอบซ้าย หรือปัดขวาจากหน้าแรก = ปิดหนังสือ; ปัดซ้ายจากหน้าสุดท้าย = ปิดหนังสือ
     - จับหน้าขวาลากซ้าย = หน้าถัดไป; จับหน้าซ้ายลากขวา = ย้อนกลับ
     - **หน้าหนังสือ (leaf) ต้องค้างตามนิ้วระหว่างลาก**; ปล่อยเมื่อเกิน **30%** ของความกว้างหน้าครึ่งเล่ม → พลิกต่อจนสุดด้วย animation; ไม่ถึง → เด้งกลับ; reduced motion = เปลี่ยนทันที
  4. **ช่องว่างระหว่างหนังสือกับชั้นวาง:** สันหนังสือต้องชิดขอบบนของแผ่นไม้ทั้ง 2 ชั้น (gap = 0); ตอนถูกดึงออก/หนังสือเปิดยังยกออกจากชั้นได้ตามปกติ
  5. **Member `lifeBookColor`:** เลือกสีหนังสือ Life Book ได้ตอนสร้าง/แก้ไขสมาชิก (native color picker + hex + preview), เก็บเป็น `#RRGGBB` (optional, null = palette อัตโนมัติ), แสดงบนสัน/ปกบนชั้น + ปกใน overlay และคำนวณสีตัวอักษรอัตโนมัติจาก luminance → รายละเอียด [/docs/adr/0132](0132-member-life-book-color.md)

## Implementation

- **Route:** `/families/[familyId]/life-books` (Server Component) + `loading.tsx` (param-free skeleton); nav เพิ่ม `lifeBooks` (`MainNavId`/icon/label) และ FamilyCard link “ชั้นหนังสือ Life Book”
- **Loader:** `load-life-book-shelf-page-data.ts` — active members ทั้งหมด + Life Book memories ที่ผู้ชมมีสิทธิ์เห็นผ่าน `resolveLifeBookMemories` (เรียงตาม `compareLifeBookCandidates`) + `displayImage` จาก `buildMemberCardView` + `lifeBookColor` จาก `projectMemberProfile`
- **Shelf UI (`life-book-shelf.tsx`, `use-life-book-shelf.ts`):**
  - 2 tier (`splitLifeBookShelfRows`), เห็นเฉพาะสันหนังสือ, 3D box (cover/spine/pages/top/bottom), hover/focus-visible/tap pull-out
  - **ไม่มี light/dark toggle หรือ list view**; dark warm wooden shelf เท่านั้น; empty state เมื่อไม่มีสมาชิก
  - **ชิดขอบชั้นวาง:** `.our-shelf-tier` ใช้ `padding-bottom: calc(var(--shelf-plank-height) + var(--shelf-plank-bottom))` = 19px เท่ากับ top ของ `.our-shelf-plank` (height 14 + bottom 5) → `.our-shelf-slot` bottom ตรงกับ plank top (วัดใน browser: gap 0px ทั้ง 2 ชั้น desktop/mobile); ตอน hover/pull ใช้ `translate3d(0,-7px,74px) rotateY(-7deg)` ยกออกได้ตามเดิม
  - **สีหนังสือ:** slot รับ `data-book-custom` / `data-book-ink` และ inline `--book-custom` จาก `buildLifeBookColorStyle/Attributes` (ADR-0132); CSS override `--book-c1/c2/c3` และสีตัวอักษรของชื่อ/จำนวน/สัน
- **Overlay (`life-book-shelf-overlay.tsx`, `use-life-book-shelf-reader.ts`):**
  - Dialog เต็มจอ, เปิด/ปิดปก 3D, หน้ากระดาษคู่ (desktop/tablet/mobile คงเป็น spread สองหน้าคู่; mobile ปรับ aspect ratio 4/3 + typography/ระยะขอบให้พอดีจอ 390px เพื่อให้ gesture/leaf ทำงานสม่ำเสมอ)
  - **Leaf:** CSS 3D rigid hinge (`rotateY` + `translateZ` lift + shadow) — ระหว่างลาก `setLeaf({direction, progress, animating:false})` ทำให้ leaf หมุนตามนิ้ว; ปล่อย:
    - เกิน 30% (`DRAG_COMMIT_RATIO`) → animate ต่อถึง 1 ด้วย duration ตามระยะที่เหลือ (`680ms * (1-progress)`, ขั้นต่ำ 160ms) แล้ว complete page
    - ไม่ถึง → animate กลับ 0 ใน `240ms` แล้วลบ leaf
    - programmatic turn (ปุ่ม/ลูกศร) mount leaf ที่ 0 → rAF เปิด transition → ไป 1 (680ms) → complete (แก้บั๊กเดิมที่ leaf ไม่ได้ animate)
  - **Gestures:** pointer events บน `.our-shelf-spread` (pointer capture + `touch-action: pan-y`), activation 8px; แบ่งซ้าย/ขวาตามกึ่งกลาง spread:
    - closed: แตะ `.our-shelf-cover` → เปิดหนังสือ
    - open, ฝั่งซ้าย: หน้าแรก = โหมด close (แตะ = ปิด, ลากขวา ≥48px = ปิด); หน้าอื่น = prev (ลากขวา; แตะ بدونลาก = ปิดหนังสือตาม “แตะปก/ขอบซ้าย”)
    - open, ฝั่งขวา: หน้าปกติ = next (ลากซ้าย); หน้าสุดท้าย = close-end (ลากซ้าย ≥48px = ปิดหนังสือ; แตะไม่ทำอะไร)
    - หลังลากจะ suppress click ที่ตามมา (`handleSpreadClick`, 80ms) กัน link ในหน้าถูกคลิกโดยไม่ตั้งใจ; หลัง close จาก touch จะมี ghost click ไปโดนปกที่กำลังกลับมากำลังเคลื่อน → `handleCoverClick` เพิ่ม guard 450ms จาก `lastCloseAtRef` กันเปิดหนังสือซ้ำทันที (พบบน mobile touch และแก้แล้ว)
  - **Desktop controls:** `.our-shelf-controls` (ก่อนหน้า/เปิด-ปิด/ถัดไป + status live region) แสดงเฉพาะจอ desktop; ซ่อนด้วย media `(hover: none), (pointer: coarse), (max-width: 1023px)` — ปุ่ม/ลูกศร/Escape ยังทำงานบน desktop; reduced motion = เปลี่ยนหน้าทันที (button/drag/close)
  - **เสียง:** Web Audio สังเคราะห์เปิด/ปิด/พลิก (user-initiated, toggle ได้, ไม่ autoplay), reduced motion ไม่หน่วง; status live region `role=status`
  - **สีปก:** `.our-shelf-cover-front` รับ `data-book-custom` / `data-book-ink` + inline `--book-custom`; CSS เปลี่ยน gradient ปกและ `--cover-ink` (โทนเข้ม/อ่อน) ให้อ่านง่าย (ADR-0132)
- **CSS:** `.our-shelf*` ใน `globals.css` — ลบ light theme, list CSS, `data-theme`; เพิ่ม custom color rules, shelf-plank variables, gesture/leaf transition rules, mobile compact spread; ไม่มี raw hex ใน source (`globals.test.ts` ผ่าน)
- **Tests:** `life-book-shelf.test.ts`, `life-book-color.test.ts`, `domain/members/life-book-color.test.ts`; nav test อัปเดต; unit **341 passed / 47 skipped** (110/14 files)

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (341 passed/47 skipped), `pnpm build` ผ่าน
- `pnpm exec prisma migrate deploy` กับ dev DB `foundation_dev` ผ่าน (migration `20261228010000_it008_member_life_book_color`)
- Targeted browser smoke `smoke-m6-8-shelf-v2.mjs` (production build + dev DB; temp 2 published memories สำหรับ mink เพื่อทดสอบหลายหน้า, cleanup ลบ temp + restore fixture mink เป็น `lifeBookColor=null`, `birthMonth=null`, `profileRevision=1`; mink มี 3 เรื่องชั่วคราวระหว่างทดสอบ):
  - **Desktop 1280×900:** 13 เล่ม, ไม่มี `.our-shelf-list`/ปุ่มรายการ/ปุ่มสลับ light-dark/`data-theme`; shelf gap = 0px ทั้ง 2 ชั้น (slotBottom 395 = plankTop 395, 598 = 598); hover เปลี่ยน transform ของ book box; เปิด overlay = ปกปิดอยู่กึ่งกลาง (center delta ≤2px), controls 3 ปุ่ม visible; เปิดปก → “หน้า 1–2 จาก 6”; กดปุ่มหน้าถัดไป → leaf animate (computed transform เปลี่ยนระหว่าง 80ms/340ms) → “หน้า 3–4 จาก 6”; drag prev (left page right 45%) leaf ตามนิ้ว (rotateY ระหว่าง -180..0, ไม่มี class animated ระหว่าง drag) → complete กลับหน้า 1; drag next 14% → leaf ตามนิ้ว → ปล่อย snap back (leaf หาย, หน้าเดิม); drag next 45% → complete หน้า 3–4; แตะหน้าซ้าย = ปิดปก; เปิดใหม่ + swipe right จากหน้าแรก = ปิดปก; axe main 0 violations; overflow 0; no page errors
  - **Mobile 390×844 touch (`hasTouch`, CDP touch events):** shelf gap = 0px ทั้ง 2 ชั้น; แตะสันครั้งแรก pulled=true, แตะอีกครั้งเปิด overlay; `.our-shelf-controls` display none; แตะปกเปิดหนังสือ; spread เป็นสองหน้าคู่แนวนอน (left/right อยู่ระดับเดียวกัน); touch drag right page left 50% → leaf ตามนิ้ว (display ≠ none, rotateY ระหว่าง -180..0, ไม่มี class animated ระหว่าง drag; screenshot `v2-book-mobile-dragging`) → complete “หน้า 3–4 จาก 6”; touch drag left page right 50% → กลับ “หน้า 1–2”; แตะหน้าซ้าย = ปิดปก (ghost click guard ทำงาน); เปิดใหม่ + swipe right จากหน้าแรก = ปิดปก; ปุ่มกลับไปชั้นหนังสือปิด overlay; overflow 0; no page errors
  - **Reduced motion (desktop):** เปิดปกทันที, ปุ่มหน้าถัดไปเปลี่ยน “หน้า 3–4 จาก 6” ทันที (ไม่มี leaf), mouse drag next 45% → “หน้า 5–6 จาก 6” ทันที, swipe left จากหน้าสุดท้าย → ปิดปกทันที; overflow 0; no page errors
  - **Member lifeBookColor UI:** `/members/new` มี native picker + hex + preview; `/members/[minkId]/edit` เปิด preview auto (`data-custom=false`), พิมพ์ `#F0E4CC` → tone dark, `#223A30` → tone light, native picker sync เป็น `#c98d2e`, hex invalid `#abc` → validation error (ไม่ save), save `#223A30` → DB `#223a30` → shelf slot `data-book-custom=true`, `data-book-ink=light`, computed `--book-custom=#223a30`, overlay cover front `data-book-custom=true`, `data-book-ink=light`, computed color = paper (`rgb(247, 243, 233)`); API create `lifeBookColor: "F0E4CC"` → 201 + `#f0e4cc`; clear → preview auto → shelf `data-book-custom=false`, DB null; screenshots `v2-shelf-colored.png`, `v2-book-colored.png` ตรวจแล้ว
  - Temp memories / created member / fixture values ถูก cleanup แล้ว; mink returned to `birthMonth=null`, `lifeBookColor=null`, `profileRevision=1`; dev server port 3000 build ใหม่ `health: 200`
- **ยังไม่ได้ทดสอบ:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real touch device (ใช้ CDP touch ใน Chromium), manual screen-reader, 300–1,000 เล่มบนชั้น, การลากด้วยนิ้วจริง/CPU ช้า, visual proof ของ leaf หลายหน้า (fixture ปกติมี 1 เรื่อง; smoke ใช้ temp memory cleanup แล้ว)
- **Dependency:** ไม่เพิ่ม dependency; CSS 3D rigid hinge + Web Audio เท่านั้น — ถ้ายังไม่สมจริงพอเสนอ `grabfold` (MIT zero-dependency) ขออนุมัติก่อน

## ข้อจำกัด / ต่อไป

- 1C.1 committed/pushed 2026-12-28 (`98971ab` color, `e087461` shelf/book); production/proof migration ยังไม่ deploy (เฉพาะ dev DB)
- Mobile เปลี่ยนจาก stacked หน้าเดียวเป็น spread สองหน้าคู่แบบ compact เพื่อให้ gesture/leaf ตรงตามคำสั่งผู้ใช้; ต้องให้ผู้ใช้ตรวจ visual/readability บนอุปกรณ์จริง
- ต่อไป: เริ่ม **1C.2 M6.1/M6.2 Living Tree A + entry growth animation** (ไม่ต้อง prototype) หลังได้รับอนุมัติเริ่ม increment
