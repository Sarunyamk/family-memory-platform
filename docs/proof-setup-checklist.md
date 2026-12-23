# Checklist เตรียมบัญชี/สิทธิ์เพื่อเริ่มพิสูจน์ (สำหรับเจ้าของโปรเจกต์)

อัปเดต 2026-12-22 — ใช้คู่กับ [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md) และ [proof-evidence-log.md](proof-evidence-log.md). **ผู้ใช้เป็นเจ้าของบัญชี/คีย์ทั้งหมดตาม [ADR-0043](adr/0043-single-owner-custody-and-operator.md); ห้ามส่งรหัสผ่าน/คีย์/connection string ในแชตหรือ commit ลง repo; งบ 0 บาท ไม่สมัคร/อัปเกรด paid plan.**

## สถานะปัจจุบัน (2026-12-22)

- เริ่ม PROOF-02/05 บางส่วนในโฟลเดอร์ proof นอก repo แล้ว (ไม่ได้แตะ repo/ไม่ได้สร้าง resource คลาวด์): EV-001–EV-004 ใน [proof-evidence-log.md](proof-evidence-log.md).
- ยังไม่มีบัญชี/โปรเจกต์/resource บน Vercel, Cloudflare หรือ Neon; ยังไม่เชื่อม MCP.
- ขั้น PROOF-01/03/04/06/07 ที่เหลือต้องใช้บัญชี/ฐานข้อมูล/พื้นที่จริง (ฟรี) ของคุณ.

## สิ่งที่ต้องเตรียม (ทำเท่าที่พร้อม ทีละข้อ)

1. **Vercel (Hobby ฟรี)** — สมัคร/เข้าสู่ระบบด้วย GitHub; ใช้ plan Hobby เท่านั้น; ยังไม่ต้อง deploy อะไร.
2. **Cloudflare (Free)** — สมัคร/เข้าสู่ระบบ; เปิดใช้งาน R2 และ Workers/Durable Objects ตามที่ระบบให้ทำ; **ถ้ามีการขอผูกบัตร ให้ใช้ได้เฉพาะกรณี 1A (ไม่ถูกเรียกเก็บ) และไม่เปิด paid plan/auto-upgrade**; ตั้ง alert/guard ตามที่ทำได้; ยังไม่ต้องสร้าง bucket/project จนกว่าจะตกลงชื่อกับ agent.
3. **Neon (Free)** — สมัคร/เข้าสู่ระบบ; สร้าง project ฟรีสำหรับ proof (แยกจาก production); ยังไม่ต้องใส่ข้อมูลจริง; เก็บ connection string ไว้ใน secret/env ไม่ส่งในแชต.
4. **การเชื่อม MCP/สิทธิ์ให้ agent (เมื่อพร้อม):** เปิด MCP ของ Cloudflare/Neon ให้ OpenCode ใช้ หรือตกลงวิธีส่งค่าผ่าน env/secret ที่ปลอดภัย; agent จะสร้างเฉพาะ resource ฟรีที่ระบุใน proof plan และรายงานก่อน/หลัง.
5. **การยืนยันขอบเขต:** ตอบว่า “พร้อมเริ่มใช้บัญชีฟรี” และยืนยันว่าจะไม่มี paid plan/auto-upgrade; ถ้ามีขั้นที่ระบบบังคับผูกบัตร (เช่น R2) ให้ทำตามเงื่อนไข 1A หรือแจ้ง agent ก่อน.

## สิ่งที่ agent จะทำเมื่อได้สิทธิ์

- PROOF-01: โปรเจกต์ proof auth บน Neon branch + ทดสอบ no-email/invite/passphrase ไทย/session/revoke/rate limit; ถ้า no-email ไม่ผ่านตาม ADR-0009 จะหยุดและถามก่อนเปลี่ยนวิธี/library.
- PROOF-03: อ่าน quota/console จริง บันทึกตัวเลข/วันที่; วัด bytes/โควตากับ workload สังเคราะห์ (10 editors/บอร์ด, 30 บัญชี/12 คน, 1 Family/3 กลุ่ม).
- PROOF-04: ทดลอง backup/restore/drill ตาม OQ-12 (5 weekly ≥30 วัน) โดยไม่ใช้ paid feature.
- PROOF-05–07: ทดสอบ HEIC/MP4/Sharp/FFmpeg, realtime 10 editors, Schedules/Neon/CI กับของจริง.

- **เอกสารนี้ไม่ใช่หลักฐานว่า proof ผ่าน; ยังไม่ resolve ticket 19/20/21 และไม่ใช่ Phase 0 exit.**
