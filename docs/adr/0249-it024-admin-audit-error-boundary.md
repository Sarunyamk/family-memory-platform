# ADR-0249 — IT-024 increment 17: Admin audit route error boundary

วันที่: 2027-01-03
สถานะ: implemented + verified + committed 2027-01-03 (code `875e139`; docs commit แยก topic)
เกี่ยวข้อง: [ADR-0248](0248-it024-audit-auto-refresh.md), [ADR-0245](0245-it024-audit-server-error-focus.md), [ADR-0236](0236-it024-admin-platform-audit-viewer-ui.md), [work-plan.md](../work-plan.md)

## บริบท / ขอบเขต

- `/admin/audit` ไม่มี route-level error boundary — หาก loader/server component โยน error จะตกไปที่ default error handling ของ Next (ไม่มี root `error.tsx` ในโปรเจกต์) และไม่มีข้อความไทย/ปุ่ม retry ที่เหมาะกับหน้า audit (ADR-0245 ระบุ page/SSR error เป็นข้อจำกัด)
- หน้า `/families/[familyId]/audit` ถูกครอบด้วย `src/app/families/[familyId]/error.tsx` อยู่แล้ว แต่ admin audit ยังไม่มี
- รอบนี้เพิ่ม **error boundary สำหรับ `/admin/audit`** — **ไม่มี schema/migration/dependency/API route contract/Worker/API backend change และไม่แก้ loader/query ปกติ**
- ไม่อยู่ในรอบนี้: error boundary ของ root layout/admin segment อื่น, browser-level simulated server render error, actor username resolution, retention/purge

## การตัดสินใจ / Implementation

1. **Error boundary:** เพิ่ม `src/app/admin/audit/error.tsx` (`"use client"` ตามข้อกำหนด Next.js error boundary) รับ `{ error, reset }`:
   - แสดง `Card` ภาษาไทยด้วย `ADMIN_AUDIT_CONTENT.loadErrorTitle` / `loadErrorDescription`
   - ปุ่ม “ลองใหม่อีกครั้ง” (`Button` type button onClick `reset`) และลิงก์ “กลับไปหน้าบัญชี” (`/account`)
   - ใช้ layout เดียวกับ `src/app/families/[familyId]/error.tsx` (standalone `main` + `max-w-2xl`)
2. **Content:** เพิ่ม `ADMIN_AUDIT_CONTENT.loadErrorTitle`, `loadErrorDescription`, `loadErrorRetryLabel` (ใช้ `backToAccountLabel` เดิม)
3. **Tests:** เพิ่ม `src/app/admin/audit/error.test.tsx` — `renderToStaticMarkup` ตรวจข้อความ error ไทย, ปุ่ม retry, ลิงก์ `/account`; browser smoke เดิมรัน regression ยืนยันหน้า `/admin/audit` ปกติยังทำงานครบ

## ไฟล์

- `src/features/audit/constants/audit-content.ts`
- `src/app/admin/audit/error.tsx` (ใหม่)
- `src/app/admin/audit/error.test.tsx` (ใหม่)
- Docs: ADR-0249, README/STATUS/PROGRESS/work-plan/shared-code-registry/implementation-tasks-draft
- **ไม่มี:** schema/migration/dependency/API route contract/Worker/backend change

## หลักฐาน

- `pnpm format:check` ผ่าน
- `pnpm lint` ผ่าน 0 warnings
- `pnpm typecheck` ผ่าน
- Targeted tests **9 files / 25 tests passed** (audit 8 files / 24 + admin audit error 1)
- `pnpm test` **802 passed / 79 skipped** (261 passed / 26 skipped files)
- `pnpm build` ผ่าน (route error boundary compile ผ่าน)
- Browser smoke regression `smoke-admin-audit-ui.mjs` — **PASS run16**: flow เดิมทั้งหมดยังผ่าน (filters, URL/reload, validation, clear focus, manual refresh, server error focus/retry, invalid URL canonicalization, keyboard Tab/Enter, 200% zoom, auto refresh); axe **11 states 0 violations**, overflow **4 checks 0**, pageErrors 0; cleanup users/memberships/rateLimit = 0; server log ไม่มี secrets
- `git -c core.whitespace=cr-at-eol diff --check` — clean

## ข้อจำกัด / ต่อไป

- ครอบคลุม error ที่เกิดใน segment `/admin/audit` (page/loader); error ใน root layout หรือ admin segment อื่นยังไม่ครอบคลุม; `/families/[familyId]/audit` ใช้ error boundary กลางของ family (`โหลดข้อมูลครอบครัวไม่สำเร็จ`) ไม่ใช่ข้อความเฉพาะ audit
- ยังไม่ได้ทดสอบ error boundary ด้วยการทำให้ server render โยน error จริงใน browser — ตรวจผ่าน unit static markup + `pnpm build` + regression smoke เท่านั้น; ปุ่ม retry เรียก `reset()` ของ Next ซึ่งจะลอง render ใหม่ (ถ้า error เกิดซ้ำจะแสดง boundary เดิม)
- ไม่แสดง `error.digest`/ข้อความ exception ให้ผู้ใช้ (เลี่ยงการรั่วข้อมูล); `error` prop รับไว้ตาม signature แต่ไม่ใช้
- ยังไม่ทำ visibilitychange catch-up/persist auto-refresh toggle, cursor/limit ใน URL, actor username resolution, retention/purge/export, full e2e/Firefox/Safari/device
- งาน IT-016/IT-018/IT-017 list route/cancel/Ops/deploy ยังค้างตามเดิม
