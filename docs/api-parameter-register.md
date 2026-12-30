# Parameter register — ค่าที่ยืนยันแล้ว / ข้อเสนอ / ยังเปิด (ticket 19)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวบ **ตัวเลข เวลา TTL/retention ขีดจำกัด และหน่วย** ที่กระจายอยู่ใน [requirements](requirements.md)/ADR/spec/contract ร่าง เพื่อแยกชัดว่าอันใดผู้ใช้/ADR ยืนยันแล้ว อันใดเป็นข้อเสนอออกแบบของ agent และอันใดยังต้องพิสูจน์/ตัดสินใน Ops20/QA21/OQ-11/OQ-13/รอบ library. **ผล sign-off D5a–e 2026-12-22 ([ADR-0039](adr/0039-phase0-route-and-technical-defaults-signoff.md)):** baseline §7 (wire/routing/idempotency/paging/body/media URL/export download/session+CSRF/revision/audit), หน่วยพื้นที่ decimal MB/GB (D5b), ปี พ.ศ. บน wire (D5c), ค้นหา NFC/substring (D5d), rate-limit ตัวเลข provisional (D5e). mechanism/field/enum สุดท้ายและ proofs ยังต้องปิดก่อน final freeze. แถว “ข้อเสนอ”/“เปิด” ด้านล่างคงบันทึกสถานะเดิมก่อน sign-off; ห้าม agent เติมค่านอกเหนือจากที่ยืนยัน.

## 1. กติกาการอ่าน

- **ยืนยันแล้ว** = มาจาก ADR/spec/คำตอบผู้ใช้ที่มีอยู่ก่อนหน้า; เอกสารนี้เพียงรวบรวม ไม่ได้ยืนยันซ้ำหรือตีความใหม่
- **ข้อเสนอ** = ค่าทางเทคนิคที่ agent เสนอใน contract ร่าง (เช่น TTL idempotency, cursor limit) — ต้องผ่าน Ops20/QA21/library review ก่อน freeze
- **เปิด** = ยังไม่มีค่า/กลไก/หลักฐาน; ต้องปิดในเจ้าของงานที่ระบุ
- การมี scenario `PARAM-*` เป็นเพียงแผนทดสอบ ไม่ใช่ผลรัน

## 2. บัญชี/ยืนยันตัวตน/คำเชิญ

| ค่า | ค่า/ข้อกำหนด | สถานะ | แหล่ง/หลักฐานที่ต้องมี |
| --- | --- | --- | --- |
| Passphrase | 8–128 ASCII printable (อังกฤษ: A–Z, a–z, 0–9, สัญลักษณ์, เว้นวรรค) หลัง NFC, ไม่ trim, ปฏิเสธภาษาไทย/Unicode อื่น, มี blocklist ในระบบ, ไม่บังคับตัวพิมพ์/สัญลักษณ์ | ยืนยันแล้ว (2026-12-24) | [authentication](authentication.md), [ADR-0058](adr/0058-english-only-passphrase-minimum-8.md); ต้องทดสอบ English ASCII/NFC/ปฏิเสธไทย |
| Login ผิด | 5 ครั้งใน 15 นาทีต่อบัญชี → พัก 15 นาที + backoff; ต้องมี per-IP/device abuse limit | ยืนยันแล้ว (ค่าต่อบัญชี); ตัวเลข per-IP เปิด | authentication; runtime/security test |
| Session จำเครื่อง | absolute 30 วันนับจากยืนยันตัวตน + idle 14 วัน, ไม่เลื่อน absolute expiry จากการใช้งาน | ยืนยันแล้ว | ADR-0009/authentication |
| Session ไม่จำเครื่อง | idle 1 ชั่วโมง + absolute 12 ชั่วโมง | ยืนยันแล้ว | authentication (ระบุใน contract ร่าง; ต้อง align กับ implementation spec ก่อน freeze) |
| Revoke session | logout/revoke/เปลี่ยนรหัส/admin reset/ระงับ User/กู้คืน บังคับตัด session/room ทันที; เปิด Inactive ต้อง login ใหม่ | ยืนยันแล้ว | ADR-0009/0010, authentication |
| Invitation token | 24 ชั่วโมง, ใช้ครั้งเดียว, ผิดครบ 5 ครั้งรวมทุกเครื่อง/IP → เพิกถอน, activation code 6 หลักแยกช่องทาง | ยืนยันแล้ว | authentication, ADR-0009 |
| Recovery codes | 10 รหัส, ใช้ครั้งเดียว, ≥128 bits ต่อรหัส, แสดงครั้งเดียว, เก็บ hash, ใช้แล้ว/ตั้งรหัสใหม่เพิกถอนชุดเดิม, ไม่ให้ admin session เต็มทันที | ยืนยันแล้ว | authentication |
| Reauth window | action สำคัญต้องยืนยันรหัสล่าสุดไม่เกิน 10 นาที (เปลี่ยนรหัส, invite/recovery โดย admin, เปลี่ยนสิทธิ์/โอน Owner, export, ลบ Family; contract ร่างเพิ่ม capability override/blind restore/quota admin) | ยืนยันแล้วสำหรับรายการใน authentication; รายการเพิ่มใน contract เป็นข้อเสนอ | authentication; ต้อง freeze รายการ action ที่ต้อง reauth |
| Reauth ผิด | ข้อเสนอ 5 ครั้ง/15 นาที ต่อ session/user + IP | ข้อเสนอ | cross-cutting §2.3 |
| Invitation record retention | 30 วันหลังใช้หรือหมดอายุ | ยืนยันแล้ว | ADR-0007 |
| Unverified account retention | 7 วัน (Ops20 retention schedule) | ยืนยันแล้ว | ADR-0007 |

## 3. โควตา ชนิดไฟล์ และสื่อ

| ค่า | ค่า/ข้อกำหนด | สถานะ | แหล่ง/หลักฐานที่ต้องมี |
| --- | --- | --- | --- |
| Count quota เริ่มต้น | 5 Board / 5 Memories / 5 Capsule ต่อ User ต่อ Family รวม draft/archive/รายการคงอยู่ | ยืนยันแล้ว | ADR-0030/quotas |
| Media caps Memories/Capsule | ≤20 รูป + ≤2 คลิปต่อรายการ, คลิปละ ≤10 นาที, ทุก role; Board ไม่มีเพดานจำนวนวัตถุ/รูป | ยืนยันแล้ว | quotas/media/ADR-0032 |
| ภาพ input | ≤20MB ต่อรูป, ภาพนิ่ง JPEG/JPG/PNG/WebP/HEIF-HEIC; ไม่รับ animated/RAW/SVG/HTML/executable | ยืนยันแล้ว | ADR-0032/media |
| ภาพ web main | ขอบยาว ≤2048px และ ≤2MB, รักษาสัดส่วน ไม่ crop/upscale, เก็บหนึ่งรูปแบบ JPEG ทั่วไปหรือ PNG เมื่อต้องรักษาความโปร่งใส, strip GPS, ไม่เก็บ raw original ถาวร | ยืนยันแล้ว | ADR-0032/media |
| วิดีโอ input | MP4 ที่ video H.264 และเสียง (ถ้ามี) AAC, ≤100MB และ ≤10 นาที ต้องผ่านทั้งสองเงื่อนไข; ไม่ auto-convert/trim; เฉพาะ Memories/Capsule | ยืนยันแล้ว | media/ADR-0032 |
| Upload ล้มเหลว/ยกเลิก | เก็บ temp/input/derived ไว้ cleanup ภายใน 24 ชั่วโมง; ไม่ fallback raw/public | ยืนยันแล้ว (retention) | ADR-0007; cleanup job ต้องพิสูจน์ |
| Draft ข้อความบอร์ดในเครื่อง | ≤24 ชั่วโมง ผูกอุปกรณ์+บัญชีเดิม ข้าม refresh ได้; ล้างเมื่อบันทึก/ยกเลิก/logout/เปลี่ยนบัญชี; ตรวจสิทธิ์ก่อนคืน/ส่ง | ยืนยันแล้ว | ADR-0019/board-collaboration |
| Active edit บอร์ด | 1 ผู้แก้ต่อวัตถุ; รองรับ ≥10 editors ในบอร์ดเดียว; 800ms เดิมเป็นข้อเสนอ ไม่ใช่ protocol | ยืนยันแล้ว (10 editors/1 editor ต่อ object); 800ms ไม่ใช่ protocol | ADR-0019/0020, requirements |

## 4. Retention, URL และ export

| ค่า | ค่า/ข้อกำหนด | สถานะ | แหล่ง/หลักฐานที่ต้องมี |
| --- | --- | --- | --- |
| Soft delete | 30 วันสำหรับชนิดที่ยังใช้ soft delete (Member/Relationship/ชนิดที่ระบุ); Board/Memories/Capsule รายตัวยืนยันลบถาวรไม่มี trash/restore | ยืนยันแล้ว | ADR-0007/0031, OQ-09 |
| Audit log retention | 1 ปี | ยืนยันแล้ว | ADR-0007 |
| Export artifact retention | 7 วัน; 1 active export ต่อ User (ต้อง freeze ว่า tree PDF นับร่วม); User export ตัวเอง / FO+SA Family export (reauth ≤10 นาที); tree PDF ตามสิทธิ์ดูผัง | ยืนยันแล้ว (ขอบเขต tree PDF/one-active รวมเป็นข้อเสนอ freeze) | ADR-0007/OPS-01, RF-03 |
| Export download authorization | ตรวจสิทธิ์ปัจจุบันทุกครั้งที่โหลด/ตัดได้ทันทีเมื่อสิทธิ์หรือเงื่อนไขไม่ผ่าน; ไม่ใช่ 7-day bearer link; ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้ | ยืนยันแล้ว (ผลกระทบ) | ผู้ใช้ยืนยัน 2026-12-22, ADR-0007; กลไก/หลักฐานยังเปิด OQ-07 |
| Media/preview/thumbnail signed URL | อายุ ≤5 นาที; URL ที่ออกแล้วใช้ได้จนหมดอายุแม้ถอนสิทธิ์/ซ่อน/ถอน consent; ขอใหม่ตรวจสิทธิ์ปัจจุบันทุกครั้ง | ยืนยันแล้ว (ผลกระทบ) | ผู้ใช้ยืนยัน 2026-12-22, SEC-02; กลไก/หลักฐานยังเปิด OQ-07 |
| Backup rotation | **อัปเดต 2026-12-23 ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)):** media ของจริง 1 + สำเนาสำรอง 1 ชุด; ฐานข้อมูลสำรองรายสัปดาห์ 2 snapshots (เก็บ 2 ชุดล่าสุด; ลบชุดเก่าสุดเมื่อเกิน 2 หลัง backup ใหม่สำเร็จ); RPO ≤7 วัน, RTO เป้า 24 ชั่วโมง; พื้นที่ประมาณ 2× media + DB dumps + temp/drill | ยืนยันแล้ว (นโยบาย 2026-12-23) | ผู้ใช้ยืนยัน 2026-12-23, ADR-0045, OQ-12; capacity/operator/drill ยัง Ops20/QA21 |
| Capsule sealed หลังลบ Family | เก็บถึงกำหนด + ผู้รับเดิม; ไม่มีผู้รับ eligible เหลือคงถึงกำหนดแล้ว purge; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา | ยืนยันแล้ว (ผลกระทบ) | ผู้ใช้ยืนยัน 2026-12-22, CAP-33/34, OQ-08 |
| LINE delivery log | 90 วัน (LINE อยู่นอก scope รุ่นแรก) | ยืนยันแล้ว (อนาคต) | ADR-0007 |

## 5. ค่าเทคนิคที่ยังเป็นข้อเสนอ/เปิด

| เรื่อง | ข้อเสนอ/สถานะ | ต้องปิดที่ |
| --- | --- | --- |
| Idempotency retention | **D5a baseline 2026-12-22:** `K0` ไม่เก็บผล; `K1` 24 ชม.; `K2` 7 วัน; `K3` ตามอายุโดเมน — accepted baseline; cleanup/storage footprint ต้องพิสูจน์ | cross-cutting §1; Ops20/QA21 วัดพื้นที่/lease |
| Idempotency key | **D5a baseline:** ≥128 bits, `[A-Za-z0-9_-]{22,128}`, header `Idempotency-Key` เท่านั้น; in-flight → 409 + `Retry-After` + lease 60 วินาที (ข้อเสนอ); cleanup job cadence เปิด | cross-cutting §1; security/Ops20/QA21 proof |
| Signed URL default TTL | ช่วงที่อนุญาต ≤5 นาที (ยืนยันแล้ว); **D5a baseline:** default 60 วินาที, `Cache-Control: private, no-store`, ออก URL ใหม่ตรวจสิทธิ์ทุกครั้ง; signing/mechanism/provider proof เปิด | OQ-07, Ops20, QA21 |
| Export download link lifetime | **D5a baseline:** method `POST`, server-mediated auth ตรวจสิทธิ์ทุกครั้ง/audit; token/stream อายุ ≤60 วินาทีหรือ one-time ถ้าใช้; artifact 7 วัน; ไม่มี static bearer 7 วัน | OQ-07, Ops20, QA21 range/retry/invalidation proof |
| List paging limit | **D5a baseline:** `limit` default 20, max 100; cursor opaque/server-bound; ไม่มี total count เว้นแต่ endpoint ระบุ | QA21/Ops20 วัดกับ Members/Boards/Media/Audit/Quota |
| JSON body size limit | **D5a baseline:** JSON ปกติ ≤64 KiB; payload ข้อความยาว/rich ≤1 MiB; header รวม ≤16 KiB; upload แยกตามชนิดไฟล์ | QA21/API contract ต้องไม่ตัดเคส Memories/Capsule/Profile จริง |
| Search query length/normalization | **D5d 2026-12-22:** normalize NFC; ค้นหา substring ไทย/อังกฤษ (Latin case-insensitive), escape wildcard, ไม่ตัดวรรณยุกต์/สระ; เรียง deterministic + id tie-breaker; ไม่ทำ Thai dictionary collation; query length ยังเปิด | architecture/QA21; ทดสอบ Thai search/ผลจริง |
| Rate-limit buckets (ใหม่) | **D5e provisional 2026-12-22:** ใช้ตัวเลขข้อเสนอ §7 เป็นค่าเริ่มต้น; bucket ต่อ endpoint กลุ่ม/upload/URL/thumbnail/export/tree PDF/realtime; ตัวเลข/time window/header/storage ยังเป็นข้อเสนอ/ชั่วคราว ปรับได้หลังวัดจริงโดยไม่ลด safeguards | cross-cutting §2.3, QA21/Ops20; ต้องทดสอบ 10 editors/board |
| Board realtime timeout/lease/order | transport/lease/timeout/backoff/queue persistence ไม่ได้ freeze จาก mock; **IT-014A (dev Worker, committed `7364f65`):** room ticket TTL 60s, event buffer 500 events/10 นาที, payload ≤64KB, cursor `epoch:sequence`; **IT-014B (dev Worker, committed `d70566e`):** edit-session lease TTL 30s, client renew ทุก 10s, internal `ttlMs` clamp 100–60,000ms, history 50 รายการ; **IT-014C increment 1 (dev Worker, committed `e4413ad`):** presence rate limit 10 updates/วินาที/connection (window 1,000ms), auth recheck interval 30s (ticket TTL 60s + DO alarm), connection-bound session — เป็น v1 candidate ยังต้องพิสูจน์ 10 accounts/Hibernation/alarm จริง/free-tier capacity; **IT-014C increment 2 (dev Worker, committed `ad4ac70`):** presence cursor `{x,y}` normalized 0..1 (client throttle 100ms, server rate limit 10/s เดิม), immediate sign-out/session revoke — เป็น v1 candidate ยังต้องพิสูจน์ DO Hibernation/production/free-tier; **IT-014C increment 3 (dev DB, committed `039c1cc`):** command result K1 24h (`commandId` actor+board scoped), outbox claim batch 50/lease 30s/ordered flush ; **IT-014C increment 4 (dev DB, committed `33544f5`):** transactional outbox ใน transaction เดียวกับ mutation/audit (rollback ถ้า outbox insert fail), maintenance endpoint limit 100 บอร์ด/ครั้ง (internal Bearer) ; **IT-014C increment 5 (dev DB, committed `3a8b761`):** outbox stale retention 7 วัน (candidate) + `discardedStale`, presence initials avatars ; **IT-014C increment 6 (dev Worker + schedule, committed `cee2063`):** Worker cron `*/5 * * * *` (candidate; dev no-op without ROOM_APP_URL), outbox status metrics (counts/oldest), avatar URLs ≤1024 http(s)/data PNG; **IT-014B increment 2:** undo delete ใช้ DELETE idempotency snapshot ภายใน K1 24 ชม. (candidate; no trash table), history per-board คงข้าม overview/สลับบอร์ด reset เมื่อ refresh/ออกหน้า Boards; **IT-014B increment 3:** sheet placement undo/redo ใช้ unified per-board LIFO history + PUT sheet-layout เดิมด้วย expectedSpaceRevision (409 conflict skip) — เป็น v1 candidate ยังต้องพิสูจน์ production cron/ROOM_APP_URL, alert exporter, multi-instance concurrency, photo upload UI/CSP, DO Hibernation/production/free-tier (IT-014C increment 7/production) | ADR-0019/0020/0035, [ADR-0139](adr/0139-it014a-realtime-room-foundation.md), [ADR-0140](adr/0140-it014b-active-edit-sessions-and-undo-redo.md), [ADR-0141](adr/0141-it014c-realtime-client-sync-presence-and-revoke.md), [ADR-0142](adr/0142-it014c-realtime-presence-cursor-session-revoke-and-capacity-proof.md), [ADR-0143](adr/0143-it014c-command-result-lookup-and-durable-outbox.md), [ADR-0144](adr/0144-it014c-transactional-outbox-and-maintenance-flush.md), [ADR-0145](adr/0145-it014c-outbox-stale-cleanup-presence-initials-and-revoke-sessions-proof.md), [ADR-0146](adr/0146-it014c-worker-cron-outbox-status-profile-avatars-password-change.md), ticket 14 → library/QA |
| Board metadata/sheet bounds (IT-013A assumption — ยังไม่ freeze) | name ≤80, description ≤500 (trimmed plain text, NFC), sheet x/y ±100000, width 320–4096, height 240–4096, default sheet 960×640 ที่ (0,0), themes `memory/good_day/travel`; metadata/lifecycle ใช้ `boardRevision`, sheet ใช้ `spaceRevision`; `confirmActiveEdits` ยังไม่มี edit session จริง; IT-014B increment 3: sheet placement undo/redo ใช้ PUT sheet-layout เดิม (x/y/width/height + expectedSpaceRevision; 409 `REVISION_CONFLICT` → conflict skip) โดย history เก็บ snapshot ครบ 4 ค่า; IT-014B increment 4: resize handle มุมล่างซ้ายบน canvas (pointer drag/keyboard ±24–120, clamp 320–4096×240–4096, x/y คงที่) + undo/redo ผ่าน snapshot เดิม, shrink ที่ทำให้วัตถุหลุดขอบ → 409; delete ใช้เฉพาะ `expectedBoardRevision` | IT-013B objects/reactions, IT-013C/D UI, contract/QA — [OPEN-07](open-questions.md), [ADR-0135](adr/0135-it013a-board-core-api-and-assumptions.md) |
| Board object bounds/assumptions (IT-013B — ยังไม่ freeze) | transform relative กับแผ่น, x/y ±100000, width/height 16–4096, rotation ±360° รอบ center, layer ±1e9 (safe ±2e9), text ≤2000, fontSize 8–256, สี `#RRGGBB`, crop normalized 0..1 (≥0.01), aspect tolerance 1%, sticker catalog 10 id สี่เหลี่ยม; rotated AABB ต้องอยู่ในแผ่น; sheet resize ที่ทำให้วัตถุหลุดขอบ → 409 `STATE_CONFLICT`; image sources profile library หรือ upload context บอร์ดเดียวกัน; IT-013E UI: crop form ใช้ % 0–100 (normalize 0..1; เต็มเฟรม 0/0/100/100 → null; client validation invalid/min 1%/ขอบ≤100%) + replace-media ผ่าน MediaLibraryPicker (POST เดิม reset crop/fit กรอบเดิม, edit session + Idempotency-Key); IT-014B increment 2: PATCH object รับ `layer` (±1e9, ห้ามผสม locked) สำหรับ undo/redo layer ค่าแม่นยำ + `POST .../objects/restore` ใช้ DELETE idempotency snapshot ภายใน K1 24 ชม. (same deleter only; คง id/creator/layer/reactions/media reference; 409 `REVISION_CONFLICT` เมื่อไม่มี/หมดอายุ/มีอยู่/dependency เปลี่ยน) + history per-board คงข้าม overview/สลับบอร์ด reset เมื่อ refresh/ออกหน้า Boards | IT-013C/D/E UI, IT-014 command/realtime, IT-011 media, contract/QA — [OPEN-08](open-questions.md), [ADR-0136](adr/0136-it013b-board-objects-reactions-and-media-references.md), [ADR-0147](adr/0147-it013e-board-image-crop-and-replace-media-ui.md), [ADR-0148](adr/0148-it014b-object-create-delete-layer-undo-and-page-scoped-history.md), [ADR-0149](adr/0149-it014b-sheet-placement-undo-and-unified-history.md), [ADR-0150](adr/0150-it014b-sheet-resize-handle-and-size-undo.md) |
| Storage units/GB/free-tier | **D5b 2026-12-22:** เก็บ bytes เป็น integer จริง; แสดง/ระบุ MB/GB แบบ decimal (1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes); เพดาน bytes ต่อ Family/ระบบ, allowance provider, egress ยังต้องพิสูจน์ | OQ-11, Ops20 (ห้าม agent ตั้ง GB เอง) |
| Backup capacity/operator/drill/key | จำนวน/ตำแหน่ง snapshot, encryption key custody, restore drill, alert, ผู้ดูแล | OQ-12/Ops20/QA21 |
| Export bulk size/time limit | ขนาด ZIP สูงสุด/เวลา generate/queue timeout/part handling | Ops20/QA21 |
| Tree PDF limits | จำนวนหน้า/ขนาด/performance ที่ 300/1,000 คน 10 รุ่น; route download/one-active/reauth policy ตาม RF-03 | QA21/ADR-0014 |
| Capsule opened record/notification | opened record retention ปลายทาง, popup duration, notification list retention | ADR-0027/0028, Ops20 |
| Privacy request flow/SLA owner | **D2 2026-12-22:** unified request record + manual workflow; SA owner/7 calendar-day (168 ชม., ไม่หักเสาร์-อาทิตย์/วันหยุด — ADR-0041) SLA pause awaiting once/duplicate 409/retention audit 1y/Member-no-User runbook/cancel until irreversible/no auto User delete; field/route เป็น v1 candidate; เขตเวลา/รูปแบบแสดงผล/Ops alert ยังเป็น Ops20 detail | Ops20/API19; ADR-0037 |
| Cleanup/reservation algorithm | cleanup cadence/lease/batch/provider, reservation/reconciliation, deletion-ledger design | OQ-04/Ops20 |
| Password hashing/CSRF/cookie/security libs | algorithm/params/CSRF mechanism/header/CSP/session storage; auth library แนวทาง Better Auth + ตารางเราเอง (ADR-0035) | ต้อง freeze/พิสูจน์ OQ-13 + security review ก่อน implement |
| Date/sibling/storage representation | **D5c 2026-12-22:** birthYear/deathYear/EventDate year เก็บและส่ง wire เป็น พ.ศ. ตามที่กรอก; system timestamps RFC3339 UTC; UI แสดง พ.ศ.; sibling order storage ยังเปิด | architecture contract, API freeze |
| Field/enum names | route/field/error enum ทั้งหมดยังเป็นข้อเสนอ (ดูแต่ละ contract) | API freeze หลัง review |
| MB/GB display vs exact bytes | **D5b 2026-12-22:** เก็บ bytes เป็น integer; แสดง MB/GB แบบ decimal (1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes); การปัดเศษ/เพดาน GB/OQ-11 ยังต้องพิสูจน์ | OQ-11/Ops20/QA21 |

## 6. Scenario ตรวจรับค่าพารามิเตอร์ (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | สิ่งที่ต้องพิสูจน์ | เจ้าของ/trace |
| --- | --- | --- |
| PARAM-01 | Login ผิด 5/15 นาทีต่อบัญชี + พัก 15 นาที + per-IP/device limit; session 30d+14d / 12h+1h หมดจริง; revoke ตัดทันที; reauth 10 นาทีหมดจริง; passphrase English ASCII/8–128/ปฏิเสธ Thai/Unicode | QA21, security; cross-cutting §2 |
| PARAM-02 | Invite/recovery: 24 ชม., 5 wrong เพิกถอน, single-use, recovery 10 รหัส hash/ใช้ครั้งเดียว/ชุดเก่าใช้ไม่ได้, invitation record purge 30 วัน, unverified 7 วัน | QA21/Ops20 |
| PARAM-03 | Count quota 5/5/5 รวม draft/archive; media caps 20+2/10 นาที; lowering ceiling ไม่ลบของเดิม; grant ใช้ครั้งเดียวไม่หมดอายุ; quota request pending เดียว | QA21; QT-01–26 |
| PARAM-04 | ภาพ input 20MB/ชนิดที่ไม่อยู่ในรายการถูกปฏิเสธ; main ≤2048px/≤2MB JPEG/PNG; วิดีโอ ≤100MB และ ≤10 นาทีต้องผ่านทั้งคู่; strip GPS; failed upload cleanup 24 ชม.; ไม่ raw fallback | QA21/Ops20; MED-01–50 |
| PARAM-05 | Soft delete purge 30 วัน; Board/Memories/Capsule permanent ไม่คืนผ่าน backup; audit 1 ปี; export artifact 7 วัน/1 active; backup media 1+1/DB 2 weekly snapshots (ADR-0045)/RPO-RTO/restore drill | QA21/Ops20; CLEAN-10/11 |
| PARAM-06 | URL TTL ≤5 นาที/export download ตรวจสิทธิ์ทุกครั้ง; default TTL, cache/CDN, clock skew และ revocation residual วัดจริง; log redaction | QA21/Ops20; URL-EXP-01–10 |
| PARAM-07 | Paging limit/cursor, body size, rate-limit bucket ใหม่, search/collation วัดกับ 10 editors/บอร์ด, 300/1,000 คน 10 รุ่น, Thai search; ตั้งค่าแล้วไม่ตัดงานปกติ | QA21/Ops20 |
| PARAM-08 | Idempotency record cleanup TTL K1/K2, in-flight lease/timeout, storage footprint; cleanup/reservation reconciliation; backup capacity/key/operator | QA21/Ops20/OQ-11/OQ-12 |

## 7. Recommended defaults proposal — ผล sign-off D5a–e 2026-12-22

**ผู้ใช้ยืนยัน 2026-12-22 ([ADR-0039](adr/0039-phase0-route-and-technical-defaults-signoff.md)):** D5a รับ baseline ตามตาราง §7 (wire/JSON, routing/versioning, idempotency header/pattern/K1 24 ชม./K2 7 วัน/lease 60 วินาที, paging 20/100, body 64 KiB/1 MiB + header 16 KiB, media URL default 60 วินาที/no-store, export download POST, session cookie `or_session` + CSRF `X-CSRF-Token`/Origin, revision fields/ไม่มี ETag v1, audit outcome/envelope); D5b เก็บ bytes integer + แสดง MB/GB decimal; D5c ปีเกิด/เสียชีวิต/EventDate ส่ง wire เป็น พ.ศ. + system timestamps RFC3339 UTC; D5d NFC + ค้นหา substring ไทย/อังกฤษ + เรียง deterministic/id tie-breaker (ไม่ทำ Thai dictionary collation); D5e ตัวเลข rate-limit ข้อเสนอเป็นค่าเริ่มต้น/ชั่วคราว ปรับหลัง Ops20/QA21 วัดจริงโดยไม่ลด safeguards. **mechanism/field/enum/route names สุดท้ายและ proofs (security/Ops/QA) ยังต้องปิดก่อน final freeze**; OQ-11/OQ-12/OQ-13 ยังเปิด.

ค่าด้านล่างเป็น recommendation ที่ผู้ใช้ยืนยันเป็น baseline/ข้อตกลงตาม D5a–e; **ห้ามถือว่า final frozen ทุกตัวจนกว่าจะปิด proof/field freeze**.

| หัวข้อ | ข้อเสนอ default | ต้องยืนยัน/หมายเหตุ |
| --- | --- | --- |
| Wire/JSON | UTF-8 JSON, field `camelCase`, IDs opaque string, Instant RFC3339 UTC, error code `UPPER_SNAKE`, enum wire lowercase snake_case | freeze ชื่อจริงหลัง schema review |
| Routing/versioning | `/api` = v1; breaking change → `/api/v2`; unknown route 404 generic; wrong method 405 `METHOD_NOT_ALLOWED` (เพิ่มใน catalog); no trailing-slash redirect; unknown query/filter → 422 | QA/frontend review; ห้าม leak route/resource |
| Idempotency | ใช้ header `Idempotency-Key` เท่านั้น; pattern `[A-Za-z0-9_-]{22,128}` (≥128-bit สุ่ม); K1 24 ชม., K2 7 วัน; minimal result; in-flight lease/timeout 60 วินาที (ข้อเสนอ) + `Retry-After`; cleanup daily/batch (Ops20) | Ops20/QA21 วัดพื้นที่/lease; replay ตรวจสิทธิ์ปัจจุบัน |
| Paging | `limit` default 20, max 100; cursor opaque/server-bound; ไม่มี total count เว้นแต่ endpoint ระบุ | QA/UX freeze; cursor expiry เปิด |
| Request body | JSON ปกติ max 64 KiB; payload ข้อความยาว/rich fields max 1 MiB; header รวม max 16 KiB (ข้อเสนอ) | ต้องไม่ตัดเคส Memories/Capsule/Profile จริง; freeze กับ QA |
| Media access URL | default TTL **60 วินาที** (ไม่เกิน 5 นาที), `Cache-Control: private, no-store`; new URL ตรวจสิทธิ์ทุกครั้ง | Ops20/QA21 วัด clock skew/cache/CDN/egress; provider ยังไม่เลือก |
| Export download | method `POST`; server-mediated auth ทุกครั้ง หรือ token/stream อายุ ≤60 วินาที one-time; artifact 7 วัน; ไม่มี static bearer 7 วัน | RF-03/Ops20/QA21 พิสูจน์ range/retry/invalidation |
| Rate limits (ข้อเสนอตัวเลขเริ่มต้น) | login: กฎ 5 ผิด/15 นาที/account ยืนยันแล้ว + per-IP/device 30 ครั้ง/15 นาที; invite/recovery per-IP 30/15 นาที + 5 wrong/token ยืนยันแล้ว; reauth/passphrase 5 ผิด/15 นาที; mutation ทั่วไป 120 req/min/user; media access URL 300 req/min/user (burst 30/10s); upload initiate 20/ชม./user + concurrent 3; export create 10/ชม./user + 1 active; realtime commands 30/วินาที/connection (burst 60); capsule/OD reads 60/min/user; 429 + `Retry-After` | ตัวเลขทั้งหมด **ยังไม่ freeze**; ต้องทดสอบ 10 editors/บอร์ด, viewers, gallery/OD และ upload จริงก่อน freeze; ไม่ใช้ rate limit แทน authorization/quota |
| Session/CSRF | cookie `or_session` (HttpOnly, Secure, SameSite=Lax, Path=/), CSRF token double-submit + header `X-CSRF-Token`, ตรวจ Origin/Referer allowlist; rotate session ID หลัง login/เปลี่ยนรหัส/reauth; CSRF protect แม้ login/logout/invite/recovery | ชื่อ cookie/header/mechanism freeze หลัง security/library review; ไม่เก็บ secret ใน localStorage |
| Revision/ETag | ใช้ `expected<Unit>Revision` fields + `REVISION_CONFLICT` เป็นหลัก; **ไม่ใช้ ETag/If-Match ใน v1** (ข้อเสนอ) | freeze กับ routing/field conventions; DELETE body per RF-07 |
| Audit | retention 1 ปี; action `snake_case`; outcome `success\|denied\|failed`; generic envelope + changeSummary; FO Family only/SA all; ไม่มี body/secret/URL | D3 กำหนด tiers ที่ต้องบันทึก; Ops20 immutable/purge |
| Units/date/search (ยืนยัน D5b–d 2026-12-22) | **D5b:** เก็บ bytes เป็น integer; แสดง MB/GB decimal (1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes); **D5c:** birthYear/deathYear/EventDate year wire เป็น พ.ศ. ตามที่กรอก + system timestamps RFC3339 UTC; **D5d:** NFC + substring ไทย/อังกฤษ (Latin case-insensitive), escape wildcard, ไม่ตัดวรรณยุกต์/สระ, deterministic + id tie-breaker, ไม่ทำ Thai dictionary collation | accepted baseline 2026-12-22; cap/GB/OQ-11 + QA21 Thai search proof ยังเปิด |

## 8. เอกสารที่เกี่ยวข้อง

- ค่าที่มาจากข้อกำหนด: [requirements](requirements.md), [authentication](authentication.md), [account-lifecycle](account-lifecycle.md), [quotas](quotas.md), [media](media.md), [board-collaboration](board-collaboration.md), [time-capsule](time-capsule.md), ADR-0007/0009/0019/0020/0027/0028/0029/0030/0031/0032/0033/0034
- ข้อเสนอเทคนิค: [api-cross-cutting-contract.md](api-cross-cutting-contract.md), [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md), [api-capability-contract.md](api-capability-contract.md), [api-access-export-contract.md](api-access-export-contract.md), [api-trace-matrix.md](api-trace-matrix.md)
- **ไม่มี product decision ใหม่ในเอกสารนี้; v1 freeze candidate ด้านชื่อ/field/enum ตาม register/D5a–e 2026-12-22; ค่า mechanism/rate/GB/backup ยังต้องพิสูจน์; ไม่ resolve ticket 19; ไม่ใช่ Phase 0 exit.**
