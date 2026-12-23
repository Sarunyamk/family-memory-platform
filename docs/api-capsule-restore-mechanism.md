# Capsule หลังลบ Family และ Blind restore — mechanism contract ร่าง (OQ-08/OQ-09)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. ขยายจาก [api-action-contract-modules.md](api-action-contract-modules.md) กลุ่ม I/J, [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md) และ [api-trace-matrix.md](api-trace-matrix.md) ตามคำตอบผู้ใช้ 2026-12-22: **OQ-08** (Family ถูกลบแต่ sealed Capsule ยังไม่ถึงกำหนด → เก็บ Capsule+ผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิม active เปิดได้แม้ไม่มี membership ของ Family ที่ลบ; เจ้าของ active ยกเลิก/ลบก่อนกำหนด; FO/SA ไม่อ่าน body/preview/URL; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; CAP-33/34; **D1 ยืนยัน 2026-12-22: หลัง cancel = owner-only cancelled draft (A1-editable) — เจ้าของเดิมที่ active แก้/ลบถาวรได้, นับโควตาจนลบ, เก็บจนกว่า owner ลบ; [ADR-0036](adr/0036-cancelled-capsule-after-family-deletion.md)**) และ **OQ-09** (FO/SA blind restore ข้อมูล private ใน soft delete 30 วัน โดยเห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา ไม่เพิ่มสิทธิ์; D4 ยืนยัน guard A). **ยังเป็นร่างก่อน freeze**: ชื่อ field/table/scheduler/provider/library และรายละเอียดที่ระบุ "เปิด" ยังไม่เลือก; ไม่มี runtime test.

## 1. OQ-08 — Family-deleted sealed Capsule: ข้อมูลและ entitlement

| เรื่อง | ข้อเสนอ/กติกา |
| --- | --- |
| ข้อมูลขั้นต่ำที่ต้องคงหลังลบ Family | `capsuleId`, `originalFamilyId`, `ownerUserId` (ผู้สร้าง/เจ้าของเดิม), `state` (sealed/preserved), `openAt` Instant เดิม, `sealedRevision`/content refs, `frozenRecipients` (รายชื่อ User ผู้รับเดิม + openedAt ต่อคน), `familyDeletedAt`, `preservationReason`; เก็บ audit/deletion ledger แยก |
| สถานะ | Capsule ที่ยังไม่ถึงกำหนดต้องไม่ถูก purge พร้อม Family; state ยังเป็น sealed/preserved; หลังถึงกำหนดผู้รับที่ยังมีสิทธิ์เปิดได้; ไม่เปลี่ยนเป็น draft/ไม่เปิดก่อนเวลา; delete รายตัวยังถาวร/no restore |
| สิทธิ์ผู้รับหลัง Family ถูกลบ | ผู้รับต้องเป็น User ใน `frozenRecipients` + บัญชี Active; **ไม่ต้องมี membership ของ Family เดิม**; ต้องผ่าน sealed + server time ≥ openAt + source Media/consent ปัจจุบัน; ถ้า Inactive/ถูกระงับ/ไม่ใช่ผู้รับ → ไม่เห็น/เปิดไม่ได้; กลับมา Active ตามกฎเดิมใช้กำหนดเดิม; ถ้าไม่มีผู้รับที่ใช้ได้เหลืออยู่ คง Capsule ถึงกำหนดแล้ว purge; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family |
| สิทธิ์เจ้าของหลัง Family ถูกลบ | เจ้าของUserเดิมที่ยัง Active ยกเลิก/ลบ Capsule ก่อนถึงกำหนดได้ตาม OQ-08; ไม่โอนเจ้าของ/ไม่ให้ FO/SA ของ Family เดิม (ไม่มีแล้ว) หรือ SA platform อ่าน body/preview/URL ก่อนเวลา; รายละเอียด owner preview/edit หลังลบ Family ให้คงตาม continuity ของ ADR-0027 (อ่าน/แก้ก่อนกำหนด) เท่าที่ไม่ขัดข้อห้าม above; ถ้าเจ้าของ Inactive/ไม่ active ไม่มีใครได้ body เพิ่ม |
| FO/SA/SA platform | FO/SA ของ Family เดิมไม่เหลือ membership/scope; SA platform เห็น metadata/audit ตาม ADR-0028 ได้ แต่ไม่มี body/preview/URL ก่อนเวลา; ไม่เพิ่มสิทธิ์ลบ/แก้เนื้อหา/ผู้รับ/เจ้าของจาก platform role |
| Export/backup | Export ใด ๆ ต้องไม่รวม body/media ของ Capsule ก่อนถึงกำหนด; หลังถึงกำหนด export ต้องกรองสิทธิ์ปัจจุบัน (ไม่ถือว่าเป็นผู้รับ); backup เก็บ encrypted snapshot + deletion ledger; restore ต้องไม่คืน Capsule ที่เจ้าของลบถาวร/ไม่เปิดก่อนกำหนด และคง preserved capsule ตาม OQ-08 |
| Notifications/Presence | ข้อเสนอ: `capsule-notifications` ของผู้รับเดิมยัง derive จาก preserved Capsule (ชื่อเล่นผู้ส่ง/วันเปิด/ปุ่ม ไม่มี body/thumbnail) เมื่อถึงกำหนด; ack ต่อผู้รับ same cross-device; ไม่ล้างของคนอื่น/เจ้าของ preview; revoked/Inactive ไม่แสดง/ไม่แจ้ง |

## 2. OQ-08 — Action/guard matrix (ต่อจาก Modules I)

| Action | หลัง Family ถูกลบ (sealed, ก่อนถึงกำหนด) | ถึงกำหนดแล้ว |
| --- | --- | --- |
| list/detail metadata | เจ้าของ active/ผู้รับเดิม/SA platform ตาม scope; FO เดิมไม่มี scope; ไม่มี body/preview/URL | ผู้รับ User เดิม Active เปิด content ได้; เจ้าของ original active อ่าน read-only ตาม ADR-0027; SA/FO ไม่ได้ body |
| owner cancel/delete ก่อนกำหนด | เจ้าของ User เดิม Active ยกเลิก/ลบได้; **ยืนยัน D1 2026-12-22 (A1-editable):** หลัง cancel = cancelled draft owner-only ของเจ้าของเดิมที่ active; เจ้าของแก้ข้อความ/สื่อ/ลบถาวรได้; ไม่ re-seal/ไม่เพิ่มผู้รับ/ไม่ฟื้น Family/ไม่แจ้งเตือนหรือเปิดตามกำหนดเดิม; นับโควตา Capsule จนลบ; เก็บจนกว่า owner ลบ; delete ถาวร/no restore/คืน count ตามกฎเดิม ([ADR-0036](adr/0036-cancelled-capsule-after-family-deletion.md)) | ปฏิเสธการเขียน/แก้/เปลี่ยนวัน/ผู้รับ/เนื้อหา; ลบถาวรได้ตามสิทธิ์เดิมถ้าเจ้าของ active |
| seal/edit/เปลี่ยนผู้รับ/เพิ่มผู้รับ | เจ้าของ active แก้ sealed ตามเงื่อนไข/content readiness เดิมได้ก่อนกำหนด; **ห้ามเพิ่มผู้รับ/ฟื้น Family**; owner cancel/edit race กับ due ตรวจ server time transaction | ปฏิเสธทุกคำสั่งเขียน |
| recipient open/ack | 403/409 `TIME_GATE_CLOSED` ก่อนกำหนด; ack ไม่ mark | เปิด content สำเร็จ → openedAt ต่อ `(capsuleId, recipientUserId)`; partial load/auth fail ไม่ mark; idempotent/cross-device; opened record คงถาวรตามนโยบาย |
| purge/no-recipient | ยังไม่ purge ก่อนกำหนด | ถ้าไม่มีผู้รับที่ใช้ได้เหลืออยู่ (Inactive/ไม่มีบัญชี/ถูกถอนทั้งหมด) คงถึงกำหนดแล้ว purge ตามนโยบาย; ถ้ามีผู้รับ active ใช้สิทธิ์ต่อจนกว่าจะเปิด/ลบ; purge ต้องเคารพ shared Media refs/audit/deletion ledger |

### 2.1 Route ข้อเสนอสำหรับ Capsule หลังลบ Family (RF-11 — ยังไม่ freeze/ไม่ใช่ sign-off)

> หลังลบ Family แล้ว route แบบ `/api/families/{familyId}/capsules/...` (RF-05) ตรวจ membership/scope ไม่ได้; เพื่อให้ D1 A1-editable และ OQ-08 ทำงานได้จริง ข้อเสนอคือ namespace ตาม actor `/api/me/capsules/...` สำหรับ **preserved capsules (`familyDeletedAt != null`) เท่านั้น** (Capsule ใน Family ปกติยังใช้ route เดิม). ชื่อ route/field/guard ต้อง freeze กับ API/QA21/Ops20.

| Action (ข้อเสนอ) | Route ที่เสนอ | Actor/เงื่อนไข | หมายเหตุ |
| --- | --- | --- | --- |
| รายการ Capsule preserved ของฉัน | `GET /api/me/capsules` | actor Active; เห็นเฉพาะ Capsule ที่ตนเป็น owner หรือ frozenRecipient; projection ตาม role; cursor/limit; ไม่คืนข้าม actor/Family | ใช้แทน list ที่ผูก Family เดิม; recipients เห็น metadata/สถานะ; SA platform metadata/audit ตาม ADR-0028 แยก route admin (ไม่มี body/preview/URL) |
| อ่าน metadata | `GET /api/me/capsules/{capsuleId}` | owner/frozenRecipient ตาม scope; ไม่มี body/preview/URL สำหรับคนอื่น | ตรวจ `familyDeletedAt != null`, สิทธิ์ปัจจุบัน, ไม่คืน existence ให้ผู้ไม่มีสิทธิ์ |
| แก้ข้อความ/สื่อ (owner) | `PATCH /api/me/capsules/{capsuleId}` body `{ title?, text?, mediaIds?, expectedCapsuleRevision }` | เจ้าของเดิม Active; allowed สำหรับ preserved sealed ก่อนถึงกำหนด (ตามเงื่อนไข readiness เดิม) และ `cancelled` A1-editable; หลังถึงกำหนด reject; ห้ามเปลี่ยน openAt/ผู้รับ/seal/ฟื้น Family | ใช้ `expectedCapsuleRevision` + atomic check time/status; `K2`/`Idempotency-Key`; **ไม่รับอัปโหลด/เพิ่มสื่อใหม่ใน v1 ตาม [ADR-0042](adr/0042-cancelled-capsule-no-new-media-v1.md)** — `mediaIds` เลือก/ลบ/เรียงจากสื่อเดิมที่ยังมีสิทธิ์เท่านั้น |
| ยกเลิกก่อนกำหนด (owner) | `POST /api/me/capsules/{capsuleId}/cancel` body `{ expectedCapsuleRevision }` | เจ้าของเดิม Active + server time < openAt + state sealed; → `cancelled` owner-only A1-editable; กำหนดเดิมไม่แจ้ง/ไม่เปิด; ไม่ re-seal | atomic time/status/revision + cancel notification derivation/audit; `K2`; 409 `REVISION_CONFLICT`/`CAPSULE_LOCKED`/`STATE_CONFLICT` |
| ลบถาวร (owner) | `DELETE /api/me/capsules/{capsuleId}` body `{ confirmPermanent: true, expectedCapsuleRevision }` | เจ้าของเดิม Active; preserved sealed ก่อนกำหนดหรือ `cancelled`; not found/ไม่มีสิทธิ์ generic; หลังถึงกำหนดตามสิทธิ์เดิมใน [time-capsule.md](time-capsule.md) | permanent/no restore/no resurrection จาก backup (deletion ledger); คืน count ตามกฎเดิม; `K2`; audit; รายละเอียดโควตาหลังลบ Family เปิดใน §6 |
| Preview เนื้อหา (owner) | `GET /api/me/capsules/{capsuleId}/preview` | เจ้าของเดิม Active; ก่อนกำหนด owner preview ได้ ไม่ mark opened; หลังถึงกำหนดอ่านอย่างเดียว; ไม่คืน URL/body ให้ FO/SA | ใช้ projection เดียวกับ RF-05 preview; media ผ่าน access flow ปกติ |
| เปิดอ่านเนื้อหา (recipient) | `GET /api/me/capsules/{capsuleId}/content` | frozenRecipient + User Active + sealed + server time ≥ openAt + สิทธิ์/media ปัจจุบัน; Family เดิมถูกลบไม่ต้องมี membership | ไม่ auto-mark; partial load/auth fail ไม่ mark; ไม่ให้สิทธิ์ source/audience เพิ่ม |
| Acknowledgement opened | `POST /api/me/capsules/{capsuleId}/opened` | เรียกหลัง content โหลดสำเร็จเท่านั้น per recipient; idempotent/cross-device; ack ไม่ล้างของคนอื่น | response `{ capsuleId, recipientUserId, openedAt }`; ไม่มี read receipts |
| แจ้งเตือน recipient | `GET /api/me/capsule-notifications` (มีอยู่แล้วตาม RF-08) | frozenRecipient Active + ถึงกำหนด + sealed; ไม่มี body/thumbnail | preserved capsule ใช้ notification route เดิมได้ |

- **ตัดสินแล้ว v1 ([ADR-0042](adr/0042-cancelled-capsule-no-new-media-v1.md)):** ไม่รับอัปโหลด/เพิ่มสื่อใหม่เข้า preserved capsule/cancelled draft และไม่มี route media-uploads ของ preserved capsule (`POST /api/me/capsules/{capsuleId}/media-uploads` ไม่อยู่ใน v1); `PATCH` แก้ข้อความ/เลือก-ลบ-เรียง `mediaIds` จากสื่อเดิมที่ยังมีสิทธิ์เท่านั้น; การเปลี่ยนภายหลังต้องมี ADR/พื้นที่-โควตา/route ใหม่.
- **ยังเปิด/ต้อง freeze:** (1) พื้นที่/โควตาที่ผูกเมื่อ Family เดิมถูกลบ (S4/S7) และการนับโควตา Capsule ของ cancelled draft/owner หลัง Family ถูกลบ (D1 ระบุ “นับโควตาจนลบ” — freeze ขอบเขตกับ Quota/Usage ledger); (2) ชื่อ route/field/guard สุดท้ายของ RF-11 (ยังไม่ sign-off), สิทธิ์ของ owner หลังถึงกำหนด และ admin metadata route.
- **ไม่มี product decision ใหม่:** D1 A1-editable และ OQ-08 ยืนยันแล้ว; ตารางนี้เป็นข้อเสนอ route/guard ให้ freeze ก่อน implementation.

## 3. OQ-08 — Race/invariant และ cleanup

- Family deletion ต้อง atomic: ตรวจ Active User ≥1 Family guard → บันทึก preserved Capsule/deletion ledger → ลบ/ซ่อน Family records โดย purge job ข้าม sealed Capsule ที่ไม่ถึงกำหนด; purge job ต้องตรวจ state/openAt/deletion ledger ซ้ำก่อนลบ ไม่ใช้เพียง snapshot ตอนเริ่ม
- Due-time race: cancel/edit/seal/delete/open/ack ต้องตรวจ server time + state ใน transaction เดียวกัน; คำสั่งเขียนที่มาหลังถึงกำหนดถูกปฏิเสธ; stale notification/revision เก่าต้องไม่เปิด/แจ้งเตือนซ้ำ; cancel ก่อนกำหนดต้องทำให้งานแจ้งเตือนเดิมไม่ทำงาน
- Recipient eligibility: ใช้ frozen recipients + User Active + source rights/consent ปัจจุบัน; ไม่ใช้ membership ของ Family ที่ลบ; ไม่ใช้ชื่อเล่น/บัญชีซ้ำเพื่อเดา; recipient account ลบ/Inactive/ไม่มี User → ไม่เปิด; เมื่อกลับมา Active ใช้กำหนดเดิม; ไม่มีผู้รับ eligible → purge ที่ due
- Media refs: Capsule content refs ยังนับเป็น ref ห้าม cleanup จนกว่า Capsule จะถูกลบ/purge; source Media ที่ shared กับเนื้อหาอื่นคงอยู่ต่อ; source ถูกซ่อน/ถอน consent ต้องเคารพ placeholder/ปฏิเสธ partial load ตาม media ไม่ fallback raw
- Backup/restore: เก็บ deletion ledger/permanent-delete tombstone เพื่อไม่คืน Capsule ที่เจ้าของลบถาวร; preserved capsule ต้องอยู่รอด Family deletion และ restore ตามกติกา OQ-08; ต้องทดสอบ restore drill (Ops20/QA21)
- Audit: บันทึก family deletion + preservation, owner cancel/delete, recipient open/ack (ตามนโยบาย), purge/no-recipient, access rights changes; ไม่ log body/URL/secret; retention ตาม ADR-0007

## 4. OQ-09 — Blind restore ข้อมูล private (soft delete 30 วัน)

| เรื่อง | ข้อเสนอ/กติกา |
| --- | --- |
| ขอบเขต | เฉพาะชนิดข้อมูลที่ยังใช้ soft delete + restore 30 วัน (เช่น Member/Relationship และชนิดที่ระบุใน retention policy); **ไม่ใช้กับ Board/Memories/Capsule ที่ยืนยันลบถาวร/no-restore (ADR-0031)**; การ purge หลัง 30 วันเป็นของ Ops20 |
| สิทธิ์ผู้กู้ | FO/SA ตาม scope Family (ภายใน 30 วัน) กู้คืนได้; เจ้าของ/ผู้มีสิทธิ์เดิมกู้คืนของตนตาม rights ปกติ; helper/custodian ไม่ได้สิทธิ์นี้เอง; ผู้ไม่มีสิทธิ์อ่าน resource ไม่มีสิทธิ์ restore |
| Blind projection (ก่อน/หลัง restore) | list/detail ของ trash/restore แสดงเฉพาะ metadata ที่ไม่ใช่เนื้อหา: `resourceType`, `deletedAt`, `deletedBy` (ถ้ามี/ไม่เปิดเผยเกิน), `originalOwner`/`ownerRef` (ตามที่ตกลง), `refCount`; **ไม่มีชื่อเรื่อง/ชื่อไฟล์/preview/thumbnail/body/text/URL/ไฟล์/media**; response ของ restore สำเร็จไม่คืน body/ชื่อ; หลัง restore admin ยังไม่เห็นเนื้อหาจนมีสิทธิ์อ่านตามปกติ (owner/audience เดิม) |
| ผลการ restore | คืน visibility/ผู้ชม/เจ้าของ/สิทธิ์เดิม; ไม่เพิ่มสิทธิ์อ่าน/admin; ไม่คืน container ที่ลบถาวร/ไม่ฟื้น Family; ไม่ข้าม consent hold/คำขอซ่อน; retention window 30 วันนับจาก deletedAt; หมดอายุ/ถูก purge → 409/404 generic; restore ซ้ำ idempotent |
| Concurrency/audit | atomic: ตรวจ deletedAt/retention/สิทธิ์/conflict + restore state + bump revision + audit; concurrent purge/restore/การเปลี่ยนสิทธิ์ ตรวจ transaction; audit actor/target/type/deletedAt/restoredAt/requestId; ไม่มี body ใน audit/log; `K2` + `Idempotency-Key` required |
| UI/access | ต้องมี trash/restore flow สำหรับชนิดที่รองรับ (UI ยังไม่ออกแบบ/ไม่มีใน prototype); ปุ่มต้องไม่เปิดเผยชื่อ/preview ของ private; ใช้ generic metadata-only message |

## 5. Test scenarios (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | Scenario/expected |
| --- | --- |
| CAP-RS-01 | ลบ Family ที่มี sealed Capsule ยังไม่ถึงกำหนด + ผู้ใช้ทุกคนมี Family อื่น → Family ลบสำเร็จ; Capsule+frozen recipients เก็บ; purge job ไม่ลบก่อนกำหนด; user คนไหนไม่มี Family อื่น → Family deletion ถูกบล็อกก่อน |
| CAP-RS-02 | หลัง Family ลบ ผู้รับ User เดิม Active login เห็น Capsule/เปิด content ที่ถึงกำหนดได้แม้ไม่มี membership ของ Family เดิม; ผู้ใช้ที่ไม่ใช่ผู้รับ/ไม่มีบัญชี/Inactive เปิดไม่ได้; source consent/สิทธิ์ยังตรวจ |
| CAP-RS-03 | ก่อนถึงกำหนด: เจ้าของ active cancel/delete ได้; หลัง cancel ไม่มี notification/เปิดตามกำหนดเดิม/เปิดใหม่ได้; delete ถาวรไม่คืนผ่าน backup/restore; หลังถึงกำหนดการเขียนทุกชนิดถูกปฏิเสธ; FO/SA/SA platform ไม่ได้ body/preview/URL |
| CAP-RS-04 | ไม่มีผู้รับที่ใช้ได้เหลืออยู่ → คง Capsule ถึงกำหนดแล้ว purge; ไม่เปิดให้ผู้ดูแล; ไม่สร้างผู้รับใหม่/ไม่ฟื้น Family; shared Media ref คงจน cleanup |
| CAP-RS-05 | due-time race: cancel/edit/seal/delete/open/ack พร้อมกัน → ผู้ชนะตาม transaction; คำสั่งเขียนหลัง due ปฏิเสธ; stale notification/retry ไม่เปิดซ้ำ; ack ต่อผู้รับ cross-device/idempotent; partial load fail ไม่ mark |
| CAP-RS-06 | backup/restore: restore drill ไม่คืน Capsule ที่ลบถาวร; preserved Capsule ตาม OQ-08 ยังอยู่; deletion ledger ใช้ได้; export ไม่มี body ก่อนกำหนด; audit/log ไม่มี body/URL |
| CAP-RS-07 | FO/SA blind restore ข้อมูล private ใน 30 วัน: list/response มีเฉพาะ metadata (type/deletedAt/owner/refCount) ไม่มีชื่อ/preview/body/URL/ไฟล์; restore สำเร็จคืน visibility/owner/ACL เดิม; admin ยังอ่านเนื้อหาไม่ได้; owner restore ของตนได้ |
| CAP-RS-08 | blind restore หมดอายุ/ถูก purge/ไม่มีสิทธิ์/ไม่ใช่ชนิดที่รองรับ → 409/404 generic ไม่เปิดการมีอยู่; restore ซ้ำ/idempotency/race purge/permission change ถูกต้อง; audit ครบ; ไม่มี body ใน log |

## 6. ยังเปิดก่อน freeze

- OQ-08: รูปแบบ storage/table/deletion ledger, web notification derivation หลังลบ Family, purge timing/no-recipient detection, backup/restore proof, provider/library; owner cancel-after-family-delete draft location/visibility/edit ได้รับการยืนยันแล้ว 2026-12-22 (A1-editable, [ADR-0036](adr/0036-cancelled-capsule-after-family-deletion.md)); CAP-33/34 ยัง Planned; **route/field/guard ของ preserved capsule หลังลบ Family ข้อเสนอ RF-11 §2.1 ยังไม่ sign-off; ไม่รับอัปโหลดสื่อใหม่ v1 ([ADR-0042](adr/0042-cancelled-capsule-no-new-media-v1.md)); เหลือขอบเขตโควตา/พื้นที่หลังลบ Family ต้อง freeze.**
- OQ-09: รายชื่อ resource types ที่รองรับ + field metadata ที่ปลอดภัยต่อการเปิดเผย, retain/delete time anchor, UI trash/restore flow, authorization matrix สำหรับ owner/helper/admin, purge/restore races, audit schema; CLEAN-10/CAP-RS-07/08 Planned.
- ไม่มี product decision ใหม่ในเอกสารนี้; ไม่ resolve ticket 19; ไม่เริ่ม code/library.
