# IT-008 — Member/Profile/helper/custodian + relationship/sibling/generation/tree root + Life Book read

Type: implementation task
Status: committed (6 topic commits `297d61f`…`f3e75b5`; CI run `51537732431` success)
Phase: Phase 2–3 / P2
Updated: 2026-12-28
Dependencies: IT-004/005 (auth/invitation), IT-006 (Family/roles/capability/group), IT-007 (audit/idempotency), IT-010 (Media), IT-012 (storage accounting)

> สถานะงาน/งานค้างปัจจุบันดู [docs/STATUS.md](../../docs/STATUS.md) · [docs/PROGRESS.md](../../docs/PROGRESS.md) · [docs/work-plan.md](../../docs/work-plan.md); ไฟล์นี้สรุปขอบเขต/หลักฐานของ IT-008.

## Scope ที่ส่งมอบ (committed)

- Member profile create/list/search/get/update, profile portrait/card images (MediaReference), member-context profile media upload; profile owner/custodian/helper lifecycle, custodian reassignment SA-only pre-owner, helper confirmation after owner binding; invitation `memberId` validation + nickname inspect + atomic owner binding/helper suspension on redeem; helper cleanup on membership removal.
- Member soft delete/restore 30 วัน blind metadata-only (FO/SA/owner), root guard, DeletionLedger/audit; Relationship create/update/delete/restore พร้อม graph invariants/cycle/blood warnings; sibling order PUT; generation fixpoint + override; Family/Group tree root PUT.
- Life Book read endpoint + resolver hook (ต่อ IT-015 เป็น resolver จริง; profile pixels/relative projection ต่อ IT-011/IT-009).
- Evidence: unit 86 passed/33 skipped (+17), IT-008 integration 4/4, full integration 33/33 passed (877.14s on `foundation_dev`), format/lint/typecheck/build/e2e/audit ผ่าน; ADR-0050.

## ต่อยอดที่ทำแล้วภายหลัง

- IT-011 Slice 1 media images/profile manager (ADR-0062), IT-011 2A library/metadata/hide-unhide (ADR-0063), IT-011 2B duplicate detection/profile (ADR-0064), real R2/CORS proof (ADR-0065)
- Member Management UI Slice 1–3B-D (ADR-0066–0073): create/edit + Buddhist year picker, mandatory initial relationships, relationship manager, child-of-couple, create image picker, generation override, member delete/blind restore, helpers/custodian, sibling order
- IT-015 Memories + Life Book real resolver (ADR-0074–0079)

## งานที่ยังเปิด/ข้อจำกัด
- **ADR-0130 (2026-12-28, implemented + committed 1C.0 `d813b47`/`09e9c05`):** Member birth month + day — บังคับ `birthMonth` (1–12 เมื่อระบุปีเกิด) + `birthDay` (ไม่บังคับ, valid per month/leap year) + validation/API/UI/export/tests; legacy `birthMonth=null` อ่านได้แต่ต้องกรอกเมื่อ save (ดู [ADR-0130](../../docs/adr/0130-member-birth-month-required-and-birthday-trigger.md))
- **ADR-0131/0132 (2026-12-28, implemented + committed 1C.1 `98971ab`/`e087461`):** Member `lifeBookColor String?` (optional `#RRGGBB`, null=palette อัตโนมัติ) + migration `20261228010000_it008_member_life_book_color` (applied dev DB) + API create/update/projection + form field native color picker/hex/preview/clear + WCAG luminance auto text tone + shelf/overlay display; Life Book Shelf M6.8 override (dark shelf only, no list, gesture-only tablet/mobile, live leaf, flush plank) — ดู [ADR-0131](../../docs/adr/0131-motion-life-book-shelf-and-fullscreen-book.md), [ADR-0132](../../docs/adr/0132-member-life-book-color.md)

- Purge หลัง 30 วัน / trash list endpoint / scheduler รอ Ops20/IT-019; public trash list endpoint ไม่มีใน v1
- IT-011 Slice 2C consent-hold flow/cleanup/audience; Member UI upload on create/unsaved warning; IT-009 Tree UI refinements/perf/device proofs
- Runtime proofs (R2/HEIC/device, Vercel/free-tier/capacity, multi-instance concurrency) ยังเป็น Phase 6 gates — real Neon dev DB `foundation_dev` ใช้ integration เท่านั้น
- ข้อจำกัด authorization/representation ของ sibling/generation/tree-root ตาม ADR-0050; audit actions ใหม่ตามที่บันทึกไว้

