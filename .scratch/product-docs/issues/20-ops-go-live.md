# 20 — นโยบาย backup/restore, สภาพแวดล้อม และ go-live

Type: grilling
Status: resolved
Blocked by: 04, 06, 10, 11
Created: 2026-12-17

## Question

ตัดสินนโยบาย operations จากผล research 06 และ privacy ticket 10 (HITL):

- สภาพแวดล้อม: local/dev, staging, production — ใช้ Neon database/branch แยกอย่างไร, R2 bucket แยก, env vars/secrets, ห้าม seed ข้อมูลจริง, การ deploy/rollback/migration review
- Backup: อะไรถูกสำรอง (Neon DB dump/logical backup, R2 media ต้นฉบับ + manifests, derived files สร้างใหม่ได้), cadence, destination แยกผู้ให้บริการ, encryption, retention, access control, การทดสอบ backup integrity
- RPO/RTO: ยืนยันเป้า RPO 7 วัน / RTO 24 ชม. หรือปรับ; ขั้นตอน restore DB + media + auth/config, ผู้รับผิดชอบ, restore drill ความถี่, smoke test หลัง restore
- Export ผู้ใช้/Owner: วิธีสร้าง JSON + media manifest + ไฟล์ต้นฉบับ, การส่งมอบ/ลิงก์หมดอายุ, ขนาด/timeout, การทำงานเบื้องหลังถ้าต้องใช้ worker/queue
- Observability: structured logs + requestId, error tracking, uptime checks, alert ช่องทาง/เกณฑ์, storage/database quota และ budget alert, log redaction (PII/token/signed URL)
- Incident/rollback: migration ที่ทำลายข้อมูลไม่ได้, rollback code, incident communication, runbook สั้น ๆ
- Go-live checklist: privacy/consent review โดยผู้เชี่ยวชาญ, เอกสารนโยบาย, domain/email/R2 CORS/LINE OA verification, test evidence, known issues, backup restore drill, monitoring เปิดใช้แล้ว
- ค่าใช้จ่าย/ข้อจำกัด free tier ที่ต้องยอมรับหรือต้องอัปเกรดก่อนเปิดจริง; ADR

## Answer

**Resolved 2026-12-23 — Ops20 plan/defaults frozen สำหรับ Phase 0** ([ADR-0046](../../../docs/adr/0046-v1-freeze-and-phase0-gate.md) §2, [ops-go-live-draft.md](../../../docs/ops-go-live-draft.md)).

- **Environments/secrets:** local/dev = Neon branch + R2 dev/prefix แยก, staging แยก DB/bucket/env, production แยกและ secrets ผ่าน env/secret manager; ไม่มี secret/จริงใน repo/log; ใช้ GitHub Actions + Vercel Hobby + Neon/Prisma ตาม ADR-0035.
- **Backup/restore:** media 1+1 และ DB weekly 2 snapshots (ADR-0045), AES-256-GCM, key custody = Project Owner คนเดียว (ADR-0043), RPO ≤7 วัน/RTO ≤24 ชม., encryption/rotation/restore drill ก่อน go-live + อย่างน้อยเดือนละครั้ง; backup job weekly Sunday 02:00 Asia/Bangkok ผ่าน Vercel Schedules + private internal job; deletion ledger append-only + restore filter (EV-020).
- **Retention/cleanup:** soft delete 30 วันเฉพาะชนิดที่รองรับ, Board/Memories/Capsule permanent, failed upload 24 ชม., export artifact 7 วัน/1 active, invite record 30 วัน, audit 1 ปี; cleanup/purge jobs เป็น internal/private ตาม RF-10.
- **Observability/ops:** structured logs redact secrets/body; alert ภายในระบบผู้ดูแล + ตรวจตามรอบ (0 บาท; ยังไม่มี email/LINE); thresholds storage primary 80/95%/100%, R2 total 80/90%; incident/rollback/migration review ตาม ops plan; storage guard 4.5 GB primary/ค่าเริ่มต้น Family cap = guard, SA ปรับได้ไม่เกิน guard, `STORAGE_FULL` block upload ใหม่แต่ดู/แก้/ลบเดิมได้.
- **Go-live:** Project Owner = ผู้ใช้; เขตเวลา Asia/Bangkok; ยังไม่กำหนดวันเปิด—เปิดเมื่อผ่าน Phase 0 + release gates; FFmpeg v1 = ffmpeg-static 6.1.1 GPLv3 สำหรับ private family server.
- **หลักฐาน:** EV-007/010–013/017/020 (R2/free-tier/encrypted backup/media 1+1/deletion ledger) + หลักฐาน Phase 0 อื่นใน [proof-evidence-log.md](../../../docs/proof-evidence-log.md). Scheduled backup job จริง, media sync, restore drill RTO, monitoring/runbook/go-live checklist เป็น Phase 2/6 release gates ตาม ADR-0046 §5; **ไม่ resolve release gates เหล่านั้น; ticket ปิดในระดับ Phase 0.**

## Comments

- 2026-12-23 — Owner OpenCode: ผู้ใช้ขอให้ทำออกมาให้เร็วที่สุดตาม requirement และไม่ต้องถามตัวเลือกลึก ๆ; agent ใช้ค่าเริ่มต้น: (1) FFmpeg v1 = `ffmpeg-static@5.3.0` (6.1.1 GPLv3) + ffprobe 2.1.2 สำหรับ private family deployment (ไม่แจกจ่าย binary/แอปสาธารณะ; ทบทวนก่อน public), (2) เขตเวลา Asia/Bangkok, (3) แจ้งเตือนในระบบผู้ดูแล + ตรวจตามรอบ (0 บาท), (4) ยังไม่กำหนดวันเปิด—เปิดเมื่อผ่าน gate. บันทึกใน [tech-stack](../../../docs/tech-stack.md) + [ops-go-live-draft](../../../docs/ops-go-live-draft.md); ไม่ได้ resolve Ops20 ส่วนที่เหลือ (scheduled backup/media sync/key custody/alert mechanism/runbook/restore drill). **ไม่ resolve 20.**
- 2026-12-23 — Owner OpenCode: EV-020 deletion-ledger concept proof on Postgres/Neon temp DBs (created/dropped; dump 8,008 bytes/restore 12.6s): append-only ledger trigger blocks UPDATE/DELETE; restore filtering removes permanently deleted board_object + capsule, keeps preserved sealed Capsule (openAt future, familyDeletedAt set) and shared media refs (1 live + 1 soft-deleted), soft-deleted memory stays deleted; ledger 4 rows unchanged. Concept only, no production schema/scheduled job/key custody/alert/purge races; **ไม่ resolve 20.**
- 2026-12-23 — Owner OpenCode: EV-017 encrypted DB dump + manifest uploaded to R2, GET returned same 11,731 bytes/SHA-256, local decrypt gave 11,703-byte custom dump matching EV-010 + pg_restore --list 20 entries, manifest read matched hashes, deleted objects -> 0 objects; manual only, still no scheduled job/deletion-ledger filter/media sync/key custody/alert/full RTO drill; **ไม่ resolve 20.**
- 2026-12-23 — Owner OpenCode: EV-013 media 1+1 upload ขึ้น R2 (primary+backup 2 objects 286 bytes/list/delete ผ่าน) และ DB 2-snapshot rotation simulation (pg_dump 11,569 bytes ~28–37 วิ; prune เก่าหลัง backup ใหม่สำเร็จ) → [proof-evidence-log.md](../../../docs/proof-evidence-log.md). ยังไม่ทดสอบ schedule/deletion ledger/upload encrypted dump/media sync/key custody/restore drill; **ไม่ resolve 20.**
- 2026-12-23 — Owner OpenCode: ผู้ใช้ยืนยัน [ADR-0045](../../../docs/adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md): backup media 1+1 + DB weekly 2 snapshots (แทน 5 weekly ≥30 วัน), RPO≤7/RTO24; R2 capacity primary ~4.5–5 GB; sync ops-go-live/parameter/cleanup/test/proof plan/exit checklist/EV-012. **ยังไม่มี rotation/media-copy/restore drill proof; ไม่ resolve 20.**

- 2026-12-22 — Owner OpenCode: ผู้ใช้ยืนยันเริ่มขั้นพิสูจน์; SLA privacy request = 7 วันตามปฏิทิน ([ADR-0041](../../../docs/adr/0041-privacy-sla-calendar-days.md)); cancelled draft หลังลบ Family ไม่รับอัปโหลดสื่อใหม่ v1 ([ADR-0042](../../../docs/adr/0042-cancelled-capsule-no-new-media-v1.md)); Project Owner ถือบัญชี/กุญแจคนเดียว v1 ([ADR-0043](../../../docs/adr/0043-single-owner-custody-and-operator.md)) → sync ops-go-live (§2 Operator/§6) + proof plan §9; ขั้นต่อไปของ Ops20: ยืนยัน/quota/runbook/restore drill จริงเมื่อมีบัญชี. **ยังไม่มีบัญชี/MCP/ops proof; ไม่ resolve 20.**

- 2026-12-22 — Owner OpenCode: Desk check เอกสารทางการ → [desk-check-official-2026-12-22.md](../../../docs/desk-check-official-2026-12-22.md): Vercel Schedules beta/private function target + jitter 1–15 นาที (Hobby ทุก 15 นาที); Neon Free ไม่มี automated backup schedule, manual snapshot 1, restore history 6 ชม., DB 1 GB, egress 5 GB/project; R2 Free 10 GB-month; DO Free 100k req/day, 13k GB-s/day, 5k reads, 100k writes, 5 GB. ต้องยืนยัน/quota จริงใน PROOF-03/04/07; **ไม่ใช่ผลรัน/บัญชีจริง; OQ-11/12 ยังเปิด; ไม่ resolve 20.**

- 2026-12-22 — Owner OpenCode: ร่าง [phase0-proof-plan-draft.md](../../../docs/phase0-proof-plan-draft.md) ครอบคลุม PROOF-03 (OQ-11 free-tier limits/capacity model), PROOF-04 (OQ-12 backup/restore/deletion ledger/key/drill), PROOF-05–07 (media, realtime, jobs/Vercel Schedules/Neon/Prisma/CI) + evidence template + รายการที่ต้องเป็น Ops20/ผู้ใช้ตัดสิน (ปฏิทิน-เขตเวลา, ผู้ดูแล/ผู้ถือคีย์, วันเปิดใช้). **เป็นแผน ยังไม่เริ่มพิสูจน์/ไม่มีบัญชี/resource/MCP/ผลรัน; ไม่ resolve 20.**

- 2026-12-22 — Owner OpenCode: ผู้ใช้ sign-off D1–D4/RF-01–10/D5a–e/Theme A (ADR-0036–0040) — Ops20 รับต่อ: ปฏิทินวันหยุด/timezone ของ privacy SLA, capacity/key custody/operator/restore drill/OQ-11/OQ-12 proof, audit storage/purge/alert; **ยังไม่มี ops implementation/drill; ไม่ resolve 20.**

- 2026-12-22 — Owner OpenCode: รอบ techstack/library/coding conventions/scaffold บันทึกผลแล้ว → [ADR-0035](../../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md)/[tech-stack](../../../docs/tech-stack.md): Vercel Hobby, Cloudflare R2 + DO/WebSocket, Neon/Prisma, Better Auth + ตารางเราเอง, Sharp/FFmpeg, Vercel Schedules+`waitUntil`; ผู้ใช้ถือบัญชี/คีย์, card Cloudflare 1A; sync [ops-go-live-draft.md](../../../docs/ops-go-live-draft.md) (env/local=Neon branch, scheduler, go-live checklist) และ INDEX/STATUS. **ไม่มี provisioning/ops runbook/capacity/key custody/restore drill/free-tier proof; MCP ยังไม่เชื่อม; ไม่ resolve 20.**

- 2026-12-22 — Owner OpenCode: ร่าง [ops-go-live-draft.md](../../../docs/ops-go-live-draft.md) สำหรับ ticket 20 (env/secrets, backup 5 weekly ≥30 วัน + restore drill, retention/jobs, observability/incident, go-live checklist) — เป็น proposal; ยังต้องยืนยัน provider/capacity/operator/drill/OQ-11/OQ-12 ใน Ops20 และไม่เลือก paid service/library.

- 2026-12-20 — รับ 15 resolved: [stories](../../../docs/stories.md) มี working draft/published edition/soft delete/restore-as-draft และต้องคงคลังเดิม ไม่เผยแพร่เก่าเอง. รับ revision/persistence/retention/recovery/quota/free-tier inputs และ private restore ไม่เปิด body ร่วม API 19/OQ-09. ไม่มีบริการถอดเสียง/งาน render/export วิดีโอใหม่หรือ Story duplicate เพิ่มจาก spec นี้; ยังไม่ claim/resolve ops/เลือกบริการ.

- 2026-12-20 — รับ handoff 14 resolved ด้าน semantics/logical architecture: [logical contract](../../../docs/board-realtime-contract-draft.md)/ADR-0020 ให้ส่วนกลางรับรอง saved โดยแยก committed data จาก presence/active edit/draft/history. รับ persistence durability/revision-snapshot retention/recovery/expiry monitoring และหลักฐานไม่เก็บ cursor history ถาวร; command result/idempotency retention ประสาน 19. Free-tier fit ยังต้องประเมินกับยอดใช้งานจริง/ข้อจำกัดงบศูนย์และรอบคุย provider/library ไม่ถือว่า 14 ยืนยันบริการฟรีหรือ architecture deployment พร้อมแล้ว. ไม่ claim/resolve ops จาก input นี้.

- 2026-12-21 — Capsule 18 resolved รอบโมเดล/พฤติกรรมตาม time-capsule/ADR-0027/0028/0029. รับ persistence ของ last-valid content/recipient open state, clock/notify jobs ที่ไม่เป็น source of truth, cancel-delete-restore/revoke race, trash 30 วันและ reference-safe purge/backup/restore ไม่ให้ body ก่อนเวลาแก่ผู้ดูแล. Restore แยกสถานะตอนลบ; individual capsule deletion กับ Family deletion exception ใน ADR-0007 ต้องตรวจแยก ไม่อ้างว่าทุก sealed Capsule เก็บถาวร/เปิดหลังเจ้าของลบเอง. ยังต้องพิสูจน์ retention/recovery/free-tier fit ไม่ใช่ผ่านจริงจากการปิด 18.

- 2026-12-21 — ผู้ใช้กำหนด quotas คนละ5 Board/Memories/Capsule และ Memories20รูป/2คลิป/10นาที กับ FO/SA overrideรายบุคคลตามADR-0030. ยังไม่พิสูจน์storageฟรีพอ จำนวน/นาทีไม่ใช่bytes: รับแผนขนาดไฟล์/พื้นที่รวม/original-preview-derived/ถังขยะ/uploadค้าง/backupและงบ0ร่วม23. ไม่เลือกpaid planหรือถือว่าadminเพิ่มquotaข้ามพื้นที่จริงได้. Scope/นับสถานะ/ผสมสื่อยังรอคำตอบ.

- 2026-12-21 — นโยบายใหม่ ADR-0031 แทนtrash30วัน/restoreเฉพาะการลบรายตัวBoard/Memories/Capsule: ยืนยันแล้วถาวรกู้ผ่านเว็บไม่ได้ คืนquotaจำนวนหลังaccepted deleteสำเร็จ. Cleanupunreferencedoriginal/derived/search/notify/cacheยังต้องติดตามbytesจริง ไม่ลบsharedMediaหรืออ้างทุกbackupหายทันที. เก็บaudit/backupตามนโยบายของตนและdisaster recoveryต้องไม่คืนรายการที่ผู้ใช้ยืนยันลบ. ไม่เปลี่ยนMedia/Profile/Familyทั้งชุดเป็นhard-deleteเอง. ต้องวางแผนcleanup/retry/manifestและงบ0ก่อนimplementation ไม่ใช้จำนวน5เป็นstorage fit.

- 2026-12-21 — Quota23ยืนยันหยุดuploadเมื่อพื้นที่ไฟล์เต็ม คงงานmetadataตามสิทธิ์ และหน้าadminusage/remainingพร้อมเหตุcount-vs-file-fullแก่สมาชิก. ต้องวัดbytesจริง/derived/ค้างupload/รอcleanup/backupแยกและแจ้งข้อมูลตามscope ไม่แจ้งพื้นที่คืนเพียงคืนจำนวน ไม่paid auto-upgrade. AllocationเพดานFamily/globalและGBauthority/ค่าจริงยังเสนอรอผู้ใช้; provider fit/zero-billcapยังต้องพิสูจน์ไม่อ้างจากยืนยันUX.

- 2026-12-21 — FamilyStoragePoolยืนยันร่วมกันต่อFamilyไม่แยกGBคน; SAกำหนดFamilycapภายใต้systemcap FOขอเพิ่มไม่แก้GBเอง. ยังไม่เลือกGBรวม/ค่าเริ่มFamily/จำนวนFamilyจริงและต้นฉบับ-optimized policy ต้องคำนวณรวมoriginal-derived/staging/pending cleanup/backupsตามขอบเขตจริงและverifyofficiallimitsก่อนfree-tier fit. ข้อมูลresearch04เดิมเป็นinputไม่ใช่currentallowanceที่โครงการเลือก และไม่เพิ่มbilling/paidplanเอง.

- 2026-12-21 — นโยบายphoto-sourceใหม่ADR-0032คือwebprimaryไม่เก็บraw-originalซ้ำถาวร. Backup/exportเฉพาะretainedprimary/derivedที่จำเป็นตามสิทธิ์ ไม่ทำสำเนาภาพinputชั่วคราวเป็นคลังrawแอบแฝงหรืออ้างว่ากู้ต้นฉบับที่ไม่ได้เก็บได้. Trackinput/derived/orphan/cleanupbytesจริง วิดีโอใหญ่ไม่auto-transcodeในรุ่นแรก. ประเมินresource/format/ค่าMB-GBหลังยืนยันและverifyofficialcurrentlimitsก่อนfree-tierfit ไม่เลือกproviderจากresearchเก่า/คำตอบนี้.

- 2026-12-21 — ผู้ใช้ยืนยันขนาดตาม ADR-0032/media: รูปไฟล์หลักขอบยาว≤2048px และ≤2MB รักษาสัดส่วนไม่crop/upscale; วิดีโอ≤100MB และ≤10นาทีต่อคลิปต้องผ่านทั้งคู่รวมชนิดไฟล์ที่รองรับ ไม่autoแปลงใหญ่เพื่อผ่าน. QT-26/MED-05–06เพิ่มแผนตรวจขอบเขตและการแจ้งเหตุ; ยังไม่มีผลruntime/คุณภาพ/free-tier fit. Inputภาพ20MBและรับเฉพาะภาพนิ่งไม่รับanimated/RAWยังเป็นคำถามไม่อนุมัติ; format/quality/decoded bounds/library/GBรวมยังไม่ปิด. อ่าน HANDOFF/STATUS ก่อนต่อ ticket23.

- 2026-12-21 — Ticket23ยืนยันภาพinput≤20MBและภาพนิ่งเท่านั้น ไม่รับanimated/camera RAW แจ้งเหตุไม่ตัดframeเงียบ แยกinput20MBจากmain≤2048px/2MB. เพิ่มMED-07–08Planned; ตรวจbytes/typeจริงไม่เชื่อextensionอย่างเดียว ส่วนsupported formats/decoded bounds/output quality/GBรวม/libraryยังต้องปิด ไม่ใช่ผลruntime/free-tier fit.

- 2026-12-21 — Pilotประมาณ30บัญชีทั้งหมด/12คนคาดใช้งานจริง ไม่ใช่12concurrentและไม่เปลี่ยน10editors/board. ดูdocs/storage-planning.md: conditional1membershipต่อคน/เต็มquota scenariosสำหรับlimited modules ไม่ใช่forecastหรือ1Familyยืนยัน. Familyใหญ่/การกระจายบัญชี/growth/volumesยังรอ ไม่ใช้12ลดเก็บข้อมูล/Inactiveส่วนที่เหลือหรืออ้างfree-tier fit. Boardphotos/derived/staging/backupยังไม่รวมตัวเลขmodule scenarios ต้องประเมินจริงก่อนเลือกงบ.

- 2026-12-21 — Pilotยืนยันเริ่มต้น1Familyใหญ่/อาจ3Family Groupsภายใน ไม่ใช่3tenant/storage pools. ใช้30บัญชี/12คนคาดใช้งานจริงเดิม ไม่เปลี่ยน10editors/board. Storage scenariosใช้Familyเดียวแล้ว แต่เต็มquota/ทุกไฟล์เต็มsizeยังเป็นสมมติฐาน; ไม่คูณกลุ่ม3เท่า/แบ่งคนเท่ากันหรือhardcap. กฎmulti-Family/grantsอนาคตยังคง ไม่แทนscopeปัจจุบัน; ปริมาณไฟล์/viewers/growthยังรอ ไม่อ้างfree-tier fit.

- 2026-12-21 — ผู้ใช้ไม่ทราบจำนวนรูป/วิดีโอเริ่มต้นและให้เดินdocsต่อ ต้องเก็บunknownไม่ใช้0/เต็มquotaแทนforecastหรือยืนยันfit. อ่านmedia-life-book-review.mdเพื่อแยกproduct gapsกับcontract/measurement; ใช้storage scenariosสำหรับตรวจข้อจำกัดไม่ใช่พื้นที่ที่เลือก ยังไม่กำหนดprovider/library/GBหรืออ้างruntimeผ่าน.

- 2026-12-21 — ADR-0033/mediaยืนยันคลังไม่มีdirect source-delete useraction ลบที่targetตามสิทธิ์แล้วorphan cleanupตามretentionเดิม. MED-35–36Plannedรวมcurrent refsทุกสถานะ/draft/archive/unpublish/hidden/Capsule+new refsระหว่างcleanup/count-vs-bytes/no permanentrestorevia backup. No orphan-delete cadence/retention/providerเลือกจากข้อนี้ และไม่ให้sourceownershipลบtargetคนอื่น. วันที่ไฟล์แยกMemoriesEventDateยังรอผู้ใช้ ไม่freezeAPIหรืออ้างruntimeผ่าน.

### 2026-12-21 — รับช่วง Media/Life Book23 ปิดโมเดลแล้ว

รับGB/reservations/temporary+derived bytes/reference-aware cleanup/consent hold/backupไม่คืนลบถาวร และproof HEIFกับงบฟรี ปริมาณสื่อunknownไม่ใช่0 ไม่เลือกบริการแทนผู้ใช้. อ่าน [ผลทบทวนและtrace](../media-life-book-review.md). ยังไม่claimงานนี้หรือเริ่มcode/library; ต้องผ่านรอบคุยก่อนimplementationตามผู้ใช้.

### 2026-12-21 — รับODเว็บที่ปิดข้อกำหนดแล้ว

17resolvedเฉพาะพฤติกรรมเว็บ [review/trace/งานรับช่วง](../on-this-day-review.md). OTD-01–13Planned ไม่มีruntime evidence. รับงานตามreviewโดยไม่สร้างLINE job/เพิ่มscopeหรือถือว่าผ่านPhase0. API19claimedต่อแล้ว งานนี้ยังopen.

### 2026-12-22 — ผลกระทบ URL/export และ explicit deny authority

- **URL/export (OQ-07):** ผู้ใช้ยืนยันผลกระทบ 2026-12-22 — media/preview/thumbnail signed URL ที่ออกแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent; export download ต้องตรวจสิทธิ์ปัจจุบันทุกครั้งและตัดได้ทันทีเมื่อสิทธิ์/เงื่อนไขไม่ผ่าน (ไม่ใช่ signed bearer link อายุ 7 วันที่โหลดเองได้); ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้. Ops20 ต้องออกแบบ/พิสูจน์กลไก cache/URL TTL/revocation, export download authorization/artifact cleanup/audit, log redaction และงบ/ภาระจริง; ยังไม่เลือก provider/library.
- **Explicit deny authority:** FO ตั้ง/ถอน deny เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role); ระดับ FO/platform เป็นของ SA; audit/observability ของ override/deny ต้องตรวจได้. ดู [ADR-0006](../../../docs/adr/0006-authorization-permission-matrix-and-audit.md)/[ADR-0007](../../../docs/adr/0007-privacy-consent-retention-export-deletion.md)/[api-action-contract-modules](../../../docs/api-action-contract-modules.md). งานนี้ยัง open ไม่ใช่ Phase0 ผ่าน.

### 2026-12-22 — OQ-08/OQ-09/Family invariant: งาน ops ที่ต้องพิสูจน์

- **OQ-08 sealed Capsule หลังลบ Family:** retention/purge ต้องคง sealed Capsule + รายชื่อผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิม active เปิดได้แม้ไม่มี membership ของ Family ที่ลบ; เจ้าของ active ยกเลิก/ลบก่อนกำหนดได้; ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; export/backup ต้องไม่เปิด body ก่อนเวลา; purge Family ต้องไม่ลบ Capsule ก่อนกำหนดและไม่คืน capsule ที่ผู้ใช้ลบถาวร (ADR-0007/0029, CAP-33/34).
- **OQ-09 blind restore:** soft delete 30 วันโดย FO/SA เห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา ไม่มีชื่อ/preview/body/สื่อ; restore คืน visibility/เจ้าของ/สิทธิ์เดิมและไม่ให้ admin อ่านเพิ่ม; audit; purge หลัง 30 วัน; ต้องพิสูจน์ authorization/transaction/log redaction.
- **Family invariant:** ระบบต้องบังคับ Active User ≥1 Family ตอนถอด membership/ลบ Family และก่อนเปิด Active กลับ; บัญชี pending/unactivated ยกเว้นจนกว่า accept/activate; ไม่มี auto-move. งานนี้ยัง open; ไม่เลือก provider/library.

### 2026-12-22 — OQ-12 backup rotation

ผู้ใช้ยืนยัน 2026-12-22: backup weekly 5 snapshots เก็บแต่ละชุด≥30 วัน และลบชุดเก่าสุดเฉพาะหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน (ไม่ลด retention 30 วัน); RPO≤7 วัน/RTOเป้า24 ชม.; พื้นที่ประมาณ 5× (compressed dump + retained media) + temporary/drill. Ops20 ต้องพิสูจน์ capacity/free-tier/OQ-11, operator/runbook, backup สำเร็จ/ตรวจผลทุก 7 วัน, restore drill, encryption/key, alert และไม่คืน Board/Memories/Capsule ที่ยืนยันลบ. ยังไม่เลือก provider/library; งานนี้ยัง open ไม่ใช่ Phase0 ผ่าน.

### 2026-12-22 — Handoff หลักฐาน ops จาก contract ร่าง (URL/export, cleanup, capsule/restore, parameter)

- **OQ-07 media URL/export download:** กลไก signed URL ≤5 นาที vs proxy/cache/CDN/clock skew; export download ตรวจสิทธิ์ทุกครั้ง/ไม่ใช่ bearer 7 วัน; artifact invalidation เมื่อสิทธิ์/content เปลี่ยน; log redaction — trace URL-EXP-01–10 ใน [api-access-export-contract](../../../docs/api-access-export-contract.md), [OQ-07](../../../docs/open-questions.md) และ [parameter register](../../../docs/api-parameter-register.md) (PARAM-06).
- **OQ-04 reference/cleanup/accounting:** cleanup schedule/lease/batch/provider, reservation/reconciliation, deletion ledger, restore drill ไม่คืน container ที่ลบถาวร, backup 5 weekly ≥30 วัน — trace CLEAN-01–12 ใน [api-reference-cleanup-contract](../../../docs/api-reference-cleanup-contract.md).
- **OQ-08/OQ-09:** retention/preserved sealed Capsule/frozen recipients/no-recipient purge, owner cancel/delete, Family delete guard, blind restore metadata-only/purge — trace CAP-RS-01–08 ใน [api-capsule-restore-mechanism](../../../docs/api-capsule-restore-mechanism.md).
- **Parameter/ops values:** capacity/GB/free-tier/OQ-11, backup key/operator/alert, rate/cleanup/orphan/idempotency storage, purge jobs (audit 1 ปี, export 7 วัน, invite 30 วัน, failed upload 24 ชม., unverified 7 วัน) — trace PARAM-01–08 และตารางเปิดใน [api-parameter-register](../../../docs/api-parameter-register.md).
- ทั้งหมดเป็น **Planned ยังไม่มี ops/restore/runtime proof; Ticket 20 ยัง open และไม่ใช่ Phase 0 exit. ไม่เลือก provider/library.**
