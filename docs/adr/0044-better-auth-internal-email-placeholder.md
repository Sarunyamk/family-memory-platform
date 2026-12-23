# Better Auth ใช้อีเมลภายในจำลองสำหรับบัญชีที่ไม่มีอีเมล

วันที่: 2026-12-23; สถานะ: ผู้ใช้ยืนยัน 2026-12-23 หลังผลทดสอบ EV-008 (PROOF-01)

## บริบท

ข้อกำหนด [ADR-0009](0009-local-invite-login-and-device-sessions.md)/[authentication.md](../authentication.md): บัญชีในระบบใช้ชื่อเข้าใช้ + รหัสผ่าน/คำเชิญภายใน ไม่ต้องมี/ไม่ผูกอีเมลจริง. ผลทดสอบ PROOF-01 กับ Better Auth 1.7.31 + Prisma 7 + Neon (EV-008): standard sign-up endpoint ปฏิเสธเมื่อไม่มี field `email` (400 VALIDATION_ERROR); เมื่อสร้างบัญชีผ่าน server-side sign-up ด้วยค่าอีเมลภายในจำลอง `...@local.invalid` + username + รหัสผ่านไทย ระบบทำงานได้ครบ (login ด้วย username, UUID, emailVerified=false, session/revoke, โดยไม่ต้องส่ง/ตรวจอีเมล).

## ข้อตัดสินใจ

- ใช้ **อีเมลภายในจำลองแบบไม่ส่งจริง** (`<opaque>@local.invalid` หรือโดเมนสงวนอื่นที่ไม่สามารถส่งเมลได้) สร้างโดยเซิร์ฟเวอร์เท่านั้น สำหรับ field `email` ที่ Better Auth บังคับ; **ผู้ใช้ไม่ต้องกรอก ไม่เห็น และไม่มีการส่งอีเมล/ยืนยันอีเมล/รีเซ็ตผ่านอีเมล**.
- ค่าอีเมลภายในไม่ใช่ข้อมูลจริง ไม่ใช้เป็น identifier ที่แสดงต่อผู้ใช้; ห้ามคืนใน API projection/log/audit/UI; ห้ามใช้ส่งอีเมลหรือผูกบริการภายนอก; username/User ID เป็น identifier หลัก.
- ปิด public sign-up/email verification/email password reset ของ Better Auth; การสร้างบัญชี/คำเชิญ/activation/recovery ใช้ขั้นตอน SA/Owner + ตารางของเราเอง; production ต้องพิสูจน์ว่า disable sign-up route ได้โดยไม่ขัดการสร้าง User ฝั่งเซิร์ฟเวอร์.
- ถ้าอนาคตต้องการเลิกใช้ field อีเมลจริง ๆ (custom auth/table) ต้องมี ADR ใหม่และพิสูจน์; ไม่เปลี่ยน library/สัญญาเงียบ.

## ผลตามมา

- บันทึกใน [proof-evidence-log.md](../proof-evidence-log.md) EV-008 และ [STATUS.md](../STATUS.md); sync [authentication.md](../authentication.md)/[tech-stack.md](../tech-stack.md) เมื่อ freeze.
- ยังต้องพิสูจน์ต่อ (PROOF-01 gaps): middleware Origin สำหรับ login CSRF, shared rate-limit storage, recovery/invite/activation tables, dual session idle/absolute, การปิด public sign-up.
- **ไม่มี runtime/security proof เพิ่มเติมใน ADR นี้; ไม่ resolve ticket 19/20/21; ไม่เริ่ม scaffold/code ใน repo.**
