# Authorization: Permission Matrix, sensitive access, API semantics และ audit

> **Scope ล่าสุด:** Family Legacy ถูกตัดออกตาม [ADR-0025](0025-remove-family-legacy-from-product-scope.md). สิทธิ์/ข้อยกเว้น Legacy และ ADR-0023 เก็บเป็นประวัติ ไม่ใช่สิ่งที่ต้องพัฒนา.

> สิทธิ์ Story ล่าสุดใช้ [ADR-0022](0022-story-creator-and-family-owner-editing.md): ทุก active Family member รวม Viewer สร้างได้ ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้/publish/unpublish/archive/เปิดกลับ/ลบ ไม่มี Owner private/groups bypass ไม่ใช่ Editors ทั่วไปหรือผู้ถูกแท็ก; สิทธิ์กู้เดิมและโมดูลอื่นยังใช้กฎของตน

> ขอบเขต Board ถูกแทนเฉพาะส่วนด้วย [ADR-0017](0017-family-board-space-and-object-ownership.md): บอร์ดทั้ง Family เท่านั้น ทุกสมาชิกสร้าง/เพิ่มได้; ผู้สร้างบอร์ดแก้ทุกวัตถุ ผู้ร่วมเพิ่มแก้เฉพาะของตน ผู้สร้างและ Family Owner จัดแผ่นได้. กฎโมดูลอื่นยังคงเดิม.

## Context

หลังปิด **ADR-0004** (role 7 scope แบบ additive) และ **ADR-0005** (visibility 3 ระดับ + private) ยังต้องกำหนดว่าแต่ละ role ทำ action ใดได้บ้าง ใครสร้าง/เชิญ User ได้ ใครเห็นข้อมูลอ่อนไหว ระบบตอบ 401/403/404 อย่างไร realtime room ตรวจสิทธิ์เมื่อไร และ audit log เก็บอะไร

## Decision

กฎแก้ข้อมูลพื้นฐาน/รูป Member Profile ที่ยืนยันภายหลังใช้เจ้าของ/ผู้สร้างดูแลแทนก่อนผูกบัญชี และผู้ช่วยเฉพาะโปรไฟล์ ตาม [ADR-0016](0016-profile-ownership-and-delegated-editing.md) แทน cells/ข้อความด้านล่างที่ให้ role หรือผู้สร้างแก้โปรไฟล์ผู้อื่นได้กว้างกว่า. เจ้าของ/ผู้สร้างที่ดูแลแทนให้หรือถอนผู้ช่วยได้ Super Admin ช่วยจัดการสิทธิ์พร้อม audit; ผู้ช่วยรวม Viewer ใน Family เดียวกันได้และมอบต่อไม่ได้. ไม่เปลี่ยนสิทธิ์ความสัมพันธ์หรือบัญชี.

สิทธิ์ส่งออกภาพผังที่ยืนยันเพิ่มใน ticket 12: สมาชิก Family รวม Viewer ส่งออก PDF ของผังที่ตนมีสิทธิ์ดูได้ ตาม [ADR-0014](0014-shared-tree-layout-and-personal-view.md). ไม่เพิ่มสิทธิ์ export ฐานข้อมูล/สื่อต้นฉบับเป็น ZIP ที่กำหนดแยกไว้เดิม.

สิทธิ์ตั้งจุดเริ่มต้นผังที่ยืนยันเพิ่มใน ticket 12: Family Owner ตั้ง/เปลี่ยน root ผังใหญ่ และ Group Owner ตั้ง/เปลี่ยน root ผังสาขาของกลุ่มตนได้ ตาม [ADR-0014](0014-shared-tree-layout-and-personal-view.md). สิทธิ์นี้ไม่ให้แก้ความสัมพันธ์หรือเปลี่ยนสิทธิ์เนื้อหาโดยอัตโนมัติ.

ข้อยกเว้นที่ยืนยันภายหลัง: คำว่า “Viewer อ่านอย่างเดียว” ใน matrix ด้านล่างไม่ห้ามแก้ข้อมูลพื้นฐาน/รูป Member Profile ของตัวเอง ตาม [ADR-0008](0008-viewer-self-member-profile-edit.md); สิทธิ์อื่นของ Viewer ยังเป็น read-only

กฎภายหลังเพิ่มเติม: [ADR-0012](0012-last-active-super-admin-protection.md) ห้ามทำให้ขาด Active Super Admin และ [ADR-0013](0013-family-membership-and-group-exit.md) แทนข้อความออกจาก Family เองด้านล่างด้วย no self-leave; ผู้ดูแลยังถอดสิทธิ์ได้โดยข้อมูลคงเดิม

- **Permission Matrix ระดับ Family:** Platform Super Admin และ Family Owner จัดการตั้งค่า/ลบ/โอน Family, แต่งตั้ง/ถอด Family Owner/Editor/Viewer, สร้าง/ลบ Family Group + assign Group Owner, ดู audit log; Family Editor เพิ่ม Member/relationship/เนื้อหา public, Publish Story/Legacy, แก้โปรไฟล์/Storybook ตัวเองและ Member ที่ตัวเองเพิ่ม; Viewer อ่านอย่างเดียว
- **Permission Matrix ระดับ Family Group:** Group Owner จัดการสมาชิก/สิทธิ์/เนื้อหาในกลุ่ม; Group Editor สร้าง/แก้/ลบ/Publish เนื้อหาในกลุ่ม; Group Viewer อ่านอย่างเดียว; Family Owner ที่ไม่เป็นสมาชิกเห็น metadata/จัดการสิทธิ์ได้ แต่ไม่เห็นเนื้อหา
- **Capability override:** Family Owner/Super Admin ปรับ capability รายคนได้ แต่ให้เกินระดับ/ขอบเขตของตัวเองไม่ได้ (Family Owner ให้สิทธิ์ระดับ Platform ไม่ได้; Group Owner ให้สิทธิ์ระดับ Family ไม่ได้); role เป็น preset; ทุกการเปลี่ยนมี audit
- **Explicit deny และ capability catalog (ยืนยัน 2026-12-22):** หลัก deny เหนือ grant ใช้เฉพาะ **adjustable capability ที่ปรับรายคนได้** เท่านั้น; catalog ครอบคลุมเฉพาะ **งานบริหาร/จัดการที่เหนือ baseline** (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read` ตาม scope/รายละเอียดใน ticket 19), ไม่มี capability ให้แก้ Memories/Profile/Capsule ของคนอื่น/time/privacy/consent; ไม่ตัดสิทธิ์พื้นฐานของสมาชิก Family (ดู Member Profile/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเองตาม ADR-0008/0016) และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety guards. Deny ไม่ให้สิทธิ์และไม่เปิดข้อมูล. **ผู้มีอำนาจ:** Family Owner ตั้ง/ถอน allow/deny สำหรับ catalog ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role) และไม่เกินระดับ/scope ตน; capability ระดับ FO/platform/Family Owner ตั้ง/ถอนโดย Platform Super Admin เท่านั้น; คง last-owner/last-SA safeguards. การตั้งค่า Family/membership/role/Owner/creation grant/GB/storage cap/Platform role ไม่อยู่ใน catalog override รุ่นแรก; representation/inheritance/revocation/role-preset mapping ยังต้องปิดใน OQ-02/ticket 19
- **การสร้าง/เชิญ User:** **Platform Super Admin เท่านั้น** ที่สร้างหรือเชิญ User ใหม่; Family Owner/Group Owner เพิ่มได้เฉพาะ User ที่มีอยู่แล้วเข้า Family/กลุ่ม และส่งคำขอให้ Super Admin เชิญได้ — ข้อนี้ override SRS เดิมที่ให้ Owner เชิญสมาชิกเอง
- **Private allowlist:** เลือกได้เฉพาะ **Member ที่ผูก User แล้ว** เป็นรายบุคคล และต้องอยู่ใน Family เดียวกัน; Member ที่ไม่มี User login ไม่ได้จึงเพิ่มใน allowlist ไม่ได้; ถ้าต้องการให้ทั้งกลุ่มใช้ `groups` ไม่ใช่ `private`
- **ข้อมูลอ่อนไหวของ Member:** สมาชิกทุกคนใน Family (รวม Viewer) เห็น **Member Profile** (ชื่อเล่น ฉายา ปีเกิด/ปีเสียชีวิตเป็นปี พ.ศ. สถานะชีวิต งานอดิเรก คำพูดติดปาก อาชีพ ประวัติย่อ ภาพ) และผัง; **อีเมล/ข้อมูลบัญชี User** เห็นเฉพาะเจ้าของบัญชีและ Platform Super Admin; ไม่มีข้อมูลการเงิน/เลขบัตรประชาชน/สุขภาพ; ไม่มี field-level hiding ใน v1 (การขอซ่อนภาพ/แก้ข้อมูลเป็น consent ใน ticket 10)
- **API semantics:** 401 = ยังไม่ login; 403 = login แล้วแต่ role ไม่มีสิทธิ์ทำ action บน resource ที่มองเห็นได้ (Family เดียวกัน); **404** = ไม่มี resource, อยู่ต่าง Family, หรือถูกซ่อนด้วย visibility (private/กลุ่มที่ไม่ได้เป็นสมาชิก) เพื่อไม่ให้เดาการมีอยู่ของข้อมูล; signed URL ออกหลังตรวจ session + visibility เท่านั้น อายุ ≤ 5 นาที; ต้นฉบับ/preview/thumbnail ใช้เงื่อนไขเดียวกัน; ห้าม public URL
- **ข้อความ UX ของ 404/403 (ยืนยัน 2026-12-22):** หลัง login หากเปิดลิงก์ไปยังเนื้อหาที่ไม่มีสิทธิ์อ่าน ให้แสดง **“ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”** แบบ 404 โดยไม่แสดงชื่อ/รูป/preview หรือบอกว่ารายการนั้นยังอยู่จริง; หากอ่านได้แต่ไม่มีสิทธิ์แก้ไข ให้แสดง **“ไม่มีสิทธิ์แก้ไข”** (403). ใช้กับ resource ภายในเว็บหลัง login; หน้า login/activation/คำเชิญยังคง generic account errors ตาม [authentication](../../docs/authentication.md) ไม่ใช้ข้อความนี้เผยบัญชีก่อน login; ไม่เปลี่ยนกฎ 404/403 เดิมด้านบน
- **Realtime room:** การเข้า room/WS ตรวจ session + Family membership + Board visibility + role ทุกครั้ง; Viewer เข้าได้แบบ read-only; Editor เข้าได้เมื่อแก้ได้; private board เฉพาะเจ้าของ/allowlist; role/visibility เปลี่ยนหรือถูกถอดจากกลุ่ม → ตัดสิทธิ์ทันที; presence/cursor เห็นเฉพาะสมาชิกใน room; ไม่มี anonymous
- **Audit log:** บันทึกการเปลี่ยน role/permission, เพิ่ม/ถอดสมาชิก, สร้าง/ลบกลุ่ม, เปลี่ยน allowlist, publish/unpublish/delete เนื้อหา, export/delete Family, เปิด Capsule, invite/accept/revoke; **ไม่ log การอ่านเนื้อหาปกติทุกครั้ง** ใน v1; ดู audit ได้เฉพาะ Platform Super Admin (ทั้งหมด) และ Family Owner (เฉพาะ Family ตัวเอง); ระยะเก็บเป็น ticket 10
- **ไม่ทำ break-glass ในแอปรุ่นแรก (ยืนยัน 2026-12-22):** ไม่มี role/ปุ่ม/API ให้ SA/FO อ่าน private ของคนอื่น; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ (ขอความยินยอมเจ้าของ/คำสั่งศาล); กรณีระดับ infrastructure เป็น offline runbook พร้อม audit/แจ้งเจ้าของ ไม่นับเป็น feature/role/API. ไม่กระทบ last-owner/last-SA/privacy safeguards
- **Export/Delete/โอน ownership:** Export Family = Family Owner + Platform Super Admin โดยไฟล์ต้องกรองตาม visibility ของผู้ขอ (private ของคนอื่นไม่ถูกรวม); Delete Family = Family Owner + Platform Super Admin แบบ soft delete ก่อน purge ตาม ticket 10; โอน/แต่งตั้ง Family Owner = Family Owner คนปัจจุบัน + Super Admin และต้องมี Family Owner เหลืออย่างน้อย 1 คนเสมอ; สมาชิกออกจาก Family เองได้ แต่ Family Owner คนสุดท้ายออกไม่ได้จนกว่าจะโอน; Group Owner โอนให้สมาชิกในกลุ่มได้ และ Family Owner/Super Admin assign แทนได้

## Considered Options

- **Fixed role ไม่มี capability override** — ปฏิเสธเพราะ Owner ต้องปรับสิทธิ์รายคนได้ตามความจำเป็นของครอบครัว
- **ให้ Family Owner เชิญ User ใหม่เองตาม SRS เดิม** — ปฏิเสธตามคำยืนยันล่าสุด; การสร้างบัญชีรวมอยู่ที่ Platform Super Admin
- **ตอบ 403 สำหรับเนื้อหาที่ถูกซ่อน** — ปฏิเสธเพราะเปิดเผยการมีอยู่ของ private/กลุ่มอื่น; ใช้ 404 แทน
- **Log การอ่านเนื้อหาทุกครั้ง** — ปฏิเสธเพราะเพิ่มข้อมูลส่วนตัวและค่าใช้จ่ายโดยไม่จำเป็น; เก็บเฉพาะเหตุการณ์สำคัญ
- **ให้ Family Owner export เนื้อหา private ของคนอื่นได้** — ปฏิเสธเพราะขัดกับกฎ private ที่เห็นเฉพาะเจ้าของ + allowlist

## Consequences

- ทุก API route, server action และ realtime room ต้องเรียก central authorization ที่ตรวจ Family membership + role/capability + visibility + ownership
- ต้องมี integration tests สำหรับ cross-family IDOR, 401/403/404, private/group denial, signed URL expiry, realtime revoke, capability override และ last-owner protection
- UI ต้องซ่อน/ปิด action ตามสิทธิ์ แต่ server ยังเป็นผู้ตัดสินสุดท้าย; ห้าม client กำหนด actor/role เอง; ข้อความ 404/403 ต้องไม่เผยชื่อ/รูป/preview/latest หรือผลลัพธ์ของรายการที่ผู้ใช้ไม่มีสิทธิ์ และต้องตรวจทั้ง response และ state ที่ค้างในหน้า
- Audit log ต้องมีโครงสร้างข้อมูลรองรับ scope Family/Group และ retention ตาม ticket 10
- รายละเอียด invite/ownership flow อยู่ใน ticket 11; consent/retention/export format อยู่ใน ticket 10; module-specific rules อยู่ใน ticket 13–18
