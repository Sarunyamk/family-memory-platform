# ทบทวนขอบเขต Media / Life Book ก่อนปิด ticket23

วันที่ 2026-12-21 — เอกสารทบทวนของ [ticket23](issues/23-memory-media-life-book.md) resolved เฉพาะโมเดล/พฤติกรรม; ไม่ใช่ผ่าน Phase 0 หรือผลทดสอบระบบ. ใช้ [requirements](../../docs/requirements.md) และ ADRs ที่อ้างจาก specs.

## ข้อมูลปริมาณสื่อ

ผู้ใช้ตอบว่ายังไม่ทราบจำนวนรูป/วิดีโอเริ่มต้น และให้ทำเอกสารต่อ. จึงบันทึกเป็น unknown ไม่ใช้ 0 หรือยอดเต็มโควตาแทนปริมาณจริง ไม่ถามตัวเลขเดิมซ้ำเพื่อบล็อกการทบทวน. มี 1 Family/อาจ3กลุ่มย่อย ประมาณ30บัญชี/12คนคาดใช้งานจริง และ requirement10editorsบอร์ดเดียวตามเดิม.

[กรอบพื้นที่ไฟล์](../../docs/storage-planning.md) ยังคงสูตรสถานการณ์เต็มโควตาไว้สำหรับตรวจข้อจำกัด ไม่ใช่forecastหรือGBที่จัดสรร. ขนาดรับเข้า/ไฟล์หลักที่ผู้ใช้อนุมัติไม่ใช่หลักฐานคุณภาพ/ความจุฟรีผ่าน.

## เทียบกับคำถามตั้งต้นของ ticket23

| ขอบเขต | สิ่งที่มีคำตอบ/เอกสารแล้ว | สิ่งที่ยังต้องทำ |
| --- | --- | --- |
| ความทรงจำและวงจรเนื้อหา | [Memories](../../docs/stories.md), ADR-0024/0030/0031: ผู้สร้าง/FOที่มีสิทธิ์ดู, ผู้ชมFamily/กลุ่ม, ร่าง/เผยแพร่/คลัง/ลบถาวร | mappingชื่อ/entityจากbaselineกับAPI19 ไม่สร้างฟีเจอร์Memoryอีกชุดจากชื่อเก่า; ปรับผู้ชมที่ต้นทางและตรวจsourceก่อนเผยแพร่ยืนยันแล้ว; lifecycleต้นทาง/source referencesส่งcontract |
| คลัง/เพิ่มไฟล์/ใช้ซ้ำ/รูปซ้ำ | [media](../../docs/media.md), ADR-0032/0033: uploadผ่านบริบทจากโทรศัพท์ได้ คลังกรองสิทธิ์ ใช้เดิม/ใหม่ ไม่auto mergeหรือขยายผู้ชม | คลังไม่มีปุ่มแก้ผู้ชมsourceโดยตรงยืนยันแล้ว; สิทธิ์ซ่อนsourceโดยuploader/FOที่เห็นและยืนยันผลหลายจุดยืนยันแล้ว; แสดงกลับทั่วไป/consent holdยืนยันแล้ว; ไม่มีdirect source-deleteยืนยันแล้ว; วันที่sourceแยกMemoriesEventDateยืนยันแล้ว ชื่อ/วันที่/แท็กoptionalยืนยันแล้ว; มือถือทั้งiPhone/Androidยืนยันแล้ว เป้าหมายHEIF/HEICแปลงwebmainยืนยันแล้ว รายการภาพนิ่งยืนยันแล้ว video MP4/H264/AACตามเงื่อนไขยืนยันแล้ว outputJPEG/PNGยืนยันแล้ว processingและcleanup contractส่ง19/20/21 |
| Life Book | [Life Book](../../docs/life-book.md), ADR-0034: รวมโปรไฟล์กับMemoriesที่แท็กอัตโนมัติ วันที่ล่าสุดก่อน/unknownท้าย/รวมคลัง | query/paging/date precision comparison/tie-breakerส่งAPI19/QA21 ไม่ใช่ต้องถามผู้ใช้เลือกalgorithmหรือlibrary |
| สิทธิ์รูปProfileและreferences | sourceทั้งFamily/uploadใหม่ชัดเจน Profile Owner/Custodian/Helper, แท็กไม่เพิ่มสิทธิ์, revoked fileใช้placeholder | source audienceหลังต้นทางเปลี่ยน/ลบ และการกลับมามีสิทธิ์ให้ระบุในmatrix/contract |
| การแก้sourceกับการวาง | metadataผู้เพิ่มไฟล์+FOที่มีสิทธิ์เห็น, แทนรูปเฉพาะจุด, conflictเตือนlatest+คงinput | revision/atomic writes/field diffเป็นงานcontract; ซ่อนsourceหลายจุดยืนยันแล้ว แสดงกลับทั่วไป/consent holdยืนยันแล้ว ไม่มีdirect source-deleteยืนยันแล้ว ยังต้องปิดcleanup contract |
| ลบ/ถอนconsent/restore/cleanup | ADR-0031: ลบทั้งBoard/Memories/Capsuleถาวร ไม่มีrestore; shared sourceไม่ลบขณะถูกใช้อื่น. ADR-0007นโยบายMedia/Profile/backupยังมีผลแยก | ซ่อนsourceและผลหลายreferencesยืนยันแล้ว ไม่ลบถาวร/คืนbytes; แสดงกลับทั่วไป/consent holdยืนยันแล้ว ไม่มีdirect source-deleteยืนยันแล้ว cleanup contractยังเปิด ไม่ถามนโยบาย30วันของทั้งสามโมดูลซ้ำหรือเปลี่ยนMediaเป็นhard deleteเอง |
| upload/processing/ขนาด/งบ | inputรูป20MB/main2048px2MB, ภาพนิ่งไม่RAW/animation, video100MB10นาที, storageเต็มบล็อกupload, Family pool | อุปกรณ์มีทั้งiPhone/Androidยืนยันแล้ว input/output formatsยืนยันADR-0032แล้ว; decoded safety/output quality/หน่วยbytes/เพดานGB/cleanup reservationsและfree-budget feasibilityส่ง19/20/21; ไม่เลือกlibraryก่อนรอบที่ผู้ใช้กำหนด |
| tagging | [แท็กสมาชิก](../../docs/member-tags.md): self-untagเฉพาะรายการที่เห็นและไม่อยู่คลัง ป้องกันretagรายการเดิมจนเจ้าตัวอนุญาตเอง ไม่auto-add/adminproxy | transaction/retry/draft/concurrencyและกรณีเจ้าตัวทำต่อไม่ได้; ไม่เพิ่มapprovalทุกแท็กครั้งแรกหรือเปลี่ยนBoardtagจากข้อยกเว้นนี้ |
| UX/trace/ผลทดสอบ | MED-01–50 / LB-01–20 / QT-01–26 และแผนMM/ST/MBTตามโมดูล | API19/Ops20/QA21รับtrace/readiness/permissions/errors/fallback/cleanup/actual devices; ทั้งหมดยังPlannedไม่ใช่ผลruntime |

## สถานะคิวตัดสินใจหลักของ ticket23

1. ยืนยันแล้ว: คลังไม่มีปุ่มเปลี่ยนผู้ชมsourceโดยตรง ปรับที่เนื้อหาต้นทางและตรวจsourceก่อนเผยแพร่ ไม่ผ่านคงvalidpublishedเดิม. เหลือmappingsource lifecycle/การกลับมามีสิทธิ์ในcontract ไม่ถามข้อ1เดิมซ้ำ
2. สิทธิ์ซ่อนsourceหลายจุดโดยuploader/FOที่เห็นหลังยืนยันได้ยืนยันแล้ว ไม่ลบถาวร/คืนbytes. แสดงกลับทั่วไปตามสิทธิ์ได้/consentถอนหรือคำขอค้างไม่ข้ามจนผ่านตรวจ+ความยินยอมจำเป็นยืนยันแล้ว คลังไม่มีdirect source-deleteยืนยันแล้ว; ลบที่targetตามสิทธิ์ ระบบcleanupเมื่อไม่มีrefsตามretentionเดิม. เหลือmappingคำขอ/cleanup contractไม่ใช่ให้เลือกpermissionลบsourceตรงใหม่
3. วันที่sourceแยกMemoriesEventDate/แก้ไม่syncหรือจัดLife Bookใหม่ยืนยันแล้ว ชื่อ/วันที่/แท็กsourceoptionalและเติมภายหลังตามสิทธิ์ยืนยันแล้ว ไม่ตัดconsent/required fieldsโมดูลอื่น. มีทั้งiPhone/Androidยืนยันแล้ว เป้ารับภาพนิ่งHEIF/HEICแปลงwebmainยืนยันแล้ว รายการinputภาพนิ่งยืนยันแล้ว video inputตามADR-0032ยืนยันแล้ว outputJPEG/PNGยืนยันแล้ว เหลือคุณภาพและรายละเอียดform/contractส่ง19/20/21

รายการนี้เป็นหลักฐานปิดคิวผลิตภัณฑ์23; งานมือถือ/processing/งบส่งต่อ19/20/21 ไม่อ้างว่าทดสอบผ่าน และ17ยังมีคำถามODที่ต้องตอบ. ถ้ามีประเด็นใหม่ที่เปลี่ยนพฤติกรรมหรือขยายขอบเขต ให้บันทึกเหตุผลในticket ไม่เพิ่มfeatureหรือถามรายละเอียดทางเทคนิคยิบย่อยแทนการออกแบบ.

## งานถัดไป

ผู้ใช้ยืนยันว่าครอบครัวมีทั้งiPhoneและAndroid จึงต้องเตรียมและทดสอบflowเลือกไฟล์จากเครื่อง/อัปโหลด/แสดงผลข้ามสองฝั่ง ไม่ถามชนิดแพลตฟอร์มซ้ำ. ยังไม่ทราบรุ่นเครื่อง/OS/browserจริง และคำตอบนี้ไม่ใช่อนุมัติทุกformatหรือผลทดสอบอุปกรณ์ผ่าน. อ่าน [หลักฐานและแผนทดสอบ](research/23-mobile-media-input.md).

ผู้ใช้ยืนยันเป้าหมายรับภาพนิ่งHEIF/HEICจากiPhoneแล้วแปลงเป็นไฟล์หลักฉบับเว็บให้ระบบจัดการ เพื่อดูได้ทั้งiPhone/Androidโดยญาติไม่ต้องแปลงก่อนตามflowปกติ. ยังคงinput≤20MB/mainขอบยาว≤2048px/≤2MB รักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalซ้ำถาวร และสิทธิ์/consent/พื้นที่/readinessเดิม. เป็นข้อกำหนดเป้าหมาย ยังไม่ใช่ผลพิสูจน์pipelineหรือเลือกlibrary/provider.

ไฟล์หลักฉบับเว็บใช้ JPEG สำหรับภาพทั่วไป และ PNG เมื่อจำเป็นต้องรักษาพื้นหลังโปร่งใส เก็บไฟล์หลักเพียงหนึ่งรูปแบบต่อภาพ ดาวน์โหลดได้ฉบับที่เก็บตามสิทธิ์. ยังคงขอบยาว≤2048px/≤2MB รักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalหรือJPEG+PNGคู่ถาวร. ต้องพิสูจน์quality/alpha/orientation/resource/readinessจริง ไม่เลือกlibrary/providerจากคำตอบนี้.

การซ่อนที่ยืนยันแล้วไม่ใช่ยกเลิกretentionMedia/backupหรือเปลี่ยนการลบทั้งBoard/Memories/Capsuleถาวร. ไม่เผยรายการอ้างอิงที่ผู้ดำเนินการดูไม่ได้ และไม่ข้ามสิทธิ์Capsuleจากการจัดsource. การแสดงกลับยืนยันแล้ว ไม่ใช้roleข้ามconsent hold; คลังไม่มีปุ่มลบsourceตรงยืนยันแล้ว; วันที่ไฟล์แยกMemoriesEventDateยืนยันแล้ว ไม่syncเอง; ข้อมูลเสริมชื่อ/วันที่/แท็กไม่บังคับกรอกยืนยันแล้ว ไม่ตัดconsent/required fieldsของโมดูล. คิวหลักsource actions/metadataและชนิดแพลตฟอร์มได้คำตอบแล้ว ไม่ถามซ้ำ; HEIF/HEICภาพนิ่งแปลงwebmainเป็นเป้าที่ยืนยันแล้ว รายการinputภาพนิ่งยืนยันแล้ว video inputยืนยันแล้ว outputJPEG/PNGยืนยันแล้ว processing/งบและcontractรับช่วงโดย19/20/21.

## Gate ที่ยังไม่ผ่าน

- คำตอบunknownปริมาณสื่อไม่ใช่เหตุให้หยุดเอกสารทั้งหมด แต่free-tier fit/GB/บริการยังยืนยันไม่ได้จากข้อมูลนี้อย่างเดียว
- ปิด23เฉพาะคำตอบผลิตภัณฑ์ที่มีหลักฐานในComments/ADRs; งานรับช่วงด้านล่างยังไม่เสร็จ ไม่ใช้สถานะresolvedอ้างผ่านruntimeหรือfree-tier fit
- ไม่เริ่มsetup/scaffold/code; หลังเอกสารพร้อมต้องคุยlibrary/แนวทางโค้ดแยกก่อนตามผู้ใช้. Research/provider factsเป็นข้อมูลประกอบ ไม่ใช่เลือกบริการหรือผลทดสอบจริง

## ส่งต่อหลังปิดโมเดล23

| ผู้รับ | งานค้างและหลักฐานต้นทาง |
| --- | --- |
| [19 API](issues/19-api-contract.md) | ใช้media/ADR-0032/0033เป็นsource–target permission matrix; sourceหนึ่งไฟล์ถูกอ้างอิงหลายจุด สิทธิ์วางไม่โอนสิทธิ์source. ระบุrevision/conflict/retry/atomic refs, audience/status/timeเปลี่ยน, upload readiness/finalize, byte units, validation errors, LifeBook query/precision/paging. ห้ามทำให้การลบต้นทางล้างไฟล์ที่ปลายทางอื่นยังอ้างอิงหรือขยายผู้ชม |
| [20 Ops](issues/20-ops-go-live.md) | storage-planning/quotas/ADR-0007/0031/0032: กำหนดGB/พื้นที่ชั่วคราวและderived/cleanupที่เคารพrefs+consent holds/backupไม่คืนของลบถาวร. ปริมาณไฟล์unknownและHEIF pipelineยังไม่พิสูจน์ เลือกบริการต้องรอรอบคุยlibraryตามผู้ใช้ |
| [21 QA](issues/21-testing-accessibility-performance.md) | MED-01–50/LB-01–20/QT-01–26 เชื่อมspecกับผลทดสอบจริง: ข้ามscope/เวลา/consent, concurrent revisions, refs lifecycle, HEIF decode→JPEG/PNG/alpha/orientation/quality/resources, MP4codec/playback iPhone+Android และ10editorsบอร์ดเดียว; ทั้งหมดยังPlanned |

Traceหลัก: requirementsหมวดMedia/Profile/LifeBook → media/ADR-0032/0033 (MED), life-book/ADR-0034 (LB), quotas/ADR-0030/0031 (QT), member-tags (สิทธิ์แท็ก), stories (MM/ST). UI flowsและedge casesอยู่ในspecเหล่านี้ ไม่ใช่promiseว่าprototypeมีทุกกรณีแล้ว. หากงานออกแบบพบข้อขัดแย้งพฤติกรรมใหม่ ให้เปิดคำถามในผู้รับ ไม่เติมคำตอบแทนผู้ใช้.
