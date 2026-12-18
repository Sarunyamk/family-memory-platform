# Our Roots

คำศัพท์โดเมนของผลิตภัณฑ์ Our Roots — แพลตฟอร์มบันทึกความทรงจำและเรื่องราวครอบครัวสำหรับครอบครัวไทย เอกสารนี้เก็บเฉพาะคำศัพท์เฉพาะของโดเมนนี้ ไม่รวมศัพท์เทคนิคทั่วไป

## Language

### ครอบครัวและตัวตน

**Family (ครอบครัว)**:
พื้นที่หนึ่งตระกูล/ครอบครัวที่แยกผัง สมาชิก ความสัมพันธ์ สิทธิ์ เนื้อหา และกลุ่มย่อยของตัวเอง ผู้ใช้หนึ่งคนอยู่ได้หลาย **Family** โดยมี **Member** แยกกันต่อ **Family**
_Avoid_: ตระกูล (เมื่อหมายถึง entity), workspace, tenant, clan

**Family Group (กลุ่มย่อย)**:
กลุ่มหรือสาขาภายใน **Family** เดียวที่ใช้จัดสมาชิกและกำหนดผู้ชมเนื้อหา; กลุ่มแบนไม่ซ้อนกัน มี **Group Owner** หนึ่งคน และ **Member** หนึ่งคนอยู่ได้หลายกลุ่ม
_Avoid_: sub-family, Family ย่อย (กันสับสนกับ **Family** ที่แยกจากกัน)

**Public (ภายในผลิตภัณฑ์)**:
คำอธิบายผู้ชมที่หมายถึงสมาชิกทุกคนใน **Family** เท่านั้น; ใน UI ใช้คำว่า “ทั้งตระกูล”
_Avoid_: สาธารณะ, public internet

**Visibility (การมองเห็น/ผู้ชม)**:
ระดับผู้ชมของเนื้อหา: ทั้ง **Family**, เฉพาะ **Family Group** ที่เลือก, หรือ **Private**; ค่าเริ่มต้นของเนื้อหาใหม่คือทั้ง **Family**
_Avoid_: audience (เมื่อใช้ปนกับ visibility), การแชร์

**Private (ส่วนตัว)**:
ระดับผู้ชมที่เห็นเฉพาะเจ้าของเนื้อหาและ **Allowlist**; owner ทุกระดับและผู้ดูแลแพลตฟอร์มไม่เห็นผ่าน UI ปกติ
_Avoid_: secret, hidden

**Allowlist (รายชื่อผู้ได้รับอนุญาต)**:
รายชื่อ **Member** ที่เจ้าของเนื้อหา **Private** ระบุเพิ่มเติมให้เห็นเนื้อหานั้น
_Avoid_: whitelist, guest list

**Family Creation Permission (สิทธิ์สร้าง Family ใหม่)**:
สิทธิ์ที่ **Family Owner** หรือ **Platform Super Admin** ให้ **User** เพื่อสร้าง **Family** เพิ่มเติม โดยการอนุญาตหนึ่งครั้งสร้างเพิ่มได้หนึ่ง **Family**; **Family** แรกไม่ต้องใช้สิทธิ์นี้
_Avoid_: family quota, invite

**Permission Matrix (ตารางสิทธิ์)**:
ตารางที่กำหนดว่าแต่ละ **Role** ทำ action ใดได้ในระดับ **Family** และ **Family Group**
_Avoid_: access table, ACL

**Capability (ความสามารถ)**:
สิทธิ์รายการหนึ่งที่ให้หรือถอดเป็นราย **User** ภายในขอบเขต **Family** หรือ **Family Group**; ให้เกินระดับหรือขอบเขตของผู้ให้ไม่ได้
_Avoid_: permission flag, override role

**Audit Log (บันทึกการตรวจสอบ)**:
บันทึกเหตุการณ์ด้านความปลอดภัยและการจัดการ เช่น เปลี่ยน role/สิทธิ์ ลบ/export เปิด Capsule หรือ break-glass พร้อมผู้กระทำ เวลา และรายละเอียดที่เกี่ยวข้อง
_Avoid_: activity feed, history

**Break-glass (การเข้าถึงฉุกเฉิน)**:
การเข้าถึงเนื้อหา **Private** ของผู้อื่นในกรณีจำเป็นด้านความปลอดภัยหรือกฎหมาย โดยต้องมี **Audit Log** และแจ้งเจ้าของ
_Avoid_: admin bypass, backdoor

**User (บัญชีผู้ใช้)**:
บัญชีที่ใช้เข้าสู่ระบบและถูกเชิญเข้า **Family** หนึ่ง **User** ผูกกับ **Member** ได้หนึ่งรายการต่อ **Family**
_Avoid_: account, login, person

**Member (สมาชิกในผัง)**:
บุคคลหนึ่งรายการในผังของ **Family** หนึ่ง ไม่จำเป็นต้องมีบัญชี **User** (เช่น ผู้เสียชีวิตหรือญาติที่ไม่ได้ใช้แอป)
_Avoid_: person, contact, user

**Account Deactivation (การระงับบัญชี)**:
การทำให้ **User** เข้าใช้ระบบไม่ได้ โดยคง **Member**, โปรไฟล์ ความสัมพันธ์และเนื้อหาครอบครัวเดิมไว้ ไม่ใช่การออกจาก **Family** หรือการลบข้อมูล
_Avoid_: ลบบัญชี, Soft Delete (เมื่อหมายถึงระงับการเข้าใช้), unactive

**Member Profile (โปรไฟล์สมาชิก)**:
ข้อมูลของ **Member** ประกอบด้วยชื่อเล่น ฉายา ปีเกิด/ปีเสียชีวิต สถานะชีวิต งานอดิเรก คำพูดติดปาก อาชีพ ความชอบ/ไม่ชอบ ประวัติย่อ และภาพ
_Avoid_: full name, ชื่อจริง

### บทบาทและสิทธิ์

**Role (บทบาท)**:
ชุดสิทธิ์ที่กำหนดให้ **User** ภายในขอบเขตของ **Family** หรือ **Family Group** หนึ่ง; **User** หนึ่งคนถือหลาย **Role** พร้อมกันได้ และสิทธิ์เป็นแบบเพิ่มตามขอบเขต
_Avoid_: permission level, user type

**Platform Super Admin (ผู้ดูแลแพลตฟอร์ม)**:
**User** ระดับแพลตฟอร์มที่จัดการบัญชี **User** การสร้าง/ปิด **Family** และสิทธิ์ทั้งหมด; แก้ไขเนื้อหาได้เฉพาะ **Family** ที่ตนเป็น **Member** หรือ **Family Owner**
_Avoid_: super user (เมื่อหมายถึง role ในครอบครัว), system owner

**Family Owner (เจ้าของ Family)**:
**Member** ที่จัดการ **Family** ใหญ่ สมาชิก สิทธิ์ และ **Family Group**; มีได้หลายคนต่อ **Family** และแก้ไขเนื้อหา public ของ **Family** กับกลุ่มที่ตนเป็นสมาชิก
_Avoid_: group owner, super owner

**Group Owner (เจ้าของกลุ่ม)**:
**Member** หนึ่งคนต่อ **Family Group** ที่จัดการสมาชิก สิทธิ์ และเนื้อหาของกลุ่มนั้น; ไม่สร้างบัญชี **User**
_Avoid_: family owner, admin

**Family Editor (ผู้แก้ไขระดับ Family)**:
**Member** ที่เพิ่มสมาชิกและความสัมพันธ์ใน **Family** ใหญ่ รวมถึงเพิ่ม/แก้เนื้อหาและแก้โปรไฟล์หรือ Storybook ของตนเองและของ **Member** ที่ตนเพิ่ม; ไม่จัดการสิทธิ์
_Avoid_: group editor, admin

**Group Editor (ผู้แก้ไขระดับกลุ่ม)**:
**Member** ที่เพิ่ม/แก้เนื้อหาและแก้โปรไฟล์หรือ Storybook ของตนเองและของ **Member** ที่ตนเพิ่ม ภายใน **Family Group** ที่ตนเป็นสมาชิก; ไม่จัดการสิทธิ์
_Avoid_: family editor

**Family Viewer (ผู้ชมระดับ Family)**:
**Member** ที่อ่านเนื้อหา public ของ **Family** ใหญ่ โดยแก้ได้เฉพาะข้อมูลพื้นฐานและรูปใน **Member Profile** ของตัวเอง ไม่แก้ความสัมพันธ์หรือเนื้อหาของผู้อื่น
_Avoid_: guest, public user

**Group Viewer (ผู้ชมระดับกลุ่ม)**:
**Member** ที่อ่านเนื้อหา public ของ **Family Group** ที่ตนเป็นสมาชิก โดยแก้ได้เฉพาะข้อมูลพื้นฐานและรูปใน **Member Profile** ของตัวเอง ไม่แก้ความสัมพันธ์หรือเนื้อหาของผู้อื่น
_Avoid_: family viewer

### ความสัมพันธ์และเครือญาติ

**Parent-Child Relationship (ความสัมพันธ์พ่อแม่–ลูก)**:
ความสัมพันธ์แบบมีทิศทางจาก **Parent** ไปยัง **Child** โดยมี subtype เป็น `biological`, `adoptive`, `step`, `foster` หรือ `unknown` และมี `roleLabel` แบบไม่บังคับสำหรับคำเรียก เช่น พ่อ แม่ ป๊า ม้า
_Avoid_: sibling edge, father/mother-only edge, guardian link

**Partner Relationship (ความสัมพันธ์คู่สมรส/คู่ชีวิต)**:
ความสัมพันธ์แบบไม่มีทิศทางระหว่าง **Member** สองคน โดยมีสถานะ `married`, `partnered` หรือ `former` และมีปีเริ่ม/สิ้นสุด (พ.ศ.) แบบไม่บังคับ หนึ่งคู่มีได้หนึ่งความสัมพันธ์
_Avoid_: marriage record, spouse account, couple

**Parent (พ่อแม่)**:
**Member** ที่มี **Parent-Child Relationship** ชี้ไปยัง **Member** อื่น
_Avoid_: father/mother (เมื่อไม่ทราบหรือไม่ระบุเพศ), guardian

**Child (ลูก)**:
**Member** ที่มี **Parent-Child Relationship** มาจาก **Member** อื่น
_Avoid_: son/daughter (เมื่อไม่ทราบหรือไม่ระบุเพศ)

**Sibling (พี่น้อง)**:
**Member** สองคนที่ร่วม **Parent** อย่างน้อยหนึ่งคน; ร่วมสองคนคือพี่น้องร่วมพ่อแม่เดียวกัน ร่วมหนึ่งคนคือพี่น้องต่างพ่อ/ต่างแม่ — คำนวณจากกราฟอัตโนมัติ ไม่มีข้อมูลความสัมพันธ์พี่น้องแยก
_Avoid_: sibling edge, brother/sister

**Grandparent (ปู่ย่าตายาย)**:
**Parent** ของ **Parent** ของ **Member**
_Avoid_: ancestor (ทั่วไป), grandparent edge

**Grandchild (หลาน)**:
**Child** ของ **Child** ของ **Member**
_Avoid_: descendant (ทั่วไป), grandchild edge

### โปรไฟล์และเวลา

**Nickname (ชื่อเล่น)**:
ชื่อหลักของ **Member** ที่ใช้แสดงและต้องกรอก ห้ามใช้คำว่า “ชื่อจริง” ใน UI
_Avoid_: first name, real name, legal name

**Alias (ฉายา)**:
ข้อความช่องเดียวแบบไม่บังคับของ **Member** สำหรับชื่อเรียกเพิ่มเติม ใส่หลายชื่อคั่นด้วยจุลภาคได้ เช่น “เจ้าตัวป่วน, ซาลาเปา”
_Avoid_: nickname list, ชื่อจริง

**Life Status (สถานะชีวิต)**:
สถานะของ **Member** เป็น `living` (มีชีวิต), `deceased` (เสียชีวิตแล้ว) หรือ `unknown` (ไม่ทราบ; ค่าเริ่มต้น) โดยแยกจากปีเสียชีวิต
_Avoid_: isAlive, deathDate

**Buddhist Era Year (ปี พ.ศ.)**:
ปีปฏิทินไทยที่ใช้เก็บปีเกิดและปีเสียชีวิตของ **Member** โดยตรงเป็นจำนวนเต็ม หรือ `null` ระบบไม่เก็บวัน/เดือนเกิดหรือวัน/เดือนเสียชีวิตของ **Member** และไม่แปลงเป็น ค.ศ.
_Avoid_: birthDate, date of birth, DOB, CE year

**Age (อายุตามปี)**:
ผลต่างของปีปัจจุบัน (พ.ศ.) กับปีเกิดของ **Member** แสดงได้เมื่อมีปีเกิดเท่านั้น; สำหรับผู้เสียชีวิตที่มีปีเสียชีวิตใช้ปีเสียชีวิตเป็นปีอ้างอิง
_Avoid_: exact age, อายุจริง

**Generation (รุ่น)**:
ระดับรุ่นของ **Member** โดย root = 1 และลูก = ค่าสูงสุดของ **Generation** ของพ่อแม่ + 1 ระบบคำนวณอัตโนมัติและ Editor แก้ไขได้
_Avoid_: level, depth

**Event Date (วันที่เหตุการณ์)**:
วันที่ของความทรงจำ เหตุการณ์ **Story** หรือ **Legacy** ซึ่งเก็บได้สามระดับความละเอียด: ปีอย่างเดียว, เดือน+ปี, หรือวัน+เดือน+ปี — ต่างจาก **Buddhist Era Year** ของ **Member** ที่มีเพียงปี
_Avoid_: birth date, upload date

### ความเป็นส่วนตัวและการเก็บรักษา

**Consent Attestation (การยืนยันความยินยอม)**:
คำยืนยันของผู้ใช้ก่อนอัปโหลดเนื้อหาที่มีบุคคลอื่น (รวมผู้เยาว์/ผู้เสียชีวิต) ว่าได้รับอนุญาตหรือเป็นผู้ปกครอง/ทายาท; ระบบบันทึกหลักฐานและซ่อนเนื้อหาชั่วคราวเมื่อมีการถอน
_Avoid_: consent checkbox, permission form

**Soft Delete (การลบชั่วคราว)**:
การซ่อนเนื้อหาหรือข้อมูลทันทีโดยยังกู้คืนได้ภายในระยะที่กำหนด ก่อนเข้าสู่ **Purge**
_Avoid_: archive, trash (เมื่อหมายถึงการลบ)

**Purge (การลบถาวร)**:
การลบข้อมูลออกจากฐานข้อมูล ไฟล์สื่อ ไฟล์ derived และ search index อย่างถาวรหลังพ้นระยะ **Soft Delete** โดยเหลือเพียง tombstone ใน **Audit Log**
_Avoid_: hard delete, wipe

**Retention (ระยะเก็บรักษา)**:
ระยะเวลาที่ระบบเก็บข้อมูลแต่ละประเภทก่อน **Purge** หรือทำให้ไม่ระบุตัวตน
_Avoid_: expiry, TTL

**Data Export (การส่งออกข้อมูล)**:
ชุดข้อมูลที่ส่งออกเป็น ZIP ประกอบด้วย JSON, media manifest และไฟล์ต้นฉบับ ส่งมอบผ่าน signed link อายุ 7 วัน
_Avoid_: backup, download

**AI Label (ป้ายภาพ AI)**:
ป้ายที่แสดงบนภาพซึ่งผู้ใช้อัปโหลดและระบุว่าสร้างหรือตกแต่งด้วย AI; MVP ไม่มีการตรวจจับอัตโนมัติ
_Avoid_: AI tag (เมื่อหมายถึงป้ายผู้ใช้), deepfake label

**Incident (เหตุขัดข้องด้านข้อมูล)**:
เหตุการณ์ข้อมูลรั่วหรือเหตุขัดข้องด้านความปลอดภัยที่ต้องบันทึกใน incident register และแจ้งผู้ได้รับผลกระทบภายใน 72 ชั่วโมงหลังทราบเหตุ
_Avoid_: bug, outage
