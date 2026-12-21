# แก้เรื่องเล่าได้เฉพาะผู้สร้างและ Family Owner

วันที่: 2026-12-20; สถานะ: ยืนยันใน [ticket 15](../../.scratch/product-docs/issues/15-living-stories-model.md)

> ข้อยกเว้นเพิ่มเติม 2026-12-21: [ADR-0034](0034-profile-image-sources-and-derived-life-book.md) อนุญาตเจ้าของโปรไฟล์ที่ผูกบัญชีถอดแท็กตัวเองจากMemoriesที่ตนเห็นและยังไม่อยู่คลังได้ ไม่ให้สิทธิ์แก้รูป/ข้อความ/แท็กคนอื่น. อ่านกฎใหม่นี้ร่วมกับสิทธิ์ผู้สร้าง/FOด้านล่าง.

## ข้อตัดสินใจ

ผู้ใช้ตอบ Q1/Q2 yes เรื่องแท็กสมาชิก/การแก้ร่างชนกัน แล้วเพิ่มว่า “lifestory คนที่สร้างแก้ไข ได้คนเดียวเท่านั้น และ family owner แก้ได้”. ในบริบทนี้หมายถึง Living Stories ไม่ใช่ Member Profile/Life Book

Story แก้เนื้อหา/metadata/ฉาก/แท็กได้เฉพาะผู้สร้างเรื่องและ Family Owner. Family Editor/Group Editor/Group Owner ที่ไม่ได้เป็นผู้สร้างหรือ Family Owner ไม่ได้สิทธิ์แก้ Story ของผู้อื่นจาก role เพียงอย่างเดียว; ผู้ถูกแท็กไม่เป็นผู้สร้าง/ผู้แก้จากการแท็ก. ผู้แก้ล่าสุดไม่เปลี่ยนเครดิตผู้สร้าง

สิทธิ์ผู้สร้างเป็นฐานเฉพาะเรื่องของตน แต่ยังต้องมีบัญชี active/Family membership/สิทธิ์เข้าถึงและผ่าน authorization ล่าสุด ไม่ข้าม Inactive/ถอด Family/explicit deny ที่ API ต้องกำหนด. คำตอบรอบถัดไปยืนยันทุก active Family member รวม Viewer สร้าง Story ตนได้; ผู้สร้าง/Family Owner ที่ดูได้ทำ publish/unpublish/archive/เปิดกลับ/ลบ และ Family Owner ต้องมีสิทธิ์ดู private/groups ก่อน ไม่ข้าม privacy อัตโนมัติ. สิทธิ์กู้ถังขยะเดิมไม่เพิ่มจากการเป็นผู้สร้าง

## การแก้ชนและกฎประกอบ

- ผู้มีสิทธิ์สองคนอาจเป็นผู้สร้างกับ Family Owner, Family Owner หลายคน หรือบัญชีเดียวกันหลายหน้า. ถ้ามีคนบันทึกก่อน ผู้บันทึกทีหลังต้องเห็นข้อมูลล่าสุดและคงงานที่กรอกไว้ทบทวนก่อนส่ง ไม่ทับหรือรวมงานสดเอง. ไม่ยก busy-object reservation ของ Board มาใช้กับ Story โดยปริยาย
- แท็กสมาชิกหลายคนระดับทั้งเรื่อง เปิด Life Book ตามสิทธิ์; ไม่แท็กแยกฉากหรือมีแท็กคำค้นอิสระตามคำตอบรอบนี้. แท็กไม่เพิ่มสิทธิ์เห็น/แก้ Story หรือโปรไฟล์
- คำตอบเริ่มแรกยืนยันเฉพาะแก้ไข และรอบต่อมาผู้ใช้ตอบ Q1/Q2/Q3 yes ยืนยัน creation/lifecycle/private mapping ข้างต้นแล้ว. API 19 ยังต้องกำหนดการรวม role/ownership/visibility/capability/version และ private restore แบบไม่อ่าน body ร่วม ops; ไม่ใช้ผู้สร้างเป็นทางลัดผ่าน authorization

## เหตุผลและผลตามมา

แทนการให้ Editor ใน scope แก้ Story ทั่วไปด้วยความรับผิดชอบของผู้สร้าง โดยยังให้ Family Owner ช่วยดูแล. เปลี่ยนเฉพาะ Story ไม่เปลี่ยน Legacy, Profile, Board หรือ roles ทั้งระบบ. อ่านร่วม [stories](../stories.md)/[permissions](../permissions.md); ADR-0004/0006 และ prototype เป็นประวัติส่วนที่ขัดกับสิทธิ์แก้ใหม่นี้. API 19 รับ actor/creator/ownership/version checks และ QA 21 ต้องพิสูจน์การปฏิเสธ non-owner Editor จริง ยังไม่มี runtime evidence
