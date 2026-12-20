# ตัด Family Legacy ออกจากขอบเขตผลิตภัณฑ์

วันที่: 2026-12-20; สถานะ: ผู้ใช้ยืนยัน “Legacy ตัดออก ไม่ทำ” ใน [ticket 16](../../.scratch/product-docs/issues/16-family-legacy.md)

## ข้อตัดสินใจและผล

ตัด Family Legacy (คลังความรู้ครอบครัว) ออกจากผลิตภัณฑ์ รวมโมเดล/หน้าจอ/สิทธิ์/สูตรอาหาร structured/ผู้ถ่ายทอด/การค้นหาและการเชื่อมโยงของโมดูลนี้. ไม่ทำในรุ่นแรกหรือ phase หลัง ไม่เก็บเป็น Should/backlog อัตโนมัติ. หากจะนำกลับต้องมีคำสั่งใหม่จากผู้ใช้.

FL-01–02/AC-FL และ LG-01–04 ไม่อยู่ในขอบเขตส่งมอบและไม่เป็น release gate. API/data/schema/media references/On This Day/QA/delivery ไม่ต้องออกแบบรองรับ Legacy; สิ่งที่เป็นของโมดูลอื่น เช่นหมวดกิจกรรมของ Memories, Event Date และสิทธิ์ Media เดิมยังคงตามข้อกำหนดของตน ไม่ย้ายสูตรอาหารไปโมดูลอื่นเอง.

Ticket 16 ใช้ Status resolved เพราะมีคำตอบขอบเขตแล้ว โดย disposition เป็น removed by user ไม่ใช่ implementation complete. ถอน dependency 16 ของ API 19 และเดิน frontier ต่อได้ตามสถานะจริง ไม่มี phase gate ผ่านจากการตัดโมดูลเพียงอย่างเดียว.

## เอกสารที่ถูกแทนและประวัติ

แทน baseline SRS ที่กำหนด Family Legacy, ADR-0023 และส่วน Legacy ใน requirements/roles/roadmap/pre-code plan. เก็บ baseline/research/ticket comments/prototype เดิมเป็นประวัติ ไม่ลบหรืออ้างเป็นข้อกำหนดใช้งาน. docs/legacy.md เก็บเพื่อการตามรอยเท่านั้น; ฟีเจอร์ที่ยังปรากฏใน mock ไม่ใช่งานส่งมอบ.

ไม่มีการเปลี่ยนโค้ด/setup/เลือก library/ผู้ให้บริการจากคำสั่งนี้. ยังต้องปิด Phase 0 และคุย library/coding conventions แยกก่อน implementation ตามเดิม.
