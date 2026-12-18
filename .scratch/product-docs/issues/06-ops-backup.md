# 06 — ตรวจสอบ backup/restore, observability และ ops บน free tier

Type: research
Status: resolved
Blocked by: none
Created: 2026-12-17

## Progress

- Owner: research_ops (subagent, coordinated by main agent)
- Claimed: 2026-12-18
- Scope: official-source backup/restore/observability research under zero-budget requirement; no paid subscriptions
- Completed: 2026-12-18 — official-source coverage recorded; no signup/payment/setup or provider selection
- Next action: ops decision owner confirms operator/capacity/destination and proves RPO/RTO by restore drill before pilot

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

ผลวิจัยและ official URLs/วันที่ตรวจอยู่ที่ [06-ops-backup research](../research/06-ops-backup.md) ครบ Neon, R2, Vercel, external backup, monitoring และ baseline 0 บาท

- Neon Free PITR 6 ชั่วโมง/1 GB changes + 1 manual snapshot ไม่ใช่30วัน; ต้องมี dump/media นอก provider. R2 bucket ที่สองไม่ใช่ independent provider และไม่มี native S3 versioning/replication
- Vercel runtime logs Hobby 1 ชั่วโมง/ไม่มี Drains; deployment rollback ไม่กู้ DB. Cron legacy แล้ว มี Schedules beta/free allowance ต้องประเมินแยก
- 30วันกับ weekly×4 ไม่เท่ากันทุกช่วง ต้องเก็บตามอายุ/อย่างน้อย5จุดรายสัปดาห์ ไม่เปลี่ยน ADR เอง
- RPO7วัน/RTO24ชั่วโมงมีทางทำภายใต้งบ0เมื่อข้อมูล/พื้นที่เดิมพอและมี operator แต่ยังไม่ผ่านจนยืนยัน capacity/key recovery/คนรับผิดชอบและ restore drill; unknowns ส่งต่อ ops/delivery ไม่ถือว่า blocker ต่อการปิด research
