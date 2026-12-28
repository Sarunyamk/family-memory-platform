# ADR-0127 — Motion backlog M5.2: Feedback & repeat-direction QA audit

วันที่: 2026-12-28
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-28 (code `5dc3490`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §13, §15.8, §15.9, §15.10 M5, §15.11; [ADR-0061](0061-animation-system-ambient-scroll-mascot-and-dod.md), [ADR-0114](0114-motion-like-heart-bloom.md), [ADR-0118](0118-motion-scene-player-closing-card.md), [ADR-0122](0122-motion-memory-scene-fan-spread.md), [ADR-0123](0123-motion-life-book-reader-page-curl.md), [ADR-0124](0124-motion-story-reader-ambient-scroll.md), [ADR-0125](0125-motion-life-comes-alive-book-handoff.md), [ADR-0126](0126-motion-token-adoption.md)

## Decision note

- **ขอบเขต = DoD §15.9 ข้อ 1–2 (M5.2):** ตรวจ feedback state ของ interactive component ที่เพิ่ม/แก้ใน Motion M1–M3 + shared primitives ที่เกี่ยวข้อง และตรวจ animation หยุดหรือเปลี่ยนทิศเมื่อกดซ้ำ; **ไม่** ปิด device performance / Firefox/Safari/200% zoom / visual review + trace/video / user approval (ยังเปิดใน Phase 6)
- **Audit matrix (ผลรวม):**

| Component / interaction | States ที่ตรวจ | Repeat / reversal | ผล |
| --- | --- | --- | --- |
| `Button`/`ButtonLink` | hover, active press, focus-visible, disabled opacity, busy label จาก caller | native disabled กันคลิกซ้ำ; press scale CSS motion-safe | ผ่าน (ไม่แก้) |
| `FilterChip` (shared primitive) | selected/unselected, hover, active, focus, **disabled + styling**, **aria-busy** | native `disabled` กันคลิกซ้ำ | **แก้:** เพิ่ม `disabled`/`aria-busy` + disabled classes |
| `MemoryLikeChip` + Like controls (list/detail/closing card) | idle, pressed, **pending (label + disabled + aria-busy + opacity)**, success bloom, error alert, read-only archived | **sync ref guard** กันคลิกซ้ำก่อน re-render; list disable ทุก chip ระหว่าง pending; detail/closing แชร์ pending ผ่าน provider; bloom เฉพาะหลัง 200 nonce; reduced static | **แก้:** pending feedback + sync guard |
| `MemoryScenePlayer` prev/next | first/last disabled, forward/backward animation, closing card, reduced snap | next→prev เร็ว ๆ เปลี่ยนเป็น `memory-player-scene--backward` ทันที (ไม่มี forward class ค้าง) | ผ่าน (smoke ยืนยัน) |
| `MemorySceneAlbumFan` | closed/open label, **aria-expanded**, card `aria-pressed` + pull-out caption, reduced static, list fallback | toggle functional state; select/deselect ย้อนกลับได้ | **แก้:** เพิ่ม `aria-expanded` |
| `MemberLifeBookReader` | closed/open/closing, toggle disabled ระหว่าง closing, prev/next edge disabled, status counter, aria-expanded, reduced instant | closing guard กันเปิดซ้ำ/คลิกซ้ำระหว่าง closing; page curl direction next/prev | ผ่าน (smoke ยืนยัน) |
| `MemberLifeBookOpenTrigger` + handoff | morph overlay, already-open, reduced, empty ไม่มี CTA, focus toggle | `handoffActiveRef` กันคลิกซ้ำระหว่าง flight; reduced ไม่มี overlay | ผ่าน (smoke ยืนยัน) |
| `AtteeMascot` interactive | focus-visible, click/Enter/Space, welcome reaction, reduced static, pause offscreen/hidden | `reacting` flag กันคิว/ไม่สะสม timer; timer cleanup | ผ่าน (code + existing mascot tests/smokes) |
| Notices (`VerifiedNotice`, `.our-notice-reveal`) | status/alert roles, aria-live, reduced static, server-confirm gating | conditional/keyed notice; ไม่มี JS delay | ผ่าน (existing tests/smokes) |
| Memory lifecycle/tag/scene manager/forms | disabled ระหว่าง pending + working label, confirm/cancel, success notice, error alert, refresh | pending guards + disabled buttons; ไม่มี animation queue | ผ่าน (code audit + existing tests/smokes) |
| Tree controls (view switch, filters, fold, root/group) | pressed/selected, disabled/reduced, hint, focus | view switch calm, fold motion nonce/cleanup, camera/reduced snap | ผ่าน (existing tests/smokes + M5.1 smoke) |

- **การแก้จริงในรอบนี้:**
  1. `FilterChip`: เพิ่ม optional `disabled` + `"aria-busy"`; ส่ง `disabled`/`aria-busy` ลง native button; `FILTER_CHIP_BASE_CLASSES` เพิ่ม disabled/aria-disabled feedback (`cursor-not-allowed`, `opacity-60`, `aria-disabled:pointer-events-none`)
  2. `MemoryLikeChip`: เพิ่ม `disabled`/`busy` แล้วส่งเข้า `FilterChip`; caller ทุกจุด (`MemoryLikeControl`, `MemoryCard`, `MemorySceneClosingCard`) ส่ง pending → disabled + busy + label “กำลังบันทึก...”; `MemoriesExplorer` ส่ง `likeDisabled={explorer.likePendingId !== null}` ให้การ์ดอื่น disabled ระหว่าง pending (busy เฉพาะใบที่กำลังบันทึก)
  3. Sync repeat guards: `useMemoryLikeControl` เพิ่ม `pendingRef` (guard `toggleLike` + reset หลัง request จบ), `useMemoriesExplorer` เพิ่ม `likePendingRef` (กัน same-tick double click ก่อน state re-render); ยังคง bloom หลัง server 200 เท่านั้น
  4. `MemorySceneAlbumFan`: ปุ่ม toggle เพิ่ม `aria-expanded={open}` (ตรงกับ label เปิด/ปิดและ stage ที่ mount)
- **ไม่แตะ:** server/API/schema/dependency, animation timing/keyframes, reduced-motion CSS; no `if (`/`switch (` ใน `.tsx`; no raw hex

## การเปลี่ยนแปลง

- `src/components/ui/filter-chip.tsx`, `src/lib/constants/ui/filter-chip.ts`: disabled/busy support + disabled styles
- `src/features/memories/components/memory-like-chip.tsx`, `memory-like-control.tsx`, `memory-card.tsx`, `memories-explorer.tsx`, `memory-scene-closing-card.tsx`: pending disabled/busy feedback + list disable-while-pending
- `src/features/memories/hooks/use-memory-like-control.ts`, `use-memories-explorer.ts`: synchronous repeat guards (`pendingRef`, `likePendingRef`)
- `src/features/memories/components/memory-scene-album-fan.tsx`: `aria-expanded={open}`
- Tests: `src/components/ui/filter-chip.test.ts` (ใหม่, +1), `src/features/memories/components/memory-like-chip.test.ts` (ใหม่, +2), `memory-scene-album-fan.test.ts` (+ assertion aria-expanded)
- docs: ADR-0127 + อัปเดต motion-requirements (§13, §15.9, §15.10 M5, §15.11), STATUS, PROGRESS, work-plan, roadmap, shared-code-registry, INDEX, implementation-tasks-draft, README, `.scratch/it-015/spec.md`

## Evidence

- Unit: `pnpm test` → **325 passed / 47 skipped** (106 passed / 14 skipped files; +3 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-feedback-audit.mjs`; สร้าง temp published memory 3 ฉากทาง API แล้วลบ; cleanup 2 memories):
  - **Desktop 1280×900 list:** chip idle (pressed false, ไม่ disabled/busy, “ถูกใจ 0”); synchronous double click → **1 PUT เท่านั้น** (route counter); pending disabled=true/aria-busy=true/opacity 0.6/cursor not-allowed/“กำลังบันทึก...”/bloom idle; การ์ดอื่น disabled=true/busy null/ข้อความเดิม; สำเร็จ → pressed true/“ถูกใจแล้ว 1”/bloom liked active/enabled/opacity 1, การ์ดอื่นกลับ enabled; axe `main` 0
  - **Desktop detail:** player next→prev เร็ว ๆ → `animationName: memory-player-backward`, forward class 0, counter 1/3; next ถึง 3/3 → closing card; Like บน closing card pending → ทั้ง closing และ section chip disabled/busy/opacity 0.6/“กำลังบันทึก... 1”; หลัง DELETE → ทั้งสอง pressed false/“ถูกใจ 0”/bloom unliked active/enabled, 1 request; fan toggle `aria-expanded` false→true, 3 การ์ด, การ์ด 2 `aria-pressed` true→false + caption, ปิด → stage 0/aria-expanded false; overflow 0; axe `main` 0; no page errors
  - **Profile:** reader เปิด→ปิด→closing toggle disabled=true, บังคับคลิกขณะ disabled ไม่ reopen, หลัง 520ms closed/page 0/toggle enabled/aria-expanded false; Life Comes Alive CTA คลิก + คลิกซ้ำอีก 60ms → เปิด reader หน้า 1 ครั้งเดียว, overlay หมด, toggle focused; overflow 0; axe `main` 0; no page errors
  - **Reduced desktop:** player forward animationName none/opacity 1; fan open aria-expanded true; overflow 0; axe `main` 0; no page errors
  - **Mobile 390×844 touch:** player next + fan open aria-expanded true/3 การ์ด; overflow 0; axe `main` 0; screenshot ตรวจแล้ว; no page errors
- Focused error-path smoke production build + dev DB (`smoke-motion-like-error.mjs`; temp memory 1 ฉากสร้าง/ลบ, cleanup 2): route 503 delay 220ms; synchronous double click → 1 request; pending disabled/busy=true/opacity 0.6/“กำลังบันทึก... 0”; error alert “ดำเนินการถูกใจไม่สำเร็จ: ทดสอบถูกใจไม่สำเร็จ”; chip กลับ enabled/busy null/pressed false/“ถูกใจ 0”/bloom ไม่ active; overflow 0; axe `main` 0; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate, manual screen-reader review; legacy `smoke-motion-like-heart-bloom.mjs` ไม่ได้รันจนจบในรอบนี้ (สคริปต์เดิมค้างเกิน 170s ใน harness โดยไม่มี assertion failure และ cleanup สำเร็จ 2 memories) — ใช้ targeted `smoke-motion-feedback-audit.mjs` + `smoke-motion-like-error.mjs` ครอบ pending/success/unlike/error/shared-state แทน; keyboard Enter/Space บน chip/fan และ rapid click กับ tree controls ไม่ได้ทดสอบซ้ำใน browser รอบนี้ (มี unit/smoke เดิม)

## สถานะ backlog

- ปิด §13 “ทุก Interactive Component ใหม่มี feedback ครบทุก state” และ “Animation หยุด/เปลี่ยนทิศเมื่อกดซ้ำ” (audited scope) + §15.9 ข้อ 1–2
- **ยังเปิด:** §15.9 performance มือถือจริง, user visual review + trace/video, user approval, Firefox/Safari/200% zoom/device (Phase 6) และ §15.10 M5 ข้อ 2 ส่วน device/visual
- Pre-Board Gate (Memories + Motion M1–M3 + M5.1 + M5.2) ครบแล้ว (committed `5dc3490`) → ถัดไป **Boards IT-013/014 + Motion M4** ตามลำดับผู้ใช้ 2026-12-26
