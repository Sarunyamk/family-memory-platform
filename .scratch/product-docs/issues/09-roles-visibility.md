# 09 — บทบาท การมองเห็น และการเข้าถึงข้อมูลอ่อนไหว

Type: grilling
Status: resolved
Blocked by: 07, 08, 22
Created: 2026-12-17

## Question

กำหนด authorization model ให้ครบทุกโมดูล (HITL):

- ตารางสิทธิ์ของ Owner / Editor / Viewer ต่อการกระทำหลัก: จัดการ Family, เชิญ/ลบ/เปลี่ยนบทบาท, สร้าง/แก้ Member และ Relationship, จัดการสื่อ, สร้าง/แก้/เผยแพร่ Board/Story/Legacy, เปิด Capsule, export, ลบ, โอนสิทธิ์; อะไรที่ Viewer ทำได้/ไม่ได้ และ Editor ทำได้ทุกอย่างหรือมีข้อยกเว้น
- ระดับ visibility ที่ต้องมีจริง: `family` (สมาชิกในครอบครัวเห็น) vs `private` (เจ้าของ/ผู้ที่ได้รับอนุญาต) — ต้องมีระดับอื่น เช่น `selected users`, `viewer-only`, `hidden` หรือไม่; ใช้กับ Board, Story, Media, Memory, Legacy, Capsule อย่างไร; “ผู้ที่ได้รับอนุญาต” เลือกเป็น User ใน Family เท่านั้นหรือรวม Member ที่ไม่มีบัญชี
- ข้อมูลอ่อนไหว: วันเกิด/วันเสียชีวิตเก็บเฉพาะปี พ.ศ. (ไม่มีวัน/เดือนในระบบ) — ข้อมูลอ่อนไหวที่เหลือคือข้อมูลติดต่อ/บัญชี, ภาพ/เสียง/วิดีโอส่วนตัว/เนื้อหา private/กลุ่มย่อย, ความทรงจำ/แคปซูล, การซ่อนไม่ให้ปรากฏใน On This Day/บอร์ดแชร์/ลิงก์; ต้องมีเกณฑ์ว่าใครเห็นปีเกิด/ปีเสียชีวิตและเนื้อหาที่ tag
- ความหมายของ 401/403/404, signed URL อายุสั้น, การปฏิเสธ cross-family IDOR, การตรวจสิทธิ์ทุก API และ realtime room; Viewer ดูบอร์ดสดได้เฉพาะบอร์ดที่มองเห็น
- audit log: บันทึกใครเข้าถึง/แก้ข้อมูลอ่อนไหวหรือไม่, ใครดูได้, เก็บนานเท่าใด (ประสาน ticket 10)
- ข้อตัดสินใจที่ต้องเป็น ADR และ permission matrix สำหรับเอกสาร final

## Answer

ปิด ticket 09 แล้ว (2026-12-18) — ข้อสรุปหลัก:

### Permission Matrix v1

**ระดับ Family**

| การกระทำ | Super Admin | Family Owner | Family Editor | Viewer |
|---|---|---|---|---|
| ตั้งค่า/ลบ/โอน Family | ✅ | ✅ | ❌ | ❌ |
| แต่งตั้ง/ถอด Family Owner/Editor/Viewer | ✅ | ✅ | ❌ | ❌ |
| สร้าง/เชิญ User | ✅ | ❌ (ขอให้ Super Admin เชิญ; เพิ่ม User ที่มีแล้วได้) | ❌ | ❌ |
| เพิ่ม/ถอด Member หรือ User ใน Family | ✅ | ✅ | เพิ่ม Member ได้ / ถอดไม่ได้ | ❌ |
| แก้ Member Profile | ✅ (เมื่อเป็น member) | ✅ | ตัวเอง + Member ที่ตัวเองเพิ่ม | ❌ |
| เพิ่ม/แก้ Relationship | ✅ (เมื่อเป็น member) | ✅ | ✅ | ❌ |
| สร้าง/ลบ Family Group + assign Group Owner | ✅ | ✅ | ❌ | ❌ |
| สร้าง/แก้เนื้อหา public ของ Family | ✅ (เมื่อเป็น member) | ✅ | ✅ | ❌ |
| Publish Story/Legacy | ✅ (เมื่อเป็น member) | ✅ | ✅ (ของที่แก้ได้) | ❌ |
| Export/Delete Family | ✅ (ตามกฎด้านล่าง) | ✅ | ❌ | ❌ |
| ดู Audit Log | ✅ | ✅ (เฉพาะ Family ตัวเอง) | ❌ | ❌ |

**ระดับ Family Group**

| การกระทำ | Group Owner | Group Editor | Group Viewer | Family Owner (ไม่เป็นสมาชิก) |
|---|---|---|---|---|
| จัดการสมาชิก/สิทธิ์ในกลุ่ม | ✅ | ❌ | ❌ | ✅ (metadata/สิทธิ์เท่านั้น) |
| แก้ชื่อ/คำอธิบาย/ลบกลุ่ม | ✅ | ❌ | ❌ | ✅ (metadata/สิทธิ์เท่านั้น) |
| สร้าง/แก้/ลบ/Publish เนื้อหาในกลุ่ม | ✅ | ✅ | ❌ | ❌ |
| ดูเนื้อหาในกลุ่ม | ✅ | ✅ | ✅ | ❌ |
| assign Group Editor/Viewer | ✅ | ❌ | ❌ | ✅ |

- **Capability override:** Family Owner/Super Admin ปรับ capability รายคนได้ แต่ให้เกินระดับ/ขอบเขตของตัวเองไม่ได้ (Family Owner ให้สิทธิ์ระดับ Platform ไม่ได้; Group Owner ให้สิทธิ์ระดับ Family ไม่ได้); role เป็น preset; ทุกการเปลี่ยนมี audit
- **สร้าง/เชิญ User (Q2 = A):** Platform Super Admin เท่านั้นสร้าง/เชิญ User ใหม่; Family Owner/Group Owner เพิ่ม User ที่มีอยู่แล้วเข้า Family/กลุ่ม และส่งคำขอให้ Super Admin เชิญได้ — ทับ SRS เดิมที่ให้ Owner เชิญเอง
- **Private allowlist (Q3 = A):** เลือกเฉพาะ Member ที่ผูก User แล้ว เป็นรายบุคคล ต้องอยู่ใน Family เดียวกัน; Member ที่ไม่มี User เพิ่มไม่ได้; ให้ทั้งกลุ่มใช้ `groups` ไม่ใช่ `private`
- **ข้อมูลอ่อนไหว (Q4 = yes):** สมาชิกทุกคนใน Family (รวม Viewer) เห็น Member Profile (ชื่อเล่น ฉายา ปีเกิด/ปีเสียชีวิตเป็นปี พ.ศ. สถานะชีวิต งานอดิเรก คำพูดติดปาก อาชีพ ประวัติย่อ ภาพ) และผัง; อีเมล/ข้อมูลบัญชี User เห็นเฉพาะเจ้าของ + Super Admin; ไม่มีข้อมูลการเงิน/เลขบัตร/สุขภาพ; ไม่มี field-level hiding ใน v1 (consent อยู่ใน ticket 10)
- **401/403/404 + signed URL (Q5 = yes):** 401 = ยังไม่ login; 403 = login แล้วแต่ role ไม่มีสิทธิ์บน resource ที่มองเห็นได้; 404 = ไม่มี resource / ต่าง Family / ถูกซ่อนด้วย visibility; signed URL ออกหลังตรวจ session + visibility, อายุ ≤ 5 นาที, ต้นฉบับ/preview/thumbnail เงื่อนไขเดียวกัน, ห้าม public URL
- **Realtime room (Q6 = yes):** ตรวจ session + Family membership + Board visibility + role ทุกครั้ง; Viewer read-only; Editor แก้ได้เมื่อมีสิทธิ์; private board เฉพาะเจ้าของ/allowlist; เปลี่ยน role/visibility หรือถูกถอดจากกลุ่ม → ตัดสิทธิ์ทันที; presence/cursor เห็นเฉพาะสมาชิกใน room; ไม่มี anonymous
- **Audit log (Q7 = yes):** log เปลี่ยน role/permission, เพิ่ม/ถอดสมาชิก, สร้าง/ลบกลุ่ม, เปลี่ยน allowlist, publish/unpublish/delete, export/delete Family, เปิด Capsule, break-glass private, invite/accept/revoke; ไม่ log การอ่านเนื้อหาปกติทุกครั้งใน v1; ดูได้เฉพาะ Super Admin (ทั้งหมด) + Family Owner (เฉพาะ Family ตัวเอง); retention → ticket 10
- **Export/Delete/โอน ownership (Q8 = yes):** Export = Family Owner + Super Admin โดยกรองตาม visibility ของผู้ขอ (private คนอื่นไม่ถูกรวม); Delete = Family Owner + Super Admin soft delete ก่อน purge ตาม ticket 10; โอน/แต่งตั้ง Family Owner = Family Owner คนปัจจุบัน + Super Admin และต้องมี Family Owner เหลือ ≥ 1 คน; สมาชิกออกเองได้ แต่ Family Owner คนสุดท้ายออกไม่ได้จนกว่าจะโอน; Group Owner โอนให้สมาชิกในกลุ่มได้ และ Family Owner/Super Admin assign แทนได้

อ้างอิง: `GLOSSARY.md`, `docs/adr/0004-role-hierarchy-and-scoping.md`, `docs/adr/0005-family-groups-audience-and-family-creation.md`, `docs/adr/0006-authorization-permission-matrix-and-audit.md`
