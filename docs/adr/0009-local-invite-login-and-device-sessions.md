# เข้าใช้ด้วยคำเชิญรายคน รหัสส่วนตัว และ session จำเครื่อง

ผู้ใช้ต้องการให้ญาติสูงอายุเข้าใช้ง่าย ไม่ผูก LINE/อีเมล/บัญชีภายนอก และมอบหมายให้ agent เลือกวิธีที่สมดุลความง่ายกับความปลอดภัยเมื่อ 2026-12-18 จึงเลือกบัญชีที่ผู้ดูแลสร้าง ลิงก์เชิญรายคนร่วมกับรหัสเปิดใช้ชั่วคราวแยกช่องทาง ตั้ง passphrase ส่วนตัว และเลือกจำเครื่องได้สูงสุด 30 วัน รายละเอียด/ค่าเริ่มต้นและเกณฑ์ตรวจรับอยู่ใน [authentication spec](../authentication.md)

ข้อนี้แทน passwordless/email OTP/magic-link assumptions เดิมสำหรับวิธีเข้าใช้หลัก: ไม่มีการเปิดรายชื่อ User ทั้งหมดบน public login, ไม่มีสมัครเอง/รหัสร่วมครอบครัว และไม่ใช้ PIN สั้นเป็น credential ถาวร เก็บเพียง password hash ใน auth storage ไม่เก็บรหัสจริงใน Member Profile/URL/log; การเปลี่ยน auth method ไม่ให้สิทธิ์สร้าง User แก่ Owner เพิ่มจาก ADR-0006

**คำชี้แจง 2026-12-22:** เมื่อ Family Owner เชิญ User เดิมเข้า Family Owner ต้องระบุ **ชื่อเข้าใช้ (username) แบบตรงตัว** ที่รู้เอง; ไม่มี list/search/directory/partial match ข้าม Family และถ้าไม่พบ/Inactive/ไม่มีสิทธิ์ให้ตอบ generic “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่บอกว่าบัญชีมีจริง; คำเชิญผูก Family/Member/role และผู้รับใช้บัญชีเดิมยอมรับโดยไม่ตั้ง/รีเซ็ตรหัส. การสร้าง User ใหม่ยังเป็นของ Super Admin เท่านั้น

> **อัปเดต 2026-12-24:** นโยบายรหัสผ่านเปลี่ยนเป็นภาษาอังกฤษ ASCII printable 8–128 ตัวอักษร ไม่รับภาษาไทย/Unicode อื่น ตาม [ADR-0058](0058-english-only-passphrase-minimum-8.md); ข้อตัดสินใจอื่นของ ADR นี้คงเดิม

## Considered Options

- Email OTP/magic link — เพิ่มภาระหาอีเมลสำหรับผู้สูงอายุ ไม่ตรงความต้องการล่าสุด
- LINE/social login — ไม่เลือกตามความต้องการไม่ผูกข้อมูลกับบัญชีภายนอก ไม่ได้สรุปว่าบริการเหล่านั้นไม่ปลอดภัย
- Public dropdown + PIN รายคน — ใช้ง่ายแต่เปิดเผยรายชื่อและ PIN สั้นเดาง่ายกว่า; ให้จำชื่อบัญชีเฉพาะเครื่องที่เคยใช้แทน
- ลิงก์ถาวรที่เปิดอ่าน/แก้ได้เลย — ส่งต่อแล้วใช้งานแทนได้และเพิกถอนราย session ยาก ไม่เลือก

## Consequences

ผู้ดูแลต้องยืนยันผู้รับและช่วย recovery เมื่อไม่มีอีเมล/บัญชีภายนอก; session จำเครื่องช่วยลดการพิมพ์ แต่เครื่องที่ถูกปลดล็อกอาจถูกใช้แทน ต้องมี revoke/reauth งานสำคัญ การรองรับ auth schema แบบไม่มี email ต้องพิสูจน์ก่อน implementation โดยยังไม่เลือก library ใน Phase 0

ผู้ใช้ยืนยันตนเป็น Super Admin คนเดียวก่อน จึงมี private bootstrap และ one-time offline recovery codes ตาม authentication spec; ขั้นตอนกู้ผ่านเจ้าของ infrastructure เมื่อ codes สูญหายต้องเขียน/ทดสอบใน ops ส่วน account lifecycle/หลาย Family/last-owner ยังอยู่ใน [ticket บัญชี/คำเชิญ](../../.scratch/product-docs/issues/11-auth-invite-multifamily.md) ไม่ถือว่า ADR นี้ปิด ticket ทั้งหมด
