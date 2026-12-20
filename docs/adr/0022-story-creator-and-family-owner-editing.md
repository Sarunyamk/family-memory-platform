# แก้เรื่องเล่าได้เฉพาะผู้สร้างและ Family Owner

วันที่: 2026-12-20; สถานะ: ยืนยันใน [ticket 15](../../.scratch/product-docs/issues/15-living-stories-model.md)

## ข้อตัดสินใจ

ผู้ใช้ตอบ Q1/Q2 yes เรื่องแท็กสมาชิก/การแก้ร่างชนกัน แล้วเพิ่มว่า “lifestory คนที่สร้างแก้ไข ได้คนเดียวเท่านั้น และ family owner แก้ได้”. ในบริบทนี้หมายถึง Living Stories ไม่ใช่ Member Profile/Life Book

Story แก้เนื้อหา/metadata/ฉาก/แท็กได้เฉพาะผู้สร้างเรื่องและ Family Owner. Family Editor/Group Editor/Group Owner ที่ไม่ได้เป็นผู้สร้างหรือ Family Owner ไม่ได้สิทธิ์แก้ Story ของผู้อื่นจาก role เพียงอย่างเดียว; ผู้ถูกแท็กไม่เป็นผู้สร้าง/ผู้แก้จากการแท็ก. ผู้แก้ล่าสุดไม่เปลี่ยนเครดิตผู้สร้าง

สิทธิ์ผู้สร้างเป็นฐานเฉพาะเรื่องของตน แต่ยังต้องมีบัญชี active/Family membership/สิทธิ์เข้าถึงและผ่าน authorization ล่าสุด; ไม่ให้สิทธิ์ข้าม Inactive/ถอด Family หรือ explicit deny ที่ต้องกำหนดใน API. Family Owner แก้ได้ตามกฎนี้ แต่คำตอบไม่ได้ระบุให้ข้ามผู้ชม private/groups อัตโนมัติ กรณีนั้นยังต้องยืนยันแยกโดยคงกฎ privacy เดิมระหว่างรอ

## การแก้ชนและขอบเขตที่ยังเปิด

- ผู้มีสิทธิ์สองคนอาจเป็นผู้สร้างกับ Family Owner, Family Owner หลายคน หรือบัญชีเดียวกันหลายหน้า. ถ้ามีคนบันทึกก่อน ผู้บันทึกทีหลังต้องเห็นข้อมูลล่าสุดและคงงานที่กรอกไว้ทบทวนก่อนส่ง ไม่ทับหรือรวมงานสดเอง. ไม่ยก busy-object reservation ของ Board มาใช้กับ Story โดยปริยาย
- แท็กสมาชิกหลายคนระดับทั้งเรื่อง เปิด Life Book ตามสิทธิ์; ไม่แท็กแยกฉากหรือมีแท็กคำค้นอิสระตามคำตอบรอบนี้. แท็กไม่เพิ่มสิทธิ์เห็น/แก้ Story หรือโปรไฟล์
- คำตอบแก้ไขไม่เพิ่มสิทธิ์ **สร้างใหม่** ให้ Viewer และไม่ freeze mapping ของ publish/unpublish/archive/delete หรือ private visibility; ถามต่อใน ticket 15 ก่อนนำสิทธิ์ไป implement

## เหตุผลและผลตามมา

แทนการให้ Editor ใน scope แก้ Story ทั่วไปด้วยความรับผิดชอบของผู้สร้าง โดยยังให้ Family Owner ช่วยดูแล. เปลี่ยนเฉพาะ Story ไม่เปลี่ยน Legacy, Profile, Board หรือ roles ทั้งระบบ. อ่านร่วม [stories](../stories.md)/[permissions](../permissions.md); ADR-0004/0006 และ prototype เป็นประวัติส่วนที่ขัดกับสิทธิ์แก้ใหม่นี้. API 19 รับ actor/creator/ownership/version checks และ QA 21 ต้องพิสูจน์การปฏิเสธ non-owner Editor จริง ยังไม่มี runtime evidence
