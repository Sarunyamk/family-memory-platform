# 22 — กลุ่มครอบครัว/สาขา และผู้ชมเนื้อหา

Type: grilling
Status: resolved
Blocked by: 07, 08
Created: 2026-12-18

## Question

จากข้อกำหนดใหม่ของผู้ใช้: ตระกูลใหญ่อย่าง “ยายมีลูก 5–8 คน” ต้องสามารถจัดกลุ่ม/แยกสาขาได้ เช่น `A2` = ตัวผู้ใช้และลูกหลาน และเนื้อหาประเภทกิจกรรม/ความทรงจำต้องตั้งผู้ชมได้ว่าให้ทั้งตระกูลหรือเฉพาะกลุ่ม — ต้องตัดสินรายละเอียดที่เหลือก่อนออกแบบ schema/authorization/API (HITL)

**ยืนยันแล้วโดยผู้ใช้ (2026-12-18):**
- “Public ทุกคน” = สมาชิกทุกคนในตระกูลใหญ่ ไม่ใช่บุคคลภายนอก/อินเทอร์เน็ต (public internet ยัง out of scope)
- `A2` = **กลุ่มย่อย/สาขาภายใน Family เดียว** ไม่ใช่ Family แยก
- สมาชิกหนึ่งคนอยู่ได้หลายกลุ่มพร้อมกัน

**คำถามที่ยังเปิด:**
- **กลุ่มย่อย:** สร้าง/แก้/ลบกลุ่มโดยใคร (Owner/Editor?), กลุ่มมีชื่อ/ปก/คำอธิบาย/บทบาทของตัวเองหรือไม่; กลุ่มซ้อนกันได้หรือไม่ (เช่น A2 > A2.1); กลุ่มเกิดจากการ derive จากกิ่งต้นไม้ (descendants ของคนหนึ่ง) หรือเลือกสมาชิกเอง/ทั้งสองแบบ; การเพิ่ม/ถอดสมาชิกอัตโนมัติเมื่อความสัมพันธ์เปลี่ยนหรือไม่; กลุ่มต้องมี Owner อย่างน้อยหนึ่งคนหรือไม่
- **ผู้ชมเนื้อหา:** ระดับที่ต้องมีจริง เช่น `family` (ทั้งตระกูล = “Public”), `groups` (เลือกกลุ่มย่อยได้หลายกลุ่ม), `private` (เจ้าของ/ผู้ได้รับอนุญาต); ใช้กับ Board, Story, Media, Memory, Legacy, On This Day, Time Capsule อย่างไร; ค่าเริ่มต้นของเนื้อหาใหม่; เนื้อหาหนึ่งรายการอยู่หลายกลุ่มได้หรือไม่; Viewer ในกลุ่มเห็นอะไร; สมาชิกที่อยู่หลายกลุ่มเห็นแบบ union หรือ intersection
- **ผลกระทบ:** การเชิญ/role ต่อกลุ่ม, UI สลับ Family/กลุ่ม, การค้นหา/แจ้งเตือน/On This Day ที่ต้องกรองตามกลุ่ม, การ export/ลบกลุ่ม, การย้ายสมาชิก/รวมกลุ่ม, ผลต่อผัง 300–1,000 คน 10 รุ่น
- **สิทธิ์/data model:** กลุ่มเป็น entity แยก (`FamilyGroup` + `FamilyGroupMember`?) หรือ field `groupId`; บทบาท Owner/Editor/Viewer ระดับ Family หรือกลุ่ม; ใครเห็นรายชื่อสมาชิกกลุ่ม; audit
- คำศัพท์ที่ต้องลง `GLOSSARY.md`, ADR และ test scenarios (เห็น/ไม่เห็นข้ามกลุ่ม, สมาชิกหลายกลุ่ม, กลุ่มซ้อน, เนื้อหาทั้งตระกูล vs เฉพาะกลุ่ม)

## Progress

### Role matrix (confirmed 2026-12-18)

- **7 role ที่ assign ได้:** `platform_super_admin`, `family_owner`, `group_owner`, `family_editor`, `group_editor`, `family_viewer`, `group_viewer`
- **Role เป็น additive และ scoped:** User หนึ่งคนถือหลาย role พร้อมกันได้; Member ของ Family เห็น public ของ Family ขั้นพื้นฐาน; Member ที่ไม่มี role = Viewer โดยปริยาย; Member ที่ไม่มี User login ไม่ได้
- **Platform Super Admin:** จัดการ User/Family/role ทั้งแพลตฟอร์ม; แก้เนื้อหาเฉพาะ Family ที่ตนเป็น Member/Family Owner; Family อื่นเห็น metadata/สิทธิ์; ทำแทน Family Owner ในงานบริหารได้พร้อม audit
- **Family Owner:** มีได้หลายคน; จัดการสมาชิก/สิทธิ์/สร้างกลุ่ม/assign Group Owner; แก้เนื้อหา public ของ Family + กลุ่มที่ตนเป็นสมาชิก; กลุ่มอื่นเห็น metadata/จัดการสิทธิ์ได้ แต่ไม่เห็นเนื้อหา
- **Group Owner:** 1 คนต่อกลุ่ม; จัดการสมาชิก/สิทธิ์/เนื้อหาในกลุ่ม; ไม่สร้าง User
- **Editor:** เพิ่ม/แก้เนื้อหาตาม scope; แก้โปรไฟล์/Storybook ตัวเอง + Member ที่ตัวเองเพิ่ม; แก้ board ที่เห็น; ไม่จัดการ role; Group Editor จำกัดเฉพาะกลุ่มที่ตนเป็นสมาชิก
- **Viewer:** อ่านอย่างเดียวตาม scope

รายละเอียด: `GLOSSARY.md`, `docs/adr/0004-role-hierarchy-and-scoping.md`

### ยังเปิดก่อน resolved

- กฎ `private` (เจ้าของ + allowlist; owner/super admin เห็นหรือไม่; break-glass)
- Permission Matrix ฉบับเต็ม (capability ใดให้ role ไหน; รายละเอียดต่อ ticket 09)
- การสร้าง Family ใหม่: Family แรกฟรี, Family เพิ่มเติมต้องได้สิทธิ์จากใคร, Family ใหม่ผูกกับเดิมหรือไม่

## Answer

ปิด ticket 22 แล้ว (2026-12-18) — ข้อสรุปหลัก:

- **โครงสร้างกลุ่ม:** `FamilyGroup` อยู่ภายใน **Family** เดียว กลุ่มแบนไม่ซ้อนกัน มี `name` (บังคับ) + `description` (ไม่บังคับ) ไม่มีภาพปก; สมาชิกกลุ่มเลือกเองแบบ manual พร้อมทางลัดเพิ่มทั้งสาขาครั้งเดียว แต่ไม่ sync อัตโนมัติเมื่อความสัมพันธ์เปลี่ยน; Member หนึ่งคนอยู่ได้หลายกลุ่ม; กลุ่มเป็นเพียงชุดสมาชิกสำหรับผู้ชม/ตัวกรอง ไม่ใช่พื้นที่ทำงานแยก
- **Group Owner:** 1 คนต่อกลุ่ม ต้องเป็น Member ที่ผูก User; จัดการสมาชิก/สิทธิ์/เนื้อหาในกลุ่ม; เพิ่มได้เฉพาะ Member/User ที่อยู่ใน Family ใหญ่แล้ว; ไม่สร้าง User; Family Owner หรือ Platform Super Admin เป็นผู้สร้างกลุ่มและ assign Group Owner
- **Role (7 scope):** `platform_super_admin`, `family_owner`, `group_owner`, `family_editor`, `group_editor`, `family_viewer`, `group_viewer`; User ถือหลาย role พร้อมกันได้; Member ที่ไม่มี role = Viewer โดยปริยาย; Member ที่ไม่มี User login ไม่ได้ (รายละเอียดใน ADR-0004)
- **ขอบเขตการเห็น:** Platform Super Admin แก้เนื้อหาเฉพาะ Family ที่ตนเป็น Member/Family Owner (Family อื่นเห็น metadata/สิทธิ์) และทำแทน Family Owner ในงานบริหารได้พร้อม audit; Family Owner มีได้หลายคน เห็น/แก้เนื้อหา public ของ Family + กลุ่มที่ตนเป็นสมาชิก (กลุ่มอื่นเห็น metadata/จัดการสิทธิ์ได้ แต่ไม่เห็นเนื้อหา); Group Owner เห็น/แก้ทุกเนื้อหาในกลุ่ม (ยกเว้น private); Editor แก้เนื้อหาตาม scope + โปรไฟล์/Storybook ตัวเองและ Member ที่ตัวเองเพิ่ม + แก้ board ที่เห็น; Group Editor เพิ่ม event/ความทรงจำได้ภายในกลุ่ม; Viewer อ่านอย่างเดียว
- **ผู้ชม 3 ระดับ:** `family` (ทั้งตระกูล) / `groups` (เลือกกลุ่มได้หลายกลุ่ม) / `private` (เจ้าของ + allowlist); ค่าเริ่มต้น `family`; อยู่หลายกลุ่มเห็นแบบ union (อยู่กลุ่มใดกลุ่มหนึ่งก็เห็น); UI ใช้ “ทั้งตระกูล” / “เฉพาะกลุ่ม” / “เฉพาะผู้ที่เลือก”
- **ขอบเขตผู้ชม:** ใช้กับ Memory Boards, ความทรงจำ, Living Stories, Family Legacy, Time Capsule, Media; Member Profile และผังเห็นได้ทุกคนใน Family; On This Day/search/แจ้งเตือนกรองตามผู้ชมของเนื้อหาต้นทาง
- **`private`:** เห็นเฉพาะเจ้าของ + allowlist; Group Owner, Family Owner และ Platform Super Admin ไม่เห็นผ่าน UI ปกติ; break-glass เพื่อความปลอดภัย/กฎหมายต้องมี audit และแจ้งเจ้าของ; ไม่ปรากฏใน search/On This Day/แจ้งเตือนของคนอื่น
- **ลบกลุ่ม:** ถ้ามีเนื้อหาใด ๆ อ้างอิง (event, video, story, board, memory, media, legacy, capsule) ให้บล็อกและแสดงรายการ; ถ้าไม่มีเนื้อหาอ้างอิงลบได้ทันที; การลบกลุ่มไม่ลบ Member/เนื้อหา/สื่อ; ถอด Member ออกจากกลุ่มแล้วสิทธิ์เห็นเนื้อหากลุ่มนั้นหายทันที
- **สร้าง Family ใหม่:** Family แรกสร้างได้เองและผู้สร้างเป็น Family Owner; Family เพิ่มเติมต้องได้สิทธิ์ `canCreateFamily` จาก Family Owner หรือ Platform Super Admin; Family ใหม่เป็นอิสระ ไม่ผูก parent-child; ผู้สร้างเป็น Family Owner; คัดลอกโปรไฟล์ได้แบบ manual — **ทับ ticket 07/ADR-0001 เดิมที่ให้ทุก User สร้างได้ไม่จำกัด**
- **Permission Matrix:** ใช้ role เป็น preset + Owner ปรับ capability รายคนได้ (view อย่างเดียว, แก้ Life Book ตัวเอง, เพิ่ม event/ความทรงจำ, แก้เนื้อหาผู้อื่น, จัดการสมาชิก/กลุ่ม, สร้าง Family ใหม่); matrix ฉบับเต็ม + test cases → ticket 09
- **Test scenarios ที่ต้องมี:** เห็น/ไม่เห็นข้ามกลุ่ม, สมาชิกหลายกลุ่มแบบ union, เนื้อหาอยู่หลายกลุ่ม, private กับ owner/admin, สมาชิกไม่มี User, Group Owner จัดการกลุ่ม, ลบกลุ่มที่มี/ไม่มีเนื้อหาอ้างอิง, สร้าง Family ใหม่โดยไม่มีสิทธิ์, role ซ้อนหลายระดับ

อ้างอิง: `GLOSSARY.md`, `docs/adr/0001-family-scoped-member-identity.md` (ปรับ), `docs/adr/0004-role-hierarchy-and-scoping.md`, `docs/adr/0005-family-groups-audience-and-family-creation.md`
