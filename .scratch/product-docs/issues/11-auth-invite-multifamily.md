# 11 — ชีวิตบัญชี การเชิญ และหลายครอบครัวต่อผู้ใช้

Type: grilling
Status: claimed
Blocked by: 02, 07, 22
Created: 2026-12-17

## Progress

- Owner: main agent (HITL grilling + domain-modeling)
- Claimed: 2026-12-18
- Scope: account/invitation lifecycle; existing roles and zero-budget constraint remain in force
- Confirmed: Viewer self-profile exception; user delegated easy/secure login choice; local invite+activation/passphrase/session selected; user is sole Super Admin initially
- Next action: close remaining account/Family lifecycle (creation permission semantics, switching/leave/suspend/fields after account closure), then resolve the whole ticket only when complete; operational recovery runbook goes to ops

### Round 1 — คำถามเดิมและผลตอบรับ

1. Email OTP ยังไม่ยืนยัน: ผู้ใช้ต้องการข้อเสนอสำหรับผู้สูงอายุที่ไม่ใช้อีเมล/เก็บเพียงชื่อเล่นและฉายา ให้ประเมินทางเลือกไม่บังคับอีเมล ยังไม่เลือก library/provider
2. ผู้ใช้เห็นด้วยให้ Viewer แก้ basic Member Profile และรูปของตัวเองได้ ยกเว้น relationships/คนอื่น บันทึก [ADR-0008](../../../docs/adr/0008-viewer-self-member-profile-edit.md) แล้ว
3. ผู้ใช้ขอรอข้อ 1 ชัดเจนก่อน จึงยังไม่ยืนยันวิธีเชิญ/กดยอมรับ/การผูกกับอีเมล

หลังได้คำตอบ ต้องคุยต่อเรื่อง bootstrap Admin/User แรก, session/logout/change email, invitation expiry/resend/revoke/Member linking, Family switching/creation permission, leave/suspend/last-owner และ fields หลังปิดบัญชี จึงยังห้าม resolve ticket จากคำตอบรอบแรกอย่างเดียว

## Question

คำถามด้านล่างเป็น scope เริ่มต้น แนวทาง email/passwordless ที่ถูกแทนแล้วให้อ่าน [ADR-0009](../../../docs/adr/0009-local-invite-login-and-device-sessions.md) และ [authentication](../../../docs/authentication.md) เป็นปัจจุบัน; ไม่กลับไปถามให้เลือก OTP/LINE ซ้ำ

ออกแบบ flow บัญชีและคำเชิญบนข้อเท็จจริงจาก ticket 02 (HITL):

- วิธีเข้าสู่ระบบ: email OTP อย่างเดียว, magic link อย่างเดียว หรือทั้งสอง; ไม่มีรหัสผ่าน; passkey ภายหลัง; อายุ session, การออกจากระบบทุกอุปกรณ์, การผูกอีเมลเปลี่ยนอีเมล
- การสร้างFamily แรก: ผู้สร้างเป็น Owner, จำกัดจำนวน Family ต่อบัญชีหรือไม่, การสลับ Family ใน UI, สถานะคำเชิญ/สมาชิกที่ถูกระงับ
- คำเชิญ: ส่งทางอีเมล, อายุ/ใช้ครั้งเดียว, บทบาทที่เชิญได้, เชิญอีเมลที่มีบัญชีอยู่แล้ว vs ยังไม่มี, การส่งซ้ำ/ยกเลิก, rate limit, ข้อความอีเมล; ผู้ถูกเชิญต้องยอมรับก่อนเข้าถึงข้อมูลหรือไม่; ไม่มี public guest link
- การจัดการสมาชิก: เปลี่ยนบทบาท, ลบ/ระงับ, ออกจาก Family เอง, กฎ Owner อย่างน้อยหนึ่งคน, โอน ownership, Owner ลาออก/ปิดบัญชี, เนื้อหาที่ผูกกับ Owner/สมาชิก
- บัญชีที่ถูกเชิญหลาย Family: บทบาทแยกต่อ Family, UI แสดง Family ปัจจุบัน, การแจ้งเตือนข้าม Family
- flow สำหรับ dev/staging (อีเมลทดสอบ/log หรือ mail catcher) และ security tests ที่ต้องมี
- ข้อตัดสินใจที่ต้องเป็น ADR

## Answer

<!-- เติมเมื่อ resolved -->

## Comments

### 2026-12-18 — คำตอบผู้ใช้รอบแรก

- Q1: ใช้ในครอบครัว ผู้ใช้ส่วนใหญ่สูงอายุ ไม่ได้เก็บอีเมลหรือชื่อจริง ใช้ชื่อเล่น/ฉายา ผู้ใช้ขอข้อเสนอ login ที่เหมาะกว่า ยังไม่อนุมัติ OTP/magic link หรือ provider ใหม่ และยังไม่ได้ยืนยันว่าจะห้าม identifier ที่ไม่ใช่ชื่อเล่นทั้งหมด
- Q2: “เห็นด้วย — แก้ข้อมูลพื้นฐานและรูปของตัวเองได้” ยืนยันข้อยกเว้น Viewer self-profile; ไม่มีสิทธิ์แก้ relationships/คนอื่นจากข้อนี้
- Q3: “รอให้ข้อ 1 ชัดเจนก่อนเรื่อง login” จึงพักการตัดสิน flow คำเชิญไว้ ไม่ถือว่าอนุมัติ invite แบบ email หรือ auto-join
- คำว่าไม่มีข้อมูลลับในคำตอบนี้ยังไม่ถือเป็นการยกเลิก private visibility/ขอบเขต Family/roles ที่ยืนยันไว้ ต้องคงกฎเดิมและถามหากจะเปลี่ยน

### 2026-12-18 — ผู้ใช้ต้องการทางเลือกไม่ผูก LINE/บัญชีภายนอก

ผู้ใช้เสนอส่งลิงก์รายคนให้ A, A กดแล้วกรอกรหัสและให้ระบบจำ session อีกแนวคิดคือหน้า login มี dropdown เลือก User แล้วกรอกรหัส ผู้ใช้ถามว่าปลอดภัยหรือไม่และยังไม่ได้เลือก flow สุดท้าย; ดู [การเทียบทางเลือก/ข้อเสนอปัจจุบัน](../login-options.md)

ยังไม่ถือว่าอนุมัติ public user list, PIN สั้น, รหัสเริ่มต้น/ถาวร, อายุ session หรือ credential storage; ยังไม่เลือก library และไม่เปลี่ยน baseline passwordless/นโยบายไม่เก็บรหัสจริงโดยเงียบ ๆ

### 2026-12-18 — ผู้ใช้มอบหมายเลือก login และยืนยันผู้ดูแล

- ผู้ใช้ตอบ “เอาตามที่คุณคิดว่าดี ใช้ง่ายและยังปลอดภัยอีกด้วย” ให้ agent เลือกในขอบเขต login ที่เสนอ ไม่ใช่อนุมัติ library/implementation/paid services
- เลือก [local invite + activation code + passphrase + remembered session](../../../docs/authentication.md) และบันทึก ADR-0009: ไม่มี public dropdown/email/LINE; รับคำเชิญก่อนมี Family access; hash-only credential; มีค่าความยาว/อายุ/rate/recovery ที่ตรวจรับได้
- ผู้ใช้ตอบ “ฉันเป็นผู้ดูแลคนเดียวก่อน” จึงกำหนด initial Super Admin เป็นผู้ใช้เพียงคนเดียว พร้อม private bootstrap/offline recovery codes; ไม่เพิ่มญาติเป็นผู้ดูแลสำรองเอง
- ยังเปิดเรื่อง account lifecycle/สิทธิ์สร้าง Family เพิ่ม/ข้อมูลที่คงอยู่เมื่อออกหรือปิดบัญชี และวิธีกู้ infrastructure ใน ops; ticket ยัง claimed ไม่ resolve จาก login อย่างเดียว

### คำถามถัดไปที่ส่งแล้ว — รอคำตอบ

เมื่อปิดบัญชี User จะคงชื่อเล่น รูปและประวัติใน Member ต่อโดยลบเฉพาะข้อมูลเข้าใช้ (และขอซ่อน/ลบแยกได้) หรือซ่อนข้อมูลโปรไฟล์ด้วย ต้อง clarify ข้อความ ADR-0007 เรื่องลบข้อมูลส่วนตัวกับการคง Member; ยังไม่ถือว่าเป็น decision จากคำแนะนำ agent
