# Tech Stack / Library / Coding Conventions Discussion Agenda — ร่าง

อัปเดต 2026-12-22 — เอกสารเตรียมการสำหรับรอบคุยกับผู้ใช้หลังเอกสารพร้อม (ตามคำสั่งผู้ใช้ 2026-12-18/22). **ยังไม่เริ่มรอบคุย/ยังไม่เลือก stack/library/provider/coding conventions**; research เดิมเป็นข้อมูลประกอบ ไม่ใช่คำตอบ. ใช้คู่กับ [phase0-exit-checklist.md](phase0-exit-checklist.md), [roadmap](../../docs/roadmap.md) และ research ใน `.scratch/product-docs/research/`.

## 1. เป้าหมายรอบคุย

- เลือก stack/framework/library/database/storage/realtime/testing/CI ที่ **ใช้งานฟรีหรือมีต้นทุนตั้งต้น 0 บาท** ตามที่ผู้ใช้กำหนด (ห้ามซื้อ/สมัคร paid plan เอง)
- กำหนด coding conventions, project structure, scaffold/setup และวิธีรัน/ทดสอบ/ deploy
- บันทึกผลใน ADR/เอกสาร setup และอัปเดต README (Tech Stack/Prerequisites/Installation/Configuration/Running/Build/Testing) ก่อนเริ่ม Phase 1

## 2. ข้อมูลตั้งต้น/ข้อจำกัดที่ยืนยันแล้ว

| เรื่อง | ข้อมูล |
| --- | --- |
| งบ/บริการ | ใช้ฟรี งบ 0 บาท; no paid library/service; ต้องพิสูจน์ free-tier fit (OQ-11) |
| ผู้ใช้/ขนาด | บัญชีประมาณ 30, ใช้งานจริงคาด ~12, รองรับ ≥10 editors บอร์ดเดียว, 1 Family ใหญ่ + อาจ 3 กลุ่มย่อย |
| รูปแบบผลิตภัณฑ์ | เว็บแอปครอบครัวภาษาไทย, mobile browser (iPhone/Android), ไม่ผูกอีเมล/LINE ในการ login, local invite/passphrase/session |
| Media | ภาพนิ่ง JPEG/PNG/WebP/HEIF-HEIC input ≤20MB → web primary ≤2048px/≤2MB; วิดีโอ MP4 H.264/AAC ≤100MB/≤10 นาที; ต้องประมวลผลจริงและพิสูจน์ free tier |
| ข้อกำหนด/contract | ยังไม่ freeze D1–D4/RF-01–10/D5/D6; ต้องบันทึก assumption/decision ก่อน code |
| Research ที่มี | [core stack](research/01-core-stack.md), [auth/email](research/02-auth-email.md), [realtime](research/03-realtime.md), [R2/media](research/04-r2-media.md), [LINE/cron](research/05-line-cron.md), [ops/backup](research/06-ops-backup.md), [mobile media](research/23-mobile-media-input.md) — ใช้ประกอบ ไม่ผูกมัด |

## 3. คำถามที่ต้องตัดสินในรอบคุย (ผู้ใช้ยืนยัน/มอบหมาย)

### A. Stack หลักและโครงสร้างโปรเจกต์
- ภาษา/framework/UI approach (SSR/SPA/hybrid), routing, package manager, monorepo vs single app, Node/runtime version
- Database/ORM/migration/seed, local dev DB, hosting/deploy target + free-tier ข้อจำกัดจริง
- Project scaffold/folder structure, env management, scripts (`dev/build/test/lint/typecheck`), README/setup docs

### B. Auth/Session/Security
- Auth/session library/mechanism ที่รองรับ invite/passphrase/session/remember-device/revocation/recovery/reauth ตาม ADR-0009 (OQ-13), CSRF/CSP/cookie/rate-limit mechanism
- Secret management, password hashing/blocklist, secure headers; ไม่มี email/LINE auth

### C. Media/Storage/Jobs
- Object storage provider/policy (R2 หรือทางเลือกอื่น), upload method, signing/short-lived URL vs proxy, image pipeline (HEIC/JPEG/PNG/WebP quality/alpha/orientation/GPS strip), video validation (MP4 H.264/AAC) และข้อจำกัดฟรี
- Background jobs/processing/cleanup/retention/capsule scheduling/backup mechanism บน free tier (ไม่มี paid worker/cron)
- Storage accounting/reservation/cleanup reconciliation และ deletion ledger implementation

### D. Realtime/Collaboration
- Transport (WebSocket/SSE/managed service), provider/free-tier, ordering/catch-up/reconnect/replay buffer/presence ephemeral strategy
- Active edit session/lease/persistence/queue approach และ multi-client test tooling

### E. Testing/CI/CD/Quality
- Unit/integration/contract/E2E/browser automation/a11y/load testing tools ที่ใช้ฟรี; CI provider/นาทีฟรี; test data strategy
- Performance measurement tools/device lab ตาม test-plan; coding style/lint/format/hooks/review conventions; documentation conventions (ADR/commit/PR)

### F. Provider/Free-tier Fit (OQ-11/OQ-13)
- ตรวจ allowance/limit/egress/backup capacity จากแหล่งจริงก่อน pin; ระบุทางเลือกและความเสี่ยงหากเกิน free tier
- ยืนยันผู้ถือบัญชี/วิธีตั้ง secret/เจ้าของ ops และข้อตกลง no paid upgrade อัตโนมัติ

## 4. เกณฑ์ประเมินตัวเลือก (ไม่เลือกให้ก่อนคุย)

- ผ่าน requirement: 10 editors/บอร์ด, media pipeline/formats/limits, auth local invite/no-email, Thai text/search/collation, mobile browser
- ต้นทุน 0 บาทจริงตาม free tier + วิธีรับมือเมื่อใกล้ limit โดยไม่ตัดข้อมูลผู้ใช้
- ความซับซ้อน/ความเสี่ยงops, security posture, license,ชุมชน/เอกสาร, ความสามารถ migrate/export ข้อมูลออก
- ความเหมาะสมกับผู้ดูแล/ผู้พัฒนาจริงและเวลาบำรุงรักษา; หลีกเลี่ยง vendor lock-in ถ้าทำได้

## 5. รูปแบบการบันทึกผลหลังคุย

- ตาราง decision: `วันที่ | หัวข้อ | ตัวเลือกที่เลือก/ไม่เลือก | เหตุผล/หลักฐาน | ผู้ยืนยัน | เอกสาร/ADR ที่อัปเดต`
- อัปเดต README, `docs/roadmap.md`, `docs/STATUS.md`, ADR ใหม่ (ถ้าเป็น decision สำคัญ), docs setup/runbook และ dependency lockfile
- **ยังไม่เริ่ม install/scaffold/code จนกว่าผลรอบคุยจะถูกบันทึกและตรวจ phase gate.**
