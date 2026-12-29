# ADR-0134 — M6.3/M6.4 trigger บนหน้าจอเดิม + M6.6 state wiring/polish (1C.3)

วันที่: 2026-12-29
สถานะ: implemented + committed 2026-12-29 (`dda8d59`); ไม่มี dependency ใหม่, ไม่มี DB migration
เกี่ยวข้อง: [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [ADR-0130](0130-member-birth-month-required-and-birthday-trigger.md), [ADR-0133](0133-living-tree-branches-growth-and-decorative-motion.md), [motion-requirements.md](../motion-requirements.md) §11/§12/§15.2/§15.6/§15.7/§15.10, [work-plan.md](../work-plan.md) 1C.3, [STATUS.md](../STATUS.md)

## บริบท / คำสั่งผู้ใช้

- หลัง 1C.2 (Living Tree) commit + push แล้ว ผู้ใช้สั่งเริ่ม **1C.3** ต่อ (2026-12-29)
- ขอบเขตตาม work-plan 1C.3: M6.3 Easter eggs & return moments + M6.4 emotional/celebration triggers บนหน้าจอที่มีอยู่ + M6.6 state wiring/polish; ทำก่อน Boards
- เงื่อนไขเดิม: ไม่เพิ่ม dependency/บริการเสียเงิน, ไม่แก้ schema/DB, ไม่บังการอ่าน/interaction, reduced motion = static, success effect หลัง server ยืนยัน, ไม่มี queue ซ้ำ, ตรวจ axe main 0 / overflow 0

## การตัดสินใจ / Implementation

1. **Birthday บน Member Profile (M6.3/M6.4, ADR-0130)**
   - `src/domain/members/birth-date.ts`: เพิ่ม `getDatePartsInTimeZone` + `formatCalendarDateKey`; server คำนวณวันปัจจุบันตาม timezone ของครอบครัว (`context.family.timezone`) แล้วใช้ `resolveBirthdayTriggerOnDate` (มี `birthDay` → ตรงวัน `exact_day`; มีแค่เดือน → eligible ตลอดเดือน `birth_month`; `deceased` = ไม่แสดง)
   - `MemberProfileDetailView` เพิ่ม `birthMonth`/`birthDay` (projection เดิมมีอยู่แล้ว)
   - `MemberBirthdayCelebration` (client): การ์ดคำอวยพร + ลูกโป่ง/confetti CSS + `AtteeMascot state="birthday"` (เค้ก); ครั้งแรกต่อ member/วันเล่น animation ผ่าน `claimOneShotStorage` (`src/lib/motion/one-shot-storage.ts`), ครั้งถัดไปแสดงการ์ด static; reduced motion = ไม่มี confetti/animation
2. **Welcome back (M6.3)**
   - `FamilyWelcomeBack` บนหน้า Home หลัง header: อ่าน `ourroots:last-visit-at`; แสดงเมื่อกลับมาในวันปฏิทินถัดไป (`shouldShowWelcomeBack`), `AtteeMascot state="welcome"`, dismiss ได้; บันทึกเวลาเยี่ยมล่าสุดทันที; ไม่มี timer/queue; reduced static
3. **First memory sprout / first story (M6.4 + M6.3)**
   - `loadMemoryDetailPageData` เพิ่ม `publishedMemoryCount` (published+archived ทั้ง family) และ `remembranceNames` (สมาชิก deceased ที่ถูกแท็ก)
   - หน้า Memory detail ส่ง `isFirstPublished = status==="published" && publishedMemoryCount===1` ให้ `MemoryFirstSprout`: ครั้งแรกต่อ family/memory (one-shot storage) แสดงต้นอ่อน SVG งอก + `AtteeMascot state="memoryFound"` + ข้อความ “ต้นกล้าแห่งความทรงจำผลิใบแล้ว”; เคส publish เดิมยังมี `memoryFound` และหน้า refresh หลัง publish จะเห็นต้นอ่อนทันที
4. **Last-page Life Book message (M6.3)**
   - `MemberLifeBookReader` + `LifeBookShelfOverlay` แสดงข้อความท้ายเล่ม (`ท้ายเล่ม / จบเล่มความทรงจำนี้ / เรื่องราวยังคงดำเนินต่อไป`) เมื่ออยู่หน้าสุดท้าย (`isLast`) ทั้งใน profile reader และ shelf overlay; fade-in + reduced static
5. **Memory anniversary (M6.4)**
   - ใช้ `Memory.eventDate` (มี year/month/day precision): `resolveMemoryAnniversaryYears` แสดงเมื่อ precision = `day`, เดือน/วันตรงกับวันนี้ใน timezone ครอบครัว และปี พ.ศ. ผ่านไป ≥1 ปี → `MemoryAnniversaryNote` (หัวใจเต้นเบา ๆ + “ครบรอบ N ปีของความทรงจำนี้”)
   - **เหตุผลที่ไม่ใช้ relationship anniversary:** `Relationship` เก็บแค่ `startedYear` ไม่มีเดือน/วัน จึงตรวจวันครบรอบจริงไม่ได้โดยไม่เดาข้อมูล; ใช้ memory event anniversary แทน (มีข้อมูลจริง) และบันทึกเป็นข้อจำกัด
6. **Old-photo reveal (M6.4)**
   - `isOldMemoryPhoto` (event year อย่างน้อย 20 ปีก่อนปีปัจจุบัน พ.ศ.) → `MemoryScenePlayer` ใส่ `.our-old-photo-reveal` บนกรอบสื่อ: sepia/opacity/scale → ชัดเต็ม (1200ms); reduced static (filter none/opacity 1)
7. **Deceased soft fade / remembrance (M6.4)**
   - `MemoryRemembranceFade` แสดงในหน้า story (published/archived) เมื่อ `remembranceNames` ไม่ว่าง: แถบ “ด้วยความคิดถึง” + ชื่อสมาชิกผู้ล่วงลับ + แสงนุ่มนวล (`our-memory-remembrance__veil` เคลื่อนช้า); ไม่บล็อก/content, reduced static
8. **New member leaf sprout (M6.4)** — ครอบคลุมแล้วใน 1C.2 (arrival marker → กิ่ง/ใบ sprout + card deal, ADR-0133/0108)
9. **M6.6 state wiring/polish audit**
   - ตรวจ state ที่มีอยู่: login = `welcome`; home = `welcome` (welcome back ใหม่) + `empty`; members list/empty/error/no-results + form/manager `saving`/`success`/`error`/`loading`/`uploading`; tree = motion เฉพาะ (ไม่มี mascot state ค้าง); memories list `error`/`empty`; memory detail `uploading`/`saving`/`error`/`success`/`memoryFound` + trigger ใหม่ (first sprout ใช้ `memoryFound`); media library `loading`/`empty`/`error`/`uploading`; Life Book shelf empty เพิ่ม `AtteeMascot state="empty"` (polish รอบนี้)
   - Trigger ใหม่ทุกตัวไม่มี timer queue/interval: birthday/first-memory ใช้ one-shot storage + `requestAnimationFrame` cleanup; welcome ใช้ effect เดียว + rAF cleanup; anniversary/remembrance/old-photo/last-page เป็น CSS animation/static; reduced motion ครอบคลุมทุก animation ใหม่
   - ข้อจำกัดที่ตั้งใจไม่แตะ: ฟอร์มสร้างความทรงจำ/ฟอร์มแก้ไขบางหน้าไม่มี mascot inline (ใช้ปุ่ม busy/notice เดิม) — ไม่เพิ่มเพื่อเลี่ยง noise และคงขอบเขต 1C.3

## หลักฐาน

- Unit: **357 passed / 47 skipped** (115 passed / 14 skipped files) — เพิ่ม `birth-date.test.ts` (timezone date parts/daily key), `welcome-back-visit.test.ts`, `memory-milestones.test.ts` (anniversary/old-photo), `memory-moment-trigger-guards.test.ts` (wiring/reduced CSS)
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke `smoke-m6-3-4-triggers.mjs` (production build + dev DB; temporary fixture mutation แล้ว restore ใน finally; no auth/password errors):
  - **Desktop 1280×900:** birthday profile (mink ตั้งวันเกิดวันนี้ชั่วคราว) → `exact_day`, `data-mascot-state="birthday"`, confetti/balloon animation ทำงาน, axe main 0, overflow 0; reload → `data-birthday-animated="false"` + static note; Life Book profile reader → `data-life-book-final-note` แสดง “จบเล่มความทรงจำนี้”; Memory detail (ตั้ง event เป็น 20 ปีก่อน + ตรงวันนี้ + แท็กผู้ล่วงลับชั่วคราว + archived อีกเรื่องเป็น draft ชั่วคราว) → first sprout + `memoryFound`, anniversary 20 ปี, remembrance “สมศรี ใจดี”, old-photo-reveal animation, axe main 0/overflow 0; reload → first sprout ไม่เล่นซ้ำแต่วันที่/anniversary/remembrance ยังอยู่; Welcome back (localStorage เมื่อวาน) → banner + `welcome`, reload → ไม่แสดงซ้ำ; Shelf overlay เปิดเล่ม mink → `data-shelf-final-note` แสดง
  - **Reduced motion:** birthday confetti `display:none`, balloon/anniversary/veil/old-photo/stem/final-note animation = none, old-photo filter none; หน้าและ trigger ยังแสดง static; no page errors
  - **Mobile 390×844 touch:** birthday profile + memory triggers แสดง, axe main 0, overflow 0, no page errors; screenshot `v7-m6-34-mobile.png`
- ตรวจ screenshot ด้วยตา: `v7-m6-3-birthday.png`, `v7-m6-34-memory-triggers.png`, `v7-m6-3-welcome-back.png`, `v7-m6-34-mobile.png` — การ์ด/สี/ตัวอักษรอ่านได้, ไม่ทับเนื้อหา, responsive
- **ยังไม่ได้รัน:** full e2e/integration suites, Firefox/Safari/real device/manual screen reader/200% zoom, perf, integration tests ของ loader ที่เพิ่ม `publishedMemoryCount`/`remembranceNames`; commit + push แล้ว (code `dda8d59`)

## ข้อจำกัด / ต่อไป

- Anniversary ใช้ memory event date (ไม่ใช่ relationship anniversary เพราะ schema มีแค่ปีเริ่ม) — ถ้าต้องการ relationship anniversary ต้องเพิ่มเดือน/วันใน relationship (คนละ migration/product decision)
- First memory นับ published+archived ทั้ง family และ one-shot ต่อ memory; ถ้า family ลบ/เปลี่ยนสถานะความทรงจำแรก อาจไม่ replay (ยอมรับได้)
- Old-photo threshold 20 ปีเป็นค่าคงที่ (`OLD_MEMORY_PHOTO_AGE_YEARS`) — ปรับได้ในอนาคต
- หลังผู้ใช้อนุมัติ: commit แยก code + docs ตาม topic แล้วจึงเริ่ม 1C.4/Boards ตามลำดับ (Boards IT-013/014 + M4)
