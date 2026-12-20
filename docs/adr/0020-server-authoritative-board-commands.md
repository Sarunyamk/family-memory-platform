# ส่วนกลางยืนยันการแก้บอร์ดและข้อมูลที่บันทึก

วันที่: 2026-12-20; สถานะ: ผู้ใช้ยืนยัน Q1/Q2 ใน [ticket 14](../../.scratch/product-docs/issues/14-realtime-collaboration-semantics.md)

## ข้อตัดสินใจ

ให้ส่วนกลางตัดสินว่าใครแก้วัตถุได้และข้อมูลใดบันทึกแล้ว. Client แสดง preview ระหว่างลากหรือแก้ได้ แต่แสดง “บันทึกแล้ว” เมื่อได้รับการยืนยันเท่านั้น. ใช้ร่วมกับการแก้ทีละคนต่อชิ้นตาม ADR-0019 ไม่ให้แต่ละเครื่องตัดสินสิทธิ์/ข้อมูลล่าสุดแยกกันแล้วทับงาน

หนึ่ง gesture ลาก/ย่อขยาย/หมุนที่จบแล้วเป็นหนึ่งรายการ Undo; จบแก้ข้อความ crop หรือปรับสี/ฟอนต์หนึ่งครั้งเป็นหนึ่งรายการเช่นกัน ไม่ย้อนทุกจังหวะนิ้วหรือผูกหนึ่ง Undo กับหนึ่ง network message. Undo/Redo ยังตรวจสิทธิ์และไม่ทับงานผู้อื่นตามกฎเดิม

## เหตุผลและผลตามมา

ตรงกับความต้องการหลายคนแก้แผ่นเดียวกัน แต่ไม่แก้ชิ้นเดียวกันซ้อน; ต้องแยก preview/presence, active edit, committed state, draft และ undo history. ป้องกันการใช้ client cache/คำสั่งเก่าเป็นหลักฐานสิทธิ์หลังหลุดหรือถูกถอน role

ไม่ใช่การเลือก library/provider, CRDT implementation, storage engine, route/schema หรือ timeout. Logical requirements อยู่ใน [realtime contract](../board-realtime-contract-draft.md); API 19 รับการจัดลำดับ/version/idempotency/expiry, ops 20 รับ persistence/retention/monitoring, QA 21 รับหลักฐาน multi-client และ free-tier assessment ร่วมงานที่เกี่ยวข้อง. ยังไม่รันระบบจริงหรือรับรอง free-tier fit และไม่ผ่าน Phase 0 gate จาก ADR นี้
