# Audit tiers และขอบเขต capability guard

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน D3 และ D4 ใน Phase 0 sign-off 2026-12-22

## D3 — Audit tiers

- **Tier 1 (ADR บังคับ)** + **Tier 2 (ข้อเสนอเพิ่ม)** เก็บครบ
- **Tier 3** เก็บเฉพาะ `export_deny` และ `blind_restore_denied`
- **denied/failed** บันทึกเฉพาะกรณี security/privacy-sensitive; ไม่เก็บ failed validation ทั่วไป (ลด noise/พื้นที่และไม่ให้ audit กลายเป็น enumeration channel)
- คงกติกาเดิม: audit retention 1 ปี; FO เห็นเฉพาะ Family ตน/SA เห็นทั้งหมด; ไม่มี body/secret/URL/ไฟล์; replay idempotent ไม่สร้าง audit ซ้ำ

รายการ event/field ยังต้อง freeze ชื่อและ schema สุดท้ายใน [api-audit-events-draft.md](../api-audit-events-draft.md); Tier 1+2 catalog ต้องครบก่อน implementation.

## D4 — Guard audit `CAP-OV-13/14`

ยืนยันข้อเสนอ A ตาม ADR เดิม:

- capability allow/deny มีผลเฉพาะเส้นทาง capability; **ไม่ตัด** baseline ของสมาชิก (ดู Member Profile/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเอง) และไม่ตัด creator/object-owner/module ownership rights
- `graph.manage`/`family_editor` **ไม่ให้ blind restore**; blind restore เป็น FO/SA ตาม scope หรือเจ้าของ/ผู้มีสิทธิ์เดิมตาม ADR-0007/OQ-09
- การจำกัด creator/ownership ต้องใช้กฎ ownership/module แยกในอนาคต ไม่ใช้ capability deny อ้อม

บันทึกใน [api-capability-contract.md](../api-capability-contract.md); enum/field/role-preset mapping และ audit schema ยังต้อง freeze ก่อน implementation

## สิ่งที่ยังต้องทำ

- อัปเดต audit catalog/capability contract/contract tests ตามผลนี้
- Ops20: immutable storage/purge/retention; QA21: audit read scope/redaction/deny tests
- **ไม่มี runtime/security proof ใน ADR นี้; ไม่ resolve ticket 19/20/21**
