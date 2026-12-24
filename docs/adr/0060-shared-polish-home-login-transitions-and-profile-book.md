# ADR-0060 — Polish pass: home branching brand, login doorway, page transitions, and profile book motion

วันที่: 2026-12-24
สถานะ: proposed-for-review (implemented + local checks ผ่านใน working tree; รอผู้ใช้ตรวจ/อนุมัติก่อน commit/push; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md))
เกี่ยวข้อง: [ADR-0047](0047-mascot-and-motion-design.md), [ADR-0059](0059-real-family-tree-ui-react-flow-and-root-setter.md), [motion-requirements.md](../motion-requirements.md), [coding-conventions.md](../coding-conventions.md), [shared-code-registry.md](../shared-code-registry.md)

## บริบท

- หลังปิดงาน Family Tree functional (commits `662f89f`, `c8668f9`, `417b5fd`, `8bb4820`, `4e564b8`) แผนที่ผู้ใช้อนุมัติคือทำ **polish pass สำหรับหน้าจอที่มีอยู่** ก่อนไป section ถัดไป (IT-011 Media reuse/รูปจริง)
- [motion-requirements.md](../motion-requirements.md) กำหนดให้ animation เป็นส่วนหนึ่งของ Design System ตั้งแต่ต้น และห้าม animation บล็อกการอ่าน/พิมพ์หรือใช้สี/animation อย่างเดียวสื่อสถานะ; `prefers-reduced-motion` ต้องเหลือสถานะสุดท้าย/ข้อความทันที
- ขอบเขตจำกัดเฉพาะหน้าจอที่มีอยู่: home (logo แตกกิ่ง + scroll storytelling), login (ประตูเปิดบ้าน), app-wide page transition + nav active morph, profile → Life Book book surface; **ไม่ทำ** animation ของฟีเจอร์ที่ยังไม่มีหน้า (Polaroid upload, Boards drag/release, Like heart, Time Capsule, Living Stories)

## การตัดสินใจ

1. **Shared motion leaves (`src/components/motion`, `src/components/brand`, `src/components/app-shell`):**
   - `PageTransition` ใช้ opacity fade ที่ `src/app/template.tsx` เท่านั้น (ไม่ใช้ transform ที่ root เพื่อไม่ให้สร้าง containing block ทับ `position: fixed` ของ Header/DesktopRail/BottomNav) — reduced motion แสดงทันที
   - `ScrollReveal` ใช้ `whileInView` แบบ once + `useReducedMotion` เป็น static; ใช้กับ home story/actions/status, signed-in home cards และ profile relatives
   - `NavActiveIndicator` ใช้ Motion `layoutId` morph pill เดสก์ท็อป (`desktop-main-nav-active`) และมือถือ (`bottom-main-nav-active`) โดย background เดิมย้ายมาที่ indicator; reduced motion transition 0
   - `BranchingRootsLogo` เป็น original SVG (ดิน/ราก→ลำต้น→กิ่ง 5 แฉก→ใบ 5 ใบ) วาดด้วย `pathLength` + leaf spring ตาม motion tokens; `aria-hidden` และ reduced motion เป็นต้นไม้สมบูรณ์นิ่ง
   - เพิ่ม `MOTION_DURATIONS.page/branch/book` ใน shared motion tokens (ไม่เพิ่ม dependency/paid service)
2. **Home (`/`):**
   - `HomeHeader` เปลี่ยนเป็น paper hero card (พื้น `bg-surface/95`, ขอบ `gold-soft`, เงา `shadow-card`) พร้อม `BranchingRootsLogo` ข้างชื่อ Our Roots; คง `h1` ข้อความเดิม (`พื้นที่ความทรงจำของครอบครัว`) และลิงก์/CTA เดิม
   - `HomeStory` เพิ่ม 3 การ์ดขั้นตอน (original copy จาก `home-content.ts`) พร้อม `ScrollReveal` stagger; public page ใช้ `ScrollReveal` ห่อ header/story/actions/status; signed-in `FamilyHomeView` ใช้ reveal กับการ์ดครอบครัวและ `AtteeMascot` ใน empty state
   - ไม่เพิ่ม route `/preview/**` หรือ mock data
3. **Login (`/login`):**
   - `LoginDoorWelcome` เป็น paper-cut doorway เดิมของโปรเจกต์ (CSS 3D door leaves เปิดออก + `AtteeMascot` ด้านใน) วางเหนือ `LoginForm`; ข้อความ accented Thai; ไม่แก้ logic/schema/error ของฟอร์ม
   - Reduced motion: ประตูอยู่ในสถานะเปิดนิ่ง (transform เดียวกัน) และไม่มี animation (`animation-name: none`); ไม่เพิ่มเสียง autoplay
4. **Profile → Life Book:**
   - `MemberProfileBookExperience` เป็น client leaf รับ server-rendered `overview`/`relatives`/`lifeBook` เป็น ReactNode: overview card settle (opacity/scale/y), relatives reveal, Life Book ใน `member-book-shell` (กระดาษ/book spine) ขยายด้วย `scale/y` เท่านั้น
   - เหตุผลที่เลี่ยง opacity/rotateY/x กับ book shell: รอบแรกทดลอง opacity 0.35 + rotateY -12 + x 16 ทำให้ axe พบ color-contrast และมือถือ 360px overflow 10px; แก้เป็น opacity 1 + scale 0.985/y 8 → 0 แล้ว axe 0/overflow 0
   - `MemberLifeBookEmpty` ใช้ `AtteeMascot`; memory card ใช้ `member-book-page`; empty states ของ member list/error/no-results และ family no-families ใช้ Attee เช่นกัน
   - cross-route shared-element (การ์ดผัง → profile) และการพลิกหน้ากระดาษ Life Book ยังไม่ทำ (รอ IT-015/pagination และการตัดสินใจ shared-element/View Transitions)
5. **A11y/perf:** ใช้ transform/opacity เท่านั้น; touch targets เดิม ≥48px; ไม่มี raw hex ใน `.tsx`; ทุก motion leaf เคารพ reduced motion; ไม่เพิ่ม dependency

## ไฟล์

- Shared: `src/components/motion/{page-transition,scroll-reveal}.tsx`, `src/components/brand/branching-roots-logo.tsx`, `src/components/app-shell/nav-active-indicator.tsx`, `src/components/app-shell/{desktop-nav-link,bottom-nav-link}.tsx`, `src/lib/constants/ui/motion.ts`, `src/app/template.tsx`, `src/app/globals.css`
- Home: `src/app/page.tsx`, `src/features/home/components/{home-header,home-story}.tsx`, `src/features/home/constants/home-content.ts`, `src/features/families/components/family-home-view.tsx`
- Login: `src/app/login/page.tsx`, `src/features/auth/components/login-door-welcome.tsx`
- Profile/Life Book: `src/app/families/[familyId]/members/[memberId]/page.tsx`, `src/features/members/components/{member-profile-book-experience,member-life-book-empty,member-life-book-memory-card,member-list-empty,member-list-no-results,member-list-error}.tsx`
- Tests: `tests/e2e/polish.spec.ts` (2 tests)

## หลักฐาน local (2026-12-24)

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build` → ผ่าน
- `pnpm test` → **151 passed / 39 skipped** (48 passed / 12 skipped files)
- `pnpm test:e2e` → **11 passed** (9 เดิม + 2 polish: home logo/story + login doorway reduced-motion static/axe/no overflow; viewports 360/390/768/1440)
- Full-stack browser กับ dev DB fixture:
  - Home public desktop: h1 เดิม, branching logo SVG 9 paths, story 3 การ์ด, overflow 0, axe 0; mobile 360 overflow 0, axe 0; signed-in home heading "ครอบครัวของฉัน", overflow 0
  - Login desktop: heading "เข้าสู่ระบบ", `.login-door` แสดง, leaf animation `login-door-open-left` (transform rotateY -72°), overflow 0, axe 0; mobile 360 overflow 0, axe 0; reduced-motion context: animation-name `none`, transform สถานะเปิดนิ่ง, axe 0
  - Profile desktop/mobile: `member-book-shell` 1, Life Book empty + AtteeMascot, ก่อน/หลัง scroll shell opacity 1/transform none, overflow 0 (ทั้ง 360 และ 1280), axe 0 (ก่อน/หลัง scroll); bug color-contrast + overflow 10px ถูกแก้ก่อนสรุปผล
  - Tree 7 nodes, active nav "แผนผัง" + indicator present, axe 0; ไม่มี page error

## ข้อจำกัด

- Shared-element transition จาก tree card → profile (View Transitions API) และ book page flip ยัง Planned; cross-route page enter เป็น fade-only ไม่ใช่ morph ข้ามหน้าเต็มรูปแบบ
- ยังไม่มี Memories/pagination จริง (IT-015) จึงทดสอบ book shell กับ Life Book empty เป็นหลัก; memory card style พร้อมเมื่อมีข้อมูลจริง
- ภาพจริง/profile images ยังรอ IT-011; performance LCP/CLS/INP/30fps/device จริง/200% zoom/screen-reader/Firefox/Safari/visual regression ยังไม่ได้วัด
- Automated axe ไม่ใช่ manual a11y review; `gh` CI ยังตรวจไม่ได้เพราะไม่ได้ login GitHub CLI ในเครื่อง

## หมายเหตุ 2026-12-25 — Animation System expansion

- ต่อยอด polish pass นี้ด้วย ambient layer, home scroll storytelling, mascot state machine, motion levels/moods และ DoD ใน [ADR-0061](0061-animation-system-ambient-scroll-mascot-and-dod.md) + [motion-requirements.md](../motion-requirements.md) (working tree เดียวกัน รอตรวจ/ยังไม่ commit)
