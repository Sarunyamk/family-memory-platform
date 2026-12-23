# 21 — เกณฑ์ทดสอบ accessibility ประสิทธิภาพ และการส่งมอบ

Type: grilling
Status: resolved
Blocked by: 01, 04, 12, 14, 15, 19
Created: 2026-12-17

## Question

กำหนดกลยุทธ์การทดสอบและเกณฑ์ผ่านก่อนส่งมอบ (HITL — ใช้ agent เสนอ draft ให้ผู้ใช้ยืนยัน):

- ชั้นการทดสอบ: unit (graph/date/validators/scene duration), integration (API, auth, cross-family IDOR, media permission, conflict, capsule unlock), E2E (Playwright: invite → login → member → tree → book → board → story → viewer); DB/seed/fixture strategy (local Postgres/Neon branch, seed ครอบครัวสมมติ ≥3–4 รุ่น, 300/1000-member dataset สำหรับ perf)
- realtime multi-client tests: 2 Editors + Viewer, presence, conflict, undo, reconnect, offline blocking, permission revocation; เครื่องมือ/วิธีทดสอบ
- browser/device matrix: Chrome Android, Safari iOS, Chrome/Safari/Firefox desktop?; viewport 360/390/768/1440; touch targets, no horizontal overflow, text zoom 200%
- accessibility gates (WCAG 2.2 AA): keyboard only, focus visible/restore, modal focus trap, screen reader, reduced motion, contrast, captions/transcript, alt text, ปุ่มทดแทน gesture, canvas keyboard alternatives; automated (axe) + manual checklist
- performance เป้าหมาย: Family Tree 300/1000 members 10 generations, Board 200 objects, Story 20 scenes; หน้าแรก LCP ≤3s p75 บนมือถือ 4G จำลอง, API metadata p95 ≤800ms ไม่รวม upload, interaction ≥30fps โดยประมาณ; วิธีวัด/เครื่องมือ/สภาพแวดล้อม และเกณฑ์ผ่าน/ทางถอย
- CI/CD gates: lint, typecheck, unit/integration/E2E ที่เกี่ยวข้อง, build, migration check, a11y/perf smoke; test evidence ที่ต้องแนบ; ความถี่/scope ต่อ PR vs release
- milestone gates P1–P5 และ Definition of Done: mapping FR/AC → test → หลักฐาน; สิ่งที่ต้องมีก่อนปิด milestone และก่อน MVP/Should-have release
- ข้อจำกัดของ free tier/CI นาทีและวิธีเลี่ยงค่าใช้จ่าย; ADR/แผนทดสอบ final

## Answer

**Resolved 2026-12-23 — QA21 test plan/thresholds/CI gates/DoD frozen สำหรับ Phase 0** ([ADR-0046](../../../docs/adr/0046-v1-freeze-and-phase0-gate.md) §2.3, [test-plan-draft.md](../../../docs/test-plan-draft.md)).

- **Layers/tools:** Vitest + Playwright 1.66.1 + `@axe-core/playwright` + GitHub Actions + Neon test branch + R2/DO dev resources; fixtures สังเคราะห์หลาย Family/Group/role/media/capsule; browser/device matrix Chrome Android, Safari iOS, desktop Chrome/Firefox/Safari เท่าที่มีจริง; viewport 360/390/768/1440.
- **Performance/a11y:** LCP ≤3s p75 มือถือ 4G จำลอง; API metadata p95 ≤800ms ไม่รวม upload; interaction ≥30fps โดยประมาณ; Tree 300/1,000 คน 10 รุ่น; Board 200 objects + 10 editors + viewers; Memories 20 scenes; WCAG 2.2 AA + axe manual checklist, zoom 200%, touch ≥48px, ข้อความ ≥16px, no horizontal overflow.
- **CI/CD gates:** Fast (lint/typecheck/unit/schema/contract), Integration (API/DB/auth/media/migration/build), E2E/Realtime/A11y smoke ก่อน merge/nightly, Pre-release (full suite/security/perf/restore drill/migration rollback/go-live checklist), Evidence (test ID/env/commit/artifact/วันที่, ไม่มี secret/ข้อมูลจริง).
- **DoD/milestones:** FR/AC → IT-001–025 → test IDs → milestone P1–P5; P1 = Phase 1+2, P2 = Phase 3, P3 = Phase 4, P4 = Phase 5+6, P5 = Phase 7 Should; ทุก milestone ต้องมี test evidence จริงก่อนปิด.
- **หลักฐาน Phase 0:** EV-001–003/008/014–021 (Windows install/audit, auth, realtime 69 checks + capacity, FFmpeg, Next build+Playwright/axe, deletion ledger); runtime/security/a11y/perf/device/restore drill เต็มรูปแบบเป็น Phase 2–6/release gates ตาม ADR-0046 §5; **ไม่ถือว่าผล runtime เหล่านั้นผ่านแล้ว; ticket ปิดในระดับ Phase 0.**

## Comments

- 2026-12-23 — Owner OpenCode: ผู้ใช้สั่งทำเร็วสุดตาม requirement; agent เลือก FFmpeg v1 = `ffmpeg-static@5.3.0` (binary 6.1.1 GPLv3) + `@ffprobe-installer/ffprobe@2.1.2` สำหรับ private family server (ไม่แจกจ่าย binary/แอปสาธารณะ; ทบทวน/เปลี่ยน LGPL ก่อนถ้าแจกจ่าย) — ใช้ผล EV-019; ยังเปิดไฟล์ iPhone จริง/HEIC ใหญ่/Vercel Linux 2GB 300s. **ไม่ resolve 21.**
- 2026-12-23 — Owner OpenCode: EV-021 PROOF-02 Next build 16.5.3 + Playwright/axe: build 7.3s ผ่านหลังเปลี่ยน tsconfig lib จาก esnext→es2022 (TS 6.0.3 ไม่มี lib.esnext.d.ts), routes static/dynamic ผ่าน; Playwright 1.66.1 Chromium 161 mobile 390x844 hydration counter 0→2, health API 200, axe WCAG 2.0/2.1/2.2 A/AA 0 violations/17 passes/0 incomplete, console errors 0. ยังเปิด Vercel/Linux build, license files, CI/หน้าจอจริง. **ไม่ resolve 21.**
- 2026-12-23 — Owner OpenCode: EV-020 deletion-ledger restore-filter proof on Neon temp DBs (append-only trigger; permanent-deleted board/capsule filtered out; preserved sealed capsule + shared media kept; soft-deleted memory stays deleted; ledger unchanged); concept only, no production schema/cleanup races/OQ-08 flows; **ไม่ resolve 21.**
- 2026-12-23 — Owner OpenCode: EV-019 FFmpeg newer build check — `ffmpeg-static@5.3.0` GPL-3.0-or-later downloads `ffmpeg.exe` 6.1.1-essentials_build-www.gyan.dev 82,797,568 bytes config `--enable-gpl --enable-version3 --enable-libx264/x265`; synthetic 1280x720 30s H.264/AAC 10,957,198 bytes generated 2,404ms, ffprobe parsed h264/aac/30.000s, poster JPEG 52,777 bytes/118ms; 601s fixture probe detected duration 601; ffprobe installer also GPLv3 binary; BtbN n9.1 LGPL zip exists 178MB (HEAD only, not tested); pnpm audit 0. Need license/build decision + real iPhone/Vercel tests. **ไม่ resolve 21.**
- 2026-12-23 — Owner OpenCode: EV-018 room contract + capacity proof on DO `family-memory-proof-room` (synthetic auth, DO SQLite harness, outside repo; not production/Neons split): 69 checks pass — snapshot/cursor/replay, active-edit exclusive incl. same-user tab, lease expiry/stale save rejected, commandId retry replayed no duplicate + 409 reuse/query 200 own-404 other, reconnect replay 3 events + stale cursor 409 SNAPSHOT_EXPIRED, presence draft stripped/not stored/10-per-sec/leave on close, revoke closes 2 sockets 4403 + other editor continues, validation 400/404; capacity 10 editors+5 viewers+200 objects: 15 WS open 372ms, 10 acquires 56ms/150 deliveries 22ms, 10 saves 67ms/300 deliveries 28ms, every client 30 events seq 1–30. ยังเปิด Hibernation/eviction/quota/usage analytics/Neon split/real auth/30s-500/cleanup Worker. **ไม่ resolve 19/20/21.**
- 2026-12-23 — Owner OpenCode: EV-016 realtime smoke — Worker proof `family-memory-proof-room` + DO `ProofRoom` (SQLite) ผ่าน WebSocket 10 clients (เปิด 548ms, broadcast 10/10 ภายใน 119ms); ยังต้องทดสอบ active-edit/reconnect/revoke/presence/hibernation/row quota และ cleanup Worker proof; **ไม่ resolve 21.**
- 2026-12-23 — Owner OpenCode: backup policy changed to media 1+1 + DB weekly 2 snapshots ([ADR-0045](../../../docs/adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)); QA21 must test media backup copy, DB 2-weekly rotation, restore drill/deletion ledger, capacity margin (~4.5 GB primary media) — **ยังไม่มีผลรัน; ไม่ resolve 21.**

- 2026-12-22 — Owner OpenCode: Desk check เอกสารทางการ → [desk-check-official-2026-12-22.md](../../../docs/desk-check-official-2026-12-22.md): ข้อจำกัด Vercel Hobby function body 4.5 MB/300s → upload ต้องตรงไป R2/export stream; Schedules beta private function target/jitter; DO Free 100k req/day/13k GB-s/day/5k reads/100k writes/5GB; R2 Free 10 GB-month; Neon Free DB 1GB/egress 5GB/no automated backup schedule. ใช้เตรียม PROOF-01/03–07; **ไม่ใช่ผลทดสอบ/บัญชีจริง; QA21 ยังเปิด.**

- 2026-12-22 — Owner OpenCode: ร่าง [phase0-proof-plan-draft.md](../../../docs/phase0-proof-plan-draft.md) — PROOF-01–07 (OQ-13 auth compatibility, dependency/license/Windows, OQ-11 free-tier/capacity, OQ-12 backup/restore, media pipeline, realtime 10 editors/DO, jobs/DB/CI) + evidence log template; เป็นแผน/เกณฑ์ผ่าน **ยังไม่มี install/บัญชี/MCP/ผลทดสอบ; QA21 ยังเปิด.**

- 2026-12-22 — Owner OpenCode: ผู้ใช้ sign-off D1–D4/RF-01–10/D5a–e/Theme A (ADR-0036–0040) — QA21 รับต่อ: Thai search/NFC (D5d), audit tiers (D3), privacy flow scenarios (D2), session/CSRF/rate-limit baseline/provisional, multi-client/free-tier/restore proofs; **ยังไม่มีผลรัน; ไม่ resolve 21.**

- 2026-12-22 — Owner OpenCode: รอบ techstack/library/coding conventions/scaffold บันทึกผลแล้ว → [ADR-0035](../../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md)/[tech-stack](../../../docs/tech-stack.md)/[coding-conventions](../../../docs/coding-conventions.md): Vitest + Playwright + `@axe-core/playwright` + GitHub Actions + ESLint/Prettier + Neon branch (5B) + Cloudflare R2/DO + Sharp/FFmpeg. Sync [test-plan-draft.md](../../../docs/test-plan-draft.md)/trace/task drafts; ยังไม่มี implementation/config/ผลรัน/perf tools/device lab ที่ freeze; ไม่ resolve 21.

- 2026-12-22 — Owner OpenCode: ร่าง [test-plan-draft.md](../../../docs/test-plan-draft.md) (test layers, fixtures/env/browser matrix, a11y/perf เป้าหมาย, CI gates, DoD/evidence) + [ux-flows-draft.md](../../../docs/ux-flows-draft.md) + [architecture-data-model-draft.md](../../../docs/architecture-data-model-draft.md) + [implementation-tasks-draft.md](../../../docs/implementation-tasks-draft.md) + [fr-ac-task-test-trace-draft.md](../../../docs/fr-ac-task-test-trace-draft.md); เพิ่มเติม: architecture RecoveryCode/AuthThrottleCounter + UX admin/account/quota/export/audit flows; ทั้งหมด Planned/ยังไม่มี runtime test และยังไม่ผูก tool/library.

- 2026-12-20 — Ticket 15 ปิดรอบปรับ Memories: ใช้ stories/ADR-0024 และ MM-01–18 พร้อม ST-01–20 trace ที่แยกอัลบั้ม/ภาพเป็นฉาก. เพิ่มการตรวจหมวด/ธีม/default, เปลี่ยนผู้ชม/source consent/ลิงก์เก่า, Like ของผู้หมดสิทธิ์ซ่อนชื่อ-ไม่นับจนกลับมามีสิทธิ์, คลังดูผลแต่ Like/unlike ไม่ได้, unpublish/delete ซ่อนและกดไม่ได้, restore เป็นร่าง/คงคลัง/publish ใหม่คำนวณสิทธิ์. ต้องพิสูจน์ retry/race/revoke/counts-list-cache/multi-client/device/a11y จริง. ทั้งหมดยัง Planned ไม่ใช่ผลทดสอบ; no-caption/transcript exception เดิมไม่ใช้เป็นหลักฐานผ่านเป้า accessibility เต็ม.

- 2026-12-20 — รับ 15 resolved และ [ST-01–20](../../../docs/stories.md) ที่ยัง Planned: สิทธิ์ Creator/Owner/publication/draft conflict/media/Player/lifecycle. User ปฏิเสธซับ/บทถอดเสียง Story ไม่กรอกเอง/ไม่อัตโนมัติ/ไม่บังคับ publish; trace ข้อยกเว้นจาก baseline caption/transcript และอย่าเพิ่มกลับหรืออ้างเป้า accessibility เต็มผ่าน. Alt/labels/focus/keyboard/reduced motion/contrast/readability/targets และ browser/device/media failure ยังต้องออกแบบ/ตรวจจริง ไม่มี runtime/a11y evidence จากการปิด ticket 15.

- 2026-12-20 — Ticket 14 resolved ด้านพฤติกรรม/logical architecture; [MBT-25–29](../../../docs/board-acceptance.md)/ADR-0019/0020 เป็นแผน ไม่ใช่ผลจริง. รับ one-gesture/one-edit Undo, ส่วนกลางยืนยัน saved, สองคนและ User เดียวหลายหน้าแย่งชิ้น, stale edit หลัง reconnect, saved-but-ack-lost retry, archive/delete/revoke ชน save และ draft cleanup/access. 19/20 ต้องให้ exact contract/ค่า expiry/retention; QA เก็บ multi-client/device/perf/a11y evidence ก่อน gate ที่เกี่ยวข้อง ไม่ใช้ 15 prototype tests แทนและไม่ resolve QA ตาม 14.

- 2026-12-20 — Input 14: เพิ่ม expected policy ใน MBT-25–27 ครอบคลุม undo coverage/skip/redo, draft ≤24 ชั่วโมงในเครื่อง/บัญชีเดิม, refresh คืนร่างได้แต่ไม่คืน undo history, logout/เปลี่ยนบัญชี/เสียสิทธิ์ห้ามคืนร่าง และ User เดียวหลายหน้าไม่ bypass busy/history ไม่ปน. [Contract draft](../../../docs/board-realtime-contract-draft.md) ยังเป็นข้อเสนอ; ยังไม่มี implementation/multi-client/expiry evidence และไม่เปลี่ยน Status/Blocked by ของ QA.

- 2026-12-19 — รับแผน [MBT-01–29](../../../docs/board-acceptance.md) จากความคืบหน้า ticket 13; ทุกแถวยัง Planned ไม่ใช่ผล tests ผ่าน. ใช้ [boards](../../../docs/boards.md)/ADR-0018 แทน Owner จัดได้เฉพาะแผ่นหรือ Viewer ดูอย่างเดียว. Mobile เน้นลากวัตถุ/ลากมุม/หมุน ไม่บังคับแถบทิศทางหลัก แต่ยังต้องออกแบบ/ตรวจ keyboard/screen reader/gesture alternatives. 15 tests HTML mock เป็นผลรุ่นก่อน ไม่ใช้แทน contract/device/multi-client/a11y/perf ของระบบจริง. ไม่เปลี่ยน Status/Blocked by.

- 2026-12-19 — รับ [tree-layout แผน TR-01–18](../../../docs/tree-layout.md) จาก ticket 12 พร้อมเป้า 100/300/1,000 คน/10 รุ่น, multi-path/fallback/list/PDF/permission/conflict และ a11y. ทุกแถวยังไม่รัน; รับช่วง device/network/sample methodology, FR/AC mapping และหลักฐานก่อน release ไม่ใช้ prototype test report หรือการปิด ticket เอกสารเป็นผล benchmark ผ่าน.

- 2026-12-21 — Capsule 18 ปิดรอบโมเดลแล้ว ใช้ CAP-01–34/TC-AC trace ใน time-capsule และ ADR-0027/0028/0029. ทั้งหมดยัง Planned ต้องรัน role/recipient/time boundaries, cancel/restore stale jobs, last-valid sealed edits, per-account open/notifications/cross-device/revoke, self-recipient preview, metadata/body separation, source Media/cache/partial-load และ device/a11y จริง. ไม่มีผลทดสอบจากเอกสารนี้หรือ mock UI และต้องกำหนด limits/performance matrix ก่อนใช้งาน.

- 2026-12-21 — ADR-0031 ยืนยันquotaUser/FamilyรวมDraftและMemoriesผสม20รูป+2คลิปคลิปละ10นาที ลบทั้งBoard/Memories/Capsuleถามยืนยันถาวรไม่มีtrash/restore. MBT-22/MM-17–18/ST-13/CAP-22/25/26/29ถูกแก้แทนrestorecasesเดิม และQT-01–07Planned. ต้องตรวจcancel-confirm/failure/retry/quota-release/immutableactor/no resurrect/retainedsharedMedia/cleanupbytesจริง/ลดค่าและoverrideหลังปิดคำตอบ. ObjectUndoบนBoardไม่ถูกตัด. Mockเก่าที่กู้30วันไม่ใช่acceptanceล่าสุด ไม่มีruntimeevidenceรอบนี้.

- 2026-12-21 — QT-08/09เพิ่มตามquota23: เปลี่ยนเฉพาะจำนวนต่อUser/Family/ฟีเจอร์ ไม่เปลี่ยนสื่อหรือrole/เนื้อหา; ลดเพดานแล้วไม่มีretroactive deletion ยังแก้รายการเดิมตามสิทธิ์แต่สร้างใหม่ไม่ได้จนusage+1ไม่เกินเพดาน. ทดสอบDraftไม่ใช้slotซ้ำและparallelcreate/delete/overrideหลังปิดworkflow/bytes. QT-01–09Plannedยังไม่รันจริง ไม่ใช่free-storage-fit evidence.

- 2026-12-21 — Quota requestQT-12–14ยืนยันcancel/rejectแล้วส่งใหม่/ไม่autoexpire, manualquota meets requested closes fulfilled withoutregrant, partialmanualยังpending vs partialapprovalclosed, concurrent approve-cancel-adjust/retryได้ผลไม่บวกซ้อน/ไม่ย้อนclosed. ยึดrole/scope/ค่าล่าสุดและแสดงผลจริง QT-01–14ทั้งหมดPlanned ไม่มีruntimeevidence; คำขอไม่หมดอายุไม่ใช่การเลือกรักษาaudit/dataถาวร.

- 2026-12-21 — Quota23ยืนยันCapsule20รูป+2คลิป/คลิปละ10นาทีและBoardไม่กำหนดจำนวนรูป/วัตถุทั้งหมด ต้องทดสอบBoardภาพเกิน20/objectsเกิน200ไม่ถูกปฏิเสธจากcountcapที่ผู้ใช้ไม่ได้เลือก แต่ยังตรวจสิทธิ์/ชนิด/bytes/พื้นที่ที่ยังต้องปิด. QA200objectเป็นชุดวัดเดิมไม่ใช่productcap ต้องกำหนดlarger-workload/device/loading/memory/performance evidenceก่อนใช้งานจริง ไม่อ้างว่าทุกจำนวนทำงานลื่น. QT-15/16และCAP-01ฉบับใหม่Planned ไม่ใช้ผลmockเก่าแทน.

- 2026-12-21 — QT-17–19เพิ่มพื้นที่ไฟล์เต็ม: uploadใหม่ถูกปฏิเสธด้วยเหตุที่ถูกประเภท แต่การดู/ย้าย/แก้ข้อความ/ลบยังใช้สิทธิ์และสถานะเดิมไม่bypass. Adminstorageoverviewไม่เปิดไฟล์private/capsulebeforetimeจากบทบาท; deletedobjectcountคืนได้แต่bytescleanupค้างไม่แสดงfreeก่อนจริง; reuse/source/derivedbudgetต้องตรวจ. ทั้งQT-01–19Plannedไม่ใช่ผลทดสอบหรือความจุฟรีที่ผ่าน.

- 2026-12-21 — QT-20–22เพิ่มFamily sharedstorageไม่แบ่งGBคน แยกจากcountperUser; FOไม่มีSAแก้GBไม่ได้ SAอยู่ภายใต้Family/systembudgetและไม่มีbodypermissionเพิ่ม. ต้องตรวจcross-Familybudget/count-routeสลับเป็นstorage-adjust/roleเปลี่ยนและparallelupload/reservationหลังค่าจริงปิด. QT-01–22Planned ไม่ใช่runtime/ความจุฟรีที่ผ่าน.

- 2026-12-21 — QT-23–25/MED-01–04เพิ่มwebprimaryภาพ/no permanentrawduplicate/localfile unchanged/download-exportฉบับเว็บ/reusecropไม่เปลี่ยนsourceจุดอื่น/failedprocessingไม่readyหรือrawfallback และbytesinput-derived-cleanupจริง. Videoไม่ผ่านข้อจำกัดต้องแจ้งเหตุไม่auto large-convert/trim. ขอบยาว2048px/2MBภาพและ100MBคลิปยังเป็นข้อเสนอไม่ใช่approvedbenchmark, formats/ภาพมือถือจริง/คุณภาพและcrop-freeต้องตรวจหลังเลือกเครื่องมือ. ทั้งหมดPlannedไม่มีruntimeevidence.

- 2026-12-21 — ผู้ใช้ยืนยันขนาดตาม ADR-0032/media: รูปไฟล์หลักขอบยาว≤2048px และ≤2MB รักษาสัดส่วนไม่crop/upscale; วิดีโอ≤100MB และ≤10นาทีต่อคลิปต้องผ่านทั้งคู่รวมชนิดไฟล์ที่รองรับ ไม่autoแปลงใหญ่เพื่อผ่าน. QT-26/MED-05–06เพิ่มแผนตรวจขอบเขตและการแจ้งเหตุ; ยังไม่มีผลruntime/คุณภาพ/free-tier fit. Inputภาพ20MBและรับเฉพาะภาพนิ่งไม่รับanimated/RAWยังเป็นคำถามไม่อนุมัติ; format/quality/decoded bounds/library/GBรวมยังไม่ปิด. อ่าน HANDOFF/STATUS ก่อนต่อ ticket23.

- 2026-12-21 — Ticket23ยืนยันภาพinput≤20MBและภาพนิ่งเท่านั้น ไม่รับanimated/camera RAW แจ้งเหตุไม่ตัดframeเงียบ แยกinput20MBจากmain≤2048px/2MB. เพิ่มMED-07–08Planned; ตรวจbytes/typeจริงไม่เชื่อextensionอย่างเดียว ส่วนsupported formats/decoded bounds/output quality/GBรวม/libraryยังต้องปิด ไม่ใช่ผลruntime/free-tier fit.

- 2026-12-21 — ADR-0033/ticket23ยืนยันคลังกรองสิทธิ์ปัจจุบันและreuseผ่านsource/target/audience/consent/status/Capsuletime ไม่เพิ่มผู้ชมอัตโนมัติ เช่น group-only→Family Boardปฏิเสธ. MED-09–11Plannedตรวจpicker/read/thumbnailและถอนสิทธิ์ระหว่างเลือก-บันทึก ไม่เชื่อcachedclient/ไม่copyเพื่อเลี่ยง. Source ownership/default audience/revocation UXยังเปิด ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaเพิ่มเติม: source metadataแก้ได้ผู้เพิ่มไฟล์+FOที่เห็นไฟล์ตามสิทธิ์ปัจจุบัน; reuseไม่ให้source-edit. แทนรูปBoard/Memoriesเฉพาะreferenceที่เลือก ต้องผ่านสิทธิ์แก้จุดนั้นและsourceใหม่ ไม่แก้ทุกreference/ไม่ลบไฟล์เก่าที่ยังใช้. MED-12–14Plannedรวมfailed/unready replacementคงvalidเดิม; ไม่ข้ามกฎCapsule/Profile/default audienceหรือfreezecontract.

- 2026-12-21 — ADR-0033/mediaยืนยันuploadใหม่รับaudience/statusพื้นที่ต้นทาง ร่างไม่เปิดผ่านคลัง; hidden/revoked fileแสดงplaceholderคงlayout/ข้อความอื่น ไม่แสดงthumbnail/metadataแก่ผู้ไม่มีสิทธิ์. ถ้าtargetทั้งรายการเข้าไม่ได้ต้องซ่อนทั้งรายการ ไม่คืนcount/bytesจากplaceholder. MED-15–17Planned; ตรวจread/preview/cache/current authorizationและpublish/seal readinessเดิม. Profile source/เปลี่ยนaudience/retention/กลับมามีสิทธิ์ยังเปิด ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034ยืนยันProfile sourceทั้งFamilyหรือuploadใหม่ระบุFamily ไม่ขยายไฟล์กลุ่ม/ก่อนเวลาCapsule. Profileเปลี่ยนตามOwner/Custodian/Helperไม่ใช่FOจากroleอย่างเดียว. Life BookรวมProfile+Memoriesที่แท็กMemberอัตโนมัติ กรองsource rights/statusไม่ทำหนังสือ/บทแก้แยก; LB-01–06/MED-18–19Planned. Query/preview/cache/tag updatesต้องไม่เปิดชื่อ/Like/ภาพรายการที่ไม่มีสิทธิ์. Ordering/คลังยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034/Life BookยืนยันEvent Dateล่าสุดก่อน ไม่เดาวัน/เดือน/ใช้uploadแทน unknownแยกท้าย; published+archivedแสดงตามสิทธิ์readonly ร่าง/unpublish/ลบซ่อนจากผู้ชมทั่วไป ไม่แทนvalidpublishedด้วยeditdraft. LB-07–10Planned; query/page/cacheต้องคงsource rights/status และระบุprecision comparison/tie-breakerโดยไม่แสดงวันสมมติ. สิทธิ์ถอดแท็กตนยังเป็นคำถาม ไม่freezeAPI/อ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034เพิ่มเติม self-untag: linkedProfileOwner active+Family/current viewและไม่archived ถอดเฉพาะMembertagตนได้ ไม่เพิ่มcontent-edit/view/ผู้ช่วยรับสิทธิ์แทน. LB-11–13PlannedตรวจforgedMemberId/ผู้อื่น/archive/permissionเปลี่ยนและLifeBookอ้างอิงtagปัจจุบัน ไม่ลบcontent/Like/ไฟล์/คืนquota. Retag/old draft restore tagยังรอผู้ใช้ ไม่freezecontractหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034/member-tagsยืนยันหลังอธิบายscope: self-untagบล็อกretagเฉพาะMemories–Memberเดิมจนเจ้าตัวยินยอมใหม่ creator/FO/ร่างเก่า/publish/retry/concurrencyไม่ข้าม. LB-14–16Plannedจำกัดscopeไม่blockFamily/global/Boardtagหรือเพิ่มview. flowยินยอมใหม่/ผู้ทำต่อไม่ได้ยังเปิด ไม่ให้roleยินยอมแทน/ใช้clientclaim. ไม่freezecontractหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0034/member-tagsยืนยันเจ้าตัวกดอนุญาตแท็กกลับเอง view/Family/notarchivedผ่าน creator/FOที่ยังมีสิทธิ์จึงเพิ่มใหม่ ไม่auto-add/old draft replay/adminproxy. LB-17–19Planned: forgedactor/Member/target, permissionเปลี่ยน, retagหลังallow, self-untagใหม่ห้ามoldconsent/requestข้าม. ธุรกรรม/revision/idempotencyยังต้องปิด ไม่เลือกprotocolหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันsource metadataชนกันต้องเตือน+latest+คงinputให้ทบทวนก่อนส่งใหม่ ไม่silentoverwrite. MED-20–21Plannedตรวจstale submission/แก้ต่อระหว่างreview/view-edit revoked/FOไม่forceoverwrite; clientไม่ได้เลือกชนะด้วยrole. Revision/atomic write/field comparison/idempotencyยังส่งcontract ไม่ยกBoardUndoหรือเลือกlibrary/runtimeผ่านจากข้อนี้.

- 2026-12-21 — ADR-0033/mediaยืนยันnewuploadผ่านBoard/Memories/Profile/Capsule contextเท่านั้น คลังไม่มีstandaloneupload. MED-22–23Plannedตรวจcontextปลอม/ข้ามFamily/module rights/type/status/quota+storage/readiness, source metadata rightไม่ใช่target edit/upload. Stagingยังต้องมีcontext/cleanup/accountbytes ไม่กลายpublicเมื่อcancel/fail. Duplicate-warningยังรอผู้ใช้ ไม่freezeAPI/เลือกproviderหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันduplicate warningเฉพาะไฟล์เดิมที่มีview+reuseในtarget ให้use existing/upload new ไม่auto mergeownership/metadataหรือเผยhidden/cross-Family/ก่อนเวลาCapsule. MED-24–26Plannedตรวจrightsเปลี่ยนหลังwarning/target limits+new-derived bytes/normalupload checks. วิธีตรวจ/physical deduplicationและfeasibilityยังต้องปิด ไม่freezecontract/providerหรืออ้างruntimeผ่าน.

- 2026-12-21 — Pilotประมาณ30บัญชีทั้งหมด/12คนคาดใช้งานจริง ไม่ใช่12concurrentและไม่เปลี่ยน10editors/board. ดูdocs/storage-planning.md: conditional1membershipต่อคน/เต็มquota scenariosสำหรับlimited modules ไม่ใช่forecastหรือ1Familyยืนยัน. Familyใหญ่/การกระจายบัญชี/growth/volumesยังรอ ไม่ใช้12ลดเก็บข้อมูล/Inactiveส่วนที่เหลือหรืออ้างfree-tier fit. Boardphotos/derived/staging/backupยังไม่รวมตัวเลขmodule scenarios ต้องประเมินจริงก่อนเลือกงบ.

- 2026-12-21 — Pilotยืนยันเริ่มต้น1Familyใหญ่/อาจ3Family Groupsภายใน ไม่ใช่3tenant/storage pools. ใช้30บัญชี/12คนคาดใช้งานจริงเดิม ไม่เปลี่ยน10editors/board. Storage scenariosใช้Familyเดียวแล้ว แต่เต็มquota/ทุกไฟล์เต็มsizeยังเป็นสมมติฐาน; ไม่คูณกลุ่ม3เท่า/แบ่งคนเท่ากันหรือhardcap. กฎmulti-Family/grantsอนาคตยังคง ไม่แทนscopeปัจจุบัน; ปริมาณไฟล์/viewers/growthยังรอ ไม่อ้างfree-tier fit.

- 2026-12-21 — ผู้ใช้ไม่ทราบจำนวนรูป/วิดีโอเริ่มต้นและให้เดินdocsต่อ ต้องเก็บunknownไม่ใช้0/เต็มquotaแทนforecastหรือยืนยันfit. อ่านmedia-life-book-review.mdเพื่อแยกproduct gapsกับcontract/measurement; ใช้storage scenariosสำหรับตรวจข้อจำกัดไม่ใช่พื้นที่ที่เลือก ยังไม่กำหนดprovider/library/GBหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันไม่มีsource audience editจากคลัง; targetเปลี่ยนผู้ชมตามflowเดิมตรวจsource rights/consent/readinessก่อนpublish ไม่ผ่านคงvalidpublished+แจ้งเหตุ ไม่auto-widen/editdraft leak. MED-27–28Planned UI/direct request/role+metadataeditไม่ข้าม; ไม่เพิ่มprivate/groupให้Boardหรือเปลี่ยนCapsuleguards. สิทธิ์ซ่อน/ลบsourceกระทบหลายrefsยังเป็นข้อเสนอ ไม่freezecontractหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันuploader/FOที่เห็นsource+scopeตรงซ่อนหลังยืนยันผลทุกrefs. MED-29–31Planned currentrights/confirmation/ref metadata noleak/main+derived+cached links/reuse deny; targetที่ยังเห็นใช้placeholder ไม่ลบrefs/bytes/countหรือให้Capsulebody access. Hideกับobject-removeแยก; unhide/consenthold/source deleteยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันunhideทั่วไปโดยuploader/FOที่ผ่านmanage+current audience/scope confirmได้ consentถอน/คำขอข้อมูลค้างต้องตรวจ+ความยินยอมจำเป็นก่อน ไม่roleoverride. MED-32–34Planned reasonsซ้อนกัน/currentrightsrace/refremoved/cleanup/no draftpublish/archivewritable/Capsuletimebypass. No directsource deleteยังเป็นข้อเสนอ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันคลังไม่มีdirect source-delete useraction ลบที่targetตามสิทธิ์แล้วorphan cleanupตามretentionเดิม. MED-35–36Plannedรวมcurrent refsทุกสถานะ/draft/archive/unpublish/hidden/Capsule+new refsระหว่างcleanup/count-vs-bytes/no permanentrestorevia backup. No orphan-delete cadence/retention/providerเลือกจากข้อนี้ และไม่ให้sourceownershipลบtargetคนอื่น. วันที่ไฟล์แยกMemoriesEventDateยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันsource dateต่างMemoriesEventDate/uploadtime แก้sourceไม่synceventdates/LifeBookorder; reuseหนึ่งไฟล์หลายเรื่องวันแต่ละเรื่องแยก แก้EventDateไม่แก้source/เรื่องอื่น. MED-37–38/LB-20Plannedตรวจside effects/permissions/precisionไม่เติมวันเงียบ. Optionalsourcefields/sourceformat/importยังเปิด ไม่freezefield names/libraryหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันชื่อ/วันที่/แท็กsourceoptionalเติมทีหลังตามสิทธิ์ ไม่บังคับก่อนupload/reuseแต่ไม่ยกเว้นconsent/AI declarationตามเงื่อนไขเดิม/system fields/file validation/readiness/requiredtarget. MED-39–40Planned blank metadata/fallback noleak/ไม่มีtag-dateguess/source rights+conflict. Input form/nullability/metadata import/มือถือformatsต้องปิดต่อ ไม่freezeAPI/libraryหรืออ้างruntimeผ่าน.

- 2026-12-21 — ผู้ใช้มีทั้งiPhone/Androidยืนยันแล้ว อ่านresearch/23-mobile-media-input.md(Apple/MDN)หลังresearch04เดิม. MED-41–42Plannedจริงpicker-returned format/cancel/cross-device/container-codec-vs-extension/no rawfallbackภายใต้caps/rightsเดิม ไม่รับรองHEIF/HEVCหรือaccepted listจากOS alone. PP-01–02current requirementsแก้book chapter UIเก่าให้ตรงADR-0034LifeBookderivedviewแล้ว; paging/a11yส่งQAไม่เพิ่มบท. HEIFphoto goalยังรอผู้ใช้ ไม่เลือกlibrary/providerหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0032/mediaยืนยันเป้ารับภาพนิ่งHEIF/HEICแล้วแปลงwebmainเพื่อiPhone/Android ภายใต้input20MB/main2048px2MB/สัดส่วน/ไม่rawซ้ำเดิม MED-43–44Planned. ต้องพิสูจน์decode/resource/orientation/quality/cross-device/privacy/readiness ไม่rawfallback/ทับvalid/auto HEVCvideo. Goalไม่ใช่ผลfree fit/libraryหรือaccepted formatsอื่นที่เลือก หากทำไม่ได้ต้องยกข้อจำกัดก่อนลดscope/paidservice. InputlistJPEG/PNG/WebPยังรอผู้ใช้.

- 2026-12-21 — ADR-0032/mediaยืนยันinputภาพนิ่งJPEG/JPG/PNG/WebP/HEIF-HEICเท่านั้น ชนิดอื่น/RAW/animatedปฏิเสธ ไม่ตัดframeเงียบ. MED-45–46Plannedจริงtype/PNGanimation/WebPanimation/ปลอมextension/caps/readiness/validเดิม. Outputformat/library/variantsและงบยังต้องพิสูจน์; videoMP4H264AACยังเป็นข้อเสนอ ไม่ใช้ภาพlistอนุมัติvideo formats/runtimeผ่าน.

- 2026-12-21 — ADR-0032/mediaยืนยันvideo inputMP4/H264/AACถ้ามีเสียง/ไม่มีเสียงได้ size100MB+duration10นาทีพร้อมtarget limits/rights/consent/readiness. MED-47–48Plannedcodec/container actual+profile/playback/corrupt/MOV/HEVC/ปลอมextensionไม่auto-convert/trim/rename ไม่ทับvalid. ผู้ใช้รับทราบiPhoneบางคลิปต้องเตรียมcompatibleก่อน; outputรูปJPEG/PNGยังเป็นข้อเสนอ ไม่เลือกlibrary/providerหรืออ้างruntime/free fitผ่าน.

### 2026-12-21 — รับช่วง Media/Life Book23 ปิดโมเดลแล้ว

รับMED-01–50/LB-01–20/QT-01–26ซึ่งยังPlanned พร้อมsource/target lifecycle/concurrency/สิทธิ์/HEIF→JPEG-PNG/alpha/orientation/codec/playback/resourceและมือถือทั้งสองฝั่ง ไม่อ้างผ่านจากเอกสาร. อ่าน [ผลทบทวนและtrace](../media-life-book-review.md). ยังไม่claimงานนี้หรือเริ่มcode/library; ต้องผ่านรอบคุยก่อนimplementationตามผู้ใช้.

### 2026-12-21 — รับODเว็บที่ปิดข้อกำหนดแล้ว

17resolvedเฉพาะพฤติกรรมเว็บ [review/trace/งานรับช่วง](../on-this-day-review.md). OTD-01–13Planned ไม่มีruntime evidence. รับงานตามreviewโดยไม่สร้างLINE job/เพิ่มscopeหรือถือว่าผ่านPhase0. API19claimedต่อแล้ว งานนี้ยังopen.

### 2026-12-22 — ร่างกรณีตรวจรับAPIกลาง

[API-C-01–12](../../../docs/api-contract.md) เป็นแผนของdraft19 ยังไม่มีruntime results และยังไม่แทนacceptanceแต่ละโมดูล. รับcross-scope/projection/current rights/revision/retry/atomicquota+grant+refs/byte-count separation/cache+replay/lifecycle tests; เพิ่มข้อมูลทดสอบหลังaction contractและUX403/404ได้คำตอบ.

### 2026-12-22 — UX 403/404 ยืนยันแล้วสำหรับตรวจรับ

ผู้ใช้ยืนยันหลัง login: 404/อ่านไม่ได้→“ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”โดยไม่เผยชื่อ/รูป/preview/การมีอยู่; 403/อ่านได้แต่แก้ไม่ได้→“ไม่มีสิทธิ์แก้ไข”; หน้า login/activation/คำเชิญคง generic. [API-C-01](../../../docs/api-contract.md) และ [action map](../../../docs/api-action-map.md) มี trace; ยัง Planned ไม่มี runtime test.

### 2026-12-22 — คำเชิญ User เดิม, explicit deny และรายละเอียดต่อ action

ผู้ใช้ยืนยัน: Owner เชิญ User เดิมด้วย username ตรงตัว ไม่มี directory/search/partial match ข้าม Family และตอบ generic เมื่อไม่พบ/Inactive/ไม่มีสิทธิ์; ผู้รับใช้บัญชีเดิมไม่ตั้ง/รีเซ็ตรหัส. explicit deny ใช้เฉพาะ adjustable capability เหนือ grant ไม่ตัดสิทธิ์พื้นฐาน (ดูโปรไฟล์/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเอง) และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety. เพิ่ม scenarios ที่ต้องทดสอบ: enumeration/brute-force username invite, invite wrong/inactive/already-member, concurrent accept, deny baseline ต้องไม่ถูกตัด, deny adjustable ต้องชนะ role grant, ถอน deny/role มีผลทันที API/realtime, per-action unknown-result/replay/quota-storage separation ตาม [api-action-contract](../../../docs/api-action-contract.md); ยัง Planned ไม่มี runtime test.

### 2026-12-22 — ผู้มีอำนาจ deny และ URL/export revocation สำหรับตรวจรับ

- **Explicit deny authority:** ทดสอบว่า FO ตั้ง/ถอน deny ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role); FO ไม่สามารถตั้ง/ถอน deny บน Family Owner หรือ capability ระดับ FO/platform; SA ทำได้ตาม scope; คง last-owner/last-SA safeguards; deny ไม่ตัด baseline/ไม่ข้าม privacy/time/ownership/consent/quota.
- **URL/export (OQ-07):** ทดสอบ media/preview/thumbnail URL ที่ออกแล้วยังใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent, ไม่สามารถขอลิงก์ใหม่ได้; export download ตรวจสิทธิ์ปัจจุบันทุกครั้งและถูกตัดทันทีเมื่อสิทธิ์/เงื่อนไขไม่ผ่าน (ไม่ใช่ bearer link อยู่ได้ 7 วัน), ลิงก์/files หมดอายุ 7 วัน, ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้; cache/log redaction. ทั้งหมด Planned ไม่มี runtime test.

### 2026-12-22 — Sign-off sheet + media/export/Capsule field alignment สำหรับตรวจรับ

[api-signoff-sheet.md](../api-signoff-sheet.md) รวมรายการลงนาม D1–D4, RF-01–10, technical sign-off (URL/export/idempotency/routing/paging/CSRF/realtime/search/date/units/OQ-13), Ops/QA evidence และ decision log template; link จาก freeze checklist/brief/README/ticket 19/STATUS. Enum/parameter register sync: Media.purpose context mapping RF-01/02 + duplicateChoice, Export tree_pdf/download RF-03, tree PDF retention/limits. ไม่มี product decision/ไม่ freeze/ไม่มี runtime test.

### 2026-12-22 — Route freeze inventory (RF-01–10) สำหรับตรวจรับ

[api-route-freeze-inventory.md](../../../docs/api-route-freeze-inventory.md) ระบุ route ที่ยังต้อง freeze: RF-01/02 media upload intake+lifecycle concrete/flat paths, RF-03 export/tree PDF download method+route (ทุก download ตรวจสิทธิ์), RF-04 blind restore per-type routes (Member/Relationship; ไม่มี wildcard), RF-05 Capsule content/preview/opened routes, RF-06 single-purpose PATCH exceptions, RF-07 DELETE body/header revision policy, RF-08 notifications/OD/tree routes, RF-09 privacy routes, RF-10 internal jobs/no public API; completion checklist + ROUTE-01–06. ทั้งหมด Planned/no route freeze; sync concrete paths RF-01–05 เข้า Modules/action map แล้ว (media upload flat lifecycle/Capsule preview/content/opened/blind restore Member/Relationship) แต่ยังไม่ freeze.

### 2026-12-22 — Privacy/consent request flow draft สำหรับตรวจรับ

[api-privacy-request-flow.md](../../../docs/api-privacy-request-flow.md) มี PRIV-01–10 Planned: User/Member-no-User/contact intake (ไม่มี public API), state machine/requestRevision/audit transitions, mapping ไป action เดิม (User/Family export, profile/member edit, permanent delete/soft delete 30 วัน, hide/unhide consent hold, consent withdrawal), projection ผู้ขอ/Ops/SA, SLA 7 วันทำการ, race/rate; ยังไม่ freeze owner/state/SLA pause/route/retention/ผู้ดำเนินการ; ไม่มี runtime test.

### 2026-12-22 — Freeze decision brief (D1–D6) สำหรับขอความยืนยัน

[api-freeze-decisions-brief.md](../api-freeze-decisions-brief.md) รวบทางเลือก/ข้อดีข้อเสีย/คำถามแยกเจ้าของ: D1 OQ-08 owner cancel หลังลบ Family (A1 owner-only draft/A2 read-only/A3 purge), D2 privacy/consent request flow + state machine, D3 audit tiers 1–3 + denied/failed, D4 guard audit CAP-OV-13/14 sign-off, D5 technical choices/mechanism (URL/export/idempotency/routing/rate/realtime/OQ-11–13), D6 Ops/QA proof list. เป็นข้อเสนอเท่านั้น ยังไม่ freeze; freeze checklist §4 link brief. ไม่มี runtime test.

### 2026-12-22 — Audit catalog review + decisions-by-owner checklist

[api-audit-events-draft.md](../../../docs/api-audit-events-draft.md) แยก event ที่ ADR-0006/0007 บังคับ vs ข้อเสนอเพิ่ม (profile access, member/relationship, capsule lifecycle, quota, media/consent, export download/deny, denied/failed), ระบุ `allowlist_change` ไม่มี surface รุ่นแรก; [api-freeze-checklist.md](../api-freeze-checklist.md) §4 รวบ decisions ที่ต้องยืนยันแยกเจ้าของ (ผู้ใช้/Ops20/QA21/library) รวม OQ-08 cancel draft, privacy flow, audit expansion, guard audit CAP-OV-13/14, OQ-04/11/12 proofs, technical values/mechanism, library/scaffold. ทั้งหมดยัง Planned/no freeze.

### 2026-12-22 — Audit event catalog ร่าง + export/audit consistency สำหรับตรวจรับ

[api-audit-events-draft.md](../../../docs/api-audit-events-draft.md) รวบข้อเสนอ audit event/fields/outcome ตาม ADR-0006/0007 (account/family/access/content/Capsule/quota/media/export/privacy/restore) + กติกา no body/secret/signed URL, FO เห็นเฉพาะ Family ตน/SA ทั้งหมด, retention 1 ปี, immutable, system job actor; scenarios ที่เกี่ยวข้อง API-C-10, FIELD-06, CAP-OV-10, URL-EXP-09, CLEAN-10/11 (Planned). Export/audit consistency: User export = ข้อมูลบัญชี/โปรไฟล์ + เนื้อหาที่ผู้ขอสร้างตาม ADR-0007; Family export ตามสิทธิ์ FO/SA; capability audit มี `action: "capability_override"`; scenario refs 75 รายการใน trace matrix unresolved 0; MB-01–08 owner = requirements.md. ไม่มี runtime test.

### 2026-12-22 — Realtime logical API surface + OD/Export/Audit enum audit สำหรับตรวจรับ

[board-realtime-contract-draft.md](../../../docs/board-realtime-contract-draft.md) เพิ่มข้อเสนอ logical API surface: snapshot/handshake+sequence ไม่มีช่วงว่าง, event envelope/replay/`SNAPSHOT_EXPIRED`, commandId/unknown-result lookup, active edit session lease/expiry, presence ไม่มี draft/ไม่ persist, reconnect/revocation, error/idempotency; พร้อม REALTIME-01–06 Planned (handshake/reconnect, two clients/same user multi-tab, unknown result retry, archive-delete-revoke race, presence/draft, 10 editors/200 objects). Transport/token/lease/TTL/provider ยังไม่ freeze. Enum audit รอบ 3 เติม OD/Export/Audit fields (`OnThisDayDismissal/Round`, `Export`, `AuditEvent.action` ตัวอย่าง, `CapabilityOverrideAudit`) และปรับ open-work table ของ api-contract. ไม่มี runtime test.

### 2026-12-22 — Action-group trace map + enum consistency audit สำหรับตรวจรับ

[api-trace-matrix.md](../../../docs/api-trace-matrix.md) §2.1 เพิ่มตาราง action group A/B/C/D/E/F/G/H/I/J/cross-cutting → contract scenario IDs (API-C/FIELD/PARAM/ROUTE/JOB/URL-EXP/CLEAN/CAP-RS/CAP-OV) + module acceptance (TR/MBT/MM/ST/MED/OTD/CAP/LB/QT) โดยทุก ID เป็น Planned; §4 มี scenario index. Enum register ถูกตรวจกับ boards/stories/ADR-0002/0003/0004/0009/0012/0015/0024 แล้วความหมายที่อ้างว่ายืนยันตรงกัน; ชื่อ wire/enum ยังไม่ freeze. ไม่มี runtime test.

### 2026-12-22 — Enum/field register + scenario index สำหรับตรวจรับ

[api-enums-fields-draft.md](../../../docs/api-enums-fields-draft.md) รวบ enum/field wire ที่เสนอเทียบความหมายที่ยืนยันแล้ว (roles/capability/quota/Profile/relationship/Board themes/Memories category-theme-format/Media/Capsule/OD/export/audit) + จุดชน naming (`idempotencyKey` body-vs-header, `sealedRevision` vs `Capsule.revision`, `theme`/`eventDate`). [api-trace-matrix.md](../../../docs/api-trace-matrix.md) §4 เพิ่ม scenario ID index ทุกชุด (Planned; ยังไม่อ้างผลผ่าน). ไม่ freeze ชื่อ/enum/schema/library; ไม่มี runtime test.

### 2026-12-22 — Routing/versioning conventions + freeze checklist สำหรับตรวจรับ

[api-routing-conventions.md](../../../docs/api-routing-conventions.md) มี ROUTE-01–06 Planned: namespace `/api/me`/`/api/admin`/`/api/families` scope+parent-child, URL ไม่ใช่ authorization; lifecycle action subresource/HTTP method/status 200/201/202/204/async job/no redirect; unknown route/wrong method policy ที่ freeze; query allowlist/no client fields-include/no bulk v1/one gesture-one command; versioning/compat/requestId/headers/CORS/CSRF/secret-in-URL. [api-freeze-checklist.md](../api-freeze-checklist.md) รวบ deliverables→ร่าง→ช่องว่างก่อน freeze→เจ้าของ/เกต + เงื่อนไขปิด 19/Phase 0. ทั้งหมด Planned ไม่มี runtime/security test.

### 2026-12-22 — Field/ID/revision conventions + parameter register สำหรับตรวจรับ

[api-field-conventions.md](../../../docs/api-field-conventions.md) มี FIELD-01–06 Planned: opaque ID/no cross-Family, unknown field/partial update/null-omit/422, numeric/boolean/date/leap-year/EventDate precision, Instant/server-time/timezone change/OD round/Life Book sort, revision precondition/idempotency header, projection/error precedence/no secret/no leak. [api-parameter-register.md](../../../docs/api-parameter-register.md) แยกยืนยัน/ข้อเสนอ/เปิดพร้อม PARAM-01–08. ทั้งหมด Planned ไม่มี runtime/security test.

### 2026-12-22 — Media access URL + export download + parameter register สำหรับตรวจรับ

[api-access-export-contract.md](../../../docs/api-access-export-contract.md) มี URL-EXP-01–10 Planned: media access URL ≤5 นาทีทุก variant/สิทธิ์/Capsule time/derived, revoke-hide-consent residual หมดจริงตาม TTL, ทางเลือก signed URL vs proxy (ยังไม่เลือก), export download ตรวจสิทธิ์ทุกครั้ง/ไม่ใช่ bearer 7 วัน/range-retry, เนื้อหาใน artifact ถูก revoke หลังสร้าง, cleanup 7 วัน, race/cache/CDN/clock skew/audit redaction/ข้อจำกัดไฟล์นอกระบบ. [api-parameter-register.md](../../../docs/api-parameter-register.md) แยกค่ายืนยันแล้ว/ข้อเสนอ/เปิด (auth/session/quota/media/retention/TTL/limits/rate/GB) + PARAM-01–08 Planned. ทั้งหมด Planned ไม่มี runtime/security/perf test.

### 2026-12-22 — Capsule หลังลบ Family + blind restore mechanism สำหรับตรวจรับ

[api-capsule-restore-mechanism.md](../../../docs/api-capsule-restore-mechanism.md) มี CAP-RS-01–08 Planned: Family delete preserves sealed Capsule/frozen recipients, active recipients open without Family membership, owner active cancel/delete pre-due, FO/SA/SA platform no body/preview/URL before due, no eligible recipient due-then-purge, due-time/cancel/open/ack races, deletion ledger backup/restore/export no pre-open body/audit no body; blind restore metadata-only/no extra rights/owner restore/30d retention/races/idempotency/audit. ทั้งหมด Planned ไม่มี runtime/ops test.

### 2026-12-22 — Reference/cleanup/storage contract สำหรับตรวจรับ

[api-reference-cleanup-contract.md](../../../docs/api-reference-cleanup-contract.md) มี CLEAN-01–12 Planned: reference ต่อ Board/Memories/Profile/Capsule, cleanup eligibility/claim/concurrent attach, hide/consent/unhide, no direct source-delete/audience change, permanent delete count vs bytes, storage full vs count full/input size, failed/cancel upload 24h cleanup, export artifact 7d/revoke, 30d restore/purge blind, backup 5 weekly ≥30d + deletion ledger restore drill, cache/race/log redaction. ทั้งหมด Planned ไม่มี runtime/ops test.

### 2026-12-22 — Capability override + trace matrix

[api-capability-contract.md](../../../docs/api-capability-contract.md) มี CAP-OV-01–12 Planned: FO/SA authority, catalog allow/deny, baseline/role-only unaffected, family→group inheritance, board/quota/export/audit capabilities, leave membership cleanup overrides, concurrent/atomic/idempotency, immediate realtime effect. [api-trace-matrix.md](../../../docs/api-trace-matrix.md) map API-C-01–12 + module acceptance → contract → QA/Ops scenarios และ open proofs; ทั้งหมด Planned ไม่มี runtime/security/device tests.

### 2026-12-22 — Cross-cutting contract สำหรับตรวจรับ

[api-cross-cutting-contract.md](../../../docs/api-cross-cutting-contract.md) เพิ่ม scenarios ที่ Planned: idempotency retry/replay/in-flight/key reuse/expiry/revoked actor/LRU cleanup/ไม่ replay secret, cookie/CSRF/CORS/header redaction/session rotation+revoke/reauth ≤10 นาที/rate-limit bucket (login 5/15นาที, token 5 ครั้ง, IP/device), paging cursor ปลอม/ข้าม scope/actor, insert/delete ระหว่างหน้า, สิทธิ์เปลี่ยน/ซ่อน/ถอน consent, Life Book comparator precision/unknown, OD round/timezone/dismissal, error mapping 400/401/403/404/409/413/415/422/429/5xx และไม่ leak. ทั้งหมด Planned ไม่มี runtime/security test.

### 2026-12-22 — OQ-12 backup rotation สำหรับตรวจรับ

ผู้ใช้ยืนยัน: 5 weekly snapshots เก็บแต่ละชุดอย่างน้อย 30 วัน; ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน; RPO≤7 วัน/RTOเป้า24 ชม.; capacity≈5× snapshot + temporary/drill. Scenario ที่ต้องทดสอบ: หลังหมุนรอบมี≥5 restore points? (within 30 days), oldest อายุ≥30 วันก่อนลบ, backup ล้มเหลวไม่ลบชุดเก่า/ไม่ลดจำนวน, restore drill จากชุดเก่า/ใหม่, backup ไม่คืน container ที่ลบถาวร/sealed Capsule ก่อนกำหนด, key/rotate/alert; ทั้งหมด Planned ไม่มี runtime test.

### 2026-12-22 — OQ-02 catalog/break-glass สำหรับตรวจรับ

- **OQ-02:** ทดสอบ allow/deny เฉพาะ catalog (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read`) ตาม scope; FO ตั้ง/ถอน allow/deny เฉพาะ non-FO และไม่เกินระดับ/scope; ระดับ FO/platform/Family Owner SA เท่านั้น; role-only powers ไม่อยู่ใน override; ไม่มี content-edit/Profile/Capsule ของคนอื่น/time/privacy จาก allow; deny ไม่ตัด baseline/role-only; inheritance family→group (family deny ชนะ group allow); ถอน override/role/พ้น membership มีผลทันที API/realtime; audit old/new. ทั้งหมด Planned ไม่มี runtime test.
- **Break-glass:** ยืนยันไม่มี role/ปุ่ม/API/route ให้ SA/FO อ่าน private ของคนอื่น; ต้องไม่ปรากฏ endpoint/permission/wording ที่บอกเป็น break-glass; คำขอตามกฎหมาย/ฉุกเฉินอยู่นอกระบบ/offline runbook; ทดสอบว่า SA/FO ยังถูกปฏิเสธ private ที่ไม่มีสิทธิ์และ audit ไม่มี body อัตโนมัติ.

### 2026-12-22 — OQ-08/OQ-09/Family invariant สำหรับตรวจรับ

- **OQ-08 (CAP-33/34):** Family ถูกลบแต่ sealed Capsule ยังไม่ถึงกำหนด → เก็บ Capsule+รายชื่อผู้รับเดิม; ผู้รับ User เดิม Active login เปิดได้เมื่อถึงกำหนดแม้ไม่มี membership ของ Family ที่ลบ; เจ้าของ Active ยกเลิก/ลบก่อนกำหนดได้; FO/SA ไม่ได้ body/preview/URL ก่อนเวลา; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; attacker/คนนอกเปิดไม่ได้; ไม่มีผู้รับที่ใช้ได้เหลืออยู่ → คงถึงกำหนดแล้ว purge; export/backup ไม่เปิด body ก่อนเวลา; ยัง Planned ไม่มี runtime test.
- **OQ-09 (blind restore):** FO/SA เห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา (ชนิด/วันที่ลบ/เจ้าของ/จำนวน refs) ไม่มีชื่อ/preview/body/URL/สื่อทั้งก่อนและหลัง restore; restore คืน visibility/ผู้ชม/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์อ่าน/admin; audit; เจ้าของกู้คืนของตนได้; purge หลัง 30 วัน; ยัง Planned.
- **Family invariant:** Active User ≥1 Family; ถอด membership/ลบ Family ที่ทำให้เหลือศูนย์ถูกปฏิเสธ; ต้องเพิ่มเข้า Family อื่นก่อน; pending/unactivated exempt; Inactive ก่อนเปิด Active ต้องมี ≥1 Family; concurrent/last-owner/last-SA races; ยัง Planned.

### 2026-12-22 — รายละเอียดต่อ action รอบ Modules สำหรับตรวจรับ

[api-action-contract-modules.md](../../../docs/api-action-contract-modules.md) เพิ่ม scenarios ที่ยัง Planned: Boards — object/reaction/active edit/command/Undo/snapshot/presence/multi-client/revoke/archive-delete ชน save; Memories draft/scenes/publish readiness/audience expand/Unpublish/Archive/Delete/Like/self-untag/tag-consent/stale draft; Media input limits/real bytes/HEIF→JPEG-PNG/video codec/direct upload/complete retry/duplicate no-leak/source hide-unhide/replace failed keep old/access URL revoke; OD precision/leap day/timezone/paging/dismiss/refresh; Capsule due-time/cancel/reopen seal/ack per recipient/cross-device/partial load/permanent delete/version+timezone/OQ-08; Privacy consent hold/export filter+7-day link/family delete protections. OQ-02/04/07/08/09/11/12/13 และ technical values ยังเปิด; ไม่มี runtime/device/multi-client/security tests.
