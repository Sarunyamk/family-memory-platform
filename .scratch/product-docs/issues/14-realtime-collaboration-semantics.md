# 14 — ความหมายของ realtime collaboration, conflict, undo และ presence

Type: grilling
Status: resolved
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

Resolved 2026-12-20 — ผู้ใช้ยืนยันพฤติกรรมครบเจ็ดรอบ รวมทิศทางส่วนกลางและหน่วย Undo; ปิดเฉพาะ semantics/logical architecture ไม่ใช่ API/provider freeze หรือผ่าน Phase 0 gate.

| ขอบเขตเดิมของ ticket | ผลที่ยืนยัน/เอกสารหลัก | งานปลายทางที่ยังต้องตรวจ |
| --- | --- | --- |
| State/persistence/โหลดห้อง | ส่วนกลางรับรอง committed state แยก preview/presence/draft/active edit/history ตาม [ADR-0020](../../../docs/adr/0020-server-authoritative-board-commands.md)/[logical contract](../../../docs/board-realtime-contract-draft.md) | 19/20: version/atomic ordering/เริ่ม snapshot และ catch-up/idempotency/revision-retention; ไม่เลือก Neon/provider จากข้อความ baseline |
| Presence/สิทธิ์ | Family scope ชื่อเล่น/รูปโปรไฟล์/สถานะชิ้น/ตำแหน่ง ไม่เผยร่าง ไม่เก็บ cursor history ถาวร; อำนาจตาม ADR-0018/0019 | 19/21: room/revoke/expiry/rate และพิสูจน์ไม่มีสถานะค้างหรือเปิดข้อมูลข้ามสิทธิ์ |
| Conflict/lock/delete | ทีละคนต่อชิ้น เลือกเฉย ๆ ไม่กัน; role สูงไม่แทรก lock/layer/delete ชิ้น busy; ลบทั้งบอร์ด/คลังต้องเตือนและหยุดการแก้ที่ขัดสถานะ | 19/21: ใครได้รับสิทธิ์ก่อน/คำสั่งที่ส่งค้าง/old reservation และลำดับ commit ไม่ใช้ client clock ตัดสิน |
| Undo/Redo | Coverage/skip/redo/lifetime ยืนยันแล้ว หนึ่ง gesture/จบแก้เป็นหนึ่งรายการ ไม่ทับงานคนอื่น; history แยกหน้าและแผ่น | 19/21: inverse/precondition/คำสั่งและตัวอย่าง restore-delete; ถังขยะยังสิทธิ์เดิม |
| Offline/reconnect/draft | ไม่มี offline editing; saved เฉพาะยืนยันแล้ว ปล่อยหลัง save/cancel/หลุด; draft เครื่อง/บัญชีเดิม ≤24 ชั่วโมงตามเงื่อนไขล้าง/สิทธิ์ | 19/21: storage cleanup/retry/ผลคำสั่งไม่ทราบ/เวลา expiry และกรณี User เดียวหลายหน้า |
| Test/UX/ADR | [collaboration](../../../docs/board-collaboration.md), ADR-0019/0020 และ MBT-25–29 ใน [แผนตรวจรับ](../../../docs/board-acceptance.md) | 21 ยังต้องสร้างและรัน multi-client/device/perf/a11y; ไม่ใช้ 15 mock tests เป็นผล realtime |

API/ops/QA/Media รับช่วงรายละเอียดผ่าน Comments และเอกสารที่ลิงก์แล้ว; ยังไม่ claim/resolve งานเหล่านั้นหรือรับรอง free-tier fit. Library/provider และ coding conventions ต้องคุยกับผู้ใช้หลังเอกสารพร้อมตามคำสั่งเดิม ก่อน setup/implementation.

## Progress

สถานะล่าสุด resolved; ใช้ Answer/ADRs/เอกสารหลัก ไม่ใช้ข้อเสนอรอคำตอบในประวัติด้านล่างถามซ้ำ. ถัดไปตรวจ frontier; ไม่เริ่ม implementation หรือเลือก library/provider จากสถานะนี้.

- Owner: Codex; 2026-12-19. รับช่วงหลัง ticket 13 resolved ที่ 2ba4eb9; ตรวจ dependencies 03/09/13 resolved และ frontier สดแล้ว. ยัง Phase 0.2 ไม่เลือก library/provider หรือเริ่ม implementation.
- หลักฐานตั้งต้น: boards/ADR-0017/0018/MBT-01–29; เป้าหมาย 10 editors พร้อมกันในแผ่นเดียว รวม Viewer ที่สร้าง/เพิ่มได้, Family Owner แก้ทุกวัตถุได้, ไม่มี offline editing. ล็อกวัตถุถาวรโดยผู้ใช้แยกจากสถานะคนกำลังแก้.
- 2026-12-20 — ผู้ใช้ยืนยันรอบแรกแล้ว: active edit ทีละคนต่อชิ้น ไม่ยึดจากแค่แตะเลือก คนอื่นดู/react/แก้ชิ้นอื่นได้; undo ไม่ทับชิ้นที่คนอื่นแก้ต่อและแจ้งเหตุผล. ใช้ [ADR-0019](../../../docs/adr/0019-board-object-edit-reservation-and-safe-undo.md); ยังไม่เลือก protocol/timeout.
- ยืนยันรอบสองแล้ว: save สำเร็จ/cancel ปล่อยอัตโนมัติ หลุด/ปิดแอปไม่กันค้าง; offline หยุดแก้ คงข้อความร่างชั่วคราว กลับมาโหลดล่าสุดและทบทวนก่อนส่ง. บันทึก state/ข้อยกเว้นใน collaboration/ADR-0019/MBT-27.
- ยืนยันรอบสามแล้ว: board delete/archive ระหว่างคนแก้ต้องเตือนก่อนยืนยัน แล้วหยุดการแก้/บันทึกที่ขัดสถานะ ไม่ส่งร่างกลับอัตโนมัติ; Undo/Redo ประวัติตนแยกตามบอร์ดในรอบหน้า Boards กลับภาพรวม/สลับแผ่นยังอยู่ refresh/ออกหน้าเริ่มใหม่ งานบันทึกไม่หาย.
- ยืนยันรอบสี่แล้ว: busy-object lock/layer/delete ต้องรอว่าง แม้เป็นผู้สร้างบอร์ด/Family Owner; presence ชื่อเล่น/รูปโปรไฟล์/บอร์ด/selection/active edit/ตำแหน่งปัจจุบัน ไม่เผยข้อความร่าง ไม่เก็บประวัติเคอร์เซอร์ถาวร. เพิ่มกรณีตรวจรับใน collaboration/MBT-25/26.
- ยืนยันรอบห้าแล้ว: Undo coverage เฉพาะคำสั่งวัตถุ/จัดแผ่นที่ตนทำ ไม่รวม reaction/metadata/ธีม/lifecycle ทั้งบอร์ด; skip conflict แบบไม่ย้อนรายการอื่นในการกดครั้งเดียว และคำสั่งใหม่ในขอบเขต Undo ล้าง Redo ของแผ่นนั้นของตน. Undo ลบชิ้นไม่เพิ่มสิทธิ์ถังขยะ.
- ยืนยันรอบหกแล้ว: draft เครื่อง/บัญชีเดิม ≤24 ชั่วโมง ข้าม refresh ได้ ล้างเมื่อบันทึก/ยกเลิก/logout/เปลี่ยนบัญชี ตรวจสิทธิ์ก่อนแสดงคืน/ส่ง; บัญชีเดียวหลายหน้า/เครื่องยังต้องรอชิ้น busy และ Undo/Redo แต่ละหน้าไม่ปน ไม่เปลี่ยน auth policy.
- รอรอบถัดไป: Q1 แนวทางส่วนกลางยืนยันสิทธิ์แก้และข้อมูลที่บันทึก Client แสดง preview ได้แต่ไม่ถือว่า saved จนยืนยัน หากปฏิเสธให้ใช้ข้อมูลล่าสุดและคงข้อความร่างตามสิทธิ์ ไม่ส่งทับ; Q2 หนึ่ง gesture ลาก/ย่อขยาย/หมุนเป็นหนึ่ง Undo และจบแก้ข้อความ/crop/สี/ฟอนต์หนึ่งครั้งเป็นหนึ่ง Undo ไม่ใช่ทุกจังหวะ/ทุก network message. ทั้งสองเป็นข้อเสนอใน [contract draft](../../../docs/board-realtime-contract-draft.md) ไม่ใช่ provider/library/schema ที่เลือกแล้ว. ต่อไป review architecture/ordering/pending command/expiry และส่ง contract/QA ก่อน resolve.
- ผลงานรอบนี้: เตรียม [collaboration decision document](../../../docs/board-collaboration.md) แยกข้อยืนยัน/ข้อเสนอ/งานที่ยังเปิด; ยังไม่ resolve, ไม่ใช้ผล tests prototype เป็นหลักฐาน realtime.

## Comments

### 2026-12-20 — ยืนยันส่วนกลางและหน่วยคำสั่ง Undo

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: ส่วนกลางตัดสินสิทธิ์และข้อมูลที่บันทึกแล้ว Client preview ได้แต่ขึ้น saved หลังยืนยัน; หนึ่ง gesture ลาก/ย่อขยาย/หมุนหรือหนึ่งครั้งที่จบแก้ข้อความ/crop/สี/ฟอนต์เป็นหนึ่งรายการ Undo ไม่ย้อนทุก packet. สรุป ADR-0020 และปิด semantics/logical architecture; provider/library/schema/ค่า timeout และ runtime evidence ยังไม่ใช่สิ่งที่อนุมัติในคำตอบนี้.

### 2026-12-20 — ยืนยัน draft lifetime และบัญชีเดียวหลายหน้า

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: draft ในเครื่องและบัญชีเดิมไม่เกิน 24 ชั่วโมง ข้าม refresh ได้ ล้างเมื่อบันทึก/ยกเลิก/logout/เปลี่ยนบัญชี ตรวจสิทธิ์ก่อนคืน; บัญชีเดียวหลายหน้า/เครื่องยังต้องรอชิ้น busy และ Undo/Redo แต่ละหน้าไม่ปน. เป็น policy ไม่ได้เลือกวิธีเก็บ draft/library หรือเปลี่ยน login/session policy; storage/revoke/pending command ต้องทดสอบในงานปลายทาง.

### 2026-12-20 — ยืนยัน undo coverage/skip/redo

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: Undo/Redo ย้อนคำสั่งจัดวัตถุ/จัดแผ่นที่ตนทำ รวมเพิ่ม/แก้/ย้าย/ลบวัตถุ ไม่รวม reaction/เปลี่ยน metadata หรือธีม/สร้างหรือลบทั้งบอร์ด/คลัง; ถังขยะยังสิทธิ์เดิม. Undo ชนงานคนอื่นให้แจ้งและข้ามโดยไม่ย้อนรายการอื่นในการกดครั้งนั้น กดครั้งถัดไปจึงลองรายการก่อนหน้า; ทำงานใหม่หลัง Undo ล้าง Redo ของบอร์ดนั้นตามขอบเขต Undo. ยังไม่เลือก draft lifetime/การเปิดหลายหน้า/command protocol.

### 2026-12-20 — ยืนยัน busy-object operations และ presence

ผู้ใช้ตอบ “Q1 yes,Q2 yes”: วัตถุที่คนอื่นกำลังแก้ต้องรอว่างก่อนล็อก/เปลี่ยนชั้น/ลบ แม้เป็นผู้สร้างหรือ Family Owner ไม่แทรก; presence แสดงชื่อเล่น/รูปโปรไฟล์ บอร์ด/ชิ้นที่ดูหรือแก้และตำแหน่งปัจจุบัน ไม่เผยข้อความที่ยังไม่บันทึกหรือเก็บประวัติเคอร์เซอร์ถาวร. ไม่ถือว่าปิด undo coverage/skip/redo, draft retention, pending command หรือ timeout/protocol ครบแล้ว.

### 2026-12-20 — ยืนยัน board action ระหว่างแก้และอายุ undo

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: ลบทั้งบอร์ด/เก็บคลังระหว่างมีคนแก้ได้หลังเตือน เมื่อยืนยันหยุดแก้และไม่ส่งร่างกลับอัตโนมัติ; Undo/Redo ประวัติส่วนตัวแยกตามบอร์ดภายในหน้า Boards สลับแผ่น/กลับภาพรวมยังอยู่ refresh/ออกหน้าเริ่มใหม่ แต่งานที่บันทึกไม่หาย. ไม่ถือว่าตอบ manual lock/delete รายชิ้นที่ busy หรือ coverage/redo/presence ครบแล้ว.

### 2026-12-20 — ยืนยัน release และข้อความร่าง

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: บันทึกสำเร็จ/ยกเลิกปล่อยชิ้นอัตโนมัติ ปิดแอป/เน็ตหลุดระบบตรวจและปล่อยไม่กันค้าง; offline หยุดแก้ เก็บข้อความที่ยังไม่บันทึกชั่วคราว กลับมาโหลดล่าสุดและให้ทบทวนก่อนส่ง ไม่ auto-overwrite. ยังไม่รับรองอายุ/ที่เก็บร่างข้าม reload/ปิด browser หรือเลือก timeout/protocol.

### 2026-12-20 — ยืนยันรอบแรก

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”: ระหว่างลงมือแก้ชิ้นนั้นแก้ได้ทีละคนและแสดงผู้กำลังแก้ คนอื่นดู/react/แก้ชิ้นอื่นได้ การแตะเลือกเฉย ๆ ไม่ยึด; undo ไม่ย้อนทับชิ้นที่คนอื่นแก้ต่อและแจ้งเหตุผล. บันทึกใน ADR-0019/collaboration; ยังไม่ตอบเรื่อง timeout/release/reconnect/redo/history/protocol และไม่เริ่ม code.

- 2026-12-19 — รับ input ความคืบหน้า ticket 13 (ยัง claimed ไม่ใช่เริ่ม ticket 14): [boards](../../../docs/boards.md)/ADR-0018 และ [MBT-25–27](../../../docs/board-acceptance.md). ต้องปิด semantics เมื่อผู้เพิ่มกับ Family Owner แก้ชิ้นเดียวกัน, lock/crop/layer/text/delete/archive แข่งกัน, undo รายคน และ reaction ซ้ำ/ถอน/สลับ/retry โดยยังหนึ่งสถานะต่อคน. ≥10 editors/board รวม Viewer ที่มีสิทธิ์ร่วมเพิ่ม; presence จาก overview/บอร์ดต่าง ๆ ต้องออกแบบจริง ไม่ใช้ cursor จำลองเป็นหลักฐาน. ยังไม่เลือก protocol/provider หรือแก้ Status/Blocked by.

- 2026-12-19 — รับ input จาก ticket 12: [tree-layout](../../../docs/tree-layout.md) / ADR-0014/0016 กำหนด UX ของโปรไฟล์และความสัมพันธ์แก้ซ้อนให้แจ้งข้อมูลล่าสุด/คงฟอร์ม ไม่ทับเงียบ; root/layout เป็นกราฟร่วมและ view state ส่วนตัว. รับช่วงการสะท้อน graph/สิทธิ์/revoke/reconnect ที่เกี่ยวข้อง ไม่ใช้ UX นี้เปลี่ยน automatic board-object merge/per-user undo และยังไม่เลือก provider/protocol.
