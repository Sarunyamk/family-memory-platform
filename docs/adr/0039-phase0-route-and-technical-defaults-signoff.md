# Phase 0 sign-off — API routes (RF-01–10) และ technical defaults (D5a–e)

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน RF-01–10 และ D5a–e ใน Phase 0 sign-off 2026-12-22

## Route freeze ที่ยืนยัน (RF-01–10)

- **RF-01:** media upload intake แยก concrete ต่อ context: `POST /api/families/{familyId}/boards/{boardId}/media-uploads`, `.../memories/{memoryId}/draft/media-uploads`, `.../members/{memberId}/media-uploads`, `.../capsules/{capsuleId}/media-uploads`; `purpose` ใน body ต้องตรง context
- **RF-02:** flat lifecycle ใต้ Family: `GET/DELETE /api/families/{familyId}/media-uploads/{uploadId}`, `POST .../complete`, `POST .../retry`, `POST .../duplicate-choice`
- **RF-03:** export/tree PDF download ใช้ `POST /api/me/exports/{exportId}/download`, `POST /api/families/{familyId}/exports/{exportId}/download`, `POST /api/families/{familyId}/tree/exports/{exportId}/download`; ตรวจสิทธิ์/audit ทุกครั้ง; ไม่มี static bearer 7 วัน (artifact 7 วัน)
- **RF-04:** blind restore เฉพาะชนิดที่รองรับ (Member/Relationship และชนิดที่เพิ่มภายหลังตามนโยบาย) เป็น per-type route ไม่มี wildcard; ไม่มี restore ของ Board/Memories/Capsule
- **RF-05:** แยก `GET .../capsules/{capsuleId}/content` (recipient หลังถึงกำหนด; ไม่ auto mark), `GET .../capsules/{capsuleId}/preview` (owner pre-due; ไม่ mark), `POST .../capsules/{capsuleId}/opened` (ack หลัง content สำเร็จ)
- **RF-06:** คง single-purpose PATCH allowlist แคบ 4 รายการ (platform role, membership, generation, storage cap) พร้อม expected revision/guard/audit; ไม่มี generic PATCH
- **RF-07:** DELETE ใช้ JSON body `{ expectedAuthorizationRevision, reason? }`; ห้ามย้าย mutation ไป query; ต้องมี client/proxy validation tests
- **RF-08:** freeze notifications/OD/tree routes ตามข้อเสนอ: `GET /api/me/capsule-notifications`; `GET/POST /api/families/{familyId}/on-this-day` + `/dismissals`; `PUT .../tree/root`, `PUT .../groups/{groupId}/tree/root`; `POST .../tree/exports`; ไม่มี public LINE/webhook/cron/read-ack/unread endpoints
- **RF-09:** privacy routes ตาม unified flow D2: `/api/me/privacy-requests`, `/api/families/{familyId}/privacy-requests`, `/api/admin/privacy-requests` + action subresource; ไม่มี public unauthenticated API
- **RF-10:** ไม่มี public endpoint สำหรับ internal ops/jobs; ใช้ private runbook/CLI; ไม่มี LINE/cron/webhook endpoints ใน v1

รายละเอียด/field/error/trace ยังต้อง freeze ต่อใน contract docs; route inventory ที่ [api-route-freeze-inventory.md](../api-route-freeze-inventory.md)

## Technical defaults ที่ยืนยัน (D5a–e)

- **D5a — accepted implementation baseline:** UTF-8 JSON/field camelCase/opaque IDs/Instant RFC3339 UTC/error `UPPER_SNAKE`/enum lowercase snake_case; `/api` = v1, breaking → `/api/v2`, unknown route 404 generic, wrong method 405 `METHOD_NOT_ALLOWED`, unknown query/filter 422; idempotency ใช้ header `Idempotency-Key` เท่านั้น pattern `[A-Za-z0-9_-]{22,128}`, K1 24 ชม., K2 7 วัน, minimal result, lease 60 วินาที, `Retry-After`; paging default 20/max 100, cursor opaque/server-bound, ไม่มี total count เว้นแต่ระบุ; JSON body ปกติ ≤64 KiB, payload ข้อความยาว/rich ≤1 MiB, header รวม ≤16 KiB; media URL default TTL 60 วินาที (≤5 นาที) + `Cache-Control: private, no-store` + ตรวจสิทธิ์ทุกครั้ง; export download POST + ตรวจสิทธิ์ทุกครั้ง/audit; session cookie `or_session` (HttpOnly, Secure, SameSite=Lax, Path=/) + CSRF double-submit `X-CSRF-Token` + Origin/Referer allowlist; ใช้ revision fields/`REVISION_CONFLICT` ไม่ใช้ ETag/If-Match ใน v1; audit retention 1 ปี/outcome `success|denied|failed`/generic envelope + changeSummary ไม่มี body/secret/URL
- **D5b:** เก็บ bytes เป็น integer จริง; แสดง/ระบุ MB/GB แบบ decimal (1 MB = 1,000,000 bytes; 1 GB = 1,000,000,000 bytes); การปัดเศษ freeze กับ QA
- **D5c:** birthYear/deathYear/EventDate year เก็บและส่ง wire เป็น **พ.ศ.** ตามที่กรอก (ไม่แปลงเป็น ค.ศ. ใน DB/wire); system timestamps RFC3339 UTC; UI แสดง พ.ศ.; ไม่เดาวัน/เดือนที่ไม่มี
- **D5d:** normalize NFC; ค้นหาแบบ substring ไทย/อังกฤษ (Latin case-insensitive), escape wildcard, ไม่ตัดวรรณยุกต์/สระไทย; เรียง deterministic + id tie-breaker; ยังไม่ทำ Thai dictionary collation; QA21 ทดสอบ Thai search/ผลจริง
- **D5e:** ตัวเลข rate-limit ข้อเสนอ §7 ใช้เป็นค่าเริ่มต้น/ชั่วคราว; ปรับได้เฉพาะหลัง Ops20/QA21 วัดกับ 10 editors/บอร์ด, viewers, upload จริง และไม่ลด safeguards

## เงื่อนไข/ข้อที่ยังเปิด

- D5a เป็น baseline ที่ต้องผ่าน security/Ops/QA proof ก่อน **final freeze** ของ mechanism/field/enum/route names; rate limits ยังเป็น provisional ตาม D5e; OQ-11/OQ-12/OQ-13 proofs ยังเปิด
- Contract/route/schema docs ต้อง sync ตาม ADR นี้ + ADR-0036–0038 ก่อนปิด ticket 19/Phase 0; ยังไม่มี runtime/security/QA/Ops proof
- บันทึก sign-off ที่ [api-signoff-sheet.md](../../.scratch/product-docs/api-signoff-sheet.md), [api-freeze-checklist.md](../../.scratch/product-docs/api-freeze-checklist.md), [api-parameter-register.md](../api-parameter-register.md) และ [api-freeze-decisions-brief.md](../../.scratch/product-docs/api-freeze-decisions-brief.md)
