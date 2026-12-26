# ADR-0090 — IT-015 Slice 6D-B3a-3: Edit draft cover media in detail form

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`81a1085`) — implemented + local checks; ไม่มี migration ใหม่
เกี่ยวข้อง: [ADR-0089](0089-it015-slice6d-b3a-2-draft-event-date-edit-ui.md)

## การตัดสินใจ

- เพิ่มส่วน Cover Media ใน `MemoryDraftMetadataForm`: preview ผ่าน `MediaImage`, ปุ่ม `เลือกรูปปกจากคลังสื่อ` เปิด `MediaLibraryPicker`, ปุ่ม `ล้างรูปปก`; ส่ง `coverMediaId` (`mediaId` หรือ `null`) ผ่าน `PATCH /draft` เดิมพร้อม `expectedDraftRevision`
- `DraftMetadataField` เพิ่ม `coverMediaId`; loader/page ส่ง `draft.coverMediaId` เป็นค่าเริ่มต้น; server ยังตรวจ eligibility ของสื่อ
- Evidence: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**229 passed / 46 skipped**), `pnpm build` ผ่าน; **ยังไม่ได้รัน browser smoke ของ cover picker/edit** — อัปเดต 2026-12-26: browser smoke (picker/clear/save) ผ่านแล้ว ดู [ADR-0093](0093-it015-slice6d-closure-verification.md)
