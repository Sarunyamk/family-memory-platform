# ADR-0093 — IT-015 Slice 6D closure: audience, Event Date, and cover picker browser smoke

วันที่: 2026-12-26
สถานะ: verified + เอกสารอัปเดต — working tree รอตรวจ/อนุมัติก่อน commit; ไม่มี code/migration change
เกี่ยวข้อง: [ADR-0088](0088-it015-slice6d-b3a-1-draft-audience-edit-ui.md), [ADR-0089](0089-it015-slice6d-b3a-2-draft-event-date-edit-ui.md), [ADR-0090](0090-it015-slice6d-b3a-3-draft-cover-media-edit-ui.md), [ADR-0091](0091-it015-slice6d-b3b-self-untag-tag-consent-ui.md), [ADR-0092](0092-it015-slice6d-b3c-conflict-refresh-mobile-axe.md)

## การตรวจปิด Slice 6D

 Targeted browser smoke production build + dev DB บนหน้า detail (`ทริปเชียงใหม่`) ปิดช่องว่าง browser smoke ของงาน B3a ที่ค้างอยู่:

- **Audience edit (B3a-1):** เปลี่ยน draft audience จาก `family` → กลุ่ม `สาขาบ้านสวน` (`c74d3861-fe65-4845-8428-083d994509b1`) แล้วบันทึก → `PATCH /draft` 200, `draft.audience = {type:"group", groupId}`, published snapshot ไม่เปลี่ยน
- **Event Date edit (B3a-2):** เปลี่ยน precision เป็น `month` ปี พ.ศ. 2568 เดือน 11 แล้วบันทึก → `PATCH /draft` 200, `draft.eventDate = {precision:"month", year:2568, month:11}`, published snapshot ไม่เปลี่ยน
- **Cover media picker (B3a-3):** เปิด `MediaLibraryPicker` จาก `เลือกรูปปกจากคลังสื่อ` เลือกสื่อจริง `35d97fab-8765-46e0-b134-c0570be4334a` → ปุ่ม `ล้างรูปปก` ปรากฏ → บันทึก 200, `draft.coverMediaId = mediaId`, published snapshot ไม่เปลี่ยน; กด `ล้างรูปปก` + บันทึก 200 → `draft.coverMediaId = null`
- ไม่มี page errors; restore fixture memory draft fields (`draftRevision`, audience, event date, coverMediaId) + rateLimit หลัง smoke ครบ (published edition ไม่ถูกแก้)

## สรุปสถานะ Slice 6D

- UI 6D ครบทุกส่วนที่วางไว้: create draft, edit metadata/tags/audience/event date/cover, scene manager (picker/edit/delete/reorder/upload/cancel), scene player, lifecycle/delete actions, self-untag/tag-consent actions, revision-conflict refresh; targeted browser smoke ผ่านครบ (B3a, B3b, B3c, B2b2b1 real R2 upload/cancel/video)
- **ยังไม่ได้ทำ/ยังเปิด:** full e2e/integration suites, axe ทุกหน้า/ทุก state (ตรวจเฉพาะหน้า detail), device/HEIC/R2 production proof, production/proof migration deploy, R2 orphan test objects cleanup, Motion backlog §15

## Evidence

- smoke script: production build + dev DB (`tmp_tree_ui_owner_my1ly9ig`), fixture restored; ไม่มีการแก้ source code ในรอบนี้
- `git status`: เอกสารเท่านั้น (ADR-0093, spec/STATUS/PROGRESS/README, ADR-0088/0089/0090 notes)
