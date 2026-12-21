# แผนปิดคำถามก่อนเริ่ม implementation — Our Roots

วันที่ตรวจ: 2026-12-18
สถานะ: แผนเสนอจากการทบทวนเอกสาร ยังไม่ใช่ข้อตัดสินใจผลิตภัณฑ์ใหม่

ภาพรวมทั้งโครงการและ phase ปัจจุบันอยู่ใน [Phases / Roadmap](../../docs/roadmap.md); รอบการคุยทั้งหมดในแผนนี้อยู่ภายใน Phase 0

อัปเดตปัจจุบัน 2026-12-19: มี [requirements](../../docs/requirements.md)/[open questions](../../docs/open-questions.md)/[ดัชนี](../../docs/README.md) และ [สเปกผัง/แผนตรวจรับ](../../docs/tree-layout.md) แล้ว. บัญชี ticket 11 และผัง ticket 12 resolved ในขอบเขตเอกสาร; frontier ถัดไปตามเลขคือ ticket 13 บอร์ด. ตรวจ metadata สดจาก tracker และ STATUS เสมอ; ยังอยู่ Phase 0.2 ไม่อนุมัติ implementation/library หรือถือว่าระบบผ่าน QA.

## ฐานที่ใช้

- [Wayfinder Map](map.md): destination ครอบคลุม Must และ Should ที่ระดับ implement-ready เท่ากัน; ส่งมอบ Must ก่อน Should
- [SRS](../../Our_Roots_SRS.md): baseline requirement และ FR/AC
- [Glossary](../../GLOSSARY.md), [ADRs](../../docs/adr/), tickets ใน tracker (เดิม 22 รายการ เพิ่ม Memory/Media/Life Book แล้ว) และ [prototype README](../../prototype/README.md)
- ผล research ของ stack, auth/email และ realtime ที่ผูกจาก tickets: ถือเป็นข้อมูลเดิมสำหรับวางแผน รอบนี้ไม่ได้ตรวจเว็บหรือรับรองเวอร์ชัน ราคา โควตา และ API ซ้ำ

## สถานะจริง

- ก่อนรอบ research นี้มี resolved 8 รายการ: stack, auth/email, realtime research, Family/Member, relationships, roles/authorization, privacy และ Family Groups; ดูผลล่าสุดจาก [STATUS](../../docs/STATUS.md) และ metadata ของ tickets
- งานที่เหลือประกอบด้วย research และ grilling รวม Memory/Media/Life Book ที่เพิ่มแล้ว; จำนวน open/claimed เปลี่ยนตามรอบงาน อย่าใช้ตัวเลข snapshot เดิมเลือก frontier
- Frontier ตาม dependency ปัจจุบัน: R2/media research, LINE/cron research, ops research, บัญชี/คำเชิญ, ผังต้นไม้, วัตถุบอร์ด, Time Capsule (Legacy ตัดออกแล้ว)
- Prototype เป็นหลักฐานแนวทาง UI; ยังไม่มี backend/auth/upload/playback/realtime จริง การทดสอบที่ README รายงานเป็นของ prototype ไม่ใช่หลักฐานผ่านของระบบ production
- Map มี context pointers ของ research เดิมแล้ว; agent หลักจะเพิ่มผล research ใหม่หลังตรวจรับแต่ละรายงาน

## เรื่องที่ตกลงแล้ว ไม่ต้องเริ่มถามใหม่

- Member แยกต่อ Family; User อยู่หลาย Family ได้; Member ไม่จำเป็นต้องมี User
- ใช้ชื่อเล่นและฉายา ไม่เก็บชื่อจริง/นามสกุล; ปีเกิดและเสียชีวิตเป็นปี พ.ศ. เท่านั้น
- ความสัมพันธ์จริงเป็น parent-child/partner; เครือญาติอื่น derive จากกราฟ; ไม่อนุญาต parent cycle
- Family Group แบน สมาชิกอยู่ได้หลายกลุ่ม; roles 7 แบบตาม scope; visibility family/groups/private
- Private ไม่เปิดให้ Owner/Admin ผ่าน UI ปกติ; Platform Super Admin เป็นผู้สร้าง/เชิญ User ใหม่
- บอร์ดต้องแก้ร่วมกันแบบ online พร้อม presence และ undo แยกผู้ใช้; ไม่มี offline editing
- Consent, AI label, soft delete 30 วัน, privacy-filtered export และ retention ตาม ADR-0007
- Modern Heritage, ภาษาไทย, mobile-first, ตัวอักษรอย่างน้อย 16px, touch target 48px และ WCAG 2.2 AA

## ลำดับทำงานที่เสนอ

### รอบ 1 — ปิดข้อจำกัดบริการและงบประมาณ

งาน agent เสร็จแล้ว: [R2 และ media pipeline](issues/04-r2-media.md), [LINE และ cron](issues/05-line-cron.md), [backup/observability](issues/06-ops-backup.md) ตรวจ official sources และบันทึกหลักฐานแยกไฟล์แล้ว ข้อเท็จจริงพร้อมใช้คุยต่อแต่ยังไม่รับรอง free-tier fit หรือเลือกบริการ

คำตอบผู้ใช้ล่าสุด: เว็บครอบครัวใช้ฟรี/ไม่ใช้ library เสียเงิน ยึดงบบริการตั้งต้น 0 บาท; pilot ประมาณ 10 คนพร้อมกัน ส่วนใหญ่ดู แต่ต้องเผื่อทั้ง 10 คนแก้บอร์ดเดียวกันได้ ยังต้องคุยจำนวน Family/User รวม, viewers เพิ่ม, ปริมาณ/ขนาดไฟล์ และผู้รับผิดชอบระบบ Research ต้องตรวจว่า free tier ทำ requirement ได้จริง หากติดข้อจำกัดให้นำกลับมาคุยก่อน ไม่เลือก paid plan หรือลด scope เอง

ผลที่ต้องได้: ข้อจำกัดที่ตรวจแล้ว + ทางเลือกพร้อมต้นทุน/ภาระดูแล; ยังไม่เลือก realtime provider จากผล research อย่างเดียว ต้องเทียบกับ semantics ในรอบบอร์ด

### รอบ 2 — บัญชี คำเชิญ และการเริ่ม Family

ใช้ [ชีวิตบัญชีและหลาย Family](issues/11-auth-invite-multifamily.md)

- Login เลือกแล้วเป็น [local invite/passphrase/session](../../docs/authentication.md) ตาม ADR-0009 ไม่ผูกอีเมล/LINE; ยังไม่เลือก library รายละเอียด account lifecycle ที่ยังเหลือตาม open questions
- บัญชีแรก/Platform Super Admin คนแรกเกิดอย่างไร และ User ที่ Admin สร้างแล้วเริ่ม Family แรกอย่างไร
- เมื่อเชิญ User เข้าสู่ Family จะผูกกับ Member เดิมอย่างไร ใครยืนยันตัวตน และป้องกันผูกผิด/Member ซ้ำอย่างไร
- แยกคำขอให้ Admin สร้าง User ใหม่ กับการเพิ่ม User ที่มีอยู่แล้วเข้า Family/กลุ่ม
- คำเชิญหมดอายุ/ส่งซ้ำ/เพิกถอน/ยอมรับ และการสลับ Family ใน UI
- ออก/ระงับ/ปิดบัญชีแล้วเกิดอะไรกับ Member, เนื้อหา, กลุ่ม และ ownership โดยยึด ADR เดิม

ผลที่ต้องได้: flow ตั้งแต่ยังไม่มีบัญชีจนเปิด Family ได้ + สถานะและกรณีผิดพลาด + ownership ของแต่ละ action

### รอบ 3 — สื่อ ความทรงจำ และ Life Book

ใช้ [ความทรงจำ คลังสื่อ และการประกอบ Life Book](issues/23-memory-media-life-book.md) ที่แตกเพิ่มจากช่องว่างเดิม อาศัยผล R2/media และ privacy; ปิดโมเดลแล้วตาม [review/งานรับช่วง](media-life-book-review.md); API19/Ops20/QA21รับcontract/processing/งบ/ผลทดสอบต่อ

- Memory เป็นรายการที่สร้างเองได้ หรือเกิดจาก Media/Board/Story; สร้าง/แก้/ค้นหา/ลบจากหน้าใด มี field และสถานะอะไร
- Life Book เป็นมุมมองรวมข้อมูลอัตโนมัติเพียงใด และมีข้อความ/บท/ลำดับที่ผู้ใช้จัดเองได้หรือไม่
- Media Library อยู่ระดับ Family หรือเจ้าของ; reuse, tag/ถอด tag, แก้ caption/วันที่/AI label และกรณีสื่อซ้ำ
- เมื่อ Board เห็นทั้ง Family แต่อ้าง Media ที่ private จะบล็อก แสดง placeholder หรือให้เปลี่ยนผู้ชมอย่างชัดเจน; ห้ามขยายสิทธิ์โดยอัตโนมัติ
- สื่อเดิมถูกใช้ในหลายเนื้อหา เมื่อซ่อน/ถอน consent/ลบ ต้องกระทบแต่ละจุดอย่างไร
- ยืนยันชนิด/ขนาดไฟล์ที่รองรับจริงและ UX processing/error/retry จากผล research
- ขั้นตอนรายงาน/ขอซ่อน/restore/export และเจ้าของงานใน UI

ผลที่ต้องได้: โมเดล Memory/Media/Life Book และตารางกฎการอ้างอิงสื่อข้ามเนื้อหา พร้อมหน้าจอที่ขาด

### รอบ 4 — ผังต้นไม้และการนำทาง

ใช้ [ผังต้นไม้ขนาดใหญ่](issues/12-tree-layout-scale.md)

- Layout ร่วมของ Family หรือส่วนตัว; ใครปรับได้; reset และการแก้พร้อมกัน
- พับกิ่ง/ค้นหา/focus/list view สำหรับ 300–1,000 คน 10 รุ่น โดยยังเปิดคนที่ไม่เชื่อมผังได้
- การจัดคู่ปัจจุบัน/อดีตคู่/parent หลายคน; ลำดับพี่น้อง และการแสดง subtype
- Generation ที่ override ขัดกับ parent ใหม่ต้องเตือนหรือแสดงอย่างไร โดยคงกฎ ADR-0002
- คืน viewport เมื่อกลับจาก Life Book, ทางเลือกใช้คีย์บอร์ด/ปุ่ม และขอบเขต export ภาพผัง

ผลที่ต้องได้: กฎ layout + flow มือถือ + dataset และวิธีวัดความลื่นไหล

### รอบ 5 — บอร์ดและ realtime

ทำ [วัตถุบอร์ด](issues/13-board-object-model.md) ก่อน [collaboration semantics](issues/14-realtime-collaboration-semantics.md)

- ชนิด object รุ่นแรก, fields, transforms, lock, layer, duplicate/delete และ limits
- กรณีสองคนย้าย/พิมพ์/ลบ object เดียวกัน ผลที่ผู้ใช้เห็นควรเป็นอย่างไร
- Undo ของคนหนึ่งหลังอีกคนแก้ต่อควรทำอะไร; reload แล้ว undo ยังมีหรือไม่
- หลุดเน็ตขณะแก้ บันทึกสำเร็จหมายถึงอะไร และ reconnect แล้วรับ state อย่างไร
- แหล่งข้อมูลหลัก, persistence/snapshot ลง Neon และวิธีกู้เมื่อ realtime provider ล่ม
- เมื่อเปลี่ยนสิทธิ์ระหว่างอยู่ในห้อง ให้หยุดอ่าน/แก้และแจ้งผู้ใช้แบบใด
- เลือก provider หลังเทียบ semantics, ขนาดห้อง, งบ และภาระดูแล

ผลที่ต้องได้: ตารางสถานการณ์หลายผู้ใช้พร้อมผลลัพธ์ที่คาดหวัง + ADR สถาปัตยกรรม realtime

### รอบ 6 — Story และโมดูล Should

- [Living Stories](issues/15-living-stories-model.md): media ต่อ scene, เสียงซ้อน/trim/duration, draft/publish, caption, fallback และ player มือถือ
- Family Legacy ถูกตัดออกตามคำสั่งผู้ใช้ 2026-12-20 / [ADR-0025](../../docs/adr/0025-remove-family-legacy-from-product-scope.md); ticket 16 ปิดเพราะ removed ไม่ต้องคุย recipe/ผู้ถ่ายทอดหรือสร้างสเปกโมดูลนี้.
- [On This Day บนเว็บ](issues/17-on-this-day-line.md): วางแผน source/date/UX/QA และพัฒนาหลัง main features เช่นเดียวกับ Capsule; LINE ทีหลังตาม ADR-0026 ล่าสุด ไม่พักโมดูล OD ทั้งหมด.
- [Time Capsule](issues/18-time-capsule.md): ผู้รับ, seal/ถอน, ผู้ส่งหรือผู้รับออกจาก Family, Family ถูกลบ, ก่อนเวลาใครเห็นอะไร และ export ที่ไม่เปิดเนื้อหาก่อนกำหนด

ผลที่ต้องได้: state transitions + UX/acceptance ของทุกโมดูล; เอกสารครอบคลุม Should ก่อน implementation ตาม destination เดิม แต่การส่งมอบยังเรียง Must → Should

### รอบ 7 — รวมสัญญา API, ops และเกณฑ์ส่งมอบ

- [API contract](issues/19-api-contract.md): agent ร่าง route/schema/error/version/idempotency/rate limits จาก decisions ที่ปิดแล้ว ผู้ใช้พิจารณาผลต่อพฤติกรรมและข้อจำกัด
- [Operations/go-live](issues/20-ops-go-live.md): ผู้ดูแล, staging/prod, backup/restore, job/queue, monitoring, quota/budget และขั้นตอนเปิดจริง
- [Testing/accessibility/performance](issues/21-testing-accessibility-performance.md): อุปกรณ์เป้าหมาย, หลักฐานผ่าน, dataset ใหญ่, multi-client, restore drill และ Definition of Done
- รวม canonical docs: requirements, architecture, data model, API, UX, media/realtime, operations, test plan และ FR/AC → task → test → milestone

ผลที่ต้องได้: specification ที่ coding agent ใช้ได้ + implementation tasks แยกไฟล์ต่อ ticket และลำดับ P1–P5 ที่ตรวจสอบความสำเร็จได้

## จุดที่ต้อง reconcile ก่อน freeze schema

1. จัดเอกสารแล้ว: requirements ปัจจุบันมีตารางแทนที่ Supabase Auth/DB, 3 roles, Owner เชิญ User ใหม่, ชื่อจริง/วันเกิดเต็ม, board lease และเป้า 100 คน โดยเก็บ SRS baseline ไว้ การลงมือให้เริ่มอ่าน requirements แทนการใช้ SRS เดี่ยว ๆ
2. ยืนยันแล้วตาม ADR-0008: Viewer แก้ basic Member Profile/รูปตัวเองได้; login/identity/session ตาม ADR-0009 และผู้ใช้เป็น Super Admin คนเดียวก่อน เหลือ account lifecycle และ capability precedence ตาม tickets ที่เกี่ยวข้อง
3. Role additive กับ capability ที่ถอดรายคน ต้องกำหนด precedence เมื่อสิทธิ์จากหลาย role ซ้อนกัน รวมสิทธิ์แก้ private ที่ได้รับเพียง allowlist สำหรับการดู
4. URL สื่ออายุไม่เกิน 5 นาที กับ export link 7 วันเป็นคนละกรณี ต้องออกแบบการตรวจสิทธิ์/เพิกถอนของ download endpoint และระบุว่า URL ที่ออกไปแล้วมีผลค้างนานเท่าใด
5. Capsule ที่เก็บต่อหลัง Family ถูกลบต้องมีกฎยืนยันผู้รับ/สิทธิ์เปิดที่ไม่พึ่ง Family membership ที่ถูกลบไปแล้ว และข้อยกเว้น retention/export ชัดเจน
6. Personal Profile, Memory, media reuse และหน้าจอจัดการสมาชิก/กลุ่ม/สิทธิ์ยังต้องมี flow ครบ; prototype README ระบุว่ายังไม่มีหลาย flow เหล่านี้

## เกณฑ์พร้อมเริ่ม coding

- คำสั่งผู้ใช้ 2026-12-18: หลังเอกสารพร้อม ต้องกลับมาถามเรื่อง library และแนวทางเขียนโค้ดอีกครั้ง และบันทึกข้อสรุปที่ยืนยันก่อนเริ่ม code รวมถึง setup/scaffold; ไม่ถามหรือเลือก conventions แทนผู้ใช้ในช่วงจัดเอกสารนี้
- คำถามที่เปลี่ยน schema, authorization, lifecycle หรือ provider ถูกปิด พร้อมหลักฐานและ ADR ที่เกี่ยวข้อง
- มีตาราง entity/relations/invariants รวม Memory, Media, Group, scoped Role/Capability, Invitation และ Capsule
- มี UX flows สำหรับ happy path, loading/empty/error, retry/conflict, ไม่มีสิทธิ์ และการลบ/คืนข้อมูล
- มี API contract, env/service inventory, migration/seed strategy และแผน background jobs
- มีเกณฑ์ทดสอบที่วัดได้ และงาน implementation ทีละ vertical slice
- ตรวจ dependency/provider ที่จะใช้จากแหล่งจริงอีกครั้งก่อน pin; research resolved ไม่เท่ากับ install/build ผ่าน
- รายละเอียดการเปิดจริงที่ไม่เปลี่ยนโครงสร้าง เช่นวันเปิดระบบและการกรอก secrets ทำภายหลังได้ แต่ต้องมีเจ้าของงานและ release gate

## ขั้นต่อไปที่เสนอ

ชีวิตบัญชี/คำเชิญและ research สื่อ/LINE/ops ปิดแล้ว เลือก frontier สดตาม tracker (เลขแรกคือผังต้นไม้) สำหรับรอบถัดไป; Memory/Media/Life Book พร้อมคุยหลัง media research และต้องปิดก่อน API จะใช้ลำดับเชิงหัวข้อด้านบนหรือเลือกงานที่ผู้ใช้ระบุก็ได้ แต่ไม่เปิดหลาย non-research decision พร้อมกัน

แต่ละรอบคุยใช้ grilling + domain-modeling; งาน review/ออกแบบ UI ใช้ ui-ux-pro-max และเทียบ prototype เมื่อคุยจบจึงบันทึก ADR/Glossary และ resolve ทีละ decision ticket ตาม Wayfinder
