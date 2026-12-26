# ADR-0088 — IT-015 Slice 6D-B3a-1: Edit draft audience on detail form

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`c87d28f`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0077](0077-it015-slice4-published-editions-lifecycle-and-life-book.md)

## การตัดสินใจ

- เพิ่ม select `ผู้ชม` (Family หรือหนึ่งกลุ่มของ Family) ใน `MemoryDraftMetadataForm`; loader โหลด `groups` ของ Family; ส่ง `audience` ผ่าน `PATCH /draft` เดิมพร้อม `expectedDraftRevision`; published edition ยังไม่เปลี่ยนจน publish ใหม่
- Evidence: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` ผ่าน; ยังไม่ได้รัน browser smoke สำหรับ audience edit/ยังไม่รวม event date/cover/conflict handling
- อัปเดต 2026-12-26: browser smoke ของ audience edit ผ่านแล้ว — ดู [ADR-0093](0093-it015-slice6d-closure-verification.md)
