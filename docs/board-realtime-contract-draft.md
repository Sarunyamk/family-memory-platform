# Logical contract ของ realtime บอร์ด — รอรายละเอียด API

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

> นโยบายลบทั้ง Board/Memories/Capsule เปลี่ยนเป็นยืนยันแล้วถาวรไม่มี trash/restore ตาม [ADR-0031](adr/0031-confirmed-permanent-container-deletion.md). ไม่เปลี่ยน Undo ของวัตถุภายใน Board หรือ metadata/สิทธิ์อ่าน.

สถานะ: ทิศทางส่วนกลางรับรองข้อมูลและหน่วย Undo ยืนยันแล้วใน [ticket 14](../.scratch/product-docs/issues/14-realtime-collaboration-semantics.md)/[ADR-0020](adr/0020-server-authoritative-board-commands.md). เอกสารนี้ระบุ logical guarantees เพื่อส่งต่อ ไม่ใช่ schema/route/token/expiry ที่ freeze; ชื่อไฟล์ draft คงไว้ให้ลิงก์เดิมใช้ได้. **แนวทาง transport ที่ผู้ใช้ยืนยัน 2026-12-22: Cloudflare Durable Objects + WebSocket (self-built server-authoritative room — [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md))**; รายละเอียด mechanism/field/expiry/rate/replay buffer ยังให้ API/architecture ออกแบบและพิสูจน์ free-tier capacity/revoke ก่อน freeze

## ทิศทางที่ยืนยัน: ส่วนกลางรับรองข้อมูลที่บันทึก

ให้ส่วนกลางเป็นผู้ตัดสินว่าใครกำลังแก้ชิ้นนั้น คำสั่งใดผ่านสิทธิ์ และข้อมูลใดบันทึกแล้ว; client แสดง preview ระหว่างลาก/แก้ได้ แต่ไม่ถือว่า preview เป็น saved. เหมาะกับกติกาทีละคนต่อชิ้นที่ผู้ใช้ยืนยัน โดยไม่ต้องเลือกกลไก CRDT/OT หรือยอมให้แก้ซ้อนแล้วทับกัน

```mermaid
flowchart LR
    A[เลือกวัตถุ: ไม่กันแก้] --> B[ขอเริ่มแก้ตามสิทธิ์]
    B --> C{ส่วนกลางให้แก้ชิ้นนี้หรือไม่}
    C -->|ได้| D[แสดง preview และส่งคำสั่ง]
    C -->|กำลังถูกแก้| E[แสดงผู้กำลังแก้ รอชิ้นนั้น]
    D --> F{ตรวจสถานะและบันทึก}
    F -->|สำเร็จ| G[ส่งข้อมูลที่ยืนยันแล้ว แสดง saved ปล่อยชิ้น]
    F -->|ปฏิเสธหรือยังไม่ทราบผล| H[ไม่แสดง saved ตรวจข้อมูลล่าสุด รักษาร่างตามสิทธิ์]
```

Diagram อธิบายลำดับเชิงเหตุผลตามทิศทางที่ยืนยัน ไม่อ้างว่ามี backend นี้แล้ว. การขอแก้ต้องผูกกับการเปิดหน้าหรือ connection นั้น ไม่ให้ User เดียวกันในอีกหน้าข้ามคนกำลังแก้; server representation/token/การหมดอายุยังให้ API/architecture ออกแบบ

## แยกสถานะเพื่อออกแบบ persistence และโหลดห้อง

| ชุดข้อมูล | แหล่งความจริงและขอบเขต | สิ่งที่ต้องออกแบบในงานปลายทาง |
| --- | --- | --- |
| Board/objects/reaction ที่บันทึกแล้ว | ส่วนกลางยืนยันและเก็บคงทนก่อนอ้างว่า saved; ไม่ใช้ snapshot client เก่าเขียนทับทั้งแผ่น | ที่เก็บ/atomic commit/revision/snapshot/retention ใน 19/20 ตามบริการที่จะเลือก |
| Active edit | ส่วนกลางอนุญาตต่อการแก้/หน้าและวัตถุ ไม่ใช่แค่ User ID; สิทธิ์เก่าหลังหลุด/ถูกปล่อยต้องใช้ส่งทับงานใหม่ไม่ได้ | การกันรับสิทธิ์ซ้อน การต่ออายุ/หมดอายุและหลักฐานปฏิเสธสิทธิ์เก่าใน 19/21 |
| Presence/preview | ชั่วคราวตาม scope Family/บอร์ด ไม่เผยข้อความร่างและไม่เก็บ cursor history ถาวร | Scope ห้อง/การส่ง/ล้างค้าง/rate limits และแยกจากบันทึกคงทนใน 19/20/21 |
| Undo/Redo | ประวัติคำสั่งตนแยกหน้าและบอร์ด หนึ่ง gesture/จบแก้เป็นหนึ่งรายการ ไม่เท่าจำนวน packet | รูปแบบ inverse/precondition และตรวจฐานล่าสุดใน 19/21 ไม่ผูกกับ revision ถาวรทั้งหมด |
| Draft | เครื่อง/บัญชี/เป้าหมายเดิม ≤24 ชั่วโมง ตรวจสิทธิ์ก่อนคืน/ส่ง; ไม่ใช่ข้อมูลที่ server รับรองว่าบันทึกแล้ว | วิธีเก็บ/ล้าง/หมดอายุ/หลายหน้า/revoke ใน 19/21 ไม่มีการเลือก storage API ตอนนี้ |

โหลดครั้งแรกหรือ reconnect ต้องให้ client ได้ committed state ที่สอดคล้อง แล้วรับการเปลี่ยนถัดมาโดยไม่ขาดช่วงหรือใช้ event เก่าทับ state ใหม่. API 19 ต้องระบุวิธี snapshot/catch-up/ตรวจลำดับ และกรณี event เก่าไม่อยู่แล้วให้กลับไปโหลด state ล่าสุด; ไม่อนุมานว่าเพียง subscribe หลัง fetch ก็ปราศจากช่วงว่าง. ผู้ถูกถอนสิทธิ์ต้องหยุดรับข้อมูลตาม scope ปัจจุบัน

ถ้าคำสั่งผลยังไม่ทราบ ให้ตรวจผลเดิม/ข้อมูลล่าสุดก่อน retry และห้ามแก้ payload แล้วอ้างว่าเป็นคำสั่งเดิม. คำสั่งจากการแก้ที่สิ้นสุด/ถูกปล่อยแล้วต้องไม่รับเป็นการต่ออายุสิทธิ์เก่าโดยปริยาย. Numeric expiry, ชื่อ version/cursor, รูปแบบ command IDs และ response/status mapping เป็นผลลัพธ์ที่ต้องตรวจรับใน 19 ไม่เดาค่าเพื่อปิดเอกสารนี้

## สัญญาเชิงพฤติกรรมที่ต้องส่งให้ API

| กรณี | ข้อกำหนดที่ยืนยันแล้ว | วิธีที่เสนอ/งานที่ยังต้องระบุ |
| --- | --- | --- |
| Client ขอแก้ | ตรวจบัญชี Family role/ownership สถานะบอร์ด/manual lock และคนกำลังแก้; ทีละคนต่อชิ้น | การรับสิทธิ์ต้องตัดสินร่วมกัน ไม่ให้สอง client คิดว่าได้พร้อมกัน; โครงสร้าง reservation/expiry ยังไม่เลือก |
| บันทึกวัตถุ | ตรวจสิทธิ์และสถานะปัจจุบันอีกครั้ง เครดิตเดิมคงอยู่ crop ไม่แก้ original | สั่งบันทึกเทียบฐานข้อมูลที่ client รู้; logical version/precondition/หน่วยคำสั่งและการจัดลำดับส่ง 19 ไม่กำหนด route/field จากเอกสารนี้ |
| ผลตอบกลับสูญหาย | ไม่บันทึกสำเร็จหลอก ไม่ส่งซ้ำจนเกิดวัตถุ/reaction ซ้ำ | ต้องมีวิธีระบุคำสั่งเดิมและตรวจผลเดิมก่อน retry; TTL/ขอบเขต idempotency/error mapping ส่ง 19 |
| เครือข่ายกลับมา | โหลดล่าสุดก่อนทบทวนร่าง ไม่ส่งทับอัตโนมัติ ไม่ใช้สิทธิ์เก่า | ตรวจ committed state และคำสั่งผลไม่ทราบ แยกจาก draft; reconnect ordering และ replay ต้องปิดก่อน implement |
| Archive/delete/revoke ชน save | ไม่รับบันทึกที่ขัดสถานะใหม่หรืออำนาจที่ถูกถอน | กำหนดจุดตัดสินลำดับและผลคำสั่งที่ยืนยันไปก่อนแล้วอย่างชัดเจน; ให้ QA ใช้เป็น expected result ไม่เดาลำดับจากเวลาบนเครื่องผู้ใช้ |
| Undo/Redo | คำสั่งตนในขอบเขตที่ยืนยัน ไม่ทับคนอื่น ไม่ข้ามสิทธิ์/history ของแต่ละหน้าไม่ปน | ตรวจฐานล่าสุดและย้อนเฉพาะผลของคำสั่ง ห้ามเอา snapshot ทั้งบอร์ดเก่ามาทับ; เปลี่ยน version/ผู้อื่นแก้ต้องแจ้งตาม policy |
| Draft | ข้อความร่างอุปกรณ์/บัญชีเดิม ≤24 ชั่วโมง ตรวจสิทธิ์ก่อนคืนหรือส่ง ล้างตามเหตุการณ์ | ขอบเขต user/Family/board/object, expiry cleanup, logout/หลายหน้า และที่เก็บต้องออกแบบ; ไม่เลือก storage API หรือ library ตอนนี้ |
| Presence | ปัจจุบันเท่านั้น ไม่เผยร่าง/ไม่เก็บ cursor history ถาวร | แยกจากคำสั่ง durable และ audit; room/การจำกัดส่ง/หมดอายุ/เก็บข้อมูลชั่วคราวต้องเทียบ free-tier และทดสอบ |

## เหตุการณ์ขอบที่ต้องทดสอบก่อนรับรอง

- สอง client เริ่มแก้พร้อมกันได้สิทธิ์เพียงหนึ่ง; อีก client ยังแก้วัตถุอื่นได้ รวมเปิด User เดียวคนละหน้า
- หน้าเดิมหลุดแล้วถูกปล่อย อีกคนเริ่มแก้ ต่อมาหน้าเก่าส่งคำสั่งค้างมา: ไม่ใช้สิทธิ์เก่าทับงานใหม่
- บันทึกสำเร็จแต่ client ไม่ได้รับผล แล้ว retry: ไม่สร้างวัตถุหรือ reaction ซ้ำ และไม่แสดง error ว่าข้อมูลไม่เคยบันทึกโดยไม่ตรวจ
- Archive/delete/revoke มีผลก่อนรับ save: ปฏิเสธการแก้ที่ขัดสถานะใหม่; การยืนยันที่เกิดก่อนหน้านั้นต้องมีผลที่อธิบายได้ตามลำดับกลาง
- Draft อยู่แต่ target ไม่พร้อม/เสียสิทธิ์: ไม่คืนข้อมูลหรือส่งร่างจาก cache เป็นทางข้ามสิทธิ์; logout/เปลี่ยนบัญชีในหลายหน้าต้องไม่แสดงร่างผู้ใช้ก่อนหน้า

## ข้อเสนอ logical API surface สำหรับ ticket 19 (แนวทาง transport เลือกแล้ว; schema/token/expiry ยังไม่ freeze)

ส่วนนี้แปลงข้อกำหนดจากตารางด้านบนเป็น logical surface ให้ API contract ใช้ต่อ; แนวทาง transport ที่ผู้ใช้ยืนยัน 2026-12-22 คือ Cloudflare Durable Objects + WebSocket (ADR-0035); baseline ตัวเลข/ชื่อ field ด้านล่างเป็น v1 candidate (agent-decided 2026-12-22) แต่ numeric/mechanism ต้องผ่าน Ops20/QA21 proof ก่อน final freeze

| เรื่อง | ข้อเสนอ logical contract |
| --- | --- |
| Room/connection auth | ตรวจ session cookie/บัญชี Active + Family membership + Board ว่ายังเข้าได้ + role/presence scope ทุก connection และทุกคำสั่ง; ไม่มี anonymous; ถ้าใช้ connection token ต้องสั้น ผูก session/room/บอร์ด, ไม่อยู่ใน URL ที่เก็บ log/history และไม่เก็บใน localStorage แบบถาวร (transport/token format เปิด) |
| Snapshot/state read | ใช้ `GET /api/families/{familyId}/boards/{boardId}/state` (Modules D) → committed board/sheet/objects/reactions summary + `stateCursor`/`snapshotVersion` + active edit summary ที่ผู้เรียกมีสิทธิ์เห็น; **ไม่มี** draft ข้อความ/unsaved preview/presence history; archived อ่านได้; ลบ/ไม่มีสิทธิ์ → 404 generic; cursor/version ชื่อจริง/อายุยังเปิด |
| Handshake ไม่มีช่วงว่าง | client ต้องได้ snapshot ที่ผูก `stateCursor` แล้วรับ event ที่มีลำดับมากกว่า cursor นั้นเท่านั้น; server ต้องให้ snapshot ณ จุดลำดับเดียวกันกับ event stream (atomic handshake) — ห้ามพึ่ง subscribe หลัง fetch แบบไม่มี sequence; ถ้า cursor เก่า/ไม่รู้/เกินช่วง buffer → `SNAPSHOT_EXPIRED` (ข้อเสนอ) ให้ client โหลด snapshot ใหม่ |
| Event envelope | ข้อเสนอ `{ streamId, sequence, boardRevision, type, payload, emittedAt }`; sequence เรียงต่อบอร์ด; event มีเฉพาะ committed state (object create/update/delete/lock/layer, reaction summary/change ตามสิทธิ์, board archive/unarchive/delete, edit-session changed, permission/visibility changed); ไม่มี draft/unsaved payload; event เก่าที่ client ยังไม่ได้รับเมื่อ reconnect ต้อง replay จาก buffer หรือสั่ง snapshot ใหม่ ไม่ silently ข้าม |
| Commands | ใช้ route/action ตาม Modules D (`edit-session`, object `PATCH`, `commands`, `sheet-layout`, `reaction`, archive/delete) โดย command endpoint มี `commandId` เป็น domain identity; ข้อเสนอ `GET /api/families/{familyId}/boards/{boardId}/commands/{commandId}` (หรือเทียบเท่า) สำหรับตรวจผลคำสั่งเดิมหลัง unknown result โดยตรวจสิทธิ์ปัจจุบันและไม่คืนข้อมูลที่ actor ไม่มีสิทธิ์แล้ว — ต้อง freeze ว่ามี route นี้หรือใช้ commandId ผ่าน endpoint อื่น |
| Active edit session | acquire/renew/release ผูก actor + page/connection + board + object + `editSessionId`; server ตัดสินทีละคนต่อชิ้น; TTL/heartbeat/lease/ค่าตัวเลข **เปิด** (ห้าม freeze จาก mock); save/cancel/release/disconnect ต้องปล่อยหรือให้หมดอายุตาม server; user เดียวหลายหน้า/เครื่องยังรอ; stale/expired session และคำสั่งหลัง release/revoke/archive/delete ถูกปฏิเสธ |
| Presence | ephemeral events: join/leave/selection/activeObject/cursor/current board; payload มี nickname/avatar ตามสิทธิ์/profile ปัจจุบัน + ตำแหน่ง/ชิ้น/สถานะแก้; **ไม่มีข้อความร่าง/unsaved**; ไม่เก็บ cursor history ถาวร; ล้างเมื่อออก/หลุด/ถูกถอน; coalesce/rate limit ตาม bucket ที่ freeze; ไม่มี audit/persistence |
| Draft ข้อความในเครื่อง | local only ≤24 ชม. ผูกอุปกรณ์+บัญชี+target; server ไม่รับ sync draft; ตรวจสิทธิ์/สถานะก่อนคืนหรือส่งทุกครั้ง; ล้างเมื่อบันทึก/ยกเลิก/logout/เปลี่ยนบัญชี/หมดอายุ; storage implementation/cleanup เปิด |
| Reconnect/revoked | reconnect ต้องขอ snapshot/resume ใหม่และตรวจสิทธิ์/สถานะบอร์ดปัจจุบัน; ถ้าถูกถอด membership/role/logout/บัญชี Inactive/บอร์ดถูกลบ → ปิด/ปฏิเสธ room และคำสั่งทันที; replay ต้องไม่คืน body/metadata/event ที่ actor ไม่มีสิทธิ์แล้ว |
| Errors/idempotency | ใช้ canonical error envelope: 409 `ACTIVE_EDIT_BUSY`/`EDIT_SESSION_EXPIRED`/`OBJECT_LOCKED`/`BOARD_ARCHIVED`/`REVISION_CONFLICT`/`IDEMPOTENCY_IN_PROGRESS`/`IDEMPOTENCY_KEY_REUSED`/`SNAPSHOT_EXPIRED` (ข้อเสนอ), 403/404/401/429 ตามนโยบาย; command/unknown-result ต้องตรวจผลเดิมก่อน retry; numeric timeout/expiry/rate limit คงใน [api-parameter-register.md](api-parameter-register.md) ยังไม่ freeze |

### v1 freeze candidate baseline (agent-decided 2026-12-22; numeric/mechanism proof ยังเปิด)

> ค่าด้านล่างเป็น baseline ให้ implement/ทดสอบหลังผ่าน Phase 0; ปรับได้หลังผล Ops20/QA21 โดยไม่ลด safeguards (เช่น rate/lease/timeout) และต้อง sync เอกสาร/contract.

| เรื่อง | v1 candidate baseline |
| --- | --- |
| State read | `GET /api/families/{familyId}/boards/{boardId}/state` → `{ stateCursor, snapshotVersion, board, objects[], reactions[], activeEditSummary[] }`; `stateCursor` เป็น opaque string ผูก board+sequence+epoch; `snapshotVersion` เป็น opaque commit token คู่กับ state; ไม่มี draft/presence history |
| Event envelope | `{ boardId, sequence, boardRevision, eventType, emittedAt, payload }`; `eventType` (v1 candidate): `object_created`, `object_updated`, `object_deleted`, `reaction_changed`, `edit_session_changed`, `board_archived`, `board_unarchived`, `board_deleted`, `access_changed`; `sequence` เรียงต่อบอร์ดจาก server เท่านั้น; ไม่มี draft/unsaved payload |
| Cursor/buffer | DO เก็บ event buffer ล่าสุดไม่เกิน 500 events หรือ 10 นาที (แล้วแต่ถึงก่อน; เทียบเท่า 1 ห้องบอร์ด); cursor เก่ากว่า buffer/คนละ epoch → 409 `SNAPSHOT_EXPIRED` แล้ว client ต้องโหลด state ใหม่; ไม่ replay ข้ามสิทธิ์ |
| Command result | `commandId` (UUID v4 จาก client) เป็น domain identity; `GET /api/families/{familyId}/boards/{boardId}/commands/{commandId}` ตรวจสิทธิ์ปัจจุบันและคืนผลเดิม/404 generic ถ้าไม่มีหรือหมดอายุ; result เก็บ `K1` 24 ชม. (BoardCommand.expiresAt); หลังหมดอายุให้โหลด state ล่าสุดก่อนตัดสินใจใหม่ |
| Active edit session | `POST .../objects/{objectId}/edit-session` → `{ editSessionId, objectRevision, expiresAt }`; lease TTL 30 วินาที, client renew ทุก 10 วินาที (endpoint renew ตาม transport); save/cancel/disconnect/release ปล่อยทันที; หมดอายุ/ถูกปล่อย/ถูกถอนสิทธิ์ → คำสั่งต่อ 409 `EDIT_SESSION_EXPIRED`/403/404; หนึ่ง active session ต่อ object (`WHERE released_at IS NULL`) |
| Presence | ephemeral เท่านั้น; ส่งไม่เกิน 10 updates/วินาที/connection (รวมในโควตาประ provisional ของ cross-cutting; ยังปรับได้หลังวัด); coalesce ตำแหน่ง/การเลือกก่อนส่ง; ล้างเมื่อออก/หลุด/ถูกถอน; ไม่มี audit/persistence |
| Auth re-check | ทุก connection ตรวจ session/บัญชี/Family membership/Board status ตอน handshake และทุกคำสั่ง; ตรวจซ้ำอย่างน้อยทุก 30 วินาทีระหว่างเชื่อมต่อ; revoke/logout/Inactive/archive/delete → ปิด room/ตัด event และปฏิเสธคำสั่งทันที; reconnect ต้อง handshake ใหม่ |

### Realtime scenarios (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | Scenario/expected |
| --- | --- |
| REALTIME-01 | handshake + reconnect: snapshot/cursor ตรงกับ event stream ไม่มีช่วงว่าง/ไม่ข้าม event; cursor เก่า/หมดอายุ → `SNAPSHOT_EXPIRED` แล้วโหลด snapshot ใหม่; event เก่าไม่ทับ state ใหม่ |
| REALTIME-02 | two clients + same user multi-tab เริ่มแก้ชิ้นเดียวกันได้สิทธิ์เดียว; อีก client แก้วัตถุอื่นได้; save/cancel/release/หลุดปล่อยชิ้น; stale session/คำสั่งหลัง release ไม่บันทึก |
| REALTIME-03 | unknown result: บันทึกสำเร็จแต่ client ไม่ได้รับผล → retry/ตรวจ commandId ไม่สร้างวัตถุ/reaction ซ้ำ; payload ต่างกับ commandId เดิมถูกปฏิเสธ; query ผลไม่เปิดข้อมูลถ้าไม่มีสิทธิ์ |
| REALTIME-04 | archive/delete/revoke/ปิดบัญชีชน save/edit-session: ตัดสินที่ server ตามลำดับ; หน้าค้าง/connection เก่าไม่บันทึก/ไม่รับ event ใหม่; ตัด room ทันที/คำสั่งถัดไป |
| REALTIME-05 | presence/draft: presence ไม่มีข้อความร่าง/unsaved, ไม่เก็บ history ถาวร, ล้างเมื่อออก/หลุด/ถูกถอน, rate/coalesce ทำงาน; draft ในเครื่อง ≤24 ชม. ตรวจสิทธิ์ก่อนคืน/ส่ง ล้างตามเหตุการณ์ ไม่คืนให้บัญชีอื่น/เป้าหมายที่เสียสิทธิ์ |
| REALTIME-06 | capacity/robustness: 10 editors + viewers บอร์ดเดียว 200 objects; reconnect หลายเครื่อง; packet/command ที่ผิดรูป/ปลอม/ไม่ได้รับสิทธิ์ถูกปฏิเสธ; rate limit ไม่ตัดงาน legitimate; ไม่มีข้อมูลเกินสิทธิ์ใน event/presence |

## งานที่ต้องตัดสินใจต่อและผู้รับช่วง

Ticket 14 ปิดพฤติกรรม/ทิศทางส่วนกลางและหน่วย Undo; 19 รับ API/schema/version/idempotency/errors/expiry/คำสั่งและการโหลดห้อง (v1 candidate baseline ด้านบน) — ยังต้องพิสูจน์กับ DO/WebSocket จริง; 20 รับ persistence/revision/snapshot retention/monitoring/backup; 21 รับ device/a11y/multi-client/expiry evidence/performance; 23 รับ media processing/consent/reference lifecycle. จำนวน viewers/User/Family รวมและงบศูนย์ต้องใช้ประเมินบริการจริง; แนวทาง provider/library เลือกแล้ว 2026-12-22 (Cloudflare DO + WebSocket — ADR-0035) แต่ยังไม่รับรอง free-tier capacity/revoke/lease/timeout/replay กับ 10 editors + viewers และไม่ใช้ผล research เก่าแทนหลักฐาน. แผน [MBT-25–29](board-acceptance.md) ยังไม่รันระบบจริง และรายละเอียดงานปลายทางเป็นเงื่อนไขก่อน implementation ไม่ถูกยกเลิกเพราะปิด ticket 14
