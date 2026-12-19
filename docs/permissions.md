# ภาพรวม roles และ actions ที่เกี่ยวกับสิทธิ์

อัปเดต 2026-12-19 หลังยืนยันผู้ให้/ถอนสิทธิ์ผู้ช่วยโปรไฟล์. เอกสารนี้เป็นตารางอ่านประกอบ ไม่เพิ่มนโยบายใหม่: ใช้ [requirements](requirements.md), [ADR-0006](adr/0006-authorization-permission-matrix-and-audit.md) และ ADR ที่ระบุด้านล่างเป็นหลัก. ประเด็นที่ยังไม่ยืนยันแยกไว้ท้ายไฟล์; ticket 09 เก็บ matrix รุ่นก่อนกฎโปรไฟล์/PDF ล่าสุด ต้องอ่าน supersession ด้วย.

## 1. Roles มี 7 แบบ

ผู้ใช้ถือหลาย role และอยู่หลาย Family/กลุ่มได้; สิทธิ์รวมตามขอบเขต ไม่ใช่ลำดับขั้นที่ role สูงเห็น/แก้ทุกอย่าง. Family เป็นพื้นที่ตระกูลอิสระ ส่วน Family Group เป็นกลุ่มภายใน Family เดียวกัน.

| Role | ขอบเขต | สิทธิ์หลัก | ข้อจำกัดสำคัญ |
| --- | --- | --- | --- |
| Platform Super Admin | ทั้งระบบ | สร้าง/เชิญ User, จัดการบัญชี/Family/สิทธิ์, ระงับบัญชี, ช่วยกู้รหัสและบริหารสิทธิ์ผู้ช่วย, ดู audit ทุก Family | ตอนนี้มีผู้ใช้คนเดียวเป็นผู้ดูแล; ห้ามถอด/ระงับผู้ดูแล Active คนสุดท้าย; ไม่ได้สิทธิ์อ่าน private หรือแก้ทุกโปรไฟล์อัตโนมัติ |
| Family Owner | Family ที่เป็นเจ้าของ | จัดการสมาชิก/roles/กลุ่ม/Group Owner, ตั้ง root ผังใหญ่, ให้สิทธิ์สร้าง Family เพิ่ม, export/delete Family, ดู audit ของตน | แก้เนื้อหาตาม scope; กลุ่มที่ไม่เป็นสมาชิกจัดการ metadata/สิทธิ์ได้แต่ไม่เห็นเนื้อหา; โปรไฟล์ใช้กฎเจ้าของ/ผู้ช่วย |
| Family Editor | Family ที่ได้รับสิทธิ์ | เพิ่ม Member, เพิ่ม/แก้ความสัมพันธ์, สร้าง/แก้เนื้อหาทั้งตระกูลและ publish ตามสิทธิ์ | ไม่จัดการ role/สร้างบัญชี User; ไม่แก้ทุกโปรไฟล์หรือโปรไฟล์ที่เคยสร้างให้คนอื่นหลังผูกเจ้าของแล้วโดยอัตโนมัติ |
| Family Viewer | Family ที่เป็นสมาชิก | ดูผัง/โปรไฟล์ และเนื้อหาที่มีสิทธิ์ดู, ส่งออก PDF ผัง | ไม่แก้ความสัมพันธ์/เนื้อหาทั่วไป; มีข้อยกเว้นแก้โปรไฟล์ตัวเองหรือเป็นผู้ช่วยเฉพาะโปรไฟล์ |
| Group Owner | กลุ่มของตน | จัดสมาชิก/สิทธิ์/ข้อมูลกลุ่ม, ตั้ง root สาขา, จัดการเนื้อหาในกลุ่มตามสิทธิ์ | เพิ่มเข้ากลุ่มได้เฉพาะคนที่อยู่ Family แล้ว; ไม่ได้สิทธิ์แก้ความสัมพันธ์ระดับ Family จาก role นี้เพียงอย่างเดียว |
| Group Editor | กลุ่มที่ได้รับสิทธิ์ | สร้าง/แก้/ลบ/publish เนื้อหากลุ่มตามสิทธิ์ | ไม่จัดการ role/บัญชี และไม่แก้ผังความสัมพันธ์หรือโปรไฟล์คนอื่นเพียงเพราะเป็น Editor ของกลุ่ม |
| Group Viewer | กลุ่มที่เป็นสมาชิก | ดูเนื้อหาในกลุ่มตามสิทธิ์; ผัง/Member Profile เห็นตามกฎทั้ง Family | ไม่แก้เนื้อหาทั่วไป; ข้อยกเว้นโปรไฟล์ตัวเอง/ผู้ช่วยใช้เหมือน Viewer อื่น |

อ้างอิง [ADR-0004](adr/0004-role-hierarchy-and-scoping.md), [ADR-0005](adr/0005-family-groups-audience-and-family-creation.md), [ADR-0006](adr/0006-authorization-permission-matrix-and-audit.md), [account lifecycle](account-lifecycle.md). คำว่าเนื้อหาที่แก้ได้ต้องตรวจ visibility/ownership/capability ด้วย ไม่อนุมานจาก role อย่างเดียว.

## 2. สิทธิ์รายโปรไฟล์ ไม่ใช่ role ใหม่

| สถานะ | ใคร | ทำอะไรได้ |
| --- | --- | --- |
| Profile Owner | บุคคลใน Member Profile เมื่อผูกบัญชี User แล้ว | แก้ข้อมูลพื้นฐาน/รูปของตัวเอง และให้/ถอนผู้ช่วยเฉพาะโปรไฟล์ |
| ผู้ดูแลโปรไฟล์แทน | ผู้สร้างโปรไฟล์ก่อนผูกบัญชีเจ้าของ หรือผู้ที่ Super Admin มอบหมายแทนเมื่อผู้สร้างดูแลต่อไม่ได้ | ดูแลข้อมูลพื้นฐาน/รูปและให้/ถอนผู้ช่วย; ไม่เป็นเจ้าของบุคคลในโปรไฟล์ |
| Profile Helper | User ที่ยังเข้า Family เดียวกันได้ รวม Viewer หากได้รับสิทธิ์ | แก้ข้อมูลพื้นฐาน/รูปของโปรไฟล์ที่ระบุเท่านั้น; มอบสิทธิ์ต่อไม่ได้ |
| Super Admin ช่วยบริหารสิทธิ์ | ผู้ดูแลระบบ | ช่วยให้/ถอนสิทธิ์ผู้ช่วย พร้อมบันทึก audit; ไม่ได้สิทธิ์แก้ข้อมูลโปรไฟล์ตรงจากอำนาจบริหารนี้อัตโนมัติ |

ตัวอย่าง: A สร้างโปรไฟล์ให้ B; ก่อน B มีบัญชี A ดูแลแทน. เมื่อผูกบัญชี B แล้ว B เป็นเจ้าของ; A จะไม่แก้ต่อได้จากเหตุว่าเคยสร้างเพียงอย่างเดียว ต้องมีสิทธิ์ช่วยเฉพาะโปรไฟล์. ผู้ช่วยเดิมพักสิทธิ์จน B หรือ Super Admin ยืนยันรายชื่อใหม่. ผู้ช่วยไม่รับสิทธิ์แก้พ่อแม่–ลูก/คู่ บัญชี login หรือโปรไฟล์อื่นเพิ่ม และไม่รับสิทธิ์ private ที่อื่น.

ถ้าโปรไฟล์ยังไม่มีบัญชีเจ้าของและผู้สร้างดูแลต่อไม่ได้ Super Admin มอบหมายผู้ดูแลแทนคนใหม่ใน Family เดียวกันพร้อม audit ได้ โดยคงบุคคล/ข้อมูล/เครดิตผู้สร้างเดิม. การ Inactive บัญชีที่ผูกแล้วไม่ทำให้ย้ายเจ้าของอัตโนมัติ.

อ้างอิง [ADR-0016](adr/0016-profile-ownership-and-delegated-editing.md), [Viewer self-profile](adr/0008-viewer-self-member-profile-edit.md). สิทธิ์นี้ใช้กับข้อมูลพื้นฐาน/รูป ไม่ใช่สิทธิ์แก้ Memory/Story/บทใน Life Book ทั้งหมด.

## 3. Features/actions ที่ต้องตรวจสิทธิ์

| กลุ่มงาน | Actions/เงื่อนไขหลัก |
| --- | --- |
| บัญชี/คำเชิญ | สร้าง User/เชิญใหม่โดย Super Admin; login/recovery/session ตรวจบัญชีและการเข้า Family; Inactive ตัดการเข้าใช้แต่คงข้อมูล/roles/เครดิต |
| สร้าง Family | User ใหม่ที่ยังไม่เคยสร้าง/เข้าร่วมสร้าง Family แรกได้; ถ้าเคยเข้าร่วมหรือจะสร้างเพิ่ม ต้องได้รับอนุญาตจาก Family Owner/Super Admin หนึ่งครั้งต่อหนึ่ง Family ไม่หมดอายุเองก่อนใช้/ถอน |
| สมาชิกและ roles | เพิ่ม/ถอดสิทธิ์เข้า Family, แต่งตั้ง/โอน Owner และ roles โดยผู้มีอำนาจตาม scope; ไม่มี self-leave Family ใหญ่; คง Member/เนื้อหาเมื่อถอดสิทธิ์เข้า |
| Family Group | สร้าง/ตั้งผู้ดูแลกลุ่มโดยผู้บริหาร Family; Group Owner จัดสมาชิก/roles/metadata ในกลุ่ม; ออกกลุ่มไม่กระทบ Family/กลุ่มอื่น; ลบกลุ่มที่มีเนื้อหาอ้างอิงไม่ได้ |
| Member Profile | เพิ่ม Member ตามสิทธิ์ Family เดิม; แก้ชื่อเล่น/ปีเกิด/รูป/ประวัติตามเจ้าของ/ผู้ดูแลแทน/ผู้ช่วย ไม่ใช่ทุก Editor; ชื่อเล่นบังคับ ปีเกิดต้องกรอกปี พ.ศ. หรือเลือกไม่ทราบ |
| ผู้ช่วยโปรไฟล์ | ให้/ถอนสิทธิ์รายโปรไฟล์โดยเจ้าของ/ผู้ดูแลแทน หรือ Super Admin ช่วยจัดการพร้อม audit; ตรวจบัญชีและ Family membership ทุกครั้ง; ผู้ช่วยมอบต่อไม่ได้ |
| ความสัมพันธ์/รุ่น | เพิ่ม/แก้พ่อแม่–ลูก/คู่โดย Family Owner/Editor และ Super Admin ตาม scope เดิม; Group role/ผู้ช่วยไม่เพิ่มสิทธิ์นี้; ต้องผ่าน graph invariants |
| ผัง/จุดเริ่มต้น | Family Owner ตั้ง root ผังใหญ่ Group Owner ตั้ง root สาขาตน; ระบบจัดตำแหน่งอัตโนมัติ ทุกคนซูม/เลื่อน/พับกิ่งเป็นมุมมองส่วนตัว; เปลี่ยน root ไม่เปลี่ยนสมาชิก/สิทธิ์ |
| ลบคนที่เป็น root | ตรวจทุกผังที่อ้างอิงและให้ผู้มีสิทธิ์เปลี่ยน root ก่อนลบ; ไม่ให้ผู้ลบมีอำนาจเปลี่ยน root ข้าม scope อัตโนมัติ |
| PDF ผัง (Should) | สมาชิก Family รวม Viewer ส่งออกผังที่มีสิทธิ์ดู เลือกทั้งผัง/สาขา/ระดับรุ่น มี preview; ผังใหญ่แบ่งหน้าและมีภาพรวม/เลขหน้าข้ามหน้า |
| Memory Board | Owner/Editor ที่มีสิทธิ์แก้บอร์ดทำ online multiplayer; Viewer ดูสด; ตรวจ session/Family/visibility/role และตัดสิทธิ์เมื่อถูกถอน ไม่รองรับ anonymous/offline editing |
| Memory/Media/Life Book | ดู/เพิ่ม/ใช้ซ้ำ/แก้/ลบ/tag/อัปโหลดและเข้าถึงรูปต้องตรวจสิทธิ์ต้นทาง; การเป็นผู้ช่วยรูปโปรไฟล์ไม่ให้สิทธิ์แก้ Memory หรือดูสื่อต้นฉบับอื่น; lifecycle/reuse/consent รายละเอียดรอ ticket 23 |
| Story/Legacy | สร้าง/แก้/publish ตาม role และ scope ที่แก้ได้; Story draft ไม่ให้ Viewer เห็น; รายละเอียดสถานะ/การลบ/การเผยแพร่รอแต่ละโมดูล |
| Visibility/Private | ทั้ง Family, กลุ่มที่เลือกแบบ union, หรือเจ้าของ/allowlist; Owner/Admin ไม่เห็น private อัตโนมัติ; ขั้นตอน break-glass กรณีฉุกเฉินต้องมี audit/แจ้งเจ้าของและยังต้องออกแบบ |
| On This Day/แจ้งเตือน | แสดง/ส่งเฉพาะเนื้อหาที่ผู้รับมีสิทธิ์ดู; LINE เป็น opt-in ของ feature แจ้งเตือน ไม่ใช่วิธี login; รายละเอียดรอ ticket 17 |
| Capsule | ก่อนเวลาห้ามเปิด body/media แม้ Admin; ต้องตรวจผู้รับและเวลาเพิ่มจาก visibility; การ seal/ถอน/เปิดและข้อยกเว้น retention รอ ticket 18 |
| Export ข้อมูล ZIP | User export ข้อมูลตัวเองได้; Family Owner/Super Admin export Family ตามสิทธิ์ดู ไม่รวม private ผู้อื่น; ไม่ใช่สิทธิ์เดียวกับ PDF ผัง |
| ลบ/restore/consent | แยกการลบข้อมูลจาก Inactive/ออกกลุ่ม; soft delete/restore/purge และถอน consent ตามนโยบาย; แต่ละ action ยังต้องตรวจ scope/ownership/reference และกฎ root |
| Audit/บริหารสิทธิ์ | บันทึกเปลี่ยน role/capability/สมาชิก/กลุ่ม/allowlist/ผู้ช่วย/publish/delete/export และเหตุการณ์สำคัญ; Super Admin ดูทั้งหมด Family Owner ดูเฉพาะ Family ตน |

อ้างอิง [requirements](requirements.md), [authentication](authentication.md), [account lifecycle](account-lifecycle.md), [ADR-0007](adr/0007-privacy-consent-retention-export-deletion.md), [กฎผัง/PDF](adr/0014-shared-tree-layout-and-personal-view.md), [กฎปีเกิด](adr/0015-required-member-birth-year.md), [กฎโปรไฟล์](adr/0016-profile-ownership-and-delegated-editing.md).

## 4. สิ่งที่ยังไม่ตกลง

- Lifecycle ผู้ช่วย/ผู้ดูแลแทนและ conflict UX ของโปรไฟล์ยืนยันแล้วตาม ADR-0016; API/transaction/การแก้ความสัมพันธ์พร้อมกันต้องกำหนดใน contracts ตาม [ticket 12](../.scratch/product-docs/issues/12-tree-layout-scale.md) และงาน API/realtime ที่เกี่ยวข้อง.
- precedence ของ grant/deny เมื่อมีหลาย scope และ Editor ที่เห็น private ผ่าน allowlist จะมีสิทธิ์แก้หรือเพียงดู ยังเปิดตาม OQ-02; อย่าถือว่าการมี role สูงชนะทุกเงื่อนไข.
- โปรไฟล์แก้ข้อมูลเดียวกันซ้อนกันให้แจ้งข้อมูลล่าสุดและคงสิ่งที่กรอกไว้ทบทวนก่อนบันทึกใหม่ ไม่ทับเงียบ; ไม่ใช้คำตอบนี้แทน merge/undo ของบอร์ด.
- รายละเอียดสิทธิ์ย่อยของ Memory/Media/Life Book, Story, Legacy, Capsule และ operations จะปิดตาม tickets ของแต่ละโมดูล; เอกสารนี้ไม่อ้างว่าผ่าน Phase 0 หรือมีระบบสิทธิ์ที่ implement/ทดสอบแล้ว.

ตามต่อจาก [STATUS](STATUS.md) และ [open questions](open-questions.md).
