# Capsule ที่ถูกยกเลิกหลังลบ Family — เก็บเป็น cancelled draft ของเจ้าของเดิมเท่านั้น

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน D1 (A1-editable) ใน Phase 0 sign-off 2026-12-22

> **อัปเดต 2026-12-22 ([ADR-0042](0042-cancelled-capsule-no-new-media-v1.md)):** v1 ไม่รับอัปโหลด/เพิ่มสื่อใหม่ใน cancelled draft หลังลบ Family; เจ้าของแก้ข้อความ/ลบ-จัดลำดับ-เก็บสื่อเดิมได้เท่านั้น; กฎ D1 อื่นคงเดิม.

## ข้อตัดสินใจ

เมื่อ sealed Capsule ยังไม่ถึงกำหนดเปิดและ Family ถูกลบไปแล้ว หากเจ้าของเดิมที่ยัง active ใช้สิทธิ์ยกเลิก Capsule นั้น:

- เก็บเป็น **cancelled/draft record ส่วนตัวของเจ้าของเดิมเท่านั้น** (owner-only) — เจ้าของเดิมที่ active ยังดู แก้ข้อความ/สื่อ และลบถาวรได้
- **ไม่ re-seal, ไม่เพิ่มผู้รับ, ไม่ฟื้น Family เดิม, ไม่เปิด/แจ้งเตือนตามกำหนดเดิม**; ไม่มี notification หรือการเปิดอัตโนมัติเมื่อถึงเวลาเดิม
- ยังนับเป็นโควตา Capsule จนกว่าจะลบถาวร และคืนโควตาเมื่อลบถาวร
- เก็บไว้จนกว่าเจ้าของจะลบ; ไม่มี auto-purge/auto-open ตามกำหนดเดิม
- ลบถาวรแล้วกู้คืนไม่ได้ (ไม่คืนผ่าน backup/deletion ledger) และไม่คืนสิทธิ์/เนื้อหาให้ผู้อื่น

กติกา OQ-08 อื่นยังคงเดิม: sealed Capsule ที่ยังไม่ถึงกำหนดถูกเก็บพร้อมรายชื่อผู้รับเดิมหลัง Family ถูกลบ; ผู้รับที่เป็น User เดิม active ยังเปิดได้เมื่อถึงกำหนดแม้ไม่มี membership ของ Family เดิม; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ถ้าไม่มีผู้รับที่ใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; export/backup ไม่เปิด body ก่อนเวลา

## ผลตามมาและสิ่งที่ยังต้องทำ

- บันทึกใน [api-capsule-restore-mechanism.md](../api-capsule-restore-mechanism.md) และ [time-capsule.md](../time-capsule.md); sign-off ที่ [api-signoff-sheet.md](../../.scratch/product-docs/api-signoff-sheet.md)
- ยังต้อง freeze schema/field/ตาราง/route (RF-04/RF-05/RF-09), purge scheduler/no-recipient detection, audit/cleanup, backup/restore deletion ledger และพิสูจน์กับ Ops20/QA21/OQ-11/OQ-12
- **ไม่มี runtime/security/QA/Ops proof ใน ADR นี้; ไม่ resolve ticket 19/20/21**
