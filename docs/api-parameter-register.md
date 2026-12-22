# Parameter register — ค่าที่ยืนยันแล้ว / ข้อเสนอ / ยังเปิด (ticket 19)

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้รวบ **ตัวเลข เวลา TTL/retention ขีดจำกัด และหน่วย** ที่กระจายอยู่ใน [requirements](requirements.md)/ADR/spec/contract ร่าง เพื่อแยกชัดว่าอันใดผู้ใช้/ADR ยืนยันแล้ว อันใดเป็นข้อเสนอออกแบบของ agent และอันใดยังต้องพิสูจน์/ตัดสินใน Ops20/QA21/OQ-11/OQ-13/รอบ library. **ไม่เปลี่ยนพฤติกรรมผลิตภัณฑ์และไม่ freeze ค่าใดเพิ่ม:** แถว “ข้อเสนอ” ไม่ใช่คำตอบผู้ใช้; แถว “เปิด” ห้าม agent เติมเอง.

## 1. กติกาการอ่าน

- **ยืนยันแล้ว** = มาจาก ADR/spec/คำตอบผู้ใช้ที่มีอยู่ก่อนหน้า; เอกสารนี้เพียงรวบรวม ไม่ได้ยืนยันซ้ำหรือตีความใหม่
- **ข้อเสนอ** = ค่าทางเทคนิคที่ agent เสนอใน contract ร่าง (เช่น TTL idempotency, cursor limit) — ต้องผ่าน Ops20/QA21/library review ก่อน freeze
- **เปิด** = ยังไม่มีค่า/กลไก/หลักฐาน; ต้องปิดในเจ้าของงานที่ระบุ
- การมี scenario `PARAM-*` เป็นเพียงแผนทดสอบ ไม่ใช่ผลรัน

## 2. บัญชี/ยืนยันตัวตน/คำเชิญ

| ค่า | ค่า/ข้อกำหนด | สถานะ | แหล่ง/หลักฐานที่ต้องมี |
| --- | --- | --- | --- |
| Passphrase | 15–128 Unicode code points หลัง NFC, ไม่ trim, มี blocklist ในระบบ, ไม่บังคับตัวพิมพ์/สัญลักษณ์, รองรับไทย/ช่องว่าง | ยืนยันแล้ว | [authentication](authentication.md), ADR-0009; ต้องทดสอบ Thai/Unicode/NFC |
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
| Backup rotation | 5 weekly snapshots, แต่ละชุดเก็บ ≥30 วัน, ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน; RPO ≤7 วัน, RTO เป้า 24 ชั่วโมง; พื้นที่ประมาณ 5× snapshot + temp/drill | ยืนยันแล้ว (นโยบาย) | ผู้ใช้ยืนยัน 2026-12-22, ADR-0007, OQ-12 |
| Capsule sealed หลังลบ Family | เก็บถึงกำหนด + ผู้รับเดิม; ไม่มีผู้รับ eligible เหลือคงถึงกำหนดแล้ว purge; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา | ยืนยันแล้ว (ผลกระทบ) | ผู้ใช้ยืนยัน 2026-12-22, CAP-33/34, OQ-08 |
| LINE delivery log | 90 วัน (LINE อยู่นอก scope รุ่นแรก) | ยืนยันแล้ว (อนาคต) | ADR-0007 |

## 5. ค่าเทคนิคที่ยังเป็นข้อเสนอ/เปิด

| เรื่อง | ข้อเสนอ/สถานะ | ต้องปิดที่ |
| --- | --- | --- |
| Idempotency retention | `K0` ไม่เก็บผล; `K1` 24 ชม. (ข้อเสนอ); `K2` 7 วัน (ข้อเสนอ); `K3` ตามอายุโดเมน | cross-cutting §1; freeze หลัง Ops20/QA21 ประเมินพื้นที่ |
| Idempotency key | ≥128 bits, รูปแบบ `[A-Za-z0-9_-]{22,128}`, header `Idempotency-Key` (ชื่อยังไม่ freeze); in-flight → 409 + Retry-After; cleanup job cadence เปิด | cross-cutting §1; library/security |
| Signed URL default TTL | ช่วงที่อนุญาต ≤5 นาที (ยืนยันแล้ว); ค่า default จริง/กลไก signing/cache/revocation เปิด | OQ-07, Ops20, QA21 |
| Export download link lifetime | authorization/record 7 วัน (ยืนยันแล้ว); กลไก download ตรวจสิทธิ์ทุกครั้ง/ไม่มี bearer link 7 วัน; storage token ถ้ามีต้องสั้น/หนึ่งครั้งหรือ proxy — ข้อเสนอ ยังไม่ freeze | OQ-07, Ops20, QA21 |
| List paging limit | ข้อเสนอเริ่มต้น `limit` default 20, max 100 (ยังไม่ freeze); ต้องทดสอบกับ Members/Boards/Media/Audit/Quota | QA21/Ops20 |
| JSON body size limit | ข้อเสนอเริ่มต้น 64 KiB สำหรับ JSON ทั่วไป และ 1 MiB สำหรับ payload ข้อความยาว (Memories/Capsule/Profile fields) — ยังไม่ freeze; upload แยกตามชนิดไฟล์ | QA21/API contract |
| Search query length/normalization | ข้อเสนอจำกัดความยาว/escape wildcard; วิธี normalize/collation/Thai search เปิด | architecture/library cycle, QA21 |
| Rate-limit buckets (ใหม่) | ต้องมี bucket ต่อ endpoint กลุ่ม, upload, URL/thumbnail, export/tree PDF, realtime; ตัวเลข/time window/header/storage เปิดทั้งหมด; ต้องไม่ตัด 10 editors/board | cross-cutting §2.3, QA21/Ops20 |
| Board realtime timeout/lease/order | transport/lease/timeout/backoff/queue persistence ไม่ได้ freeze จาก mock | ADR-0019/0020, ticket 14 → library/QA |
| Storage units/GB/free-tier | MB/MiB/GB ที่แสดง, เพดาน bytes ต่อ Family/ระบบ, allowance provider, egress | OQ-11, Ops20 (ห้าม agent ตั้ง GB เอง) |
| Backup capacity/operator/drill/key | จำนวน/ตำแหน่ง snapshot, encryption key custody, restore drill, alert, ผู้ดูแล | OQ-12/Ops20/QA21 |
| Export bulk size/time limit | ขนาด ZIP สูงสุด/เวลา generate/queue timeout/part handling | Ops20/QA21 |
| Tree PDF limits | จำนวนหน้า/ขนาด/performance ที่ 300/1,000 คน 10 รุ่น; route download/one-active/reauth policy ตาม RF-03 | QA21/ADR-0014 |
| Capsule opened record/notification | opened record retention ปลายทาง, popup duration, notification list retention | ADR-0027/0028, Ops20 |
| Privacy request flow/SLA owner | ช่องทาง/state/owner/SLA 7 วันทำการ (เป้าหมายยืนยันแล้ว); route/fields เปิด | Ops20/API19 |
| Cleanup/reservation algorithm | cleanup cadence/lease/batch/provider, reservation/reconciliation, deletion-ledger design | OQ-04/Ops20 |
| Password hashing/CSRF/cookie/security libs | algorithm/params/CSRF mechanism/header/CSP/session storage; auth library แนวทาง Better Auth + ตารางเราเอง (ADR-0035) | ต้อง freeze/พิสูจน์ OQ-13 + security review ก่อน implement |
| Date/sibling/storage representation | ปี พ.ศ./C.E., sibling order storage, EventDate representation/serialization | architecture contract, API freeze |
| Field/enum names | route/field/error enum ทั้งหมดยังเป็นข้อเสนอ (ดูแต่ละ contract) | API freeze หลัง review |
| MB/GB display vs exact bytes | เก็บ bytes จริง; หน่วยแสดง/ปัดเศษต้อง freeze กับ Ops20/OQ-11 | OQ-11/Ops20 |

## 6. Scenario ตรวจรับค่าพารามิเตอร์ (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | สิ่งที่ต้องพิสูจน์ | เจ้าของ/trace |
| --- | --- | --- |
| PARAM-01 | Login ผิด 5/15 นาทีต่อบัญชี + พัก 15 นาที + per-IP/device limit; session 30d+14d / 12h+1h หมดจริง; revoke ตัดทันที; reauth 10 นาทีหมดจริง; passphrase Thai/Unicode/15–128 | QA21, security; cross-cutting §2 |
| PARAM-02 | Invite/recovery: 24 ชม., 5 wrong เพิกถอน, single-use, recovery 10 รหัส hash/ใช้ครั้งเดียว/ชุดเก่าใช้ไม่ได้, invitation record purge 30 วัน, unverified 7 วัน | QA21/Ops20 |
| PARAM-03 | Count quota 5/5/5 รวม draft/archive; media caps 20+2/10 นาที; lowering ceiling ไม่ลบของเดิม; grant ใช้ครั้งเดียวไม่หมดอายุ; quota request pending เดียว | QA21; QT-01–26 |
| PARAM-04 | ภาพ input 20MB/ชนิดที่ไม่อยู่ในรายการถูกปฏิเสธ; main ≤2048px/≤2MB JPEG/PNG; วิดีโอ ≤100MB และ ≤10 นาทีต้องผ่านทั้งคู่; strip GPS; failed upload cleanup 24 ชม.; ไม่ raw fallback | QA21/Ops20; MED-01–50 |
| PARAM-05 | Soft delete purge 30 วัน; Board/Memories/Capsule permanent ไม่คืนผ่าน backup; audit 1 ปี; export artifact 7 วัน/1 active; backup 5 weekly ≥30 วัน/RPO-RTO/restore drill | QA21/Ops20; CLEAN-10/11 |
| PARAM-06 | URL TTL ≤5 นาที/export download ตรวจสิทธิ์ทุกครั้ง; default TTL, cache/CDN, clock skew และ revocation residual วัดจริง; log redaction | QA21/Ops20; URL-EXP-01–10 |
| PARAM-07 | Paging limit/cursor, body size, rate-limit bucket ใหม่, search/collation วัดกับ 10 editors/บอร์ด, 300/1,000 คน 10 รุ่น, Thai search; ตั้งค่าแล้วไม่ตัดงานปกติ | QA21/Ops20 |
| PARAM-08 | Idempotency record cleanup TTL K1/K2, in-flight lease/timeout, storage footprint; cleanup/reservation reconciliation; backup capacity/key/operator | QA21/Ops20/OQ-11/OQ-12 |

## 7. Recommended defaults proposal — สำหรับ D5 freeze review (ยังไม่ freeze)

ค่าด้านล่างเป็น recommendation เพื่อให้ผู้ใช้/QA21/Ops20/library review ตัดสินครั้งเดียว; **ห้ามถือว่า frozen จนบันทึกใน sign-off/contract**.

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
| Units/date/search (ยังไม่ตัดสิน) | เก็บ bytes เป็น integer จริง; หน่วยแสดง MB/MiB/GB + ปี พ.ศ./C.E. ของ EventDate + search/collation ไทย ต้อง freeze กับ product/Ops/architecture/library | **ไม่เลือกค่าแทนในเอกสารนี้**; ดู §5 เปิด |

## 8. เอกสารที่เกี่ยวข้อง

- ค่าที่มาจากข้อกำหนด: [requirements](requirements.md), [authentication](authentication.md), [account-lifecycle](account-lifecycle.md), [quotas](quotas.md), [media](media.md), [board-collaboration](board-collaboration.md), [time-capsule](time-capsule.md), ADR-0007/0009/0019/0020/0027/0028/0029/0030/0031/0032/0033/0034
- ข้อเสนอเทคนิค: [api-cross-cutting-contract.md](api-cross-cutting-contract.md), [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md), [api-capability-contract.md](api-capability-contract.md), [api-access-export-contract.md](api-access-export-contract.md), [api-trace-matrix.md](api-trace-matrix.md)
- **ไม่มี product decision ใหม่ในเอกสารนี้; ไม่ freeze contract/library; ไม่ resolve ticket 19; ไม่ใช่ Phase 0 exit.**
