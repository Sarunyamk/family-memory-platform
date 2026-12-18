# 06 — Ops, backup/restore และ observability ภายใต้งบ 0 บาท

ตรวจ official docs/pricing: **2026-12-18**; เป็น research ไม่ใช่การเลือกบริการหรือผลทดสอบ production ไม่สมัครบริการ/จ่ายเงิน/ติดตั้งระบบ งานนี้ใช้ official web fallback เพราะไม่มี research skill ใน catalog

## ข้อสรุปเพื่อใช้ตัดสินใจ

เป้าหมาย ADR-0007 คือ backup 30 วัน, RPO 7 วัน/RTO 24 ชั่วโมง ไม่ใช่สิ่งที่ Neon Free หรือ deployment rollback ให้ครบเอง มีทางทำแบบไม่เพิ่มค่าบริการเมื่อข้อมูลยังเล็กและมีพื้นที่/เครื่องเดิม แต่ต้องมีผู้รับผิดชอบ backup, ตรวจความสำเร็จ และซ้อมกู้จริง ยังรับรอง RTO ไม่ได้จนวัดเวลากู้และยืนยันเจ้าของงาน ไม่ได้เสนอให้ลด requirement อัตโนมัติ

10 editors ในบอร์ดเดียวกันและ viewers เป็นข้อมูล workload ไม่ใช่หลักฐานว่า free quota พอ: ต้องวัดขนาด DB/media, write rate, ชั่วโมง active, egress, backup duration และ managed realtime state ที่จำเป็นกู้คืน หาก realtime provider เก็บ durable state ต้องรวม export/restore ของ provider นั้น; presence/cursor ที่เป็นชั่วคราวไม่จำเป็น backup

## Neon

- Free ปัจจุบัน: 100 projects, 10 branches/project, 100 CU-hours/project/month, DB 1 GB/project (รวมบัญชี 20 GB), public egress 5 GB/project/month, scale-to-zero หลัง idle 5 นาที; เกิน compute/transfer อาจ suspend project จนรอบใหม่หรือ upgrade ไม่มี spending notifications ใน Free [plans](https://neon.com/docs/introduction/plans), [quota](https://github.com/neondatabase/website/blob/main/content/faqs/free-plan-limits-and-quotas.md)
- PITR/instant restore ฟรีย้อนหลัง **สูงสุด 6 ชั่วโมงและ change history 1 GB**; มี 1 manual snapshot แต่ไม่มี backup schedules. Snapshot/branch ยังอยู่ Neon จึงไม่ใช่ off-provider backup. Restore กระทบทุก database ใน branch และตัด connections ชั่วคราว; กู้จุดอดีตเป็น branch เพื่อตรวจก่อนสลับได้. ข้อความ retention ภายใน Neon 30 วันไม่ใช่สิทธิ์ผู้ใช้ restore 30 วัน [backup/restore](https://neon.com/docs/postgres/backup-restore/backups), [history window](https://neon.com/docs/postgres/backup-restore/history-window)
- `pg_dump`/`pg_restore` ใช้ทำสำเนานอก provider ได้; เก็บ schema/data/auth tables ที่ระบบเป็นเจ้าของ, roles/extensions/config ที่ต้องสร้างใหม่และ migration version แยกด้วย อย่าสรุปว่า dump app DB รวม external auth/realtime provider ครบ [backup strategies](https://neon.com/docs/postgres/backup-restore/backups)
- PgBouncer แบบ transaction pooling รับ 10,000 client connections แต่ไม่ใช่ 10,000 queries พร้อมกัน; ใช้ pooled endpoint สำหรับ short app transactions และ direct endpoint สำหรับ dump/migration ที่ต้อง session semantics. จำนวน active server connections ขึ้นกับ compute [pooling](https://neon.com/docs/connect/connection-pooling)
- Monitoring Free เก็บ 1 วัน; metrics/Postgres log export ต้อง Scale. PITR ที่ยาวขึ้นต้อง Launch/Scale และคิด history storage; งบ 0 ห้ามถือว่าเปิดได้ [plans](https://neon.com/docs/introduction/plans)

## Cloudflare R2

- S3 API matrix ยังไม่รองรับ bucket versioning, replication และ Object Lock จึงห้ามออกแบบ recovery โดยสมมติว่ากู้ version เก่า/native cross-bucket replication ได้ ความทนทานภายในบริการไม่ป้องกัน authorized delete/บัญชีถูกยึด [compatibility](https://developers.cloudflare.com/r2/api/s3/api/)
- Lifecycle ลบตาม prefix/อายุหรือย้าย storage class ได้; removal โดยทั่วไปภายใน 24 ชั่วโมงหลังหมดอายุ ไม่ใช่ exact-time purge และไม่เข้าใจกฎ reference/consent ของแอป จึงใช้แทน purge orchestration ไม่ได้ [lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)
- Standard ฟรี 10 GB-month, 1M Class A/10M Class B ต่อเดือนและ egress ฟรี; quota รวมสำเนาในบัญชีด้วย. Infrequent Access ไม่รวม free tier และมี retrieval/minimum retention costs. ราคานอกฟรีเดิม $0.015/GB-month; ประกาศ 15 ธ.ค. ระบุสมัครใหม่ตั้งแต่ 1 ม.ค. 2027 เป็น $0.0185 และบัญชีเดิมเปลี่ยน 15 มี.ค. 2027. A $4.50/M, B $0.36/M. เป็น allowance บนบริการคิดเงินตามใช้ ไม่ใช่ hard spending cap [pricing](https://developers.cloudflare.com/r2/pricing/)
- Data Access Logs มีจริงแล้ว: GA สำหรับ bucket ไม่มี jurisdiction, บันทึก operation สำเร็จ status <400, asynchronous/best effort อาจตกหล่น ไม่รวม failed requests; retention 7 วัน ไม่ใช่ audit ทางผลิตภัณฑ์ 1 ปี [logs](https://developers.cloudflare.com/r2/buckets/data-access-logs/). Account audit logs เป็นคนละอย่างสำหรับ configuration changes
- ตั้งแต่ 1 ธ.ค. 2026 logs ใช้ Observability pricing: Free ingestion 0.5 GB/day ร่วมผลิตภัณฑ์อื่น, retention 7 วัน; เกินหยุดรับจนวัน UTC ใหม่. ห้ามสมมติว่า retention ไม่จำกัด/ครบทุก event [observability pricing](https://developers.cloudflare.com/observability/pricing/)

## Vercel

- Hobby สำหรับ personal/non-commercial ตรงลักษณะใช้ครอบครัวเบื้องต้น แต่ยังต้องตรวจ fair use และ usage จริง; Web Analytics 50,000 events/month, Speed Insights 10,000 points/1 project เป็นสถิติไม่ใช่ error/audit storage [Hobby](https://vercel.com/docs/plans/hobby)
- Runtime logs Hobby 1 ชั่วโมง สูงสุด 4,000 rows ตามตาราง plan ไม่พอ incident investigation ย้อนหลัง 72 ชั่วโมง; build logs ผูก deployment. Drains ไม่ให้ Hobby ต้อง Pro ดังนั้น baseline ฟรีไม่ควรพึ่ง automatic log drain [limits](https://vercel.com/docs/limits), [drains](https://vercel.com/docs/drains)
- Hobby instant rollback ได้ production deployment ก่อนหน้า; ไม่ย้อน DB/media/migration และ env/config ที่ติด deployment อาจเก่า จึงต้องใช้ backward-compatible migrations/restore plan. Hobby deployment retention จำกัด 30 วัน มีข้อยกเว้น protected deployments; ไม่ใช่ backup source code หรือข้อมูล [rollback](https://vercel.com/docs/instant-rollback), [retention update](https://vercel.com/changelog/hobby-projects-now-retain-fewer-deployments-to-free-up-storage)
- Legacy Cron: 100 jobs/project, Hobby วันละครั้ง. **ตั้งแต่ 16 ธ.ค. 2026 Cron เป็น legacy**; Schedules public beta เป็น successor ให้ Hobby 500 creations/5,000 runs/month ต้องตรวจ runtime/queue/retry และ beta limits ก่อนออกแบบ ไม่ควรใช้ข้อจำกัด legacy ไปตัดสินว่าฟรีทำงานถี่กว่าวันไม่ได้ [cron update](https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan), [Schedules beta](https://vercel.com/changelog/vercel-schedules-is-now-in-public-beta)
- แยก env production/preview/dev, เปลี่ยนแล้ว redeploy; UI ใหม่เลือก Config/Secret แทน Sensitive toggle. เก็บ DB/API/backup encryption keys เป็น Secret และแยก credential backup ออกจาก runtime; ไม่เอา key ลง Git/artifact/log [env](https://vercel.com/docs/environment-variables/managing-environment-variables), [Secret types](https://vercel.com/changelog/environment-variables-now-use-config-and-secret-types)
- Standard deployment protection/Vercel Authentication ใช้บน Hobby ได้ แต่ไม่แทน Better Auth/session/Family visibility ของเว็บ production [protection](https://vercel.com/docs/deployment-protection)

## สำเนาภายนอก: ตัวเลือกที่เหมาะ

| ตัวเลือก | ฟรี/ขอบเขตที่ตรวจ | ประเมิน |
| --- | --- | --- |
| อีก R2 bucket | ใช้ account free quota ร่วม | แยก credential ลดความผิดพลาดได้ แต่ยัง Cloudflare เดียวกัน ไม่ผ่าน off-provider และไม่ป้องกัน provider/account failure |
| GitHub Actions artifact ใน private repo | GitHub Free 2,000 minutes/month, artifact 500 MB | ใช้เป็น runner/dump ขนาดเล็กชั่วคราวได้ ไม่เหมาะ full media; artifact retention ไม่แก้ storage quota และห้าม public artifact ของข้อมูลครอบครัว [billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Backblaze B2 | official blog ระบุ 10 GB แรกฟรี; ปัจจุบัน pricing $6.95/TB/month และ egress ฟรีถึง 3x storage | เป็นคนละ provider; ใช้ได้ถ้า archive รวมทุก generations อยู่ในฟรี ต้องยืนยัน account/payment policy, restore egress และ hard limit ก่อนเลือก ไม่ถือว่า free trial คือพื้นที่ฟรีไม่จำกัด [blog](https://www.backblaze.com/blog/roll-camera-streaming-media-from-backblaze-b2/), [pricing](https://www.backblaze.com/cloud-storage/pricing) |
| Google Drive บัญชีเดิม | ฟรีสูงสุด 15 GB ร่วม Google services | upload encrypted archive แบบ manual ได้ ไม่แชร์ลิงก์/public; ต้องตรวจพื้นที่เหลือจริง, OAuth/access และแยก key recovery ไม่ใช้ Drive sync แบบ mirror ที่ลบตามต้นทาง [storage](https://support.google.com/drive/answer/2375123) |
| เครื่อง/ดิสก์เดิมของผู้ดูแล | ไม่มีค่าบริการใหม่เมื่อมีอยู่แล้ว | เป็น off-provider จริงแต่ถ้าเครื่องเสีย/ถูกขโมย backup กับ key อาจหายพร้อมกัน ต้องมีอีกสำเนา offline/สถานที่อื่น; ไม่ถือว่าฮาร์ดแวร์ใหม่ฟรี |

## Baseline เสนอเพื่อให้พิสูจน์ได้ (ยังไม่ตัดสินใจแทนผู้ใช้)

1. กำหนด operator หลักและสำรอง พร้อมเครื่อง/พื้นที่เดิมที่ทำงานได้จริง. รัน backup ล่วงหน้าก่อนครบ 7 วัน (เช่นทุก 6 วันหรือรายวันสำหรับ DB) เผื่อ retry; schedule ทุก 7 วันพอดีไม่รับรอง RPO หากงานช้า/พลาด ตรวจ age ของ **สำเนาที่เสร็จสมบูรณ์ล่าสุด** และแจ้งก่อน 7 วัน
2. ช่วง snapshot หยุด writes/purge ชั่วคราวหรือออกแบบ immutable media keys + retention ให้ manifest DB และ media สอดคล้องกัน; ใช้ `pg_dump` consistent snapshot, manifest object key/size/checksum และ migration/config metadata. Copy ทุก original และ derived ที่ยัง rebuild ไม่ได้; manifest อย่างเดียวกู้ไฟล์ที่ R2 หายไม่ได้
3. เข้ารหัสก่อนออกเครื่อง/ส่ง cloud; read-only credential อ่านต้นทาง, write destination จำกัดสิทธิ์, key recovery แยกเก็บ. ใช้ dated archives/incremental immutable objects ไม่ใช้ destructive sync. Backup มี private ทุก Family จึงเป็น privileged ops ต้องไม่ใช้ user export ที่กรอง private เป็น full disaster backup
4. Retention **อย่างน้อย 30 วันตามอายุจริง**; weekly ×4 มีจุดเก่าสุดเพียง 21 วันทันทีหลังหมุนรอบ จึงต้องเก็บอย่างน้อย 5 weekly restore points/ตามอายุ และลบหลังอายุ 30 วันเท่านั้นตามนโยบายที่ยืนยัน. Budget แบบ full copies ประมาณ `5 × (compressed dump + retained media)` บวก temporary/drill; 10 GB ต้นทางไม่อาจใส่ 5 full generations ในฟรี 10/15 GB. Incremental ประหยัดได้แต่ต้องเก็บ object ที่ snapshot เก่าอ้างถึงและตรวจ GC
5. Restore drill ก่อน pilot และหลังเปลี่ยน schema/storage สำคัญ: ใช้ local isolated Postgres/พื้นที่เดิมหรือ branch ที่ quota พอ, ปิด LINE/email/cron และ external side effects, restore schema/data/media, checksum + row/reference counts, login/permissions/private/board/capsule ที่สำคัญ แล้วลบ drill data บันทึก backup timestamp, duration/download speed และผู้ทำ
6. Runbook incident: หยุด writes, เลือก clean snapshot, restore DB/media ที่ match, ใช้ deletion ledger หลัง snapshot ป้องกัน resurrect ข้อมูล purge/ถอน consent, rotate secrets/revoke sessions แล้ว smoke test ก่อนเปิด. ไม่ควรเก็บเนื้อหาที่ถูก purge กลับไปเป็นปกติจาก archive โดยไม่ apply deletion policy
7. RTO 24 ชม.รวมเวลารู้เหตุ/คนพร้อม/ดาวน์โหลด/กู้/ตรวจ/สลับระบบ. ตัวอย่าง 10 GB ที่ 10 Mbps ใช้ transfer ราว 2.2 ชม.ทางทฤษฎี ยังไม่รวม overhead; ถ้าคนไม่พร้อม 24 ชม.หรือ provider outage ต่อเนื่อง เป้าอาจพลาด ต้องพิสูจน์ด้วย drill ไม่ใช่สัญญาว่าฟรีผ่าน SLA

## Monitoring ฟรีและภาระจริง

- Sentry Developer $0, 1 operator seat, 5,000 errors/month, 5M spans, logs 5 GB, 50 replays; ไม่มี overage ฟรี/third-party integrations ตามตาราง. ใช้ error tracking เป็น candidate และเริ่มปิด replay/PII, scrub payload/cookie/signed URLs, sample noisy errors; ไม่ใช่ durable audit archive [pricing](https://sentry.io/pricing/)
- UptimeRobot ฟรี 50 monitors ทุก 5 นาที + email alerts เหมาะ health endpoint ที่ไม่เผยข้อมูลส่วนตัว. หลีกเลี่ยง query DB ทุก probe จน Neon ไม่ scale down. SMS/voice ต้องซื้อ credit ไม่อยู่ baseline 0 บาท [free plan](https://help.uptimerobot.com/en/articles/11604710-who-should-use-uptimerobot-s-free-plan), [pricing](https://uptimerobot.com/pricing/)
- ต้องมี job-success/backup-age record, storage/egress/compute usage check และ alert threshold เสนอ 70/85/95% ก่อนถึง quota; threshold นี้เป็นข้อเสนอ ไม่ใช่ built-in feature ที่ยืนยันว่าทุก provider มี. App audit 1 ปี/LINE 90 วันเก็บใน data model และ capacity budget แยกจาก runtime logs; source code ไม่เก็บข้อมูลครอบครัว
- ภาระขั้นต่ำที่ต้องมีคนรับ: ตรวจผลทุก backup/retry ก่อนเกิน7วัน, ตรวจ quota อย่างน้อยรายสัปดาห์, ซ้อมกู้/ทบทวน runbook, รักษา key/credential และจัดการ alert. Manual weekly download อย่างเดียวไม่มีการตรวจความครบ/คนสำรองไม่ใช่หลักฐานผ่าน RPO/RTO

## สิ่งที่ยังต้องยืนยันใน ops decision/delivery

- ขนาด/การเติบโต DB/media, พื้นที่ backup ที่มีจริง, bandwidth, operator และเวลาตอบเหตุ; ยังไม่เลือก B2/Drive/local หรือ library
- Free tiers เพียงพอภายใต้ load test 10 simultaneous board editors และ backup job จริงหรือไม่; คุณสมบัติ beta/plan เปลี่ยนได้ ต้องตรวจราคา/limits ก่อน setup
- ADR-0007 ระบุทั้ง 30 วันและ weekly ×4 ซึ่งไม่เท่ากันทุกเวลา ต้องยืนยัน representation/rotation ที่ทำได้ครบโดยไม่ลด retention
- RTO ต้องรวมแผน provider unavailable/account locked; restore ลง provider ใหม่หรือ local ช่วยอ่านข้อมูลได้ แต่การเปิดแอปทั้งหมดต้องมี hosting/auth/realtime recovery ที่ทดสอบ

Research coverage ครบโดยมีเงื่อนไข/unknowns ชัดเจน; การ resolve ticket นี้ไม่ใช่การรับรอง production gate หรืออนุมัติ implementation

## เทียบ research 01 และ guardrail งบ

- [01-core-stack](01-core-stack.md) ระบุ cron วันละครั้งถูกสำหรับ legacy Cron แต่ไม่ครอบคลุม successor Schedules beta ที่ประกาศ 5 พ.ย. และหมายเหตุ legacy มีผล 16 ธ.ค. 2026. ไม่ควรใช้สรุปนี้ตัดสินว่า Vercel ฟรีทำ schedule ถี่ขึ้นไม่ได้ [ประกาศที่ตรวจ18ธ.ค.](https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan), [beta/allowances](https://vercel.com/changelog/vercel-schedules-is-now-in-public-beta)
- ค่า Neon 1GB/100CU-h/5GB ที่ research01 ระบุสอดคล้องแหล่งที่ตรวจรอบนี้; ไม่แก้ research01. ส่วน runtime duration มีตาราง Hobby/limits บางหน้าค้างค่าเก่า ขณะที่ research01 ระบุ Fluid300s จึงไม่ใช้ตารางเก่าเป็นข้อสรุปโต้แย้ง runtime ต้องตรวจหน้ารุ่น/runtimeเฉพาะตอน setup
- วันที่ตรวจรายงานคือ18ธ.ค.2026; ไม่เท่ากับวันที่ effective: R2 Standard เปลี่ยนสำหรับสมัครใหม่1ม.ค.2027/เดิม15มี.ค.2027; Observability pricing มีผล1ธ.ค.2026ตามประกาศ ไม่เขียนราคาอนาคตเป็นราคาที่ต้องจ่ายวันนี้
- งบ0: ไม่สมัคร paid/trial ที่ auto-convert ไม่ผูกบัตรหรือเปิด overage เพื่อทดสอบโดยถือว่าฟรี. R2 allowance ไม่ใช่ spending cap; B2/Drive ต้องตรวจพื้นที่รวม, card requirement และพฤติกรรมเมื่อเต็มในบัญชีจริงก่อนเลือก รายงานนี้ยังไม่ได้ยืนยัน card policy ด้วย signup. ตั้ง application upload/storage budget และหยุดรับเมื่อไม่พอก่อนเกิดค่าบริการ; หากไม่มีวิธีรับรองงบ0ให้กลับถามผู้ใช้เรื่องทางเลือก/ขอบเขต ไม่อัปเกรดเอง
