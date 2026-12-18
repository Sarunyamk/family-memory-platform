# เอกสาร Our Roots

เริ่มอ่านที่ [ข้อกำหนดปัจจุบัน](requirements.md) สำหรับงานวางแผนและพัฒนาต่อ แล้วดู [คำถามที่ยังเปิด](open-questions.md) ก่อนเลือกงานที่กระทบ schema, authorization หรือ lifecycle

## แหล่งอ้างอิง

| เอกสาร | หน้าที่ |
| --- | --- |
| [Requirements](requirements.md) | รวม requirement ปัจจุบันและตารางแทนที่ข้อความเก่า; ยังไม่ใช่ schema/API ที่ freeze แล้ว |
| [Open questions](open-questions.md) | ดัชนีประเด็นที่ยังต้องคุย/วิจัย พร้อมเจ้าของการตัดสินใจและ ticket ที่ต้องรับคำตอบ |
| [Glossary](../GLOSSARY.md) | คำศัพท์โดเมนกลาง |
| [ADRs](adr/) | ข้อตัดสินใจและเหตุผลที่ตกลงแล้ว; ใช้ร่วมกับ requirements |
| [Wayfinder Map](../.scratch/product-docs/map.md) | Destination, ข้อตกลงการทำงาน และลิงก์ผลของ tickets |
| [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md) | ลำดับการปิดคำถามและผลลัพธ์ที่ต้องได้แต่ละรอบ |
| [SRS baseline](../Our_Roots_SRS.md) | ที่มาของ FR/AC และข้อเสนอเริ่มต้น; มีข้อความที่ถูกแทนที่แล้ว ห้ามใช้เดี่ยว ๆ เป็นข้อกำหนดล่าสุด |
| [Prototype](../prototype/README.md) | แนวทาง UI และข้อจำกัดของ mock; ไม่ใช่หลักฐานว่าระบบจริงผ่าน acceptance |

## วิธีดูเมื่อข้อความต่างกัน

ใช้ requirements เป็นจุดเริ่มต้นและตามไปดู ADR/คำตอบของ ticket ที่อ้างไว้ คำตอบที่ยืนยันภายหลังแทนข้อความเก่าได้เฉพาะขอบเขตที่ระบุ; `Question`/`Progress` ใน ticket ที่ resolved เป็นประวัติ ไม่ใช่คำถามเปิดทั้งหมดในปัจจุบัน

ถ้า ADR หรือคำตอบที่ยืนยันแล้วยังขัดกัน ให้ดู open questions และขอข้อตัดสินใจจากผู้ใช้ก่อนนำส่วนนั้นไป implement ห้ามใช้ prototype หรือผล research ตัดสินกฎผลิตภัณฑ์แทนผู้ใช้

ผล research เป็นข้อมูลบริการ/เวอร์ชัน ณ วันที่ในรายงาน ไม่ใช่การยืนยันเลือกบริการหรือหลักฐาน install/build/test ผ่าน การปรับเอกสารรอบนี้ไม่ได้ตรวจสอบข้อมูลภายนอกซ้ำ
