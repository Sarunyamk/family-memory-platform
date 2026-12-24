# ADR-0053 — UI slice 1: Member list/search, profile card, and preview states

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (UI slice 1 — 3 topic commits `bdd05bd`…`0d86271`; GitHub Actions run `51559136430` success; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md); UI slice 2 อยู่ใน [ADR-0054](0054-ui-slice2-member-profile-and-life-book-preview.md))
เกี่ยวข้อง: [ADR-0040](0040-ui-theme-modern-heritage-2.md), [ADR-0050](0050-it008-members-tree-life-book-assumptions.md), [ADR-0052](0052-ui-slice0-design-tokens-and-primitives.md), [coding-conventions.md](../coding-conventions.md) §6.1, [workflow.md](../agents/workflow.md) §4

## บริบท

ต่อจาก UI slice 0 (shell/tokens/primitives) — slice นี้เพิ่มชุด UI สำหรับ **Member list/search + profile card** และหน้าตัวอย่างสถานะต่าง ๆ โดยยังไม่ผูก auth/API จริง และคงกฎ component: แยก component ย่อย, ข้อมูล/constants/helper อยู่นอก component, ไม่มี `if`/`switch` ในไฟล์ `.tsx` ของ component/page (มี unit guard ตรวจ).

## สิ่งที่ implement

1. **Shared primitive เพิ่ม:** `src/components/ui/filter-chip.tsx` (`FilterChip`) — ปุ่มกรองแบบ `aria-pressed`, เป้าแตะ 48px, ใช้ `FILTER_CHIP_BASE_CLASSES`/`FILTER_CHIP_STATE_CLASSES` จาก `src/lib/constants/ui/filter-chip.ts`; `ButtonLink` เพิ่มรองรับ `aria-current="page"` สำหรับ state nav.
2. **Members feature (`src/features/members/`):**
   - `types.ts` — `MemberCardSource`, `MemberCardView`, `MemberCardDetail`, `MemberFilterOption`, `MemberListFilters`
   - `constants/member-display.ts` — `MEMBER_LIFE_STATUS_PRESENTATION` (`living`/`deceased`/`unknown` → label/tone) + `MEMBER_FILTER_ALL_VALUE`
   - `utils/build-member-card-view.ts` — แปลง source → ข้อความ/tones พร้อมแสดง: ชื่อเล่น, ตัวอักษรย่อ, ฉายา, สถานะชีวิต, รุ่น, ปีเกิด พ.ศ. หรือ “ไม่ทราบปีเกิด” (ไม่เดาปี), ปีเสียชีวิต, อาชีพ, งานอดิเรก, คำพูดติดปาก, note override/conflict (`ขัดกับค่าที่คำนวณจากกราฟ (รุ่นที่ N)`), owner label
   - `utils/filter-member-cards.ts` — ค้นชื่อเล่น/ฉายา (NFC, trim, case-insensitive), กรองรุ่น (effective generation) และสถานะชีวิต; query ว่างคืนทั้งหมด
   - `hooks/use-member-list-explorer.ts` (`'use client'`) — state query/generation/lifeStatus, `useMemo` filtered cards, `resetFilters`, `hasActiveFilters`
   - `components/` — `member-profile-card`, `member-list-grid`, `member-list-toolbar`, `member-filter-group`, `member-list-explorer` (client leaf ที่เรียก hook แล้วประกอบ UI), `member-list-no-results`, `member-list-skeleton` (`role="status"` + sr-only “กำลังโหลดรายชื่อสมาชิก”), `member-list-empty`, `member-list-error`, `member-list-permission`
   - component แต่ละไฟล์ render UI เท่านั้น; การแปลงข้อมูล/logic อยู่ใน utils/hooks/constants
3. **Preview routes/components (`src/features/ui-preview/` + `src/app/preview/ui/members/`):**
   - `constants/members-preview-content.ts` — ข้อมูลตัวอย่าง 5 สมาชิก (มีผู้เสียชีวิต, ไม่ทราบปีเกิด/สถานะ, override conflict, ไม่ได้ผูกบัญชี), `PREVIEW_MEMBER_CARDS` (build ผ่าน util), filter options, `PREVIEW_MEMBER_STATE_LINKS`
   - `components/`: `members-preview-header`, `members-preview-state-nav`, `ui-members-preview-layout` (ใช้ `AppShell` activeNav `tree`)
   - Routes: `/preview/ui/members` (interactive search/filters ทำงานฝั่ง client กับข้อมูลตัวอย่าง), `/preview/ui/members/loading`, `/empty`, `/error`, `/no-permission` (แยกหน้า ไม่มี branch ใน component); ลิงก์จาก `/preview/ui` ผ่าน `PreviewPageHeader`
   - ปรับ `PreviewPageHeader` เป็น `lg:flex-row` เพื่อไม่ให้ปุ่มสองปุ่มล้นที่ 768px

## สมมติ/ข้อตัดสินใจของ slice

- ข้อมูลตัวอย่างเป็น synthetic ทั้งหมด; ยังไม่เรียก `GET /api/families/{familyId}/members` และไม่ผูก session/auth (จะผูกเมื่อมี auth UI/route context)
- ค่า default ตัวกรอง = `all`; เลือกกรองได้ทีละค่า (ไม่ multi-select) และยังไม่ sync ลง URL; การค้นหาเป็น client-side substring บนข้อมูลที่ส่งเข้ามา (ยังไม่มี debounce/server search)
- การ์ดใช้ตัวอักษรย่อในวงกลมแทนรูปจริง (ยังไม่มี signed URL/media preview integration); แสดงข้อความ placeholder ของ API ในอนาคตได้ผ่าน view model
- lifeStatus tones: living=success, deceased=neutral, unknown=warning; generation tone: ปกติ=primary, override=accent, conflict=warning
- ไม่มีปุ่ม Life Book/แก้ไขใน profile card slice นี้ (จะต่อ action/footer ใน slice ถัดไป)
- รักษากฎ component: ไม่มี `if (`/`switch (` ใน `.tsx` ใต้ `src/app`, `src/components`, `src/features` (unit test ตรวจ)

## ผลตรวจ local (2026-12-24)

- `pnpm test` → **99 passed / 36 skipped** (+3 unit tests: member card view/unknown year/override conflict, filter search/alias/generation/status, รวมกับ guard เดิม)
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → ผ่าน
- `pnpm test:e2e` → **7 passed** (4 slice-0 smoke/preview + 3 members preview):
  - mobile 390px: search “สมชาย” → 1/5, no-results state + “ล้างตัวกรอง” กลับเป็น 5/5, filter “เสียชีวิต” → 1/5, filter “รุ่น 2” → 2/5, no horizontal overflow, axe WCAG 2.0/2.1/2.2 A/AA 0 violations
  - viewports 360/390/768/1440: no horizontal overflow
  - state routes loading/empty/error/no-permission: ข้อความต่างกันชัดเจน, state nav active `aria-current="page"`, axe 0 violations ทุกหน้า
- Preview: `pnpm dev` หรือ `pnpm build && pnpm start` → `http://localhost:3000/preview/ui/members` (+ `/loading`, `/empty`, `/error`, `/no-permission`)

## ข้อจำกัด/งานต่อ

- ยังไม่ผูก API/auth จริง; การค้นหา/กรองเป็น client-side กับข้อมูลตัวอย่าง; ยังไม่มี pagination, server search, URL query sync, loading transition ระหว่างค้นหา
- ยังไม่มีรูปโปรไฟล์จริง/signed URL/Media placeholder display; ใช้ initial avatar; profile card ยังไม่มี action เปิด Life Book/แก้ไข
- ยังไม่มีหน้า profile detail, create/edit member, helper/custodian, tree canvas; เหล่านี้เป็น slice ถัดไป
- ยังไม่ทดสอบ Firefox/Safari/device จริง, 200% zoom, reduced-motion browser, visual regression, LCP/CLS; automated axe ไม่แทน manual a11y review
- State pages เป็น static preview; ปุ่มใน state error/permission เป็น navigation link (ไม่ผูก retry API)

## ผลกระทบ

- ไม่แตะ API/DB/schema; เพิ่มเฉพาะ UI components/preview routes/tests/docs
- ขั้นถัดไปหลัง review slice 1: UI slice 2 — Member profile detail + Life Book section (หรือ auth/login UI เพื่อเริ่มผูก API จริง)
