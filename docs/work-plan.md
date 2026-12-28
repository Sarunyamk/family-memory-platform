# แผนงานรวมที่เหลือ — Our Roots

อัปเดต: 2026-12-28 — แผนกลางฉบับปัจจุบันสำหรับงานที่ยังเหลือทั้งหมด; ใช้คู่กับ [STATUS](STATUS.md), [PROGRESS](PROGRESS.md), [roadmap](roadmap.md), [requirements](requirements.md), [motion-requirements](motion-requirements.md) §15, [boards](boards.md), [board-acceptance](board-acceptance.md), [board-realtime-contract-draft](board-realtime-contract-draft.md) และ [open-questions](open-questions.md)

## หลักการ

- **ลำดับที่ผู้ใช้อนุมัติ 2026-12-26:** ① เคลียร์เอกสารให้ตรงกัน → ② ปิด Memories + Motion ที่ค้าง → ③ จึงเริ่ม Boards → งานที่เหลือทั้งหมดยังถูกติดตามในไฟล์นี้ ไม่ตกหล่น
- **หนึ่ง increment = หนึ่ง topic:** ทำเป็น slice เล็ก (types/constants → server/API → utils/hooks → components → route → tests → ADR/เอกสาร), รัน checks เบา (`format:check`, `lint`, `typecheck`, `test`, `build` + targeted smoke ที่จำเป็น), หยุดให้ผู้ใช้ตรวจ/อนุมัติก่อน commit/push และก่อนเริ่ม increment ถัดไป
- **ไม่เพิ่ม dependency/บริการเสียเงินโดยไม่คุย;** ไม่ลดสิทธิ์/privacy/consent/quota/retention; migration ต้อง apply dev → proof/staging → production ตามลำดับและมีผู้อนุมัติ
- **ไม่ถือว่าผ่าน** full e2e/integration/axe/device/performance/production gates จนกว่าจะมีหลักฐานรันจริง; targeted smoke ไม่แทน acceptance เต็ม

## ลำดับงาน (Pre-Board Gate → Boards → Release)

### ขั้น 0 — Docs Reconciliation (ทำก่อน; งานล่าสุด)

- ปรับ [STATUS](STATUS.md), [PROGRESS](PROGRESS.md), [roadmap](roadmap.md), [work-plan](work-plan.md) (ไฟล์นี้), [INDEX](INDEX.md), [README](../README.md), [implementation-tasks-draft](implementation-tasks-draft.md), [open-questions](open-questions.md) และเอกสารอ้างอิงให้สถานะตรงกัน
- ทำเครื่องหมายเอกสารข้อกำหนด/ประวัติให้ชัดเจนว่าไม่ใช่สถานะงานปัจจุบัน; แก้ข้อความขัดกัน เช่น นโยบาย backup (ADR-0045 แทน 5 weekly เดิม), สถานะ “ยังไม่เริ่ม/no scaffold/Planned” ที่ค้างอยู่ในเอกสารเก่า
- ตรวจ links/format; commit แยก topic (`docs: reconcile project status, roadmap and plan`)

### ขั้น 1 — ปิด Memories + Motion ก่อนไป Boards

#### 1A. Memories closure (IT-015)

รายการที่ยังค้าง/ต้องปิดก่อนถือว่า Memories เสร็จในขอบเขต implementation + targeted verification:

- **Verification closure (2026-12-27 — targeted closure ผ่าน):** list/detail desktop+mobile axe 0/overflow 0; temp draft picker add/reorder/delete, player forward/backward, per-scene axe 0, mobile axe/overflow 0; conflict refresh+axe 0; self-untag/consent/blocked retag; scene text save/restore; player reduced motion; edge API 401/404; duplicate uploads real R2 use_existing/cancel + mocked upload_new UI; integration media-duplicate 4/4 — ยังเปิดเฉพาะ full e2e/integration/axe/device/perf, video upload/player transition, persistent real-R2 upload_new, Firefox/Safari/200% zoom/HEIC (Phase 6)
- **IT-011 2C-3a — Duplicate/audience สำหรับ Memories uploads (DONE 2026-12-27, ADR-0104, committed `f7c72f3` + `45277ca`):** memory draft image (`memory_cover`/`memory_scene_image`) exact-byte duplicate detection/choice กับ Family library + same-memory draft; UI duplicate prompt/cancel/upload_new ใน `MemorySceneManager`; replay guards/authorizeContext; state-continuity fix สำหรับ router.refresh remount; unit +4, integration 4/4, browser smokes ผ่าน
- **คงสถานะเปิดของหลักฐานเต็ม:** full e2e/integration/axe/device/Firefox/Safari/200% zoom/perf ยังเป็น Phase 6 (IT-020) — ไม่อ้างผ่านก่อนรันจริง
- งาน motion ที่เกี่ยวกับ Memories อยู่ใน 1B ด้านล่าง

#### 1B. Motion backlog §15 (ปิดก่อน Boards)

- **M1 Family Tree — ครบแล้ว (M1.1–M1.7):** M1.1 layout interpolation/relayout morph (ADR-0103, `d8d2693`); M1.2 fold exit/enter morph (ADR-0105, committed `7813de5`); M1.3 camera animation root/group + fitView (ADR-0106, committed `8610d57` — คง React Flow canvas ข้าม group/root + animated viewport/stored viewport/fold restore, reduced jump; ไม่ใช้ View Transitions API); M1.4 edge draw/fade (ADR-0107, committed `688a8a7`); M1.5 Growing Roots + card deal + expand line growth (ADR-0108, committed `037b1d4` — member arrival marker + deck deal 360ms/stagger ตามรุ่น + branch draw + fold expand line growth, reduced static, smoke ผ่าน); M1.6 Shared-element Card-to-Book (ADR-0109, committed `d7769ca` — ตัดสินใจใช้ CSS/Motion FLIP + stored source rect + fallback ไม่ใช้ View Transitions API; tree card → profile header FLIP 360ms; fallback/deep-link/back-forward/reduced static; smoke desktop+mobile ผ่าน); M1.7 Outside-branch temporary view polish + canvas reduced-motion audit (ADR-0110, committed `ca9483b` — paper-sheet polish, enter/exit flex, board fade กลับ, `scroll-mt`, canvas reduced audit/fix, smoke desktop+mobile+320+reduced ผ่าน, viewport/zoom/fold/selected คงเดิม)
- **M1–M2 — ที่เหลือ:** ไม่มี — M2.11 Mascot peek on Memory empty states committed `1bf0088` (ADR-0121); M3.1 Fan Spread / Pull-out photo committed `53efa35` (ADR-0122); M3.2 Life Book reader page curl & cover closing committed `fbd6b67` (ADR-0123); M3.3 Living Stories reader ambient & scroll committed `634bf69` (ADR-0124); M3.4 Life Comes Alive committed `41e2c97` (ADR-0125); M5.1 token adoption committed `6015863` (ADR-0126); M5.2 Feedback & repeat-direction QA audit committed `5dc3490` 2026-12-28 (ADR-0127); พร้อมเริ่ม **Boards IT-013/014 + Motion M4** (M2.10 Seasonal & time-based mascot variants committed `5327535`, ADR-0120; M2.9 Memory detail scroll reveal committed `a9b6fd3`, ADR-0119; M2.8 Scene player closing card committed `5a8a2a1`, ADR-0118; M2.7 Notice enter/leave micro-motion committed `a19899f`, ADR-0117; M2.6 committed `569eaf3`, ADR-0116)
- **M2 Mascot & micro-delight (M2.1–M2.11):** M2.1 Pointer-aware mascot gaze (ADR-0111, committed `c417252` — anchor แนวดวงตา + radial clamp ≤4 SVG units, mouse pointer เท่านั้น, CSS vars + `data-mascot-gaze="pointer"`, กลับ scripted เมื่อ touch/leave/offscreen/reduced; unit +5, smoke desktop idle+longIdle/mobile touch/reduced ผ่าน); M2.2 Mascot goodbye wave on sign-out (ADR-0112, committed `e95a24e` — AtteeMascot idle→goodbye+wave, cap 600ms + timeout fallback, request เริ่มทันที, reduced/slow/failure reset, `data-signout-phase`; unit +3, smoke desktop fast/slow/failure/reduced + mobile real บน `/account` ผ่าน); M2.3 Mascot `memoryFound` after successful publish (ADR-0113, committed `9d9a964` — inline success notice ใน `MemoryLifecycleActions` หลัง publish 200, `shouldShowMemoryFoundMascot` gating, photo accessory, aria-hidden; unit +2, smoke desktop success/failure/reduced + mobile ผ่าน); M2.4 Like heart bloom after confirmed Like/Unlike (ADR-0114, committed `d373d76` — `nextMemoryLikeBloom` nonce หลัง 200, shared `MemoryLikeChip` heart beat + 3 spark burst เฉพาะ liked, reduced static, list+detail; unit +2, smoke list/detail/reduced/mobile ผ่าน); M2.5 Verified checkmark rollout (ADR-0115, committed `26e224f` — shared `VerifiedNotice` จาก `TreeSavedNotice` ใช้ memory draft save, scene saved/upload-add, member profile save + image manager notice; reduced static; unit +2, smoke draft/scene/profile/reduced/mobile ผ่าน); M2.6 MediaImage load-in settle (ADR-0116, committed `569eaf3` — fallback ใต้ signed image + `.our-media-image` opacity 0/scale .985 → settled transition 420ms, no blur, reduced static, layout คงเดิม; unit +2, smoke Members/Tree/Memories/reduced/mobile ผ่าน); M2.7 Notice enter/leave micro-motion (ADR-0117, 2026-12-27, committed `a19899f` — CSS `.our-notice-reveal` + `our-notice-in` 220ms motion-safe, reduced static, no JS/aria-live delay, ใช้กับ VerifiedNotice + notice เดิม Memories/Members/Tree/Auth/Media; unit +2, smoke alert/status/reduced/mobile ผ่าน); M2.8 Scene player closing card (ADR-0118, 2026-12-27, committed `5a8a2a1` — closing card “จบความทรงจำ” + “ขอบคุณที่อ่านจนจบ” บนฉากสุดท้าย, CSS fade/rise 300ms motion-safe, reduced static, ปุ่มกลับรายการ + Like shared state ผ่าน `MemoryLikeProvider`/`MemoryLikeContext`, error แยก section/closing, archived read-only, draft-only ไม่มี Like; unit +2, smoke desktop sync/error/reduced/mobile/draft ผ่าน); M2.9 Memory detail scroll reveal (ADR-0119, 2026-12-27, committed `a9b6fd3` — `ScrollReveal` เฉพาะ read-only header+badges/`MemoryScenePlayer`/scene list+EmptyState แบบ once, lifecycle/form/scene manager/tag/like unwrapped/static, `data-scroll-reveal="true"` + CSS reduced override static ตั้งแต่ paint แรกกัน SSR flash; unit +2, smoke desktop scroll+once/reduced/mobile/draft ผ่าน); M2.10 Seasonal & time-based mascot variants (ADR-0120, 2026-12-27, committed `5327535` — `resolveMascotOccasion` local-time windows ปีใหม่/สงกรานต์/ลอยกระทง 2025–2030/กลางคืน 22:00–05:00, festival > night, `useMascotOccasion` null SSR→after mount+60s/visibility, static inline SVG overlay + `data-mascot-occasion`, night pajama palette; no external assets/animations; unit +3, smoke mocked time new_year/songkran/loy_krathong/night/neutral/reduced ผ่าน); M2.11 Mascot peek on Memory empty states (ADR-0121, 2026-12-27, committed `1bf0088` — `MemoryMascotPeek` `.our-mascot-peek` peek-up 420ms motion-safe + reduced static ใน Memories list empty + detail scenes empty, `state="empty"`, ไม่ซ้ำ M2.3/M2.8; unit +2, smoke list desktop/reduced/mobile + detail empty ผ่าน) — M2.1–M2.11 ครบแล้ว; success effect หลัง server ยืนยัน
- **M3 Memories/Life Book physical & scroll:** M3.1 Fan Spread / Pull-out photo (ADR-0122, 2026-12-27, committed `53efa35` — `MemorySceneAlbumFan` + `buildSceneFanStyle`, open/close button, card buttons click/tap/Enter + aria-pressed, pull-out caption, list เดิมยังอยู่, CSS-only/reduced static; unit +4, smoke desktop/reduced/mobile ผ่าน); M3.2 Life Book reader page curl & cover closing (ADR-0123, 2026-12-27, committed `fbd6b67` — `MemberLifeBookReader` ใน Member profile Life Book, open/close cover 3D rotateY, page curl next/prev + shadow 460ms, `aria-expanded` Button passthrough, status counter, link Memory detail, list เดิม fallback, reduced instant; unit +4, smoke desktop/reduced/mobile ผ่าน); M3.3 Living Stories ambient/scroll (ADR-0124, 2026-12-27, committed `634bf69` — `MemoryStoryAmbientScroll` ใน published/archived Memory detail (`!isDraftOnly`): fixed ambient layer + 6 motes drift + 2 scroll parallax layers + fixed progress bar, reduced static/override SSR inline, draft-only/form ไม่มี ambient; unit +2, smoke desktop/reduced/mobile/draft/archived ผ่าน); M3.4 Life Comes Alive (ADR-0125, 2026-12-27, committed `41e2c97` — CTA “เปิด Life Book” บน profile header card เฉพาะสมาชิกที่มี memories (`hasLifeBook`), context `requestLifeBookOpen`/`registerLifeBookOpen` (reader ลงทะเบียน `openBook` stable), fixed overlay `.our-book-handoff` morph translate+scale ตาม live cover rect 420ms + smooth scroll settle (max 900ms) → `openBook()` + focus toggle; `focus-scroll` เมื่อเปิดอยู่แล้ว, `open-scroll` instant/smooth เมื่อ reduced/ไม่มี rect; empty Life Book ไม่มี CTA; `book-handoff.ts` pure helpers; unit +6, smoke desktop/reduced/empty/mobile + regression M1.6/M3.2 ผ่าน) — M1–M3 ครบแล้ว
- **M5 token/QA ที่ทำได้ก่อน Boards:** M5.1 token adoption (ADR-0126, 2026-12-27, committed `6015863` — เปลี่ยน runtime component/hook ที่ใช้ `MOTION_DURATIONS`/`MOTION_SPRINGS` + literal durations เป็น `MOTION_LEVELS`/`MOTION_MOODS`: PageTransition neutral, ScrollReveal signature, MemberProfileBookExperience calm/neutral/signature, VerifiedNotice playful, BranchingRootsLogo signature/micro/playful, NavActiveIndicator/TreeViewSwitch calm, tree inline neutral, useTreeCardMotion playful/calm/neutral; legacy tokens เป็น deprecated ไม่มี runtime import; unit +2 (322 passed), smoke home/profile/tree/reduced + regression ผ่าน); M5.2 Feedback & repeat-direction QA audit (ADR-0127, 2026-12-28, committed `5dc3490` — matrix + `FilterChip` disabled/aria-busy + `MemoryLikeChip` pending disabled/busy/opacity + `pendingRef`/`likePendingRef` sync guards + fan `aria-expanded`; unit +3 (325 passed), smoke desktop/reduced/mobile + focused error ผ่าน) — DoD §15.9 ข้อ 1–2 ปิดแล้ว; device performance (LCP/CLS/INP/30fps), Firefox/Safari/200% zoom/device จริง, visual review/video trace และ user approval เป็นหลักฐานที่ยังเปิดจนถึง Phase 6
- **M4 Boards motion:** เริ่มพร้อม Boards (ขั้น 2) — drag/rotate/release spring, Card Shuffle, Like heart บนบอร์ด, event mood triggers
- **หมายเหตุ:** `birthday` trigger ยังรอ Member เก็บวัน/เดือนเกิด (ปัจจุบันเก็บเฉพาะปี พ.ศ.) — ต้องตัดสินใจ product ก่อนผูก; `timeCapsule`/On This Day trigger รอ Phase 7

### ขั้น 2 — Boards IT-013/014 + M4 (เริ่มหลัง Pre-Board Gate)

- **IT-013A:** Board schema/migration + core metadata/theme/sheet-layout/archive/unarchive/delete API + quota/audit/idempotency + ADR assumptions
- **IT-013B:** Board objects 5 ชนิด (image/text/sticky/member_tag/sticker) + transform/bounds/lock/layer/crop/replace-media + reactions Like/Dislike (ยกเว้น sticker) + MediaReference/audience/state rules + tests
- **IT-013C:** `/families/[familyId]/boards` real UI space + create/theme/archive/delete states + nav links + media selection context
- **IT-013D:** Board editor/objects UI มือถือ-first + keyboard/screen-reader alternatives + save/conflict/cancel + **Motion M4 แรก** (drag/rotate/release spring, Like heart)
- **IT-014A/B/C:** Cloudflare DO + WebSocket foundation (state/snapshot/handshake/event buffer), active edit sessions/commands/undo-redo, presence/reconnect/revoke/client sync; **Motion M4 ที่เหลือ** (Card Shuffle, mood triggers); multi-client tests + **free-tier capacity proof 10 editors/viewers/200 objects**
- ข้อมูล/acceptance: [boards](boards.md), [board-acceptance](board-acceptance.md) MBT-01–29, [board-realtime-contract-draft](board-realtime-contract-draft.md) REALTIME-01–06

### ขั้น 3 — งานที่เหลือทั้งหมด (ไม่ตกหล่น)

#### Phase 2 Foundation ที่ยังเปิด

- **UI/flow บริหารจัดการ:** account/session/เปลี่ยนรหัส/passphrase + recovery-code redeem (`POST /api/auth/recovery/redeem` ยังไม่มี), SA/FO จัดการบัญชี-คำเชิญ, family switcher/settings (ชื่อ/timezone), groups/roles/membership, capability override catalog, quota/storage request & approval + storage cap, audit viewer
- **IT-011 Slice 2C:** consent-hold request/withdrawal/approval flow + UI; reference cleanup/orphan retention + bytes accounting/reconcile; duplicate/audience ต่อ Board/Capsule (Memories ทำใน 1A)
- **IT-016:** security/privacy hardening (CSRF token/Origin/CORS/cookie flags/redirect allowlist/headers/log+audit redaction/rate limits)
- **Runtime/ops proofs:** free-tier/capacity, production/proof DB migrations, R2/CORS/key rotation, backup/restore drill (Ops20/D1–D4), staging/prod provisioning

#### Phase 5 Memories/Media ที่เหลือ

- **IT-016** security hardening (ด้านบน), **IT-017** export (User/Family/tree PDF + download auth/audit ทุกครั้ง + artifact retention 7 วัน/cleanup + deletion ledger hooks), **IT-018** privacy request flow (unified request/state machine/consent withdraw→hide→consent hold/SLA 7 วัน ตาม ADR-0037/0041), **IT-024** audit expansion/retention ตาม D3 Tier1+2
- **หลักฐานเต็ม:** full e2e/integration/axe/security/perf/device/real R2 uploads (HEIC/iPhone/Android) ตาม test-plan
- **Motion:** M4 (พร้อม Boards) + M5 device/visual proof (Phase 6); M5.2 committed `5dc3490`

#### Phase 6 MVP Release Readiness

- **IT-019:** Ops jobs/observability (cleanup/retention purge, notification derivation, quota alerts, backup/restore hooks, reconciliation, internal auth/lease/idempotency, metrics/log redaction) ตาม Ops20/D1–D4
- **IT-020:** QA suites/CI gates/release smoke — full e2e/integration/axe/security/perf/realtime/device suites ตาม test plan (รวม tree 300/1,000, LCP/CLS/INP/30fps, Firefox/Safari/200% zoom)
- **IT-021:** staging/prod deploy, migration/rollback, monitoring/alerts, backup schedule (media 1+1, DB weekly 2 snapshots ตาม ADR-0045) + restore drill, go-live checklist
- **Production/proof migrations + env:** apply migrations ตามลำดับ (dev → proof/staging → production หลัง backup/approval), `.env.example`/validation, Vercel/Neon/R2 config; **HEIC/iPhone/Android/device proof**; Motion M5 device perf/visual/user approval

#### Phase 7 Should Features

- **IT-022 On This Day เว็บ:** OTD-01–13 (round/day-month/timezone/dismiss/empty/error/cache) + UI/tests/ADR
- **IT-023 Time Capsule:** CAP-01–34 (draft/seal/recipient/openAt/cancel/delete, preview/content/opened, notifications, Family-deleted preserved capsule/RF-11, caps/audience) + Ops jobs/audit + Motion ที่เกี่ยวข้อง (`timeCapsule`, envelope/lid opening, seasonal/easter eggs)
- **IT-024** audit coverage สำหรับ Phase 7; LINE ไม่อยู่ใน scope (ADR-0025/0026) และไม่ block release

## Decisions / Inputs ที่ต้องขอผู้ใช้หรือ env

1. **IT-011 Slice 2C:** consent-hold flow/approver, cleanup cadence/owner/retention, audience/duplicate rules — ต้องมี decision brief ก่อน implement
2. **Ops20/D1–D4:** GB/system storage cap, cleanup scheduler/observability/alert thresholds, key custody/runbook, backup/restore drill, staging/production env/access
3. **Motion decision gate:** M1.3 resolved ใน ADR-0106 (คง canvas + animated viewport, ไม่ใช้ View Transitions); M1.6 resolved ใน ADR-0109 (CSS/Motion FLIP + stored source rect + fallback, ไม่ใช้ View Transitions API) — ไม่เหลือ decision gate ของ Motion M1 (M1.1–M1.7 ครบ; M1.7 committed `ca9483b`)
4. **Product decision:** `birthday` trigger (Member ต้องเก็บวัน/เดือนเกิดหรือไม่; ปัจจุบันเก็บเฉพาะปี พ.ศ.) — รอ Phase 7/ตัดสินแยก
5. **Device proof:** เครื่อง iPhone/Android, ไฟล์ HEIC จริง, บัญชีทดสอบ/สิทธิ์ deploy proof (สำหรับ Phase 6)

## กติกาความถูกต้องของเอกสาร

- **แหล่งอ้างอิงสถานะปัจจุบัน:** `STATUS.md`, `PROGRESS.md`, `work-plan.md` (ไฟล์นี้), `roadmap.md` — เอกสารอื่นเป็นข้อกำหนด/สัญญา/ประวัติ; ถ้าเอกสารเก่าเขียน “Planned/ยังไม่เริ่ม/ร่าง” ให้ยึดสถานะปัจจุบันที่ไฟล์ชุดนี้
- ทุก increment ต้องอัปเดต `PROGRESS`/`STATUS`/`work-plan`/ADR/spec/registry ตามผลกระทบ และไม่เขียนสถานะชั่วคราวแบบ “working tree รอ commit” ในเอกสารหลักหลัง commit เสร็จ
- ห้ามติ๊ก `[x]` หรือปิด Phase gate ถ้าไม่มีผลรันจริง/หลักฐาน; ระบุข้อจำกัดที่ยังไม่ได้ทดสอบตรงไปตรงมา
