# คำถามที่ยังเปิดก่อน implementation

ปรับปรุง: 2026-12-18 — ดัชนีนี้แยกข้อกำหนดที่ยังไม่ตัดสินใจออกจาก [requirements](requirements.md) ไม่ใช่คำตอบหรือการ reopen tickets ที่ resolved แล้ว สถานะงานจริงยังอยู่ใน tickets; `Question`/`Progress` เก่าใน resolved tickets เป็นประวัติ

## 1. ข้อขัดแย้งและรายละเอียดข้ามโมดูล

แต่ละประเด็นต้องบันทึกคำตอบใน ticket ที่ระบุและอัปเดต ADR/requirements ที่เกี่ยวข้อง เมื่อคำตอบเปลี่ยนกฎที่เคยยืนยันต้องระบุว่าแทนที่ข้อใด ผู้ใช้ตัดสินใจเรื่องพฤติกรรม/สิทธิ์; agent เตรียมตัวเลือกและหลักฐานทางเทคนิค

| ID | คำถามและหลักฐานที่ยังไม่ตรง/ไม่ครบ | ที่รับคำตอบ | ผู้ตัดสินใจ / ช่วงที่ต้องปิด |
| --- | --- | --- | --- |
| OQ-01 | ADR-0007 ให้ User ดู/แก้โปรไฟล์ตัวเอง แต่ ADR-0004/0006 กำหนด Viewer อ่านอย่างเดียว: account profile ต่างจาก Member Profile อย่างไร Viewer แก้ field ใดได้ | [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) และ clarify ADR-0006/0007 | ผู้ใช้ / ก่อนเขียน profile authorization |
| OQ-02 | Roles additive แต่ Capability ให้/ถอดรายคน: deny จาก scope หนึ่งชนะ grant อีก scope หรือไม่; Editor เห็น private ผ่าน allowlist ได้แล้วมีสิทธิ์แก้หรือดูอย่างเดียว | [API/authorization contract](../.scratch/product-docs/issues/19-api-contract.md), ประกอบ [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md) | ผู้ใช้ / ก่อน freeze authorization; ยกคุยก่อนปิดวัตถุบอร์ด |
| OQ-03 | Default visibility `family` แต่ Group Editor สร้างเนื้อหาได้เฉพาะกลุ่ม: UI ค่าเริ่มต้น/ตัวเลือกที่ไม่มีสิทธิ์เป็นอย่างไร; prototype ปรับตามสิทธิ์อยู่แล้วแต่ยังไม่ใช่ decision ใหม่ | [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md), [Story](../.scratch/product-docs/issues/15-living-stories-model.md) และ API | ผู้ใช้ / ก่อนสร้างเนื้อหา |
| OQ-04 | Member Profile/ผังเห็นทั้ง Family แต่ Media มี visibility: portrait/card image ใช้ภาพ private ได้ไหม; Board/Story ที่เห็นกว้างกว่า Media จะแสดง/ปฏิเสธอย่างไร; consent withdrawal ต้องซ่อน reference ไหนบ้าง | [R2/media research](../.scratch/product-docs/issues/04-r2-media.md) สำหรับข้อเท็จจริง, [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md)/[Story](../.scratch/product-docs/issues/15-living-stories-model.md)/API สำหรับคำตอบผลิตภัณฑ์ | ผู้ใช้ + agent เสนอตารางสิทธิ์ / ก่อน schema Media และ reuse |
| OQ-05 | Memory มี entity ใน SRS แต่ยังไม่มีกฎสร้าง/แก้/สถานะ/ลบครบ; Life Book รวมข้อมูลอัตโนมัติหรือจัดบทเอง; ใคร tag/ถอด tag และเปลี่ยน Event Date ได้ | ต้องแตก decision ticket Memory/Media/Life Book ตาม [แผน](../.scratch/product-docs/pre-code-plan.md); API รับผลรวม | ผู้ใช้ / ก่อน freeze data model; ยังไม่ได้สร้าง ticket หรือเลือกคำตอบในรอบ sync |
| OQ-06 | ใคร bootstrap Super Admin/User แรก; คำเชิญผูก User กับ Member เดิมอย่างไร; `canCreateFamily` ให้แล้วใช้กี่ครั้ง/ถอนได้อย่างไร | [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) | ผู้ใช้ / ก่อน account/Family lifecycle |
| OQ-07 | Access URL media ≤5 นาที, export link 7 วัน และ requirement revoke ทันที: กลไกเข้าถึง/เพิกถอนและช่วงเวลาค้างของ URL ที่ออกแล้วคืออะไร | [API contract](../.scratch/product-docs/issues/19-api-contract.md), [ops](../.scratch/product-docs/issues/20-ops-go-live.md), media research | ผู้ใช้ยืนยันผลกระทบ + agent เสนอวิธี / ก่อนออกแบบ download/export |
| OQ-08 | Sealed Capsule ต้องเก็บหลัง Family ลบ แต่ผู้รับอาจไม่มี membership; ใครเปิดได้อย่างไร ผู้ส่งถอนหลัง seal ได้เมื่อไร และ export/backup ป้องกันเปิดก่อนเวลาอย่างไร | [Time Capsule](../.scratch/product-docs/issues/18-time-capsule.md) | ผู้ใช้ / ก่อน Capsule schema และ purge/export ที่เกี่ยวข้อง |
| OQ-09 | ออกจาก Family/ปิดบัญชีแล้ว Member คงอยู่ แต่ข้อมูลส่วนตัวในโปรไฟล์ต้องลบ/ไม่แสดง: แยก field ของ User/Member/เครดิตผู้สร้างอย่างไร; restore เนื้อหา private โดย Owner ทำได้โดยไม่เห็น body อย่างไร | [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md), [ops](../.scratch/product-docs/issues/20-ops-go-live.md) และ API | ผู้ใช้ / ก่อน deletion/restore schema และ flow |
| OQ-10 | Generation override/คู่สมรสกับกราฟที่เปลี่ยนต้องแสดงความขัดกันอย่างไร และ shared/personal layout ใช้กฎใด | [ผังต้นไม้](../.scratch/product-docs/issues/12-tree-layout-scale.md) | ผู้ใช้ / ก่อน Tree layout persistence |

## 2. งานที่ยังเปิดใน tracker

มี 14 tickets เปิด และ 8 resolved ณ วันที่ sync; อ่าน dependencies ปัจจุบันจากไฟล์ ticket โดยตรง

| ประเภท | งานที่ยังเปิด | ผลที่ต้องได้ |
| --- | --- | --- |
| Research โดย agent | [R2/media](../.scratch/product-docs/issues/04-r2-media.md), [LINE/cron](../.scratch/product-docs/issues/05-line-cron.md), [backup/observability](../.scratch/product-docs/issues/06-ops-backup.md) | ข้อจำกัดบริการพร้อม official sources/วันที่ตรวจ และทางเลือก; ทำตามโหมด research ที่ tickets ระบุ |
| คุยกับผู้ใช้ | [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md), [ผังต้นไม้](../.scratch/product-docs/issues/12-tree-layout-scale.md), [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md), [realtime](../.scratch/product-docs/issues/14-realtime-collaboration-semantics.md) | User flows, data invariants, conflict/undo/network/permission behavior และข้อตัดสินใจ provider |
| คุยกับผู้ใช้ | [Story](../.scratch/product-docs/issues/15-living-stories-model.md), [Legacy](../.scratch/product-docs/issues/16-family-legacy.md), [On This Day/LINE](../.scratch/product-docs/issues/17-on-this-day-line.md), [Capsule](../.scratch/product-docs/issues/18-time-capsule.md) | โมเดล/สถานะ/UX/acceptance ครบทุกโมดูล |
| Agent ร่างให้ผู้ใช้พิจารณา | [API](../.scratch/product-docs/issues/19-api-contract.md), [operations/go-live](../.scratch/product-docs/issues/20-ops-go-live.md), [QA/delivery](../.scratch/product-docs/issues/21-testing-accessibility-performance.md) | Contract, env/backup/restore/runbooks, เกณฑ์ทดสอบและ Definition of Done |

คำตอบผู้ใช้ล่าสุด: งบบริการตั้งต้น 0 บาท, เว็บครอบครัวใช้ฟรี/ไม่ใช้ library เสียเงิน, pilot ประมาณ 10 คนพร้อมกันและต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกัน ดู [requirements](requirements.md) และ Comments ของ map จำนวน Family/User รวม, viewers เพิ่ม, ปริมาณไฟล์ และเจ้าของ operations ยังต้องคุยก่อนเลือกบริการถาวร; research ต้องตรวจว่า free tier ทำ requirement ได้จริง ผล research ที่ resolved เป็น input ไม่ใช่หลักฐานอนุมัติ provider หรือยืนยัน install/build ผ่าน

## 3. เอกสารและหลักฐานที่ยังต้องผลิต

- Architecture/data model รวม scoped roles/capabilities, Group, Invitation, Memory และ media references; ห้ามคัด logical schema เก่าที่ขัด ADR มาใช้
- API และ environment contract ปัจจุบันแทน Supabase/lease assumptions เดิม
- UX flows จริงของ login/invite, สร้าง/สลับ Family, แก้ Member, จัดการกลุ่ม/สิทธิ์, upload, privacy requests และ Should features; [prototype limitations](../prototype/README.md) ยังมีหลายรายการที่ไม่ได้ทำ
- FR/AC → implementation ticket → test → milestone; device/performance matrix, multi-client/security/a11y tests และ restore drill ที่รันจริง
- Dependency/provider verification ก่อน pin และหลักฐาน build/test เมื่อได้รับงาน implementation; รอบจัดเอกสารไม่ได้ทำ research ซ้ำหรือรัน prototype tests

การ reconcile เอกสารเสร็จไม่เท่ากับการปิดคำถามเหล่านี้ ขั้นถัดไปคือคุยบัญชี/คำเชิญและทำ research ที่เหลือตาม [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md)
