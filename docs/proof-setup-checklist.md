# Checklist เตรียมบัญชี/สิทธิ์เพื่อเริ่มพิสูจน์ (สำหรับเจ้าของโปรเจกต์)

อัปเดต 2026-12-23 — ใช้คู่กับ [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md) และ [proof-evidence-log.md](proof-evidence-log.md). **ผู้ใช้เป็นเจ้าของบัญชี/คีย์ทั้งหมดตาม [ADR-0043](adr/0043-single-owner-custody-and-operator.md); ห้ามส่งรหัสผ่าน/คีย์/connection string ในแชตหรือ commit ลง repo; งบ 0 บาท ไม่สมัคร/อัปเกรด paid plan.**

## สถานะก่อนหน้า (2026-12-22; บันทึกประวัติ — ปัจจุบันดูหัวข้อ 2026-12-23 ด้านบน)

- เริ่ม PROOF-02/05 บางส่วนในโฟลเดอร์ proof นอก repo แล้ว (ไม่ได้แตะ repo/ไม่ได้สร้าง resource คลาวด์): EV-001–EV-004 ใน [proof-evidence-log.md](proof-evidence-log.md).
- ตอนนั้นยังไม่มีบัญชี/โปรเจกต์/resource บน Vercel, Cloudflare หรือ Neon และยังไม่เชื่อม MCP; ปัจจุบันเชื่อมแล้วแต่ยังไม่มีโปรเจกต์ proof ใหม่/R2 (ดูสถานะ 2026-12-23).

## สถานะล่าสุด (2026-12-23)

- **MCP เชื่อมแล้วทั้ง 3:** Cloudflare, Vercel, Neon ผ่าน Orca/OpenCode.
- ตรวจแบบอ่านอย่างเดียว: Vercel team = **Hobby**; Neon org = **Free** แต่ `managed_by: vercel` (มี 2 โปรเจกต์เดิม มีข้อมูล ~31MB — ห้ามแตะ) → สร้างโปรเจกต์ใหม่ผ่าน MCP ไม่ได้; Cloudflare เปิด Worker เดิมไว้ 1 ตัว, **R2 ยังไม่เปิด**, DO namespace = 0 และ OAuth ยังไม่มีสิทธิ์ `billing:read`/เขียน.
- **สิ่งที่คุณต้องทำต่อ (เร่งด่วน 2 ข้อ):**
  1. **Neon:** ใน Vercel Dashboard → Storage (หรือ Integrations → Neon → Create/Add database) สร้าง database ใหม่ชื่อ **`family-memory-proof`** เลือก region **Singapore** และแผน **Free** (ข้าม connect project ได้); หรือถ้าใช้ Neon Console ให้สร้าง org ใหม่แบบ Neon-managed ก่อนแล้วสร้าง project ฟรีชื่อเดียวกัน.
  2. **Cloudflare:** เปิด **R2** ใน Dashboard (ถ้าขอผูกบัตร ทำได้เฉพาะเงื่อนไข 1A/ไม่มีค่าใช้จ่าย; ห้ามสมัคร/อัปเกรด paid) แล้วแจ้งผม; ถ้าต้องการให้ผมสร้าง bucket/DO และอ่าน usage เอง ให้ reconnect Cloudflare MCP แล้วเลือกสิทธิ์ที่มากขึ้น (หรือให้ API token แบบจำกัดสิทธิ์ผ่าน env/secret — ห้ามส่งในแชท).
- ยังไม่มีบัญชี/โปรเจกต์ proof ใหม่ถูกสร้าง; ยังไม่ผ่าน PROOF-03/01/04/06/07.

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
