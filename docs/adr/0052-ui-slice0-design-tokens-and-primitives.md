# ADR-0052 — UI slice 0: Modern Heritage tokens, shared primitives, and app shell preview

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (UI slice 0 — 3 topic commits `aa5df99`…`c3549de`; GitHub Actions run `51557138611` success; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md); UI slice 1 อยู่ใน [ADR-0053](0053-ui-slice1-members-list-and-profile-card.md))
เกี่ยวข้อง: [ADR-0035](0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0040](0040-ui-theme-modern-heritage-2.md), [ADR-0047](0047-mascot-and-motion-design.md), [ui-theme-direction-draft.md](../ui-theme-direction-draft.md), [coding-conventions.md](../coding-conventions.md) §6.1, [workflow.md](../agents/workflow.md) §4

## บริบท

ตามกฎ incremental UI/TSX ต้องเริ่มที่ **UI slice 0** — app shell, design tokens และ shared UI primitives พร้อม preview ที่รันได้ — ก่อนสร้างหน้า feature (list/profile/tree) ใน slice ถัดไป. Slice นี้ยังไม่แตะ API/data/auth และไม่เพิ่ม dependency ใหม่.

## สิ่งที่ implement

1. **Design tokens (`src/app/globals.css`):**
   - Theme A — Modern Heritage 2.0 primitive tokens `--or-*` (paper/surface/ink/ink-2/muted/primary/accent/gold/gold-decor/gold-soft/gold-pale/border/input-border/focus/success/warning/danger + soft/hover/on-*), spacing/radius/shadow/component tokens (`--or-btn-height: 48px`, `--or-input-height: 52px`, radius 10/14/18/24/pill, soft/card shadows).
   - Semantic aliases `--background/--foreground/--card/--muted/--border/--primary/--accent/--ring` derive from `--or-*`; Tailwind 4 `@theme inline` maps colors, fonts (sans/serif), radii, shadows and typography sizes (`text-display/h1/h2/h3/body-large/body/label/meta`) to utilities.
   - Base layer: paper dot texture opacity ต่ำ, body 17/28, Thai `lang="th"`, visible focus outline 2px `--or-focus` offset 2px, reduced-motion media query ปิด animation/transition, `scroll-padding` กัน sticky header/bottom nav บัง focus.
   - ไม่มี hex ใน component/page (ทดสอบด้วย unit test) — hex อยู่เฉพาะ token declaration ใน `globals.css`.
2. **Fonts (self-hosted local files):**
   - `src/assets/fonts/noto-sans-thai-variable.ttf` (214 KB) + `noto-serif-thai-variable.ttf` (286 KB) ดาวน์โหลดจาก Google Fonts repository (`github.com/google/fonts` → `ofl/notosansthai`, `ofl/notoserifthai`) พร้อมไฟล์ license `ofl-noto-sans-thai.txt`/`ofl-noto-serif-thai.txt` (SIL Open Font License 1.1, Copyright 2022 The Noto Project Authors)
   - `src/lib/fonts.ts` ใช้ `next/font/local` ผูก `--font-noto-sans-thai`/`--font-noto-serif-thai` (`weight: "100 900"`, `display: "swap"`) แล้ว `src/app/layout.tsx` import มาใช้ — **ไม่เรียก `next/font/google` และไม่ fetch ฟอนต์จากภายนอกตอน build/runtime**; ตรวจไฟล์ TTF จริงใน repo ก่อนใช้
3. **Shared primitives (`src/components/ui/`):**
   - `Button` (native button) + `ButtonLink` (anchor action) แยกไฟล์กันโดยใช้ `getButtonClassName` ร่วมกัน — หลีกเลี่ยง `if (href)` branch ใน component; variants `primary`/`secondary`/`ghost`/`danger`, `md` (min 48px) / `icon` (48×48), `type="button"` default, disabled/aria-disabled, focus ring; ไม่มี early-return branch ใน component ใด ๆ ของ slice นี้.
   - `Card` family — `Card`, `CardHeader`, `CardTitle` (h2/h3), `CardDescription`, `CardContent`, `CardFooter`; radius 18px, border, surface, soft shadow.
   - `TextField` — label เหนือช่อง, input 48px+, hint/error ผูก `aria-describedby`/`role="alert"`/`aria-invalid`, `inputMode` รองรับปี พ.ศ.; server-compatible (ไม่ใช้ hook; caller ส่ง id).
   - `Badge` — static chip 6 tones (neutral/primary/accent/success/warning/danger) contrast ผ่านคู่ soft; ไม่ใช่ปุ่ม (interactive filter ต้องมีเป้า 48px แยกใน slice หน้า).
   - `Skeleton` — pulse เฉพาะ `motion-safe`, reduced motion เป็น static; `EmptyState` — title/description/action.
4. **App shell — แยก component ย่อยและประกอบกัน (`src/components/app-shell/`):**
   - `app-shell.tsx` ทำหน้าที่ประกอบ `SkipLink` + `Header` + `DesktopRail` + `main` + `BottomNav` เท่านั้น
   - `Header` (`header.tsx`) — mobile/tablet top app bar (brand link, Family chip, account avatar link 48px); import มาใช้ใน `AppShell` โดยตรง
   - `DesktopRail` (`desktop-rail.tsx`) — desktop ≥768px (`md`) left rail 256px: brand, Family chip, nav แนวตั้ง (`DesktopNavLink`), account link
   - `BottomNav` (`bottom-nav.tsx`) + `BottomNavLink` — bottom nav 5 รายการ (หน้าหลัก/ตระกูล/บอร์ด/เรื่องเล่า/เพิ่มเติม) สูง 64px + safe-area, icon 24px + label, active = `aria-current="page"` + primary-soft + indicator + font-semibold (ไม่ใช้สีอย่างเดียว)
   - `BrandMark`, `HeaderBrandLink`, `DesktopBrandLink`, `FamilyChip`, `AccountAvatarLink`, `AccountLink`, `AccountAvatar`, `NavIcon`, `SkipLink`; component แต่ละไฟล์ไม่มี early-return `if` แยก UI (เช่น compact/full หรือ anchor/button แยกเป็น component แล้วเรียกใช้); icon path data อยู่ที่ `src/lib/constants/ui/nav-icons.ts` (component render UI เท่านั้น)
   - `navItems` override ได้; default `MAIN_NAV_ITEMS` (`src/lib/constants/navigation.ts`) ชี้ route ในอนาคต (`/`, `/tree`, `/boards`, `/stories`, `/more`) — preview override เป็น `/preview/ui?view=...`
   - `AppShell` และ component ลูกเป็น Server Component; nav active มาจาก prop `activeNav` (ไม่ใช้ `usePathname` client boundary ใน slice 0); preview page resolve query `view` ฝั่ง server
5. **Routes + preview feature split:**
   - `src/app/preview/ui/page.tsx` เป็น route บาง ๆ ที่ render `<UiPreviewEntry />` เท่านั้น; การ resolve `?view=` อยู่ใน `src/features/ui-preview/utils/resolve-preview-active-nav.ts`, constants/ข้อมูลตัวอย่างอยู่ใน `src/features/ui-preview/constants/preview-content.ts`, และ UI แยก component ต่อส่วน (`ui-preview-page`, `preview-page-header`, `preview-typography-section`, `preview-buttons-section`, `preview-form-section`, `preview-cards-section`, `preview-acceptance-card`) — **component/page ไม่มี data const array หรือ helper function ในไฟล์**
   - style class maps ของ primitive แยกไป `src/lib/constants/ui/{button,badge,text-field,nav-icons}.ts`; component files เหลือหน้าที่ render UI
   - `/` — หน้าปัจจุบันปรับมาใช้ tokens/typography/primitives + ปุ่มไป `/preview/ui` และ `/api/health`; คง h1 เดิมสำหรับ smoke test; แยกส่วนเป็น `src/features/home/components/{home-header,home-actions,home-status-card}.tsx` แล้ว `src/app/page.tsx` ทำหน้าที่ประกอบเท่านั้น

## การตัดสินใจ/ข้อสมมติใน slice นี้

- **Typography:** body 17/28 และ label 16/24 ตาม Theme A; display 32/40 (mobile ใช้ h1 28/38); heading serif, body/UI sans.
- **สีขอบปุ่มรอง:** ใช้ `--or-input-border` แทน `--or-border` เพื่อให้ขอบปุ่ม/secondary มองเห็นชัดขึ้น (contrast บน surface ≥4.5) — `--or-border` ยังใช้กับเส้นคั่น/การ์ดตาม decorative; บันทึกเป็น assumption ให้ UI review.
- **Tap target ขั้นต่ำ 48px:** ปุ่ม/ลิงก์นำทาง/ช่องกรอก; chip static 28–36px ยังไม่ใช่ interactive.
- **Nav/Account/Family ใน preview เป็นข้อมูลตัวอย่าง:** Family chip "ครอบครัวตัวอย่าง"/"เจ้าของครอบครัว", account link ไป `?view=more`; ยังไม่ผูก auth/ข้อมูลจริง.
- **ไม่ทำ dark mode** ตามเอกสาร Theme A ที่ยังไม่ยืนยัน; light-first only.
- **ไม่ทำ mascot/scroll storytelling** ใน slice 0 — เก็บเป็น motion slice หลัง UI shell/feature screens พร้อม reduced-motion proof (ADR-0047).

## ผลตรวจ local (2026-12-24)

- Unit: `pnpm test` → 96 passed / 36 skipped (+3 tests: token contrast 21 คู่ + ไม่มี raw hex ใน app/components/features + ไม่มี `if`/`switch` branch ใน component `.tsx`).
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → ผ่าน.
- E2E Playwright: `pnpm test:e2e` → 4 passed (smoke เดิม + preview 3 tests):
  - mobile 360px: `axe` WCAG 2.0/2.1/2.2 A/AA — 0 violations, ไม่มี horizontal overflow, bottom nav active `aria-current="page"`.
  - desktop 1280px: left rail active `aria-current="page"` เปลี่ยนตาม `?view=tree`, axe 0 violations, ไม่มี overflow.
  - viewport 360/390/768/1440: ไม่มี horizontal overflow.
- Preview ที่รันได้: `pnpm dev` หรือ `pnpm build && pnpm start` → เปิด `http://localhost:3000/preview/ui` (ทดสอบอัตโนมัติผ่าน `pnpm start` ของ Playwright webServer).
- ยังไม่ได้รัน/ไม่ครอบคลุม: Firefox/Safari/Android/iOS จริง, 200% text zoom, reduced-motion browser test, visual regression screenshot, LCP/CLS/font-loading performance, dark mode; automated axe ไม่แทน manual a11y review.

## ข้อจำกัด/งานต่อ

- **ยังไม่มีหน้า feature:** Member list/search, profile, tree canvas/React Flow/ELK ไม่ได้ทำใน slice นี้; `AppShell` ยังไม่ผูกใน root layout/route จริงของแอป (preview ใช้ผ่านหน้า `/preview/ui` เท่านั้น).
- **Navigation/account/family ทั้งหมดเป็น placeholder:** route `/tree` ฯลฯ และ `/account` ยังไม่มี; preview ใช้ query override; ต้องต่อ route จริง/auth context ใน slice ถัดไป.
- **Fonts:** ใช้ไฟล์ TTF variable ใน repo (`src/assets/fonts/`) + `next/font/local`; ไม่มี external font fetch ตอน build; ยังไม่มี subsetting/performance/CLS proof และต้องแนบ OFL notice เมื่อเผยแพร่ (มีไฟล์ license อยู่ใน repo แล้ว) — ไฟล์รวม ~500 KB (Sans 214 KB + Serif 286 KB) ยังไม่ทำ subset เป็น Thai/Latin.
- **Icon set:** inline SVG 5 ไอคอนหลัก (path data แยกใน constants) วาดเอง; ยังไม่มีชุด icon กลาง/ฟีเจอร์อื่น.
- **Test gaps:** ยังไม่ทดสอบ zoom 200%, keyboard focus traversal ด้วยมือ, reduced-motion ด้วย browser, real device, cross-browser, visual regression; axe อัตโนมัติผ่านเฉพาะหน้า preview.
- **Dependency:** ไม่เพิ่ม dependency ใหม่; ใช้ `next/font/local` ของ Next.js กับไฟล์ฟอนต์ TTF variable ใน repo (`src/assets/fonts/`) และ OFL license files.

## ผลกระทบ

- เปลี่ยนเฉพาะ visual layer/UI scaffold; ไม่เปลี่ยน API/data/auth/สิทธิ์; ไม่มี migration.
- ขั้นถัดไปหลัง review slice 0: **UI slice 1** — หน้า Member list/search + profile card (หรือ sequence ที่ตกลง) โดยใช้ primitives/shell นี้; จากนั้นต่อ tree canvas/React Flow + ELK หลังตรวจ license/performance.
