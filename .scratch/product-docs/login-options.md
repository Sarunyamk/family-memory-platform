# ทางเลือก login สำหรับครอบครัวที่ไม่บังคับอีเมล

ตรวจข้อเท็จจริง: 2026-12-18; ข้อเสนอประกอบ [ชีวิตบัญชี/คำเชิญ](issues/11-auth-invite-multifamily.md) ยังไม่ใช่การเลือกวิธี login, library หรือ provider ที่ยืนยันแล้ว

## ข้อกำหนดและคำตอบที่ได้รับ

- ผู้ใช้หลักสูงอายุ ใช้ในครอบครัว เก็บชื่อเล่น/ฉายา ไม่ต้องการให้ email OTP เป็นข้อสมมติเริ่มต้นโดยยังไม่พิจารณาทางเลือก
- Member Profile ไม่เก็บชื่อจริง/นามสกุลตาม ADR เดิม; วิธีระบุ User ที่ login ต้องแยกจากชื่อเล่นที่ซ้ำกันได้
- Viewer แก้ basic Member Profile/รูปตัวเองได้ตาม ADR-0008; วิธีเข้าร่วม Family รอเลือก login ให้ชัดก่อน
- งบ 0 บาท/ไม่มี paid library ยังคงเดิม ไม่ซื้อ SMS/บริการหรือ signup เพื่อพิสูจน์ทางเลือกในรอบนี้
- ยังไม่ถือว่าคำว่าไม่มีข้อมูลลับเป็นการยกเลิก roles, private visibility หรือ Family membership; login ยังมีหน้าที่ระบุว่าใครแก้ข้อมูลของใคร

## ทางเลือกประสบการณ์ผู้ใช้

| ทางเลือก | ประสบการณ์ที่เสนอ | ข้อแลกเปลี่ยนที่ต้องคุย |
| --- | --- | --- |
| LINE Login | กดปุ่มเข้าใช้ด้วย LINE แล้วแอปผูก User กับ Member ที่ผู้ดูแลเตรียมไว้ ใช้ชื่อเล่น/ฉายาในแอป ไม่ดึงชื่อจริง/อีเมลมาเป็นเงื่อนไข | ต้องมีบัญชี LINE และ flow recovery/เครื่องที่ไม่มี LINE; auto-login ไม่เหมือนกันทุกเครื่อง; authentication ไม่ใช่อนุญาตเข้า Family อัตโนมัติ |
| ลิงก์/QR ลงทะเบียนเครื่องรายคน | ผู้ดูแลช่วยระบุตัวญาติและออกลิงก์/QR เฉพาะบุคคล ใช้ครั้งเดียวเพื่อลงทะเบียนเครื่อง จากนั้นใช้ session เดิม | ต้องมีวิธียืนยันคนรับก่อนผูก, อายุลิงก์/session, เพิกถอน, เครื่องหาย/เปลี่ยน/ล้าง browser และใช้เครื่องร่วมกัน; ไม่ใช่ public guest link |
| รหัสบัญชี/ชื่อเรียก + PIN รายคน | เลือกบัญชีแล้วกรอก PIN ส่วนตัว ไม่ส่ง email/SMS | ต้องจำรหัส มี recovery/จำกัดการลองผิด; ชื่อเล่นอย่างเดียวระบุคนไม่ได้ และเพิ่ม credential แบบใหม่จาก baseline passwordless จึงไม่เลือกโดยอัตโนมัติ |

การจำ session บนเครื่องส่วนตัวช่วยให้กลับมาเปิดได้ง่าย ไม่ว่าวิธีแรกเข้าจะเป็นอะไร แต่ยังต้องตกลงอายุ session, logout/เพิกถอนและเครื่องร่วมกัน ไม่เสนอ session ถาวรโดยไม่มีเงื่อนไข

ข้อเสนอเบื้องต้น: หากญาติส่วนใหญ่มี LINE อยู่แล้ว ให้พิจารณา LINE เป็นทางหลัก และคุยทางช่วยเข้าใช้รายคนสำหรับคนที่ไม่มี LINE ก่อนตัดสินใจ; ไม่เสนอ PIN เดียวทั้งครอบครัว เพราะแยกเจ้าของข้อมูล/สิทธิ์/ผู้แก้ไม่ได้

## ข้อเท็จจริงที่ตรวจแล้ว

- [LINE Login overview](https://developers.line.biz/en/docs/line-login/overview/) ระบุ LINE Login ฟรี และรองรับ web; ค่า hosting/storage เป็นอีกส่วน ไม่ใช่บริการฟรีทั้งหมดเพียงเพราะ login ฟรี
- [Scopes](https://developers.line.biz/en/docs/line-login/integrate-line-login/#scopes) แยก `openid`, `profile`, `email`; `openid` อย่างเดียวรับ ID token/user ID โดยไม่ต้องขอ name/picture/email ให้ใช้ identifier ที่ตรวจฝั่ง server แทนชื่อเล่นหรือชื่อ LINE ที่เปลี่ยนได้
- [Auto-login failure](https://developers.line.biz/en/docs/line-login/how-to-handle-auto-login-failure/) และ [supported environments](https://developers.line.biz/en/faq/tags/line-login/) ระบุข้อจำกัด browser/OS/private browsing; ไม่รับรองว่ากดครั้งเดียวแล้วเข้าได้ทุกอุปกรณ์ Desktop ใช้ QR ได้แต่ไม่ใช่ mobile auto-login แบบเดียวกัน
- [LINE channel setup](https://developers.line.biz/en/docs/line-login/getting-started/) มี Developing/Published และข้อจำกัด testers ก่อนเผยแพร่; publish channel ไม่ใช่ public access ของ Family app
- [Better Auth missing-email handling](https://better-auth.com/docs/concepts/oauth#handling-providers-without-email) ระบุ schema ปัจจุบันยังต้องมี email field และมีแนวทาง placeholder สำหรับ provider ที่ไม่มี email; [LINE configuration](https://better-auth.com/docs/authentication/line) มี default scopes ที่ต้องตรวจปรับ จึงห้ามรับรองว่า baseline Better Auth เข้าแบบไม่เก็บอีเมลได้ทันที ต้องประเมินความเข้ากันได้ภายหลังโดยไม่บังคับผู้ใช้กรอกอีเมลเพราะ library ต้องการ และไม่อนุมัติ placeholder/การเปลี่ยน library ในรอบนี้

## คำถามถัดไป

1. ญาติที่ใช้งานมี LINE ในมือถือของตัวเองเป็นส่วนใหญ่หรือไม่ มีใครไม่มี LINE/ไม่มี smartphone หรือใช้เครื่องร่วมกันบ้าง
2. หลังได้บริบทเครื่องแล้วจึงเลือกวิธีเข้าใช้หลัก/ทางสำรอง และคุย session/recovery; ค่อยกลับมาตัดสินคำเชิญและการจับคู่ User ↔ Member โดยไม่ผูกกับอีเมลล่วงหน้า

ไม่มีการสร้างบัญชี/configure channel/login ผู้ใช้จริงหรือลงมือ code ในการตรวจนี้
