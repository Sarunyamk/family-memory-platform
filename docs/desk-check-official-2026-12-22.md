# Desk check เอกสารทางการ (2026-12-22) — ข้อเท็จจริงเบื้องต้นก่อน proof

> **อัปเดต 2026-12-23 ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)):** นโยบาย backup เปลี่ยนเป็น media 1+1 และ DB weekly 2 snapshots; ข้อความ “5 weekly ≥30 วัน” ในเอกสารนี้เป็นข้อมูล ณ วันที่ 2026-12-22 (บันทึกประวัติ) ไม่ใช่นโยบายปัจจุบัน.

อัปเดต 2026-12-22 — เอกสารนี้บันทึก **ผลอ่านเอกสารทางการจากเว็บของผู้ให้บริการ/library ณ วันที่ 2026-12-22** เพื่อใช้เตรียม PROOF-01/03/04/07 ใน [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md). **ไม่ใช่หลักฐาน runtime/บัญชีจริง (ยังไม่สมัคร/ไม่เชื่อม MCP/ไม่ทดสอบ); ตัวเลข/เงื่อนไขอาจเปลี่ยนและต้องยืนยันซ้ำใน console/เอกสาร ณ วันที่พิสูจน์จริง.**

## 1. OQ-13 — Better Auth

แหล่งที่อ่าน: [Username plugin](https://better-auth.com/docs/plugins/username), [Session management](https://better-auth.com/docs/concepts/session-management) (วันที่เข้าถึง 2026-12-22).

| หัวข้อ | ข้อเท็จจริงจากเอกสาร | ผลต่อ OQ-13 / สิ่งที่ต้องทดสอบ |
| --- | --- | --- |
| Username plugin | เป็น plugin เสริม email+password; ตัวอย่าง `signUp.email` ระบุ `email` ว่าจำเป็น (`required`) และ comment ว่าเป็น email ของผู้ใช้ | **เสี่ยงต่อข้อกำหนด no-email:** ต้องทดสอบว่ามีทาง official/custom credential ที่ไม่ต้องกรอก/เก็บ email จริงหรือไม่; ถ้าต้องใช้ email ปลอม/custom plugin ต้องประเมินกับ ADR-0009 และกลับมาคุยผู้ใช้ก่อนเปลี่ยน library/เก็บ field ใหม่ |
| Username normalization/validation | plugin มี normalization/validator, `immutableUsername`, และ endpoint `is-username-available` (ปิดได้ผ่าน `disabledPaths`) | กำหนด username exact-match/ไม่เปิด enumeration; ต้องทดสอบว่า username ไทย/ตัวพิมพ์/อักขระตามนโยบายเราคุมได้ หรือต้องใช้ field ของเราเอง |
| Session expiry/refresh | default `expiresIn` 7 วัน + `updateAge` เลื่อน expiry เมื่อใช้งาน; ตั้ง `expiresIn`/`updateAge`/`disableSessionRefresh` ได้; `freshAge` เป็น freshness ของ session ไม่เท่ากับ reauth action | ข้อกำหนดเรามี remembered (30 วัน absolute + idle 14 วัน, ไม่เลื่อน absolute) และ non-remembered (12 ชม. absolute + idle 1 ชม.) — ไม่ตรงกับ model เดียวของ library โดยตรง ต้องใช้ custom fields/logic ของเรา + ทดสอบว่า Better Auth ไม่ refresh เกิน absolute |
| Revocation | มี `revokeSession`, `revokeOtherSessions`, `revokeSessions`; `changePassword(..., revokeOtherSessions: true)`; ถ้าเปิด `cookieCache` session ที่ถูกเพิกถอนอาจใช้ได้จน cache หมดอายุ | **ต้องปิด `cookieCache` หรือออกแบบให้ตรวจ DB ทุกครั้งสำหรับงานที่ต้องตัดทันที** (logout/Inactive/ถอดสิทธิ์/realtime) — ตรงตาม ADR-0009/0010; ต้องทดสอบจริง |
| Rate limit | มี built-in rate limiter พร้อม custom rules/storage (default memory; รองรับ DB/secondary storage) | ต้องทดสอบว่าใช้ร่วมกับกฎ 5 ผิด/15 นาที/บัญชี + per-IP/token ของเราได้ หรือใช้ตาราง/ตัวนับของเราเอง; ต้องไม่ใช้ memory-only ใน serverless |
| ยังไม่ได้ตรวจ | passphrase ไทย/Unicode/128 code points, hash algorithm, account lock/disable, email verification flow (ต้องปิด), recovery codes กับตารางเรา, migration footprint | ทำใน PROOF-01 กับเวอร์ชันที่ติดตั้งจริง; ยังไม่สรุปว่าผ่าน/ไม่ผ่าน |

**สรุปชั่วคราว:** ยังไม่พบข้อสรุปว่า Better Auth ผ่าน/ไม่ผ่าน OQ-13; มีประเด็นเสี่ยงชัดเรื่อง email required และ cookie cache/absolute-idle session ที่ต้องทดสอบก่อน freeze/integrate.

## 2. Vercel (Hobby)

แหล่งที่อ่าน: [Limits overview](https://vercel.com/docs/limits/overview) (lastUpdated 2026-12-10), [Functions limits](https://vercel.com/docs/functions/limitations) (2026-12-11), [Schedules](https://vercel.com/docs/schedules) (2026-12-11), [Cron Jobs usage](https://vercel.com/docs/cron-jobs/usage-and-pricing) (2025-11-05, legacy).

- **Functions (Hobby):** max/default duration 300 วินาที, memory 2 GB/1 vCPU, request body default 4.5 MB — 20 MiB beta ต้องใช้ memory 4 GB (Pro/Enterprise) และเปิด Fluid compute; response body 4.5 MB ยกเว้น streamed; bundle uncompressed 250 MB; file descriptors 1,024; runtime logs 1 ชั่วโมงบน Hobby.
- **ผลต่อสถาปัตยกรรม:** ภาพ 20 MB/คลิป 100 MB **ห้ามวิ่งผ่าน Vercel Function body** — ต้องอัปโหลดตรงไป R2 ด้วย authorization/token สั้น (สอดคล้อง RF-01/02) และ export download ต้อง stream หรือใช้ token/URL สั้น; งานประมวลผลคลิปต้องทดสอบเวลา/หน่วยความจำกับ 300s/2 GB.
- **Schedules (Beta, all plans):** ระบุว่า Hobby รันได้ทุก 15 นาที, jitter 1–15 นาที, timezone IANA ต่อ schedule, เป้าหมายแบบ static มี **private function ที่ไม่มี public URL** (หรือ path/queue/Workflow), dynamic schedule สร้างตอน runtime ได้ (queue target), มี execution history; **Cron Jobs เดิมเป็น legacy** และบน Hobby จำกัดวันละครั้ง.
- **ผลต่อ RF-10/Ops20:** ใช้ Schedules แบบ static target เป็น **private function** ได้ตามเจตนาไม่มี public endpoint; แต่เวลา firing ไม่แน่นอน (jitter) จึงห้ามใช้เวลา schedule เป็น authority ของ due time/retention — ต้องตรวจ state/server time ใน transaction; ต้องทดสอบ quota/behavior ของ Schedules beta จริงก่อน freeze; ยังไม่ยืนยันว่า Hobby cron/Schedules ปริมาณงานเราพอ.
- **Legacy Cron Jobs:** Hobby 100 jobs/project, วันละครั้ง, precision ภายในชั่วโมง UTC; เราไม่ควรผูกกับ legacy ถ้าใช้ Schedules ได้.

## 3. Cloudflare — Durable Objects

แหล่งที่อ่าน: [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) (dateModified 2026-12-11).

- Workers Free ใช้ได้เฉพาะ Durable Objects แบบ **SQLite storage backend**; key-value backend เป็น Paid (และ existing accounts เท่านั้น).
- Free plan: **100,000 requests/day; 13,000 GB-s duration/day; 5,000,000 rows read/day; 100,000 rows written/day; 5 GB SQL stored data total**; เกิน limit แล้ว operations อาจ fail (daily reset 00:00 UTC); `setAlarm` นับเป็น row written.
- WebSocket: การสร้าง connection นับเป็น request; incoming WebSocket messages คิด billing request แบบ 20:1 (เช่น 100 ข้อความ = 5 requests) — ต้องประมาณภาระ 10 editors + viewers ต่อวัน; แนะนำ WebSocket Hibernation API เพื่อลด duration charges; duration คิดตามเวลา active/ไม่ hibernate.
- **ผลต่อ PROOF-06:** ต้องวัดจำนวน request ต่อวัน (instructions + commands + presence + reconnect), row reads/writes (edit session/buffer ถ้าใช้ SQLite) และ duration กับ workload 10 editors + viewers; ยังไม่มีผลวัด; **ห้ามสรุปว่าฟรีพอ**.

## 4. Cloudflare — R2

แหล่งที่อ่าน: [R2 pricing](https://developers.cloudflare.com/r2/pricing/) (dateModified 2026-12-15).

- Free tier (Standard storage เท่านั้น): **10 GB-month/month; Class A 1 million requests/month; Class B 10 million requests/month; egress free**.
- Storage วัดเป็น GB-month จาก **peak storage เฉลี่ยรายวัน** ตลอดรอบ 30 วัน; Class A = writes/list เช่น PutObject/ListObjects/CreateMultipartUpload/UploadPart; Class B = reads/Head/GetObject; DeleteObject free.
- Standard price จะเปลี่ยนเป็น $0.0185/GB-month สำหรับ subscription ใหม่ตั้งแต่ 2027-01-01 (ไม่เกี่ยวกับการใช้งานภายใน free tier แต่สำคัญถ้าเกิน); ต้องมี guard ไม่ให้เกิน 10 GB-month/operations.
- **ผลต่อ OQ-11/OQ-12:** 10 GB-month เป็นเพดานรวมของไฟล์หลัก/derived/export/backup ถ้าเก็บ backup ใน R2 ด้วย; สถานการณ์ใน [storage-planning.md](storage-planning.md) ที่ทุกไฟล์เต็ม quota สูงกว่า 10 GB มาก — ยังไม่รู้ปริมาณจริงและยังไม่ใช่ forecast; **ห้ามสรุปว่าพอ**; ต้องวัด bytes จริงและออกแบบ guard/alert; ถ้าไม่พอต้องรายงานผู้ใช้ก่อนเลือกทางแก้.

## 5. Neon (Free)

แหล่งที่อ่าน: [Neon plans](https://neon.com/docs/introduction/plans) (last updated 2026-12-19).

- Free: 100 projects, 10 branches/project, **100 CU-hours/project/month**, autoscale ถึง 2 CU (8 GB RAM), **scale-to-zero หลัง 5 นาที (ปิดไม่ได้บน Free)**, **1 GB Postgres storage/project สูงสุด 20 GB ต่อบัญชี**, **5 GB public network transfer/project/month** (ใช้ร่วมกับ Object Storage/Functions; เกินแล้ว compute ถูกระงับ/HTTP 402 จนรอบถัดไปหรืออัปเกรด), monitoring 1 วัน, community support.
- **Instant restore/history:** Free 6 ชั่วโมง สูงสุด 1 GB changes/project; **snapshot manual ได้ 1 รายการ**; **automated backup schedules ไม่มีบน Free** (paid plans); snapshot storage คิด $0.09/GB-month ตามเอกสาร pricing (ต้องตรวจใน console ว่า snapshot เดียวบน Free มีค่าใช้จ่ายหรือรวมใน allowance ใด).
- **ผลต่อ OQ-12:** การทำ backup 5 weekly snapshots เก็บ ≥30 วันบน Free **ไม่สามารถพึ่ง automated backup schedule ของ Neon ได้** — ต้องใช้ dump/export ที่เราควบคุมไปเก็บที่ปลายทางแยก (เช่น R2/ที่เก็บอื่น) ซึ่งนับในโควตาปลายทาง (R2 10 GB-month) และต้องทดสอบ restore จริง; RPO ≤7 วัน/RTO 24 ชม. ยังต้องพิสูจน์; 1 GB DB cap อาจกระทบ audit/idempotency/event records — ต้องวัด.
- ยังไม่ได้ยืนยัน branching/restore workflow ใน console จริง หรือฟีเจอร์ Neon Managed Better Auth (ไม่ใช้ในแผนเพราะเราใช้ Better Auth บน DB เอง).

## 6. สิ่งที่ต้องทำต่อ (ยังไม่เริ่ม)

1. ยืนยันค่าจาก console/บัญชีจริงเมื่อผู้ใช้อนุญาต (PROOF-03) และอัปเดตตัวเลข ณ วันนั้น.
2. PROOF-01 ทดสอบ Better Auth โดยเฉพาะ no-email path, passphrase ไทย, session แยก remembered/non-remembered, revoke ทันทีโดยไม่มี cookie cache, rate limit; ถ้า no-email ไม่ผ่านตาม ADR-0009 → กลับมาถามผู้ใช้ก่อนเปลี่ยน library/เพิ่ม field.
3. PROOF-04 ทดสอบ backup/restore ด้วย dump ที่เราควบคุม + deletion ledger + 5 weekly ≥30 วัน + restore time.
4. PROOF-05–07 ทดสอบ media/realtime/jobs กับ limit จริงข้างต้น; วัดตัวเลขก่อน freeze.

- **ไม่มีบัญชีจริง/การเชื่อม MCP/การทดสอบ runtime ในเอกสารนี้; ไม่ใช่ Phase 0 exit; ไม่แก้ตัวเลข production cap ใด ๆ.**
