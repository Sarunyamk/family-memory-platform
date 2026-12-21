# สรุปส่งต่อหลัง compact

อัปเดต 2026-12-21 — เริ่มที่ [STATUS](../../docs/STATUS.md) แล้วตรวจ Git/tickets สด ใช้ [workflow](../../docs/agents/workflow.md), [requirements](../../docs/requirements.md) และ [คำถามเปิด](../../docs/open-questions.md)

## จุดเริ่มต่อ

- Phase 0.2 เอกสาร; active [17 On This Day](issues/17-on-this-day-line.md) claimed, owner Codex; 23 resolvedเฉพาะโมเดล
- Tracker resolved19 / claimed1 / open3; 17ยืนยันEvent Date/Family timezone/หน้าแรกแล้ว ยืนยัน29ก.พ./เรียงปีล่าสุดและเพิ่มเดือน+ปีแล้ว UXรายเดือนตลอดเดือนแยกหัวข้อยืนยันแล้ว ซ่อนเฉพาะตัว/รวมpublished archiveยืนยันแล้ว รอempty/error/ข้ามรอบ/trace ไม่ใช่คำถามlibrary
- อ่าน [ผลทบทวน23และส่งต่อ](media-life-book-review.md): โมเดลปิดแล้ว API19/Ops20/QA21รับcontract/processing/cleanup/GB/ผลทดสอบจริง
- ผู้ใช้ยังไม่ทราบจำนวนรูปและวิดีโอเริ่มต้น และให้เดินเอกสารต่อ. บันทึกปริมาณไฟล์เป็นunknown ไม่ใช้0หรือยอดเต็มquotaแทนforecast ไม่ถามตัวเลขเดิมซ้ำตอนนี้ ไม่กำหนดGBหรือรับรองfree-tier fitจากข้อมูลที่ยังไม่มี.
- ยืนยันคลังไม่มีปุ่มเปลี่ยนผู้ชมไฟล์โดยตรง และuploader/FOที่เห็นsourceซ่อนทุกจุดหลังยืนยันได้ ไม่ลบถาวร/คืนพื้นที่; แสดงกลับทั่วไปตามสิทธิ์ได้แต่ไม่ข้ามconsent holdยืนยันแล้ว; คลังไม่มีdirect source-deleteยืนยันแล้ว วันที่sourceแยกEventDateMemoriesยืนยันแล้ว ชื่อ/วันที่/แท็กsourceoptionalยืนยันแล้ว ถัดไปมือถือ/processingและcleanup contractตามreview
- ยืนยันใช้ทั้งiPhone/Android อ่าน [หลักฐานมือถือ](research/23-mobile-media-input.md) ไม่ใช่allowlistหรือruntimeผ่าน
- ยืนยันเป้าหมายรับภาพนิ่งHEIF/HEICแปลงwebmainโดยระบบแล้ว ยังไม่ใช่ผลพิสูจน์pipelineฟรีหรือlibraryที่เลือก
- ยืนยันinputภาพนิ่งJPEG/JPG/PNG/WebP/HEIF-HEIC ชนิดอื่น/animated/RAWไม่รับ ยังต้องพิสูจน์pipelineจริง
- ยืนยันวิดีโอMP4/H264/AACเมื่อมีเสียงหรือไม่มีเสียง ภายใต้100MB/10นาที ชนิดอื่นแจ้งไม่รองรับไม่auto-convertแล้ว ไม่เพิ่มvideoบนBoard/Profile
- ยืนยันแล้ว: ไฟล์หลักฉบับเว็บใช้ JPEG สำหรับภาพทั่วไป และ PNG เมื่อจำเป็นต้องรักษาพื้นหลังโปร่งใส เก็บไฟล์หลักเพียงหนึ่งรูปแบบต่อภาพ ดาวน์โหลดได้ฉบับที่เก็บตามสิทธิ์. ยังคงขอบยาว≤2048px/≤2MB รักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalหรือJPEG+PNGคู่ถาวร. ต้องพิสูจน์quality/alpha/orientation/resource/readinessจริง ไม่เลือกlibrary/providerจากคำตอบนี้.

## ข้อมูลเริ่มต้นที่ยืนยันแล้ว

- 1ตระกูลใหญ่ (Family) กับอาจ3กลุ่มย่อย (Family Groups) ในพื้นที่เดียว ไม่ใช่3Familyแยก ไม่แบ่งคนเท่ากันเอง
- ประมาณ30บัญชีทั้งหมด/12คนคาดใช้งานจริง ไม่ได้ยืนยัน12concurrent ไม่ตั้งคนที่เหลือInactive; คงอย่างน้อย10editorsบอร์ดเดียว
- ดู [กรอบพื้นที่](../../docs/storage-planning.md): แถว12/30ใช้quotaเต็มเป็นscenario ไม่ใช่forecast; ไม่คูณจำนวนกลุ่ม ไม่เลือกGB/providerหรืออ้างfree-tier fit

## ข้อตกลงหลัก — อ่านรายละเอียดจากspecs

- [Quotas](../../docs/quotas.md)/ADR-0030: ต่อUser/Familyเริ่ม5Board/5Memories/5Capsulesรวมร่าง ทุกroleถูกนับ ปรับเพดานจำนวนรายคนแยกจากพื้นที่
- Family storage poolร่วมกัน; SAปรับGBภายใต้systemcap FOดูแล/ขอเพิ่มแต่แก้GBเองไม่ได้เว้นมีSA ไม่เพิ่มpaidplan
- Memories/Capsule20รูป+2คลิปต่อรายการ; Boardไม่มีเพดานจำนวนรูป/วัตถุ แต่ยังติดไฟล์/พื้นที่/สิทธิ์/performance
- ลบทั้งBoard/Memories/Capsuleถาวรหลังยืนยัน ไม่มีtrash/restore ตามADR-0031; sourceที่ใช้ที่อื่นไม่ลบ คืนbytesตามcleanupจริง ไม่เปลี่ยนretentionMedia/Profile/backupทั้งหมดเอง
- [Media](../../docs/media.md)/ADR-0032: รูปinput20MB ภาพนิ่งไม่animated/RAW; main2048px/2MBรักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalถาวรซ้ำ; video100MBและ10นาทีต่อคลิป ไม่autoแปลงใหญ่
- ADR-0033: คลังกรองสิทธิ์ปัจจุบัน reuseไม่ขยายผู้ชม, metadataผู้เพิ่ม+FOที่เห็น, แทนรูปเฉพาะจุด, conflictแจ้งlatest+คงinputทบทวน, uploadใหม่ผ่านบริบทต้นทางจากโทรศัพท์ได้
- รูปซ้ำที่ใช้ได้ให้เลือกใช้เดิม/อัปโหลดใหม่ ไม่auto mergeหรือเผยไฟล์ที่ไม่มีสิทธิ์; วิธีตรวจจริงยังไม่เลือก
- [Life Book](../../docs/life-book.md)/ADR-0034: รวมProfile+Memoriesที่แท็กอัตโนมัติ กรองสิทธิ์ต้นทาง วันที่ล่าสุดก่อน/unknownท้าย รวมpublished archiveแบบreadonly ไม่มีบทแยก
- Profileรูปใช้sourceอนุญาตทั้งFamilyหรือuploadใหม่ระบุFamily สิทธิ์เปลี่ยนรูปยังOwner/Custodian/Helper ไม่ใช่FOจากrole
- [แท็กสมาชิก](../../docs/member-tags.md): self-untagเฉพาะMemoriesที่เห็นและไม่อยู่คลัง บล็อกretagคู่รายการ-Memberเดิมจนเจ้าตัวกดอนุญาตเอง ไม่auto-add/adminproxy ไม่เปลี่ยนBoardtagหรือห้ามแท็กรายการอื่น

## Scope และจุดห้ามข้าม

- Tree → Board → Memoriesก่อน; On This Dayเว็บ/Time Capsuleหลังmainfeatures; LINEภายหลัง; Legacyตัดออกทั้งหมด ไม่ใช่backlog
- CapsuleFO/SAไม่มีสิทธิ์อ่านbodyก่อนเวลาจากrole และFOแก้bodyคนอื่นไม่ได้; ใช้spec/ADRsเดิม
- หลังเอกสารพร้อมต้องคุยlibrary/แนวทางโค้ดกับผู้ใช้แยกก่อนsetup/scaffold/code ห้ามถามเลือกlibraryในรอบเอกสารนี้
- Local commitsอนุญาต: แจ้งงาน → ตรวจ → รายงานก่อนcommit → แจ้งhash/next; ไม่push/PR/ซื้อบริการ
- OpenCodeหยุดแล้ว ไม่ส่งงานต่อ; baseline SRS/research/prototypeไม่ใช่current requirements/runtime evidence

## หลักฐาน

MED50 / LB20 / QT26เป็นแผนตรวจรับ ยังไม่มีruntime/device/processing/free-budget fit. แต่ละรอบตรวจlinks/metadata/diffตามscope และตรวจGitสดก่อนรายงานclean/hash. ยังไม่ผ่านPhase0 gate

## คำถามที่รอรอบนี้

ข้อเสนอรอบสุดท้ายด้านUXที่ยังไม่อนุมัติ: Q1 ถ้าไม่มีรายการที่แสดงได้ ให้ซ่อนหัวข้อนั้น; ขณะโหลดแสดงสถานะกำลังโหลด และถ้าโหลดผิดพลาดแจ้งพร้อมปุ่มลองใหม่ ไม่แสดงว่าไม่มีความทรงจำ. Q2 หน้าเว็บที่เปิดค้างเมื่อข้ามวัน/เดือนตามFamily timezoneให้ปรับรายการเป็นรอบปัจจุบันอัตโนมัติ; กลับเข้าเว็บก็ตรวจเวลา/สิทธิ์ล่าสุด ไม่ค้างการ์ดรอบเก่าเพราะยังไม่เปิดอ่าน. ไม่เพิ่มpopupหรือLINE.

ผู้ชมซ่อนการ์ดเฉพาะตัวได้ในรอบนี้: รายวันจนจบวัน รายเดือนจนจบเดือนตามFamily timezone ไม่กระทบผู้ชมคนอื่นหรือต้นฉบับ ปีถัดไปเข้าเกณฑ์ได้ใหม่. รวมMemoriesที่เผยแพร่แล้วและเก็บเข้าคลังเมื่อผู้ชมยังมีสิทธิ์ดู เปิดต้นฉบับแบบอ่านอย่างเดียว. ร่าง/unpublish/ลบ/ถอนสิทธิ์ไม่แสดง. OTD-01–11Planned ไม่ใช่ผลทดสอบ. Source placeholder/ไม่มีสิทธิ์ทั้งรายการใช้mediaกฎเดิม.
