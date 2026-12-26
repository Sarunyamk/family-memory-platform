# วงจรบัญชี คำเชิญ Family และกลุ่มย่อย

> **สถานะเอกสาร (2026-12-26):** v1 frozen specification ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) — เอกสารนี้เป็นข้อกำหนด/แนวทาง ไม่ใช่สถานะงานปัจจุบัน; ถ้อยคำเช่น “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่ freeze” ในเนื้อหาเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze. สถานะ implement และงานที่เหลือดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

สถานะ: รวมคำตอบที่ยืนยันใน Phase 0.2 วันที่ 2026-12-18; อ่านร่วมกับ [authentication](authentication.md), [requirements](requirements.md) และ ADR-0001/0004–0013 ไม่ใช่การเลือก library หรือเริ่ม code

## ขอบเขตและสถานะที่แยกกัน

| เรื่อง | ความหมาย |
| --- | --- |
| User / credential / session | บัญชีเข้าใช้หนึ่งคน; local login/invite/recovery ตาม authentication ไม่ต้องมี email/LINE |
| Member | ข้อมูลบุคคลใน Family; ไม่จำเป็นต้องมี User และคนเดียวกันในอีก Family เป็น record แยก |
| Family membership/role | สิทธิ์เข้าตระกูลหนึ่งที่แยกจากการมีบัญชี login; login สำเร็จไม่ให้เข้า Family ที่ถูกถอดแล้ว |
| Family Group membership/role | ศูนย์หรือหลายกลุ่มภายใน Family เดียว; ไม่ใช่พื้นที่ Family ซ้อนกัน |
| Inactive User | เข้าใช้ไม่ได้/ตัด sessions แต่ข้อมูล/linkage/roles/เนื้อหาเดิมคงอยู่; กู้รหัสไม่ทำให้กลับ Active เอง |
| Family Creation Permission | หนึ่งการอนุญาตใช้สร้าง Family เพิ่มหนึ่งรายการ ไม่หมดอายุเองก่อนใช้/ถูกถอน |

## ใครทำอะไร

- Super Admin สร้าง/เชิญ User ใหม่ จัดการสถานะบัญชีและ platform roles ตาม scope เดิม; ผู้ใช้เป็น Super Admin เพียงคนเดียวก่อน
- Family Owner จัดการสมาชิก/role/กลุ่มและเชิญเฉพาะ User ที่มีอยู่แล้วเข้า Family ของตน; Group Owner เพิ่มคนในกลุ่มได้เฉพาะคนที่เป็นสมาชิก Family นั้นแล้ว ไม่สร้าง User หรือขยายสิทธิ์ไป Family อื่น
- การกำหนด role/capability ทำได้ไม่เกินระดับ/scope ของผู้ให้ตาม ADR-0006; precedence ของ overrides ที่ยังเปิดอยู่ใน OQ-02 ให้ปิดใน API/authorization contract ไม่เดาคำตอบจาก flow คำเชิญ
- การผูก User ↔ Member ต้องเลือก record ใน Family ที่ถูกต้อง ไม่มี global Person หรือจับคู่จากชื่อเล่นที่อาจซ้ำเพียงอย่างเดียว; target User/Member/Family และสิทธิ์เชิญเป็นข้อมูลที่ server ตรวจ ไม่เปิดให้ผู้รับเลือกข้าม record จาก URL

## เชิญ User ใหม่/ที่มีบัญชีแล้ว

1. เลือกผู้รับ/Member และ Family/role ที่ผู้เชิญมีสิทธิ์ให้; Member ไม่มี User ให้ส่งคำขอ Super Admin สร้าง User ไม่ให้ Owner สร้างเอง
2. ออกคำเชิญรายคน อายุ 24 ชั่วโมง ใช้ครั้งเดียว มีการเพิกถอน/ออกใหม่โดยทำให้ของเดิมใช้ไม่ได้; ไม่ส่งอีเมล/SMS อัตโนมัติ และไม่ทำ public guest link
3. User ใหม่ใช้ activation code ที่แจ้งแยกจากลิงก์ ตั้ง passphrase และเปิดใช้ตาม authentication; User เดิมใช้บัญชีเดิมยืนยัน ไม่ตั้ง/รีเซ็ตรหัสเดิมเพียงเพราะถูกเชิญอีก Family
4. ให้ผู้รับเห็นชื่อเล่น/Member/Family และบทบาทที่จะได้รับ พร้อมยอมรับหรือปฏิเสธก่อนมีสิทธิ์; คำเชิญรอรับไม่ใช่ Family membership ที่เข้าใช้เนื้อหาได้
5. การยอมรับทำได้ครั้งเดียวแม้สองอุปกรณ์กดพร้อมกัน; ตรวจผู้เชิญยังให้สิทธิ์ได้และ User/Family/Member ยังใช้ได้ก่อนยืนยัน ถ้าถูก revoke/Inactive ให้แจ้งติดต่อผู้ดูแล ไม่เพิ่มสิทธิ์จาก token เก่า
6. บัญชีเดียวรับหลาย Family ได้ โดยแต่ละ Family ผูก Member ได้หนึ่งรายการ; คำเชิญซ้ำไม่สร้าง User/Member สำเนาอัตโนมัติ และต้องไม่ย้าย linkage ของ User อื่นจากการกดยอมรับ

**Owner เชิญ User เดิมเข้า Family (ยืนยัน 2026-12-22):** Family Owner ระบุ **ชื่อเข้าใช้ (username) แบบตรงตัว** ที่รู้เอง; ไม่มี list/search/directory/partial match ข้าม Family; ถ้าไม่พบ/Inactive/ไม่มีสิทธิ์ ให้ตอบ generic “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่บอกว่าบัญชีมีจริงหรือไม่; คำเชิญผูก Family/Member/role ที่ผู้เชิญมีอำนาจให้ และผู้รับใช้บัญชีเดิมยอมรับโดยไม่ตั้ง/รีเซ็ตรหัสผ่าน. Member ที่ไม่มี User ยังต้องส่งคำขอให้ Super Admin สร้างบัญชี.

## การสร้าง Family

- User ใหม่ที่ยังไม่เคยสร้าง/เข้าร่วม Family ที่ยอมรับแล้วสร้าง Family แรกเองได้ ผู้สร้างเป็น Family Owner; คำเชิญ pending ไม่กินสิทธิ์เริ่มต้นก่อนรับ
- เมื่อเคยอยู่ใน Family แล้ว ต้องได้รับ grant เพิ่มก่อนสร้าง แม้ยังไม่เคยสร้างด้วยตัวเองก็ตาม Family ใหม่เป็นอิสระ คัดลอกข้อมูลพื้นฐานได้แบบ manual ไม่มี sync อัตโนมัติ
- Family Owner หรือ Super Admin ให้ grant ตามกฎเดิม; grant ที่ยังไม่ใช้ไม่มีวันหมดอายุเองจนถูกถอน และต้อง audit ผู้ให้/ผู้รับ/การถอน/การใช้
- เมื่อสร้างสำเร็จใช้ grant นั้นหนึ่งครั้งแบบ atomic; failure/retry ไม่กินเพิ่มและหนึ่ง grant ไม่สร้างสอง Family จาก requests พร้อมกัน การออก/ถูกถอด/ลบ Family ไม่คืน grant หรือ reset สิทธิ์แรกเริ่ม
- ไม่กำหนดจำนวน Family สูงสุดแบบตัวเลขใหม่ในรอบนี้: การสร้างเพิ่มถูกควบคุมราย grant และต้องตรวจ resource/โควตาก่อนสำเร็จตาม media/ops/API ข้อจำกัดงบ 0 บาทไม่ให้อนุมัติ paid plan เอง

## สลับ Family และการออก/ถูกถอด

- แสดง Family ปัจจุบันชัดเจนและเลือกได้เฉพาะที่มี membership; request/deep link ตรวจ Family ทุกครั้ง เมื่อสลับต้องไม่แสดงข้อมูล/cache/drafts ของ Family เก่าใน Family ใหม่
- ไม่รวม notification ข้าม Family โดยเลี่ยง visibility; deep link ไป Family อื่นเปิดได้เฉพาะผู้ที่มีสิทธิ์และแสดง context ที่ถูกต้อง
- User ไม่ออก Family ใหญ่เอง; Family Owner/Super Admin ถอดสิทธิ์เฉพาะ Family ได้ตาม scope โดย Member/รูป/ประวัติ/เนื้อหา/เครดิตยังอยู่ และไม่ปิดบัญชีทั้งระบบหรือถอด Family อื่น
- **Active User ต้องมี Family ใหญ่อย่างน้อยหนึ่ง Family (ยืนยัน 2026-12-22):** การถอด membership หรือการลบ Family ต้องถูกบล็อกถ้าจะทำให้ Active User เหลือศูนย์ Family; ต้องเพิ่ม/ย้าย User เข้า Family อื่นก่อนโดยผ่านสิทธิ์/การยอมรับของ Family ปลายทาง (ไม่มี auto-move) — ไม่มีหน้า “ไม่มี Family” เป็นสถานะปกติของ Active User อีกต่อไป. บัญชีที่ยังรับคำเชิญไม่สำเร็จ/ยังไม่เปิดใช้ยกเว้นได้จนกว่าจะ accept/activate; Inactive คง membership ตาม ADR-0010 และก่อนเปิด Active กลับต้องมีอย่างน้อยหนึ่ง Family; ไม่ใช้ User login หรือ bookmark เก่าเป็นสิทธิ์กลับเข้าเอง
- ออกจาก Family Group ได้ตามสิทธิ์ โดยไม่ออก Family ใหญ่; สิทธิ์จากกลุ่มที่ออกหาย แต่สิทธิ์ทั้งตระกูล/กลุ่มอื่น/private allowlist ที่ถูกต้องยังประเมินแยกตามกฎ union
- รักษา Family Owner อย่างน้อยหนึ่งคนและ Group Owner หนึ่งคนตามกฎเดิม: โอน/assign ผู้แทนก่อน removal/leave ที่ทำให้ขาด Owner ไม่ลบ role หรือข้อมูลเพื่อแก้ทางลัด
- ตรวจ invariant ของ Active User: ถอด membership/Family deletion ต้องเช็กทุก User ที่จะได้ผลกระทบ; ถ้ามี Active User เหลือศูนย์ Family ให้ปฏิเสธพร้อมระบุว่าต้องเพิ่มเข้า Family อื่นก่อน ไม่มี auto-create/auto-move Family ให้เอง; Pending/unactivated account ไม่นับ membership จนกว่าจะ accept/activate

## ระงับ เปิดใช้ใหม่ และป้องกันขาดผู้ดูแล

- Super Admin Inactive User แล้วเพิกถอนทุก session และตัด room; สมาชิกอื่นยังเห็นข้อมูลตามสิทธิ์เดิม ไม่แทนชื่อผู้สร้างหรือซ่อนโปรไฟล์อัตโนมัติ เปิด Active ใหม่ต้อง login ใหม่และตรวจ memberships/roles ล่าสุด
- ห้ามทุก mutation ที่ทำให้เหลือ Active/เปิดใช้แล้ว Super Admin เป็นศูนย์ รวมระงับ/ถอด/ลด role ของตัวเองและคำสั่งพร้อมกัน; backup User ที่ยังไม่รับเชิญหรือ Inactive ไม่ผ่านเงื่อนไขนี้
- ลืมรหัสของ Super Admin ใช้ recovery codes ตาม authentication ไม่ใช้ Inactive เป็นการกู้รหัส และไม่เปิดช่อง public สร้างผู้ดูแลใหม่; infrastructure recovery runbook ยังต้องตรวจรับใน ops ก่อน go-live
- ขอซ่อน/ลบ/ถอน consent และ Soft Delete/Purge เป็นคำขอแยก ไม่ใช้ Inactive/ออกกลุ่ม/ถูกถอด Family เริ่ม purge ของข้อมูลครอบครัวอัตโนมัติ

## เกณฑ์ตรวจรับในการพัฒนา

- New User activation → accept → Family access และ existing User รับ Family เพิ่มโดยไม่สร้างบัญชี/Member ซ้ำ
- Invite ผิดคน/หมดอายุ/ใช้ซ้ำ/revoked/สองอุปกรณ์/ผู้เชิญหมดสิทธิ์, pending membership ไม่อ่านเนื้อหา และ binding ข้าม Family ถูกปฏิเสธ
- สร้าง Family แรก, ผู้เคยถูกเชิญต้องใช้ grant, grant ไม่หมดอายุเอง/ถูกถอน, สร้างล้มเหลว/กดซ้ำ/พร้อมกัน และไม่คืนสิทธิ์จากการออก/ลบ
- ออกกลุ่ม A ไม่เสียสิทธิ์ Family ใหญ่หรือกลุ่ม B; เนื้อหาเฉพาะ A ถูกซ่อนแต่ A+B ยังเห็นผ่าน B ตาม union; Owner ต้องโอนก่อนออก
- ไม่พบ self-leave Family endpoint ที่ข้าม policy; admin removal ตัดเฉพาะ Family และข้อมูล/เครดิตยังคงเดิม
- Inactive/session/realtime revoke/reactivate, และ concurrent last-Super-Admin demotions ต้องรักษาผู้ดูแลอย่างน้อยหนึ่งคน
- Dev/staging ใช้ User/Family/credentials สมมติ, invitation/code แสดงผ่านช่องทดสอบที่ไม่เผย secret ใน production logs; จำลองเวลา/attempts/revoke อย่างควบคุมได้ ไม่มีการส่งเข้าครอบครัวจริงจาก tests

## หลักฐานและงานต่อที่ยังไม่ใช่ blocker ต่อการตัดสินใจบัญชี

ข้อยืนยันอยู่ใน [ticket บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) และ ADR-0008–0013; ค่า implementation ของ API/error/rate/IP limits, no-email auth integration และ migration อยู่ใน API/architecture/รอบเลือก library หลังเอกสารพร้อม ต้องตรวจจริงก่อนเขียน code ไม่ถือว่ามี spec แล้ว build หรือ security tests ผ่าน

Media/private references, sealed Capsule recipient rules และ provider zero-bill feasibility ยังอยู่ใน tickets ของโมดูล ไม่ปิดแทนจาก account spec นี้
