# ADR-0125 — Motion backlog M3.4: Life Comes Alive (member card → Life Book cover handoff)

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `41e2c97`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §4, §9, §15.5, §15.10 M3; [ADR-0060](0060-shared-polish-home-login-transitions-and-profile-book.md), [ADR-0109](0109-motion-card-to-book-shared-element.md), [ADR-0119](0119-motion-memory-detail-scroll-reveal.md), [ADR-0122](0122-motion-memory-scene-fan-spread.md), [ADR-0123](0123-motion-life-book-reader-page-curl.md)

## Decision note

- **ต่อเนื่องจาก Card-to-Book (M1.6):** เดิม tree card → profile header card FLIP (ADR-0109) แล้วจบที่การ์ด; รอบนี้เพิ่ม handoff ต่อเนื่องจากการ์ดสมาชิกไปเป็นปก Life Book แล้วเปิดเผยเรื่องแรก โดยไม่แตะ flow เดิมของ Card-to-Book
- **Surface = Member profile (real data):** ปุ่ม CTA “เปิด Life Book” (`MemberLifeBookOpenTrigger`) อยู่ท้าย `MemberProfileHeaderCard` เฉพาะเมื่อสมาชิกมี Life Book memories (`hasLifeBook={memories.length > 0}`); เป็น anchor จริง `href="#member-life-book-heading"` (fallback ไม่มี JS/deep-link ไปหัวข้อ Life Book) + plain left click เท่านั้นที่ดักทำ handoff (modifier/middle click คงพฤติกรรม anchor เดิม)
- **Context coordination (`MemberProfileBookContext`):** `MemberProfileBookExperience` (client leaf) เป็น provider ของ `{ requestLifeBookOpen, registerLifeBookOpen }`; `useMemberLifeBookReader` ลงทะเบียน `openBook` (stable `useCallback`) ผ่าน context และ cleanup ตอน unmount — ไม่มี signal/effect setState; ปุ่ม CTA และ reader ยังแยก component/server-rendered children เดิม
- **Handoff mode (`resolveBookHandoffMode`):**
  - `morph` — motion-safe + มี source rect ของ header card + มี reader/cover + ปกยังปิด: สร้าง fixed overlay `.our-book-handoff` (reuse `.our-life-book-cover-surface`, `aria-hidden`, `pointer-events: none`, `z-index: 50`) ที่ตำแหน่ง/ขนาด source card แล้ว smooth scroll ไปที่ reader (`block: "center"`) พร้อม rAF loop อ่าน live cover rect → `buildBookHandoffFrame` (easeOutCubic 420ms, interpolate translate + scale; `BOOK_HANDOFF_DURATION_MS = 420`, `BOOK_HANDOFF_SCROLL_SETTLE_MAX_MS = 900`) → เมื่อ progress ครบและ scroll นิ่ง 2 เฟรม (หรือ timeout) ลบ overlay แล้วเรียก `openBook()` + focus ปุ่ม toggle ของ reader (`preventScroll`)
  - `focus-scroll` — ปกเปิดอยู่แล้ว: ไม่มี overlay/flight, scroll + focus toggle เท่านั้น (ไม่ reset หน้า)
  - `open-scroll` — reduced motion หรือ source/cover ใช้ไม่ได้: scroll (reduced = instant, normal = smooth) + เรียก `openBook()` ทันที + focus toggle; reduced ใช้ existing CSS ของ reader (cover transition none) → เปิดทันที
  - `unhandled` — ไม่มี reader (เช่น สมาชิกไม่มี memories): CTA ไม่ถูก render; ถ้า anchor หลุดมา default anchor jump ทำงาน
- **Reader integration:** `MemberLifeBookReader` UI/markup เดิม (M3.2) ไม่เปลี่ยน — หลัง `openBook()` ทำงาน cover เปิดด้วย `rotateY(0 ↔ -108deg)` 460ms เดิม เผยหน้าแรก (ชื่อเรื่อง/วันที่/ลิงก์ Memory detail) และรายการการ์ด Life Book เดิมยังเป็น fallback
- **Reduced motion / a11y:** `useReducedMotion` เลือก `open-scroll` (instant) ไม่สร้าง overlay เลย; CSS `@media (prefers-reduced-motion: reduce) { .our-book-handoff { display: none } }` เป็น safety; overlay `aria-hidden="true"` pointer-events none; focus ย้ายไป toggle ของ reader หลังเปิด (keyboard/screen reader ตามไปต่อ); ปุ่ม CTA ≥48px (min-h-12)
- **Empty Life Book:** สมาชิกที่ไม่มี memories ไม่มี CTA และไม่มี reader (empty state เดิม + mascot)
- **ไม่ทำในรอบนี้:** ไม่ automate handoff จาก tree-card click โดยตรง (ยังต้องกด CTA บน profile เพื่อเปิดเรื่อง — คงการตัดสินใจของผู้ใช้), ไม่เพิ่ม schema/API/migration/dependency, ไม่มี `if (`/`switch (` ใน `.tsx`, ไม่มี raw hex

## การเปลี่ยนแปลง

- `src/features/members/utils/book-handoff.ts` (ใหม่) + `.test.ts`: `BOOK_HANDOFF_DURATION_MS = 420`, `BOOK_HANDOFF_SCROLL_SETTLE_MAX_MS = 900`, `isValidBookHandoffRect`/`toBookHandoffRect`, `clampBookHandoffProgress`, `easeBookHandoffProgress` (easeOutCubic), `resolveBookHandoffMode`, `buildBookHandoffFrame`
- `src/features/members/hooks/member-profile-book-context.ts` (ใหม่): context + `MemberProfileBookHandoffController` type
- `src/features/members/hooks/use-member-profile-book-handoff.ts` (ใหม่): จัดการ mode, overlay ref/style, smooth scroll, rAF flight ตาม live cover rect, scroll settle, focus toggle, cleanup; ลงทะเบียน `openBook` ผ่าน ref
- `src/features/members/components/member-life-book-open-trigger.tsx` (ใหม่): CTA anchor + plain-click guard + preventDefault เมื่อ handled
- `src/features/members/components/member-profile-book-experience.tsx`: เป็น provider + render overlay เมื่อ flying
- `src/features/members/components/member-profile-header-card.tsx`, `member-profile-overview.tsx`, `src/app/families/[familyId]/members/[memberId]/page.tsx`: prop `hasLifeBook` + render CTA
- `src/features/members/hooks/use-member-life-book-reader.ts`: `openBook` เป็น `useCallback` + ลงทะเบียน/ยกเลิกผ่าน context
- `src/features/members/constants/member-life-book-content.ts`: `openFromCard: "เปิด Life Book"`
- `src/app/globals.css`: `.our-book-handoff` (fixed z-50, pointer-events none, transform-origin top left, reduced `display: none`)
- Tests: `book-handoff.test.ts` +4, `member-profile-book-handoff.test.ts` +2 (CSS/overlay/reduced + wiring CTA/context/hook) รวม +6
- docs: ADR-0125 + updates

## Evidence

- Unit: `pnpm test` → **320 passed / 47 skipped** (103 passed / 14 skipped files; +6 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-life-comes-alive.mjs`; fixture `mink` 1 tagged published memory `ทริปเชียงใหม่`, `คุณทอง แสนดี` 0 tags; ไม่สร้าง/ลบข้อมูล; cleanup 2 memories):
  - **Desktop 1280×900:** CTA 1 ปุ่ม (428×48), reader closed; click → overlay 51 samples/50 distinct rects, fixed/pointer-events none/z 50/aria-hidden true, เริ่มที่ source card rect (288,274,470,206) → scrollY 0→2315, min delta กับ live cover 0.9px; overlay ถูกลบ; reader open, cover `aria-hidden=true` transition 0.46s transform rotateY(-108°), หน้า 1/1 “ทริปเชียงใหม่” + link ถูกต้อง, toggle “ปิดหนังสือ” `aria-expanded=true` + focused (48px); overflow 0; axe `main` 0; no page errors; screenshot เปิดเรื่องตรวจแล้ว; CTA ขณะเปิดอยู่ → ไม่มี overlay, scrollY 2375, คงหน้า 1 + toggle focused
  - **Empty Life Book (คุณทอง แสนดี):** CTA 0, reader 0, overflow 0, axe `main` 0
  - **Reduced desktop:** overlay ไม่เคยถูกสร้าง (MutationObserver false), open ภายใน 65ms, cover transition 0s/1e-05s + rotateY(-108°), หน้า 1/1, toggle focused, overflow 0, axe `main` 0, no page errors
  - **Mobile 390×844 touch:** CTA 48px (316×48), overlay 64 samples/63 distinct rects scrollY 0→3757, min delta cover 1.6px; open reader box 39–357/page 56–340 ใน viewport, overflow 0, axe `main` 0, screenshot ตรวจแล้ว, no page errors
  - **Regression smokes:** M1.6 Card-to-Book desktop+mobile ผ่าน (profile header card FLIP กับ layout ใหม่ที่มี CTA), M3.2 Life Book reader ผ่าน (desktop/reduced/mobile + cleanup 2 memories/1 tag)
  - หมายเหตุ: ร่างแรกใช้ effect setState เปิด reader (lint `react-hooks/set-state-in-effect`) และมี `if (` ใน `.tsx` (globals test) → เปลี่ยนเป็น context callback registration + stable `useCallback` และย้าย logic ไป `.ts`; ย้ายบล็อก CSS ออกจาก slice ของ test เดิม (ambient/notice) → checks ผ่านทั้งหมด
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; reduced mobile; keyboard Enter/modifier/middle click ใน browser (logic guard + anchor fallback); no-JS fallback ใน browser; reader หลายหน้าใน browser ระหว่าง handoff (fixture มี 1 หน้า; M3.2 ครอบ multi-page แล้ว); overlay screenshot กลางเที่ยวบิน (ตรวจด้วย sample rect + screenshot หลังเปิด); performance/CLS/GPU; manual screen-reader review

## สถานะ backlog

- ปิด §9 Signature **Life Comes Alive** และ §15.5 **Life Comes Alive (เต็มรูปแบบ)**; §15.10 **M3.4 Life Comes Alive** — M1–M3 ครบแล้ว
- ถัดไป: **M5 token adoption/QA ส่วนที่ทำได้ก่อน Boards** → Boards IT-013/014 + Motion M4 ตามลำดับผู้ใช้ 2026-12-26
