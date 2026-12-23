# แผนพิสูจน์ข้อจำกัด บริการ และความเข้ากันได้ก่อนผ่าน Phase 0 — frozen/archive

> **สถานะ 2026-12-23:** Phase 0 gate ผ่าน + v1 frozen — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md); หลักฐาน EV-001–EV-021 อยู่ใน [proof-evidence-log.md](proof-evidence-log.md); runtime gates ที่ยังไม่รันอยู่ใน ADR-0046 §5. ข้อความ “ยังเป็นแผน/ไม่เริ่มพิสูจน์/ไม่ใช่ Phase 0 exit” ด้านล่างเป็นสถานะก่อนหน้า.

อัปเดต 2026-12-22 — เอกสารวางแผนสำหรับ [ticket 19](../.scratch/product-docs/issues/19-api-contract.md), [ticket 20](../.scratch/product-docs/issues/20-ops-go-live.md) และ [ticket 21](../.scratch/product-docs/issues/21-testing-accessibility-performance.md) ใช้คู่กับ [tech-stack](tech-stack.md) §5, [api-signoff-sheet.md](../.scratch/product-docs/api-signoff-sheet.md), [phase0-exit-checklist.md](../.scratch/product-docs/phase0-exit-checklist.md), [ops-go-live-draft.md](ops-go-live-draft.md) และ [test-plan-draft.md](test-plan-draft.md). **สถานะ: ยังเป็นแผน ยังไม่เริ่มพิสูจน์ ไม่มี install/บัญชี/resource/MCP/runtime test และไม่ใช่ Phase 0 exit.**

> **อัปเดต 2026-12-23:** EV-001–EV-021 ใน [proof-evidence-log.md](proof-evidence-log.md): PROOF-01 auth (Better Auth/Prisma/Neon, invite/recovery/dual-session/shared-rate-limit/origin), PROOF-02 install/audit/Next build+Playwright+axe, PROOF-03 accounts/free plans/R2, PROOF-04 pg_dump/encrypt/restore/media 1+1/DB rotation/R2 encrypted dump upload+checksum/deletion-ledger filter, PROOF-05 HEIC/FFmpeg partial + newer 6.1.1 GPLv3 synthetic test, PROOF-06 room contract 69 checks + 10 editors/5 viewers 200 objects — **Phase 0 gate ผ่าน + v1 frozen ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md); runtime gates ที่ยังไม่รันอยู่ใน ADR-0046 §5.**

> **หลักฐานที่เริ่มบันทึก:** [proof-evidence-log.md](proof-evidence-log.md) (EV-001 สภาพเครื่อง: Node v24.21.0/pnpm 12.25.1; EV-002 registry metadata: pin typescript 6.0.3 ไม่ใช่ 7.1.2, prisma 7.10.1 ไม่ใช่ 8 rc, license elkjs/axe ต้อง review; ยังไม่ install/ไม่มีผล runtime).

> **Desk check เอกสารทางการ 2026-12-22:** [desk-check-official-2026-12-22.md](desk-check-official-2026-12-22.md) — Better Auth username plugin เอกสารยังระบุ email required; Vercel Hobby function body 4.5 MB/duration 300s → upload ต้องตรงไป R2; Schedules beta มี private function target + jitter 1–15 นาที (Hobby ทุก 15 นาที); DO Free 100k req/day, 13k GB-s/day, 5M reads/day, 100k writes/day, 5 GB; R2 Free 10 GB-month, 1M Class A, 10M Class B; Neon Free 1 GB DB, 5 GB egress/project, restore history 6 ชม., snapshot manual 1, ไม่มี automated backup schedule. **เป็นข้อมูลเตรียม proof ไม่ใช่ผลรัน/บัญชีจริง; ต้องยืนยันใน console ณ วันพิสูจน์.**

## 1. หลักการและกติกาหลักฐาน

- **งบ 0 บาทและไม่เปิด paid plan:** แนวทาง stack ยืนยันแล้ว 2026-12-22 ([ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md)); ผู้ใช้เป็นเจ้าของบัญชี/คีย์; Cloudflare ผูกบัตรได้ตาม 1A ถ้าไม่ถูกเรียกเก็บ; ห้ามสมัคร paid/auto-upgrade เอง; ถ้าข้อจำกัดฟรีไม่พอต่อ requirement ต้องรายงานข้อเท็จจริงและกลับมาคุยผู้ใช้ก่อนลด scope หรือจ่ายเงิน.
- **ผู้ใช้/authorization ก่อนเริ่ม:** การพิสูจน์จริงต้องมีบัญชี/คีย์/MCP หรือ environment ที่ผู้ใช้อนุญาตก่อน; รอบเอกสารนี้ไม่สร้าง resource/ไม่เชื่อม MCP/ไม่ install; เมื่อผู้ใช้สั่งเริ่ม จึงทำเป็น proof environment แยก ไม่ใช่ production scaffold/Phase 1.
- **ตัวเลขผู้ให้บริการต้องตรวจสด:** ตัวเลข/quota/เงื่อนไขใน research เดิม (snapshot 2026-12-18) เป็นเพียง input; ทุกครั้งที่พิสูจน์ต้องเปิดหน้าจอ console/เอกสารทางการ ณ วันทดสอบ บันทึกวันที่/URL/ชื่อ plan และไม่ถือค่าเก่าเป็นปัจจุบัน.
- **ความลับและข้อมูล:** ห้ามใช้ข้อมูลครอบครัวจริง/secret จริงใน test หรือเก็บ secret/connection string/token/signed URL/body/รหัสผ่านใน repo, log หรือไฟล์หลักฐาน; หลักฐานเก็บเฉพาะค่าที่วัด วันที่ เวอร์ชัน environment ชื่อ test และผล pass/fail.
- **นิยามผ่าน:** แต่ละข้อต้องมี test/measurement ID, environment, expected vs actual, วันที่ และผู้ตรวจ; `Planned` หรือเอกสารทางการเพียงอย่างเดียวไม่ใช่หลักฐานผ่าน.
- **ไม่อยู่ในเอกสารนี้:** การตัดสินผลิตภัณฑ์/ราคา/เปลี่ยน scope; ยังไม่ freeze field/enum/route/mechanism ของ API; ปฏิทิน/เขตเวลา/ผู้ดูแล/วันเปิดใช้เป็นเรื่อง Ops20 (§9).

## 2. ทะเบียนการพิสูจน์ (Proof register)

| ID | หัวข้อ/OQ | สิ่งที่ต้องพิสูจน์ | วิธี/สภาพแวดล้อม | เกณฑ์ผ่าน | หลักฐาน/owner |
| --- | --- | --- | --- | --- | --- |
| PROOF-01 | OQ-13 Auth library | Better Auth + ตาราง invite/activation/recovery ของเรารองรับ no-email/local invite/passphrase ไทย-Unicode/session-remember/revoke/recovery/rate-limit ตาม [authentication](authentication.md) โดยไม่ต้องมี email/LINE/social | ตรวจเอกสาร/ชนิดข้อมูลของเวอร์ชันที่ติดตั้ง + โมดูล auth ใน proof environment + integration tests บน Neon branch | ข้อ must-pass ทุกข้อใน §3 ผ่าน; ไม่มีข้อใดต้องพึ่ง email/บริการนอก; ถ้าไม่ผ่านหยุดและกลับมาคุยผู้ใช้ก่อนเปลี่ยน library | owner: agent + ผู้ใช้ยืนยัน; อ้าง OQ-13/ADR-0009/ADR-0035 |
| PROOF-02 | Dependency/license/Windows | เวอร์ชัน/peer/Windows install/license/ความปลอดภัยของ dependency ตาม [tech-stack](tech-stack.md) §3–§5 | ตรวจ registry/ไฟล์ license/audit ที่แหล่งจริง + install lockfile ใน proof environment บน Windows | ทุกตัวติดตั้ง/รันได้บน Windows; ไม่มี paid requirement; license ยอมรับได้; ไม่มีช่องโหว่ร้ายแรงที่ไม่มีทางแก้; บันทึกเวอร์ชัน/lockfile | owner: agent; ก่อน scaffold/Phase 1 |
| PROOF-03 | OQ-11 free-tier limits & capacity | โควตาจริงของผู้ให้บริการ (Vercel Hobby/Schedules, Neon, Cloudflare R2, Durable Objects/Workers, GitHub Actions) เทียบปริมาณงาน/bytes ของระบบ | เก็บค่าจาก console/เอกสารทางการ ณ วันทดสอบ + คำนวณ/วัด workload สังเคราะห์ตาม §5 | มีช่องว่างพอต่อ requirement ที่ยืนยันแล้ว (10 editors/บอร์ดเดียว, 30 บัญชี/12 คนคาดใช้งาน, 1 Family ใหญ่ + ~3 กลุ่ม, backup 5 ชุด ≥30 วัน) หรือรายงานว่าไม่พอพร้อมทางเลือกให้ผู้ใช้; ไม่มี paid plan; มี usage guard/alert | owner: agent + ผู้ใช้ยืนยันผล; Ops20/QA21 |
| PROOF-04 | OQ-12 backup/restore | ความเป็นไปได้จริงของ backup media 1+1 และ DB weekly 2 snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)), RPO ≤7 วัน, RTO เป้า 24 ชม., key custody, deletion ledger filtering, restore drill | ตรวจความสามารถ provider + ทดสอบ backup/restore บน staging/สังเคราะห์ + จับเวลา | backup สำเร็จ/ตรวจผลได้ทุก 7 วัน; media สำเนาสำรอง 1 ชุด + DB 2 snapshots ล่าสุด; restore ผ่าน smoke tests ภายในเป้า; ไม่คืนรายการที่ลบถาวร; ไม่เปิด Capsule ก่อนเวลา | owner: agent + Ops20/QA21; ผู้ใช้กำหนดผู้ดูแล/วันเปิด |
| PROOF-05 | Media pipeline/upload | Sharp/ffprobe/FFmpeg กับไฟล์จริงสังเคราะห์ตามขนาดที่ยืนยัน (ภาพ input ≤20MB, หลัก ≤2048px/≤2MB; คลิป ≤100MB และ ≤10 นาที), HEIC/HEIF, poster/derived, direct upload | ทดสอบเครื่องมือ/หน่วยบน Windows + free-tier function limits + ไฟล์ตัวอย่างสังเคราะห์ | ได้ผลตามขนาด/ชนิดที่กำหนดโดยไม่ auto-transcode ใหญ่/ไม่ crop/ไม่ upscale; ไม่หลุด metadata/สิทธิ์; อยู่ในเวลา/หน่วยความจำ/โควตาฟรี | owner: agent; QA21 |
| PROOF-06 | Realtime DO/WebSocket | Cloudflare Durable Objects + WebSocket รองรับ 10 editors บอร์ดเดียว + viewers, active-edit lock, reconnect/catch-up, revoke/logout กลางทาง, DO restart | proof harness multi-client บน DO environment + วัด request/row read-write/storage | ทุกกรณี REALTIME-01–06 ผ่านตาม logical contract; อยู่ในโควตาฟรีที่มี headroom; ไม่เก็บ draft/preview ใน DO เกินจำเป็น | owner: agent; QA21 |
| PROOF-07 | Jobs/DB/CI limits | Vercel Schedules + `waitUntil`, Neon branch/compute/storage/connect, Prisma migrate/rollback, GitHub Actions minutes พอต่อ workflow | ตรวจเอกสาร/ทดลอง job สังเคราะห์ + migration บน branch + ประเมิน CI minutes | job idempotent/ไม่ทับซ้ำภายในเวลาที่จอกำหนด; migration/rollback ผ่าน; CI gates ที่ freeze รันได้โดยไม่เกินโควตาฟรี | owner: agent; Ops20/QA21 |

## 3. PROOF-01: OQ-13 Better Auth compatibility (must-pass)

ตรวจกับ **เวอร์ชันที่ติดตั้งจริงเท่านั้น** (เอกสาร/release note ประกอบ); ทุกข้อมี test ID `AUTH-PROOF-xx` และผลใน evidence log §8. ข้อใดไม่ผ่าน = หยุดที่ OQ-13 และเสนอทางเลือกให้ผู้ใช้ก่อนเปลี่ยน library (ตาม ADR-0035).

| ID | ต้องพิสูจน์ | เกณฑ์ผ่าน |
| --- | --- | --- |
| AUTH-PROOF-01 | บัญชี/invite ไม่ผูก email/โทรศัพท์/LINE/social; Super Admin สร้าง User + คำเชิญ; Owner เชิญ User เดิมด้วย username ตรงตัว; ไม่มี public sign-up/dropdown รายชื่อ | สร้าง/เชิญ/รับคำเชิญครบโดยไม่ต้องกรอก/จัดเก็บ email จริง (รวมไม่เก็บ email ปลอมเป็นข้อมูลผู้ใช้ถ้าเลี่ยงได้); ไม่มีทางเข้าที่ไม่ผ่าน invite/credential; error generic ไม่บอกว่ามีบัญชีหรือไม่ |
| AUTH-PROOF-02 | Passphrase ไทย/Unicode/ช่องว่าง 15–128 code points หลัง NFC; ไม่ trim/ไม่ตัดทอน; blocklist; แสดง/ซ่อน/วางได้ | รหัสไทยยาว/ช่องว่างต้น-ปลาย/128 ผ่านตามที่ออกแบบ; 129 ถูกปฏิเสธ; รหัสจริงไม่ปรากฏใน log/DB plaintext; hash algorithm/พารามิเตอร์บันทึกได้ |
| AUTH-PROOF-03 | Session cookie `or_session` (HttpOnly/Secure/SameSite/Path) + server-side storage/revocation; จำเครื่อง absolute 30 วัน + idle 14 วัน (ไม่เลื่อน absolute); ไม่จำเครื่อง absolute 12 ชม. + idle 1 ชม.; หมุน session | ทุกค่าหมดอายุจริงฝั่ง server; logout/reset/ระงับ/ถอดสิทธิ์มีผลทั้ง API และ realtime ทันที; ไม่มี credential/session ใน localStorage/URL |
| AUTH-PROOF-04 | จำเครื่อง/รายการ session/ออกจาก session อื่น; เปลี่ยนรหัส/Admin reset/ระงับ User เพิกถอนทุก session; reauth ≤10 นาทีสำหรับ action สำคัญ | ปุ่ม/route ตาม authentication ทำงาน; หลัง revoke request เดิม/realtime connection เก่าใช้ไม่ได้; reauth หมดอายุแล้วต้องยืนยันใหม่ |
| AUTH-PROOF-05 | Recovery codes 10 รหัส/ชุด ≥128 bits ใช้ครั้งเดียว แสดงครั้งเดียว; ตั้งรหัสใหม่แล้วเพิกถอนชุดเก่า/session เดิม; recovery flow จำกัดสิทธิ์ | ใช้ซ้ำ/รหัสผิด/หมดอายุถูกปฏิเสธ; ไม่เก็บ plaintext; ไม่เปิด administrative session เต็มทันที; ไม่มี public shortcut |
| AUTH-PROOF-06 | Rate limit/account lock ตาม [cross-cutting §2](api-cross-cutting-contract.md): ผิด 5 ครั้ง/15 นาทีต่อบัญชี + per-IP/device; invite/activation ผิด 5 ครั้งเพิกถอน; ไม่ล็อกทั้งครอบครัวจาก Wi-Fi เดียวกัน; ไม่ใช้ IP เป็นตัวแทน User | ทดสอบ distributed/หลายเครื่อง; 429/พักตามที่ออกแบบ; ไม่ bypass ด้วยการเปลี่ยนชื่อ/IP เดียว; response generic; ไม่มี user enumeration |
| AUTH-PROOF-07 | CSRF/Origin/CORS/reauth/คุกกี้ ทำงานร่วมกับ Better Auth; ไม่มีช่องโหว่ session fixation | request ข้าม origin/ไม่มี token ถูกปฏิเสธ; login/logout/CSRF flow ผ่าน security tests; ตั้งค่า CORS แคบตาม cross-cutting |
| AUTH-PROOF-08 | Prisma/Neon + ตารางของเรา (Invitation/RecoveryCode/AuthThrottleCounter/User fields) ใช้ร่วมกับ schema ของ Better Auth ได้; migration/ownership ชัด; bootstrap SA/การเริ่มใช้งานครั้งแรกไม่ใช่ public sign-up | schema/migration ผ่าน; ความสัมพันธ์ User↔Member 1:1 ต่อ Family และ last-SA/last-owner guards ทำงานใน transaction; bootstrap ปิดหลังใช้; ไม่มี dependency paid |
| AUTH-PROOF-09 | License/ความปลอดภัย/เวอร์ชันของ Better Auth และ dependency; ไม่มีฟีเจอร์ที่ต้องจ่ายเงินหรือบริการภายนอกสำหรับ flow v1 | license ยอมรับได้; audit ไม่มีช่องโหว่ร้ายแรงที่ไม่มีทางแก้; ระบุเวอร์ชันที่ทดสอบ |

**ถ้า Better Auth ไม่ผ่านข้อใด:** ห้ามฝืน/ห่อด้วยเวิร์กอะราวด์ที่ทำให้ผิดกฎ no-email/session/revoke; บันทึกหลักฐานแล้วเสนอทางเลือก (รวมการเขียน auth เองบางส่วนหรือ library อื่น) ให้ผู้ใช้ตัดสินพร้อมข้อดีข้อเสีย.

## 4. PROOF-02: Dependency, license และ Windows toolchain

- **ตรวจเวอร์ชัน/peer จริงก่อน pin:** Node LTS, pnpm, Next.js, React, TypeScript, Tailwind, shadcn CLI/Base UI, Motion, React Hook Form, resolvers, Zod, TanStack Query, Zustand, `@xyflow/react`, `elkjs`, `react-konva`/`konva`, Prisma + adapter ที่เลือก, Vitest/Vite/jsdom/Testing Library, Playwright, `@axe-core/playwright`, ESLint/`eslint-config-next`, Prettier; บันทึกเวอร์ชันที่ resolve ได้และ lockfile (ยังไม่ commit จนผ่าน).
- **Windows:** ติดตั้งจาก lockfile ซ้ำได้, native module/`sharp`/Prisma engine/Playwright browser/FFmpeg binary ทำงานบน Windows, ไม่มี script ที่พึ่ง bash-only, path/symlink/line ending ไม่พัง.
- **License:** ตรวจไฟล์ license จริงของทุกตัว โดยเฉพาะ `elkjs` (EPL-2.0 OR GPL-3.0-or-later), `axe-core`/`@axe-core/playwright` (MPL-2.0), ฟอนต์ OFL, และ FFmpeg build/license; บันทึกConclusionว่ายอมรับได้หรือต้องเปลี่ยน; ถ้าต้องเปลี่ยนให้ถามผู้ใช้ก่อน.
- **ความปลอดภัย/ซัพพลายเชน:** audit dependency ณ วันที่ตรวจ; เปิดเผยว่าอะไรเป็น dev-only; ไม่มี dependency ที่ต้องสมัคร paid; ตรวจ install scripts/telemetry.
- **เกณฑ์ผ่าน:** ทุก package ที่ freeze ใช้งานได้บน Windows + license ยอมรับได้ + ไม่มี paid requirement + ไม่มีช่องโหว่ร้ายแรงที่ไม่มีทางแก้; ถ้าไม่ผ่านรายงานเป็น blocker ใน Phase 0 E.

## 5. PROOF-03: OQ-11 free-tier limits และความจุ

### 5.1 เก็บข้อเท็จจริงผู้ให้บริการ (ณ วันตรวจ)

| ผู้ให้บริการ | สิ่งที่ต้องอ่านจาก console/เอกสารทางการ | ใช้ตัดสินเรื่อง |
| --- | --- | --- |
| Vercel Hobby | ระยะเวลา/หน่วยความจำ function, ขนาด request/response body, bandwidth/deployment, เงื่อนไข Schedules (public beta) และ `waitUntil`, จำนวน build/นาที CI ที่เกี่ยวข้อง | API/upload/export/media processing/jobs อยู่ในงบหรือไม่ |
| Neon | แผนฟรี/โควตา branch, compute ขนาด/timeouts/cold start, storage/egress, backup/snapshot/restore ที่มี, ข้อจำกัด staging/prod | dev/test branch, production DB, backup/restore, restore drill |
| Cloudflare R2 | allowance storage/Class A/Class B/egress, เงื่อนไขการเปิดใช้/บัตร, alert/billing guard | media/ไฟล์หลัก/derived/export artifact/backup |
| Cloudflare Durable Objects + Workers | สิทธิ์ใช้ plan ฟรี, request/row read-write/storage/duration/alarm, WebSocket ที่รองรับ, ข้อจำกัดต่อบอร์ด | realtime 10 editors + viewers, presence, snapshot catch-up |
| GitHub Actions | นาที CI ฟรี/เดือน, storage/artifact, ข้อจำกัด private repo | CI gates ต่อ PR/release |

> ทุกแถวต้องบันทึก URL/ชื่อหน้า/วันที่/plan ที่เห็น; ห้ามใช้ตัวเลขจาก research เดิมหรือสมมติว่า "ฟรีพอ" โดยไม่ตรวจ. ถ้าต้องผูกบัตร/สมัคร beta ให้ถามผู้ใช้และยึด 1A (ไม่ถูกเรียกเก็บ, ไม่มี paid plan).

### 5.2 แบบจำลอง/การวัด workload (ใช้ข้อเท็จจริงที่มี ไม่เดาปริมาณจริง)

- **ปริมาณผู้ใช้ที่รู้:** 30 บัญชีประมาณการทั้งหมด, ~12 คนคาดใช้งานจริง (ไม่ใช่ concurrent), **10 editors พร้อมกันในบอร์ดเดียว**, 1 Family ใหญ่เริ่มต้น + อาจ ~3 กลุ่มย่อยภายใน Family เดียว, viewers เพิ่มยังไม่ทราบ, จำนวนรูป/วิดีโอเริ่มต้นยังไม่ทราบ (ห้ามแทนด้วย 0 หรือสมมติว่าเต็ม quota เป็น forecast).
- **โครงสร้างที่ต้องวัด:** bytes ต่อไฟล์ = ภาพ input ชั่วคราว + ไฟล์หลัก + thumbnail/preview/poster + ไฟล์ที่ล้มเหลว/รอ cleanup (≤24 ชม.) + export artifact (≤7 วัน) + backup media สำเนาสำรอง 1 ชุด + DB weekly 2 snapshots (ADR-0045) + DB rows (audit 1 ปี, idempotency K1/K2, BoardCommand, privacy request, deletion ledger); ใช้ [storage-planning.md](storage-planning.md) เป็นกรอบสถานการณ์ ไม่ใช่คำตอบ capacity.
- **วิธีการ:** สร้างไฟล์สังเคราะห์ตามขนาดจริงที่ยืนยัน (ภาพ ≤20MB input, หลัก ≤2048px/≤2MB, คลิป ≤100MB/≤10 นาที) วัด bytes จริง/เวลา/หน่วยความจำ/จำนวน request และ row read-write; ยิง workload 10 editors + viewers ตาม [board-realtime-contract-draft.md](board-realtime-contract-draft.md); ประเมินกับ quota ที่เก็บใน §5.1.
- **เกณฑ์ผ่าน:** ทุก requirement ที่ยืนยันแล้วทำงานได้โดยไม่ต้องจ่ายเงิน และมี usage guard/alert ก่อนถึงเพดาน; ถ้าเกินหรือเสี่ยงเกิน ต้องรายงานเป็นตาราง "ข้อจำกัด → ผลกระทบ → ทางเลือก" ให้ผู้ใช้ตัดสิน (เช่น ลด retention ที่ยังไม่ยืนยันไม่ได้; เปลี่ยนผู้ให้บริการ; จำกัดเฉพาะที่ตกลงใหม่) — agent ไม่เลือก paid/ลด scope เอง.
- **ผลที่ต้องได้เพื่อ freeze:** เพดาน bytes ต่อ Family และต่อระบบ (GB/bytes) ที่เสนอพร้อมหลักฐาน, นโยบาย reservation/reconciliation และการนับ backup/export; ยังไม่ freeze จนผู้ใช้ยืนยันผล.

## 6. PROOF-04: OQ-12 backup/restore และ operation feasibility

- **ตรวจความสามารถ:** ผู้ให้บริการแต่ละรายมี backup/snapshot/dump/restore อะไรในแผนฟรี เก็บนานแค่ไหน ดาวน์โหลด/กู้คืนได้อย่างไร และต้องมีบัตร/paid หรือไม่; บันทึกแหล่ง/วันที่.
- **ออกแบบขั้นต่ำที่ต้องทดสอบ:** backup อัตโนมัติรายสัปดาห์ตาม [ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md): media ของจริง 1 + สำเนาสำรอง 1 ชุด; DB weekly 2 snapshots (เก็บ 2 ชุดล่าสุด; ลบชุดเก่าสุดเมื่อเกิน 2 หลัง backup ใหม่สำเร็จ); DB dump + media manifest/files + config ที่จำเป็น; encryption และผู้ถือคีย์; ตรวจ integrity + แจ้งเตือนเมื่อล้มเหลว/ช้า/พื้นที่ใกล้เต็ม; RPO ≤7 วัน; RTO เป้า 24 ชม.
- **deletion ledger/restore test:** หลัง restore ต้องไม่คืน Board/Memories/Capsule ที่ลบถาวร; sealed Capsule/OQ-08 คงอยู่ถึงกำหนด/ผู้รับเดิม/ไม่เปิดก่อนเวลา; shared media/live refs ไม่หาย; export artifact/ไฟล์ชั่วคราวไม่ถูกคืนเกินอายุ.
- **Restore drill:** ทำบน staging/ข้อมูลสังเคราะห์ จับเวลาตั้งแต่เริ่มถึง smoke tests ผ่าน (login, Family context, สิทธิ์, media access, Capsule time gate, export/delete ledger) บันทึกขั้นตอน/จุดที่ติด; ทุกหลุมต้องมี remediation.
- **เกณฑ์ผ่าน:** มี runbook ที่ทำได้จริงโดยไม่ต้องมี break-glass ในแอป, มีผู้ดูแล/ผู้ถือคีย์ชัด, drill ผ่านตามเป้า หรือมีแผนแก้ที่ผู้ใช้ยอมรับ; ผู้ดูแลจริง/วันเปิดใช้/ช่องทางแจ้งเตือนเป็นเรื่องที่ต้องให้ผู้ใช้ยืนยัน (§9).

## 7. PROOF-05–07: Media, Realtime และ Jobs/DB/CI

- **PROOF-05 Media:** ทดสอบ Sharp กับภาพสังเคราะห์ JPEG/PNG/HEIC-HEIF (ถ้าจะรองรับ) และภาพใหญ่สุด; ตรวจ output ≤2048px ด้านยาว/≤2MB, รักษาสัดส่วน ไม่ crop/upscale, ไม่รับ animated/RAW ตามสเปก; ตรวจ metadata/GPS/EXIF ตาม [media](media.md); ทดสอบ ffprobe/FFmpeg กับ MP4 H.264/AAC ≤100MB และ ≤10 นาที (ต้องผ่านทั้งคู่), ปฏิเสธเกิน/ไฟล์ผิดโดยไม่ตัดทอนเงียบ, สร้าง poster; วัดเวลา/หน่วยความจำ/ขนาดไฟล์ชั่วคราวกับ function limit และเส้นทาง upload ตรงถึง R2 (ถ้าใช้) รวมถึง cleanup 24 ชม.
- **PROOF-06 Realtime:** ใช้ logical contract ปัจจุบัน (snapshot/handshake/event/commands/presence/draft + REALTIME-01–06) ทดสอบ 2 clients + Viewer, 10 editors บอร์ดเดียว, User เดียวหลายแท็บ, active edit 1 คน/object, reconnect/catch-up, revoke/logout กลางทาง, DO restart/หมดอายุ, buffer bound + `SNAPSHOT_EXPIRED`; วัดจำนวน request/row reads-writes/storage เทียบโควตาฟรี; ยืนยันว่า DO ไม่เป็น source of truth ของ committed content และไม่เก็บ draft/preview ถาวร.
- **PROOF-07 Jobs/DB/CI:** ทดสอบ Vercel Schedules + `waitUntil` กับ job ตัวอย่าง (cleanup/export/capsule due) ว่า idempotent/lease/checkpoint/ไม่ซ้อนทับ และ endpoint ภายในไม่ public (RF-10); ทดสอบ Prisma migrate/rollback บน Neon branch, connection pooling/transaction race ที่สำคัญ (quota/graph/last-owner/last-SA/Capsule/export), GitHub Actions workflow เบื้องต้นเทียบโควตาฟรี.

## 8. Evidence log template (ยังไม่มีรายการใดผ่าน)

| Proof ID | วันที่ | Environment/เวอร์ชัน/commit | แหล่งอ้างอิง (URL/console snapshot ที่ redact แล้ว) | Expected | Actual/ค่าที่วัด | ผล (Pass/Fail/Blocked) | Artifact/บันทึกย่อ | ผู้ตรวจ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| (ตัวอย่างเท่านั้น) | — | — | — | — | — | — | — | — |

- บันทึกผลจริงใน ticket 19/20/21 หรือเอกสารหลักฐานที่ลิงก์จาก ticket; ห้ามติ๊ก `phase0-exit-checklist`/`api-signoff-sheet` จนมีหลักฐานครบและผู้รับผิดชอบตรวจ.
- หลักฐานต้องไม่มี secret/ข้อมูลส่วนตัว; ถ้าต้องแนบภาพหน้าจอ console ให้ crop/redact ก่อน.

## 9. สิ่งที่ยังต้องเป็นการตัดสินของเจ้าของ/Ops20 (ไม่ใช่ proof ของ agent)

- เขตเวลา/รูปแบบการแสดงวันครบกำหนด/เวลาทำการของ alert ภายในองค์กร และช่องทาง/เกณฑ์ alert (SLA นับ 7 วันตามปฏิทิน 168 ชั่วโมง ไม่หักเสาร์-อาทิตย์/วันหยุด ตาม ADR-0041 แล้ว).
- **ผู้ถือบัญชี/กุญแจยืนยันแล้ว:** Project Owner คนเดียวถือบัญชี/คีย์ทั้งหมด; agent เตรียม runbook/checklist/โค้ดอ่าน env ([ADR-0043](adr/0043-single-owner-custody-and-operator.md)); ยังต้องกำหนดช่องทาง/เกณฑ์แจ้งเตือนและรายละเอียด runbook/restore drill.
- วันเปิดใช้ (go-live), ขอบเขต pilot และการยอมรับข้อจำกัดที่เหลือหลัง proof.
- ผล OQ-11 (เพดาน GB/bytes) และทางเลือกถ้าฟรีไม่พอ; การเปลี่ยน library/บริการ ถ้า OQ-13/proof ไม่ผ่าน.
- เรื่องเหล่านี้จะถูกถามเป็นตัวเลือกสั้น ๆ ภาษาง่ายเมื่อมีข้อเท็จจริงจาก proof แล้ว.

## 10. ลำดับทำต่อและแผนที่ไปยัง Phase 0 exit

1. **ตอนนี้:** เอกสารนี้เป็นแผน; ยังไม่มีบัญชี/resource/MCP/runtime test; Ops20/QA21 ยัง open.
2. **เมื่อผู้ใช้อนุญาต:** เริ่ม PROOF-02/03 (ตรวจ registry/license/ตัวเลขฟรี) และ PROOF-01 (auth docs/proof) ก่อน; ตามด้วย PROOF-05–07 และ PROOF-04 (backup/restore) บนข้อมูลสังเคราะห์.
3. **หลังมีหลักฐาน:** อัปเดต [api-signoff-sheet.md](../.scratch/product-docs/api-signoff-sheet.md) §D, [api-freeze-checklist.md](../.scratch/product-docs/api-freeze-checklist.md), [phase0-exit-checklist.md](../.scratch/product-docs/phase0-exit-checklist.md) A/E, tickets 19/20/21 และ [STATUS.md](STATUS.md); ตัดสิน freeze field/enum/mechanism ที่เหลือ.
4. **ห้ามข้าม:** ยังไม่เริ่ม scaffold/install/Phase 1 จนกว่า Phase 0 gate ผ่านตาม [roadmap](roadmap.md) และผู้ใช้ยืนยัน.
