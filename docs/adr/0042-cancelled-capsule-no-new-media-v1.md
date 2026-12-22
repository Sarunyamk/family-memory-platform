# Cancelled Capsule draft หลังลบ Family — v1 ไม่รับอัปโหลดสื่อใหม่

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน 2026-12-22 (รายละเอียดเพิ่มเติมของ D1/ADR-0036)

## ข้อตัดสินใจ

- Capsule ที่ถูกยกเลิกหลัง Family ถูกลบ (owner-only cancelled draft ตาม ADR-0036) ใน v1: เจ้าของเดิมที่ active **แก้ข้อความ, ลบ/จัดลำดับ/เก็บสื่อเดิมของ Capsule ได้** แต่ **เพิ่ม/อัปโหลดรูปหรือวิดีโอใหม่ไม่ได้**.
- ไม่มีเส้นทางอัปโหลดใหม่สำหรับ preserved capsule/Capsule ที่ Family ถูกลบใน v1 (ไม่มี `/api/me/capsules/{id}/media-uploads` หรือเทียบเท่า); การแก้ `mediaIds` ทำได้เฉพาะเลือก/ลบ/เรียงจากไฟล์เดิมที่ Capsule เคยมีและยังมีสิทธิ์ใช้อยู่.
- ไม่ re-seal/เพิ่มผู้รับ/ฟื้น Family/เปิดหรือแจ้งตามกำหนดเดิม; นับโควตาจนลบ; ลบถาวรแล้วกู้คืนไม่ได้ (กฎ ADR-0036 เดิมยังครบ).
- ถ้าในอนาคตต้องการให้อัปโหลดสื่อใหม่เข้า cancelled draft ต้องมี ADR/ข้อกำหนดพื้นที่-โควตา (Owner/ระบบ) และ route/upload context ใหม่ก่อน.

## ผลตามมา

- อัปเดต [api-capsule-restore-mechanism.md](../api-capsule-restore-mechanism.md) §2.1, [api-route-freeze-inventory.md](../api-route-freeze-inventory.md) RF-11, [api-enums-fields-draft.md](../api-enums-fields-draft.md), [ux-flows-draft.md](../ux-flows-draft.md), checklists/tickets.
- **ไม่มี runtime/QA proof; ไม่ resolve ticket 19/20/21; ไม่เริ่ม code.**
