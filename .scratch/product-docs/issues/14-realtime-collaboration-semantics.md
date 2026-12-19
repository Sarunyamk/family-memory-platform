# 14 — ความหมายของ realtime collaboration, conflict, undo และ presence

Type: grilling
Status: open
Blocked by: 03, 09, 13
Created: 2026-12-17

## Question

ออกแบบ semantics ของ multiplayer editing บนบอร์ด โดยยึดผล research 03 และ object model 13 (HITL):

- สถาปัตยกรรม state: server-authoritative vs CRDT/OT, การเก็บ state ระหว่างแก้, การ persist ลง Neon, revision/snapshot, การโหลดบอร์ด/room ครั้งแรก
- presence/awareness: ใครเห็นใครออนไลน์, cursor/selection ของ Editor คนอื่น, สี/ชื่อ, การแสดง Viewer; ไม่เก็บ presence ค้างหลังออก
- conflict resolution ระดับ object: แก้ object เดียวกันพร้อมกัน (ย้าย/หมุน/แก้ข้อความ/ลบ), สร้าง object พร้อมกัน, ลบ vs แก้, undo ขณะคนอื่นแก้, lock object ใช้ได้/advisory หรือไม่, กติกา merge field ใดชนะและแจ้งผู้ใช้อย่างไร (ห้าม overwrite เงียบ)
- undo/redo แยกผู้ใช้: undo เฉพาะคำสั่งของตน, ขอบเขตหลัง reload/ออกจากห้อง, ถ้าคำสั่งนั้นถูกแก้/ลบโดยคนอื่นแล้วเกิดอะไร; redo stack
- network/offline: ไม่มี offline editing, แสดงสถานะ offline/reconnecting/saving/saved/error, ป้องกันการแก้ต่อเมื่อ offline, reconnect แล้วดึง state ล่าสุดอย่างไร; idempotency/ordering ของ command
- สิทธิ์ล่าสุดตาม ADR-0017/0018: ทุกสมาชิก Family รวม Viewer สร้าง/เพิ่มได้ สมาชิกทั่วไปแก้เฉพาะวัตถุตน ผู้สร้างบอร์ดแก้ทุกชิ้นในบอร์ดตน Family Owner แก้ทุกบอร์ด/ทุกชิ้นใน Family; reaction แก้แทนคนอื่นไม่ได้; ตัดสิทธิ์/revoke/room auth ฝั่ง serverตาม role/membership/สถานะบอร์ดปัจจุบัน
- conflict/recovery UX และ test scenarios (หลาย client, courier delay, reconnect, version ชนกัน) และ ADR

## Answer

<!-- เติมเมื่อ resolved -->

## Comments

- 2026-12-19 — รับ input ความคืบหน้า ticket 13 (ยัง claimed ไม่ใช่เริ่ม ticket 14): [boards](../../../docs/boards.md)/ADR-0018 และ [MBT-25–27](../../../docs/board-acceptance.md). ต้องปิด semantics เมื่อผู้เพิ่มกับ Family Owner แก้ชิ้นเดียวกัน, lock/crop/layer/text/delete/archive แข่งกัน, undo รายคน และ reaction ซ้ำ/ถอน/สลับ/retry โดยยังหนึ่งสถานะต่อคน. ≥10 editors/board รวม Viewer ที่มีสิทธิ์ร่วมเพิ่ม; presence จาก overview/บอร์ดต่าง ๆ ต้องออกแบบจริง ไม่ใช้ cursor จำลองเป็นหลักฐาน. ยังไม่เลือก protocol/provider หรือแก้ Status/Blocked by.

- 2026-12-19 — รับ input จาก ticket 12: [tree-layout](../../../docs/tree-layout.md) / ADR-0014/0016 กำหนด UX ของโปรไฟล์และความสัมพันธ์แก้ซ้อนให้แจ้งข้อมูลล่าสุด/คงฟอร์ม ไม่ทับเงียบ; root/layout เป็นกราฟร่วมและ view state ส่วนตัว. รับช่วงการสะท้อน graph/สิทธิ์/revoke/reconnect ที่เกี่ยวข้อง ไม่ใช้ UX นี้เปลี่ยน automatic board-object merge/per-user undo และยังไม่เลือก provider/protocol.
