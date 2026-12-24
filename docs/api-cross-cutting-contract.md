# Cross-cutting API contract — ร่าง (idempotency, security, paging, errors)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. ต่อจาก [api-contract.md](api-contract.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md) และ [api-action-map.md](api-action-map.md). เอกสารนี้รวมข้อกำหนดร่วมที่ใช้ทุก action: **idempotency/result retention TTL, security/session/rate limits, paging/query/tie-breakers และ error code catalog**. ค่าตัวเลขที่ยืนยันแล้ว/ข้อเสนอ/ยังเปิดแยกไว้ที่ [api-parameter-register.md](api-parameter-register.md).

**สถานะ:** ข้อเสนอออกแบบที่ผู้ใช้ sign-off บางส่วน 2026-12-22 — **D5a baseline/2026-12-22 ([ADR-0039](adr/0039-phase0-route-and-technical-defaults-signoff.md)):** header `Idempotency-Key` เท่านั้น, K1 24 ชม./K2 7 วัน, paging default 20/max 100, JSON body 64 KiB/1 MiB + header 16 KiB, media URL default 60 วินาที/no-store, export download POST + auth ทุกครั้ง, session cookie `or_session` + CSRF `X-CSRF-Token`/Origin, ไม่ใช้ ETag/If-Match v1, unknown route 404 generic / wrong method 405 `METHOD_NOT_ALLOWED`; **D5e:** ตัวเลข rate-limit เป็น provisional; **D5d:** NFC + substring ค้นหา; **ยังต้องปิด:** ชื่อ error enum/field/header/mechanism/CSP/session storage/final proof, rate-limit numbers หลัง Ops20/QA21 วัดจริง. แนวทาง stack/library บันทึกแล้ว 2026-12-22 (ADR-0035: Next.js/Vercel, Prisma/Neon, Better Auth + ตารางเราเอง, Cloudflare DO/R2) แต่ contract นี้ยังไม่ใช่ final freeze และไม่ใช่ผล runtime/QA. ข้อความ 403/404 และข้อกำหนด auth/session/reauth/URL/export/invite/recovery ที่อ้างว่า "ยืนยัน" มาจาก docs/ADR เดิม ไม่ใช่คำตอบใหม่ในเอกสารนี้.

## 1. Idempotency และ result retention

### 1.1 รูปแบบและกติกา

| เรื่อง | ข้อเสนอ |
| --- | --- |
| Header | **ยืนยัน 2026-12-22 (D5a):** `Idempotency-Key` เท่านั้น; ค่า client สุ่ม ≥128 bits, รูปแบบ `[A-Za-z0-9_-]{22,128}`; ค่าไม่ตรง → 400 `INVALID_IDEMPOTENCY_KEY` |
| ขอบเขต key | fingerprint = `actorId` + action/route + `familyId`/target/context + hash ของ canonical payload (ไม่เก็บ payload/รหัสจริงใน idempotency record); key ของ actor หนึ่งใช้แทนคนอื่นไม่ได้ และใช้ข้าม action/target ไม่ได้ |
| ต้องมี key | ข้อเสนอ: mutation ระดับ `K2`/`K3` ต้องมี (ขาด → 400 `IDEMPOTENCY_KEY_REQUIRED`); `K1` optional (แนะนำให้ส่ง; ถ้าไม่ส่งใช้ domain guards/unique constraint แทน); `K0` ไม่ต้องส่ง |
| ระหว่างประมวลผล | key+fingerprint เดิมที่ยัง in_progress → 409 `IDEMPOTENCY_IN_PROGRESS` + `Retry-After` (ห้ามเริ่ม side effect ที่สอง) |
| สำเร็จ/ผลสุดท้าย | key+fingerprint เดิมหลังจบ → คืนผลลัพธ์ตามสิทธิ์ปัจจุบัน ไม่ execute ซ้ำ; เก็บเฉพาะ minimal result (status, resource ID, revision/timestamp, error code) ไม่เก็บ body/เนื้อหา/ไฟล์/URL/secret |
| key เดิม payload ต่าง | 409 `IDEMPOTENCY_KEY_REUSED`; ไม่ใช้ key ที่ reject แล้วสลับ payload มาเป็นคำสั่งใหม่ |
| Validation error ก่อน commit | ข้อเสนอ: ไม่บันทึกผลเป็น terminal replay (client แก้ payload ต้องใช้ key ใหม่); key ที่ถูกปล่อยหลัง error ใช้ซ้ำกับ payload เดิมได้แต่ไม่รับประกันผล replay |
| สิทธิ์เปลี่ยนก่อน replay | ตรวจสิทธิ์/สถานะปัจจุบันก่อนคืนผล; ถ้าถูกถอนสิทธิ์อ่าน/แก้หรือ resource ถูกลบ/ซ่อน → 404/403 ตามนโยบายโดยไม่คืน metadata/body เดิม และไม่ execute ใหม่ |
| หมดอายุ | หลัง TTL ลบ record/ผลด้วย cleanup job; retry หลังจากนั้นต้องพึ่ง domain guard (unique constraint/status/expected revision/token single-use) และต้องไม่สรุปว่าไม่สำเร็จจาก timeout; destructive/lifecycle ต้องตรวจสถานะล่าสุดก่อนรับคำสั่งใหม่ |
| Storage | เก็บเฉพาะ key hash/fingerprint hash/ผลขั้นต่ำพร้อม index สำหรับ lookup; ไม่เก็บ payload; ผลลัพธ์มีขนาดจำกัด; cleanup ตาม TTL; ต้องประเมินพื้นที่จริงกับ Ops20/free-tier (ห้ามใช้ full request/response snapshot) |
| Result replay | คืน response envelope เดิมเชิงโครงสร้าง (status/resource id/revision) แล้วสร้าง projection ตามสิทธิ์ actor ปัจจุบัน; ห้าม replay signed URL/access token/รหัสผ่าน/recovery code/invite code |

### 1.2 Retention class และการใช้งานต่อ action

`K0` = natural idempotency/state ไม่ต้องเก็บผล; `K1` = 24 ชั่วโมง, `K2` = 7 วัน (**D5a baseline 2026-12-22 — cleanup/lease/storage proof ยังเปิด**); `K3` = ตามอายุโดเมน/ถาวรเท่าที่โดเมนต้องใช้ (เช่น invite token 24 ชม., export file 7 วัน, Capsule opened record คงอยู่ตามนโยบาย).

| กลุ่ม action | Class | ต้องมี key? | หมายเหตุ replay/guard |
| --- | --- | --- | --- |
| Login, logout, session list/delete | login ไม่มี key; logout/delete `K0` | ไม่ | login ตรวจ credential/rate limit; logout/revoke session idempotent; sessionId ต่าง → 404 |
| Invite inspect/redeem, recovery redeem | `K3` (ตาม token 24 ชม.) | **ไม่ใช้ generic replay** | token+code single-use/attempts/expiry เป็น domain guard; redemption สำเร็จครั้งเดียว; ส่งซ้ำหลังใช้/หมดอายุ → generic invalid; หลัง unknown result ให้ login/ตรวจสถานะ membership ไม่ใช่ replay code |
| เปลี่ยน passphrase | `K1` | optional | ตรวจ current passphrase/reauth; revoke sessions; ไม่ log ค่า |
| SA create User, invite issue/revoke/reissue | `K2` | required | unique username/token; replay ไม่สร้าง User/invite ซ้ำ; ไม่คืน secret invite ซ้ำ (ต้องออกใหม่/revoke) |
| สร้าง Family, creation grant, ลบ Family | `K2` (`K3` สำหรับ purge/ops ตามนโยบาย) | required | grant consume atomic; Family deletion guard Active User ≥1 Family; replay ไม่คืน quota/grant ซ้ำ |
| เปลี่ยน status/platform role, Family membership role/remove, owner, group membership/role/owner/delete, capability override | `K2` | required | guard last-owner/last-SA/last-GO/Family invariant; bump authorizationRevision/Group.revision; audit old/new |
| Group create/update metadata | `K1` | optional | unique/expected revision; delete group อยู่ใน row membership/delete `K2` |
| Member/Profile/relationship/sibling/generation/tree root | `K1` (Member/Relationship delete/restore `K2`) | K1 optional; Member/Relationship delete/restore required | expected revision/invariants; soft delete/restore ตรวจ retention 30 วัน/root refs |
| Blind restore ข้อมูล private | `K2` | required | FO/SA metadata-only response; restore คืน visibility/owner เดิม; audit; ห้ามคืนชื่อ/preview/body |
| Quota request create/cancel/approve/reject/direct adjust/storage cap | `K2` | required | unique pending request; approve/direct adjust ตรวจ ceiling/คำขอล่าสุด; storage cap SA only |
| Board create/metadata/sheet/object create/edit/delete/layer/commands | `K1` | optional (commands ใช้ commandId ของโมดูลด้วย) | object revision/edit session/busy/lock/archive guards; replay ไม่สร้าง/ลบซ้ำ |
| Board archive/unarchive/delete | `K2` | required | lifecycle/last-valid; stop edits; delete permanent/no restore; คืน count ครั้งเดียว |
| Board reaction, active edit session, presence | `K0` | ไม่ | unique `(objectId,userId)`/state; session acquire 409 busy; presence ephemeral ไม่ replay |
| Memories create draft/edit draft/scenes | `K1` | optional | draftRevision conflict; quota quota create |
| Memories publish/unpublish/archive/delete | `K2` | required | readiness/audience/source rights; delete permanent/no restore/quota count ครั้งเดียว; Like preserve ตามกฎ |
| Memories Like/Unlike, self-untag, tag consent | Like `K0`; untag/consent `K1` | Like ไม่; untag/consent optional | Like unique; consent guard; stale draft/publish ต้องไม่ทำให้แท็กกลับ |
| Media upload initiate/retry/cancel/metadata patch/replace point | `K1` | optional | upload state/unique owner; route concrete/flat RF-01/02 accepted 2026-12-22 (ADR-0039); replace failed คงของเดิม |
| Media upload complete | `K2` | required | server ตรวจไฟล์จริง; ล้มเหลวไม่ mark ready/ไม่ทับ valid; temp cleanup; route `POST /api/families/{familyId}/media-uploads/{uploadId}/complete` accepted (RF-02 2026-12-22) |
| Media duplicate-choice (use_existing/upload_new) | `K1`/`K2` ตาม choice (ต้อง freeze) | ต้อง freeze | ตรวจ source/target/consent/readiness ซ้ำ; ไม่เพิ่มสำเนา primary; ไม่เผยไฟล์ที่ไม่มีสิทธิ์ |
| Media hide/unhide | `K2` | required | consent hold/เหตุผล hide; ตรวจสิทธิ์/สถานะซ้ำ; ไม่คืน count/bytes |
| Media access URL/variant | `K0` | ไม่ | read-like; ตรวจสิทธิ์ทุกครั้ง; signed URL ใหม่ไม่ replay ข้าม actor; **D5a: default TTL 60 วินาที (≤5 นาที), private/no-store; mechanism/proof ยังเปิด** |
| On This Day read/dismissal | `K0` | ไม่ | dismissal unique ต่อ User+Memory+precision+roundKey; round เปลี่ยนตรวจใหม่ |
| Capsule create/edit draft | `K1` | optional | draftRevision/readiness; quota count |
| Capsule edit sealed/recipients/open-at/seal/cancel/delete | `K2` | required | server time/ownership/readiness/source rights; delete permanent/no restore/quota count ครั้งเดียว |
| Capsule open acknowledgement | `K3` | required | unique `(capsuleId,recipientUserId)`; first successful open sets openedAt; repeated idempotent; opened record คงตามนโยบาย |
| Consent/privacy requests | `K1` create/triage; `K2` terminal resolve/reject/withdraw (ข้อเสนอ) | required เมื่อ terminal mutation; create/triage optional key | route/state ตาม [api-privacy-request-flow.md](api-privacy-request-flow.md) — **D2 unified + defaults ยืนยัน 2026-12-22 (ADR-0037); routes RF-09 accepted**; ต้อง audit/ไม่ auto-delete เกินนโยบาย; duplicate open → 409 `PRIVACY_REQUEST_OPEN`; field/route/calendar details ยังต้อง freeze/QA |
| Export User/Family/tree PDF create | `K2` | required | 1 active export ต่อ User — **ข้อเสนอ schema S10 2026-12-22: ทุก kind รวม tree PDF ใช้ slot เดียวกันและ active รวม pending/processing/ready จนหมดอายุ (ต้องยืนยันกับ API freeze/QA)**; replay ไม่สร้าง job ซ้ำ; download `K0`/no key แต่ตรวจสิทธิ์/audit ทุกครั้ง (ไม่ใช่ bearer 7 วัน); file retention 7 วัน; routes RF-03 accepted |
| Audit/reads/cursor pages | `K0` | ไม่ | no-store ตาม scope; cursor validation ตามข้อ 3 |

### 1.3 Result retention/cleanup

- ข้อเสนอ storage: key record เก็บ `idempotencyKeyHash`, `actorId`, `action`, `targetFingerprintHash`, `state (in_progress/completed/failed)`, `status`, `resourceId`, `revision`, `createdAt`, `expiresAt`, `requestId`; ลบด้วย cleanup job ตาม TTL; ห้ามเก็บ raw body/ไฟล์/media/รหัสผ่าน/token/signed URL
- TTL หมดก่อน client retry: คำสั่ง lifecycle/destructive ต้องปฏิเสธ/ส่ง client ตรวจสถานะปัจจุบันก่อน ไม่ execute ซ้ำโดยไม่มี precondition; `K0`/token actions ใช้ token state/unique constraint เป็นหลัก
- Result record ที่ยังไม่หมดอายุแต่ actor ถูกถอด/พ้น membership/role ถูกถอน: replay ต้องตรวจสิทธิ์ปัจจุบันก่อน; ถ้า actor ไม่มีสิทธิ์แล้วไม่คืนผล/ไม่ execute; audit ตามนโยบาย
- Multi-instance/concurrency: unique constraint บน fingerprint หรือเทียบเท่า + transaction/atomic status กันสองคำสั่งพร้อมกัน; in_progress timeout/lease ต้องไม่ปล่อยให้ side effect ค้างและไม่ให้ retry สร้างซ้ำ; leak/stale record ต้อง cleanup (ข้อเสนอ/รอ QA)
- Idempotency ไม่ใช่ authorization และไม่ใช่ revision; ทั้งสามตรวจแยกกัน

## 2. Security, session และ rate limits — ข้อเสนอ

### 2.1 Transport/cookie/CSRF/CORS

| เรื่อง | ข้อเสนอ |
| --- | --- |
| Transport | HTTPS only; redirect HTTP→HTTPS ก่อนรับ credential/session; HTTP แยกจาก HTTPS ใน production; dev/local exception ต้องระบุชัดใน environment docs |
| Session cookie | HttpOnly, Secure, SameSite=Lax (ข้อเสนอ; ถ้าใช้ cross-site redirect ต้องตรวจ flow), path=/ หรือ scope ที่แคบ, ชื่อ cookie ไม่บอกข้อมูลผู้ใช้; session ID สุ่ม ≥128 bits, เก็บ hash/ฝั่ง server; rotate ID หลัง login/เปลี่ยนรหัส/reauth สำคัญ |
| CSRF | ทุก mutation ที่ใช้ cookie ต้องตรวจ anti-CSRF token (synchronizer/double-submit; กลไกเลือกตอน library/implementation) + ตรวจ Origin/Referer ที่อนุญาต; login/logout/invite redeem/recovery redeem ก็ต้องกัน login-CSRF; token ผูก session/rotates; ไม่ใช้ GET สำหรับ mutation |
| CORS | same-origin เป็นค่าเริ่มต้น; ไม่มี `Access-Control-Allow-Origin: *` กับ credentialed request; allowlist ของ origin จริงตอน deploy; ไม่ใช้ wildcard methods/headers |
| Content-Type/body | JSON endpoint รับ `application/json` (ยกเว้น upload/media ตาม flow); ปฏิเสธ content-type ที่ไม่คาด; จำกัด body size ต่อ endpoint (ค่า proposal รอ freeze); ไม่ parse HTML/script จาก client เป็น markup; ข้อความ plain text |
| Headers (proposal) | `Cache-Control: no-store` สำหรับข้อมูลส่วนตัว/ไม่มีสิทธิ์ cache; `Referrer-Policy` จำกัดส่ง referrer; `X-Content-Type-Options: nosniff`; frame protection/CSP ตามหน้า/Next config; ไม่เปิด stack trace/internal ID ใน error |
| Token/secret | รหัสผ่าน/recovery code/invite code/session token/signed URL ต้องไม่อยู่ใน log/analytics/error/audit/URL ที่เก็บ history ยกเว้น token ที่จำเป็นตาม flow และต้อง redact; ไม่เก็บ secret ใน localStorage; CSRF token ไม่ใช่ auth credential |
| Logging | structured log มี requestId, actorId (ถ้ามี), route/method, outcome, latency; ไม่มี body, passphrase, media bytes, private content, signed URL full; access log ของ public invite/recovery ต้อง redact token/code; retention/access ตาม ADR-0007/Ops20 |
| Rate-limit response | 429 `RATE_LIMITED` + `Retry-After` (วินาที) เมื่อทราบ; ข้อความไม่เปิดบัญชี/อีเมล/token existence; ห้าม bypass ด้วยการเปลี่ยนชื่อ/IP/ชื่อเล่น/IP ปกติ; พิจารณา `RateLimit-*` headers เป็น optional ยังไม่ freeze |

### 2.2 Session/reauth

- ค่า session ที่ยืนยันแล้วตาม [authentication](authentication.md)/ADR-0009: จำเครื่อง absolute 30 วัน + idle 14 วัน (ไม่เลื่อน expiry จากการใช้งาน); ไม่จำเครื่อง idle 1 ชั่วโมง + absolute 12 ชั่วโมง; logout/revoke/ระงับ User/reset/recovery เพิกถอน session ทันทีทั้ง API/realtime; เปิด Inactive ต้อง login ใหม่
- เปลี่ยน passphrase/recovery/Admin reset: revoke session อื่น/all ตาม authentication; ไม่คืน session เก่า; passphrase ไม่ trim, 8–128 ASCII printable (อังกฤษ) หลัง NFC, blocklist ในระบบ
- Reauth (ข้อเสนอ): route `POST /api/me/reauth` ตรวจ passphrase ปัจจุบัน; สำเร็จบันทึก `lastReauthAt` ผูก session/actor มีผล ≤10 นาที; failure rate-limited; action สำคัญ (เปลี่ยนรหัส, invite/recovery โดย admin, เปลี่ยนสิทธิ์/โอน Owner, export, ลบ Family, เปลี่ยน capability override, blind restore, quota admin/decision ตามนโยบาย) ต้องมี reauth ไม่เกิน 10 นาที; session จำเครื่องไม่ใช่ reauth; error 403 `REAUTH_REQUIRED`; reauth ไม่ต่ออายุ session absolute/idle
- Realtime: ตรวจ session/Family membership/role/visibility/board status ทุก connection และทุกคำสั่ง; revoke/role change/logout/Inactive ตัด room ทันทีหรือคำสั่งถัดไปถูกปฏิเสธ; token/presence ไม่เก็บถาวร; ห้าม anonymous
- Public endpoints (login/invitation inspect/redeem/recovery): generic errors เท่ากันสำหรับผู้ใช้ไม่มีจริง/รหัสผิด/หมดอายุ/ถูกใช้/ถูกถอน (ยกเว้นข้อความ policy ที่ยืนยัน); ไม่มีรายชื่อ/ค้นหา User/Member ก่อน auth; rate limit ตาม token + IP/device; invitation/recovery token เก็บ hash, single-use, expiry 24h

### 2.3 Rate-limit buckets (ข้อเสนอ; ตัวเลขที่ยืนยันแล้วระบุ)

| Bucket/endpoint | Scope/key | นโยบาย/ข้อเสนอ |
| --- | --- | --- |
| Login | account + IP/device | **ยืนยันแล้ว:** ผิด 5 ครั้ง/15 นาทีต่อบัญชี → พัก 15 นาที + backoff; **ต้องมี** per-IP/device limit กัน distributed guessing; ไม่ใช้ IP เป็นตัวแทน User/ไม่ล็อกทั้งครอบครัวจาก Wi-Fi เดียวกัน; สำเร็จ/ผิดตอบ generic |
| Invite inspect/redeem, recovery redeem | token + IP/device | **ยืนยันแล้ว:** ผิดครบ 5 ครั้งรวมทุกเครื่อง/IP ของคำเชิญ/token → เพิกถอน; expiry 24 ชม.; ต้องมี per-IP limit; ข้อความ generic |
| Reauth / เปลี่ยน passphrase | session/user + IP | ข้อเสนอ: 5 ผิด/15 นาที แล้วพัก/backoff; สำเร็จ rotate session/ไม่ log; 401/403/429 generic |
| การสร้าง/แก้ข้อมูลทั่วไป (mutations) | actor + route family | ต้องมี bucket ต่อ endpoint กลุ่ม; ค่าเริ่มต้นรอ QA/Ops20 (ห้ามตั้งต่ำจน Blocks 10 editors/board หรือ batch จริง); 429 + Retry-After |
| Upload/initiate/complete/retry | actor + Family + context | ต้องมี concurrency/queued upload limit และ per-action rate; primary guards คือ quota/bytes/type/consent; ค่าตัวเลขรอ QA/Ops20/Media |
| Board realtime commands/active edit | actor + board/object | ต้องรองรับ ≥10 editors/board ตาม requirement; rate limit ต้องไม่ตัด legitimate drag/transform/undo ของผู้ใช้; ค่าและ transport รอ QA/architecture; drop/backoff ต้องไม่ทำให้ saved ผิด |
| Access URL/thumbnail/preview | actor + media/family | read-heavy bucket; ต้องไม่ทำให้หน้า gallery/Life Book/OD โหลดรูปหลายรูปแล้ว fail; signed URL reused ภายใน TTL; ค่ารอ QA/Ops20 |
| Export/tree PDF | actor + Family | **ยืนยันแล้ว 1 active export ต่อ User**; ต้องมี rate/queue ต่อ actor/Family; ค่ารอ Ops20/QA |
| Capsule due/open/ack, OD, notification fan-out | recipient/capsule/round | derived jobs ต้อง idempotent; client GET/open ต้องไม่ทำให้เกิด spam/notification ซ้ำ; per-recipient ack unique; rate limit ตาม endpoint |

- **D5e 2026-12-22:** ตัวเลข rate-limit ใน [api-parameter-register.md](api-parameter-register.md) §7 ใช้เป็นค่าเริ่มต้น/ชั่วคราว; bucket/endpoint ใหม่/time window/header names/distributed storage/retry-backoff/shared-IP policy ยังต้อง freeze/พิสูจน์กับ 10 editors/board, viewers, upload จริง, free-tier/Ops20/QA21; ปรับได้หลังวัดจริงโดยไม่ลด safeguards. Rate limits ไม่แทน authorization/quota/validation.

## 3. Paging, query และ tie-breakers — ข้อเสนอ

### 3.1 Cursor contract

- ทุก list ใช้ cursor opaque (base64url/HMAC หรือ server-side token; ไม่ผูก library) + `limit`; cursor ผูก `actorId`, scope/Family/member/group, route, filter/sort hash, snapshot/round key ถ้ามี, และ sort position;
- cursor ปลอม/ผิด scope/แก้ query → 400 `INVALID_CURSOR`; cursor ของ actor/scope อื่นต้องไม่ให้ข้อมูล; cursor หมดอายุ/สิทธิ์เปลี่ยน → ตรวจใหม่ต่อหน้า ไม่คืนรายการที่ไม่มีสิทธิ์
- `pageInfo: { nextCursor: string หรือ null, hasMore?: boolean }` (ชื่อ field ยังเป็นร่าง); ไม่มี total count เว้นแต่ endpoint ระบุและผู้เรียกมีสิทธิ์เห็นตัวเลขนั้น; ไม่มี `nextCursor` ที่บ่งชี้การมีอยู่ของแถวที่ผู้เรียกมองไม่เห็น
- keyset pagination: sort key + immutable unique tie-breaker (ID) เป็นตัวสุดท้าย; ห้าม offset ที่ข้ามข้อมูลเมื่อมี insert/delete; รายการที่เพิ่มระหว่างดูอาจไม่ปรากฏจน refresh; รายการที่ถูกลบ/ซ่อนระหว่างหน้าจะถูกตัดออก
- สิทธิ์/สถานะ/visibility เปลี่ยนระหว่างหน้า: ตรวจ per page; hidden/revoked rows ไม่ถูกส่ง; cursor ยังทำงานได้แต่ไม่เปิดเผยจำนวน/ชื่อ/next page hint ของรายการที่ซ่อน
- `limit`: **D5a 2026-12-22:** default 20, max 100 (general); endpoint-specific limits ต้อง freeze/ตรวจกับ QA/UX; เกิน max → 422 `VALIDATION_FAILED`; cursor expiry ยังเปิด.

### 3.2 Collections/filters/sort/tie-breaker ที่เสนอ

| Collection | Filters/query ที่เสนอ | Sort เริ่มต้น + tie-breaker | หมายเหตุ |
| --- | --- | --- | --- |
| Members search/list | `query` (nickname/alias), `generation`, `lifeStatus`, `cursor`, `limit` | deterministic: ชื่อ/query relevance ตาม UI + `id` (ยังไม่ freeze); `id` เป็น tie-breaker เสมอ | ไม่ค้นชื่อจริง (ไม่เก็บ), ไม่คืนข้อมูลบัญชี/อีเมล; filter ค่าไม่ถูกต้อง 422; Thai collation ต้องทดสอบ |
| Groups/memberships/quotas lists | `cursor`, `limit`; filters ตาม scope | `createdAt asc, id asc` (ข้อเสนอ) | admin/FO scope check; ไม่คืน Member/User ที่ไม่มีสิทธิ์ |
| Boards list / objects | `cursor`, `limit`; boards ตามสิทธิ์ Family; objects ตาม layer/position | boards `createdAt asc, id asc` (ข้อเสนอ); objects `layer asc, id asc` (ข้อเสนอ) | sheet/objects เป็น state ของบอร์ด; cursor ต้องตรวจสิทธิ์/archived |
| Memories list | `status` (published/archived ตามสิทธิ์), filters ตาม audience/creator/theme/category (เปิด), `cursor` | `eventDate` ตาม comparator ด้านล่าง หรือ `createdAt desc, id desc` (ต้อง freeze กับ UI) | draft/unpublished/ไม่มีสิทธิ์ ไม่แสดง; Like counts กรองสิทธิ์ |
| Life Book | `cursor`, `limit`; memberId จาก route | **ยืนยันแล้ว:** Event Date ล่าสุดก่อน/unknown ท้าย; ข้อเสนอ comparator: `known group before unknown` → `year desc` → `month desc (null last)` → `day desc (null last)` → `createdAt desc` → `id desc` | ไม่ invent date/month; archived readonly; source ถูกซ่อน → placeholder; precision/date display ตาม spec |
| On This Day | `cursor`, `limit`, `roundKey` | ต่อหัวข้อ: year เหตุการณ์ desc → `createdAt desc` → `id desc` (ข้อเสนอ) | cursor ผูก roundKey/Family timezone; today/month แยก section; empty ซ่อนหัวข้อ; no drafts/deleted |
| Reactions/likers | `cursor`, `limit` | `likedAt asc, id asc` (ข้อเสนอ) หรือชื่อเล่น/id; ต้อง deterministic | แสดงเฉพาะผู้มีสิทธิ์ดู; ไม่ให้ enumerate hidden likers |
| Media library | `cursor`, `limit`, filter ชนิด/สถานะเท่าที่เปิดเผยได้ | `createdAt desc, id desc` (ข้อเสนอ) | เฉพาะไฟล์ที่เห็นปัจจุบัน; ไม่คืน hidden/revoked/draft-only |
| Notifications Capsule | `cursor`, `limit` | `openAt asc, capsuleId asc` (ข้อเสนอ) | ผู้รับปัจจุบัน+สิทธิ์; ไม่มี body/thumbnail; open ack ไม่ทำให้รายการคนอื่นหาย |
| Audit | `cursor`, `limit`, `occurredAt`/action/actor filters ตามสิทธิ์ | `occurredAt desc, id desc` | redacted; ไม่มี secret/body; scope FO/SA |
| Quota requests/audit lists | `cursor`, `limit`, status/feature/user filters ตาม role | `createdAt desc, id desc` | pending unique; requester เห็นของตน/FO-SA ตาม scope |

- Date comparator: เก็บเฉพาะ component ที่รู้; ห้ามเติมเดือน/วัน/upload date; Life Book/OD ใช้ Family timezone เฉพาะการตีความรอบ/แสดงผล ไม่เปลี่ยนค่า Event Date; comparator ต้องไม่ leak ข้อมูลที่ผู้ชมไม่มีสิทธิ์; tie-breaker `createdAt/id` เป็นข้อเสนอให้ freeze กับ designer/QA
- Search: `query` ของ Members เป็น substring/normalized ตาม **D5d 2026-12-22:** normalize NFC; ค้นหา substring ไทย/อังกฤษ (Latin case-insensitive), escape wildcard, ไม่ตัดวรรณยุกต์/สระไทย; เรียง deterministic + id tie-breaker; ยังไม่ทำ Thai dictionary collation (QA21 ทดสอบ Thai search/ผลจริง); ต้องจำกัดความยาว; ไม่มี global User search; Invite ใช้ exact username เท่านั้น; OD/ Life Book filters ต้องกรองสิทธิ์ก่อน aggregate/count
- OD roundKey/dismissal: roundKey เป็น opaque/server-issued ต่อ Family timezone (day/month); client ใช้ roundKey ขอรอบใหม่เมื่อข้ามวัน/เดือน; dismissal unique ต่อ `(userId, memoryId, precision, roundKey)`; หน้าเปิดค้างตรวจ roundKey/เวลา server เมื่อกลับมา
- Cursor/cache invalidation: cache key ต้องรวม actor/scope/rights/roundKey; ห้ามใช้ cache กลางของ private/groups ข้าม actor; เมื่อสิทธิ์เปลี่ยน/ซ่อน/ถอน consent/archive/delete ต้อง invalidate หรือ recheck ก่อนส่ง

## 4. Error code catalog (ข้อเสนอ consolidated)

รหัสด้านล่างเป็น **v1 freeze candidate (agent-decided 2026-12-22)** ให้ action tables ใช้ร่วมกัน; บางรหัสปรากฏในเอกสาร action แล้ว; ยังต้องผ่าน proof/QA21 แต่ต้องไม่เพิ่ม/เปลี่ยนชื่อโดยไม่ sync. **การแมป 400/422:** JSON ผิดรูป `MALFORMED_REQUEST` 400; unknown field/query/condition ทางธุรกิจ `VALIDATION_FAILED` 422; เนื้อหา/ชนิด request ไม่รองรับ 415 `UNSUPPORTED_MEDIA_TYPE`; route ไม่รู้ 404 generic; path รู้จักแต่ method ผิด 405 `METHOD_NOT_ALLOWED`.

| HTTP | Code | เมื่อใช้/หมายเหตุ |
| --- | --- | --- |
| 400 | `MALFORMED_REQUEST`, `INVALID_IDEMPOTENCY_KEY`, `IDEMPOTENCY_KEY_REQUIRED`, `INVALID_CURSOR` | รูปแบบ request/key/cursor ผิด; ไม่ execute mutation |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | ยังไม่ login/session หมด; credential ผิดต้อง generic ไม่แยกบัญชีมีจริงหรือไม่ |
| 403 | `ACTION_FORBIDDEN`, `REAUTH_REQUIRED`, `ACCOUNT_INACTIVE`, `FAMILY_CREATION_NOT_ALLOWED` | login แล้วแต่ไม่มีสิทธิ์ action/ต้อง reauth/บัญชีถูกระงับ; ข้อความ 403/404 ตาม ADR-0006 (อ่านได้แต่แก้ไม่ได้ → “ไม่มีสิทธิ์แก้ไข”) |
| 404 | `NOT_FOUND_OR_NO_ACCESS` | ไม่มีจริง/ต่าง Family/ถูกซ่อนด้วย visibility; ข้อความ “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”; ไม่มี metadata/fieldErrors ที่บอกการมีอยู่ |
| 405 | `METHOD_NOT_ALLOWED` | path รู้จักแต่ method ไม่รองรับ (D5a 2026-12-22); ไม่เผยรายละเอียด route/Allow เกินจำเป็น; ไม่ redirect ไปหน้า leak |
| 409 | `REVISION_CONFLICT`, `STATE_CONFLICT`, `IDEMPOTENCY_KEY_REUSED`, `IDEMPOTENCY_IN_PROGRESS`, `ACTIVE_EDIT_BUSY`, `EDIT_SESSION_EXPIRED`, `OBJECT_LOCKED`, `BOARD_ARCHIVED`, `MEMBER_IS_TREE_ROOT`, `LAST_FAMILY_OWNER`, `LAST_FAMILY_MEMBERSHIP`, `LAST_ACTIVE_SUPER_ADMIN`, `LAST_GROUP_OWNER`, `CAPSULE_LOCKED`, `TIME_GATE_CLOSED`, `GROUP_IN_USE`, `QUOTA_COUNT_FULL`, `STORAGE_FULL`, `MEDIA_CAP_REACHED`, `SOURCE_NOT_READY`, `CONSENT_HOLD`, `EXPORT_ALREADY_ACTIVE`, `ROUND_CHANGED`, `SNAPSHOT_EXPIRED`, `REACTION_NOT_ALLOWED`, `LIKE_NOT_ALLOWED`, `PRIVACY_REQUEST_OPEN`, `ACTIVE_EDITS_CONFIRM_REQUIRED`, `PUBLISH_CONFIRM_REQUIRED`, `AUDIENCE_SOURCE_NOT_ALLOWED`, `HIDE_REASON_CONFLICT`, `USERNAME_TAKEN`, `QUOTA_REQUEST_PENDING`, `STORAGE_CAP_EXCEEDED` | conflict/state guard; ส่ง latest projection เฉพาะผู้มีสิทธิ์อ่าน; สาเหตุ count/bytes/source/time/สิทธิ์ แยกให้ผู้ใช้เข้าใจ |
| 413 | `INPUT_TOO_LARGE` | ไฟล์ input เกินขนาด (แยกจาก storage/quota เต็ม); ไม่รับ extension/client MIME เป็นหลักฐาน |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | ชนิดไฟล์/รูปแบบ ไม่อยู่ในรายการรับ (JPEG/JPG/PNG/WebP/HEIF-HEIC ภาพนิ่ง; MP4 H.264/AAC video; no SVG/HTML/executable/animated/RAW) |
| 422 | `VALIDATION_FAILED` | field/เงื่อนไขทางธุรกิจผิด; `fieldErrors` เฉพาะที่เปิดเผยได้; ไม่คืนข้อมูลที่ผู้ใช้ไม่มีสิทธิ์รู้ |
| 429 | `RATE_LIMITED` | เกิน rate limit; `Retry-After`; ข้อความ generic ไม่บอกบัญชี/token มีจริง |
| 5xx | `INTERNAL_ERROR`, `SERVICE_UNAVAILABLE` | ระบบ/provider ล้มเหลวชั่วคราว; แยก retryable กับ unknown result ของ mutation; ไม่บอกว่าบันทึกแล้วเมื่อไม่ยืนยัน |
| domain | `INVITE_INVALID`, `RECOVERY_INVALID`, `PUBLISH_NOT_READY`, `AUDIENCE_NOT_ALLOWED`, `DUPLICATE_NICKNAME_CONFIRM_REQUIRED`, `CONFIRM_REQUIRED`, `CAPSULE_NOT_READY`, `INVALID_OPEN_AT`, `MEMORY_ARCHIVED`, `STASHED` ตาม action | ใช้ 400/409/422 ตามที่ action กำหนด; ห้ามใช้ข้อความที่เปิดเผย existence/private |

- Error envelope: `{ ok: false, error: { code, message, fieldErrors?, retryable?, retryAfterSeconds? }, requestId }` (ดู Foundation); `requestId` ใช้ trace ไม่ใช่ idempotency/authorization; stack trace/internal detail/DB error/secret ห้ามหลุด; error ต้องแยก `QUOTA_COUNT_FULL` กับ `STORAGE_FULL` กับ `INPUT_TOO_LARGE` กับ `SOURCE_NOT_READY` กับ `TIME_GATE_CLOSED` ตามที่ผู้ใช้ต้องแก้ต่างกัน
- **D5a 2026-12-22 accepted + v1 freeze candidate 2026-12-22:** unknown route → 404 generic / wrong method → 405 `METHOD_NOT_ALLOWED`; `/api` = v1, breaking → `/api/v2`; ไม่ใช้ `ETag`/`If-Match` ใน v1 (ใช้ revision fields + `REVISION_CONFLICT`); ชื่อ field/header/cookie/error ตาม [api-field-conventions.md](api-field-conventions.md)/[api-enums-fields-draft.md](api-enums-fields-draft.md) เป็น v1 candidate (ดู [api-routing-conventions.md](api-routing-conventions.md) สำหรับรายละเอียดที่เหลือ).

## 5. Trace/ทดสอบที่ต้องทำต่อ

- Idempotency: retry หลังผลหายทุก class, same key/payload ต่าง, in-flight concurrent, key หมดอายุ, replay หลังถูกถอนสิทธิ์/role/ลบ resource, cleanup/ผล area, ไม่ replay signed URL/secret; K2/K3 enforcement; audit/log redaction
- Security: cookie flags/CSRF/origin/CORS/login-CSRF, session rotation/absolute/idle/revoke/realtime disconnect, reauth ≤10 นาที/หมดอายุ/Inactive, passphrase ASCII อังกฤษ/blocklist/no logging, rate-limit bucket/IP/account/token, public generic errors และ enumeration tests
- Paging: cursor ปลอม/ข้าม scope/ข้าม actor, insert/delete ระหว่างหน้า, สิทธิ์เปลี่ยน/ซ่อน/ถอน consent, OD round ข้ามวัน/เดือน, Life Book comparator precision/unknown/archived, no total/count leak, cache invalidation
- Errors: mapping 400/401/403/404/409/413/415/422/429/5xx, ข้อความ 404/403 หลัง login, fieldErrors/no-leak, retryable/unknown result
- Trace specs: [authentication](authentication.md), [permissions](permissions.md), [requirements](requirements.md), [on-this-day](on-this-day.md), [life-book](life-book.md), [media](media.md), [quotas](quotas.md), [time-capsule](time-capsule.md), ADR-0006/0007/0009/0012/0013/0030/0031/0032/0033/0034; acceptance IDs API-C-01–12, OTD-01–13, LB-01–20, MED-01–50, QT-01–26, CAP-01–34 ยัง Planned.
- **ยังต้องปิด/พิสูจน์ก่อน implement:** mechanism/cursor expiry/roundKey/string limits, TTL/retention/rate numbers ที่ยัง provisional, CSRF/CSP/session storage/provider proof, search algorithm edge cases, cleanup/ops proof; D5a–e และ v1 freeze candidate ด้านชื่อ/field/header/enum/error (2026-12-22) บันทึกแล้ว ([ADR-0039](adr/0039-phase0-route-and-technical-defaults-signoff.md), [api-enums-fields-draft.md](api-enums-fields-draft.md)) แต่ยังไม่ใช่ final freeze/ผลรันจริง.
- ## 6. Webhook/cron และ internal jobs — ขอบเขต v1 (ข้อเสนอ)

- **ไม่มี public webhook/inbound integration ใน v1:** LINE อยู่ภายหลัง/นอก scope รุ่นแรกตาม ADR-0026, ไม่มี payment/billing, ไม่มี email/LINE/social login ตาม ADR-0009; **ไม่มี** endpoint webhook หรือ cron สาธารณะที่เรียกด้วย query secret/API key เดียว. ถ้าจะเพิ่มภายหลังต้องมี ADR/contract แยก: ตรวจ signature, timestamp/replay window, event idempotency, secret rotation, allowlist, validation payload, ไม่เชื่อ userId ใน payload, audit/log redaction, rate/abuse limit.
- **งานตามเวลา/background เป็น internal เท่านั้น:** cleanup/retention purge, export generation/cleanup, Capsule due notification derivation, quota alert, backup/restore jobs, idempotency/cursor record cleanup, retention jobs — ไม่มี public route; รันด้วย service identity แยกจาก User session, least privilege, private network/runner; manual trigger ผ่าน ops runbook + audit เท่านั้น; ห้าม user/admin session เรียก trigger โดยตรง (admin เห็นสถานะ/audit ได้ตาม scope).
- **Job contract:** idempotent + checkpoint/lease + retry-safe; unique job/batch key; ไม่มี orphan side effect; purge/cleanup ต้องตรวจ state/refs/time/consent/retention ปัจจุบันซ้ำ ณ เวลารัน (ไม่เชื่อ snapshot คิว); ล้มเหลวต้อง alert/retry ได้โดยไม่ลบ/คืนซ้ำ; log มี jobId/requestId แต่ไม่มี body/content/secret/signed URL; failure/retention/runbook ตาม Ops20.
- **Outbound communications:** v1 ไม่มี automated email/SMS/LINE sending สำหรับ auth/invite/recovery (ส่งลิงก์/รหัสผ่านช่องทางที่ตกลงนอกระบบตาม ADR-0009); ช่องทางติดต่อ privacy เป็นอีเมลประกาศ ไม่ใช่ integration อัตโนมัติ; ถ้าเพิ่มภายหลังต้องมี template/rate/secret/audit/consent แยกและไม่เปลี่ยนขอบเขต ADR เอง.
- **OD เว็บ:** คำนวณ/อ่านตามรอบที่ request ไม่มี cron/read-ack; Capsule notification เป็น derived state ไม่ใช่ source of truth; LINE deferred.
- **Test scenarios (Planned; ยังไม่รัน):** `JOB-01` ไม่มี public cron/webhook route หรือ secret ใน query; `JOB-02` job retry/lease หมด/idempotent ไม่ทำ side effect ซ้ำ; `JOB-03` purge/cleanup/export/capsule job ตรวจ state ล่าสุด ไม่ลบ/ไม่คืนผิด consent/time/permanent-delete ledger; `JOB-04` log/audit redaction และ manual trigger ต้องมี audit; future LINE/webhook ต้องมี ADR/contract แยกก่อน implement.

เอกสารนี้เป็นร่างของ [ticket 19](../.scratch/product-docs/issues/19-api-contract.md) ไม่ใช่ final contract, ไม่ใช่ Phase 0 exit และไม่มี runtime/QA evidence.
