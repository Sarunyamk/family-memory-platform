# ADR-0082 — IT-015 Slice 6D-A: Create memory draft page

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`3a86ca0`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0081](0081-it015-slice6c-lifecycle-delete-actions-ui.md), [ADR-0077](0077-it015-slice4-published-editions-lifecycle-and-life-book.md)

## การตัดสินใจ

- เพิ่ม route `/families/[familyId]/memories/new` (Server Component, `force-dynamic`) + CTA `สร้างความทรงจำ` บนหน้ารายการ
- ฟอร์ม client `MemoryCreateForm` + `useMemoryCreateForm`: title, description, event date precision unknown/year/month/day (ปี/เดือน/วัน), category, theme, format, audience (Family หรือ group จากรายการ group ของ Family)
- Validate client ด้วย `createMemoryInputSchema` (zod เดิม) → ส่ง `POST /api/families/{familyId}/memories` → สำเร็จ navigate ไปหน้า detail ฉบับร่าง; error แสดงข้อความรวม
- ใช้ primitives เดิม `TextField`, `TextAreaField`, `Button`, `ButtonLink`; native select ใช้ `TEXT_FIELD_INPUT_CLASSES`; ไม่มี raw hex/`if (`/`switch (` ใน `.tsx`

## ไฟล์

- `src/app/families/[familyId]/memories/new/page.tsx`
- `src/features/memories/{components/memory-create-form.tsx,hooks/use-memory-create-form.ts,utils/request-create-memory.ts,constants/memories-content.ts,types.ts}`
- `src/app/families/[familyId]/memories/page.tsx` (CTA)
- Docs: ADR-0082, spec/STATUS/PROGRESS/README/shared-code-registry

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` → ผ่าน
- Browser smoke production build + dev DB: CTA `สร้างความทรงจำ` → `/memories/new`, กรอก title/description/precision year 2568/category travel → submit → detail ฉบับร่างแสดง title/`พ.ศ. 2568`/ข้อความแจ้งร่าง; ลบ draft ทดสอบผ่าน API 204; `pageerror` ว่าง; ข้อมูลตัวอย่าง 2 รายการคงอยู่
- ไม่ได้ทดสอบ group audience invalid/validation error UI, mobile 390 ของฟอร์ม, axe, e2e/integration

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI แก้ metadata/เพิ่มฉาก/แท็ก/self-untag/upload/player; ฟอร์มสร้างยังไม่รองรับเลือกแท็ก/cover/upload (ทำผ่าน detail/editor ถัดไป)
- งานถัดไป: IT-015 Slice 6D-B — edit draft metadata + scenes/tags + player
