# ADR-0126 — Motion backlog M5.1: Token adoption (`MOTION_LEVELS` / `MOTION_MOODS`)

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `6015863`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §2, §3, §15.6, §15.8, §15.9, §15.10 M5, §15.11; [ADR-0061](0061-animation-system-ambient-scroll-mascot-and-dod.md), [ADR-0095](0095-motion-memory-bloom-memories.md), [ADR-0103](0103-motion-tree-layout-morph.md), [ADR-0115](0115-motion-verified-checkmark-rollout.md), [ADR-0125](0125-motion-life-comes-alive-book-handoff.md)

## Decision note

- **Scope = M5 ข้อ 1 (token adoption) เท่านั้น:** เปลี่ยน component/hook ที่ยังใช้ `MOTION_DURATIONS`/`MOTION_SPRINGS` (และค่า duration literal ใน component เดียวกัน) ให้ใช้ `MOTION_LEVELS`/`MOTION_MOODS` เป็นหลัก; **ไม่** ปิด M5 ข้อ 2 (DoD QA/device/Firefox/Safari/visual review/user approval) และไม่แตะ CSS keyframes/ambient durations
- **Legacy tokens:** คง `MOTION_DURATIONS` และ `MOTION_SPRINGS` ไว้เป็น deprecated compatibility exports (มี JSDoc `@deprecated`) เพื่อไม่ให้เอกสาร/เทสต์เดิมพัง แต่ไม่มี runtime component ใด import แล้ว — บังคับด้วย `motion-adoption.test.ts` (scan `src/components` + `src/features` ไม่รวม `.test.`)
- **Mood = tone + duration/ease คู่กัน; Level = duration scale คู่กับ `MOTION_EASING.out`:**
  - Mood adoption ใช้ทั้ง `seconds` และ `ease` ของ mood นั้น
  - Level adoption ใช้ `seconds` คู่กับ `MOTION_EASING.out` (cubic-bezier 0.2, 0.8, 0.2, 1)

| Surface | เดิม | ใหม่ | ค่าที่เห็น |
| --- | --- | --- | --- |
| `PageTransition` | `MOTION_DURATIONS.page` 0.22 + `EASING.out` | `MOTION_MOODS.neutral` (0.22 / easeOut) | duration เท่าเดิม; easing เป็น easeOut |
| `ScrollReveal` | `MOTION_DURATIONS.activity` 0.6 + `EASING.out` | `MOTION_LEVELS.signature.seconds` 0.6 + `EASING.out` | ค่าเดิมเป๊ะ |
| `MemberProfileBookExperience` overview | literal 0.36 + `EASING.out` | `MOTION_MOODS.calm` (0.35 / easeInOut) | 0.35 (-0.01), easeInOut |
| `MemberProfileBookExperience` relatives | `MOTION_DURATIONS.panel` 0.22 + `EASING.out` | `MOTION_MOODS.neutral` (0.22 / easeOut) | duration เท่าเดิม |
| `MemberProfileBookExperience` Life Book shell | `MOTION_DURATIONS.book` 0.5 + `EASING.out` | `MOTION_LEVELS.signature.seconds` 0.6 + `EASING.out` | 0.6 (+0.1, ใน signature range) |
| `BranchingRootsLogo` strokes | `MOTION_DURATIONS.branch` 0.7 default; roots 0.5/trunk 0.55; opacity 0.15 | `MOTION_LEVELS.signature.seconds` 0.6 ทุกเส้น; opacity `MOTION_LEVELS.micro.seconds` 0.18 | 0.6 / 0.18 |
| `BranchingRootsLogo` leaves | `MOTION_SPRINGS.gentle` (spring 150/20) + delay | `MOTION_MOODS.playful` (0.42 / easeOut) + delay | spring bounce → tween |
| `VerifiedNotice` | scale `MOTION_SPRINGS.check`; path `MOTION_DURATIONS.check` 0.45 + delay 0.08 | scale + path `MOTION_MOODS.playful` (0.42 / easeOut), path delay 0.08 | 0.45→0.42, spring→tween |
| `NavActiveIndicator` + `TreeViewSwitch` pill | `MOTION_SPRINGS.pill` | `MOTION_MOODS.calm` (0.35 / easeInOut) | spring→tween |
| `useTreeCardMotion` entrance/hover/selected | `MOTION_SPRINGS.card` (stiffness 320 / damping 24 / mass 0.8); opacity literal 0.22 | `CARD_SPRING` = `{ type: "spring", duration: MOTION_MOODS.playful.seconds (0.42), bounce: 0.2 }`; opacity `MOTION_MOODS.neutral.seconds` 0.22 | spring แบบ duration/bounce ใกล้เคียงเดิม |
| `useTreeCardMotion` pointer tilt | `MOTION_SPRINGS.cardTilt` (220/22/0.6) | `TILT_SPRING` = `{ duration: MOTION_MOODS.calm.seconds (0.35), bounce: 0.1 }` | spring duration/bounce |
| tree canvas hint / member detail / search results / workspace view switch | literal 0.22/0.2 + `EASING.out` | `MOTION_MOODS.neutral` (0.22 / easeOut) | 0.2→0.22; easeOut |

- **ไม่แตะ:** `buildMemoryBloomStyle` ใช้ `MOTION_MOODS.reflective` + `MOTION_LEVELS.micro` อยู่แล้ว (ADR-0095); CSS keyframes/ambient durations/`MOTION_STAGGER_SECONDS`/`MOTION_ENTRANCE_MAX_INDEX`/`MOTION_EASING.out` คงเดิม; `motion.ts` ค่า legacy ไม่เปลี่ยน
- **ไม่มี:** schema/API/migration/dependency ใหม่; ไม่มี raw hex; ไม่มี `if (`/`switch (` ใน `.tsx`

## การเปลี่ยนแปลง

- `src/lib/constants/ui/motion.ts`: เพิ่ม JSDoc `@deprecated` บน `MOTION_DURATIONS`/`MOTION_SPRINGS` (ค่าคงเดิม)
- Shared: `src/components/motion/{page-transition,scroll-reveal,verified-notice}.tsx`, `src/components/brand/branching-roots-logo.tsx`, `src/components/app-shell/nav-active-indicator.tsx` → ใช้ `MOTION_LEVELS`/`MOTION_MOODS`
- Members: `src/features/members/components/member-profile-book-experience.tsx` → `calm`/`neutral`/`signature` (overview/relatives/Life Book)
- Tree: `src/features/tree/hooks/use-tree-card-motion.ts` → spring duration/bounce จาก moods + neutral opacity; `tree-view-switch.tsx` (`calm` pill), `tree-canvas.tsx`/`tree-member-detail.tsx`/`tree-search-results.tsx`/`tree-workspace.tsx` (`neutral` ทั้งสี่ไฟล์)
- Tests: `src/lib/constants/ui/motion-adoption.test.ts` (ใหม่, +2 tests: runtime import scan + per-surface token adoption); อัปเดต source expectation ใน `verified-notice.test.ts` และ `memory-detail-scroll-reveal.test.ts`; `motion.test.ts` คงการตรวจ legacy exports
- docs: ADR-0126 + อัปเดต motion-requirements (§2, §15.6, §15.8, §15.10 M5, §15.11), STATUS, PROGRESS, work-plan, roadmap, shared-code-registry, INDEX, implementation-tasks-draft, README, `.scratch/it-015/spec.md`

## Evidence

- Unit: `pnpm test` → **322 passed / 47 skipped** (104 passed / 14 skipped files; +2 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-token-adoption.mjs`; ไม่แก้ข้อมูล, cleanup 2 memories):
  - **Home public `/` (motion-safe):** logo 1, WAAPI animations จาก logo: path opacity `180ms ease-out` ×9 (`MOTION_LEVELS.micro`), leaves `420ms ease-out` ×5 (`MOTION_MOODS.playful`); overflow 0; axe `main` 0; no page errors
  - **Profile desktop 1280×900 (`?profileSaved=1`):** overview `350ms ease-in-out` (`calm`) target text “ข้อมูลสมาชิก…”, `VerifiedNotice` svg `420ms ease-out` (`playful`), route/loading neutral `220ms ease-out`; scroll ไป Life Book shell → opacity 1/transform none; overflow 0; axe `main` 0; no page errors
  - **Tree desktop:** hint `P` `220ms ease-out` (`neutral`); card tilt inline `perspective(900px) scale(1.04)` → เพิ่ม `rotateX(2.24deg) rotateY(2.24deg)` → กลับ; view switch “รายชื่อ” `aria-pressed=true` + list heading แสดง แล้วกลับ “การ์ด”; overflow 0; axe `main` 0; no page errors; screenshot list ตรวจแล้ว
  - **Reduced desktop:** `Element.animate` events ที่ duration > 0 = 0 ทั้ง profile/tree; card tilt inline/computed คงเดิม (`none`); view switch ยังทำงาน (`aria-pressed=true`); overflow 0; axe `main` 0; no page errors
  - **Regression smokes ผ่าน:** `smoke-motion-scroll-reveal.mjs`, `smoke-motion-card-to-book.mjs`, `smoke-motion-life-comes-alive.mjs`, `smoke-motion-notice-reveal.mjs`, `smoke-motion-tree-camera.mjs` (tree camera/shared transforms/reduced ผ่าน)
  - **หมายเหตุ legacy smoke:** `smoke-motion-tree-layout-morph.mjs` (M1.1) fail assertion `our-tree-node--morphing` บน group switch แต่ transforms ยัง interpolate (12 distinct) — เป็นของเดิมหลัง M1.3 คง canvas ข้าม group (class morphstart ถูกใช้เฉพาะตอน mount) ไม่เกี่ยวกับ token adoption; ไม่แก้ในรอบนี้
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; manual visual/user review ของ spring→tween ที่เปลี่ยนเล็กน้อย (logo leaves, nav/view pill, verified check, tree cards); keyboard/touch interaction audit รอบนี้; performance/CLS/GPU; reduced mobile

## สถานะ backlog

- ปิด §15.8 Motion Levels/Token adoption และ §15.10 **M5 ข้อ 1**; อัปเดต §15.6 `MOTION_MOODS` (มี component จริงแล้ว)
- **ยังเปิด:** §15.9 DoD (feedback ครบ state, หยุด/เปลี่ยนทิศเมื่อกดซ้ำ, performance มือถือจริง, visual review + trace/video, user approval, Firefox/Safari/200% zoom/device) และ §15.10 M5 ข้อ 2 — device/performance/visual proof อยู่ใน Phase 6
- ถัดไปที่ทำได้ก่อน Boards: **M5.2 QA — feedback/repeat-direction audit** (DoD §15.9 ข้อ 1–2) → Boards IT-013/014 + M4 ตามลำดับผู้ใช้ 2026-12-26
