# ADR-0061 — Animation System expansion: ambient layer, home scroll story, mascot state machine, motion levels/moods, and DoD

วันที่: 2026-12-25
สถานะ: committed+pushed 2026-12-25 (`b71a492`…`3cc63da`) — implemented + local checks; งานที่ยังไม่เสร็จ tracked ที่ [motion-requirements.md](../motion-requirements.md) §15; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md)
เกี่ยวข้อง: [ADR-0047](0047-mascot-and-motion-design.md), [ADR-0060](0060-shared-polish-home-login-transitions-and-profile-book.md), [motion-requirements.md](../motion-requirements.md), [shared-code-registry.md](../shared-code-registry.md), [coding-conventions.md](../coding-conventions.md)

## บริบท

- ผู้ใช้ส่ง reference เพิ่มเมื่อ 2026-12-25 ครอบคลุม Ambient Animation, Scroll Storytelling, Mascot Behavior System, Physical Interaction (Modern Skeuomorphism), Signature Animations, Family Tree Animation, Emotional Animation, Easter Eggs, Motion Levels และ Definition of Done
- ข้อกำหนดเดิม `motion-requirements.md` มีรายละเอียดน้อยและยังไม่มีระดับ motion/mood/state machine กลาง; งาน polish pass ก่อนหน้า (ADR-0060) ทำ home logo, login doorway, page transition, profile book shell แล้ว แต่ยังขาด ambient, scroll journey, mascot behavior และ DoD
- ข้อจำกัดเดิม: ยังไม่มี member/relationship editor UI, Memories/pagination (IT-015), Boards (Phase 4) และภาพจริง (IT-011) จึงไม่ควรสร้าง interaction หลอกที่อ้างว่าบันทึกได้

## การตัดสินใจ

1. **Motion Levels + Moods เป็น token กลาง** (`src/lib/constants/ui/motion.ts`):
   - `MOTION_LEVELS`: Instant 0–100ms, Micro 100–250ms, Component 200–400ms, Signature 400–800ms, Cinematic 800–2000ms (วินาทีสำหรับ Motion)
   - `MOTION_MOODS`: playful, celebratory, calm, reflective, neutral — ใช้เลือกโทนความเร็ว/easing; Ambient แยกประเภทเป็น-loop ต่อเนื่อง ไม่ปนกับ transition
   - คง durations/springs เดิม; เพิ่ม unit test `motion.test.ts`
2. **Ambient Animation (ไม่รบกวนการอ่าน/แก้ไข):**
   - `AmbientBackdrop` (client leaf ใน root layout): sunlight intensity, organic blobs, drifting leaves อยู่หลัง content (`z-0`), content wrapper `relative z-10`; ไม่บัง pointer
   - `useAmbientActive` (visibilitychange + IntersectionObserver) ใช้หยุด ambient loops เมื่อ tab hidden หรือนอก viewport; reduced motion ปิด animations ด้วย CSS
   - Home hero: `.home-clouds` drifting clouds; Family Tree canvas: `TreeAmbientLeaves` 6 ใบจาง ๆ ตามขอบ/มุม canvas (z-12 ใต้ controls/hint, pointer-events none), pause ด้วย hook เดียวกัน
   - Mascot: CSS eye blink (`.attee-eye`) + behavior per state; reduced motion static
3. **Home Scroll Storytelling (`HomeScrollStory`):**
   - 4 scenes ใช้ `useScroll`/`useTransform` ผูก scroll โดยตรง (ไม่ one-time) จึงย้อนกลับได้เมื่อเลื่อนขึ้น:
     1. `HomeTreeScrollScene` — ราก/ลำต้น/กิ่งวาดด้วย `pathLength` + ใบไม้ scale
     2. `HomeAlbumScrollScene` — ภาพความทรงจำ 3 ใบเคลื่อนจากกระจัดกระจายเข้าประกอบอัลบั้ม
     3. `HomeTimelineScrollScene` — line scaleY + marker เคลื่อนผ่าน 4 เหตุการณ์ (ข้อความทั้งหมดอ่านได้ตลอด ไม่ลด opacity ข้อความ)
     4. `HomeBookScrollScene` — หนังสือ 3D ปกเปิด (`rotateY 0→-118°`, perspective 1100px) + film strip เลื่อนเข้า
   - Finale: `AtteeMascot state="welcome" interactive` ที่ท้ายเรื่อง + ข้อความ; reduced motion แสดง final composed scenes (static)
   - Content แยก `home-journey-content.ts`; ไม่มี route `/preview/**`
4. **Mascot Behavior System กลาง:**
   - `mascot-state.ts`: 14 states (welcome, idle, longIdle, searching, loading, uploading, saving, success, error, empty, birthday, memoryFound, timeCapsule, goodbye) → behavior (animate/transition/accessory) + Thai default labels
   - `attee-mascot-accessory.tsx`: original SVG accessories (wave lines, magnifier, watering can+sprout+drops, photo, book+pencil, sparkles, question, pointer, cake, gift, zzz) ใช้ CSS vars เท่านั้น
   - `AtteeMascot` เพิ่ม props `state` (default idle), `interactive`; ใช้ `useAmbientActive` หยุด loop นอกจอ/ซ่อน tab; reduced motion static; interactive รองรับ pointer/Enter/Space → เป็น welcome 1.1s แบบไม่ต่อคิว (timer effect cleanup) และไม่แทรก aria-hidden เมื่อ interactive
   - ผูก state กับจุดใช้งานจริง: login `welcome`, tree loading `loading`, tree/member/family/Life Book empty `empty`, member error `error`, home finale `welcome`; state อื่นพร้อมใช้กับฟีเจอร์ถัดไป (uploading/saving/success/birthday/memoryFound/timeCapsule/goodbye) — ยังไม่ผูก context timer/search/save จริงจนกว่าจะมี flow เหล่านั้น
5. **3D / Physical Interaction boundary:**
   - ใช้ CSS 3D + Motion transform เท่านั้น (ไม่เพิ่ม dependency/WebGL): login doorway (ADR-0060), home 3D book cover ใน scroll scene
   - Modern Skeuomorphism drag/shuffle/page-curl/envelope/capsule/like/Polaroid ยัง Planned ในฟีเจอร์ปลายทาง (Boards/Memories/IT-011/Capsule) — ไม่ทำ placeholder ปลอมที่อ้าง interaction จริง
   - Signature The Growing Roots / Memory Bloom / Life Comes Alive: บันทึก planned/partial (profile expand + book shell ทำแล้ว; shared-element cross-route ยัง Planned)
6. **Family Tree Animation ต่อไป:** บันทึก priority table ใน `motion-requirements.md` §10; รอบนี้ eligible ทำเฉพาะ ambient leaves + temporary view fade/back restore (ทำแล้วก่อนหน้า) + page transition/nav morph; layout position interpolation, fold exit morph, line grow/branch, shared-element Card-to-Book, zoom detail reveal, relationship draw/fade ยัง Planned พร้อมแนวทาง (React Flow node interpolation/FLIP + camera fit + View Transitions decision)
7. **Emotional & Easter Eggs:** บันทึก mood mapping และ easter egg table; ทำแล้วเฉพาะแตะอาตี๋ (interactive → welcome); ที่เหลือ planned เป็น optional ไม่บล็อกฟังก์ชันหลัก
8. **Definition of Done:** เพิ่ม checklist UI/Motion ใน `motion-requirements.md` §13 ตาม reference และแยกข้อที่ผ่านหลักฐานจริง/ยังเปิด (performance จริง, visual review ผู้ใช้, trace/video, queue ครบทุก interaction, shared-element, real device)

## ไฟล์

- Tokens/tests: `src/lib/constants/ui/motion.ts`, `src/lib/constants/ui/motion.test.ts`
- Motion/ambient: `src/components/motion/{ambient-backdrop,use-ambient-active}.tsx|ts`, `src/app/layout.tsx`, `src/app/globals.css`
- Mascot: `src/components/mascot/{mascot-state.ts,attee-mascot-accessory.tsx,attee-mascot.tsx,attee-mascot.test.ts}`, call sites (login door, tree skeleton/unset/list/detail, member list/Life Book empty/error, family home, home finale)
- Home journey: `src/features/home/components/{home-scroll-story,home-tree-scroll-scene,home-album-scroll-scene,home-timeline-scroll-scene,home-book-scroll-scene}.tsx`, `src/features/home/constants/home-journey-content.ts`, `src/app/page.tsx`
- Tree ambient: `src/features/tree/components/{tree-ambient-leaves,tree-canvas}.tsx`
- Tests: `tests/e2e/polish.spec.ts` (เพิ่ม assertions journey/ambient/reduced-motion)
- Docs: `docs/motion-requirements.md`, `docs/adr/0061-...`, `docs/adr/0060-...` note, registry/STATUS/PROGRESS/README/coding-conventions/INDEX

## หลักฐาน local (2026-12-25)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` → ผ่าน
- `pnpm test` → **155 passed / 39 skipped** (49 passed / 12 skipped files; +2 motion tokens tests, +2 mascot state/behavior tests)
- `pnpm build` → ผ่าน (build rerun หลังเพิ่ม motion state/ambient; ต้องรัน e2e final อีกครั้งหลังเพิ่ม e2e assertions)
- Full-stack browser dev DB fixture (desktop 1280/mobile 390):
  - Home: ambient backdrop active (`data-ambient-paused=false`, animation `ambient-drift-one`), 3 clouds, 4 journey scenes, 4 timeline steps, mascot state `welcome` interactive role button/aria-label, eye blink `att-e-blink`, axe 0/overflow 0 top+scrolled mobile; ambient pause → `data-ambient-paused=true` เมื่อ dispatch visibilitychange hidden
  - Scroll linked: tree strokeDasharray เปลี่ยน (`0.12px,0.88px` → `0.718px,0.281px`), photo transform เปลี่ยน (`translate -64,34` → `-40.8,21.7`), timeline line scaleY 0.597, book cover matrix3d rotateY ~34°; scroll กลับ top แล้ว photo transform กลับค่าเดิม (reversed)
  - Reduced motion home: ambient blob/leaf animationName `none`, overflow 0, axe 0; login mascot state welcome, eye animation `none`; door static
  - Login normal: mascot state welcome, eye blink active, overflow 0, axe 0
  - Tree: 6 ambient leaves, `data-ambient-paused=false`, leaf animation `tree-leaf-sway`, axe 0/overflow 0
  - Profile: mascot state `empty` in Life Book empty, scroll reveal complete, overflow 0, axe 0
  - ไม่มี page error
- Automated Playwright/axe ไม่ใช่ manual a11y review; ยังไม่วัด LCP/CLS/INP/30fps/device จริง; CI ไม่ได้ตรวจผ่าน gh (ยังไม่ login)

## ข้อจำกัด / Planned ถัดไป

- Home cinematic camera journey ยังเป็น 4 scene scroll-linked ไม่ใช่หน้าเว็บ 3D ทั้งหน้า; Scroll Storytelling ในหน้าอ่านเรื่องราว/Living Stories/Timeline ข้อมูลจริงยัง Planned
- Family Tree layout transitions (fold exit morph, node position interpolation, root camera pan, relationship line draw/fade, zoom detail reveal, shared-element Card-to-Book) เป็นงานถัดไปที่ต้องออกแบบร่วมกับ React Flow store/FLIP และ View Transitions; ยังไม่ทำในรอบนี้
- Physical interactions (drag/tilt/release, shuffle, fan spread, page curl, envelope, film pull, box lid) รอ Boards/Memories/IT-011/IT-015/Capsule
- Mascot state ยังไม่ผูกอัตโนมัติกับ search/upload/save/success/error flow จริงทั้งหมด และ long idle timer/birthday/easter eggs ยัง Planned
- 3D ยังใช้ CSS perspective (เบา, รองรับ reduced motion) ไม่ใช่ WebGL; ต้องตรวจ visual/device จริงก่อนถือว่า UI/Motion สมบูรณ์
