# ADR-0083 — IT-015 Slice 6D-B1: Edit draft metadata on the detail page

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`4ae003a`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0082](0082-it015-slice6d-a-create-memory-draft-ui.md), [ADR-0077](0077-it015-slice4-published-editions-lifecycle-and-life-book.md)

## การตัดสินใจ

- เพิ่มส่วน `แก้ไขข้อมูลฉบับร่าง` บนหน้า `/families/[familyId]/memories/[memoryId]` แสดงเมื่อ `detail.draft !== null` และสถานะไม่ใช่ archived (ผู้สร้าง/FO ที่มีสิทธิ์ draft)
- ฟอร์ม `MemoryDraftMetadataForm` + `useMemoryDraftMetadataForm`: แก้ title, description, category, theme, format พร้อม `expectedDraftRevision` → `PATCH /api/families/{familyId}/memories/{memoryId}/draft` (K1 optional) → สำเร็จแสดง notice + `router.refresh()`; ข้อผิดพลาดแสดงข้อความ API; key form ตาม `draftRevision` เพื่อ sync ค่าใหม่หลัง refresh
- ไม่แก้ published edition: การแก้มีผลเฉพาะ working draft (published snapshot เปลี่ยนเมื่อ publish ใหม่); archived ไม่แสดงฟอร์ม; ยังไม่รวม event date/audience group/cover/upload/scenes/tags ใน increment นี้
- ใช้ `TextField`, `TextAreaField`, `Button`, native select กับ `TEXT_FIELD_INPUT_CLASSES`; ไม่มี raw hex/`if (`/`switch (` ใน `.tsx`

## ไฟล์

- `src/features/memories/{constants/memories-content.ts,utils/request-update-memory-draft.ts,hooks/use-memory-draft-metadata-form.ts,components/memory-draft-metadata-form.tsx}`
- `src/app/families/[familyId]/memories/[memoryId]/page.tsx`
- Docs: ADR-0083, spec/STATUS/PROGRESS/README/shared-code-registry

## หลักฐาน

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` → ผ่าน
- Browser smoke production build + dev DB (sample `ทริปเชียงใหม่`): ฟอร์มแสดง, แก้ title + category → บันทึก → notice `บันทึกข้อมูลฉบับร่างแล้ว`, API draft title เปลี่ยน, published title ยังคงเดิม, คืน draft title เดิมผ่าน API สำเร็จ, `pageerror` ว่าง
- ไม่ได้ทดสอบ validation error UI, event date/audience/cover edits, mobile 390, axe, e2e/integration

## ข้อจำกัด / งานถัดไป

- ยังไม่มี UI แก้ event date/audience/cover, จัดการฉาก/แท็ก/self-untag, upload สื่อ, album/scene player, conflict handling
- งานถัดไป: IT-015 Slice 6D-B2 — scenes/tags editing + media picking/upload + player
