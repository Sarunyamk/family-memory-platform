# Inactive ระงับการเข้าใช้ โดยคงข้อมูลครอบครัวทั้งหมด

ผู้ใช้ยืนยันเมื่อ 2026-12-18 ว่า “ปิดบัญชี หรือ โดย unactive ก็แค่เข้าใช้งานlogin ไม่ได้ แต่ ทุกอย่าง ยังอยู่เหมือนเดิม” จึงกำหนด Account Deactivation เป็นการเปลี่ยนสถานะ User ให้เข้าใช้ไม่ได้ ไม่ใช่การลบ User/Member/Profile หรือการทำให้เนื้อหาไม่ระบุตัวตน

## Decision

- User ที่ Inactive login ไม่ได้และ session เดิมทุกเครื่องถูกเพิกถอน; API/realtime ตรวจสถานะปัจจุบัน ไม่ปล่อยให้ session จำเครื่องใช้ต่อได้ และ recovery/reset ปกติไม่เปิดสถานะกลับเอง
- คง User/Member linkage, ชื่อเล่น/ฉายา รูป ประวัติ relationships, roles/memberships และเนื้อหาทุกชนิดเดิม รวมเครดิตผู้สร้าง/การ tag และผู้ชม ไม่มี purge timer หรือการแทนชื่อเป็น “อดีตสมาชิก” เพียงเพราะ Inactive
- ผู้ใช้อื่นที่มีสิทธิ์เดิมยังเห็นข้อมูลตาม visibility เดิม; ไม่ขยายสิทธิ์ดู private หรือ sealed Capsule ให้ใครเพราะเจ้าของ Inactive และไม่เปิดไฟล์ที่ไม่มีสิทธิ์
- Super Admin จัดการสถานะบัญชีตามอำนาจ User-management เดิม; เปิด Active อีกครั้งไม่คืน session เก่า ต้อง login ใหม่และตรวจสิทธิ์ที่ยังมีอยู่ในเวลานั้น ไม่คืนสิทธิ์ที่ถูกถอดระหว่าง Inactive
- ข้อยกเว้นที่ผู้ใช้ยืนยันภายหลัง: ห้ามระงับ/ถอด Super Admin คนสุดท้ายตาม [ADR-0012](0012-last-active-super-admin-protection.md) ส่วน membership/กลุ่มใช้ [ADR-0013](0013-family-membership-and-group-exit.md) ไม่เปิด self-leave Family ใหญ่
- Expiry/cleanup ของ session/token ชั่วคราวยังทำได้ตามกฎความปลอดภัย ไม่ถือเป็นการลบข้อมูลครอบครัว; media/preview/thumbnail URL ที่ออกไปแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังระงับ/ถอนสิทธิ์ (ยืนยัน 2026-12-22) และ export download ตรวจสิทธิ์/ตัดได้ทันทีทุกครั้งที่โหลด; ไม่ถือว่าลบข้อมูลครอบครัว
- การออกจาก Family, ขอซ่อน/ถอน consent/ลบข้อมูล และ Soft Delete/Purge เป็นอีก action ตามกฎเดิม; ห้ามใช้ปุ่ม Inactive ทำงานลบเหล่านี้โดยอัตโนมัติ

## Supersession

แทนที่ข้อความ ADR-0007 เรื่องลบ/ซ่อนข้อมูลโปรไฟล์และเปลี่ยนชื่อผู้สร้างในกรณี “ปิดบัญชี” ที่หมายถึง Inactive เท่านั้น ไม่ยกเลิกสิทธิ์ร้องขอลบ/ซ่อน; Super Admin คนสุดท้ายยืนยันแล้วตาม ADR-0012 และ membership/ownership ตาม ADR-0013 ส่วน infrastructure recovery runbook ยังคงอยู่ใน ops

หลักฐานและงานที่เหลือ: [ชีวิตบัญชี/คำเชิญ](../../.scratch/product-docs/issues/11-auth-invite-multifamily.md)
