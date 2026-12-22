# ผู้ดูแลระบบและผู้ถือกุญแจสำรอง — เจ้าของโปรเจกต์ถือคนเดียวใน v1

วันที่: 2026-12-22; สถานะ: ผู้ใช้ยืนยัน 2026-12-22 (Ops20/ADR-0035)

## ข้อตัดสินใจ

- **Project Owner (ผู้ใช้) เป็นผู้ถือบัญชีและคีย์ทั้งหมดแต่เพียงผู้เดียวใน v1** (GitHub, Vercel, Cloudflare, Neon และ env/secret ของแต่ละ environment).
- Agent เตรียมคู่มือ/runbook/checklist และเขียนโค้ดที่อ่านค่าจาก env เท่านั้น; จะเข้าถึง/ตั้งค่าบัญชีหรือ resource เมื่อผู้ใช้ให้สิทธิ์ (เช่น เชื่อม MCP/ให้คีย์ผ่านช่องทางที่ปลอดภัย) และไม่เก็บ secret ใน repo/log/แชต.
- ไม่มีผู้ถือกุญแจสำรอง/ผู้ดูแลร่วมคนที่สองใน v1; การกู้คืนฉุกเฉินทำตาม offline recovery/restore runbook ที่ผู้ใช้เป็นผู้ดำเนินการด้วยสิทธิ์เจ้าของบัญชี พร้อม audit/บันทึกเหตุการณ์; ไม่มี break-glass ในแอป.
- การเปลี่ยนเป็นผู้ดูแล/ผู้ถือกุญแจหลายคนต้องมี ADR และขั้นตอน custody ใหม่ก่อน.

## ผลตามมา

- อัปเดต [ops-go-live-draft.md](../ops-go-live-draft.md) (Operator/key custody/go-live), [phase0-proof-plan-draft.md](../phase0-proof-plan-draft.md) §9, [tech-stack.md](../tech-stack.md) §2 และ [STATUS.md](../STATUS.md); ยังต้องพิสูจน์ backup/restore drill ตาม OQ-12/Ops20/QA21.
- **ไม่มี runtime/backup proof; ไม่ resolve ticket 20; ไม่เริ่ม code.**
