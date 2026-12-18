# 20 — นโยบาย backup/restore, สภาพแวดล้อม และ go-live

Type: grilling
Status: open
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

<!-- เติมเมื่อ resolved -->
