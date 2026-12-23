# Media access URL และ Export download — mechanism contract ร่าง (OQ-07)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. ขยาย [api-action-contract-modules.md](api-action-contract-modules.md) กลุ่ม F (Media access) และ J (Export) ตามผลกระทบที่ผู้ใช้ยืนยัน 2026-12-22 (OQ-07): media/preview/thumbnail signed URL ที่ออกแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent; export download ต้องตรวจสิทธิ์ปัจจุบันทุกครั้งที่โหลดและตัดได้ทันทีเมื่อสิทธิ์/เงื่อนไขไม่ผ่าน (ไม่ใช่ bearer link 7 วัน); ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้. **ผู้ใช้ sign-off 2026-12-22 (D5a/RF-03, [ADR-0039](adr/0039-phase0-route-and-technical-defaults-signoff.md)):** media URL default TTL 60 วินาที (≤5 นาที) + `private, no-store`; export download method `POST` และตรวจสิทธิ์ทุกครั้ง; routes `/api/me/exports/{exportId}/download`, `/api/families/{familyId}/exports/{exportId}/download`, `/api/families/{familyId}/tree/exports/{exportId}/download`. **ยังต้อง freeze/push proof:** provider/signing/key rotation/CDN-cache/clock-skew, export artifact invalidation/watermark/rebuild, storage token/range/streaming, capacity/egress/Ops20/QA21; ไม่มี runtime proof.

## 1. Media access URL — ผลกระทบที่ยืนยันแล้วและสิ่งที่ต้องมี

| เรื่อง | กติกา/ข้อเสนอ |
| --- | --- |
| Endpoint ขอ access | `POST /api/families/{familyId}/media/{mediaId}/access` body `{ variant: "primary" \| "thumbnail" \| "preview" \| "poster" \| "download" }` → `{ url, expiresAt, headers? }` (ชื่อ/ฟิลด์เป็นร่าง); ต้อง login + session Active |
| ตรวจก่อนออก URL ทุกครั้ง | membership Family ปัจจุบัน, สิทธิ์อ่าน/media ตามพื้นที่/ที่มาของไฟล์, visibility/audience, media status `ready`, consent hold/คำขอซ่อน, Capsule recipient+sealed+server time ≥ openAt, soft-delete/permanent-delete ledger, ไม่มี cross-Family ID; ล้มเหลว → 404 generic หรือ 403 ตาม ADR-0006 โดยไม่เผยชื่อ/รูป/preview/การมีอยู่ |
| TTL | ออก URL ได้ ≤5 นาที (ยืนยันแล้ว); **D5a 2026-12-22: default 60 วินาที, `Cache-Control: private, no-store`, ตรวจสิทธิ์ทุกครั้งที่ขอ URL ใหม่**; กลไก signing/provider/key rotation/clock skew ยังต้องพิสูจน์; URL ทุก variant ใช้เงื่อนไขเดียวกัน |
| หลังถอนสิทธิ์/ซ่อน/ถอน consent | คำขอ URL ใหม่ถูกปฏิเสธทันที; URL เดิมที่ออกไปแล้วใช้ได้จนหมดอายุ ≤5 นาที (residual ที่ผู้ใช้ยอมรับ) — ห้ามต่ออายุ/ออกใหม่/ส่งต่อ URL เดิมผ่าน API |
| สิ่งที่ต้องไม่เกิด | ไม่มี public bucket/object URL; ไม่มี URL ที่ไม่หมดอายุ; ไม่คืน raw original (คืนเฉพาะไฟล์หลักฉบับเว็บ/derived ที่เก็บ); ไม่ log/audit signed URL เต็มหรือ secret; ไม่ให้ URL ของ media หนึ่งใช้กับ variant/actor/context ที่ไม่ผ่านเงื่อนไข |
| Variant/derived | primary/thumbnail/preview/poster ตรวจสิทธิ์เดียวกับ primary; derived สร้างจาก primary ที่ยังเก็บและไม่ถูก cleanup; ถ้า primary ถูกซ่อน/ถอน consent/ลบ ไม่แสดง derived แทน |
| Cache | ข้อเสนอ: API response `Cache-Control: no-store`; storage response ต้องไม่ถูก shared cache/CDN เก็บข้ามสิทธิ์/ข้าม actor; browser/service worker ต้องไม่เก็บ URL/ไฟล์ส่วนตัวเกินอายุหรือหลัง logout/เปลี่ยนบัญชี; ค่า/CDN invalidation proof อยู่ใน Ops20/QA21 |
| Capsule/time | หลังถึงกำหนดเท่านั้นที่ผู้รับเข้าถึง content ได้; ก่อนถึงกำหนดให้ 404 generic; หลังถึงกำหนดต้องยังตรวจ recipient User เดิม + สิทธิ์/media ปัจจุบัน; SA/FO ไม่ได้ URL/body ก่อนเวลา (ADR-0027/0028, OQ-08) |

### 1.1 ทางเลือกกลไก (ยังไม่เลือก)

- **ทางเลือก A — short-lived signed object URL (≤5 นาที):** object storage private ทั้ง bucket; server ออก signed URL หลังตรวจสิทธิ์; ปลายทางตรวจ signature/expiry; การถอนสิทธิ์มีผลทันทีกับการขอใหม่ และ residual กับ URL เดิมไม่เกิน TTL ≤5 นาที (สอดคล้องผลกระทบที่ผู้ใช้ยอมรับ). ต้องพิสูจน์ว่า object storage บังคับ expiry/clock จริง, ไม่มี bucket listing/public access, และ CDN/cache ไม่เก็บข้ามสิทธิ์.
- **ทางเลือก B — app proxy/stream ตรวจสิทธิ์ทุก request:** server ตรวจ session/สิทธิ์/media/Capsule time ทุกครั้งก่อนส่ง byte (ตัดได้เร็วกว่า TTL; รองรับ range/retry ต้องตรวจซ้ำ); ต้นทุน bandwidth/processing/provider ต้องวัดกับงบ 0 บาท/Ops20. อาจใช้เฉพาะกรณีอ่อนไหวหรือทุกกรณี — **ยังไม่เลือก**.
- **ทางเลือกผสม:** signed URL สำหรับ thumbnail/preview ที่เบา, proxy สำหรับ primary/download — เป็นทางเลือก outperform ที่ต้อง freeze กับ Ops20/QA21; ห้ามสรุปเป็น provider/library จากเอกสารนี้.
- Export download **ไม่ใช้**ทางเลือก signed URL อายุ 7 วันที่โหลดได้เอง: 7 วันคืออายุของ export artifact/authorization record; การดาวน์โหลดแต่ละครั้งต้องผ่าน route ที่ตรวจสิทธิ์ปัจจุบัน (ดู §2).

## 2. Export — artifact lifecycle และ download ที่ตรวจสิทธิ์ทุกครั้ง

| ขั้น | ข้อเสนอ/กติกา |
| --- | --- |
| สร้าง export | User export ตัวเอง: `POST /api/me/exports`; Family export: `POST /api/families/{familyId}/exports` (FO/SA + reauth ≤10 นาที); 1 active export ต่อ User — **ข้อเสนอ schema S10: ทุก kind รวม tree PDF ใช้ slot เดียวกัน; active รวม pending/processing/ready จนหมดอายุ (ต้องยืนยันกับ API freeze/QA)**; ตรวจสิทธิ์/reauth/active job; `K2` + `Idempotency-Key`; คืน job id/status; ไม่คืน URL ถาวร |
| เนื้อหาใน artifact | ZIP = JSON manifest + รายการ media + ไฟล์หลักฉบับเว็บที่เก็บจริง (ADR-0032/0033/0034); **User export = ข้อมูลบัญชี/โปรไฟล์ของผู้ขอ + เนื้อหาที่ผู้ขอสร้าง/เป็นเจ้าของ (ADR-0007)** ไม่ใช่ทุกเนื้อหาที่มองเห็น; Family export = เนื้อหาตามสิทธิ์ผู้ขอ (FO/SA) ณ เวลาสร้าง/ตรวจก่อนส่ง; ไม่รวม private/body/ก่อนเวลา Capsule ของคนอื่น, ไม่รวม secret/รหัสผ่าน/recovery code/session token; ไม่รวมไฟล์ที่ลบถาวร/ไม่ได้เก็บ |
| Retention/สถานะ job | artifact/authorization มีอายุ 7 วัน; states `pending/processing/ready/failed/expired` (ข้อเสนอ); หลังหมดอายุ/ลบ → download ไม่ได้; cleanup job ลบไฟล์/index ตาม TTL; audit ทุกครั้ง; artifact ไม่นับ ref ถาวรของ content ต้นทาง |
| Download endpoint | **ยืนยัน 2026-12-22 (RF-03):** `POST /api/me/exports/{exportId}/download`, `POST /api/families/{familyId}/exports/{exportId}/download`, `POST /api/families/{familyId}/tree/exports/{exportId}/download`; **ทุก request** ตรวจ session/บัญชี Active + สิทธิ์ปัจจุบัน + job state/expiry + ว่าผู้เรียกเป็นเจ้าของ export/มี scope ปัจจุบัน + เงื่อนไข consent/visibility/Capsule time; ไม่ผ่าน → 403/404 ตามกรณี (ไม่เปิดชื่อ/content) หรือ 409 หมดอายุ; audit ทุกครั้ง |
| ห้าม bearer 7 วัน | ห้ามคืน static URL/permanent signed URL ที่โหลดได้เองโดยไม่ตรวจสิทธิ์; ถ้าจำเป็นต้องส่งผ่าน storage หลังตรวจสิทธิ์ ให้ใช้ token อายุสั้นมาก/ใช้ครั้งเดียวหรือ proxy (ข้อเสนอ ยังไม่ freeze) และตรวจทุก byte-range/retry |
| สิทธิ์เปลี่ยนหลังสร้าง artifact | ถ้าผู้เรียกเสียสิทธิ์ scope (เช่น FO ถูกถอน/พ้น membership, บัญชี Inactive, export หมดอายุ) → ปฏิเสธทุก download ทันที; ถ้าเนื้อหาภายใน artifact มี revocation/ซ่อน/ถอน consent/permanent delete หลังสร้าง → ต้องไม่ส่งสำเนาที่ไม่ผ่านเงื่อนไขปัจจุบัน: ข้อเสนอให้บันทึก revocation watermark/version ของ Family/content และตรวจตอน download; ถ้าเปลี่ยนให้ mark artifact invalid/ต้องสร้างใหม่ (ไม่พึ่ง snapshot เก่า). รายละเอียด watermark/version/rebuild เป็นข้อเสนอ/Ops20+QA21 |
| ไฟล์นอกระบบ | เมื่อผู้ใช้ดาวน์โหลดออกไปแล้ว ระบบเรียกคืนไม่ได้; UI/เอกสารต้องไม่อ้างว่าลบจากอุปกรณ์ผู้ใช้ได้; audit บันทึกการ download ที่ระบบเห็น (actor/time/exportId/outcome) โดยไม่ log URL/secret |
| Race/revoke กลางงาน | revoke/hide/consent hold/ลบ Family/Capsule due/owner cancel ระหว่าง generate/download → ตรวจ state ปัจจุบันทุกขั้น; งาน generate ที่เสร็จหลัง revoke ต้องไม่กลายเป็น downloadable; retry/idempotency ไม่สร้าง ZIP ซ้ำ/ไม่ข้าม auth |
| Log/audit | audit: export create/download/deny/expire/revoke-invalidate (actor, scope, exportId, outcome, requestId); ไม่มี body/URL/secret/passphrase; structured log redact token query; retention 1 ปี/Ops20 |

## 3. Test scenarios (Planned; ยังไม่รัน)

| ID (ข้อเสนอ) | Scenario/expected |
| --- | --- |
| URL-EXP-01 | ผู้มีสิทธิ์ขอ media access ทุก variant ได้ URL `expiresAt ≤5 นาที`; URL ใช้ได้จริงตาม variant; ไม่มี public bucket; URL/secret ไม่ปรากฏใน log/audit/error; request ไม่มีสิทธิ์/cross-Family/ไม่มีจริง → 404 generic ไม่มีชื่อ/preview |
| URL-EXP-02 | ถอน membership/role/ซ่อน/ถอน consent/unhide-before-consent หลังออก URL: ขอ URL ใหม่ทันทีถูกปฏิเสธ; URL เดิมใช้ได้ไม่เกิน expiry ≤5 นาทีแล้วหมดจริง; ไม่มี refresh/ต่ออายุอัตโนมัติ; ถ้าใช้ proxy ต้องตัดได้ทันทีทุก request |
| URL-EXP-03 | media ยัง processing/ไม่ ready/ล้มเหลว/ถูกลบถาวร/soft-deleted/แหล่งที่มาซ่อน → ขอ access ไม่ได้; derived/thumbnail/preview/poster ไม่หลุดถ้า primary ไม่ผ่าน; ไม่ fallback raw |
| URL-EXP-04 | Capsule: ก่อนถึงกำหนดแม้ FO/SA/ผู้รับขอ access → 404 generic ไม่มี body/preview/URL; ถึงกำหนดแล้วผู้รับ eligible เท่านั้น; Family ถูกลบแต่ sealed Capsule คงกฎ OQ-08; หลังถึงกำหนด/เปลี่ยน timezone ไม่ bypass server time |
| URL-EXP-05 | Export create: User export ตัวเอง / Family export FO+SA reauth ≤10 นาที; หนึ่ง active ต่อ User; ไม่รวม private/body/ก่อนเวลา Capsule ของคนอื่น/secret; output ไฟล์หลักฉบับเว็บเท่านั้น; retry key เดิมไม่สร้าง job ซ้ำ |
| URL-EXP-06 | Export download: ทุก request ตรวจสิทธิ์ปัจจุบัน; ถอน FO/membership/role/Inactive/export หมดอายุ 7 วัน → ตัดทันทีแม้ยังไม่ครบ 7 วัน; ไม่มี static URL ที่โหลดเองได้นาน 7 วัน; range/retry ทุกครั้งตรวจซ้ำ |
| URL-EXP-07 | เนื้อหาใน artifact ถูก revoke/ซ่อน/ถอน consent/permanent delete หลังสร้าง export → download ไม่ส่งข้อมูลนั้น (deny/invalidate/rebuild ตามกลไก); artifact หมดอายุ 7 วันถูกลบ; cleanup/audit ครบ |
| URL-EXP-08 | Race: revoke/consent hold/Family delete/Capsule due/owner cancel ระหว่าง generate/download; หน้าเก่า/URL เก่า/cursor/picker/cache ไม่เปิดข้อมูลที่ไม่มีสิทธิ์; signed URL/export token หมดอายุตามเวลา server; clock skew/CDN/browser cache ถูกทดสอบ |
| URL-EXP-09 | Audit/log: export create, download สำเร็จ/ปฏิเสธ, expire, invalidation ถูกบันทึกแบบ redacted; ไม่มี signed URL/token/body/passphrase; requestId trace ได้; retention 1 ปี purge ทดสอบ |
| URL-EXP-10 | ข้อจำกัดที่ยอมรับ: ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วไม่สามารถเรียกคืนได้ — ทดสอบว่า UI/ข้อความไม่สัญญาเกินจริง, ระบบไม่พยายามลบไฟล์นอกอุปกรณ์, และ audit/คำเตือนครบ |

## 4. Trace และสิ่งที่ยังเปิดก่อน freeze

- Trace: [api-action-contract-modules.md](api-action-contract-modules.md) กลุ่ม F/I/J, [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §2/§3, [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md) (CLEAN-03/09/12), [api-parameter-register.md](api-parameter-register.md), [requirements](requirements.md) SEC-02/OPS-01, ADR-0007/0027/0028/0032/0033/0034, OQ-07.
- ยังต้องปิด: provider/signing/key rotation/revocation, clock skew/cache headers/CDN policy, export artifact invalidation watermark/version/rebuild, storage token/range/streaming design, Ops20 capacity/egress/alert/runbook, QA21 device/security/load proof; media URL default 60s/no-store + export download POST + RF-03 routes accepted 2026-12-22 (D5a/ADR-0039).
- ไม่มี product decision ใหม่; ไม่ freeze route/field/mechanism/library; ไม่ resolve ticket 19/OQ-07; ไม่เริ่ม code.
