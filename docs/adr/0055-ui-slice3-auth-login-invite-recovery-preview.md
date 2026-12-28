# ADR-0055 — UI slice 3: Auth, invite, and recovery preview

วันที่: 2026-12-24
สถานะ: committed 2026-12-24 (`79ced7c` feature, `0f8bae5` tests, `83ad98b` docs; GitHub Actions run `51563054525` success) — **preview auth routes ถูกเลิกใช้และลบแล้วแทนที่ด้วย real auth feature ใน [ADR-0056](0056-real-auth-login-invite-recovery-help.md)**; ไม่เปลี่ยนข้อตัดสินใจผลิตภัณฑ์ v1 ใน [ADR-0046](0046-v1-freeze-and-phase0-gate.md)
เกี่ยวข้อง: [ADR-0006](0006-authorization-permission-matrix-and-audit.md), [ADR-0009](0009-local-invite-login-and-device-sessions.md), [ADR-0015](0015-required-member-birth-year.md), [ADR-0052](0052-ui-slice0-design-tokens-and-primitives.md), [ADR-0054](0054-ui-slice2-member-profile-and-life-book-preview.md), [coding-conventions.md](../coding-conventions.md) §6.1, [workflow.md](../agents/workflow.md) §4

## บริบท

ต่อจาก UI slice 2 — slice 3 เริ่มเส้นทาง **auth/login UI** ก่อนผูก backend จริง: หน้า preview สำหรับเข้าสู่ระบบ ตรวจสอบ/ตอบรับคำเชิญ และกู้คืนบัญชี พร้อมสถานะโหลด/ผิดพลาดแบบ generic ตาม ADR-0006; คงกฎ component ย่อย, ข้อมูล/constants/utils/hooks อยู่นอก component และไม่มี `if`/`switch` ใน `.tsx` ของ component/page.

## สิ่งที่ implement

1. **Auth feature (`src/features/auth/`):**
   - Hooks (`'use client'`):
     - `use-passphrase-visibility.ts` — toggle แสดง/ซ่อนรหัสผ่าน (`inputType`, `toggleText`, `toggleLabel`, `toggle`) ไม่ persist
     - `use-preview-form-submit.ts` — prevent default + `showNotice` สำหรับ preview เท่านั้น (ไม่ยิง API)
   - Components:
     - `auth-screen-layout.tsx` — public auth frame เรียบ: brand “Our Roots” + top action + h1/description + children (ไม่ใช้ AppShell/bottom nav)
     - `passphrase-field.tsx` (`'use client'`) — label + input + ปุ่มแสดง/ซ่อน 48px (`aria-label` “แสดงรหัสผ่าน/ซ่อนรหัสผ่าน”) + hint/error (`aria-describedby`/`aria-invalid`)
     - `remember-device-field.tsx` — checkbox “จำอุปกรณ์นี้” พร้อมคำอธิบาย
     - `auth-error-summary.tsx` — error summary กลาง (`role="alert"`, danger soft)
     - `login-preview-form.tsx` (`'use client'`) — ชื่อเข้าใช้ + รหัสผ่าน (toggle) + จำอุปกรณ์ + submit + preview notice + links ไปคำเชิญ/กู้คืนบัญชี
     - `login-error-preview.tsx` — generic error “ชื่อเข้าใช้หรือรหัสผ่านไม่ถูกต้อง” + ไม่เปิดเผยว่ามีบัญชีหรือไม่
     - `login-loading-preview.tsx` — loading status “กำลังตรวจสอบข้อมูลเข้าสู่ระบบ...” + skeleton
     - `invite-inspect-form.tsx` (`'use client'`) — ลิงก์คำเชิญ + รหัสเปิดใช้งาน + submit notice + ลิงก์ไปตัวอย่างผลตรวจสอบ
     - `invite-details-card.tsx` — familyName, memberNickname, roleLabels badges + ปุ่มตอบรับ/เข้าสู่ระบบ
     - `invite-redeem-form.tsx` (`'use client'`) — passphrase ใหม่ + ยืนยัน + submit notice + ลิงก์ผู้ใช้เดิมเข้าสู่ระบบก่อน
     - `invite-invalid-notice.tsx` — generic “คำเชิญไม่ถูกต้องหรือหมดอายุแล้ว”
     - `recovery-form.tsx` (`'use client'`) — ลิงก์/รหัสกู้คืน + passphrase ใหม่ + submit notice
     - `recovery-invalid-notice.tsx` — generic “ลิงก์หรือรหัสกู้คืนไม่ถูกต้องหรือหมดอายุแล้ว”
2. **Preview routes (`src/features/ui-preview/` + `src/app/preview/auth/`):**
   - `constants/auth-preview-content.ts` — nav links 9 หน้า + ข้อมูลคำเชิญตัวอย่าง (`ครอบครัวตัวอย่าง`, `หลานสมหวัง`, `สมาชิกครอบครัว (ผู้ชม)`)
   - `components/auth-preview-shell.tsx` + `auth-preview-nav.tsx` — shell ใช้ `AuthScreenLayout` + nav preview
   - Routes (static 9 หน้า):
     - `/preview/auth/login`, `/preview/auth/login/loading`, `/preview/auth/login/error`
     - `/preview/auth/invite`, `/preview/auth/invite/details`, `/preview/auth/invite/redeem`, `/preview/auth/invite/invalid`
     - `/preview/auth/recovery`, `/preview/auth/recovery/invalid`
   - `/preview/ui` header เพิ่มลิงก์ “ดูตัวอย่างหน้า auth”

## สมมติ/ข้อตัดสินใจของ slice

- ยังไม่ผูก Better Auth/API/session; ฟอร์มเป็น preview: submit ใช้ `usePreviewFormSubmit` เพื่อ preventDefault + แสดงข้อความ “ตัวอย่างฟอร์ม: ยังไม่ส่งข้อมูลจริง...” (ไม่จำลอง login สำเร็จจริง)
- ข้อความ error ของ login/invite/recovery เป็น generic ไม่เปิดเผย وجودบัญชี/ครอบครัว/ชื่อ-member ตาม ADR-0006; หน้า details แสดงข้อมูลได้เฉพาะใน preview (สมมติว่าตรวจ token+code ผ่านแล้ว)
- หน้าคำเชิญ/กู้คืนยังไม่แยก flow ผู้ใช้ใหม่/เดิมเป็นหน้าต่างหาก — redeem form แจ้งให้ผู้ใช้เดิมเข้าสู่ระบบก่อน; ยังไม่มี recovery สำเร็จ/force login ใหม่
- PassphraseField มีปุ่มแสดง/ซ่อน 48px; ข้อความรหัสผ่าน 15–128 ตัวอักษรเป็น hint เท่านั้น ยังไม่ validate จริง; ไม่มี password strength meter
- AuthScreenLayout แยกจาก AppShell (ไม่มี bottom nav/sidebar) และใช้ top action กลับหน้า preview ใน preview pages

## ผลตรวจ local (2026-12-24)

- `pnpm test` → **100 passed / 36 skipped** (unit เดิม; slice นี้เพิ่ม e2e/axe เป็นหลัก)
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build` → ผ่าน (static routes เพิ่ม 9 หน้า)
- `pnpm test:e2e` → **14 passed** (10 เดิม + 4 auth):
  - mobile 390px login: toggle แสดง/ซ่อนรหัสผ่านเปลี่ยน `type` password↔text, จำอุปกรณ์, submit แสดง notice, axe WCAG 2.0/2.1/2.2 A/AA 0 violations, no horizontal overflow
  - viewports 360/390/768/1440: login no horizontal overflow
  - invite details → redeem flow link, redeem form submit notice, recovery form submit notice
  - 8 routes (login loading/error, invite, details, redeem, invalid, recovery, recovery invalid): render ข้อความถูกต้อง + axe 0 violations ทุกหน้า
- Preview: `pnpm dev` หรือ `pnpm build && pnpm start` → `/preview/auth/login` (+ `/loading`, `/error`), `/preview/auth/invite` (+ `/details`, `/redeem`, `/invalid`), `/preview/auth/recovery` (+ `/invalid`)
- หมายเหตุการรัน: ระหว่างทดสอบพบ process `next start` เดิมค้างที่ port 3000 และเสิร์ฟ build เก่าหลัง `pnpm build` จึงหยุด process เดิมแล้วรัน e2e ใหม่ผ่าน 14/14 (ต้อง restart `pnpm start` หากต้องการเปิด preview เอง)

## ข้อจำกัด/งานต่อ

- ยังไม่ผูก API/login/session/invite/recovery จริง; ไม่มี CSRF/cookie/rate-limit/reauth flow จริง; ฟอร์มไม่ validate/ไม่ส่งข้อมูล
- ยังไม่มี flow ผู้ใช้เดิมรับคำเชิญ (login target + redeem), decline, recovery สำเร็จ, session expiry/reauth UI, error summary focus/scroll management
- ยังไม่มี auth route group/root layout แยก public vs protected; ยังไม่มี redirect หลัง login
- ยังไม่มี Firefox/Safari/device จริง, 200% zoom, reduced-motion browser, visual regression, LCP/CLS; automated axe ไม่แทน manual a11y review
- ข้อความ/field บางส่วนเป็น preview; ชื่อ field/route จริงต้องตรวจกับ API contract/IT-004/005 อีกครั้งก่อนผูก backend

## ผลกระทบ

- ไม่แตะ API/DB/schema; เพิ่มเฉพาะ UI components/preview routes/tests/docs
- ขั้นถัดไปหลัง review slice 3: ผูก auth/login/invite/recovery กับ backend Better Auth + routes จริง (หรือ UI slice ถัดไป เช่น tree canvas/React Flow preview)
