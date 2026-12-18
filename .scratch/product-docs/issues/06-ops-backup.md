# 06 — ตรวจสอบ backup/restore, observability และ ops บน free tier

Type: research
Status: open
Blocked by: none
Created: 2026-12-17

## Question

ตรวจสอบความเป็นไปได้ของ ops baseline สำหรับผลิตภัณฑ์ที่ใช้ Neon Postgres (free), Vercel, Cloudflare R2, Better Auth และ managed realtime:

- **Neon:** backup history/PITR/restore/branching ที่มีใน free tier, retention, ข้อจำกัดการ restore, connection pooling
- **Cloudflare R2:** versioning, object lifecycle, replication, audit/logging, quota และค่าใช้จ่าย
- **Vercel:** log retention, runtime logs, analytics, cron, env/secret management, deployment protection/rollback ในแผนที่เหมาะสม
- **External backup:** เป้าหมายสำรองภายนอกสำหรับ database dump + media manifest/files (เช่น R2 อีก bucket/provider, GitHub Actions artifact, Backblaze B2, Google Drive? ประเมินเฉพาะตัวที่เหมาะและมี free tier) และวิธีทำ restore drill โดยไม่ฝืนข้อจำกัด license/security
- **Observability/alerting:** error tracking (Sentry หรืออื่น), uptime monitoring, log drain, storage budget alert, แจ้งเตือน quota — free tier ที่ใช้ได้จริงและข้อจำกัด
- **ข้อเสนอ baseline** ที่ทำให้ RPO 7 วัน / RTO 24 ชม. (เป้าหมาย proposed) ทำได้จริงหรือต้องปรับ, ระบุสิ่งที่ต้องจ่ายเงินและทางเลือกฟรี

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/06-ops-backup.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

<!-- เติมเมื่อ resolved -->
