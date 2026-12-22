> **API 2026-12-22:** [ร่างสัญญากลาง](api-contract.md) รับguardsที่ยืนยันแล้วมาออกแบบerrors/revision/idempotency และมี [route/action map ร่าง](api-action-map.md). ผู้ใช้ยืนยันUX403/404 หลังlogin แล้ว: อ่านไม่ได้→“ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”โดยไม่เผยการมีอยู่; อ่านได้แต่แก้ไม่ได้→“ไม่มีสิทธิ์แก้ไข”; หน้าlogin/activation/คำเชิญคงgeneric. ส่วนHTTP/fields/TTL/route/security limits/new code ยังเป็นร่าง API-C-01–12Planned ไม่ใช่libraryที่เลือกแล้ว; ticket19ยังclaimed.

> **2026-12-22 — OQ-02/break-glass:** capability override ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read`) — ไม่มี content-edit/Profile/Capsule ของคนอื่น/time/privacy; role-only powers ไม่อยู่ใน override รุ่นแรก. ไม่ทำช่องทาง break-glass ในแอปรุ่นแรก: ไม่มี role/ปุ่ม/API ให้ SA/FO อ่าน private; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ/offline infra runbook พร้อม audit/แจ้งเจ้าของ. ดู ADR-0005/0006, permissions, api-action-contract ข้อ 2; รายละเอียด representation/inheritance/role mapping ยัง OQ-02/API19.

> **2026-12-22 — OQ-08/OQ-09 และ Family invariant:** Active User ต้องอยู่ใน Family ใหญ่อย่างน้อยหนึ่ง Family เสมอ; ถอด membership หรือลบ Family ที่จะทำให้ Active User เหลือศูนย์ Family ถูกบล็อกจนกว่า User จะมี Family อื่น (บัญชีรอรับคำเชิญ/ยังไม่เปิดใช้ยกเว้นจนกว่า accept/activate; Inactive คง membership และก่อนเปิด Active ต้องมีอย่างน้อยหนึ่ง Family). เมื่อ Family ถูกลบ sealed Capsule ที่ยังไม่ถึงวันเปิดถูกเก็บพร้อมรายชื่อผู้รับเดิม; ผู้รับ User เดิมยัง login เปิดได้เมื่อถึงกำหนดแม้ไม่มี membership ของ Family เดิม; เจ้าของ active ยกเลิก/ลบก่อนกำหนดได้; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ถ้าไม่มีผู้รับที่ใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; export/backup ไม่เปิด body ก่อนเวลา. Blind restore ข้อมูล private: FO/SA กู้คืนภายใน 30 วันโดยเห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา ไม่มีชื่อ/preview/body; restore คืน visibility/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์อ่าน/admin; audit; เจ้าของกู้คืนของตนได้. ดู ADR-0007/0013/0029, time-capsule, open-questions; รายละเอียดกลไก/หลักฐานยัง API19/Ops20/QA21.

> **Media/Life Book ล่าสุด:** ใช้ [media](media.md)/ADR-0032/0033, [Life Book](life-book.md)/ADR-0034 และ [แท็กสมาชิก](member-tags.md) สำหรับข้อกำหนดที่ยืนยันแล้ว รวมสิทธิ์source/reuse/ซ่อน-แสดงกลับ/รูปซ้ำ/แก้ชน. คลังไม่มีปุ่มเปลี่ยนผู้ชมหรือลบsourceโดยตรง การลบรูปทำที่จุดใช้งาน และcleanupตามreference+retentionเดิม. วันที่sourceแยกMemoriesEventDate ไม่syncอัตโนมัติหรือจัดLife Bookใหม่จากวันที่รูปยืนยันแล้ว. ชื่อ/วันที่/แท็กsourceเป็นข้อมูลเสริมเติมภายหลังได้ตามสิทธิ์ ไม่ยกเว้นconsent/required fieldsโมดูลอื่นยืนยันแล้ว. ครอบครัวมีทั้งiPhone/Android ต้องทดสอบuploadและแสดงข้ามเครื่องยืนยันแล้ว เป้าหมายรับภาพนิ่งHEIF/HEICแล้วแปลงเป็นwebmainผู้ใช้ยืนยันแล้ว แต่ยังต้องพิสูจน์pipelineฟรี/quality; outputJPEG/PNGยืนยันแล้วและไม่เลือกlibrary. ข้อค้างprocessing/contractอยู่ [ผลทบทวน23](../.scratch/product-docs/media-life-book-review.md). จำนวนไฟล์เริ่มต้นยังไม่ทราบ ไม่ตั้งforecast/GBเอง.

# Our Roots — ข้อกำหนดปัจจุบัน

> ค่าขนาดสื่อล่าสุดอนุมัติแล้ว: รูปไฟล์หลักฉบับเว็บขอบยาว≤2048px/≤2MB รักษาสัดส่วนไม่crop/upscaleภาพเล็ก; วิดีโอ≤100MBและ≤10นาทีต่อคลิปทั้งคู่ ตาม [media](media.md)/ADR-0032. Inputภาพ≤20MB/ภาพนิ่งเท่านั้น ไม่รับanimated/RAWยืนยันแล้ว; HEIF/HEICเป็นเป้าหมายภาพนิ่งที่ยืนยันแล้ว รายการภาพนิ่งJPEG/JPG/PNG/WebP/HEIF-HEICยืนยันแล้ว video inputMP4/H.264/AACเมื่อมีเสียงหรือไม่มีเสียงยืนยันแล้ว ชนิดอื่นแจ้งส่งไฟล์ที่ผ่านไม่auto-convertตามmedia. outputรูปJPEGทั่วไป/PNGเมื่อต้องรักษาความโปร่งใส ไฟล์หลักหนึ่งรูปแบบต่อภาพยืนยันแล้ว ส่วนquality/GBรวมและpipelineยังต้องออกแบบและทดสอบ ไม่ใช่ผลผ่านstorageฟรี.

> นโยบายรูปล่าสุดตาม [ADR-0032](adr/0032-web-image-primary-and-video-admission.md): เก็บฉบับปรับขนาดสำหรับเว็บเป็นไฟล์หลัก ไม่เก็บต้นฉบับภาพความละเอียดเดิมซ้ำถาวร. ดาวน์โหลด/export/backupใช้ฉบับที่เก็บ ไม่แก้ไฟล์ในเครื่องผู้ใช้. วิดีโอไม่ผ่านsize/formatให้แจ้งส่งไฟล์ผ่านเงื่อนไข ยังไม่autoแปลงวิดีโอใหญ่. ค่าขนาดภาพ/วิดีโอยืนยันตามmediaแล้ว ส่วนGBรวม/format/libraryยังไม่เลือก ดู [media](media.md).

> Storageยืนยันแล้ว: พื้นที่Familyกองกลางไม่แยกGBคน SAปรับFamilycapภายใต้systemcap; FOดูแล/ขอเพิ่มแต่ไม่แก้GBเว้นมีSAด้วย. แยกจากจำนวนรายUserที่FO/SAปรับได้. พื้นที่เต็มปิดuploadใหม่แต่คงงานเดิมตามสิทธิ์/แสดงเหตุและยอดชัด ตาม [quotas](quotas.md)/ADR-0030;file-source/ตัวเลขMB-GB/บริการยังไม่เลือก.

> Quota requestยืนยันแล้ว: ฟีเจอร์/เพดานรวมใหม่/เหตุผลoptional หนึ่งคำขอรอต่อUser-Family-feature ผู้ขอยกเลิกได้/ไม่หมดอายุ ผู้ดูแลอนุมัติยอดจริงใช้ต่อเนื่อง ผลบนเว็บ. ปรับตรงถึงหรือเกินยอดที่ขอปิดว่าได้รับแล้วไม่เพิ่มซ้ำตาม [quotas](quotas.md)/ADR-0030. Board-Capsule media/bytesยังรอ23 ไม่เพิ่มroleหรือสิทธิ์เนื้อหา.

> **นโยบายล่าสุด 2026-12-21:** โควตาต่อ User ต่อ Family ค่าเริ่มต้น5 Board/5 Memories/5 Capsule รวมแบบร่างและรายการคงอยู่. Memoriesผสม20รูป+2คลิป คลิปละ10นาที. ลบทั้งรายการหลังยืนยันเป็นถาวร ไม่มีถังขยะ30วัน/restore คืนโควตาจำนวนเมื่อลบสำเร็จ ไม่ลบไฟล์ที่ใช้ที่อื่น ตาม [quotas](quotas.md)/[ADR-0031](adr/0031-confirmed-permanent-container-deletion.md). สิทธิ์ผู้กระทำเดิมคงไว้ ไม่ใช่หลักฐานว่า storage ฟรีพอ.

> **ลำดับพัฒนา 2026-12-21:** แผนผัง → บอร์ด → Memories ให้เสร็จก่อน แล้ว OD บนเว็บ/Time Capsule; LINE ทีหลังตาม [ADR-0026](adr/0026-defer-on-this-day-with-web-reminders.md). วางแผนเอกสารได้ตอนนี้ ไม่พัก OD ทั้งโมดูลหรือเริ่ม code ก่อนรอบ library/coding conventions.

> **เปลี่ยนขอบเขต 2026-12-20:** ผู้ใช้สั่ง “Legacy ตัดออก ไม่ทำ”. ตัด Family Legacy/คลังความรู้ครอบครัว รวมสูตรอาหาร ประเพณี กิจกรรม/เกม และคำสอนในโมดูลนี้ออกจากผลิตภัณฑ์ ไม่เลื่อนไป phase ถัดไปหรือเก็บเป็น backlog อัตโนมัติ. Ticket 16 ปิดเพราะตัดขอบเขต ไม่ใช่พัฒนาหรือทดสอบเสร็จ. เอกสารเดิม/ADR-0023/LG เป็นประวัติที่ไม่ใช้สั่ง implementation; ไม่กระทบหมวดกิจกรรมใน Memories. ข้อกำหนด scope ล่าสุดอยู่ [ADR-0025](adr/0025-remove-family-legacy-from-product-scope.md).

> **ข้อกำหนดปัจจุบัน 2026-12-20:** [ticket 15 Memories](../.scratch/product-docs/issues/15-living-stories-model.md) ปิดรอบโมเดล/พฤติกรรมแล้ว: 5 หมวด/3 ธีม/อัลบั้ม-ภาพเป็นฉาก, ผู้ชม Family/หนึ่งกลุ่ม, Like และ lifecycle ตาม [ADR-0024](adr/0024-memories-audience-and-likes.md). แผน MM-01–18 และ ST mapping อยู่ใน [สเปก](stories.md) ยังไม่รันจริง; API/Media/ops/QA ยังต้องปิดรายละเอียด ไม่ใช่ Phase 0 exit.

ปรับปรุง: 2026-12-20

เอกสารนี้รวม [SRS baseline](../Our_Roots_SRS.md), [ADRs](adr/) และคำตอบที่ยืนยันแล้วใน [Wayfinder Map](../.scratch/product-docs/map.md) เป็นจุดอ้างอิงปัจจุบันสำหรับวางแผนและพัฒนา เก็บ SRS เดิมไว้เพื่อ trace ที่มา; FR/AC IDs เดิมยังใช้ต่อ แต่ให้อ่านความหมายปัจจุบันจากเอกสารนี้

สถานะ: **รวมเอกสารแล้ว แต่ยังไม่พร้อม freeze schema/API** เรื่องที่ยังไม่ตัดสินใจอยู่ใน [open questions](open-questions.md) การรวมเอกสารไม่ถือเป็นการปิด tickets หรือยืนยันข้อเสนอทางเทคนิคที่ยังเปิด

## 1. ขอบเขตและลำดับส่งมอบ

Our Roots เก็บความสัมพันธ์และความทรงจำครอบครัวไทยผ่าน Family Tree, Life Book, Memory Boards และ Living Stories ผู้ใช้หลักอายุ 30–70 ปี ใช้มือถือเป็นหลัก

| ระดับ | ขอบเขต |
| --- | --- |
| Foundation | บัญชี, Family/กลุ่ม/สิทธิ์, media, privacy, backup และ operations |
| Must / MVP | Family Tree + Portrait Cards, Member Profile / Life Book, Memory Boards แบบ online multiplayer, Living Stories |
| Should / หลัง MVP | On This Day บนเว็บและ Time Capsule หลัง main features เสร็จ; LINE ภายหลังแยกต่างหาก. Export ภาพผังเป็น Should |

Destination การวางแผนครอบคลุมทั้ง Must และ Should ที่ระดับ implement-ready เท่ากัน; ลำดับส่งมอบยังเป็น Must → Should และ Should ไม่บล็อกการปล่อย MVP เมื่อถึงขั้น implementation

นอกขอบเขต: billing/subscription/paywall, public internet/guest links/public social network, Family Pok Deng/สำรับเกมเต็มรูปแบบ, native mobile app, AI generation/API, video rendering/export, offline-first editing/sync, UI อังกฤษเต็มรูปแบบในรุ่นแรก และการเชื่อม Recipe Book เดิม ใช้ข้อมูลสมมติใน seed/test

ไม่เก็บข้อมูลการเงิน เลขบัตรประชาชน รหัสผ่านจริงแบบอ่านกลับได้ หรือข้อมูลสุขภาพโดยเจตนา; เก็บเพียง hash ของ credential ในระบบ auth ตาม ADR-0009 แยกจาก Member Profile ข้อมูลครอบครัว/สื่อ/ข้อความยังต้องได้รับการปกป้องตาม privacy และสิทธิ์ที่กำหนด

Online multiplayer อยู่ใน Must แล้ว ส่วน CRDT เป็นทางเลือกสถาปัตยกรรมที่ยังไม่ตัดสินใจ ไม่ใช้ข้อความนอกขอบเขต multiplayer/CRDT เดิมใน SRS เป็นเหตุให้ตัดความสามารถแก้ร่วมกันออก

### ข้อมูล pilot จากผู้ใช้

ผู้ใช้ยืนยันเมื่อ 2026-12-18: ตายายมีลูกจริง 8 คน; สัปดาห์แรกคาดว่ามีคนเข้าใช้พร้อมกันประมาณ 10 คน ส่วนใหญ่ดู และต้องการบอร์ดแก้ร่วมกันคล้าย FigJam พร้อมป้องกันปัญหาแก้ข้อมูล/รูปชนกัน ดูหลักฐานใน [Comments ของ map](../.scratch/product-docs/map.md) ตัวเลขนี้ไม่ใช่จำนวนสมาชิกทั้งหมด ไม่ใช่ hard limit และคำว่า “คล้าย FigJam” ไม่ได้หมายถึงยืนยันทุก feature ของ FigJam

คำตอบเพิ่มเติมวันเดียวกันยืนยัน **ทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้** จึงใช้ ≥10 concurrent editors/board เป็น requirement; ผู้ใช้ประเมินบัญชีทั้งหมด30และคนใช้งานจริง12แล้ว (ไม่ใช่concurrent) จำนวนviewersพร้อมกันเพิ่ม/ปริมาณไฟล์ยังต้องระบุ; ตระกูลใหญ่1Familyกับประมาณ3กลุ่มย่อยยืนยันแล้ว ไม่ถือว่า pilot 10 คนเป็นเพดานระบบ

ข้อมูลเพิ่ม 2026-12-21: ผู้ใช้ประเมินช่วงเริ่มต้นประมาณ30บัญชีทั้งหมด และประมาณ12คนที่คาดว่าใช้งานจริง. 12ไม่ใช่การยืนยันconcurrentหรือสถานะActive/Inactiveของระบบ ยังรองรับ10editorsบอร์ดเดียวตามเดิม. ตระกูลใหญ่เริ่มต้น1Familyและอาจประมาณ3กลุ่มย่อยยืนยันแล้ว ไม่คูณพื้นที่/จำนวนquotaตามกลุ่มย่อย ไม่เปลี่ยนหลายFamily/grantsในอนาคต; จำนวนสมาชิกต่อกลุ่มยังไม่ระบุ; ผู้ใช้ตอบว่ายังไม่ทราบจำนวนรูป/วิดีโอเริ่มต้นและให้ทำเอกสารต่อ ไม่ใช้0/เต็มquotaแทนปริมาณจริง. ยังไม่เลือกGB/provider/libraryหรือรับรองfree-tier fit. ดู [กรอบพื้นที่ไฟล์](storage-planning.md) สำหรับสมมติฐานและเลขคำนวณที่ยังไม่ใช่ปริมาณใช้จริง.

ผู้ใช้ยืนยันมือถือทั้งiPhoneและAndroidเมื่อ2026-12-21; ต้องทดสอบเลือกไฟล์/อัปโหลด/แสดงผลข้ามแพลตฟอร์ม รายละเอียดaccepted formats/รุ่นOSขั้นต่ำและpipelineยังต้องปิด ไม่ถือว่าอนุมัติทุกformatหรือเลือกlibraryแล้ว.

### ข้อจำกัดค่าใช้จ่าย

เว็บใช้กันเองในครอบครัวและให้ใช้ฟรี ไม่มี billing/subscription/paywall และไม่ใช้ library ที่ต้องซื้อ license/paid add-on เพื่อให้ได้ฟีเจอร์จำเป็น ยึดงบบริการตั้งต้น **0 บาท** และเลือกแนวทางบริการฟรี/free tiers; ต้องตรวจ license และข้อจำกัดจริงรวม realtime, storage, email และ backup ก่อนเลือก หากทำ requirement ภายใต้ข้อจำกัดนี้ไม่ได้ ให้แสดงข้อจำกัด/ทางเลือกและกลับมาคุยผู้ใช้ก่อน ไม่อัปเกรดหรือเลือกบริการเสียเงินเอง ไม่ลด requirement 10 editors โดยเงียบ ๆ และยังไม่เลือก library ในช่วงจัดเอกสาร

## 2. Family, Member และข้อมูลเวลา

อ้างอิง [ADR-0001](adr/0001-family-scoped-member-identity.md), [ADR-0002](adr/0002-member-profile-and-generation-year-be.md), [ADR-0003](adr/0003-relationship-graph-derived-kinship.md)

- Member เป็นของ Family เดียว; User หนึ่งคนผูก Member ได้หนึ่งรายการต่อ Family ผ่าน `userId` แบบไม่บังคับ และอยู่หลาย Family ได้ ไม่มี global Person หรือการ sync โปรไฟล์อัตโนมัติข้าม Family
- Member ที่ไม่มี User อยู่ในผัง/กลุ่มได้ แต่ login/แก้ไข/รับแจ้งเตือนไม่ได้; ผู้เสียชีวิตมี Member Profile ได้
- ชื่อหลักคือ `nickname` บังคับ; `alias` ไม่บังคับ เป็นข้อความช่องเดียวคั่นหลายฉายาด้วยจุลภาค ไม่เก็บชื่อจริง/นามสกุล
- ชื่อเล่นบังคับกรอก; ต้องกรอก `birthYear` เป็นจำนวนเต็มปี พ.ศ. หรือเลือก “ไม่ทราบปีเกิด” อย่างชัดเจน ตาม [ADR-0015](adr/0015-required-member-birth-year.md) ซึ่งแทนกฎเว้นปีเกิดได้โดยไม่ตอบใน ADR-0002. ไม่เติมปีเดา/default/เลขศูนย์แทนปีที่ไม่ทราบ; ฟอร์มต้องแยกยังไม่ตอบกับเลือกไม่ทราบ. `deathYear` ยังเป็นปี พ.ศ. หรือ `null`; ไม่เก็บวัน/เดือนเกิดหรือเสียชีวิต และไม่แปลงค่าที่เก็บเป็น ค.ศ.
- `lifeStatus`: `living`, `deceased`, `unknown` (default) แยกจากปีเสียชีวิต อายุคำนวณตามปี; ผู้เสียชีวิตใช้ปีเสียชีวิตเมื่อมี ไม่มีปีเกิดไม่แสดงอายุ
- `generation`: root = 1; ลูก = generation สูงสุดของพ่อแม่ + 1; Editor override ได้ คู่สมรสที่ยังไม่มีพ่อแม่ใช้รุ่นของคู่ เมื่อ parent เปลี่ยนคำนวณลูกหลานใหม่ยกเว้นค่าที่ override
- ภาพ `portrait` และ `cardImage` ไม่บังคับ เป็นคนละภาพได้ แต่ละภาพเก็บไฟล์หลักฉบับเว็บตามADR-0032 ไม่ใช่สำเนาraw-resolutionเพิ่ม; fallback `cardImage` → `portrait` → placeholder.
- Event Date ของ Memory/Story มี precision ปี, เดือน+ปี, วัน+เดือน+ปี ไม่เดาวันที่จากปี และแยกจากปีเกิด/เสียชีวิตของ Member; timestamps ระบบใช้ UTC ตาม baseline
- เก็บ relationship จริงสองชนิด: directed parent-child (`biological`/`adoptive`/`step`/`foster`/`unknown`, optional `roleLabel`) และ unordered partner (`married`/`partnered`/`former`, optional ปีเริ่ม/จบ พ.ศ.) หนึ่งคู่มี partner edge เดียว
- ปฏิเสธ self-link, duplicate edge, cross-Family และ parent cycle; biological parent เกินสองคนและ partner ที่เป็นญาติทางเลือดให้เตือน/confirm ไม่ block; ไม่สร้าง step-parent edge อัตโนมัติ
- Derive พ่อแม่ คู่สมรส ลูก พี่น้อง ปู่ย่าตายาย หลานจากกราฟ นับ distinct Member ทุก subtype พร้อม breakdown; ยังไม่ derive ป้ายลุง/ป้า/น้า/อา/ลูกพี่ลูกน้อง
- ลบ Member ซ่อน edges เพื่อ restore; ลบ relationship ไม่ลบ Member หรือเนื้อหา

- Tree Root ที่ตั้งไว้ไม่เปลี่ยนอัตโนมัติเมื่อเพิ่มบรรพบุรุษเหนือขึ้นไป; generation ยังคำนวณตามกราฟ. ก่อนลบ Member ที่เป็น root ให้แสดงผังทั้งหมดที่อ้างอิง และต้องเปลี่ยน root ของแต่ละผังโดยผู้มีสิทธิ์ก่อนลบ รวม root คู่และคนที่เป็น root หลายผัง ตาม [ADR-0014](adr/0014-shared-tree-layout-and-personal-view.md); ไม่เลือก root ทดแทนอัตโนมัติ ไม่เพิ่มสิทธิ์ลบ/ตั้ง root และไม่กระทบการระงับบัญชี.

- หาก generation override ขัดกับกราฟ ให้เตือนพร้อมค่ารุ่นที่ระบบคำนวณ ผู้มีสิทธิ์เลือกคง override หรือกลับใช้ค่าคำนวณได้ ไม่แก้ override ทับเอง; graph invariants/การคำนวณลูกหลานที่ไม่ได้ override ยังใช้กฎเดิม ตาม ADR-0014.

## 3. Family Group, roles และผู้ชม

Legacy ถูกตัดออกตาม ADR-0025; ADR-0023/สิทธิ์ Legacy ใน baseline ไม่ใช่ข้อกำหนดปัจจุบัน ไม่มี actor matrix ของ Legacy ที่ต้อง implement.

อ้างอิง [ADR-0004](adr/0004-role-hierarchy-and-scoping.md), [ADR-0005](adr/0005-family-groups-audience-and-family-creation.md), [ADR-0006](adr/0006-authorization-permission-matrix-and-audit.md)

ข้อยกเว้น Viewer self-profile ที่ผู้ใช้ยืนยันภายหลังอยู่ใน [ADR-0008](adr/0008-viewer-self-member-profile-edit.md)

สิทธิ์ Story ล่าสุดใช้ [ADR-0022](adr/0022-story-creator-and-family-owner-editing.md): ทุก active Family member รวม Viewer สร้างได้ ผู้สร้างเรื่อง/Family Ownerที่ดูได้แก้และจัดการรายการ; ข้อยกเว้นADR-0034ให้เจ้าของโปรไฟล์ที่ผูกบัญชีถอดแท็กตนจากรายการที่เห็นและไม่อยู่คลังได้ ไม่แก้ส่วนอื่น; Viewer ผู้สร้างเข้าร่างตนได้ ไม่เห็นร่างคนอื่น และ Family Owner ไม่ bypass private/groups. สิทธิ์กู้เดิมตาม ADR-0007. ตาราง role/ADR เก่าต้องอ่านร่วมกฎนี้ ไม่เปลี่ยน Legacy/Profile/Board

บอร์ดมีข้อยกเว้นตาม [ADR-0017](adr/0017-family-board-space-and-object-ownership.md) และ [ADR-0018](adr/0018-family-owner-manages-all-boards.md): ทุกสมาชิก Family ที่ยังเข้าใช้ได้รวม Viewer สร้างบอร์ด/เพิ่มและแก้วัตถุตนได้; ผู้สร้างบอร์ดจัดการทุกชิ้นในบอร์ดตน และ Family Owner จัดการ metadata/แผ่น/ทุกวัตถุในทุกบอร์ดของ Family ได้ โดยคงเครดิตเดิม. ตาราง role ต้องอ่านร่วมกับกฎนี้ ไม่ขยายสิทธิ์ไปโมดูลอื่น.

- Family Group อยู่ภายใน Family เดียว กลุ่มแบนไม่ซ้อน มีชื่อบังคับ/คำอธิบาย optional ไม่มีปก; สมาชิกเลือก manual มีทางลัดเพิ่มทั้งสาขาครั้งเดียว ไม่ sync ตามกราฟอัตโนมัติ Member อยู่หลายกลุ่มได้ กลุ่มเป็นชุดสมาชิก/ตัวกรอง ไม่ใช่ workspace แยก
- User มีศูนย์หรือหลาย Family Groups ได้ แต่การใช้เนื้อหาตระกูลต้องมี Family membership; ไม่มี self-leave Family ใหญ่ ผู้ดูแลถอดสิทธิ์เฉพาะ Family ได้โดยข้อมูล/เครดิตคงเดิม ออกกลุ่มย่อยไม่เปลี่ยนสิทธิ์ตระกูล/กลุ่มอื่น ดู [ADR-0013](adr/0013-family-membership-and-group-exit.md) และ [account lifecycle](account-lifecycle.md)
- User ใหม่ที่ยังไม่เคยสร้าง/เข้าร่วม Family สร้าง Family แรกเองได้และเป็น Family Owner; ถ้าเข้าร่วม Family คนอื่นแล้ว การสร้างของตัวเองต้องได้รับอนุญาตเช่นกัน Family Owner หรือ Platform Super Admin ให้สิทธิ์หนึ่งครั้งสร้างเพิ่มหนึ่ง Family ใช้เมื่อสร้างสำเร็จและไม่คืน/รีเซ็ตจากการออกหรือลบ Family ตาม [ADR-0011](adr/0011-single-use-additional-family-creation-grants.md) แต่ละ Family เป็นอิสระ ผู้ใช้เป็น Super Admin คนเดียวก่อน มี private bootstrap/recovery ตาม ADR-0009
- **Active User ต้องมี Family ใหญ่อย่างน้อยหนึ่ง Family (ยืนยัน 2026-12-22):** การถอด membership หรือการลบ Family ต้องถูกบล็อกถ้าจะทำให้ Active User เหลือศูนย์ Family; ต้องเพิ่ม/ย้าย User เข้า Family อื่นก่อนโดยผ่านสิทธิ์/การยอมรับของ Family ปลายทาง ไม่มี auto-move; บัญชีที่ยังไม่รับคำเชิญ/ยังไม่เปิดใช้ยกเว้นจนกว่า accept/activate; Inactive คง membership ตาม ADR-0010 และก่อนเปิด Active กลับต้องมีอย่างน้อยหนึ่ง Family (ดู [ADR-0013](adr/0013-family-membership-and-group-exit.md), [account lifecycle](account-lifecycle.md))
- Roles เป็น additive และ scoped: `platform_super_admin`, `family_owner`, `group_owner`, `family_editor`, `group_editor`, `family_viewer`, `group_viewer`; Member ที่ไม่มี role เป็น Viewer โดยปริยายสำหรับการเข้าถึงของ User ที่ผูกไว้

| Role | ขอบเขตที่ยืนยันแล้ว |
| --- | --- |
| Platform Super Admin | จัดการ User/Family/สิทธิ์; สร้าง/เชิญ User ใหม่ได้ผู้เดียว; แก้เนื้อหาเฉพาะ Family ที่ตนเป็น Member/Owner; Family อื่นเห็น metadata/สิทธิ์ และงานบริหารแทน Owner ต้องมี audit |
| Family Owner | มีหลายคนได้; จัดการ Family/สมาชิก/สิทธิ์/กลุ่ม/assign Group Owner และตั้ง/เปลี่ยน root ผังใหญ่; แก้เนื้อหาทั้งตระกูลและกลุ่มที่เป็นสมาชิก; กลุ่มอื่นจัดการสิทธิ์/metadata ได้แต่ไม่เห็นเนื้อหา |
| Group Owner | หนึ่งคนต่อกลุ่ม ต้องเป็น Member ที่ผูก User; จัดการสมาชิก/สิทธิ์/เนื้อหาภายในกลุ่ม เพิ่มเฉพาะคนที่อยู่ใน Family แล้ว; ตั้ง/เปลี่ยน root ผังสาขาตนจาก Member ใน Family เดียวกันได้ โดยไม่ให้สิทธิ์แก้ความสัมพันธ์เพิ่ม ตาม ADR-0014 |
| Family Editor | เพิ่ม Member/relationship/เนื้อหาทั้งตระกูล, publish Story; ข้อมูลพื้นฐาน/รูปโปรไฟล์ใช้กฎเจ้าของ/ผู้ช่วยตาม ADR-0016 ไม่ได้สิทธิ์จากการเคยสร้างเพียงอย่างเดียวหลังผูกเจ้าของ; Life Bookเป็นมุมมองรวมอัตโนมัติ ไม่ให้แก้บทแยก; แต่ละต้นทางใช้สิทธิ์เฉพาะ ไม่ข้ามกฎโปรไฟล์; ไม่จัดการ role |
| Group Editor | เพิ่ม/แก้/ลบ/publish เนื้อหาในกลุ่มที่เป็นสมาชิก; โปรไฟล์ตามADR-0016; Life BookรวมอัตโนมัติตามADR-0034 ไม่ให้แก้บทแยก; ไม่จัดการ role |
| Family/Group Viewer | อ่านตามผู้ชมและ scope; ส่งออก PDF ภาพผังที่มีสิทธิ์ดูได้ตาม ADR-0014 ไม่เพิ่มสิทธิ์ export ZIP; แก้ข้อมูลพื้นฐาน/รูปโปรไฟล์ตัวเองตาม ADR-0008 หรือช่วยเฉพาะโปรไฟล์ที่ได้รับสิทธิ์ตาม ADR-0016 ไม่ให้สิทธิ์แก้คนอื่นทั่วไป/relationships และมอบต่อไม่ได้ |

- Owner เพิ่ม User เดิมเข้า Family/กลุ่มตาม scope และส่งคำขอให้ Super Admin เชิญ User ใหม่ได้; ไม่สร้าง User ใหม่เอง. การเชิญ User เดิมเข้า Family ยืนยัน 2026-12-22: Owner ระบุ username แบบตรงตัวที่รู้เอง ไม่มี list/search/directory/partial match ข้าม Family; ไม่พบ/Inactive/ไม่มีสิทธิ์ตอบ generic “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”; คำเชิญผูก Family/Member/role และผู้รับใช้บัญชีเดิมยอมรับโดยไม่ตั้ง/รีเซ็ตรหัส
- Capability ให้/ถอดราย User ได้ไม่เกินระดับและ scope ของผู้ให้ พร้อม audit. Explicit deny (ยืนยัน 2026-12-22) ใช้เฉพาะ adjustable capability ที่ปรับรายคนได้ เหนือ role/capability grant แต่ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family (ดู Member Profile/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเองตาม ADR-0008/0016) และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety. **Catalog ยืนยัน 2026-12-22:** ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read` ตาม scope) — ไม่มี capability ให้แก้ Memories/Profile/Capsule ของคนอื่น/time/privacy; FO ตั้ง/ถอน allow/deny สำหรับ catalog ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role) และไม่เกินระดับ/scope ตน, ระดับ FO/platform/Family Owner เป็นของ Super Admin เท่านั้น, คง last-owner/last-SA safeguards; role-only powers (ตั้งค่า Family/membership/role/Owner/creation grant/GB/storage cap/platform role) ไม่อยู่ใน override รุ่นแรก; representation/inheritance/revocation/role-preset mapping ยังเปิดใน OQ-02/API19; precedence เมื่อหลาย roles ซ้อนและรายละเอียด self-edit/private-edit ยังเปิด ห้ามเติมกฎเอง
- Visibility ของ Memory/Story/Capsule/Media: `family` (“ทั้งตระกูล”), `groups` (“เฉพาะกลุ่ม”, เลือกได้หลายกลุ่ม), `private` (“เฉพาะผู้ที่เลือก”) default `family`; กลุ่มคิดแบบ union
- Private ดูได้เฉพาะเจ้าของและ allowlist; allowlist เลือก Member ใน Family เดียวที่ผูก User แล้ว Owner/Admin ไม่มีสิทธิ์ดู private อัตโนมัติ. **ไม่ทำช่องทาง break-glass ในแอปรุ่นแรก (ยืนยัน 2026-12-22):** ไม่มี role/ปุ่ม/API ให้ SA/FO อ่าน private ของคนอื่น; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ (ขอความยินยอมเจ้าของ/คำสั่งศาล); กรณีระดับ infrastructure เป็น offline runbook พร้อม audit/แจ้งเจ้าของ ไม่นับเป็น feature
- Member Profile/ผังเห็นได้ทั้ง Family ไม่มี field-level hiding ใน v1; อีเมล/ข้อมูลบัญชี User เห็นเฉพาะเจ้าของและ Super Admin
- Search, On This Day และ notification กรองตามผู้ชมต้นทาง; private ไม่ปรากฏแก่ผู้อื่นที่ไม่มีสิทธิ์ Capsule ยังมีเวลา/ผู้รับเป็นเงื่อนไขเพิ่ม ห้ามใช้ visibility เปิด body ก่อนเวลา
- ลบกลุ่มที่มีเนื้อหาอ้างอิงไม่ได้ ต้องแสดงรายการ; ลบกลุ่มไม่ลบ Member/เนื้อหา ถอดสมาชิกแล้วสิทธิ์จากกลุ่มนั้นหายทันที
- มี Family Owner เหลืออย่างน้อยหนึ่งคนเสมอ คนสุดท้ายออกไม่ได้ก่อนโอน; Family Owner ปัจจุบันและ Super Admin แต่งตั้ง/โอน Family Owner ได้ Group Owner โอนให้สมาชิกกลุ่มได้ Family Owner/Super Admin assign แทนได้
- ห้ามระงับ/ถอด/ลด role ที่ทำให้ขาด Active Super Admin แม้เป็นการระงับตัวเองตาม [ADR-0012](adr/0012-last-active-super-admin-protection.md); grant สร้าง Family ที่ไม่ใช้คงอยู่จนใช้/ถูกถอนตาม ADR-0011 ไม่มี expiry อัตโนมัติ

กฎข้อมูลพื้นฐาน/รูป Member Profile ใช้ [ADR-0016](adr/0016-profile-ownership-and-delegated-editing.md) เป็นข้อจำกัดของทุก role: ก่อนผูกบัญชีผู้สร้างดูแลแทน เมื่อผูกแล้วคนในโปรไฟล์เป็นเจ้าของ; เจ้าของ/ผู้ดูแลแทนให้หรือถอนผู้ช่วยได้ และ Super Admin ช่วยจัดการสิทธิ์พร้อม audit. ผู้ช่วยเป็น User ที่ยังเข้า Family เดียวกันได้ รวม Viewer แก้เฉพาะข้อมูลพื้นฐาน/รูปโปรไฟล์ที่อนุญาตและมอบต่อไม่ได้. เมื่อผูกบัญชีเจ้าของให้พักสิทธิ์ผู้ช่วยเดิมจนเจ้าของหรือ Super Admin ยืนยันรายชื่อใหม่. หากผู้สร้างดูแลโปรไฟล์ที่ยังไม่มีบัญชีต่อไม่ได้ Super Admin ย้ายผู้ดูแลแทนเป็น User ใน Family เดียวกันได้พร้อม audit. ไม่ใช้ Family Owner/Editor ให้สิทธิ์แก้ทุกโปรไฟล์อัตโนมัติ ไม่เพิ่มสิทธิ์แก้ตรงให้ Super Admin และไม่เปลี่ยนเจ้าของเพราะ Inactive. สิทธิ์ความสัมพันธ์/บัญชียังคงเดิม.

เมื่อแก้โปรไฟล์หรือความสัมพันธ์เดียวกันซ้อนกัน ให้ผู้บันทึกทีหลังเห็นข้อความแจ้งและข้อมูลล่าสุด พร้อมคงสิ่งที่กรอกไว้ให้ทบทวนก่อนบันทึกใหม่ ไม่เขียนทับเงียบ ๆ; ตรวจสิทธิ์ล่าสุดและ graph invariants ก่อนบันทึกซ้ำ ตาม ADR-0014/0016. สิทธิ์แก้ความสัมพันธ์ยังเป็นผู้มีสิทธิ์ระดับ Family เดิม ไม่ได้เพิ่มจากผู้ช่วยโปรไฟล์. version/transaction/คนละฟิลด์ส่งต่อ API/realtime contract ไม่ใช้แทน merge/undo ของบอร์ด.

## 4. UX และ functional requirements

ข้อยกเว้นตามคำตอบผู้ใช้: Story ไม่ทำซับ/บทถอดเสียงหรือบังคับก่อน publish และไม่เพิ่มเป็น Should เอง; ข้อความประกอบฉากยัง optional. เป้า accessibility ด้าน caption/transcript ของ baseline จึงไม่ถือว่าครบหรือผ่านเต็มจาก scope นี้ QA 21 ต้อง trace ข้อยกเว้นและตรวจส่วนอื่นตามเดิม ไม่เอาข้อกำหนดที่ตัดออกกลับมา implement โดยอัตโนมัติ

ผัง/รายชื่อ: เมื่อเครื่องแสดงผังไม่ลื่น ให้แจ้งและเสนอเลือกสาขาหรือรายชื่อ/ค้นหา พร้อมบอกว่ายังมีข้อมูลส่วนอื่น ไม่ตัดข้อมูลเงียบ. รายชื่อค้นชื่อเล่น/ฉายา กรองรุ่น/สถานะชีวิต เปิด Life Book หรือดูคนนั้นในผังได้ ตาม ADR-0014. [แผนตรวจรับผัง](tree-layout.md) รวม flows/สถานการณ์และงานที่ต้องพิสูจน์ใน QA ยังไม่ใช่ผล benchmark หรือสเปก API/library ที่ freeze.

ทุกแถวสืบต่อ ID เดิมจาก SRS; รายละเอียดที่ระบุว่ารอ ticket ยังไม่ถือเป็น final interaction/schema

| IDs | ข้อกำหนดปัจจุบัน |
| --- | --- |
| UX-01–UX-02 | Thai-first เตรียม i18n; mobile-first อายุ 30–70; body ≥16px แนะนำ 17–18px, target 48×48px, WCAG 2.2 AA, text zoom 200% |
| UX-03–UX-04 | มีวิธีใช้งานทดแทน gesture ตามข้อจำกัดการเข้าถึง; บอร์ดมือถือเน้นลากวัตถุ/ลากมุม มีจุดจับหรือปุ่มหมุน ไม่บังคับแถบปุ่มทิศทาง/ขยายย่อซ้ำกับการลากเป็นเครื่องมือหลัก ตาม [boards](boards.md); วิธีทดแทน keyboard/screen reader ส่ง QA โดยไม่อ้างว่าผ่านแล้ว. โมดูลอื่นยังใช้กฎปุ่มทดแทนเดิม; bottom nav หน้าหลัก/ตระกูล/บอร์ด/เรื่องเล่า/เพิ่มเติม พร้อมชื่อไทยและไอคอน |
| UX-05–UX-06 | loading/empty/error/offline/retry/save status, confirm delete, undo ตามบริบท; reduced motion, ไม่ autoplay เสียง, alt text/caption/transcript |
| FT-01 | Portrait Cards แนว realistic heritage ใช้ชื่อเล่น/ฉายา/ปี พ.ศ. ไม่บังคับอันดับไพ่ |
| FT-02, FT-05 | Infinite canvas pan/pinch/+−/Fit/center, overview/detail, ค้นแล้ว focus รวมคนไม่เชื่อมผัง; เลือกผลค้นหาคนในกิ่งพับแล้วขยายเฉพาะทางจำเป็น; คนนอกสาขา/ไม่เชื่อม root เปิดมุมมองชั่วคราวที่คนนั้นและกลับผังเดิมพร้อมมุมมองเดิมได้ ไม่เปลี่ยน root; เปิด Life Book แล้วคืน viewport; ครั้งแรกเริ่ม root ครั้งต่อไปจำ zoom/pan/กิ่งพับแยกแต่ละผังในเครื่องนั้น มีปุ่มกลับจุดเริ่มต้น ไม่ sync มุมมองข้ามเครื่องในรุ่นแรก ตาม ADR-0014 |
| FT-03, FT-06 | แยกประเภทเส้น parent-child/partner ด้วยรูปแบบเส้นและป้ายพร้อมคำอธิบาย ไม่ใช้สีอย่างเดียว; คนที่เชื่อมหลายสายใช้การ์ดเดียวต่อผัง เชื่อมเส้นที่เกี่ยวข้องเข้าการ์ดเดียวกัน; เพิ่ม/แก้ผ่าน form และ preview; พี่น้องเรียงซ้ายไปขวาจากพี่ไปน้อง ปรับลำดับผ่านรายการโดยผู้มีสิทธิ์แก้ความสัมพันธ์; คู่แต่ละคนมีการ์ดพร้อมสถานะและโยงลูกตาม edge จริง ตาม ADR-0014; invariants ตามส่วน 2 |
| FT-04 | ระบบจัดตำแหน่งจากกราฟความสัมพันธ์ตามรุ่นอัตโนมัติ ไม่ให้ลากการ์ดจัดตำแหน่งเองในรุ่นแรก; ผู้มีสิทธิ์เพิ่ม/แก้ความสัมพันธ์ใช้ฟอร์มพร้อม preview แล้วระบบสร้างเส้น/จัดผังเท่าที่จำเป็น คงคนที่เลือกไว้ในหน้าจอ ไม่กระโดดกลับ root ไม่รับรองพิกัดอื่นคงเดิมทั้งหมด; ตำแหน่งผังร่วมต่อ Family ส่วน zoom/pan/พับกิ่งแยกตามผู้ใช้ ตาม [ADR-0014](adr/0014-shared-tree-layout-and-personal-view.md); UX conflict ยืนยันใน ADR-0014; version/transaction ส่งต่อ API/realtime contract; ELK เป็นทิศทางเดิม ต้องคุย library ก่อน implementation |
| FT-07 | portrait/card imageเป็นภาพแยกได้ เก็บไฟล์หลักฉบับเว็บตามADR-0032; อัปโหลดจากภายนอกพร้อมconsent/AI label ไม่มีAI API |
| FT-08 | List view, ขยายกิ่ง, legend; เปิดที่ Tree Root ของบริบทผัง: คู่ตา–ยายสำหรับผังใหญ่ หรือ A2 ของสาขา A2 ตาม ADR-0014; root แยกจากผู้สร้าง/เจ้าของ ไม่จำกัดเป็นคนเดียวหรือ 8 สาขา; Branch View แสดงลูกหลานและคู่ตามกราฟแม้ไม่อยู่ Family Group ไม่เพิ่มสมาชิกกลุ่ม/สิทธิ์เนื้อหาอัตโนมัติ; ครั้งแรกเห็น root พร้อมคู่และลูกชั้นถัดไป รุ่นลึกพับพร้อมจำนวนคนที่ซ่อน ขยายทีละชั้นได้; พับกิ่งหนึ่งแล้วคนที่ยังเชื่อมผ่านกิ่งอื่นที่เปิดอยู่ยังแสดงต่อ; export ภาพผังเป็น PDF (Should) เลือกทั้งผัง/สาขาและระดับรุ่น พร้อม preview สมาชิก Family รวม Viewer ทำได้ตามสิทธิ์ดู; ผังใหญ่แบ่งหลายหน้าพร้อมหน้าภาพรวม/จุดเชื่อมและเลขหน้าข้ามหน้า ไม่ย่อจนอ่านไม่ออก; ไม่กำหนด PNG เป็น requirement; ผังสาขาไม่ไล่พ่อแม่/พี่น้องของคู่เอง เปิดแยกได้ตามสิทธิ์ ตาม ADR-0014 |
| PP-01–PP-02 | เปิดLife Bookจากการ์ด/tag/Board/Memories/deep linkตามสิทธิ์ เป็นหน้ารวมProfile+Memoriesที่แท็กอัตโนมัติตามADR-0034 ไม่มีปก/สารบัญ/บทหนังสือแก้แยก; กรองสิทธิ์ต้นทาง เรียงEventDate/unknownท้าย/รวมคลังreadonlyตาม [Life Book](life-book.md). Pagination/navigation/mobile a11yส่งAPI/QA ไม่ใช้book-page UIเดิม |
| PP-03 | ชื่อเล่น/ฉายา ปีเกิด/เสียชีวิต พ.ศ. สถานะชีวิต อาชีพ งานอดิเรก คำพูด ความชอบ/ไม่ชอบ ประวัติย่อและภาพ; ไม่เก็บชื่อจริงหรือวันเกิดเต็ม |
| PP-04–PP-05 | ครอบครัวderiveจากกราฟและเปิดญาติต่อพร้อมทางกลับ; Life BookรวมMemoriesที่แท็กMemberและผู้ชมมีสิทธิ์ดูตามADR-0034 ไม่สร้างไฟล์ซ้ำ เรียงEventDate/unknownท้าย/รวมคลังreadonly ไม่รวมBoard objects/ไฟล์MediaลอยหรือCapsulebodyอัตโนมัติ |
| PP-06–PP-07 | ข้อมูลพื้นฐาน/รูปโปรไฟล์แก้โดยเจ้าของ/ผู้ดูแลแทนก่อนมีบัญชี/ผู้ช่วยเฉพาะโปรไฟล์ตาม ADR-0016; เจ้าของ/ผู้ดูแลแทนให้ถอนสิทธิ์ Super Admin ช่วยจัดการพร้อม audit; ผูกเจ้าของแล้วพักผู้ช่วยเดิมจนยืนยันใหม่, Super Admin ย้ายผู้ดูแลแทนก่อนมีบัญชีได้พร้อม audit; ผู้ช่วยรวม Viewer ใน Family เดียวกันได้ ไม่มอบต่อ/แก้ relationships; มีโปรไฟล์ได้แม้ไม่มี User/เสียชีวิต; อายุตามปีและ placeholder ไม่มีวันเกิดเต็มในระบบ |
| MB-01–MB-04 | Family board space เลื่อน/ซูม มีแผ่นบอร์ดและวัตถุภายในขอบ; ทุกบอร์ดทั้ง Family. ธีมความทรงจำดีดี (default)/วันดีดี/ไปเที่ยว เปลี่ยนเฉพาะธีม. รูป ข้อความสี/ขนาดฟอนต์ โน้ตสีพื้น/ข้อความ แท็กสมาชิก และสติ๊กเกอร์ชุดฟรี; มือถือลากย้าย/ลากมุมคงสัดส่วนรูปและสติ๊กเกอร์ กรอบข้อความแยกจากฟอนต์ crop เฉพาะวัตถุไม่แก้ original. ล็อกและนำหน้า/ส่งหลังทีละชิ้น ไม่มีจัดแนว/หลายสีรายคำ/รูปทรง/เส้น/เสียง/วิดีโอ/การ์ด Story/สำเนาทั้งบอร์ดในรุ่นแรก. Reaction รูป/ข้อความ/โน้ต/แท็กรวมของตน ยกเว้นสติ๊กเกอร์ หนึ่งสถานะต่อคน ถอน/สลับได้ แสดงจำนวน/ชื่อเล่น ไม่กดแทนคนอื่น. รายละเอียด/flows/ข้อมูลวัตถุดู [boards](boards.md), แผนตรวจรับ [MBT-01–29](board-acceptance.md) |
| MB-05 | Autosave พร้อม saving/saved/error ที่ตรงความจริง; สำเร็จ/ยกเลิกปล่อยวัตถุ หลุด/ปิดแอปไม่กันค้าง. Offline หยุดแก้แต่คงข้อความร่างเครื่อง/บัญชีเดิม ≤24 ชั่วโมง ข้าม refresh ได้ ล้างเมื่อบันทึก/ยกเลิก/logout/เปลี่ยนบัญชี ตรวจสิทธิ์ก่อนคืนร่างหรือส่ง; กลับมาโหลดล่าสุดทบทวนก่อนส่ง ไม่ทับอัตโนมัติ. Undo/Redo ไม่อยู่ข้าม refresh และแยกแต่ละหน้า แม้ User เดียวหลายหน้าก็ไม่ bypass ชิ้น busy. 800ms เป็นข้อเสนอเดิมไม่ใช่ protocol; timeout/cleanup/pending command/version รอ 14/19 ตาม [collaboration](board-collaboration.md)/ADR-0019 |
| MB-06 | สมาชิกที่ยังเข้า Family ได้รวม Viewer สร้าง/เพิ่มได้; ผู้สร้างทุกชิ้นในบอร์ดตน Family Owner ทุกบอร์ด/ทุกชิ้นใน Family สมาชิกอื่นเฉพาะของตน. ≥10 editors/board ลงมือทีละคนต่อชิ้น ไม่กันจากเลือก ไม่แทรก busy แม้ Owner. ส่วนกลางยืนยันสิทธิ์/committed state, preview ไม่ใช่ saved. Per-user Undo ไม่ทับงานคนอื่น coverage/skip/redo/history/หนึ่ง gesture หรือจบแก้เป็นหนึ่งรายการตาม [collaboration](board-collaboration.md)/ADR-0019/0020. Presence ชั่วคราว ไม่เผยร่าง/เก็บ cursor history; delete/archive เตือนและหยุดคำสั่งที่ขัดสถานะ. Schema/expiry/idempotency/persistence/provider-fit และหลักฐานจริงยังส่ง 19/20/21 |
| MB-07–MB-08 | Reuse Media ID; ลบ object ไม่ลบ original; crop/transform เฉพาะการวางไม่กระทบที่อื่น. Tag Member/เปิด Life Book ตามสิทธิ์ ไม่มีการ์ด Story บนบอร์ดรุ่นแรก. ข้อความ plain ไม่รับ HTML/script; ลบ/กู้คืนรวม reaction ตามเป้าหมาย คลังอ่านได้ไม่เปลี่ยนข้อมูล/reaction. Conflict/Undo semantics ตาม ADR-0019/0020; API/inverse/revision/retention ยังส่ง 19/20/21 และ reference/consent matrix ส่ง 23 |
| LS-01–LS-02 | ความทรงจำ (ชื่อใหม่ของ Story): ทุก active Family member รวม Viewer สร้างได้ ผู้สร้าง/Family Owner ที่ดูได้จัดการตาม ADR-0022. เผยแพร่ทั้ง Family หรือหนึ่งกลุ่มที่ผู้สร้างอยู่ ไม่มี published private/allowlist ตาม ADR-0024; ร่างแยกฉบับเผยแพร่. 5 หมวด/3 ธีมแยกจากสองรูปแบบ เริ่มกิจกรรมครอบครัว+สมุดภาพ+อัลบั้ม ทุกธีมใช้ได้ทั้งอัลบั้มและภาพเป็นฉาก เปลี่ยนรูปแบบคงสื่อ/ลำดับ/สิทธิ์/Like ตาม [stories](stories.md). |
| LS-03–LS-04 | อัลบั้มปัดดู/แตะเล่นคลิป; เฉพาะภาพเป็นฉากใช้ Player กดเริ่ม ภาพ default 5 วินาทีปรับได้ คลิปเต็มจบไปต่อ จบหยุดเล่นซ้ำ/กลับ ไม่วนเอง reduced motion ตัดตรง. ทั้งสองใช้สื่อเดิมเต็มกรอบ/คลิปเต็ม ไม่มี narration/เพลงเพิ่ม/crop-trim/ซับ-transcript. Like ทั้งรายการหนึ่งครั้งรวมผู้สร้าง กดซ้ำยกเลิก ผู้ชมเห็นจำนวน/ชื่อเล่น ไม่มี dislike; ไม่แยกรูป/คลิป. รายละเอียดต่อใน [stories](stories.md). |
| LS-05–LS-07 | Draft/published/readiness/failure/Creator-Owner/visibility/lifecycle ตาม [stories](stories.md)/ADR-0021/0022. ไม่มีซับ/บทถอดเสียงหรือเงื่อนไข publish ให้กรอกเอง/ถอดอัตโนมัติ; scene text optional. Alt/labels/keyboard/reduced motion/contrast/readability/targets ยังต้องตรวจ QA. Media poster/codec/duration/consent/preload-next/reference/signed URL/error mapping ยังรับช่วง 23/19/21 ไม่อ้างผล runtime |
| FL-01–FL-02 / AC-FL | **ตัดออกจากผลิตภัณฑ์ตามคำสั่งผู้ใช้** — ไม่มีงานส่งมอบ/schema/API/UX/acceptance Legacy ไม่ใช้เป็น release gate และไม่จัด backlog เอง ดู [ADR-0025](adr/0025-remove-family-legacy-from-product-scope.md) |
| OD-01–OD-03 | On This Dayเว็บจากMemoriesเผยแพร่ตามFamily timezone: วันที่ครบจับคู่วันเดือนในปีก่อน; เดือน+ปีไม่ทราบวันจับคู่เดือนในปีก่อน ไม่สมมติวัน. 29ก.พ.เฉพาะวันจริง หลายรายการเรียงปีล่าสุดก่อน ผู้ชมตามต้นทาง หน้าแรกเปิดต้นฉบับไม่มีpopupบังคับ. [สเปก/OTD-01–13 Planned](on-this-day.md)/ADR-0026; เดือน+ปีแสดงตลอดเดือนใต้เดือนนี้ในความทรงจำแยกรายวัน ไม่มีpopupซ้ำ. ซ่อนเฉพาะตัวจนจบรอบได้ รวมpublished archiveเปิดreadonlyตามสิทธิ์. 17ปิดข้อกำหนดเว็บแล้ว emptyซ่อนหัวข้อ/errorลองใหม่/refreshข้ามรอบยืนยัน; [review/ส่งต่อAPI-Ops-QA](../.scratch/product-docs/on-this-day-review.md) ยังไม่ผ่านruntime. หลังmainfeatures LINEภายหลัง |
| TC-01–TC-03 | Capsule: active Family รวม Viewer สร้างได้ ข้อความล้วนหรือไม่เกิน20รูป+2คลิปคลิปละ10นาที ผู้รับ User Family เดียวรวมตนเอง. Owner แก้ก่อนกำหนดแม้ sealed ถึงกำหนดล็อกเนื้อหา/ผู้รับ/วัน; FO/SA บริหารตาม capability ไม่อ่าน body คนอื่นก่อนเวลา. เวลา/notify ต่อ recipient/cancel/permanent-delete/no-restore/Inactive/validation คงฉบับพร้อมส่ง ตาม [สเปก](time-capsule.md)/ADR-0027/0028/0029 ร่วม ADR-0031 ที่แทนเรื่องกู้คืน. 18 resolved เฉพาะโมเดล/พฤติกรรม CAP-01–34 Planned; contract/Media/ops/QA ยังรับต่อ |

Modern Heritage เป็นทิศทางปัจจุบัน ใช้ [prototype](../prototype/README.md) เป็นแนวทาง UI; สี/ฟอนต์/animation tokens ใน SRS เป็นข้อเสนอออกแบบ ไม่ยกระดับทุกค่าเป็นข้อกำหนดที่ยืนยันแล้ว รูปอ้างอิงอยู่ที่ [image1](../asset/image1.png) และ [image2](../asset/image2.png)

### Acceptance ที่ต้องรักษาและขยาย

| AC เดิม | เกณฑ์ปัจจุบันและงานที่ยังค้าง |
| --- | --- |
| AC-FT | มือถือ 360px ค้น/เปิดคน, pinch และปุ่ม zoom, reload layout, ปฏิเสธ cycle/Viewer write, placeholder; 100 คนเดิมเป็นชุดตรวจพื้นฐาน ต้องขยายเป้า 300/1,000 คน 10 รุ่นตาม map มีแผน TR-01–18 ใน [tree-layout](tree-layout.md); methodology/device matrix/หลักฐาน runtime รอ QA ticket 21 |
| AC-PP | เปิดจากผัง/เปิดญาติต่อ/คืน viewport, ไม่มี horizontal overflow, tag ใหม่ปรากฏไม่ทำสำเนา และ reduced motion |
| AC-MB | ใช้ [MBT-01–29](board-acceptance.md): Viewer สร้าง/ร่วมเพิ่ม, Family Owner จัดการทุกวัตถุได้โดยเครดิตคงเดิม สมาชิกอื่นเฉพาะของตน; mobile gesture/bounds/lock/crop/font/theme/reaction/lifecycle. เพิ่ม multi-client ≥10 editors ในบอร์ดเดียว, retry/reconnect/revoke/per-user undo และ shared media references ตาม contract 14/19/23. ทุกกรณียังเป็นแผน ไม่ใช่ผล runtime ผ่าน |
| AC-LS | [MM-01–18 และ ST-01–20 ตาม trace](stories.md): MM ครอบคลุมชื่อ/หมวด/ธีม/รูปแบบ/ผู้ชม/Like และ lifecycle ใหม่ ตาราง ST mapping ระบุคง/แก้/เฉพาะโหมดครบ 20 กรณี ทั้งหมด Planned ไม่ใช่ผลรันจริง; API/Media/ops/QA ต้องปิด contract/limits/device/a11y/evidence. |
| AC-FL | **ไม่อยู่ในขอบเขตส่งมอบ** — Family Legacy ถูกตัดออกตาม ADR-0025 ไม่เป็น acceptance/release gate |
| AC-OD | ต้องกำหนดวันย้อนหลัง/สิทธิ์/ตำแหน่ง/การซ่อนและแผนตรวจรับเว็บก่อนพัฒนา OD; ยังไม่ผ่าน runtime. เป็น gate release ของ OD ภายหลัง ไม่ขวาง release ฟีเจอร์หลัก และไม่รอ LINE |
| AC-TC | [CAP-01–34 และ TC-AC trace](time-capsule.md) ครอบคลุมสิทธิ์/เวลา/ผู้รับ/notify/validation/cancel/permanent-delete/no-restore; ทุกกรณี Planned ยังไม่รันจริง API/Media/ops/QA ต้องปิดค่าขอบเขตและหลักฐานก่อนใช้งาน |

## 5. Security, privacy, media และ operations

| IDs / แหล่ง | ข้อกำหนดปัจจุบัน |
| --- | --- |
| BR-01–BR-02, SEC-01 | กราฟตามส่วน 2; User ≠ Member; ทุก query/mutation ตรวจ session + Family membership + scoped role/capability + visibility/ownership ฝั่ง server ป้องกัน cross-Family references/IDOR; client ไม่กำหนด actor/role |
| BR-03–BR-05 | Soft delete/retention/reference checks, last Owner protection; Member ปี พ.ศ. และ Event Date precision แยก; concurrency ตรวจตามชนิด entity และ transactions ของ relationship/scene order รายละเอียดรอ API/realtime |
| SEC-01, ADR-0006 | 401 ยังไม่ login; 403 ไม่มีสิทธิ์ action บน resource ที่เห็นได้ และแจ้ง “ไม่มีสิทธิ์แก้ไข” เมื่ออ่านได้แต่แก้ไม่ได้; 404 missing/cross-Family/hidden แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่แสดงชื่อ/รูป/preview/บอกการมีอยู่ (ยืนยัน 2026-12-22; ใช้หลัง login, หน้า public/login/invite คง generic errors); invite token hash/expiry/one-time, secure cookies, CSRF/origin และ rate limits |
| SEC-02, MEDIA-01 | Private media/upload authorization/bytes/type/readiness checksก่อนreadyตามกฎ ปฏิเสธSVG/HTML/executableที่ผู้ใช้อัปโหลดตามนโยบายเดิม. รูปเก็บไฟล์หลักฉบับเว็บไม่เก็บoriginalภาพซ้ำถาวรตามADR-0032; inputชั่วคราวcleanup ภาพinput≤20MB/ภาพนิ่งเท่านั้นไม่รับanimated/RAW; main≤2048px/2MBและvideo≤100MB/10นาทีตามmedia ไฟล์ย่อย/format/pipelineยังต้องปิดและทดสอบ. วิดีโอไม่autoแปลงใหญ่ เกินเงื่อนไขแจ้งให้อัปโหลดใหม่; reuseไม่copyไฟล์หลัก/ไม่publicURLs |
| SEC-02, ADR-0006 | Access URL ของ ไฟล์หลัก/preview/thumbnail ออกหลังตรวจสิทธิ์ อายุ ≤5 นาที; **ยืนยันผลกระทบ 2026-12-22:** URL ที่ออกแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent, การขอ URL ใหม่ตรวจสิทธิ์ปัจจุบัน); export download ต้องตรวจสิทธิ์/ตัดได้ทันทีทุกครั้งที่โหลด ไม่พึ่ง signed bearer 7 วัน (ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้); realtime ตรวจ room/session/membership/visibility/role และตัดสิทธิ์เมื่อเปลี่ยน; กลไก/หลักฐาน revoke อยู่ใน API19/Ops20/QA21 |
| SEC-03, ADR-0007 | Consent attestation ก่อนอัปโหลดข้อมูลบุคคลอื่นรวมผู้เยาว์/ผู้เสียชีวิต; บันทึกใคร/เวลา/เนื้อหา ถอนแล้วซ่อนชั่วคราวเพื่อตรวจ; ป้าย AI ที่ผู้ใช้ระบุแก้/รายงานได้ ไม่มี auto-detection; strip GPS จากไฟล์รูปฉบับเว็บ/derived;ไฟล์หลักยังตรวจสิทธิ์ ไม่เก็บoriginalภาพซ้ำถาวรตามADR-0032; ไม่ log secrets/PII/signed URLs |
| MEDIA-02 | Proposed image/audio/video 15/30/100MB ยังไม่ final; direct upload ไม่ผ่าน Next request body; validate codec/duration และ cleanup จากผล research |
| ADR-0006 | Audit การเปลี่ยนสิทธิ์/สมาชิก/กลุ่ม/allowlist/publish/unpublish/delete/export/Capsule/invite; ไม่ log ทุกการอ่าน; Family Owner เห็นเฉพาะ Family ตน Super Admin ทั้งแพลตฟอร์ม; **ไม่ทำ break-glass ในแอปรุ่นแรก (ยืนยัน 2026-12-22)** — ไม่มี role/ปุ่ม/API ให้ SA/FO อ่าน private ของคนอื่น; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ (ขอความยินยอมเจ้าของ/คำสั่งศาล); offline infra runbook พร้อม audit/แจ้งเจ้าของ ไม่นับเป็น feature |
| ADR-0007 | User ขอ export/ลบ/ซ่อน/แก้ข้อมูลตัวเอง; Member ไม่มี User ผ่าน Owner/Editor หรือช่องทางติดต่อ; ฟอร์มในแอป+อีเมล เป้าตอบ 7 วันทำการ ขัดแย้งให้ Super Admin ตัดสิน; self-profile scope ตาม ADR-0008 |
| ADR-0007/0010/0013 | Inactive ระงับ User และตัด session โดยข้อมูล/เครดิตคงเดิม; ไม่มี self-leave Family ใหญ่ ผู้ดูแลถอด membership ได้โดยข้อมูล/เครดิตยังอยู่; ออกกลุ่มไม่ออกตระกูล ขอซ่อน/ลบข้อมูลเป็น action แยก |
| BR-03, ADR-0007 | Board/Memories/Capsule รายตัวต้องถามยืนยันถาวร ไม่มีtrash/restore และคืนโควตาจำนวนตาม ADR-0031; ไม่ลบ shared Media. ข้อมูลชนิดอื่นยังตาม soft delete/retentionของตน: **blind restore (ยืนยัน 2026-12-22)** FO/SA กู้คืนภายใน 30 วันโดยเห็นเฉพาะ non-content metadata ไม่มีชื่อ/preview/body/สื่อ; restore คืน visibility/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์อ่าน/admin; audit; เจ้าของกู้คืนของตนได้. **Family deletion กับ sealed Capsule (OQ-08 ยืนยัน 2026-12-22):** เก็บ Capsule+ผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิม login เปิดได้เมื่อถึงกำหนดแม้ไม่มี membership ของ Family เดิม; เจ้าของ active ยกเลิก/ลบก่อนกำหนดได้; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; export/backup ไม่เปิด body ก่อนเวลา; ไม่ใช้คืน Capsule ที่เจ้าของลบเอง. Cleanup derived/search/notifications/cacheและreference-safe files ต้องพิสูจน์จริง; กลไก/หลักฐานอยู่ API19/Ops20/QA21 |
| OPS-01, ADR-0007 | Export ZIP=JSON+media manifest+ไฟล์หลัก/สื่อที่เก็บจริงตามสิทธิ์ (รูปฉบับเว็บ ไม่อ้างว่ามีraw originalที่ไม่ได้เก็บ ตามADR-0032). User exportตน/FO-SA Familyกรองscope ไม่รวมprivate/bodyที่ไม่มีสิทธิ์/ก่อนเวลาCapsule; ลิงก์/การเข้าถึง export มีอายุ 7 วันแต่ต้องตรวจสิทธิ์ปัจจุบันทุกครั้งที่ดาวน์โหลดและตัดได้ทันทีเมื่อสิทธิ์/เงื่อนไขไม่ผ่าน (ยืนยัน 2026-12-22; ไม่พึ่ง signed bearer link); ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้; หนึ่งงานUser/audit; กลไก/หลักฐานใน19/20/23/21 |
| OPS-01–OPS-02 | Backup DB+ไฟล์หลัก/สื่อที่เก็บจริง (รูปฉบับเว็บตามADR-0032) แยก provider รายสัปดาห์ เป้า RPO 7 วัน/RTO 24 ชม. ตาม ADR-0007; restore drill, dev/staging/prod แยก, migration review/rollback, requestId/error monitoring/quota alerts; วิธีทำและความเป็นไปได้รอ research/ops |
| ADR-0007 | Incident register โดย Super Admin; แจ้ง Family Owner/ผู้ได้รับผลกระทบภายใน 72 ชม.หลังทราบเหตุหรือเร็วที่สุด, revoke access/rotate secrets; privacy/consent review ก่อนเปิดจริงตามข้อตกลงเดิม |

Retention ตาม ADR-0007: soft-deleted 30วันเฉพาะชนิดที่ยังใช้ถังขยะ (Board/Memories/Capsule รายตัวลบยืนยันถาวรตามADR-0031), audit 1 ปี, LINE delivery 90 วัน, invitation 30 วันหลังหมดอายุ/ใช้แล้ว, failed upload 24 ชม., export 7 วัน, backup 30 วัน (weekly ×4), unverified account 7 วัน; ไม่ลบความทรงจำจากเหตุบัญชีไม่ active อัตโนมัติ; sealed Capsule ที่ยังไม่ถึงวันเปิดต้องไม่ถูก purge ก่อนกำหนด แม้ Family ถูกลบ (OQ-08) และคงรายชื่อผู้รับเดิม/ผู้รับที่ใช้ได้จนถึงกำหนดแล้วจึง purge

## 6. ทิศทางเทคนิคและเกณฑ์คุณภาพ

ทิศทางจาก map: Next.js App Router + TypeScript strict full-stack, Vercel Node runtime, React/Tailwind/shadcn (Base UI)/Motion, Prisma + Neon, Better Auth บน DB เดียว, R2 private; local Postgres Docker ผ่าน DATABASE_URL สำหรับ dev/test, Neon free เป็นเป้าตั้งต้น staging/prod แต่แผนแยก environment ต้องตกลงใน ops

Tree ใช้ React Flow/ELK, Board ใช้ react-konva/konva และ Zustand สำหรับ editor state, Life Book responsive pagination, Story HTML5 audio/video, validation Zod/RHF และ TanStack Query ตาม baseline; ให้ technical validation ยืนยันความเข้ากันได้ก่อน pin dependencies

Research ที่ resolved: [stack](../.scratch/product-docs/issues/01-core-stack.md), [auth/email](../.scratch/product-docs/issues/02-auth-email.md), [realtime](../.scratch/product-docs/issues/03-realtime.md) ไม่เท่ากับการเลือก realtime/email provider หรือการ install/build ผ่าน ไม่คัดตัวเลขเวอร์ชัน/ราคาเป็นข้อกำหนดถาวร

Login เลือกแล้วตาม [ADR-0009](adr/0009-local-invite-login-and-device-sessions.md) และ [authentication spec](authentication.md): ผู้ดูแลสร้างบัญชีรายคน, invite+activation code อายุ 24 ชั่วโมง, ตั้ง passphrase ส่วนตัว, กดยอมรับก่อนเห็น Family และเลือกจำเครื่องได้สูงสุด 30 วัน ไม่ใช้ email/LINE/social หรือ public user dropdown ผู้ใช้มอบหมายให้เลือกค่าเริ่มต้นที่เหมาะสมแล้วและยืนยันตนเป็น Super Admin คนเดียว มี recovery codes นอกเว็บ ยังไม่เลือก library และยังต้องปิด account lifecycle ที่เหลือ ดู [ประวัติทางเลือก](../.scratch/product-docs/login-options.md) เพื่อเข้าใจเหตุผล ไม่ใช้ auth/email research เดิมแทน decision นี้

Research เพิ่มที่ตรวจรับแล้ว: [media](../.scratch/product-docs/research/04-r2-media.md), [LINE/งานตามเวลา](../.scratch/product-docs/research/05-line-cron.md), [operations](../.scratch/product-docs/research/06-ops-backup.md) — R2 ยังไม่ยืนยัน hard zero-bill cap, LINE OA ไทยมีเพดานฟรี 300 ข้อความ/เดือน, Neon Free restore ไม่แทน backup 30 วัน และต้องแยก legacy Cron จาก Schedules beta ไม่เลือก provider/เปลี่ยนข้อกำหนดแทนผู้ใช้จากผลนี้ ดู OQ-11/OQ-12 และ tickets ที่รับผิดชอบก่อน freeze

Logical schema, route table, environment variables และ folder structure ใน SRS เป็นข้อเสนอเดิม ต้องร่างใหม่จาก decisions ปัจจุบันก่อนใช้: ไม่ใช้ Supabase env/Auth/RLS assumptions, `birthDate`/`deathDate`/ชื่อจริง หรือ Board lease fields/routes เป็น default ปัจจุบัน

Request flow: Browser → Next handler → authentication/authorization → validation → service → repository/Prisma → Neon; upload ตรง R2 หลังอนุญาต ไม่มี secrets ใน client

- NFR-01: ขนาด Family เป้า 300 รองรับราว 1,000 คน ออกแบบ/ทดสอบถึง 10 รุ่น ไม่ hard-code cap รุ่น; 200 Board objects/20 scenes, LCP ≤3s p75 simulated mobile 4G, API metadata p95 ≤800ms และ interaction ≥30fps ยังเป็นเป้าตรวจสอบ วิธีวัด/เกณฑ์ผ่านรอ QA
- NFR-02: 360–1440px, Safari iOS/Chrome Android ตาม device matrix ที่ต้องตกลง; แจ้งเครือข่ายล้มเหลวและไม่ทำ draft สูญเงียบ ห้ามตีความเป็นการอนุญาต offline Board editing
- P0: prototype ที่มีใช้ทบทวน UI ได้ แต่ยังขาด flow จริงหลายส่วน; P1 Foundation → P2 Tree/Profile → P3 multiplayer Boards → P4 Stories/MVP → P5 On This Day บนเว็บ/Capsule หลัง main features (LINE ภายหลัง) เป็นลำดับส่งมอบเดิม รายละเอียดงานต้องแตกหลังปิดคำถาม
- Definition of Done สืบจาก SRS: FR/AC ผ่าน, responsive/accessibility/security/persistence/error handling ตรวจจริง, documentation updated, tests ทำซ้ำได้, review และหลักฐานตาม milestone; prototype test report ไม่แทน production tests

## 7. ข้อความ baseline ที่ถูกแทนที่หรือยังไม่ควรนำไป implement

| ที่มาใน SRS | ใช้ข้อกำหนดปัจจุบันนี้ | หลักฐาน |
| --- | --- | --- |
| Baseline Family Legacy/FL-01–02/AC-FL และ ADR-0023 | ผู้ใช้ตัดโมดูลออกทั้งหมด ไม่ทำทั้งรุ่นแรกและ phase หลัง; เอกสารเดิมเป็นประวัติไม่ใช่งานค้าง | ADR-0025 + ticket 16, คำสั่ง 2026-12-20 “Legacy ตัดออก ไม่ทำ” |
| การตีความว่า OD ทั้งโมดูล deferred และยกเว้นคำถาม OD จากเอกสาร | ผู้ใช้ชี้แจง OD บนเว็บอยู่ใน scope พัฒนาหลัง main features เช่นเดียวกับ Capsule; เฉพาะ LINE ภายหลัง. ยังวางแผนเอกสารก่อน code | ADR-0026 ฉบับชี้แจงล่าสุด + ticket 17, 2026-12-21 |
| Board/Memories/Capsule ยังไม่มีเพดานและ QA target20scenes | ต่อUser/Familyค่าเริ่มต้น5ต่อฟีเจอร์รวมDraft/คลัง. FOปรับสมาชิกทั้งFamilyใหญ่รวมกลุ่มย่อยได้เฉพาะจำนวนแยกฟีเจอร์ สื่อMemories20รูป+2คลิปคลิปละ10นาทีเหมือนกันทุกคน. ลดค่าไม่ลบของเดิม บล็อกสร้างเพิ่ม. ไม่รับรองstorageฟรีพอ | ADR-0030/0031/[quotas](quotas.md), ticket23, 2026-12-21 |
| Capsuleสื่อยังไม่กำหนด และข้อเสนอBoard20รูป/QA200objects | Capsule20รูป+2คลิปคลิปละ10นาที/ข้อความล้วน. Boardไม่กำหนดจำนวนรูปหรือวัตถุ จำกัดจำนวนบอร์ด5ต่อUser/Familyตามquota ไม่รับรองพื้นที่/performanceไม่จำกัด | ADR-0030/[quotas](quotas.md), ticket23 คำตอบและคำชี้แจง2026-12-21 |
| Life Bookมีหนังสือ/บทที่สร้างหรือแก้แยก และสิทธิ์Editorแก้บท | รวมโปรไฟล์กับMemoriesที่แท็กMemberอัตโนมัติ กรองสิทธิ์ผู้ชมต้นทาง ไม่เพิ่มสิทธิ์แก้Profile/Memories; รูปProfileใช้sourceอนุญาตทั้งFamilyหรือuploadใหม่ชัดเจน | [ADR-0034](adr/0034-profile-image-sources-and-derived-life-book.md)/[Life Book](life-book.md), ticket23 2026-12-21 |
| Baselineเก็บoriginalภาพร่วมกับpreview/thumbnail และexport/backup original | รูปใช้ฉบับปรับขนาดเว็บเป็นไฟล์หลัก ไม่เก็บraw-resolutionซ้ำถาวร download/export/backupตามฉบับที่เก็บ;วิดีโอไม่ผ่านข้อจำกัดแจ้งส่งใหม่ ไม่เพิ่มauto large-video conversion | ADR-0032/[media](media.md), ticket23 Q1/Q2 2026-12-21 |
| ADR-0007/0024/0029 และสเปกเดิมที่ Board/Memories/Capsule รายตัวใช้ถังขยะ30วัน/restore | ผู้ใช้เลือกยืนยันแล้วลบถาวร ไม่มีtrash/restore คืนโควตาจำนวนหลังลบสำเร็จ คงshared Media และนโยบายข้อมูลชนิดอื่น/backupแยก | ADR-0031 + ticket23, คำชี้แจงล่าสุด2026-12-21 |
| Story caption/transcript ใน LS-05–07 และเป้า UX/accessibility เดิม | ไม่ทำซับ/บทถอดเสียงของคลิป ไม่ต้องกรอกเอง/ถอดอัตโนมัติ/speech flag ก่อน publish ไม่เพิ่ม Should; ข้อความประกอบฉากยัง optional และ a11y ส่วนอื่นยังต้องตรวจ. ไม่อ้างว่าเป้า caption/transcript เดิมครบ/ผ่านเต็ม | ผู้ใช้ตอบ Q2 ไม่ต้องทำคำบรรยาย 2026-12-20 + ticket 15 + stories/QA 21 |
| ADR-0004/0006 ให้ Editor แก้/จัดการ Story ทั่วไปตาม scope และ Viewer อ่านอย่างเดียว | Active Family member รวม Viewer สร้าง Story ได้ ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นแก้/publish/unpublish/archive/เปิดกลับ/ลบ ไม่ให้ Editor/tag คนอื่นจัดการ ไม่มี private/groups bypass สิทธิ์กู้เดิม | ADR-0022 + ticket 15, ผู้ใช้ยืนยัน 2026-12-20 |
| Story private/allowlist และการใช้ Player ตามเวลาทุกแบบ | Memories เผยแพร่ได้ทั้ง Family หรือหนึ่งกลุ่มที่ผู้สร้างอยู่ ไม่มี published private/รายชื่อเฉพาะ แต่เก็บร่างได้; อัลบั้มเป็นค่าเริ่มต้น ภาพเป็นฉากอีกโหมดหนึ่ง Like ทั้งรายการตาม ADR-0024. เปลี่ยนผู้ชมผ่านฉบับเผยแพร่ใหม่/ตรวจสื่อ/ยืนยันก่อนขยาย; Like ผู้หมดสิทธิ์เก็บแต่ไม่นับ/ซ่อนชื่อจนกลับมามีสิทธิ์ | คำตอบล่าสุดใน ticket 15 และ [stories](stories.md) |
| Story: LS-01/03/05 เสียงบรรยายและการขยาย/trim เสียงให้เท่าฉาก | Story ใช้เฉพาะเสียงเดิมคลิป/เปิดปิดได้ ไม่มี narration/เพลง/ไฟล์เสียงเพิ่ม ไม่มี crop/trim Story รุ่นแรก; รูปครบกรอบ คลิปเต็ม. ไม่เปลี่ยน crop ของ Board หรือ audio โมดูลอื่น | คำตอบผู้ใช้ 2026-12-20 + ticket 15 + stories |
| Board visibility แบบกลุ่ม/private, Viewer ดูบอร์ดอย่างเดียว และข้อจำกัด Owner จัดได้เฉพาะแผ่น | บอร์ดทั้ง Family ทุกคนสร้าง/เพิ่มได้; สมาชิกอื่นแก้เฉพาะของตน ผู้สร้างแก้ทุกชิ้นในบอร์ดตน Family Owner จัดการทุกบอร์ด/ทุกชิ้นใน Family ได้ คงเครดิตเดิม ไม่เปลี่ยนสิทธิ์โมดูลอื่น | ADR-0017/0018 + ticket 13, ผู้ใช้ยืนยัน 2026-12-19 |
| ADR-0004/0006 สิทธิ์แก้โปรไฟล์จาก role/ผู้สร้าง และ ADR-0008 ห้ามแก้ผู้อื่นทุกกรณี | เจ้าของคือคนในโปรไฟล์เมื่อผูก User ก่อนนั้นผู้สร้างดูแลแทน; ทั้งสองให้/ถอนผู้ช่วยได้ Super Admin ช่วยจัดการพร้อม audit; ผู้ช่วยรวม Viewer ใน Family เดียวกันได้และมอบต่อไม่ได้ ไม่เปลี่ยนสิทธิ์ความสัมพันธ์/บัญชี | ADR-0016 + ticket 12 |
| FT-04 และข้อเสนอให้ผู้ใช้ลากปรับ/reset ตำแหน่งผังเอง | รุ่นแรกจัดตำแหน่งอัตโนมัติจากความสัมพันธ์ ไม่ให้ลากการ์ดผังต้นไม้; จัดเท่าที่จำเป็นและคงคนที่เลือกในจอ, UX conflict ตาม ADR-0014; version/transaction ส่งต่อ API ไม่กระทบการลากวัตถุใน Memory Board | ADR-0014 + ticket 12, ผู้ใช้ยืนยัน 2026-12-19 |
| Scope ไม่ทำ multiplayer/CRDT, MB-06 single-editor lease, Board lease fields และ `/lease` | ต้อง online multiplayer; ยังไม่เลือก CRDT/provider/protocol | map Notes + realtime ticket + ส่วน 4 |
| Roles สามแบบและ Owner เชิญ User ใหม่ | 7 scoped roles; Super Admin เท่านั้นสร้าง/เชิญ User ใหม่ | ADR-0004/0006 |
| หลาย Family แต่ UI MVP เดียว; ทุกคนต้องถูกเชิญเข้า Family | รองรับหลาย Family; สร้าง Family แรกเองได้เมื่อมี User; Family เพิ่มเติมต้องมีสิทธิ์; flow login/switch/invite ยังเปิด | ADR-0001/0005 + บัญชี/คำเชิญ |
| PP-03 ชื่อจริง/วันเกิดเต็ม; PP-07/BR-04 date-only ของ Member; schema `name`/`birthDate`/`deathDate` | ชื่อเล่นบังคับ; ปีเกิดต้องกรอกปี พ.ศ. หรือระบุไม่ทราบ; alias/ปีเสียชีวิตเว้นได้, lifeStatus และอายุตามปี; ไม่ทราบปีเกิดไม่แสดงอายุ; Event Date precision แยก | ADR-0002 + ADR-0015 |
| ADR-0002 เดิมให้ birthYear เป็น null ได้โดยไม่บังคับกรอก | ต้องตอบปีเกิดด้วยปี พ.ศ. หรือเลือกไม่ทราบอย่างชัดเจน ไม่ใช่ช่อง optional ที่ปล่อยว่างได้เลย | ADR-0015 + ticket 12 |
| กลุ่มและผู้ชมที่ยังไม่ครบใน schema | Family Groups แบน, 3 visibility, union, allowlist และ scope/ownership | ADR-0004/0005/0006 |
| Supabase Postgres/Auth, SSR/RLS request flow และ Supabase env | Neon/Prisma + Better Auth เป็นทิศทางปัจจุบัน; environment contract ต้องร่างใหม่ | map Notes + auth/email research |
| AC-FT/NFR-01 ผัง 100 คน | ชุดพื้นฐานยังใช้ได้ แต่ต้องเพิ่ม 300/1,000 คน 10 รุ่น; benchmark ยังเปิด | map Notes + ผังต้นไม้/QA |
| Privacy/retention/export ที่ยังเป็นคำถามท้าย SRS | ใช้ข้อกำหนดที่ยืนยันใน ADR-0007 และระบุข้อขัดแย้งที่เหลือใน open questions | ADR-0007 |
| Passwordless/email invite assumptions และคำว่าไม่เก็บรหัสผ่านที่กำกวม | Local account/invite/passphrase/session; ไม่เก็บรหัสจริง มีเฉพาะ hash ใน auth; ไม่บังคับ email/social ไม่ใช้รหัสร่วม | ADR-0009 + authentication spec |
| ปิดบัญชีแล้วลบโปรไฟล์/เปลี่ยนชื่อผู้สร้างใน ADR-0007 เดิม | Inactive ระงับเข้าใช้เท่านั้น ข้อมูลครอบครัว/ผู้สร้างคงเดิม; ไม่ใช่ Soft Delete/Purge/ออก Family | ADR-0010 |
| `canCreateFamily` ที่อาจตีความเป็น toggle สร้างได้ต่อเนื่อง หรือ free creation ของผู้เคยถูกเชิญ | หนึ่ง grant สร้างเพิ่มหนึ่ง Family; User ที่เคยเข้าร่วม Family แล้วต้องขอแม้ไม่เคยสร้างเอง | ADR-0011 |
| สมาชิกออกจาก Family เองได้ใน ADR-0006 เดิม | ไม่มี self-leave ตระกูลใหญ่ ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงอยู่; ออก Family Group ยังแยกได้ | ADR-0013 |
| `Proposed` limits/timing/schema/API/tool versions | คงเป็นข้อเสนอจนผ่าน ticket ที่รับผิดชอบ ห้ามถือว่าถูกยืนยันเพียงเพราะมีในเอกสาร | open questions + research/technical validation |

## 8. ทางไปต่อ

ใช้ [คำถามที่ยังเปิด](open-questions.md) เลือกเรื่องที่จะคุย, [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md) สำหรับลำดับ และ [map](../.scratch/product-docs/map.md) สำหรับข้อตกลง/สถานะ งาน architecture/data model/API/UX/test/operations และ FR/AC → task → test แบบละเอียดต้องจัดทำต่อเมื่อ decisions ที่เกี่ยวข้องปิดแล้ว
