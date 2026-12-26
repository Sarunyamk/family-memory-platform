# ADR-0089 — IT-015 Slice 6D-B3a-2: Edit draft Event Date in detail form

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`200d220`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0088](0088-it015-slice6d-b3a-1-draft-audience-edit-ui.md)

## การตัดสินใจ

- เพิ่มช่อง Event Date ใน `MemoryDraftMetadataForm`: precision unknown/year/month/day (พ.ศ.) + ปี/เดือน/วันตาม precision
- `DraftMetadataField` เพิ่ม eventPrecision/eventYear/eventMonth/eventDay; payload ส่ง `eventDate` ผ่าน `PATCH /draft` เดิมพร้อม `expectedDraftRevision`; validate ด้วย `updateMemoryDraftInputSchema`
- published edition ไม่เปลี่ยนจน publish ใหม่; ยังไม่รวม cover media edit
- Evidence: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` ผ่าน; **ยังไม่ได้รัน browser smoke ของ event date edit** — อัปเดต 2026-12-26: browser smoke ผ่านแล้ว ดู [ADR-0093](0093-it015-slice6d-closure-verification.md)
