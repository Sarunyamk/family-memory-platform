# 11 — ชีวิตบัญชี การเชิญ และหลายครอบครัวต่อผู้ใช้

Type: grilling
Status: claimed
Blocked by: 02, 07, 22
Created: 2026-12-17

## Progress

- Owner: main agent (HITL grilling + domain-modeling)
- Claimed: 2026-12-18
- Scope: account/invitation lifecycle; existing roles and zero-budget constraint remain in force
- Round 1 pending: email OTP vs magic link, Viewer self-profile scope, invitation acceptance before Family access
- Next action: ask user frontier questions and record confirmed answers under Comments; do not resolve until the remaining decision tree is closed

### Round 1 — ส่งคำถามแล้ว รอคำตอบ (ยังไม่ใช่ decisions)

1. เสนอ email OTP อย่างเดียวก่อน ไม่มีรหัสผ่าน; ทางเลือก magic link อย่างเดียวหรือมีทั้งคู่ ยังไม่เลือก library/provider
2. เสนอ Viewer แก้ basic Member Profile และรูปของตัวเองได้ ยกเว้น relationships/คนอื่น; ทางเลือก Viewer อ่านอย่างเดียวและให้ Owner/Editor แก้ ข้อนี้ต้อง clarify ข้อยกเว้น ADR-0004/0006 เทียบกับ ADR-0007
3. เสนอผู้ถูกเชิญต้อง login ด้วยอีเมลที่เชิญและกดยอมรับก่อนเห็น Family; ทางเลือกเข้าร่วมอัตโนมัติหลัง login

หลังได้คำตอบ ต้องคุยต่อเรื่อง bootstrap Admin/User แรก, session/logout/change email, invitation expiry/resend/revoke/Member linking, Family switching/creation permission, leave/suspend/last-owner และ fields หลังปิดบัญชี จึงยังห้าม resolve ticket จากคำตอบรอบแรกอย่างเดียว

## Question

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
