# Checklist เตรียมบัญชี/สิทธิ์เพื่อเริ่มพิสูจน์ (สำหรับเจ้าของโปรเจกต์)

> **สถานะเอกสาร (2026-12-26):** checklist นี้เป็นเอกสารเตรียม Phase 0 (historical); ปัจจุบัน MCP เชื่อมแล้วและ proof บางส่วนรันแล้ว — สถานะ/หลักฐานปัจจุบันดู [proof-evidence-log](proof-evidence-log.md) · [STATUS](STATUS.md) · [work-plan](work-plan.md); production/proof env, HEIC/device, deploy, backup/restore drill ยังเป็นงานเปิดตาม OPEN-02/OPEN-05.

อัปเดต 2026-12-23 — ใช้คู่กับ [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md) และ [proof-evidence-log.md](proof-evidence-log.md). **ผู้ใช้เป็นเจ้าของบัญชี/คีย์ทั้งหมดตาม [ADR-0043](adr/0043-single-owner-custody-and-operator.md); ห้ามส่งรหัสผ่าน/คีย์/connection string ในแชตหรือ commit ลง repo; งบ 0 บาท ไม่สมัคร/อัปเกรด paid plan.**

## สถานะก่อนหน้า (2026-12-22; บันทึกประวัติ — ปัจจุบันดูหัวข้อ 2026-12-23 ด้านบน)

- เริ่ม PROOF-02/05 บางส่วนในโฟลเดอร์ proof นอก repo แล้ว (ไม่ได้แตะ repo/ไม่ได้สร้าง resource คลาวด์): EV-001–EV-004 ใน [proof-evidence-log.md](proof-evidence-log.md).
- ตอนนั้นยังไม่มีบัญชี/โปรเจกต์/resource บน Vercel, Cloudflare หรือ Neon และยังไม่เชื่อม MCP; ปัจจุบันเชื่อมแล้วแต่ยังไม่มีโปรเจกต์ proof ใหม่/R2 (ดูสถานะ 2026-12-23).

## สถานะล่าสุด (2026-12-23)

- **MCP เชื่อมแล้วทั้ง 3:** Cloudflare, Vercel, Neon ผ่าน Orca/OpenCode.
- **Cloudflare:** bucket `family-memory-platform` สร้างแล้ว — private (`r2.dev` ปิด, custom domains 0, CORS ไม่มี), Standard/APAC, objects 0; subscription: Workers Free Active + R2 usage-based ("R2 Paid") — ตรวจ Invoices/Usage ให้เห็น $0 และเปิด Alerts; MCP อ่าน billing ไม่ได้จนกว่าจะ reconnect สิทธิ์.
- **Neon:** โปรเจกต์ **`family-memory-platform`** (`plain-cherry-61906954`) สร้างแล้วใน org free — region US East (Ohio), PG18, 0.25 CU, usage 0; โปรเจกต์เดิมไม่ถูกแตะ (ต่างจาก Singapore ที่ตั้งใจ; ใช้ proof ได้ แต่ก่อน production ควรพิจารณา region).
- **Vercel:** team = **Hobby** (4 โปรเจกต์เดิม ไม่แตะ).
- **EV-009:** มี [proof-evidence-log.md](proof-evidence-log.md) EV-009 — ทดสอบ FFmpeg/ffprobe บน Windows สร้าง/ตรวจ H.264+AAC และดึง poster ได้ แต่ไบนารีปี 2018 + GPL ต้องเลือก build ใหม่/license review; HEIC ใช้ heic-convert ได้บางส่วน; ยังต้องทดสอบไฟล์จริง/ขนาด/เวลา/Vercel. **ยังไม่ผ่าน PROOF-05.**
- **EV-010:** มี [proof-evidence-log.md](proof-evidence-log.md) EV-010 — R2 smoke put/list/delete ผ่าน (bucket กลับ 0 objects); pg_dump custom 11,703 bytes/AES-GCM/restore ลงฐานข้อมูลแยก `proof_restore_034927` ผ่าน; ยังไม่ทดสอบ rotate 5 weekly ≥30 วัน/upload สำรองขึ้น R2/operator/key custody/restore drill. **PROOF-03/04 ยังไม่ผ่านเต็ม.**
- **ขั้นต่อไปของผม (PROOF-01 gaps/03/04/06):** ต่อด้วย Origin middleware/login CSRF, shared rate-limit storage, recovery/invite tables, dual session policy; ทดสอบ DO realtime 10 editors; และเก็บหลักฐาน quota/usage/backup rotation ในขั้นถัดไป (Cloudflare Full access เปิดอยู่ชั่วคราว; billing ยังต้องดูหน้าเว็บ).
- ยังไม่มีผลรัน PROOF-03/04/06/07; ยังไม่ผ่าน Phase 0 gate.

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
