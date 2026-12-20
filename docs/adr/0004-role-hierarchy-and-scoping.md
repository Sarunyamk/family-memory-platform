# Role หลายระดับ: Platform, Family และ Group พร้อมสิทธิ์แบบ additive

> สิทธิ์ Legacy ล่าสุดใช้ [ADR-0023](0023-legacy-creator-and-family-owner-management.md): active Family members รวม Viewer สร้าง ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้/จัดการ ไม่ใช่ Editor/Group Owner ทั่วไป ไม่มี private/groups bypass สิทธิ์กู้เดิม. Recipe/metadata/lifecycle ยังปิดใน ticket 16 ไม่ใช้ flow Story อัตโนมัติ

> สิทธิ์ Story ล่าสุดใช้ [ADR-0022](0022-story-creator-and-family-owner-editing.md): ทุก active Family member รวม Viewer สร้างได้ ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้/publish/unpublish/archive/เปิดกลับ/ลบ ไม่มี Owner private/groups bypass ไม่ใช่ Editors ทั่วไปหรือผู้ถูกแท็ก; สิทธิ์กู้เดิมและโมดูลอื่นยังใช้กฎของตน

> ขอบเขต Board ถูกแทนเฉพาะส่วนด้วย [ADR-0017](0017-family-board-space-and-object-ownership.md): บอร์ดทั้ง Family เท่านั้น ทุกสมาชิกสร้าง/เพิ่มได้; ผู้สร้างบอร์ดแก้ทุกวัตถุ ผู้ร่วมเพิ่มแก้เฉพาะของตน ผู้สร้างและ Family Owner จัดแผ่นได้. กฎโมดูลอื่นยังคงเดิม.

> อัปเดต 2026-12-19: [ADR-0016](0016-profile-ownership-and-delegated-editing.md) แทนสิทธิ์แก้ข้อมูลพื้นฐาน/รูปโปรไฟล์ที่ขัดกับกฎเจ้าของและผู้ช่วยเฉพาะรายด้านล่าง. สิทธิ์เนื้อหา/บริหาร/ความสัมพันธ์อื่นยังยึด scope เดิม; ผู้ให้/ถอนผู้ช่วยและข้อจำกัดผู้ช่วยใช้ ADR-0016.

## Context

ตระกูลใหญ่หนึ่ง **Family** มี **Family Group** (ตระกูลย่อย) หลายกลุ่ม แต่ละกลุ่มมี **Group Owner** และสมาชิกที่อาจมี role ต่างกัน ผู้ใช้หนึ่งคนอาจเป็นสมาชิกหลาย **Family**/กลุ่ม และอาจเป็นผู้ดูแลแพลตฟอร์มด้วย จึงต้องกำหนดขอบเขตของ role ให้ชัดเพื่อไม่ให้สิทธิ์ระดับหนึ่งรั่วไปยังอีกระดับหนึ่ง และเพื่อไม่ให้ **Family Owner** เห็นเนื้อหาของกลุ่มที่ตนไม่ได้เป็นสมาชิกโดยอัตโนมัติ

## Decision

- **Role มี 4 ชื่อหลัก** — **Platform Super Admin**, **Owner**, **Editor**, **Viewer** — แต่ Owner/Editor/Viewer แยกขอบเขตเป็นระดับ **Family** และระดับ **Family Group** จึงมี 7 role ที่ assign ได้: `platform_super_admin`, `family_owner`, `group_owner`, `family_editor`, `group_editor`, `family_viewer`, `group_viewer`
- **Role เป็น additive และ scoped:** **User** หนึ่งคนถือหลาย role พร้อมกันได้ใน **Family**/กลุ่มต่าง ๆ; role หนึ่งไม่แทนที่อีก role; การเป็น **Member** ของ **Family** ให้สิทธิ์ดูเนื้อหา public ของ **Family** ขั้นพื้นฐาน และ **Member** ที่ไม่มี role ถือเป็น **Viewer** โดยปริยาย
- **Platform Super Admin:** จัดการ **User**, **Family** และ role ทั้งแพลตฟอร์ม; แก้ไขเนื้อหาได้เฉพาะ **Family** ที่ตนเป็น **Member** หรือ **Family Owner**; **Family** อื่นเห็นเพียง metadata/สิทธิ์; การทำแทน **Family Owner** ในงานบริหารทำได้พร้อม audit log
- **Family Owner:** มีได้หลายคนต่อ **Family**; จัดการสมาชิก สิทธิ์ การสร้างกลุ่ม และ assign **Group Owner**; แก้ไขเนื้อหา public ของ **Family** และกลุ่มที่ตนเป็นสมาชิก; กลุ่มที่ตนไม่เป็นสมาชิกเห็นเพียง metadata/จัดการสิทธิ์ได้ แต่ไม่เห็นเนื้อหา
- **Group Owner:** หนึ่งคนต่อกลุ่ม; จัดการสมาชิก สิทธิ์ และเนื้อหาของกลุ่ม; ไม่สร้างบัญชี **User**
- **Editor:** เพิ่ม/แก้เนื้อหาตาม scope; แก้โปรไฟล์หรือ Storybook ของตนเองและของ **Member** ที่ตนเองเพิ่ม; แก้ board ที่มองเห็น; ไม่จัดการ role; **Group Editor** จำกัดเฉพาะกลุ่มที่ตนเป็นสมาชิก
- **Viewer:** อ่านอย่างเดียวตาม scope ยกเว้นแก้ข้อมูลพื้นฐาน/รูป Member Profile ตัวเองตาม [ADR-0008](0008-viewer-self-member-profile-edit.md) ที่ผู้ใช้ยืนยันภายหลัง ไม่ให้แก้ความสัมพันธ์หรือข้อมูลผู้อื่น
- **Member ที่ไม่มี User:** อยู่ในผัง/กลุ่มได้ แต่ login/แก้ไข/รับแจ้งเตือนไม่ได้

## Considered Options

- **Role เดียวต่อ User ทั้งระบบ** — ปฏิเสธเพราะผู้ใช้ต้องมีสิทธิ์ต่างกันในแต่ละ **Family**/กลุ่ม
- **Family Owner เห็นทุกกลุ่มใน Family** — ปฏิเสธตามคำยืนยันล่าสุด เพราะเนื้อหากลุ่มย่อยควรเป็นส่วนตัวจาก owner ที่ไม่ได้เป็นสมาชิก
- **Platform Super Admin แก้เนื้อหาทุก Family** — ปฏิเสธเพราะละเมิดความเป็นส่วนตัวของครอบครัวอื่น; ใช้ membership เป็นเงื่อนไข

## Consequences

- ต้องมี authorization check ทั้งระดับ **Family** และ **Family Group** ในทุก query/mutation; ห้ามอนุมานสิทธิ์จาก role ระดับ **Family** ไปยังกลุ่มโดยอัตโนมัติ
- UI ต้องแสดง role และขอบเขตให้ชัด (Family vs Group) และป้องกันการ assign role ข้าม **Family**
- การนับ/แสดงสมาชิกและสิทธิ์ต้องรองรับ **User** ที่มีหลาย role พร้อมกัน
- เนื้อหา `private` ยังต้องมีกฎแยก (ticket 22/09) — ADR นี้ไม่ให้สิทธิ์ owner เข้าถึง `private` โดยอัตโนมัติ
