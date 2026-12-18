# ทางเลือก login สำหรับครอบครัวที่ไม่บังคับอีเมล

ตรวจข้อเท็จจริง: 2026-12-18; ข้อเสนอประกอบ [ชีวิตบัญชี/คำเชิญ](issues/11-auth-invite-multifamily.md) ยังไม่ใช่การเลือกวิธี login, library หรือ provider ที่ยืนยันแล้ว

**อัปเดตการตัดสินใจภายหลัง:** ผู้ใช้มอบหมายให้เลือกแบบใช้ง่ายและปลอดภัย เลือก local invite + passphrase + remembered session ตาม [ADR-0009](../../docs/adr/0009-local-invite-login-and-device-sessions.md) และ [authentication spec](../../docs/authentication.md) แล้ว พร้อมยืนยันเป็น Super Admin คนเดียวก่อน รายละเอียดด้านล่างเก็บเป็นประวัติการเทียบทางเลือก/คำถามเดิม ไม่ใช้คำว่า “ยังไม่เลือก” ในประวัติลบล้าง decision ล่าสุด; library ยังไม่เลือก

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

ข้อเสนอเดิมเคยพิจารณา LINE เมื่อญาติใช้เป็นส่วนใหญ่ แต่ผู้ใช้ชี้แจงต่อมาว่าต้องการไม่ผูกกับ LINE/บัญชีภายนอก จึงเปลี่ยนหัวข้อคุยปัจจุบันเป็นลิงก์ส่วนตัว + รหัสรายคน + จำ session ด้านล่าง ยังไม่เลือกวิธีสุดท้าย; ไม่เสนอ PIN เดียวทั้งครอบครัว เพราะแยกเจ้าของข้อมูล/สิทธิ์/ผู้แก้ไม่ได้

## ข้อเท็จจริงที่ตรวจแล้ว

- [LINE Login overview](https://developers.line.biz/en/docs/line-login/overview/) ระบุ LINE Login ฟรี และรองรับ web; ค่า hosting/storage เป็นอีกส่วน ไม่ใช่บริการฟรีทั้งหมดเพียงเพราะ login ฟรี
- [Scopes](https://developers.line.biz/en/docs/line-login/integrate-line-login/#scopes) แยก `openid`, `profile`, `email`; `openid` อย่างเดียวรับ ID token/user ID โดยไม่ต้องขอ name/picture/email ให้ใช้ identifier ที่ตรวจฝั่ง server แทนชื่อเล่นหรือชื่อ LINE ที่เปลี่ยนได้
- [Auto-login failure](https://developers.line.biz/en/docs/line-login/how-to-handle-auto-login-failure/) และ [supported environments](https://developers.line.biz/en/faq/tags/line-login/) ระบุข้อจำกัด browser/OS/private browsing; ไม่รับรองว่ากดครั้งเดียวแล้วเข้าได้ทุกอุปกรณ์ Desktop ใช้ QR ได้แต่ไม่ใช่ mobile auto-login แบบเดียวกัน
- [LINE channel setup](https://developers.line.biz/en/docs/line-login/getting-started/) มี Developing/Published และข้อจำกัด testers ก่อนเผยแพร่; publish channel ไม่ใช่ public access ของ Family app
- [Better Auth missing-email handling](https://better-auth.com/docs/concepts/oauth#handling-providers-without-email) ระบุ schema ปัจจุบันยังต้องมี email field และมีแนวทาง placeholder สำหรับ provider ที่ไม่มี email; [LINE configuration](https://better-auth.com/docs/authentication/line) มี default scopes ที่ต้องตรวจปรับ จึงห้ามรับรองว่า baseline Better Auth เข้าแบบไม่เก็บอีเมลได้ทันที ต้องประเมินความเข้ากันได้ภายหลังโดยไม่บังคับผู้ใช้กรอกอีเมลเพราะ library ต้องการ และไม่อนุมัติ placeholder/การเปลี่ยน library ในรอบนี้

## คำถามถัดไป

1. ผู้ใช้เห็นด้วยกับ flow ลิงก์เชิญเฉพาะบุคคล → ยืนยันผู้รับ/ตั้งรหัสส่วนตัว → จำการเข้าใช้บนเครื่องส่วนตัว แทน dropdown บัญชีทั้งหมดบนหน้า public หรือไม่
2. หลังเลือก flow แล้วค่อยคุยชนิดรหัส, อายุ/การใช้คำเชิญ, วิธีช่วยผู้สูงอายุตั้งรหัส, session/recovery/เครื่องร่วมและการจับคู่ User ↔ Member; ไม่ผูกกับอีเมล/LINE ล่วงหน้า

## ข้อเสนอปัจจุบัน — ลิงก์รายคนและรหัส โดยไม่ผูกบัญชีภายนอก

ผู้ใช้เสนอให้ผู้ดูแลส่งลิงก์ให้ A, A เปิดและกรอกรหัส, แล้วระบบจำ session; ยังพิจารณา dropdown เลือก User บนหน้า login และถามถึงความปลอดภัย ข้อความนี้เป็นความต้องการ/คำถาม ยังไม่ใช่การอนุมัติ auth method หรือยกเลิกกฎเดิม

ข้อเสนอสำหรับตัดสินใจ:

- ผู้มีสิทธิ์สร้าง User ตามกฎเดิมเตรียมบัญชี/Member แล้วออก invitation เฉพาะบุคคลที่สุ่มเดาไม่ได้ ใช้ครั้งเดียว มีอายุและเพิกถอนได้; ต้องยืนยันว่า link ถึงญาติที่ถูกคนก่อนผูก ไม่ถือว่าผู้ถือ link ทุกคนคือ A
- ถ้ามีรหัสเริ่มต้น ให้ส่งแยกช่องทางหรือแจ้งต่อหน้า; ถ้าแค่ link เปิดให้ใครตั้งรหัสได้ทันที การส่งต่อ/หลุดก่อนใช้ทำให้คนอื่นอ้างเป็น A ได้ การเลือกรูปแบบยืนยันครั้งแรกยังต้องให้ผู้ใช้ตัดสิน
- แยก invitation จาก login ปกติ: link เริ่มต้นหมดหน้าที่หลังใช้ ส่วน bookmark/login URL ภายหลังไม่ใช่ credential ถาวรและไม่เปิดสิทธิ์จาก URL อย่างเดียว
- หน้า login ทั่วไปไม่ต้องเปิดรายชื่อทุก User; ใช้รหัสบัญชีที่ไม่ซ้ำ หรือแสดงเฉพาะบัญชีที่เคยผูก/เข้าใช้บนเครื่องนั้น เพื่อความง่าย ผู้ใช้จะยังใช้ชื่อเล่น/ฉายาในหน้าตาแอปได้
- Dropdown ที่เปิดรายชื่ออย่างเดียวไม่ได้ข้าม password แต่ช่วยให้คนภายนอกทราบบัญชีที่จะลองเดา จึงไม่เสนอเป็นค่าเริ่มต้นของ public login
- หากใช้รหัสผ่านส่วนตัว ต้องเก็บเฉพาะ password hash ที่เหมาะสม ไม่ใส่รหัสจริงใน Member Profile/URL/log; PIN สั้นไม่ควรถูกอ้างว่าปลอดภัยเท่ารหัสผ่านยาวเมื่อเป็นปัจจัยเดียวบนเว็บ ต้องมี rate limiting/backoff/recovery ตาม threat model
- “จำฉันบนเครื่องนี้” คือ session ที่มีอายุและเพิกถอนได้บน browser นั้น ไม่ใช่จำ password ใน URL/localStorage; อุปกรณ์หาย/ล้าง browser/หมดอายุต้องมี login/recovery; เครื่องร่วมต้องเลือกไม่จำและ logout ได้
- ผู้ดูแลช่วย reset ด้วย credential/ลิงก์ใหม่ที่หมดอายุได้ ไม่อ่านรหัสเดิมกลับมา; ผู้ดูแลมีหน้าที่ตรวจว่าคนขอกู้คือญาติที่ถูกคน เพราะไม่มีอีเมล/บัญชีภายนอกยืนยันแทน

หลักฐานการประเมิน: [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) สำหรับ enumeration/password strength/throttling, [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) สำหรับ secure cookies/expiry/revocation และ [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) สำหรับ token ที่สุ่ม มีอายุ/ใช้ครั้งเดียวและ recovery แยกจาก login; หลักการ token เป็นข้อมูลประกอบการออกแบบ invitation ไม่ใช่คำกล่าวว่า OWASP กำหนด flow invitation ของผลิตภัณฑ์นี้

ไม่มีการสร้างบัญชี/configure channel/login ผู้ใช้จริงหรือลงมือ code ในการตรวจนี้
