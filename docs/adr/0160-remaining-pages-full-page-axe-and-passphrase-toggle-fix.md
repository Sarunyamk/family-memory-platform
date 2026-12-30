# ADR-0160 — Remaining pages full-page axe audit + passphrase visibility toggle accessible name fix

วันที่: 2026-12-31
สถานะ: implemented + verified + committed 2026-12-31 (code `f0bd1fc`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0159](0159-boards-full-page-axe-and-account-avatar-label-fix.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- ต่อจาก ADR-0159 ที่ปิด full-page axe ของ Boards flows — รอบนี้เป็น quality/a11y increment ตรวจหน้าเว็บหลักที่เหลือด้วย full-page axe (WCAG 2 A/AA + 2.1/2.2 AA) ทั้ง desktop และ mobile แล้วแก้ violation ที่พบ; ไม่มี backend/schema/migration/dependency/Worker change
- States ที่ตรวจ (21 states):
  - Desktop: home public, login, account, tree, members, member profile, member edit, member new, media library, memories list, memory new, memory detail, life-books shelf, boards overview
  - Mobile 390×844: login, tree, members, member profile, media library, memories list, life-books shelf
- Test fixture: dev DB `foundation_dev` owner fixture, member `chaw` (`fe90732d-...`), memory `677138f6-...`; read-only audit (ไม่ mutate ข้อมูลนอกจากลบ `auth_rate_limit` ก่อน/หลัง)

## การค้นพบ / การแก้

### 1. `label-content-name-mismatch` (serious) ที่ปุ่มแสดง/ซ่อนรหัสผ่าน (`PassphraseField`)

- `src/features/auth/components/passphrase-field.tsx` ปุ่ม toggle มี visible text `แสดง`/`ซ่อน` และ `aria-label="แสดงรหัสผ่าน"`/`"ซ่อนรหัสผ่าน"`; axe-core 4.14.1 (Thai word segmentation ด้วย `Intl.Segmenter`) flag ว่า visible text ไม่อยู่ใน accessible name ทั้ง desktop/mobile login
- **แก้:** เอา `aria-label` ออก ใช้ visible text (`แสดง`/`ซ่อน`) เป็น accessible name โดยตรง และย้าย label เต็ม (`แสดงรหัสผ่าน`/`ซ่อนรหัสผ่าน`) ไปที่ `title` (tooltip + accessible description ตามมาตรฐาน); ผลกับทุกฟอร์มที่ใช้ `PassphraseField` (login, invite new-account, ฟอร์มเปลี่ยนรหัสผ่านในอนาคต)
- Unit test ใหม่ `src/features/auth/components/passphrase-field.test.tsx`: renderToStaticMarkup → มี `title="แสดงรหัสผ่าน"`, ไม่มี `aria-label="แสดงรหัสผ่าน"`, visible text `>แสดง</button>`

### 2. Transient color-contrast จาก animation (ไม่ใช่ violation จริง)

- Run1 (รอ settle 800ms): login desktop พบ `color-contrast` 13 nodes เพราะ `login-door-open-left/right` + `login-door-reveal` animations ยังเล่นอยู่ (0.9s + delay 0.15/0.3s) → computed colors ระหว่าง opacity; memories list พบ `color-contrast` 3 nodes (4.44 desktop / 4.22 mobile) เพราะ `memory-bloom` staggered fade-in (0.9s + delay) ยังไม่จบ → foreground ถูก blend กับ background
- Run2 (รอ settle 1900ms): contrast ทั้งสองหน้า **0 violations** (steady state ผ่าน) ไม่ต้องแก้สี/แอนิเมชัน; run2 เหลือเฉพาะ PassphraseField label mismatch → แก้ตามข้อ 1
- **Run3 (หลังแก้): 0 violations ทุก 21 states** (full-page)

## หลักฐาน

- Unit: **527 passed / 50 skipped** (168 passed / 14 skipped files; +1 test passphrase-field) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน; ไม่มี dependency/schema/migration/Worker change
- Targeted browser audit `smoke-quality-pages-axe.mjs` (Playwright + `@axe-core/playwright`, production build + dev DB; log `smoke-quality-pages-axe-run1.log` (ก่อนแก้/ยังไม่รอ animation), `run2.log` (รอ 1900ms เหลือ PassphraseField), `run3.log` (หลังแก้)) — **PASS (run3):**
  - 21 states full-page axe: home public desktop; login desktop/mobile; account desktop; tree desktop/mobile; members desktop/mobile; member profile desktop/mobile; member edit desktop; member new desktop; media library desktop/mobile; memories list desktop/mobile; memory new desktop; life-books shelf desktop/mobile; boards overview desktop; memory detail desktop → **0 violations ทุก state**
  - No page errors desktop/mobile; read-only audit ไม่มี DB mutation; `auth_rate_limit` cleared; cleanup checker: fixtureBoards 0, familyBoards 0, viewerUsers 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0
- **ยังไม่รัน:** real screen reader/manual keyboard audit, Firefox/Safari/200% zoom, invite page state โดยตรง (ใช้ `PassphraseField` เดียวกันจึงได้ fix แต่ไม่ได้เข้า axe state นี้), validation/error/archived states ของแต่ละหน้า, device/perf, full e2e/integration/security suites

## ข้อจำกัด / ต่อไป

- Axe เป็น automated checks เท่านั้น; visible text ของปุ่ม toggle ตอนนี้เป็น accessible name `แสดง`/`ซ่อน` โดยมี `title` เป็นคำอธิบายเต็ม (`แสดงรหัสผ่าน`/`ซ่อนรหัสผ่าน`) — screen reader บางตัวอาจอ่าน title เป็น description ไม่ใช่ name; หลีกเลี่ยง mismatch กับ Thai tokenization ของ axe
- Audit ต้องรอ animation settle (~1.9s) เพื่อไม่ให้จับ intermediate opacity เป็น contrast failure; ถ้าจะทำ CI axe ควรใช้ reduced-motion context หรือรอ animation จบ
- ยังไม่ครอบคลุมทุกหน้า/ทุก state: invite, recovery, login validation errors, archived board/memory states, error pages, modals ฯลฯ; ยังต้องมี manual screen reader/keyboard + Firefox/Safari/200% zoom + device/perf ใน Phase 6 QA
- งาน IT-016 / IT-014C increment 7 / IT-011 2C / deploy ยังค้างตามเดิม
