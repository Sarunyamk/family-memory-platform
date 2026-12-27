# สถานะปัจจุบัน / เริ่มทำงานต่อที่นี่

อัปเดต: 2026-12-27

ไฟล์นี้เป็น snapshot สถานะงานปัจจุบันพร้อมลิงก์ไปรายละเอียด ให้ตรวจ `git status`, `git log` และ [แผนงานรวม / work-plan](work-plan.md) ก่อนลงมือเสมอ; รายละเอียดหลักฐานอยู่ใน [PROGRESS](PROGRESS.md), ADRs และ specs รายโมดูล

## ลำดับความสำคัญของเอกสาร

- **สถานะและลำดับงานปัจจุบัน:** [STATUS](STATUS.md) (ไฟล์นี้) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md) · [roadmap](roadmap.md)
- **ข้อกำหนดและสัญญา v1 frozen:** [requirements](requirements.md) · [INDEX](INDEX.md) · specs รายโมดูล · [ADRs](adr/) — เป็นข้อกำหนด/การตัดสินใจ ไม่ใช่สถานะความคืบหน้า; ถ้ามีข้อความ “ร่าง/Planned/กำลังปิดคำถาม” ในเอกสารเก่า ให้ยึดสถานะปัจจุบันที่ไฟล์ชุดนี้
- **ประวัติ/Phase 0:** [proof-evidence-log](proof-evidence-log.md), `.scratch/product-docs/**` — เก็บเป็นหลักฐาน/ประวัติ ไม่ใช่สถานะงานค้างปัจจุบัน

## ตอนนี้อยู่ตรงไหน

- **Phase 0 — Grill & Documentation:** ✅ ผ่าน gate 2026-12-23 ([ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md)); product decisions/contract v1 frozen; tickets 01–23 ใน `.scratch/product-docs/issues/` resolved ทั้งหมด
- **Phase 1 — Project Setup:** ✅ scaffold/Next.js/TypeScript/Tailwind/Vitest/Playwright/CI/env พร้อมใน local + GitHub Actions; **ยังไม่ deploy production**
- **Phase 2 — Foundation:** 🔄 โครงสร้างหลักทำแล้ว (auth/invite, family/groups/roles/capability, audit/idempotency, media foundation, quota/storage accounting) แต่ยังไม่ปิด phase:
  - ยังขาด UI/flow บริหารจัดการ (account/session/เปลี่ยนรหัส/recovery-code redeem, admin/SA จัดการบัญชี-คำเชิญ, family switcher/settings, groups/roles/capability override, quota/storage request & approval, audit viewer)
  - ยังขาด IT-016 security/privacy hardening, Ops/IT-019, runtime/free-tier proofs และ production migration deploy
- **Phase 3 — Family Tree & Life Book:** 🔄 core ทำแล้ว (Member/Profile/relations/tree/Life Book/media library/real R2 images/member management UI/tree UI+group+temp view) แต่ยังไม่ปิด phase:
  - **IT-011 Slice 2C:** Memories duplicate uploads (2C-3a) ทำแล้ว 2026-12-27 (ADR-0104); ยังเหลือ consent-hold workflow/UI, reference cleanup/orphan retention/bytes, duplicate/audience ต่อ Board/Capsule
  - Member UI ส่วนที่เหลือ (อัปโหลดรูปใหม่ตอนสร้าง, unsaved-changes warning) และ purge scheduler 30 วัน (Ops/IT-019)
  - performance/device/a11y proofs; Motion M1.1–M1.7 ครบแล้ว — M1.7 Outside-branch temporary view polish + canvas reduced-motion audit committed `ca9483b` (ADR-0110)
- **Phase 4 — Memory Boards & Realtime:** ⏳ ยังไม่เริ่ม (IT-013 Boards, IT-014 Realtime, Motion M4) — **จะเริ่มหลังปิด Memories + Motion ตามคำสั่งผู้ใช้ 2026-12-26**
- **Phase 5 — Memories:** 🔄 backend + UI Slices 1–6D + IT-011 2C-3a duplicate uploads + targeted closure smokes ทำแล้ว แต่ยังไม่ปิด:
  - ยังเปิด: full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 `upload_new` browser proof
  - IT-016 security/privacy; IT-017 export; IT-018 privacy request; IT-024 audit expansion
  - Memories/Life Book motion M2/M3 — M2.1 committed `c417252` (ADR-0111); M2.2 committed `e95a24e` (ADR-0112); M2.3 committed `9d9a964` (ADR-0113); M2.4 Like heart bloom หลัง Like/Unlike 200 committed `d373d76` (ADR-0114); เหลือ M2.5–M2.11 และ M3
- **Phase 6 — MVP Release Readiness:** ⏳ ยังไม่เริ่ม (IT-019 Ops jobs, IT-020 QA suites, IT-021 staging/prod deploy + backup/restore drill; production/proof migration deploy; HEIC/iPhone/Android/device proofs; Motion M5)
- **Phase 7 — Should Features:** ⏳ ยังไม่เริ่ม (IT-022 On This Day เว็บ, IT-023 Time Capsule; audit/motion ที่เกี่ยวข้อง); LINE ไม่อยู่ใน scope (ADR-0025/0026)

## งานล่าสุด

- **Motion backlog M2.4 — Like heart bloom after confirmed Like/Unlike (2026-12-27 — committed `d373d76` (code), ADR-0114):**
  - `memory-like-bloom.ts` (+`.test.ts`): `MemoryLikeBloom` + `nextMemoryLikeBloom` (nonce เพิ่มหลัง server 200 เท่านั้น); unit +2
  - `memory-like-chip.tsx`: shared `MemoryLikeChip` (FilterChip + heart SVG + 3 sparks) ใช้ทั้ง `MemoryCard` (list) และ `MemoryLikeControl` (detail); `data-like-bloom`/`data-like-bloom-nonce`/`data-like-state`, keyed inner span ให้ animation replay โดย focus อยู่ที่ปุ่ม
  - `use-memory-like-control.ts`: `bloom` state update หลัง success; `use-memories-explorer.ts`: `likeBloomByMemoryId` map update ต่อ memory หลัง success + clear ตอน filter/reload; error/pending ไม่เปลี่ยน nonce/ไม่เล่น animation
  - `globals.css`: heart beat 420ms (`our-like-heart-beat`) + spark burst 480ms (`our-like-spark-burst`) เฉพาะ liked, heart color ตาม state; reduced motion = animation none + ซ่อน sparks (static)
  - docs: ADR-0114 + motion-requirements (§4/§15.11) + STATUS/PROGRESS/work-plan/roadmap/README/INDEX/implementation-tasks/registry/it-015 spec
  - unit +2 (**289 passed / 47 skipped**, 89 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB (`smoke-motion-like-heart-bloom.mjs`; สร้าง published memory ชั่วคราวและลบทุก case) ผ่าน:
    - desktop list: pending route 350ms → “กำลังบันทึก...”, nonce 0/no active bloom/0 response; PUT 200 → “ถูกใจแล้ว 1”, nonce 1, heart `our-like-heart-beat`, 3 sparks `our-like-spark-burst`, bloom animations 4; DELETE 200 → “ถูกใจ 0”, nonce 2 unliked, heart beat, sparks none; error 503 → alert, nonce ยัง 2, animations 0, pressed/count ไม่เปลี่ยน; overflow 0; axe main 0; no page errors
    - desktop detail: pending “กำลังบันทึก... 0”; PUT 200 → “ถูกใจแล้ว 1”, liked bloom + liker username; DELETE 200 → “ถูกใจ 0”, unliked bloom + “ยังไม่มีใครถูกใจ”; overflow 0; axe main 0; no page errors
    - reduced desktop detail: pressed/count update, nonce 1 liked, heart/spark animation none, spark display none, bloom animations 0; overflow 0; no page errors
    - mobile 390×844 touch list: “ถูกใจแล้ว 1”, nonce 1 liked, heart beat + sparks, overflow 0, axe main 0; screenshot ตรวจแล้ว; no page errors
    - cleanup temp memories ผ่าน API; fixture กลับเหลือ 2 memories เดิม
  - **ยังไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; desktop screenshot; reduced-motion list; unlike failure; filter/reload clearing bloom ใน browser; keyboard focus retention ระหว่าง remount; axe scope `main`
- **Motion backlog M2.3 — AtteeMascot `memoryFound` after successful Memory publish (2026-12-27 — committed `9d9a964` (code), ADR-0113):**
  - Decision: เลือก surface **inline success notice ใน `MemoryLifecycleActions` บน Memory detail หลัง publish 200** (ไม่เลือก cross-route “เปิดความทรงจำที่เพิ่งเผยแพร่”); mascot เป็น decorative `aria-hidden` ใน banner `role="status"` เดิม ไม่บัง/ไม่กลบเนื้อหา; แสดงเฉพาะ publish success, action อื่น/error ไม่แสดง
  - `src/features/memories/utils/memory-found-notice.ts` (+`.test.ts`): `shouldShowMemoryFoundMascot({noticeMessage, noticeAction})` → true เฉพาะ publish + มี notice; unit +2
  - `use-memory-lifecycle-actions.ts`: เพิ่ม `noticeAction`, เคลียร์เมื่อเริ่ม action/confirm/refresh, ตั้งพร้อม `noticeMessage` เมื่อสำเร็จ; `memory-lifecycle-actions.tsx`: banner `role="status"` แสดง `AtteeMascot size="sm" state="memoryFound"` (photo accessory) เฉพาะ publish success + ข้อความเดิม
  - docs: ADR-0113 + motion-requirements (§15.2/§15.11) + STATUS/PROGRESS/work-plan/roadmap/README/INDEX/implementation-tasks/registry
  - unit +2 (**287 passed / 47 skipped**, 88 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB (`smoke-motion-mascot-memory-found.mjs`) ผ่าน:
    - desktop 1280×1000 success (real publish, route หน่วง 350ms): ระหว่าง pending ไม่มี mascot/notice; response 200 → mascot ปรากฏ ~130ms หลัง response, notice “เผยแพร่ความทรงจำแล้ว”, mascot 69×96 อยู่ภายใน notice 918×118, photo accessory มีจริง, `aria-hidden="true"`, 2 running animations; overflow 0; axe main 0; no page errors
    - desktop failure 503: error alert, ไม่มี mascot, ปุ่มเผยแพร่กลับกดได้, overflow 0; no page errors
    - reduced desktop: mascot + notice แสดง, transform none, animations 0, eyes/accessory animation none; overflow 0; no page errors
    - mobile 390×844 touch: notice + mascot 69×96 ภายใน notice 324×118, overflow 0, axe main 0; screenshot ตรวจแล้ว; no page errors
    - cleanup: ลบ draft memory ที่ทดสอบผ่าน API — fixture กลับเหลือ 2 memories เดิม (`ทริปเชียงใหม่` published, `วันเกิดคุณยาย` archived)
  - **ยังไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; desktop screenshot; surface “เปิดความทรงจำที่เพิ่งเผยแพร่”; action ต่อเนื่อง publish→unpublish ใน browser; axe scope `main`
- **Motion backlog M2.2 — AtteeMascot goodbye wave on sign-out (2026-12-27 — committed `e95a24e` (code), ADR-0112):**
  - `src/features/auth/utils/sign-out-goodbye.ts` (+`.test.ts`): `SIGN_OUT_GOODBYE_DURATION_MS = 600`, `getSignOutGoodbyeRemainingMs({startedAt, now, reduceMotion})` (cap 600ms, reduced/invalid → 0, slow logout → 0); unit +3
  - `useSignOut`: request เริ่มทันทีพร้อม animation; state `goodbye` + effect timer ล้างที่ 600ms (timeout fallback); สำเร็จรอเฉพาะ remaining แล้ว `window.location.assign("/")`; ล้มเหลวยกเลิก goodbye/error/คืนปุ่มทันที; reduced motion ไม่แสดง goodbye/ไม่รอ
  - `SignOutButton`: `AtteeMascot` sm idle→goodbye + wave + label, ปุ่ม disabled “กำลังออกจากระบบ...”, wrapper `data-signout-phase` (`idle`/`goodbye`/`pending`); docs ADR-0112 + motion-requirements/STATUS/PROGRESS/work-plan/roadmap/README/INDEX/implementation-tasks/registry
  - unit +3 (**285 passed / 47 skipped**, 87 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB (`smoke-motion-mascot-signout-goodbye.mjs`) ผ่าน:
    - desktop fast mocked 60ms: request เริ่ม 49ms หลัง click, goodbye + wave + label ปรากฏ 59ms, navigate `/` 664ms; ปุ่ม disabled ข้อความถูกต้อง; overflow 0; no page errors
    - desktop slow mocked 1000ms: goodbye ถูกล้างเป็น pending/idle ที่ 664ms ระหว่างรอ (path `/account`), navigate 1063ms (ไม่มี extra 600ms); no page errors
    - desktop failure mocked 503 (120ms): error alert แสดง 279ms, phase/mascot idle, ปุ่มกลับมากดได้, path `/account`; no page errors
    - reduced motion desktop (150ms): ระหว่าง pending เป็น pending/idle ไม่มี goodbye; navigate 202ms; no page errors
    - mobile 390×844 touch + real sign-out: overflow 0; goodbye+wave visible การ์ดกว้าง 316px; real POST sign-out ~3887ms — ที่ ~700ms ระหว่างรอเป็น pending/idle (goodbye ถูกล้าง ≤600ms); navigate 8ms หลัง response (รวม 3895ms); `/account` หลังออกจากระบบ → `/login?next=%2Faccount`; no page errors
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; double-click โดยตรง (ปุ่ม disabled ระหว่าง pending), axe รอบนี้, desktop screenshot
- **Motion backlog M2.1 — Pointer-aware AtteeMascot gaze (2026-12-27 — committed `c417252` (code), ADR-0111):**
  - `src/components/mascot/mascot-pointer-gaze.ts` (+`.test.ts`): `resolveMascotPointerGazeAnchor` (แนวดวงตา 50% x, 160/420 y), `computeMascotPointerGazeOffset` (radial clamp ≤4 SVG units, เต็มที่ 220px, truncate 2 ตำแหน่งไม่ให้เกิน clamp), `isMascotPointerGazePointerType` (`"mouse"` เท่านั้น); unit +4
  - `src/components/mascot/use-mascot-pointer-gaze.ts`: effect เฉพาะ `active && enabled && !reduceMotion`; ฟัง `pointermove`/`pointerdown` (window, passive) + `mouseout` + `blur`; rAF throttle; mouse move ตั้ง `data-mascot-gaze="pointer"` + `--attee-gaze-x/y` บน mascot root; non-mouse/leave/blur/cleanup ล้าง attr/vars/cancel rAF; touch/reduced/offscreen/state อื่นกลับ scripted/static
  - `attee-mascot.tsx`: เรียก `useMascotPointerGaze` เมื่อ `effectiveState === "idle" || effectiveState === "longIdle"`; `globals.css`: `[data-mascot-gaze="pointer"] .attee-eye-gaze { animation: none; transform: translate(var(--attee-gaze-x, 0px), var(--attee-gaze-y, 0px)); }` ใน motion-safe block; `attee-mascot.test.ts` +1 wiring test; no API/schema/dependency ใหม่
  - unit +5 (**282 passed / 47 skipped**, 86 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB (`smoke-motion-mascot-pointer-gaze.mjs`, member edit page) ผ่าน:
    - desktop 1280×1000: initial `att-e-gaze` running; mouse ใกล้ → `data-mascot-gaze="pointer"`, animation none, offset `tx=-2.72/ty=1.27`; ไกล → `tx=-3.94/ty=0.66` magnitude 3.995 ≤4; ฝั่งตรงข้าม → `tx=1.51/ty=0.01`; mouseout กลับ `att-e-gaze` running; pointer mode + scroll offscreen → active false/attr cleared/`att-e-gaze` paused; scroll กลับ → running; touch pointermove → scripted; longIdle (20s, zzz visible) ยัง track pointer (`tx=-2.18,ty=1.09` → `1.51,-1`) แล้ว touch → scripted; overflow 0; no page errors
    - mobile 390×844 touch: tap + touch pointermove → ไม่มี pointer gaze/CSS vars, ยัง `att-e-gaze`; overflow 0; no page errors
    - reduced desktop: หลังขยับ mouse → ไม่มี attr/vars, `animationName: none`, transform none, running animations 0; overflow 0; no page errors
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate proof; pen/stylus browser, tab hidden ระหว่าง pointer mode (ใช้ offscreen แทน), mascot idle หลายตัวพร้อมกัน, state เปลี่ยนระหว่าง pointer mode
- **Motion backlog M1.7 — Outside-branch temporary view polish + Family Tree canvas reduced-motion audit (2026-12-27 — committed `ca9483b` (code), ADR-0110):**
  - `tree-temporary-view-motion.ts` (+`.test.ts`): `buildTreeTemporaryViewMotion` (enter fade/slide/scale 220ms, exit fade/slide 180ms, reduced static duration 0) + `buildTreeBoardReturnMotion` (canvas fade กลับ 220ms, reduced instant); constants ใน `tree-display.ts`
  - `TreeTemporaryMemberView`: paper-sheet visual polish (`.our-tree-temp-panel` soft gold glow + `.our-tree-temp-sheet` gradient/inset border), ปุ่มย้อนกลับมีไอคอน+mobile 48px, header flex-wrap ปุ่มขวาบนบน desktop, CTA โปรไฟล์เต็มความกว้าง, `scroll-mt` กัน sticky header; ส่ง `exit` ให้ `AnimatePresence`
  - `TreeWorkspace`: `temporaryViewClosing` + `motion.div` board wrapper (`data-tree-board-stage`) ซ่อน board ระหว่าง temp exit แล้ว fade กลับ; canvas ยัง mount ต่อเนื่อง → viewport/zoom/fold/selected คงเดิม; focus เข้า temp view / กลับ `#tree-search`
  - **Canvas reduced audit:** `useTreeCardMotion` ไม่ส่ง tilt style/handler เมื่อ reduced; ตรวจ motion อื่นบน canvas (layout morph, fold, camera, edge draw/ghost, zoom reveal, deal/deck, selected ring, ambient leaves, controls/hint/search/detail) static/instant ครบ; no dependency/schema/API ใหม่
  - unit +3 (**277 passed / 47 skipped**, 85 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB (`smoke-motion-tree-temp-view.mjs`, axe scoped `main`) ผ่าน:
    - desktop 1280×1000: fold (`ซ่อน 7 คน`, 2 nodes) + zoom 120% → temp open 12 frames enter, ปุ่มกลับ 140×48 ขวาบน, profile CTA ≥48, focus `#tree-temporary-view`, axe 0/overflow 0; close 19 frames exit + board fade → focus `#tree-search`, state (viewport style/zoom 120%/selected/nodes 2/fold chip/label) เท่าเดิมทุกค่า; axe 0/overflow 0; no page errors
    - mobile 390×844 touch: enter 15 frames, section top 143 ใต้ sticky header 65, overflow 0, axe 0; close 27 frames exit+board fade, state คงเดิม; 320×700 temp open overflow 0; no page errors
    - reduced desktop: leaf animation none, card transform none/0 animations, selected ring none, details opacity 1/transform none, running animations 0, stage motion attrs false; temp open/close static (opacity 1/transform none, 1 unique frame), board opacity 1; state คงเดิม; axe 0/overflow 0; no page errors
    - reduced mobile: static open/close, board opacity 1, state คงเดิม, overflow 0, axe 0; no page errors
  - **ยังไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/video trace, manual screen reader/keyboard traversal; reduced mobile ไม่ได้เก็บ frame trace; edge flow เปิด temp แล้วกด “ดูในผัง” / เปิดซ้ำระหว่าง exit; axe scope `main` (pre-existing account link `label-content-name-mismatch` ใน app shell)
- **Motion backlog M1.6 — Shared-element Card-to-Book (2026-12-27 — committed `d7769ca` (code), ADR-0109):**
  - Decision note: เลือก **CSS/Motion FLIP + stored source rect + fallback** (ไม่ใช้ View Transitions API) — เก็บ rect การ์ดในผังแบบ one-shot (sessionStorage TTL 30s) เมื่อกด “เปิดโปรไฟล์และ Life Book” แบบ plain left click แล้ว profile header card ทำ inverse FLIP translate/scale → settle 360ms; deep link/refresh/back-forward/ไม่มี rect/reduced motion = static; modifier/middle click ไม่จับ rect
  - `src/features/members/utils/card-to-book-intent.ts` (+`.test.ts`): `storeTreeCardToBookIntent`/`captureTreeCardToBookIntent`/`consumeTreeCardToBookIntent`/`buildCardToBookStartStyle`/`handleTreeCardProfileLinkClick` + constants (`CARD_TO_BOOK_DURATION_MS=360`, `CARD_TO_BOOK_INTENT_TTL_MS=30s`); capture หา `.react-flow__node[data-id="..."] .our-tree-card` และ clamp center เข้า viewport เมื่อการ์ดเลื่อนพ้นจอ; consume แบบ one-shot + TTL; click guard รับเฉพาะ plain left click แท็บเดิม
  - `src/features/members/hooks/use-card-to-book-flight.ts` + `src/features/members/components/member-profile-shared-card.tsx`: consume intent ใน layout effect, วัด target rect, state `initial` (inline transform, ยังไม่ใส่ transition) → 2 rAF → `settling` (class `our-card-to-book-flight` + identity style) → clear ที่ `transitionend` transform หรือ timeout 440ms; `MemberProfileOverview` ครอบ `MemberProfileHeaderCard`; `ButtonLink` รับ `MouseEvent` onClick; `TreeMemberDetail` แนบ handler; CSS `.our-card-to-book-flight` 360ms + reduced-motion none
  - unit +4 (**274 passed / 47 skipped**, 84 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smokes production build + dev DB ผ่าน:
    - desktop 1280×1000 (`smoke-motion-card-to-book.mjs`): source card 109×143 → profile target 470×158, `transitionstart transform` 1 ครั้ง duration `0.36s`, start matrix `matrix(0.24, 0, 0, 0.94, -166.08, -396.69)`, `transitionend` elapsed 360ms, หลังจบไม่มี attr/class/intent, profile main axe 0 + overflow 0; refresh/forward fallback 0 flight events; reduced motion consume intent 0 events; no page errors
    - mobile 390×844 touch (`smoke-motion-card-to-book-mobile.mjs`): card 127×165 → target 358×158, `transitionstart transform` 1 ครั้ง duration `0.36s`, start matrix `matrix(0.37, 0, 0, 1.09, -72.53, -485.65)`, หลังจบไม่มี attr/class/intent, overflow 0, profile main axe 0; no page errors
  - หมายเหตุ: full-page axe ที่ profile ยังพบ `label-content-name-mismatch` เดิมที่ account link ใน app shell (`aria-label` username ไม่ตรง visible text) — นอก scope M1.6; smoke จึง scope axe ที่ `main`
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, mobile reduced motion, modifier/middle-click/new-tab โดยตรง, bfcache back-forward โดยเฉพาะ (ทดสอบ full reload forward), Life Book cover shared element, real-device frame rate
- **Motion backlog M1.5 — Growing Roots + card deal + expand branch line growth (2026-12-27 — committed `037b1d4` (code), ADR-0108):**
  - Member arrival marker (`recordTreeMemberArrival` จาก member creation UI หลัง server สำเร็จ) + edge arrival intent ของ initial relationships; `resolveMemberArrivalFolds` ขยาย folded branch ที่ซ่อนสมาชิกใหม่และ consume marker; `buildTreeMemberDealPlan` คำนวณ deck ใต้ bounds ผัง + stagger ตามรุ่น/พี่น้อง (`lead 160ms + 70ms/รุ่น + 28ms/ลำดับ`); `useTreeMemberArrivalMotion` + `TreeCardDeck` (ViewportPortal) + CSS deal card; `TreeCanvas` ready gate หลัง initial viewport, `data-tree-deal`
  - Expand branch line growth: `computeTreeFoldEdgeGrowthEdgeIds` + `useTreeEdgeArrival` fold-motion growth ใช้ draw overlay เดิม (ADR-0107) กับ edge ที่ถูกเปิด; reduced motion ไม่มี motion/class/deck
  - unit +6 (**270 passed / 47 skipped**, 83 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB ผ่าน (desktop: สร้างสมาชิกผ่าน UI + initial relationship → soft nav กลับผัง: deck แสดง, การ์ด deal จาก deck `(699,478)` → final `(48,340)` ด้วย delay 0.16s/duration 0.36s, การ์ด opacity 0→1, edge ใหม่ draw 1 เส้น dashoffset `1px→0`, events animationstart/transitionstart/stage attrs ครบ, markers ถูกล้าง, nodes 10/edges 10; fold expand: 8 draw paths + 7 fold-enter; reduced expand/member arrival static ไม่มี deck/draw/animation; no page errors; cleanup fixture แล้ว)
  - regression smokes: fold desktop + M1.3 camera + M1.4 edge smokes ผ่านบน build เดียวกัน
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, mobile/axe รอบนี้, หลายสมาชิกใหม่/stagger ข้ามรุ่นผ่าน UI (unit test ครอบคลุม), สมาชิกใหม่ไม่มีความสัมพันธ์/อยู่นอกสาขา, deep-generation auto-expand ผ่าน browser (unit test ครอบคลุม), ซ้อนทับ fold/root/group, back/forward
- **Motion backlog M1.4 — Edge draw/fade (2026-12-27 — committed `688a8a7` (code) + `cad8112` (docs, ADR-0107)):**
  - Cross-route arrival intent: `recordTreeEdgeArrival` บันทึก added/removed relationship ids + treeRevision จาก relationship manager (create/restore = added, delete = removed) หลัง server สำเร็จ; tree consume ครั้งเดียวแล้วล้าง; snapshot edge geometry (id/tone/segments/relationshipIds) เก็บแยก Family/scope ใน sessionStorage
  - `computeTreeEdgeArrivalMotion` จำกัดเฉพาะ edge ที่เกี่ยวกับ added/removed ids (ไม่ replay ทั้งผัง); `useTreeEdgeArrival` จัดการ layout-effect consume/snapshot + timeout; `TreeRelationshipEdge` วาด overlay stroke-dashoffset 360ms เฉพาะ edge ใหม่/เปลี่ยน; `TreeEdgeGhosts` (ViewportPortal snapshot) fade ghost opacity 280ms เฉพาะ edge ที่ลบ; `buildTreeFlowModel` เติม `relationshipIds` ทุก edge (partner/parent branch/stem รวม parent partner relationships)
  - reduced motion: consume intent + snapshot แต่ไม่มี draw/ghost/arrival flag; ถ้าไม่มี snapshot (เข้า tree ครั้งแรก) ยัง draw added edges ได้แต่ข้าม fade ghost (fallback)
  - unit +5 (**264 passed / 47 skipped**, 82 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB ผ่าน (desktop: create partner ผ่าน UI → draw 20 frames/20 distinct dashoffset `1→0`/เฉพาะ edge ใหม่/base ซ่อนระหว่างวาด; delete ผ่าน UI → ghost 13 frames/13 opacity `1→0`/เฉพาะ edge เดิม/edge count 10→9; reduced restore → ไม่มี motion, edge นิ่ง opacity 1; intent ถูกล้างทุกครั้ง; cleanup fixture แล้ว; no page errors)
  - regression smokes: fold desktop + M1.3 camera smoke ผ่านบน build เดียวกัน
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, mobile/axe รอบนี้, edit subtype animation, multi-edge UI, cross-route deletion โดยไม่มี snapshot, browser back/forward; ghost ใช้ geometry จาก snapshot เดิมระหว่างการ์ด re-layout
- **Motion backlog M1.3 — Camera animation root/group + fitView (2026-12-27 — committed `8610d57` (code) + `226a395` (docs, ADR-0106)):**
  - Decision note: คง React Flow canvas เดียวข้าม `?group=`/`treeRevision` + animated viewport (ไม่ใช้ View Transitions API; เก็บไปพิจารณาที่ M1.6); server data เดิม (`router.push`/`router.refresh`) เป็น authoritative
  - เอา remount key ออกจาก `FamilyTreeExperience`; `useTreeIdentityReset` reset state/โหลด fold storage ตาม scope; `useTreeCameraMotion` + `resolveTreeFitViewport` เปลี่ยน group → stored viewport ของ scope นั้นหรือ fit/readable root, เปลี่ยน root → camera flight fit/readable root ใหม่; บันทึก viewport ต่อ scope; ปิด `onlyRenderVisibleElements` ระหว่าง camera motion กันการ์ดร่วมหลุด DOM
  - shared cards เคลื่อนต่อเนื่องด้วย CSS transform 280ms; ปุ่ม fit/go-to-root เดินต่อเนื่อง; reduced motion jump ทันที (duration 0, transition `1e-05s`); initial load ยัง restore แบบ instant
  - unit +4 (**259 passed / 47 skipped**, 81 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB ผ่าน:
    - desktop: family→group (15 distinct viewports, shared card 16 transforms, same canvas), กลับ family ตาม stored viewport `{0.7,60,90}`, seed group stored `{0.82,150,40}` ตรง, fold restore (`ซ่อน 7 คน` + viewport เดิม), fit 18 / go-to-root 17 viewport frames, root save PUT 200 (camera 14 viewports + shared 14 transforms + root ใหม่ + restore fixture ผ่าน), reduced motion 2 distinct viewports jump 58ms/no camera flag; no page errors
    - mobile 390×844 touch: family→group 15 distinct viewports/shared 18 transforms, overflow 0 + axe 0; reduced กลับ family jump, overflow 0 + axe 0; no page errors
  - regression smokes: fold desktop+mobile smokes ผ่านบน build เดียวกัน
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom; rapid switch ระหว่าง animation, browser back/forward, group switch ขณะ list view, nested fold + camera; initial load ไม่มี entrance camera flight
- **Motion backlog M1.2 — Fold exit/enter morph (2026-12-27 — committed `7813de5` (code) + `dd35f3e` (docs, ADR-0105)):**
  - ตอนพับ: การ์ดลูกหลานที่ถูกซ่อนกลายเป็น ghost ชั่วคราว เคลื่อนกลับ anchor ของกิ่ง + inner card scale/fade 280ms ก่อน unmount; badge `ซ่อน N คน` / fitView อัปเดตทันที
  - ตอนขยาย: การ์ดที่เปิดใหม่ mount ที่ anchor/nearest visible parent แล้ว glide ไปตำแหน่ง layout พร้อม stagger ตามรุ่น (`70ms`/รุ่น + `28ms`/ลำดับพี่น้อง); reduced motion ซ่อน/แสดงทันที
  - `buildCollapseFoldMotion`/`buildExpandFoldMotion` + `useTreeFoldMotion` + CSS fold-exit/enter; ปิด `onlyRenderVisibleElements` ชั่วคราวระหว่าง fold motion กัน React Flow cull การ์ดที่ย้ายออกนอก viewport ก่อน fitView (แก้บั๊กการ์ด delay สูงกระโดด)
  - unit +3 (**255 passed / 47 skipped**, 80 passed / 14 skipped files), `format:check`/`lint` (0 warnings)/`typecheck`/`build` ผ่าน; targeted browser smoke production build + dev DB ผ่าน (desktop: 9→2→9, ghost 7 ใบ 17 transforms, entering 7 ใบ 16–17 transforms + delays 0–168ms, reduced static; mobile 390: 5→2→9 rendered, overflow 0, axe 0 ทั้ง 3 สถานะ); no page errors
  - **ยังไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom; browser smoke ครอบคลุม root branch (nested branch + focus expansion anchor มี unit test)
- **IT-011 Slice 2C-3a + Memories closure:** committed `f7c72f3` (code) + `45277ca` (docs, ADR-0104), pushed `main` — duplicate detection/choice สำหรับ memory draft image uploads (Family library + same-memory; exact SHA-256; UI duplicate prompt/cancel/upload_new), generalized replay guards, state-continuity fix กัน `router.refresh()` remount ทำ upload state หาย; unit +4 (252 passed), targeted integration 4/4, targeted browser/closure smokes ผ่าน; ยังเปิด full suites/device, video upload/player, persistent real-R2 `upload_new` browser proof
- **Docs reconciliation:** committed `e73d840`, pushed `main` — เอกสารชุดสถานะ/แผน/INDEX/README/implementation inventory/specs ตรงกันแล้ว
- **Motion backlog M1.1 — Family Tree layout interpolation / relayout morph:** committed `d8d2693` (code) + `eb2285d` (docs, ADR-0103); pushed `main`

## ลำดับถัดไป (ตามคำสั่งผู้ใช้ 2026-12-26)

1. **ปิด Motion ก่อนไป Boards:** เริ่ม **M2.5 Verified checkmark rollout** (memory draft save, scene upload/add, member profile save) (M2.4 Like heart bloom committed `d373d76`, ADR-0114; M2.3 committed `9d9a964`, ADR-0113; M2.2 committed `e95a24e`, ADR-0112; M2.1 committed `c417252`, ADR-0111; M1.1–M1.7 ครบแล้ว) → M2.6–M2.11 → Memories/Life Book M3 (Fan Spread/Pull-out, Page Curl/Cover Closing, Living Stories ambient, Life Comes Alive); M5 token/QA ส่วนที่ทำได้ก่อน — รายละเอียดใน [work-plan](work-plan.md)
2. **จึงเริ่ม Boards:** IT-013 Board core/UI + Motion M4 → IT-014 Realtime + capacity proof
3. **งานค้างอื่นที่ติดตามต่อ (ไม่ตกหล่น):** IT-011 Slice 2C consent hold/cleanup, Foundation management UI (account/admin/family/groups/roles/capability/quota/audit), IT-016 security, IT-017 export, IT-018 privacy flow, IT-024 audit, Phase 6 Ops/QA/deploy/restore drill/production-proof migrations/HEIC-device proof, Phase 7 On This Day/Time Capsule — รายละเอียดใน [work-plan](work-plan.md)

## ต้องตัดสินใจ/รอปัจจัยภายนอก

- **IT-011 Slice 2C:** consent-hold flow/approver, cleanup/orphan retention/cadence/owner, audience rules
- **Ops20/D1–D4:** GB/system storage cap, cleanup scheduler, alert/observability, key custody, backup/restore drill, staging/production env
- **Motion decision gate:** M1.3 resolved ใน ADR-0106 (คง canvas + animated viewport, ไม่ใช้ View Transitions); M1.6 resolved ใน ADR-0109 (CSS/Motion FLIP + stored source rect + fallback, ไม่ใช้ View Transitions API) — ไม่เหลือ decision gate ของ Motion M1 (M1.1–M1.7 ครบ; M1.7 committed `ca9483b`); birthday trigger ยังเป็น product decision (OPEN-04)
- **Device/proof inputs:** เครื่อง iPhone/Android, ไฟล์ HEIC จริง, production/proof migration deploy (ต้องมี env/สิทธิ์/อนุมัติ)
- รายละเอียดคำถามที่ยังเปิด: [open-questions.md](open-questions.md)

## กติกาที่ใช้ทำงานต่อ

- ทำเป็น increment เล็ก, แยกไฟล์ตาม [coding-conventions](coding-conventions.md), ห้าม `/preview/**` ใหม่, Server Components First, `'use client'` เฉพาะ leaf ที่จำเป็น
- ตรวจเบา ๆ ตามกฎ 2026-12-25 (`format:check`, `lint`, `typecheck`, `test`, `build` + targeted smoke); ไม่รัน full e2e/integration/axe ทุก increment เว้นจำเป็น/ผู้ใช้สั่ง; ห้ามอ้างว่าผ่านสิ่งที่ไม่ได้รัน
- **หยุดให้ผู้ใช้ตรวจ/อนุมัติก่อน `git commit`/`git push` ทุกครั้ง (รวมเอกสาร)** และก่อนเริ่ม increment ถัดไป; commit แยกตาม topic
- อัปเดต `PROGRESS`/`STATUS`/`work-plan`/registry/ADR ที่เกี่ยวข้องทุกครั้ง; ห้ามติ๊กผ่านถ้าไม่มีหลักฐาน; รายละเอียดหลักฐานอยู่ใน ADRs/specs/proof log
