# 23 — ความทรงจำ คลังสื่อ และการประกอบ Life Book

Type: grilling
Status: resolved
Blocked by: 04, 07, 09, 10
Created: 2026-12-18

## Question

ปิดช่องว่าง OQ-04/OQ-05 ใน open questions ให้ Memory/Media/Life Book มี domain model และ flow ที่นำไปออกแบบ schema/API ได้ (HITL; ใช้ผล research media เป็นข้อเท็จจริง ไม่เลือก library ในรอบนี้)

- Memory เป็นรายการที่ผู้ใช้สร้างเองได้หรือเกิดจาก Media/Board/Story; field บังคับ/optional, Event Date precision, tags, linked Members, สถานะและ lifecycle คืออะไร
- คลังสื่ออยู่ขอบเขต Family/เจ้าของอย่างไร ใคร upload/reuse/แก้ caption/alt/transcript/AI label/วันที่/tag/ถอด tag ได้; ไฟล์ซ้ำต้องเตือนหรือ deduplicate และ deduplicate ขอบเขตใด
- Life Book เป็นมุมมองรวม Profile/กราฟ/Memory/Board/Story อัตโนมัติ หรือมีบทและลำดับที่แก้เองได้; เรียงรายการไม่ทราบวันที่อย่างไร; ต้นทางแก้แล้วสะท้อนอย่างไร
- ตกลงตารางสิทธิ์ Media เมื่อถูกอ้างอิงจากเนื้อหาที่ผู้ชมกว้าง/แคบกว่า: block, placeholder หรือขอเปลี่ยนผู้ชมอย่างชัดเจน ห้ามขยายสิทธิ์เอง; portrait/card image ต้องสอดคล้องกับ Member Profile ที่เห็นทั้ง Family
- แยกการแก้ไฟล์ต้นฉบับ/เปลี่ยนรูปโปรไฟล์/แก้ caption ออกจากการย้ายหรือจัดวางรูปบน Board; หากสองคนแก้ source เดียวกันพร้อมกันจะป้องกันทับงาน/แสดง conflict อย่างไร
- เมื่อซ่อน/ถอน consent/soft delete/restore/purge ให้ references และ tag ในแต่ละโมดูลแสดงอย่างไร; shared media ไม่ถูก purge ขณะยังมี reference ตาม ADR-0007; export ไม่เปิดข้อมูลที่ไม่มีสิทธิ์
- Upload flow gallery/camera → consent → upload/processing → ready/error/retry; ขนาด/ชนิด/จำนวนไฟล์และ quota ที่ยอมรับภายใต้งบ 0 บาท จากผล research ไม่เลือกข้อจำกัดเอง
- หน้าจอและ acceptance ที่ขาดจาก prototype รวม Member editing, เพิ่มความทรงจำ, คลังสื่อ, tag/ถอด tag, รายงาน/ขอซ่อน และ fallback เมื่อไม่มีรูป
- ผลลัพธ์: entity/relations/invariants + visibility/reference matrix + UX flows + ตัวอย่าง edge cases + FR/AC mapping; อัปเดต Glossary/ADR เฉพาะเมื่อเกิดศัพท์/ข้อตัดสินใจที่ยืนยัน

## Answer

ปิดเฉพาะโมเดล/พฤติกรรมตามคำยืนยันผู้ใช้ในComments: [ผลทบทวน9ขอบเขตและงานส่งต่อ](../media-life-book-review.md), [media](../../../docs/media.md)/ADR-0032/0033, [Life Book](../../../docs/life-book.md)/ADR-0034, [แท็ก](../../../docs/member-tags.md), [quotas](../../../docs/quotas.md). Memoriesใช้spec stories/ADR-0024 ไม่สร้างentityอีกชุดจากชื่อเก่า. OutputJPEGทั่วไป/PNGเมื่อต้องรักษาความโปร่งใสหนึ่งรูปแบบต่อภาพยืนยันแล้ว MED-01–50/LB-01–20/QT-01–26ยังPlanned. Contract/cleanup/processing/GB/free-tier fit/QAส่ง19/20/21ตามreview ไม่ใช่ผ่านPhase0หรืออนุมัติcode/library.

## Progress

- ผลตรวจปิดโมเดล: ลิงก์ภายใน383จุดผ่าน, tracker19resolved/1claimed/3open active17 deps05/07/09resolved, MED50/LB20/QT26ต่อเนื่องไม่ซ้ำ, Comments/baseline/diff whitespaceผ่าน. ยังไม่รันทดสอบระบบ/มือถือ/processing/งบฟรี.

- 2026-12-21 Owner Codex: รับyesล่าสุดยืนยันoutputJPEG/PNGตามADR-0032/MED-49–50 แล้วทบทวน9ขอบเขตครบระดับพฤติกรรม. resolvedเฉพาะโมเดล งานAPI/Ops/QAรับต่อชัดเจนในreview; กลับ17ODตามfrontier ไม่เริ่มcode.

- ตรวจรอบvideo admission: links337จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED48/QT26/LB20 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/research04/diff whitespaceผ่าน. MP4/H264/AACตามเงื่อนไขยืนยันแล้ว outputภาพJPEG/PNGยังเป็นข้อเสนอ ไม่resolve23หรืออ้างpipeline/runtime/free-tier fitผ่าน.
- ล่าสุดyes: วิดีโอรุ่นแรกเริ่มรับMP4ที่videoเป็นH.264 และถ้ามีเสียงต้องเป็นAAC; คลิปไม่มีเสียงรับได้. ต้องผ่านทั้งขนาด≤100MBและระยะเวลา≤10นาที รวมสิทธิ์/consent/readiness/ข้อจำกัดสื่อของโมดูลเดิม. MOV/HEVCหรือcontainer/codecอื่นที่ไม่อยู่ในรายการให้แจ้งไม่รองรับพร้อมแนวทางส่งไฟล์ที่ผ่าน ไม่แปลงวิดีโอให้อัตโนมัติหรือตัดคลิป/เปลี่ยนนามสกุลให้ผ่าน. ADR-0032/media/research23/review syncแล้ว MED-47–48Planned ผู้ใช้รับทราบบางคลิปiPhoneต้องเตรียมcompatibleก่อน. ไม่เพิ่มvideoบนBoard/Profile/ไม่เลือกcodec libraryหรือรับรองprofiles/runtimeงบฟรี. ยังclaimedoutputรูป/processing/งบ/contract.
- ข้อเสนอถัดไปยังไม่อนุมัติ: ไฟล์หลักฉบับเว็บของภาพเก็บเป็นJPEGสำหรับภาพทั่วไป และPNGเมื่อจำเป็นต้องคงพื้นหลังโปร่งใส เพื่อดาวน์โหลดรูปที่เก็บจริงได้ในรูปแบบทั่วไป. ใช้ไฟล์หลักหนึ่งฉบับตามลักษณะภาพ ไม่เก็บJPEG+PNGคู่ทุกรูป ไม่เพิ่มraworiginalหรือexportต้นฉบับเดิม. ยังคง≤2048px/≤2MB/รักษาสัดส่วน/ไม่crop-upscale; quality/resource/วิธีแปลงต้องพิสูจน์ก่อนเลือกlibrary และไม่เปลี่ยนinputlistที่อนุมัติแล้ว.

- ตรวจรอบinputภาพนิ่ง: links337จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED46/QT26/LB20 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/research04/diff whitespaceผ่าน. JPEG/JPG/PNG/WebP/HEIF-HEICภาพนิ่งยืนยันแล้ว video admissionยังเป็นข้อเสนอ ไม่resolve23หรืออ้างpipeline/runtime/free-tier fitผ่าน.
- ล่าสุดyes: รุ่นแรกตั้งเป้ารับภาพนิ่งJPEG/JPG, PNG, WebP และHEIF/HEIC. ชนิดภาพอื่นแจ้งไม่รองรับอย่างชัดเจน ไม่รับภาพเคลื่อนไหวหรือRAW และไม่ตัดframeเงียบให้ผ่าน. ทุกชนิดตรวจเนื้อหาไฟล์จริง/ภาพนิ่ง/ขนาดinput≤20MB/สิทธิ์/consent/readiness และทำwebmainตามข้อกำหนดเดิม ไม่ใช้extensionหรือacceptเป็นหลักฐานว่าผ่าน. ADR-0032/media/research23/review syncแล้ว MED-45–46Planned ไม่เลือกoutputformat/libraryหรือรับรองpipeline/variants/งบฟรี. ยังclaimedvideo formats/processing/งบ/contract.
- ข้อเสนอถัดไปยังไม่อนุมัติ: วิดีโอรุ่นแรกเริ่มรับMP4ที่videoเป็นH.264 และถ้ามีเสียงเป็นAAC (ไม่มีเสียงก็ได้) ภายใต้≤100MBและ≤10นาทีเดิม. MOV/HEVCหรือcontainer/codecอื่นที่ไม่อยู่ในรายการให้แจ้งชนิดไม่รองรับและแนวทางส่งไฟล์ที่ผ่าน ไม่แปลงวิดีโอให้อัตโนมัติ. นี่เป็นข้อเสนอinput compatibility ไม่ใช่ผลทดสอบ/เลือกlibraryหรือรับประกันทุกprofile; วิดีโอบางไฟล์จากiPhoneจึงอาจต้องเตรียมไฟล์เข้ากันได้ก่อน. ต้องให้ผู้ใช้ตัดสินใจข้อจำกัดนี้ ไม่เปลี่ยนรูปHEIFภาพนิ่งที่ยืนยันไปแล้ว.

- ตรวจรอบHEIF goal: links337จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED44/QT26/LB20 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/research04/diff whitespaceผ่าน. เป้าหมายHEIFยืนยันแล้ว inputlistJPEG/PNG/WebPยังเป็นข้อเสนอ ไม่resolve23หรืออ้างpipeline/runtime/free-tier fitผ่าน.
- ล่าสุดyes: ผู้ใช้ยืนยันเป้าหมายรับภาพนิ่งHEIF/HEICจากiPhoneแล้วแปลงเป็นไฟล์หลักฉบับเว็บให้ระบบจัดการ เพื่อดูได้ทั้งiPhone/Androidโดยญาติไม่ต้องแปลงก่อนตามflowปกติ. ยังคงinput≤20MB/mainขอบยาว≤2048px/≤2MB รักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalซ้ำถาวร และสิทธิ์/consent/พื้นที่/readinessเดิม. เป็นข้อกำหนดเป้าหมาย ยังไม่ใช่ผลพิสูจน์pipelineหรือเลือกlibrary/provider. ADR-0032/media/research23/review syncแล้ว MED-43–44Planned คงขนาด/สิทธิ์/consent/cleanup ไม่เพิ่มvideo transcodeหรือRAW/animation. ยังclaimedallowlistอื่น/processing/งบ/contract ไม่รับรองฟรีหรือเลือกลibraryจากเป้าหมายนี้.
- ข้อเสนอถัดไปยังไม่อนุมัติ: รูปที่รุ่นแรกตั้งเป้ารับคือภาพนิ่งJPEG/PNG/WebP และHEIF/HEICที่เพิ่งยืนยัน ส่วนชนิดภาพอื่นแจ้งไม่รองรับอย่างชัดเจน. ทุกชนิดยังต้องตรวจเนื้อหาไฟล์/ภาพนิ่งจริง ขนาด/decoded safety/processing/consent ไม่ใช้extensionเป็นหลักฐาน. ไม่รวมanimated/RAW/Live Photo motion ไม่อนุมัติoutputformat/libraryหรือcodecวิดีโอจากข้อนี้.

- ตรวจรอบมือถือทั้งสองแพลตฟอร์ม: links337จุดผ่านก่อนแก้PP-04–05ที่ยังกล่าวรวมBoard/Mediaแบบเก่าเพิ่มเติมให้ตรงADR-0034, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED42/QT26/LB20 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/research04/diff whitespaceผ่าน. Official Apple/MDNเป็นข้อเท็จจริง ไม่ใช่format/libraryที่เลือกหรือruntimeผ่าน; HEIFเป้าหมายยังเป็นข้อเสนอ.
- ล่าสุดผู้ใช้ยืนยันมีทั้งiPhoneและAndroid. อ่านresearch04เดิมแล้วตรวจApple/MDNเฉพาะmobile input/container-codec/acceptเพิ่มเติมในresearch/23-mobile-media-input.md ไม่reopen04หรือเลือกlibrary/provider. เพิ่มMED-41–42Plannedไม่ใช่runtimeผ่าน. ยังclaimedHEIFเป้าหมาย/allowlist/processing/งบ/contract.
- ข้อเสนอถัดไปยังไม่อนุมัติ: ตั้งเป้ารับภาพนิ่งHEIF/HEICจากiPhoneแล้วทำเป็นไฟล์หลักฉบับเว็บที่ดูได้ทั้งiPhone/Android ภายใต้ขนาด/สัดส่วน/ไม่เก็บrawซ้ำเดิม เพื่อไม่ให้ญาติแปลงรูปเอง. ต้องพิสูจน์decoder/resources/quality/งบก่อนรับรอง ไม่รวมanimation/RAW/Live Photo motionหรือvideo HEVC conversion และไม่เลือกlibraryก่อนรอบที่ตกลง.

- ตรวจรอบoptional source metadata: links387จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED40/QT26/LB20 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. คิวsource actions/วันที่/optional fieldsหลักมีคำตอบแล้ว รอชนิดมือถือ/processing/งบและcontracts ไม่resolve23หรืออ้างruntime/free-tier fit.
- ล่าสุดyes: ชื่อรูป วันที่รูป และแท็กในคลังเป็นข้อมูลเสริม ไม่บังคับกรอกทุกภาพ และกลับมาเติมภายหลังได้ตามสิทธิ์sourceเดิม. การเว้นข้อมูลเหล่านี้ไม่ยกเว้นconsent/การยืนยันภาพAIตามเงื่อนไขเดิม ไม่ตัดrequired fieldsของProfile/Memories/Capsule และไม่ข้ามการตรวจไฟล์/สิทธิ์/readiness. ADR-0033/media/permissions/Board/review syncแล้ว MED-39–40Planned ไม่เพิ่มmetadata import/auto-tag/dateguess/requiredsourcefieldsเอง. ยังclaimedมือถือ/processing/GB/cleanup contractเปิด คิวsource actionsหลักได้คำตอบแล้วไม่ถามซ้ำ.
- ทำต่อ: ถามผู้ใช้แล้วว่ามือถือในครอบครัวเป็นiPhone/Androidหรือทั้งสอง เพื่อทบทวนเป้าหมายuploadจากเครื่อง; ยังรอคำตอบ ไม่สมมติชนิดเครื่องหรือชนิดไฟล์แทน. รูปแบบinput/outputที่รองรับจริง/คุณภาพ/decoded safety/processing/GBและfree-budget fitต้องเตรียมข้อเท็จจริงและแผนตรวจต่อ ไม่เลือกlibraryก่อนเอกสารพร้อมและรอบคุยที่ผู้ใช้กำหนด.


- ตรวจรอบsource date/EventDate: links357จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED38/QT26/LB20 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/Glossary/baseline/diff whitespaceผ่าน. วันที่แยกยืนยันแล้ว optional metadataยังเป็นข้อเสนอ ไม่resolve23หรืออ้างruntime/free-tier fit.
- ล่าสุดyes: วันที่ของรูปในคลังเป็นข้อมูลของไฟล์ แยกจากEvent DateของMemoriesที่ใช้รูปนั้น. การแก้วันที่ไฟล์ไม่แก้วันที่เหตุการณ์ของMemoriesหรือการเรียงLife Bookอัตโนมัติ แต่ละMemoriesใช้Event Dateของตนและแก้ตามสิทธิ์รายการ. ไม่เดาหรือคัดวันที่upload/ข้อมูลไฟล์มาแทนวันที่เหตุการณ์เอง และไม่เปลี่ยนprecisionวันที่ที่ตกลงไว้. ADR-0033/media/Memories/LifeBook/Glossary/review syncแล้ว MED-37–38/LB-20Planned. ไม่เพิ่มrequired/source precision/schemaจากคำตอบนี้ ยังclaimedoptional metadata/processing/format/งบ/contract.
- ข้อเสนอถัดไปยังไม่อนุมัติ: ชื่อรูป วันที่รูป และแท็กในคลังเป็นข้อมูลเสริม ไม่บังคับผู้ใช้อัปโหลดกรอกทุกรูป กรอกภายหลังได้ตามสิทธิ์source. ข้อนี้ไม่ยกเว้นconsent/การยืนยันภาพAIตามเงื่อนไขเดิม ไม่ตัดrequired fieldsของProfile/Memories/Capsuleหรือvalidationไฟล์ และไม่เพิ่มfield/metadata import/AI detectionเอง.


- ตรวจรอบไม่มีdirect source-delete: links399จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED36/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. ข้อเสนอsource deletionเดิมยืนยันแล้ว วันที่ไฟล์แยกMemoriesEventDateยังไม่อนุมัติ. ไม่resolve23หรืออ้างruntime/free-tier fit.
- ล่าสุดyes: รุ่นแรกคลังสื่อไม่มีปุ่มลบไฟล์ต้นทางโดยตรง ให้เอารูป/รายการออกผ่านพื้นที่ใช้งานตามสิทธิ์เดิม แล้วระบบจัดการไฟล์ที่ไม่มีreferenceเหลือตามนโยบายretention/cleanup. ไม่ลบไฟล์ที่ยังใช้ที่อื่น การซ่อนsourceไม่ทำให้referenceหมดหรือคืนพื้นที่เอง. การลบทั้งBoard/Memories/Capsuleยังถาวรตามกฎเดิม ไม่เปลี่ยนเป็นถังขยะจากข้อนี้. ADR-0033/media/permissions/Memories/quotas/review syncแล้ว MED-35–36Planned. คืนbytesตามcleanupจริงไม่ยกเลิกretention/คืนถาวรcontainerจากbackup; ยังclaimedmetadata/processing/cleanup contract/งบเปิด.
- ข้อเสนอถัดไปยังไม่อนุมัติ: วันที่ของรูปในคลังเป็นข้อมูลของไฟล์ แยกจากEvent DateของMemoriesที่ใช้รูปนั้น. แก้วันที่ไฟล์ไม่แก้วันที่เหตุการณ์ของMemoriesหรือการเรียงLife Bookอัตโนมัติ; แต่ละรายการแก้Event Dateตามสิทธิ์ตน. ไม่คัดลอก/เดาวันที่จากuploadหรือmetadataเข้ารายการเอง. เรื่องนี้เป็นพฤติกรรมการใช้ข้อมูล ไม่เลือกschema/libraryหรือเปลี่ยนระดับprecisionที่อนุมัติไว้.


- ตรวจรอบsource unhide: links388จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED34/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. แสดงกลับทั่วไป/consent holdยืนยันแล้ว ข้อเสนอไม่มีปุ่มลบsourceตรงยังไม่อนุมัติ ไม่resolve23หรืออ้างruntime/free-tier fit.
- ล่าสุดyes: ไฟล์ที่ซ่อนด้วยการจัดการทั่วไป ผู้เพิ่มไฟล์หรือFamily Ownerที่ยังผ่านสิทธิ์จัดการและขอบเขตผู้ชมปัจจุบันแสดงกลับได้ หลังยืนยันผลต่อจุดที่ใช้ไฟล์ร่วมกัน. ถ้าซ่อนเพราะถอนความยินยอมหรือมีคำขอซ่อนข้อมูล ต้องตรวจและได้รับความยินยอมที่จำเป็นก่อน ไม่ให้ปุ่มแสดงกลับหรือroleผู้ดูแลข้ามเหตุที่ซ่อน. ไม่เพิ่มสิทธิ์ดูsource/Capsuleหรือกู้ไฟล์และcontainerที่ลบถาวรแล้ว. ADR-0033/media/permissions/Memories/review syncแล้ว MED-32–34Planned ไม่คืนลิงก์ที่ลบ/publishร่าง/เปิดคลังแก้หรือbodyCapsuleเพิ่ม. ยังclaimedsource deletion/metadata/lifecycle/contract.
- ข้อเสนอถัดไปยังไม่อนุมัติ: รุ่นแรกคลังไม่มีปุ่มลบไฟล์ต้นทางโดยตรง ให้ลบรูป/รายการผ่านพื้นที่ใช้งานตามสิทธิ์เดิม แล้วระบบจัดการไฟล์ที่ไม่มีreferenceเหลือตามนโยบายretention/cleanup. คลังยังเลือกใช้เดิม/แก้metadata/ซ่อน-แสดงกลับตามกฎที่ยืนยัน ไม่เปลี่ยนการลบBoard/Memories/Capsuleถาวรหรือข้ามreferenceที่อื่น; รายละเอียดนับพื้นที่หลังcleanupต้องพิสูจน์ ไม่รับรองลบแล้วbytesคืนทันที.


- ตรวจรอบsource hiding: links403จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED31/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. สิทธิ์ซ่อนยืนยันแล้ว แสดงกลับยังเป็นข้อเสนอ ไม่resolve23หรืออ้างruntime/free-tier fit.
- ล่าสุดyes: ผู้เพิ่มไฟล์และFamily Ownerที่มีสิทธิ์เห็นไฟล์นั้นซ่อนไฟล์ต้นทางได้ หลังยืนยันผลกระทบว่าทุกจุดที่ใช้ไฟล์เดียวกันจะแสดงช่องแทนรูปตามสิทธิ์ผู้ชม. ซ่อนไม่ใช่ลบถาวร ไม่ลบรูป/ข้อความอื่นหรือคืนพื้นที่/โควตาเอง. การลบรูปจากBoard/Memoriesเฉพาะจุดยังมีผลเฉพาะจุด ไม่ซ่อนsourceทุกแห่ง. ADR-0033/media/permissions/Board/Memories/review syncแล้ว MED-29–31Planned. ห้ามเผยrefsที่ผู้จัดการดูไม่ได้/current rightsต้องผ่าน ไม่ให้bodyCapsule accessเพิ่ม. ยังclaimedแสดงกลับ/ลบsource/metadata/contract.
- ข้อเสนอถัดไปยังไม่อนุมัติ: ถ้าซ่อนด้วยการจัดการทั่วไป ให้ผู้เพิ่มไฟล์/Family Ownerที่ยังผ่านสิทธิ์จัดการและขอบเขตผู้ชมปัจจุบันแสดงกลับได้ หลังยืนยันผลต่อจุดอ้างอิง. ถ้าซ่อนเพราะถอนconsent/คำขอซ่อนข้อมูล ต้องรอตรวจและได้ความยินยอมที่จำเป็นก่อน ไม่ให้ปุ่มแสดงกลับหรือroleผู้ดูแลข้ามเหตุที่ซ่อน. ไม่สร้างสิทธิ์เห็นsourceหรือเนื้อหาCapsuleเพิ่มและไม่restoreไฟล์ที่ลบถาวรแล้ว.


- ตรวจรอบlibrary audience: links385จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED28/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. Reviewข้อเสนอaudienceเดิมยืนยันแล้ว source hidingยังเป็นข้อเสนอ ไม่resolve23หรืออ้างruntime/free-tier fit.
- ล่าสุดyes: รุ่นแรกไม่มีปุ่มเปลี่ยนผู้ชมไฟล์จากคลังโดยตรง การปรับผู้ชมเนื้อหาทำที่พื้นที่ต้นทางตามflowเดิมและสิทธิ์ของโมดูลนั้น โดยตรวจsource rights/consent/readinessก่อนเผยแพร่ ไม่ขยายผู้ชมไฟล์เดิมเอง. หากไม่ผ่าน แจ้งเหตุและคงฉบับเผยแพร่validเดิม ไม่ทำให้ร่างที่ขยายผู้ชมเปิดเผยไฟล์อัตโนมัติ. ADR-0033/media/requirements/permissions/review syncแล้ว MED-27–28Planned. ยังclaimedสิทธิ์ซ่อน/ลบsource+metadata/lifecycle/contract/format/GBเปิด ไม่resolveจากข้อเดียว.
- ข้อเสนอถัดไปยังไม่อนุมัติ: ให้ผู้เพิ่มไฟล์หรือFamily Ownerที่มีสิทธิ์เห็นไฟล์นั้นซ่อนsourceได้ หลังยืนยันว่าจะกระทบทุกจุดที่ใช้ไฟล์เดียวกัน; จุดที่ผู้ชมยังเห็นรายการได้แสดงplaceholderตามกฎเดิม. ไม่เปิดชื่อ/รายละเอียดรายการอ้างอิงที่ผู้ดำเนินการไม่มีสิทธิ์ดู ไม่ให้สิทธิ์แก้bodyCapsuleหรือพื้นที่อื่นเพิ่ม และไม่ลบไฟล์ถาวร/คืนbytesจากการซ่อนเอง. การลบวัตถุเฉพาะจุดยังไม่ซ่อนsourceทั่วระบบ.


- ตรวจรอบunknown volume/review: links330จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED26/QT26/LB19 IDsไม่ซ้ำ, Comments headings/baseline/diff whitespaceผ่าน. ตารางreviewครบ9ขอบเขตตั้งต้นและสูตรstorageเดิมคงถูกต้อง ไม่เปลี่ยนunknownเป็นforecast/GBหรือresolve23เอง. ไม่ใช่runtime/free-tier fit.
- ล่าสุดผู้ใช้ยังไม่ทราบจำนวนรูป/วิดีโอและสั่งเดินเอกสารต่อ: unknownไม่ใช่0/ยอดเต็มquota/การยืนยันงบพอ ไม่ถามตัวเลขเดิมซ้ำตอนนี้. เพิ่มmedia-life-book-review.mdเทียบ9ขอบเขตตั้งต้นกับคำตอบ/ข้อค้าง แยก3กลุ่มproduct gapsจากAPI/QA ไม่resolveแทนคำตอบ.
- ข้อเสนอถัดไปที่ยังไม่อนุมัติ: รุ่นแรกไม่มีปุ่มเปลี่ยนผู้ชมไฟล์จากคลังโดยตรง ปรับผู้ชมเนื้อหาที่ต้นทางตามflowเดิมและต้องตรวจsource rights/consent/readiness ไม่ขยายสิทธิ์ไฟล์เอง. ไม่ผ่านต้องแจ้งเหตุและคงฉบับเผยแพร่validเดิม. ดูคิวตัดสินใจและงานส่งต่อในmedia-life-book-review.


- ตรวจรอบ1Family/3กลุ่ม: links324จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED26/QT26/LB19 IDsไม่ซ้ำ, Comments headings/baseline/diff whitespaceผ่าน. สูตรสถานการณ์12/30ไม่เปลี่ยนและไม่คูณ3กลุ่ม; storage-planningระบุ1Familyยืนยันแล้ว ไม่ใช่สมมติฐาน. ไม่ใช่runtime/free-tier fit.
- ล่าสุดผู้ใช้ชี้แจง: ช่วงเริ่มต้นมีตระกูลใหญ่1Family และอาจแยกกลุ่มย่อยประมาณ3Family Groups ภายในFamilyเดียวกัน. ประมาณ30บัญชีทั้งหมด/12คนคาดใช้งานจริงยังเป็นข้อมูลเดิม ไม่ใช่12concurrent; คง10editorsบอร์ดเดียว. ทั้ง3กลุ่มใช้กองกลางพื้นที่ของFamilyเดียว ไม่คูณโควตาหรือไฟล์เป็น3Family. จำนวนสมาชิกแต่ละกลุ่มยังไม่ระบุ ไม่สมมติแบ่งเท่ากัน. storage-planning/requirements/status syncแล้ว ไม่ถามจำนวนFamilyเริ่มต้นซ้ำ ไม่ตัดmulti-Family/grantsอนาคต ยังclaimedmedia/ปริมาณไฟล์/งบ.
- ทำต่อ: รอประมาณการจำนวนรูป/วิดีโอที่จะนำเข้าช่วงเริ่มต้นและแนวโน้มเพิ่มไฟล์ เพื่อประเมินพื้นที่จริงควบคู่สถานการณ์เต็มquota. ยังมีmedia/audience/retention/format/queryและAPI/ops/QAเปิด ไม่เลือกGB/provider/libraryหรือรับรองfree-tier fitจากจำนวนคน/กลุ่มอย่างเดียว.


- ตรวจรอบpilot30/12: links324จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED26/QT26/LB19 IDsไม่ซ้ำ, Comments headings/baseline/diff whitespaceผ่าน. คำนวณกรอบ12/30คนเต็มquotaตรงสูตรทุกแถว ไม่ใช่forecast/GB/providerที่เลือก. ยังค้างFamilyใหญ่และdistribution ไม่ใช่runtime/free-tier fit.
- ล่าสุดผู้ใช้ประมาณ30บัญชีทั้งหมด/12คนคาดใช้งานจริง ไม่ยืนยัน12concurrent คง10editorsบอร์ดเดียว. เพิ่มdocs/storage-planning.md แยกสมมติฐาน1membership/คนกับFamilyที่ยังไม่ทราบ และcaseเต็มโควตาของ12/30คนจากexpected usage. ไม่ใช่GBที่เลือก/free-tier fit ไม่ลดscopeเก็บข้อมูลเหลือ12. ยังclaimed.
- รอจำนวนFamilyใหญ่ที่แยกพื้นที่และการกระจายบัญชี ถามผู้ใช้เพิ่มแล้ว ไม่ถือกลุ่มย่อยเป็นFamilyเพิ่ม. อ่านstorage-planningก่อนวางงบต่อ ยังมีmedia/audience/retention/format/queryเปิด.


- ตรวจรอบduplicate warning: relative links362จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED26/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน; current docsไม่ค้างคำถามรูปซ้ำเดิม. เป็นการตรวจเอกสาร ไม่ใช่runtime/free-tier fit.
- ล่าสุดyes: เมื่อเลือกรูปอัปโหลดแล้วพบไฟล์เดิมที่ผู้ใช้มีสิทธิ์เห็นและใช้กับปลายทางนั้นได้ ให้แจ้งพร้อมตัวเลือก “ใช้รูปเดิม” หรือ “อัปโหลดใหม่”. ไม่รวมไฟล์ เจ้าของ หรือข้อมูลประกอบเองอัตโนมัติ และไม่เปิดเผยไฟล์ซ้ำที่ผู้ใช้ไม่มีสิทธิ์. วิธีตรวจไฟล์เดิมยังต้องออกแบบ/ทดสอบ ไม่รับรองตรวจรูปที่แก้ไขหรือบีบอัดใหม่ว่าเป็นไฟล์เดิม. ADR-0033/media/permissions syncแล้ว MED-24–26Planned ยังclaimedจำนวนบัญชี/Familyสำหรับงบฟรี+audience/retention/format/queryเปิด. ไม่เลือกวิธีตรวจ/provider/libraryจากคำตอบนี้.
- รอข้อมูลpilotเพื่อวางแผนพื้นที่ฟรี: ช่วงเริ่มต้นมีบัญชีใช้งานทั้งหมดประมาณกี่คน และมีFamilyใหญ่ที่แยกพื้นที่กี่Family (กลุ่มย่อยไม่ใช่Familyเพิ่ม). ถามผู้ใช้แล้ว ยังไม่ตอบ ไม่ใช้10คนออนไลน์พร้อมกันแทนจำนวนบัญชีทั้งหมด ไม่เลือกGB/provider/libraryจากตัวเลขที่ยังไม่ทราบ.


- ตรวจรอบช่องทางupload: links377จุดผ่านหลังเพิ่มphone gallery clarification, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED23/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. Current docsไม่มีpendingช่องทางuploadเดิม; รูปซ้ำยังไม่อนุมัติ. เป็นการตรวจเอกสาร ไม่ใช่runtime/free-tier fit.
- ผู้ใช้ถามย้ำว่าอัปโหลดลงBoardเลือกจากโทรศัพท์ได้ใช่ไหม: ยืนยันเลือกจากคลังรูปในเครื่องตามปกติ ไม่ต้องมีไฟล์ในคลังเว็บก่อน. เพิ่มคำอธิบายmedia/boardsและMED-22 ไม่ตีความno standalone library uploadเป็นการห้ามphone picker. คำถามรูปซ้ำยังไม่ตอบ.
- ล่าสุดyes: รุ่นแรกเพิ่มไฟล์ใหม่ผ่านBoard/Memories/Profile/Time Capsuleที่มีพื้นที่ต้นทางและขอบเขตผู้ชม/สถานะชัดเจน ไม่เปิดอัปโหลดไฟล์ลอยเข้าคลังโดยตรง. คลังสื่อใช้เลือกไฟล์เดิม ดูและจัดข้อมูลประกอบตามสิทธิ์เดิม ไม่ใช่สิทธิ์อัปโหลดหรือแก้เนื้อหาทุกโมดูล. ทุกทางยังตรวจconsent/readiness/ขนาด/ชนิดสื่อ/พื้นที่จริงและสิทธิ์พื้นที่ต้นทาง. ADR-0033/media/permissions syncแล้ว MED-22–23Planned แยกstagingตามcontextที่ยังต้องcleanupออกจากคลังอัปโหลดลอย ไม่เลือกAPI/สื่อใหม่ให้Board/Profile/Capsule. ยังclaimedไฟล์ซ้ำ/mediaรายละเอียด.
- รอคำตอบไฟล์ซ้ำ: เสนอให้เมื่อเลือกอัปโหลดรูปที่พบเป็นไฟล์เดิมซึ่งผู้ใช้มีสิทธิ์เห็นและใช้กับปลายทางนั้นได้ ให้เตือนพร้อมตัวเลือกใช้ไฟล์เดิมหรืออัปโหลดใหม่ ไม่รวมไฟล์/เจ้าของ/metadataเองอัตโนมัติ และไม่เปิดเผยไฟล์ซ้ำที่ผู้ใช้ไม่มีสิทธิ์. ยังเป็นข้อเสนอ ไม่ยืนยันจับรูปที่แก้ไข/บีบอัดใหม่ว่าเป็นไฟล์เดิมหรือเลือกวิธีตรวจ/บริการ.


- ตรวจรอบmedia metadata conflict: relative links361จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED21/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน; current docsไม่ค้างคำถามพฤติกรรมconflictเดิม. เป็นการตรวจเอกสาร ไม่ใช่runtime/free-tier fit.
- ล่าสุดyes: เมื่อข้อมูลประกอบไฟล์เดียวกันมีคนบันทึกใหม่ระหว่างที่อีกคนกำลังแก้ เช่น ชื่อภาพ/วันที่ คนที่บันทึกทีหลังต้องได้รับคำเตือนพร้อมข้อมูลล่าสุด และคงสิ่งที่ตนกรอกไว้ให้ทบทวนก่อนเลือกบันทึกใหม่ ไม่เขียนทับเงียบ. เป็นกฎข้อมูลประกอบsource ไม่แทนกฎrealtime/reservation/UndoของBoardและไม่เปลี่ยนสิทธิ์ผู้แก้. ADR-0033/media/permissions syncแล้ว MED-20–21Planned ต้องrecheckrights/revisionตอนส่งใหม่ไม่force overwrite/ไม่เปิดlatestถ้าหมดview. ยังclaimedทางอัปโหลด/metadataรายละเอียด/audience/retention/format/GB.
- รอคำตอบทางเข้าอัปโหลดคลัง: เสนอให้รุ่นแรกเพิ่มไฟล์ใหม่ผ่านBoard/Memories/Profile/Capsuleที่มีบริบทผู้ชมและสถานะชัดเจน ส่วนคลังใช้เลือกรูปเดิม/ดูและจัดข้อมูลตามสิทธิ์ ยังไม่เปิดอัปโหลดไฟล์ลอยที่ไม่มีพื้นที่ต้นทาง. เป็นข้อเสนอ ไม่ตัดสินรูปแบบไฟล์/provider/library/GBรวมหรือเพิ่มสิทธิ์ดู/แก้source.


- ตรวจรอบflowยินยอมแท็กกลับ: relative links385จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED19/QT26/LB19 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน; current docsไม่ค้างคำถามflowยินยอมเดิม. เป็นการตรวจเอกสาร ไม่ใช่runtime/free-tier fit.
- ล่าสุดyes: เจ้าตัวกด “อนุญาตให้แท็กฉันในรายการนี้” เองเมื่อยังมีสิทธิ์เห็นMemoriesและรายการไม่อยู่คลัง จากนั้นผู้สร้าง/Family Ownerที่มีสิทธิ์แก้จึงเพิ่มแท็กMemberเดิมในรายการเดิมได้. การอนุญาตไม่ใส่แท็กกลับทันที ไม่ให้ร่างเก่าใส่แท็กเอง และผู้ดูแล/Profile Helper/Custodianกดอนุญาตแทนไม่ได้จากrole. ยังคงตรวจบัญชี/Family/สิทธิ์ดูและสถานะรายการตอนดำเนินการจริง. ADR-0034/member-tags/LifeBook/permissions syncแล้ว LB-17–19Planned. ถอดครั้งใหม่ต้องยินยอมรอบใหม่ ไม่reuseconsentเก่าข้าม ยังclaimedmedia/query/retentionเปิด.
- รอคำตอบmedia metadataแก้พร้อมกัน: เสนอให้เมื่อมีคนบันทึกข้อมูลไฟล์เดียวกันใหม่ระหว่างแก้ (เช่นชื่อภาพ/วันที่) การบันทึกทีหลังต้องแจ้งมีข้อมูลล่าสุด คงสิ่งที่ผู้ใช้กรอกไว้ให้ทบทวนและเลือกบันทึกใหม่ ไม่เขียนทับเงียบ. เป็นข้อเสนอเฉพาะข้อมูลประกอบsource ไม่แทนกฎrealtime/UndoของBoardหรือเปลี่ยนสิทธิ์ผู้แก้.


- ตรวจรอบretag scope: relative links386จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED19/QT26/LB16 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/glossary/baseline/diff whitespaceผ่าน; current docsไม่มีคำถามนโยบายretagเดิมค้าง มีเฉพาะflowยินยอมใหม่ที่ยังไม่อนุมัติ. เป็นการตรวจเอกสาร ไม่ใช่runtime/free-tier fit.
- ล่าสุดผู้ใช้ยืนยันหลังอธิบายขอบเขต: หลังเจ้าตัวถอดแท็กตน ผู้สร้าง/Family Ownerห้ามแท็กMemberคนนั้นกลับในMemoriesรายการเดิมจนเจ้าตัวยินยอมใหม่ รวมร่างเก่า/เผยแพร่ซ้ำ/retry/การแก้ชนต้องไม่ทำให้แท็กกลับเอง. กฎนี้เฉพาะคู่Memories–Memberเดิม ไม่ห้ามแท็กในรายการอื่นหรือเปลี่ยนสิทธิ์วัตถุแท็กบนBoard; ไม่เพิ่มขั้นอนุมัติทุกแท็กครั้งแรก. เพิ่มdocs/member-tags.md+GlossaryและLB-14–16Planned. แยกแท็กMemoriesระดับรายการจากBoardobject/metadatafile ไม่รวมสิทธิ์ข้ามต้นทาง ยังclaimedflowยินยอมใหม่/mediaรายละเอียด.
- รอผู้ใช้ยืนยันflowยินยอมใหม่: เสนอให้เจ้าตัวกด “อนุญาตให้แท็กฉันในรายการนี้” เมื่อเห็นรายการได้และยังไม่อยู่คลัง จากนั้นผู้สร้าง/Family Ownerที่มีสิทธิ์จึงเพิ่มแท็กใหม่ได้; การอนุญาตไม่ใส่แท็กกลับทันทีและไม่ให้ร่างเก่าใส่เอง. ยังเป็นข้อเสนอ ไม่เลือกAPI/schema/กลไกแจ้งเตือนหรือให้adminยินยอมแทน.


- ตรวจรอบself-untag: relative links374จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED19/QT26/LB13 IDsไม่ซ้ำและตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. ทบทวนข้อตกลงกับpendingไม่ให้ถามถอดแท็กซ้ำ; แท็กกลับยังไม่อนุมัติ. เป็นการตรวจเอกสาร ไม่ใช่runtime/free-tier fit.
- ล่าสุด yes: เจ้าของโปรไฟล์ที่ผูกบัญชีแล้วและยังเข้าFamilyได้ ถอดแท็กMemberของตัวเองออกจากMemoriesที่ตนมีสิทธิ์เห็นและยังไม่ได้เก็บเข้าคลังได้ แม้ไม่ได้สร้างรายการ. ถอดเฉพาะแท็กตน ไม่แก้รูป/ข้อความ/แท็กคนอื่น ไม่ลบรายการหรือเปลี่ยนผู้ชม. ไม่ให้สิทธิ์เห็นรายการเพิ่มจากการถูกแท็ก; Profile Helper/Custodianไม่รับสิทธิ์ถอดแท็กแทนโดยอัตโนมัติ. เมื่อแท็กถูกถอดสำเร็จ รายการไม่อยู่ในLife BookของMemberนั้นจากแท็กเดิม แต่ความทรงจำและแท็กคนอื่นยังคงอยู่. ADR-0034/ADR-0022 note/spec/permissions syncแล้ว LB-11–13Planned. ยังclaimedแท็กกลับ/การแก้ชน/mediaรายละเอียดเปิด ไม่ใช้คำตอบนี้เพิ่มสิทธิ์แก้รายการทั้งหมด.
- รอคำตอบเรื่องแท็กกลับ: เสนอให้หลังเจ้าตัวถอดแท็ก ผู้สร้าง/Family Ownerไม่แท็กMemberนั้นกลับซ้ำจนเจ้าตัวยินยอมใหม่ เพื่อไม่ให้ต้องถอดซ้ำ; รวมป้องกันร่างเก่านำแท็กกลับเมื่อเผยแพร่. เป็นข้อเสนอใหม่ ยังไม่กำหนดกลไกยินยอม/ผู้อนุมัติแทนสำหรับMemberไม่มีบัญชี และไม่เพิ่มสิทธิ์ดูเนื้อหา.


- ตรวจรอบลำดับ/คลังLife Book: relative links334จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED19/QT26/LB10 IDsไม่ซ้ำและตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. เป็นการตรวจเอกสาร ไม่ใช่runtimeหรือfree-tier fit.

- ล่าสุด Q1/Q2 yes: Life BookเรียงMemoriesตามวันที่เหตุการณ์ล่าสุดก่อน ใช้ความละเอียดปี/เดือน/วันที่มีจริง ไม่เดาวันหรือเดือนที่ไม่ได้กรอก ไม่ใช้วันuploadแทนวันที่เหตุการณ์; รายการไม่ทราบวันที่แยกหมวดท้ายหน้า. รวมMemoriesที่เผยแพร่แล้วและเก็บเข้าคลังตามสิทธิ์ต้นทาง โดยคลังยังอ่านอย่างเดียว; ร่าง/unpublish/ลบไม่แสดงแก่ผู้ชมทั่วไป. ADR-0034/Life Book/media syncแล้ว LB-07–10Planned. หลักsortอนุมัติ ไม่ใช่tie-breaker/precision comparison algorithmที่freezeแล้ว ยังclaimedmedia/tagging/retentionเปิด.
- รอคำตอบสิทธิ์ถอดแท็ก: เสนอให้เจ้าของโปรไฟล์ที่ผูกบัญชีแล้วถอดแท็กตัวเองออกจากMemoriesที่ตนมีสิทธิ์เห็นและยังไม่ได้เก็บเข้าคลังได้ แม้ไม่ได้สร้างรายการ; ถอดเฉพาะแท็กตน ไม่แก้รูป/ข้อความ/แท็กคนอื่นหรือได้สิทธิ์เห็นรายการเพิ่ม. สำหรับMemberไม่มีบัญชียังใช้ผู้ดูแลรายการตามกฎเดิม. เป็นข้อเสนอข้อยกเว้นสิทธิ์แก้Memories ยังไม่อนุมัติ ไม่ใช้Profile Helper/Custodianเป็นสิทธิ์แก้รายการโดยอัตโนมัติ.


- ตรวจรอบProfile source/Life Book: relative links359จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED19/QT26/LB6 IDsไม่ซ้ำและตารางต่อเนื่อง, Comments headings/glossary/baseline/diff whitespaceผ่าน. เป็นการตรวจเอกสาร ไม่ใช่runtime/processing/free-tier fit.
- ล่าสุด Q1/Q2 yes: รูปโปรไฟล์เลือกไฟล์ที่อนุญาตทั้งFamilyหรืออัปโหลดใหม่สำหรับโปรไฟล์ระบุผู้ชมทั้งFamily ไม่ขยายสิทธิ์ไฟล์เฉพาะกลุ่ม. Life Bookเป็นหน้ารวมโปรไฟล์+Memoriesที่แท็กMemberอัตโนมัติ กรองสิทธิ์ผู้ชมจากต้นทาง ไม่สร้างหนังสือ/จัดบทแยก ตามADR-0034. เพิ่มdocs/life-book.md และLB-01–06/MED-18–19Planned. แก้supersessionสิทธิ์แก้บทLifeBookเก่า ไม่แก้SRS. ยังclaimedลำดับ/คลัง/mediaรายละเอียดเปิดอยู่.
- Q1 เสนอให้Life Bookเรียงความทรงจำจากวันที่เหตุการณ์ล่าสุดก่อน ใช้ความละเอียดปี/เดือน/วันที่มีจริง ไม่เดาวันที่; รายการไม่ทราบวันที่แยกไว้ท้ายหน้า. Q2 เสนอให้ความทรงจำที่เผยแพร่แล้วและเก็บเข้าคลังยังแสดงตามสิทธิ์ ส่วนร่าง/unpublish/ลบไม่แสดงแก่ผู้ชมทั่วไป และสถานะอ่านอย่างเดียวของคลังยังคงเดิม. ทั้งสองยังรอผู้ใช้ยืนยัน.


- ตรวจรอบupload audience/placeholder: relative links340จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED17/QT26 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. เป็นการตรวจเอกสาร ไม่ใช่runtime/processing/free-tier fit.
- ล่าสุด Q1/Q2 yes: ไฟล์อัปโหลดใหม่รับขอบเขตผู้ชมและสถานะของพื้นที่ต้นทาง: Boardทั้งFamily, MemoriesตามFamily/กลุ่มที่เลือก และCapsuleตามผู้รับ/เวลาเดิม. สื่อในร่างไม่เปิดให้ผู้ชมจากการอยู่ในคลัง ไม่เปลี่ยนไฟล์ที่ใช้ซ้ำให้รับผู้ชมปลายทางแทนต้นทาง. เมื่อไฟล์ถูกซ่อนหรือถอนสิทธิ์ จุดที่อ้างอิงแสดงช่อง “ไม่สามารถแสดงรูปได้” โดยคงตำแหน่งและข้อความอื่น ไม่แสดงthumbnailหรือรายละเอียดไฟล์ที่ผู้ชมไม่มีสิทธิ์. ADR-0033/media syncแล้ว MED-15–17Planned ยังclaimed Profile source/LifeBookและรายละเอียดmediaเปิดอยู่ ไม่ใช่runtimeผ่าน.
- Q1 เสนอให้portrait/card imageเลือกจากไฟล์ที่อนุญาตผู้ชมทั้งFamilyเท่านั้น หรืออัปโหลดรูปใหม่เพื่อโปรไฟล์โดยระบุผู้ชมทั้งFamilyชัดเจน ไม่ขยายสิทธิ์รูปเฉพาะกลุ่มจากการเลือกมาใช้. Q2 เสนอให้Life Bookเป็นหน้าประวัติของแต่ละคนที่รวมโปรไฟล์กับความทรงจำที่แท็กคนนั้นอัตโนมัติ โดยกรองสิทธิ์ผู้ชมจากต้นทาง ไม่ต้องสร้างหนังสือ/จัดบทแยก. ทั้งสองยังรอผู้ใช้ยืนยัน ไม่เปลี่ยนกฎผู้แก้โปรไฟล์หรือเลือกlibrary.


- ตรวจรอบmetadata/แทนรูป: relative links328จุดผ่าน, tracker18resolved/1claimed/4open active23 dependenciesresolved, MED14/QT26 IDsไม่ซ้ำ/ตารางต่อเนื่อง, Comments headings/baseline/diff whitespaceผ่าน. เป็นการตรวจเอกสาร ไม่ใช่runtime/processing/free-tier fit.
- ล่าสุด Q1/Q2 yes: ผู้เพิ่มไฟล์แก้ข้อมูลประกอบไฟล์ เช่น ชื่อภาพ/วันที่/แท็ก ได้ และ Family Owner ที่มีสิทธิ์เห็นไฟล์นั้นช่วยแก้ได้; การใช้ไฟล์ซ้ำหรือเป็นผู้สร้างบอร์ดไม่ให้สิทธิ์แก้ต้นทางเอง. การเปลี่ยนรูปในBoard/Memoriesมีผลเฉพาะจุดที่แก้ ไม่แทนไฟล์เก่าทุกแห่ง ไม่ลบไฟล์เดิมที่ยังใช้ที่อื่น และยังต้องมีสิทธิ์แก้จุดนั้น+ใช้ไฟล์ใหม่ตามADR-0033. ADR-0033/media syncแล้ว MED-12–14Planned ไม่ใช่runtimeผ่าน ยังclaimed.
- Q1 เสนอให้ไฟล์อัปโหลดใหม่รับขอบเขตผู้ชมและสถานะของพื้นที่ต้นทาง เช่น Boardทั้งFamily, Memoriesเฉพาะกลุ่มตามที่เลือก และCapsuleตามผู้รับ/เวลา; สื่อในร่างไม่เปิดให้ผู้ชมเพียงเพราะอยู่ในคลัง. Q2 เมื่อไฟล์ถูกซ่อน/ถอนสิทธิ์ เสนอให้จุดที่อ้างอิงแสดงplaceholderแทน โดยคงตำแหน่งและข้อความอื่น ไม่แสดงthumbnailหรือข้อมูลประกอบของไฟล์ที่ไม่มีสิทธิ์. ทั้งสองยังเป็นข้อเสนอ ไม่กำหนดformat/library/GBหรือเปลี่ยนกฎprofile.


- ตรวจรอบคลัง/reuse: relative links341จุดผ่าน, tracker18resolved/1claimed/4openและdependencies23resolved, MED11/QT26 IDsไม่ซ้ำ, Comments headings/baseline/diff whitespaceผ่าน. ยังเป็นเอกสาร/แผนตรวจ ไม่ใช่runtimeหรือfree-tier fit.
- ล่าสุด Q1/Q2 yes: คลังแสดงเฉพาะไฟล์ที่มีสิทธิ์ปัจจุบัน; reuseต้องผ่านสิทธิ์เพิ่มที่ปลายทางและผู้ชมไม่เกินต้นทาง ไม่ขยายผู้ชมหรือข้ามconsent/เวลาCapsule. ADR-0033/mediaเพิ่มตารางgroup→Family BoardปฏิเสธและMED-09–11Planned. ยังclaimed source ownership/default audience/revocation UX/LifeBookยังเปิด.
- Q1 เสนอให้ผู้เพิ่มไฟล์เป็นเจ้าของข้อมูลประกอบของไฟล์ เช่น ชื่อภาพ/วันที่/แท็ก และ Family Owner ที่มีสิทธิ์เห็นไฟล์นั้นช่วยแก้ได้; การใช้ไฟล์ไปแปะไม่ได้สิทธิ์แก้ข้อมูลต้นทาง. Q2 เสนอให้การเปลี่ยนรูปที่วางในบอร์ดหรือความทรงจำเปลี่ยนเฉพาะจุดนั้น ไม่แทนไฟล์เก่าทุกที่อัตโนมัติ. ทั้งสองยังรอผู้ใช้ยืนยัน; ไม่เพิ่มสิทธิ์เห็นเนื้อหา Capsule/กลุ่มจากบทบาท.


- ตรวจรอบรับภาพเข้า: relative links304จุดผ่าน, tracker18resolved/1claimed/4open, MED8/QT26IDsไม่ซ้ำ, Comments headingและbaselineผ่าน; diff whitespaceตรวจหลังจัดท้ายไฟล์ ไม่ใช่runtime/free-tier fit.

- ล่าสุดผู้ใช้ Q1/Q2 yes: รับภาพinput≤20MBก่อนทำwebmain≤2048px/2MB เกินให้เลือกไฟล์เล็กลง; รับภาพนิ่งเท่านั้น ไม่รับanimated/RAW แจ้งเหตุไม่ตัดframeเงียบ. ADR-0032/media/requirements syncแล้ว MED-07–08เพิ่มPlanned ยังไม่มีruntime/quality/free-tier fit. ยังคงclaimed Media/LifeBook.
- รอคำตอบเรื่องคลังสื่อ/reuse: Q1 คลังแสดงเฉพาะไฟล์ที่ผู้ใช้มีสิทธิ์เห็นในขณะนั้น ไม่เปิดทุกไฟล์เพราะอยู่Familyเดียวกัน; Q2 ใช้ไฟล์เดิมซ้ำได้เมื่อผู้ชมปลายทางอยู่ภายในสิทธิ์ต้นทาง ไม่ขยายผู้ชมหรือข้ามเวลาCapsuleอัตโนมัติ. เป็นข้อเสนอของflowคลัง/reuseที่ยังไม่ยืนยัน ไม่เปลี่ยนสิทธิ์โปรไฟล์ที่เห็นทั้งFamilyเดิม.


- ตรวจรอบนี้: relative Markdown links 304 จุดผ่าน, tracker resolved18/claimed1/open4 และ active23 ตรงกัน, QT26/MED6 IDsไม่ซ้ำ, Comments headingไม่ซ้ำ, baseline SRSไม่เปลี่ยน และ diff whitespaceผ่าน. สรุปส่งต่อใน HANDOFF/STATUS; เป็นการตรวจเอกสาร ไม่ใช่ runtime/processing/free-tier fit.
- ล่าสุด Q1/Q2 yes: รูปฉบับเว็บขอบยาวไม่เกิน2048px รักษาสัดส่วนไม่ตัดขอบ/ไม่ขยายภาพเล็ก ไฟล์หลักไม่เกิน2MB. วิดีโอไม่เกิน100MBต่อคลิปและไม่เกิน10นาที ต้องผ่านทั้งคู่ ไม่ผ่านให้แจ้งส่งไฟล์ที่เล็กลง/รองรับตามนโยบายไม่autoแปลงใหญ่เดิม. ตามADR-0032/media QT-01–26/MED-01–06Planned ยังไม่รันจริง/ผ่านfeasibility.
- รอ Q1 ภาพinputที่เลือกจากเครื่องรับไม่เกิน20MBก่อนปรับเป็นฉบับเว็บ2MB เกินให้แจ้งเลือกภาพเล็กลง; Q2 รุ่นแรกรับเฉพาะภาพนิ่ง ไม่รับภาพเคลื่อนไหวหรือไฟล์กล้องRAW และแจ้งเหตุแทนแปลง/ตัดframeเงียบ. ทั้งสองเป็นข้อเสนอ ไม่เลือกformat/library/decoded-size safety bounds/ค่าGBรวม;ต่อไปinput formats/processing/reuse/visibility/ownership/LifeBook/feasibility.
- ผู้ใช้ขออย่าลืมcompact: จัดสรุปส่งต่อใน .scratch/product-docs/HANDOFF.md และชี้จากSTATUS ไม่มีเครื่องมือเรียกcompactionแชตโดยตรง ไม่อ้างว่าระบบcompactแล้ว. ขนาดรูปmain/วิดีโอตอบแล้ว ไม่ถามซ้ำ ยังclaimed.

- ล่าสุด Q1/Q2 yes: รูปเก็บไฟล์หลักฉบับปรับขนาดสำหรับเว็บ ไม่เก็บต้นฉบับความละเอียดเดิมซ้ำถาวร ไฟล์ในเครื่องไม่ถูกแก้ ดาวน์โหลดจากเว็บได้เฉพาะฉบับที่เก็บ. วิดีโอรับเฉพาะsize/formatที่ผ่าน ถ้าไม่ผ่านให้แจ้งส่งไฟล์รองรับหรือเล็กลง ยังไม่ทำauto large-video conversion. ตามADR-0032/media; QT-01–25/MED-01–04Planned ยังไม่รันจริงหรือผ่านfree-tier fit. ไม่ลบไฟล์จริงรอบนี้.
- รอ Q1 รูปฉบับเว็บขอบยาว≤2048px/รักษาสัดส่วนไม่ตัดขอบ/ไม่ขยายภาพเล็ก ไฟล์หลัก≤2MB; Q2 วิดีโอ≤100MBและ≤10นาทีต่อคลิปทั้งคู่ ไม่ผ่านให้ส่งไฟล์เล็กลง/รองรับ. ทั้งสองยังเป็นข้อเสนอ ไม่เลือกformat/library/MBinputภาพ/GBรวม;ต่อไปinput-decoding bounds/processing/reuse/visibility/LifeBook/feasibility.
- Photo-original policy/large-video handlingในProgressเก่าตอบแล้ว ไม่ถามซ้ำ. ยังclaimed Media/LifeBook/bytes/visibilityอื่นยังเปิด.

- ล่าสุด Q1/Q2 yes: พื้นที่ไฟล์เป็นกองกลางของแต่ละFamily สมาชิกใช้ร่วมกันไม่แบ่งGBรายคน จำนวนรายการยังนับรายUser/Family/ฟีเจอร์เดิม. SuperAdminกำหนดเพดานพื้นที่แต่ละFamilyภายใต้เพดานรวมระบบ FamilyOwnerดูแลการใช้และขอเพิ่มพื้นที่ได้ แต่ปรับGBเองไม่ได้เว้นมีSuperAdminด้วย. ไม่เพิ่มพื้นที่จริงจากการปรับจำนวนหรือซื้อบริการเสียเงินเอง. ตามADR-0030/quotas QT-01–22Planned ยังไม่รันจริง/ไม่ผ่านfree-tier fit.
- รอ Q1 รูปที่อัปโหลดให้เก็บฉบับปรับขนาดเหมาะกับเว็บเป็นไฟล์หลัก ไม่เก็บต้นฉบับความละเอียดเดิมซ้ำ ผู้ใช้ดาวน์โหลดฉบับเว็บได้และไฟล์ในเครื่องไม่ถูกแก้; Q2 รุ่นแรกวิดีโอที่เกินขนาด/รูปแบบที่กำหนดให้แจ้งส่งไฟล์ที่รองรับและเล็กลง ยังไม่เพิ่มระบบแปลงวิดีโอขนาดใหญ่อัตโนมัติ. ทั้งสองเป็นข้อเสนอ ยังไม่แทนนโยบายoriginalเดิม ไม่เลือกcodec/library/ค่าMB-GB; ต่อไปfile types/ค่าขนาด/processing/reuse/visibility/LifeBook/feasibility.
- Allocation/ผู้ปรับGBในProgressเก่าตอบแล้ว ไม่ถามซ้ำ. อ่านresearch04เดิมเป็นinputเรื่องoriginal/derived/processing ไม่ใช้ตัวเลขproviderที่ยังไม่verifyเป็นความจุที่เลือก.

- ล่าสุด Q1/Q2 yes: แยกเพดานขนาดไฟล์/พื้นที่รวมจากจำนวนรายการ เมื่อพื้นที่เก็บไฟล์เต็มบล็อกอัปโหลดไฟล์ใหม่ แต่ยังดู/ย้ายวัตถุ/แก้ข้อความ/ลบของเดิมตามสิทธิ์ได้. ผู้ดูแลมีหน้าดูพื้นที่ใช้จริง/คงเหลือ สมาชิกเห็นเหตุผลชัดว่าพื้นที่ไฟล์เต็มหรือจำนวนรายการเต็ม ไม่เพิ่มจำนวนผิดประเภท ไม่ซื้อหรืออัปเกรดเสียเงินเอง. ตามADR-0030/quotas; QT-01–19Planned ยังไม่รันจริง/ไม่ผ่านfree-tier fit.
- รอ Q1 พื้นที่ไฟล์เป็นกองกลางของแต่ละFamilyที่สมาชิกใช้ร่วมกัน ไม่แบ่งGBรายคน โดยจำนวนรายการยังนับรายUserเดิม; Q2 SuperAdminกำหนดเพดานพื้นที่แต่ละFamilyภายใต้เพดานรวมระบบ ส่วนFamilyOwnerดูแลการใช้งาน/ขอเพิ่มพื้นที่แต่ไม่เพิ่มGBเอง เว้นมีroleSuperAdminด้วย. ทั้งสองเป็นข้อเสนอ ไม่ได้เลือกตัวเลขMB/GBหรือบริการ; ต่อไปbytes/ไฟล์/ต้นฉบับ-ฉบับเว็บ/processing/reuse/visibility/LifeBook.
- พื้นที่เต็ม/หน้าดูยอดในProgressเก่าตอบแล้ว ไม่ถามซ้ำ ยังclaimedเพราะMedia/LifeBook/bytes/visibilityยังไม่ปิด.

- ล่าสุด: Time Capsule จำกัดสื่อ20รูป+2คลิป คลิปละไม่เกิน10นาทีต่อกล่อง ข้อความล้วนยังได้. ผู้ใช้ชี้แจงยืนยันหลังถามซ้ำว่า Boardไม่กำหนดเพดานจำนวนรูปหรือวัตถุภายใน จำกัดเฉพาะจำนวนบอร์ดที่Userสร้างค่าเริ่มต้น5ต่อFamily. ไม่รับข้อเสนอรูป20ต่อบอร์ด และไม่ใช้QA200objectsเป็นhardcap. ถามชัดเจนแล้วผู้ใช้เลือก “ใช่ — ไม่กำหนดจำนวนรูปหรือวัตถุภายในบอร์ด”. QT-01–16Planned ยังไม่รันจริง ไม่รับรองbytes/performance/free-tier fit.
- รอ Q1 ตั้งเพดานขนาดไฟล์และพื้นที่รวมแยกจากจำนวนวัตถุ เมื่อพื้นที่เต็มบล็อกอัปโหลดใหม่ แต่ยังดู/แก้ข้อความ/ย้ายวัตถุ/ลบของเดิมได้ตามสิทธิ์ ไม่ซื้อหรืออัปเกรดเสียเงินเอง; Q2 มีหน้าภาพรวมพื้นที่ใช้จริง/คงเหลือให้ผู้ดูแล และแสดงเหตุผลแก่สมาชิกว่าเต็มพื้นที่หรือเต็มจำนวนรายการ เพื่อไม่ร้องขอเพิ่มจำนวนผิดประเภท. ทั้งสองเป็นข้อเสนอเชิงพฤติกรรม ยังไม่เลือกค่าMB/GBหรือบริการ; ต่อไปfile handling/processing/reuse/visibility/LifeBook/งบ0.
- Board/Capsuleเพดานสื่อในProgressเก่าตอบแล้ว ไม่ถามซ้ำ. ยังclaimed เพราะMedia/LifeBook/bytes/visibilityยังไม่ปิด.

- ล่าสุด Q1/Q2 yes: ผู้ขอยกเลิกคำขอที่ยังรอได้ หลังยกเลิกหรือถูกปฏิเสธยื่นใหม่ได้ คำขอไม่หมดอายุเอง. ถ้าโควตาถูกปรับทางอื่นถึงหรือเกินเพดานที่ขอ ให้ปิดคำขอว่าได้รับโควตาแล้ว ไม่เพิ่มค่าอีกครั้ง ตรวจเพดาน/สถานะ/สิทธิ์ปัจจุบันก่อนดำเนินการ. ตามADR-0030/quotas; วงจรคำขอพื้นฐานครบ QT-01–14Planned ยังไม่รันจริง ไม่resolveทั้ง23เพราะMedia/LifeBook/bytes/visibilityยังเปิด.
- รอ Q1 Time Capsule ใช้เพดานสื่อเช่นเดียวกับ Memories คือ20รูป+2คลิปคลิปละ10นาทีต่อกล่อง; Q2 Boardหนึ่งแผ่นจำกัดวัตถุรูปภาพที่สมาชิกทุกคนแปะรวมกันไม่เกิน20รูป โดยข้อความ/โน้ต/แท็ก/สติ๊กเกอร์ยังใช้กฎเดิม. ทั้งสองเป็นข้อเสนอไม่ยกเพดานMemoriesมาเอง; ถัดไปbytes/ไฟล์/พื้นที่รวม/processing และMedia-LifeBook/visibilityตาม23.
- ยกเลิก/หมดอายุ/ปิดคำขอจากปรับตรงในProgressเก่าตอบแล้ว ไม่ถามซ้ำ ยังclaimed.

- ล่าสุด Q1/Q2 yes: คำขอระบุฟีเจอร์และเพดานรวมใหม่ที่ต้องการ เช่น5→10 ไม่ใช่ขอเพิ่มอีก10 เหตุผลไม่บังคับ มีคำขอรอพิจารณาได้หนึ่งรายการต่อ User/Family/ฟีเจอร์. ผู้ดูแลเลือกเพดานอนุมัติเองได้ เช่นขอ10ให้8 ใช้ต่อเนื่องจนปรับใหม่ ผู้ขอเห็นผลอนุมัติ/ปฏิเสธบนเว็บ ไม่ใช่ค่าใช้จ่ายหรือสิทธิ์ใช้ครั้งเดียว. ตาม ADR-0030/quotas; QT-01–11 Planned ยังไม่รันจริง.
- รอ Q1 ผู้ขอยกเลิกคำขอที่รอได้ และหลังยกเลิกหรือถูกปฏิเสธส่งใหม่ได้ คำขอไม่หมดอายุเอง; Q2 ถ้าผู้ดูแลเพิ่มโควตาด้วยวิธีอื่นถึงหรือเกินยอดที่ขอแล้ว ปิดคำขอว่าได้รับโควตาแล้ว ไม่เพิ่มซ้ำ โดยตรวจค่าปัจจุบันก่อนตัดสินใจ. ทั้งสองเป็นข้อเสนอ; ต่อไปคำขอ/roleเปลี่ยนพร้อมกัน และ bytes/พื้นที่รวม/Media-LifeBookตาม23.
- ข้อมูลคำขอ/ค่าที่ให้จริง/ใช้ต่อเนื่อง/ผลบนเว็บในProgressเก่าตอบแล้ว ไม่ถามซ้ำ; ยังclaimed Media/LifeBook/bytes/visibilityอื่นยังไม่ปิด.

- ล่าสุด Q1/Q2 yes: ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ เพดานสื่อ Memories20รูป+2คลิปคลิปละ10นาทีเหมือนกันทุกคนรวมผู้ดูแล ไม่เปลี่ยนจากการเพิ่มจำนวนรายการ. ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่ ยังแสดงจำนวนใช้จริง/เพดาน. อัปเดต ADR-0030/quotas และ QT-01–09 Planned ยังไม่รันจริง.
- รอ Q1 คำขอเพิ่มต้องเลือกฟีเจอร์และจำนวนเพดานใหม่ที่ต้องการ เช่น5→10 เหตุผลไม่บังคับ มีคำขอรอพิจารณาได้หนึ่งรายการต่อ User/Family/ฟีเจอร์เพื่อไม่ส่งซ้ำ; Q2 ผู้ดูแลเลือกเพดานใหม่เองได้ (ไม่จำเป็นต้องเท่าที่ขอ) ใช้ต่อเนื่องจนถูกปรับอีกครั้ง ผู้ขอเห็นผลอนุมัติ/ปฏิเสธบนเว็บ ไม่เก็บเงินและไม่เป็นสิทธิ์ใช้ครั้งเดียว. ทั้งสองเป็นข้อเสนอ; ถัดไปคำขอซ้ำ/เปลี่ยนสิทธิ์/ผลพร้อมกัน และ bytes/พื้นที่รวม/Media-Lifebook.
- ขอบเขตoverride/ลดค่าใน Progressเก่าตอบแล้ว ไม่ถามซ้ำ; ยังclaimed Media/LifeBook/bytes/visibilityอื่นยังไม่ปิด.

- ล่าสุด Q1/Q2/Q3 yes พร้อมคำชี้แจง: ผู้ใช้ยืนยันต่อ User ต่อ Family รวมแบบร่าง/รายการคงอยู่, Memoriesผสม20รูป+2คลิปคลิปละ10นาที. FOดูแลโควตาทุกคนในFamilyใหญ่รวมกลุ่มย่อย. คำชี้แจงล่าสุดแทนถังขยะสำหรับBoard/Memories/Capsule: ยืนยันแล้วลบถาวร กู้ผ่านเว็บไม่ได้ คืนโควตาจำนวนเมื่อลบสำเร็จ ไม่ลบoriginalที่ใช้ที่อื่น. ตาม ADR-0031/quotas. Q3นับถังขยะถูกคำสั่งลบถาวรแทนเฉพาะสามโมดูลนี้; ไม่รอpurge30วัน แบบร่างยังนับ. QT-01–07 Planned ไม่ใช่runtime/free-tier fit.
- รอ Q1 ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ก่อน เพดานสื่อ Memories20รูป+2คลิป/10นาทีเหมือนกันทุกคน; Q2 ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่. ยังเป็นข้อเสนอ; ต่อไปวงจรคำขอ/ขนาดไฟล์/พื้นที่รวม/Media-Lifebookตามขอบเขต23.
- scope/ผสมสื่อ/นับDraftตอบแล้ว ไม่ถามซ้ำ. ยัง claimed โดยMedia/Life Book/bytes/visibility/requestsอื่นยังเปิด ไม่เริ่มcode.

- Owner: Codex; 2026-12-21 รับงาน quota/storage ตามผู้ใช้แทรก ตรวจ dependencies 04/07/09/10 resolved แล้ว พัก 17 กลับ open; มี decision ticket นี้ claimed เรื่องเดียว. ยัง Phase 0.2 ไม่เริ่ม implementation/เลือกบริการ.
- ข้อกำหนดใหม่: 5 Board/5 Memories/5 Capsule ต่อคน, Memories รูปไม่เกิน 20/วิดีโอไม่เกิน 2/ยาวไม่เกิน 10 นาที; ผู้ดูแลต้องเปลี่ยนโควตาก่อนสร้างเกินเช่นเดียวกัน สมาชิกขอเพิ่มและ FO/SA เพิ่มรายบุคคลได้ ตาม ADR-0030/quotas.
- รอ Q1 ต่อผู้ใช้ต่อ Family หรือทั้งบัญชี (เสนอแยก Family); Q2 สื่อผสม (เสนอ 20 รูป+2 คลิป คลิปละ10นาที); Q3 สถานะนับ (เสนอรวม draft/archive/trash จน purge). ยังเป็นข้อเสนอ ไม่สรุปว่า bytes/ความจุฟรีพอ.
- งานเดิม Media/Life Book/reuse/consent/visibility/reference/limits ยังเปิด ไม่ถือว่าตอบครบจากการตั้ง quota. QT-01–04 Planned ยังไม่รันจริง.

<!-- เติมเมื่อ resolved -->

## Comments

- 2026-12-20 — Family Legacy ตัดออกตามคำสั่งผู้ใช้/ADR-0025. ไม่ต้องรองรับ Legacy references/source publication/recipe/ผู้ถ่ายทอด/หน้าคลังความรู้ในโมเดล Media/Life Book หรือ QA. ไม่ตัด Media/Memory/Memories/Board และไม่ย้ายสูตรอาหารไปโมดูลอื่นเอง; ข้อความ Legacy ในประวัติไม่ใช่ scope ปัจจุบัน.

- 2026-12-20 — รับ 15 resolved: [stories](../../../docs/stories.md) หนึ่งรูป/คลิปต่อฉาก reuse source/full-frame/full-clip/เสียงเดิม ไม่ทำ narration/เพลง/ซับ-transcript/Story crop-trim. Caption/transcript ถูกตัดเฉพาะ Story ไม่ลบข้อกำหนด Media/Legacy ทุกโมดูล. รับ upload/processing/poster/codec/duration/consent/audience/reference/Member placeholder/Life Book filtering และ limits ก่อน freeze API; ห้าม tag/reuse/published edition เพิ่มสิทธิ์ต้นทางเอง. ไม่มีผล playback tests หรือเลือก provider จาก spec นี้.

- 2026-12-20 — Input 15 ยืนยัน active Family members รวม Viewer สร้าง Story ของตนได้และผู้สร้าง/Family Owner ที่ดูได้เป็นผู้จัดการ. ออกแบบ Media upload/reuse ในบริบท Story ที่มีสิทธิ์โดยไม่ให้ Viewer แก้ Media Library ทั้งหมดหรือข้ามสิทธิ์ original; private/groups ของ Story และสื่อต้นทางยังตรวจแยก ไม่มี Owner bypass. Tag ไม่ให้ผู้ถูกแท็กเห็น/แก้เรื่องเพิ่ม และ Life Book รวมได้เฉพาะฉบับ/สถานะที่ผู้ชมเข้าถึง.

- 2026-12-20 — Input 15 ยืนยัน archive ให้ดู published จากคลังตามสิทธิ์ แต่ unpublish ซ่อนฉบับจากผู้ชมโดยคงร่าง/ข้อมูล/Media. การรวม Story ใน Life Book ต้องตรวจสถานะเผยแพร่/สิทธิ์ปัจจุบัน ไม่ดึงร่างหรือเรื่องถอนเผยแพร่กลับมาเพียงเพราะมี tag/reference. วิธีแสดง/กรอง archived ใน Life Book ยังต้องออกแบบใน 23; restore-as-draft ยังเป็นคำถามไม่ใช่ผลตัดสินแล้ว.

- 2026-12-20 — Input 15 ยืนยันเสียงเดิมวิดีโอ/เปิดปิดเสียง ไม่มีเพลง/นำเข้าเสียงเพิ่ม และภาพเต็มกรอบ/คลิปเต็ม ไม่มี crop/trim Story รุ่นแรก. รับ duration metadata/poster/processing/reference ที่ไม่แก้ original; ไม่ตัด crop ของ Board หรือ audio ของโมดูลอื่น. Publish readiness/fallback/consent validation ยังอยู่คำถามถัดไปของ 15 และ contract 19/QA 21 ยังต้องพิสูจน์.

- 2026-12-20 — Input 15 ล่าสุด: Story ตัดเสียงบรรยายเพิ่มออก แทน optional narration รอบก่อน; ไม่ออกแบบ narration upload/record/mix จาก baseline ให้ Story โดยอัตโนมัติ. เสียงเดิมของวิดีโอ/เพลง/crop/trim ยังรอคำตอบ ไม่ลบความสามารถ audio ของโมดูลอื่น. Playback ภาพ default 5 วินาทีปรับได้และ metadata ชื่อ/ปก/เรื่องย่อ/วันที่ยืนยันแล้ว ดู [stories](../../../docs/stories.md); MIME/codec/limits/processing และ caption/transcript/fallback ยังประสาน 15/19/21.

- 2026-12-20 — Input 15 ยัง claimed: Story เน้นรูปหลายรูปและวิดีโอ และ published edition คงเดิมระหว่างแก้ร่างตาม ADR-0021. รับพิจารณา Media references/consent/unavailable/processing ระหว่าง draft เทียบ published; ไม่ copy สื่อต้นฉบับหรือขยายผู้ชมอัตโนมัติเพียงเพื่อสร้างฉบับเผยแพร่. จำนวนสื่อต่อฉาก/เสียงและ lifecycle ยังอยู่ใน 15 ไม่ถือว่าถูกตอบครบจากคำว่า “หลายรูป”.

- 2026-12-19 — ปิด input ticket 13: Q1 แท็กอิงชื่อเล่น/รูปปัจจุบัน เปิด Life Book และ Member ถูกลบใช้ placeholder ยืนยันแล้ว. Q2 user yes มาพร้อม “รูปหมายถึง profile หรอ รูป profile เห็นทุกคนอยู่แล้ว”; อธิบายกลับว่าถามรูปแปะบอร์ด ไม่ใช่ profile. รับช่วงยืนยัน media reference matrix ด้วยตัวอย่างรูปเที่ยวที่ private/groups เทียบ Board ทั้ง Family ก่อน freeze; ไม่ใช้คำตอบนี้เปลี่ยนสิทธิ์ original/profile media ทั้งระบบโดยปริยาย. ยังไม่ claim/resolve ticket 23.

- 2026-12-19 — รับ input ความคืบหน้า ticket 13: [boards](../../../docs/boards.md)/[MBT-14/23/28](../../../docs/board-acceptance.md) ยืนยัน crop เฉพาะการวาง เก็บ original และไม่กระทบ reuse ที่อื่น; Board เห็นทั้ง Family. ต้องปิดต้นทาง Media ที่ private/groups เทียบ Board, consent/references/restore/tag fallback และ upload/gallery/camera/quotas โดยไม่ขยายสิทธิ์เอง. แท็กเปิด Life Book ตามสิทธิ์ PP-01; ค่าแสดงปัจจุบัน/เมื่อถูกลบเป็นคำถามท้าย ticket 13 ยังไม่ใช่คำตอบแทนโมดูลนี้. ไม่ claim/resolve หรือเลือกบริการจากงานส่งต่อนี้.

- 2026-12-19 — รับ input จาก ticket 12: [tree-layout](../../../docs/tree-layout.md) / ADR-0014–0016 ยืนยันสิทธิ์โปรไฟล์กับ portrait/card references และ PDF ผังสำหรับสมาชิก Family รวม Viewer. รับช่วง consent/reuse/visibility/reference lifecycle ของรูปที่ใช้ ไม่ขยายสิทธิ์ PDF เป็น ZIP/สื่อต้นฉบับหรือ private ของโมดูลอื่น และไม่เปลี่ยนสิทธิ์บท Life Book จากการเป็นผู้ช่วยโปรไฟล์.

### 2026-12-18 — ที่มา

แตกจากช่องว่างที่ระบุใน [แผนก่อน coding](../pre-code-plan.md) และ [open questions](../../../docs/open-questions.md) เพื่อไม่ให้ API/schema handoff ผ่านโดย Memory/Media/Life Book ยังไม่มีกฎครบ; ยังไม่ได้ claim หรือคุยตัดสินใจแทนผู้ใช้

### 2026-12-21 — ขอเพดานสร้างและสิทธิ์ขอเพิ่มรายบุคคล

ผู้ใช้ต้องการคนละ 5 บอร์ด/5 ความทรงจำ/5 Capsule; ความทรงจำรูป20 หรือวิดีโอ2 ความยาว10นาที และมีปุ่มขอเพิ่มให้ FO/SA ปรับรายบุคคล รวมผู้ดูแลปรับตนเองได้หลังชนเพดาน ไม่ bypass อัตโนมัติ. บันทึก ADR-0030/quotas พร้อมคำถาม scope/ผสมสื่อ/นับถังขยะที่ยังไม่ยืนยัน. ขอบเขตไฟล์เป็น bytes/รวม storage ยังต้องปิด ไม่รับรอง free-tier fit.

### 2026-12-21 — ยืนยันหน่วยนับ สื่อผสม และลบถาวรหลังยืนยัน

ผู้ใช้ตอบ Q1/Q2/Q3 yes และชี้แจง Family Owner คือตระกูลใหญ่, แบบร่างนับด้วย และหลังยืนยันลบ Board/Memories/Capsule ให้ลบเลยกู้ไม่ได้แทนถังขยะ30วัน. ผู้ใช้ยืนยันต่อ User ต่อ Family รวมแบบร่าง/รายการคงอยู่, Memoriesผสม20รูป+2คลิปคลิปละ10นาที. FOดูแลโควตาทุกคนในFamilyใหญ่รวมกลุ่มย่อย. คำชี้แจงล่าสุดแทนถังขยะสำหรับBoard/Memories/Capsule: ยืนยันแล้วลบถาวร กู้ผ่านเว็บไม่ได้ คืนโควตาจำนวนเมื่อลบสำเร็จ ไม่ลบoriginalที่ใช้ที่อื่น.

ไม่มีการลบข้อมูลจริงรอบนี้ แก้เอกสาร/แผนตรวจรับและข้อแทนที่เท่านั้น. รอ Q1 ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ก่อน เพดานสื่อ Memories20รูป+2คลิป/10นาทีเหมือนกันทุกคน; Q2 ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่. ยังเป็นข้อเสนอ; ต่อไปวงจรคำขอ/ขนาดไฟล์/พื้นที่รวม/Media-Lifebookตามขอบเขต23.

### 2026-12-21 — ยืนยันปรับเฉพาะจำนวนและลดเพดานไม่ลบของเดิม

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. ปรับโควตารายบุคคลเฉพาะจำนวน Board/Memories/Capsule แยกฟีเจอร์ เพดานสื่อ Memories20รูป+2คลิปคลิปละ10นาทีเหมือนกันทุกคนรวมผู้ดูแล ไม่เปลี่ยนจากการเพิ่มจำนวนรายการ. ลดโควตาต่ำกว่าที่มีแล้วไม่ลบของเดิม บล็อกสร้างเพิ่มจนยอดต่ำกว่าเพดานใหม่ ยังแสดงจำนวนใช้จริง/เพดาน.

รอ Q1 คำขอเพิ่มต้องเลือกฟีเจอร์และจำนวนเพดานใหม่ที่ต้องการ เช่น5→10 เหตุผลไม่บังคับ มีคำขอรอพิจารณาได้หนึ่งรายการต่อ User/Family/ฟีเจอร์เพื่อไม่ส่งซ้ำ; Q2 ผู้ดูแลเลือกเพดานใหม่เองได้ (ไม่จำเป็นต้องเท่าที่ขอ) ใช้ต่อเนื่องจนถูกปรับอีกครั้ง ผู้ขอเห็นผลอนุมัติ/ปฏิเสธบนเว็บ ไม่เก็บเงินและไม่เป็นสิทธิ์ใช้ครั้งเดียว. ทั้งสองเป็นข้อเสนอ; ถัดไปคำขอซ้ำ/เปลี่ยนสิทธิ์/ผลพร้อมกัน และ bytes/พื้นที่รวม/Media-Lifebook.

### 2026-12-21 — ยืนยันคำขอเพดานรวมใหม่และผลอนุมัติต่อเนื่อง

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. คำขอระบุฟีเจอร์และเพดานรวมใหม่ที่ต้องการ เช่น5→10 ไม่ใช่ขอเพิ่มอีก10 เหตุผลไม่บังคับ มีคำขอรอพิจารณาได้หนึ่งรายการต่อ User/Family/ฟีเจอร์. ผู้ดูแลเลือกเพดานอนุมัติเองได้ เช่นขอ10ให้8 ใช้ต่อเนื่องจนปรับใหม่ ผู้ขอเห็นผลอนุมัติ/ปฏิเสธบนเว็บ ไม่ใช่ค่าใช้จ่ายหรือสิทธิ์ใช้ครั้งเดียว.

รอ Q1 ผู้ขอยกเลิกคำขอที่รอได้ และหลังยกเลิกหรือถูกปฏิเสธส่งใหม่ได้ คำขอไม่หมดอายุเอง; Q2 ถ้าผู้ดูแลเพิ่มโควตาด้วยวิธีอื่นถึงหรือเกินยอดที่ขอแล้ว ปิดคำขอว่าได้รับโควตาแล้ว ไม่เพิ่มซ้ำ โดยตรวจค่าปัจจุบันก่อนตัดสินใจ. ทั้งสองเป็นข้อเสนอ; ต่อไปคำขอ/roleเปลี่ยนพร้อมกัน และ bytes/พื้นที่รวม/Media-LifeBookตาม23.

### 2026-12-21 — ยืนยันยกเลิกคำขอและได้รับโควตาทางอื่น

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. ผู้ขอยกเลิกคำขอที่ยังรอได้ หลังยกเลิกหรือถูกปฏิเสธยื่นใหม่ได้ คำขอไม่หมดอายุเอง. ถ้าโควตาถูกปรับทางอื่นถึงหรือเกินเพดานที่ขอ ให้ปิดคำขอว่าได้รับโควตาแล้ว ไม่เพิ่มค่าอีกครั้ง ตรวจเพดาน/สถานะ/สิทธิ์ปัจจุบันก่อนดำเนินการ.

รอ Q1 Time Capsule ใช้เพดานสื่อเช่นเดียวกับ Memories คือ20รูป+2คลิปคลิปละ10นาทีต่อกล่อง; Q2 Boardหนึ่งแผ่นจำกัดรูปไม่เกิน20รูป โดยข้อความ/โน้ต/แท็ก/สติ๊กเกอร์ยังใช้กฎเดิม. ทั้งสองเป็นข้อเสนอไม่ยกเพดานMemoriesมาเอง; ถัดไปbytes/ไฟล์/พื้นที่รวม/processing และMedia-LifeBook/visibilityตาม23.

### 2026-12-21 — ยืนยันCapsule20รูป+2คลิปและBoardไม่มีเพดานวัตถุ

ผู้ใช้Q1yes Q2yesแต่ชี้แจง “บอร์ด จำกัด แต่วัตถุภายในบอร์ดไม่ต้องจำกัด”. ถามแยกรูป20กับไม่จำกัดแล้วผู้ใช้ตอบ “ใช่ — ไม่กำหนดจำนวนรูปหรือวัตถุภายในบอร์ด”. Time Capsule จำกัดสื่อ20รูป+2คลิป คลิปละไม่เกิน10นาทีต่อกล่อง ข้อความล้วนยังได้. ผู้ใช้ชี้แจงยืนยันหลังถามซ้ำว่า Boardไม่กำหนดเพดานจำนวนรูปหรือวัตถุภายใน จำกัดเฉพาะจำนวนบอร์ดที่Userสร้างค่าเริ่มต้น5ต่อFamily. ไม่รับข้อเสนอรูป20ต่อบอร์ด และไม่ใช้QA200objectsเป็นhardcap.

รอ Q1 ตั้งเพดานขนาดไฟล์และพื้นที่รวมแยกจากจำนวนวัตถุ เมื่อพื้นที่เต็มบล็อกอัปโหลดใหม่ แต่ยังดู/แก้ข้อความ/ย้ายวัตถุ/ลบของเดิมได้ตามสิทธิ์ ไม่ซื้อหรืออัปเกรดเสียเงินเอง; Q2 มีหน้าภาพรวมพื้นที่ใช้จริง/คงเหลือให้ผู้ดูแล และแสดงเหตุผลแก่สมาชิกว่าเต็มพื้นที่หรือเต็มจำนวนรายการ เพื่อไม่ร้องขอเพิ่มจำนวนผิดประเภท. ทั้งสองเป็นข้อเสนอเชิงพฤติกรรม ยังไม่เลือกค่าMB/GBหรือบริการ; ต่อไปfile handling/processing/reuse/visibility/LifeBook/งบ0.

### 2026-12-21 — ยืนยันพฤติกรรมพื้นที่ไฟล์เต็มและหน้าดูยอด

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. แยกเพดานขนาดไฟล์/พื้นที่รวมจากจำนวนรายการ เมื่อพื้นที่เก็บไฟล์เต็มบล็อกอัปโหลดไฟล์ใหม่ แต่ยังดู/ย้ายวัตถุ/แก้ข้อความ/ลบของเดิมตามสิทธิ์ได้. ผู้ดูแลมีหน้าดูพื้นที่ใช้จริง/คงเหลือ สมาชิกเห็นเหตุผลชัดว่าพื้นที่ไฟล์เต็มหรือจำนวนรายการเต็ม ไม่เพิ่มจำนวนผิดประเภท ไม่ซื้อหรืออัปเกรดเสียเงินเอง.

รอ Q1 พื้นที่ไฟล์เป็นกองกลางของแต่ละFamilyที่สมาชิกใช้ร่วมกัน ไม่แบ่งGBรายคน โดยจำนวนรายการยังนับรายUserเดิม; Q2 SuperAdminกำหนดเพดานพื้นที่แต่ละFamilyภายใต้เพดานรวมระบบ ส่วนFamilyOwnerดูแลการใช้งาน/ขอเพิ่มพื้นที่แต่ไม่เพิ่มGBเอง เว้นมีroleSuperAdminด้วย. ทั้งสองเป็นข้อเสนอ ไม่ได้เลือกตัวเลขMB/GBหรือบริการ; ต่อไปbytes/ไฟล์/ต้นฉบับ-ฉบับเว็บ/processing/reuse/visibility/LifeBook.

### 2026-12-21 — ยืนยันFamily storage poolและSAปรับGB

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. พื้นที่ไฟล์เป็นกองกลางของแต่ละFamily สมาชิกใช้ร่วมกันไม่แบ่งGBรายคน จำนวนรายการยังนับรายUser/Family/ฟีเจอร์เดิม. SuperAdminกำหนดเพดานพื้นที่แต่ละFamilyภายใต้เพดานรวมระบบ FamilyOwnerดูแลการใช้และขอเพิ่มพื้นที่ได้ แต่ปรับGBเองไม่ได้เว้นมีSuperAdminด้วย. ไม่เพิ่มพื้นที่จริงจากการปรับจำนวนหรือซื้อบริการเสียเงินเอง.

รอ Q1 รูปที่อัปโหลดให้เก็บฉบับปรับขนาดเหมาะกับเว็บเป็นไฟล์หลัก ไม่เก็บต้นฉบับความละเอียดเดิมซ้ำ ผู้ใช้ดาวน์โหลดฉบับเว็บได้และไฟล์ในเครื่องไม่ถูกแก้; Q2 รุ่นแรกวิดีโอที่เกินขนาด/รูปแบบที่กำหนดให้แจ้งส่งไฟล์ที่รองรับและเล็กลง ยังไม่เพิ่มระบบแปลงวิดีโอขนาดใหญ่อัตโนมัติ. ทั้งสองเป็นข้อเสนอ ยังไม่แทนนโยบายoriginalเดิม ไม่เลือกcodec/library/ค่าMB-GB; ต่อไปfile types/ค่าขนาด/processing/reuse/visibility/LifeBook/feasibility.

### 2026-12-21 — ยืนยันรูปฉบับเว็บและวิดีโอผ่านเงื่อนไขก่อนรับ

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย”. รูปเก็บไฟล์หลักฉบับปรับขนาดสำหรับเว็บ ไม่เก็บต้นฉบับความละเอียดเดิมซ้ำถาวร ไฟล์ในเครื่องไม่ถูกแก้ ดาวน์โหลดจากเว็บได้เฉพาะฉบับที่เก็บ. วิดีโอรับเฉพาะsize/formatที่ผ่าน ถ้าไม่ผ่านให้แจ้งส่งไฟล์รองรับหรือเล็กลง ยังไม่ทำauto large-video conversion.

รอ Q1 รูปฉบับเว็บขอบยาว≤2048px/รักษาสัดส่วนไม่ตัดขอบ/ไม่ขยายภาพเล็ก ไฟล์หลัก≤2MB; Q2 วิดีโอ≤100MBและ≤10นาทีต่อคลิปทั้งคู่ ไม่ผ่านให้ส่งไฟล์เล็กลง/รองรับ. ทั้งสองยังเป็นข้อเสนอ ไม่เลือกformat/library/MBinputภาพ/GBรวม;ต่อไปinput-decoding bounds/processing/reuse/visibility/LifeBook/feasibility.

### 2026-12-21 — ยืนยัน2048px/2MBรูป และ100MB/10นาทีวิดีโอ พร้อมสรุปส่งต่อ

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย อย่าลืม compact”. รูปฉบับเว็บขอบยาวไม่เกิน2048px รักษาสัดส่วนไม่ตัดขอบ/ไม่ขยายภาพเล็ก ไฟล์หลักไม่เกิน2MB. วิดีโอไม่เกิน100MBต่อคลิปและไม่เกิน10นาที ต้องผ่านทั้งคู่ ไม่ผ่านให้แจ้งส่งไฟล์ที่เล็กลง/รองรับตามนโยบายไม่autoแปลงใหญ่เดิม.

รอ Q1 ภาพinputที่เลือกจากเครื่องรับไม่เกิน20MBก่อนปรับเป็นฉบับเว็บ2MB เกินให้แจ้งเลือกภาพเล็กลง; Q2 รุ่นแรกรับเฉพาะภาพนิ่ง ไม่รับภาพเคลื่อนไหวหรือไฟล์กล้องRAW และแจ้งเหตุแทนแปลง/ตัดframeเงียบ. ทั้งสองเป็นข้อเสนอ ไม่เลือกformat/library/decoded-size safety bounds/ค่าGBรวม;ต่อไปinput formats/processing/reuse/visibility/ownership/LifeBook/feasibility.

ทำสรุปHANDOFF/STATUSเพื่อรักษาบริบท ไม่เปลี่ยนphase/เลือกlibraryหรือprovider ไม่ลบ/แปลงไฟล์สื่อจริง.

### 2026-12-21 — รับภาพเข้า20MB/ภาพนิ่งเท่านั้น

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ต่อคำถามinputภาพ20MBและภาพนิ่งไม่รับanimation/camera RAW ยืนยันทั้งคู่. ค่ารับเข้าแยกจากไฟล์หลักเว็บ2MB รูปแบบรองรับจริง/decoded bounds/quality/GBรวม/libraryยังไม่เลือก. ผู้ใช้ถามภาพbackground command/branch OpenCode; ตรวจพบPython http.server5501และworktreeแยกเก่า อธิบายแล้ว ไม่ปิดprocessหรือลบworktree และไม่ส่งงานให้OpenCode.

### 2026-12-21 — คลังกรองสิทธิ์และreuseไม่ขยายผู้ชม

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ต่อคลังเฉพาะไฟล์ที่มีสิทธิ์และreuseไม่ขยายผู้ชม เช่น รูปกลุ่มย่อยแปะBoardทั้งFamilyไม่ได้. ยืนยันทั้งคู่ ADR-0033/media. ไม่ใช้คำตอบนี้ให้สิทธิ์แก้sourceหรือเพิ่มสิทธิ์Capsule/กลุ่มจากFO/SA และไม่กำหนดdefault audienceตอนuploadใหม่. ถัดไปคุยownership/metadata/การแทนรูปตามProgress.

### 2026-12-21 — ข้อมูลประกอบไฟล์และแทนรูปเฉพาะจุด

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ยืนยันผู้เพิ่มไฟล์+Family Ownerที่มีสิทธิ์เห็นแก้ข้อมูลประกอบ และแทนรูปBoard/Memoriesเฉพาะจุดไม่เปลี่ยนที่อื่น. ไม่ให้ผู้ใช้ซ้ำสิทธิ์แก้source/ขยายaudience/แก้Capsulebodyคนอื่นหรือข้ามกฎProfile. ถัดไปdefault upload audienceและplaceholderเมื่อถูกถอนสิทธิ์ตามProgress; ยังไม่เลือกlibrary/GB/implementation.

### 2026-12-21 — ผู้ชมตามพื้นที่ต้นทางและช่องแทนรูป

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ยืนยันไฟล์ใหม่ตามaudience/statusพื้นที่ต้นทาง (ร่างไม่เปิดให้ผู้ชม) และรูปถูกซ่อน/ถอนสิทธิ์ให้ช่องไม่สามารถแสดงรูปได้คงตำแหน่ง/ข้อความอื่น ไม่เผยthumbnailหรือรายละเอียด. ไม่ให้placeholderเปิดรายการที่ไม่มีสิทธิ์เห็นทั้งรายการ ไม่ลบreference/คืนพื้นที่เองและไม่ข้ามreadinessเดิม. ถัดไปProfile source/LifeBookตามProgress; ไม่เริ่มimplementation.

### 2026-12-21 — Profile sourceและ Life Bookอัตโนมัติ

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ยืนยันรูปProfileเลือกไฟล์อนุญาตทั้งFamilyหรือuploadใหม่สำหรับProfile ไม่ขยายสิทธิ์ไฟล์กลุ่มเอง; LifeBookหน้าประวัติรวมProfile+Memoriesที่แท็กMemberอัตโนมัติ กรองผู้ชมแต่ละต้นทาง ไม่จัดบทแยก. บันทึกADR-0034/spec/glossaryและsupersession current requirements ไม่เปลี่ยนbaseline. Nextเรียงวันที่/รวมคลังตามProgress ไม่เลือกlibraryหรือเริ่มcode.

### 2026-12-21 — ลำดับLife Bookและรวมรายการเก็บเข้าคลัง

ผู้ใช้ตอบ “Q1 yes,Q2 yes ทำเอกสารต่อได้เลย” ยืนยันEvent Dateล่าสุดก่อน ไม่เดาวัน/เดือนที่ไม่มี ไม่ทราบวันที่แยกท้ายหน้า; Memoriesเผยแพร่แล้วเก็บเข้าคลังยังแสดงตามสิทธิ์ ร่าง/unpublish/ลบไม่แสดงแก่ผู้ชมทั่วไป สถานะอ่านอย่างเดียวคลังคงเดิม. Nextสิทธิ์ถอดแท็กตนเป็นข้อเสนอใหม่ตามProgress ไม่ถือว่าได้คำตอบแล้ว. ไม่เริ่มcode/เลือกlibrary.

### 2026-12-21 — ผู้ถูกแท็กถอดแท็กตนเองได้

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อคำถามให้ผู้ถูกแท็กถอดแท็กตัวเองจากMemoriesที่เห็นและยังไม่อยู่คลัง แม้ไม่ได้สร้าง โดยแก้รูป/ข้อความ/แท็กคนอื่นไม่ได้. บันทึกข้อยกเว้นสิทธิ์เฉพาะในADR-0034และหมายเหตุADR-0022 ไม่ให้viewเพิ่ม/ข้ามคลัง/ผู้ช่วยโปรไฟล์รับสิทธิ์แทนเอง. Nextแท็กกลับหลังเจ้าตัวถอดตามProgress ยังไม่อนุมัติ; ไม่เริ่มcode.

### 2026-12-21 — ป้องกันแท็กกลับหลังเจ้าตัวถอด และคำอธิบายแท็ก

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย อธิบายเพิ่มเติมเรื่อง แท็กหน่อย” จากนั้นถาม “แล้วอันนี้หมายถึง แท็กอันไหน”. อธิบายว่าเป็นMember tagในMemoriesรายการเดิม เช่น เที่ยวเชียงใหม่แท็กน้องสาว เชื่อมLifeBook; ถอดไม่ลบรูป/ข้อความ ไม่ใช่Boardobjectและไม่ห้ามแท็กรายการอื่น. ผู้ใช้ตอบ “เข้าใจแล้ว yes ทำเอกสารต่อได้เลย” ยืนยันขอบเขตแล้ว บันทึกADR-0034/spec/member-tags. Nextflowยินยอมใหม่ยังเป็นข้อเสนอไม่ถือว่าyesรอบนี้อนุมัติปุ่ม/กลไกที่ยังไม่ได้ถาม.

### 2026-12-21 — เจ้าตัวกดอนุญาตแท็กกลับ

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อปุ่มเจ้าตัวอนุญาตในรายการเดิม แล้วผู้สร้าง/FOจึงเพิ่มแท็กใหม่ได้ ไม่เพิ่มแท็กกลับทันที/ผู้ดูแลกดแทนไม่ได้. ยืนยันflowนี้แล้ว ไม่ใช้yesนี้อนุมัติระบบแจ้งเตือน/ขออนุญาตแทน/กลไกAPI. Nextmedia metadataแก้พร้อมกันตามProgress ไม่เริ่มcode.

### 2026-12-21 — ข้อมูลประกอบรูปแก้พร้อมกัน

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อกรณีสองคนแก้ข้อมูลรูปเดียวกันเช่นชื่อ/วันที่: คนบันทึกหลังเห็นคำเตือนพร้อมlatest คงinputตนทบทวนก่อนบันทึกใหม่ ไม่ทับเงียบ. บันทึกADR-0033/media/สิทธิ์และMED-20–21Planned. ไม่ใช้คำตอบพฤติกรรมเลือกoptimistic protocol/libraryหรือให้force overwrite. NextทางอัปโหลดคลังตามProgressยังเป็นข้อเสนอ ไม่เริ่มcode.

### 2026-12-21 — เพิ่มไฟล์ใหม่ผ่านพื้นที่ต้นทางเท่านั้น

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อให้uploadผ่านBoard/Memories/Profile/Capsuleเพื่อกำหนดผู้ชมชัดเจน คลังใช้ของเดิมและจัดข้อมูล ไม่มีuploadลอยโดยตรงในรุ่นแรก. ยืนยันตามADR-0033/media; ไม่ให้สิทธิ์จัดsourceเท่ากับสิทธิ์uploadทุกmodule. Nextรูปซ้ำแจ้งใช้เดิม/ใหม่ตามProgressยังเป็นข้อเสนอ ไม่อนุมัติauto merge/detection algorithmหรือเริ่มcode.

### 2026-12-21 — พบรูปซ้ำให้ผู้ใช้เลือกใช้เดิมหรือเพิ่มใหม่

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อแจ้งรูปซ้ำที่มีสิทธิ์ใช้พร้อมใช้เดิม/อัปโหลดใหม่ ไม่รวมไฟล์เอง. อิงรายละเอียดคำถามก่อนหน้าที่ไม่เผยไฟล์ไม่มีสิทธิ์และตรวจtargetด้วย. บันทึกADR-0033/MED-24–26 ไม่รับรองจับรูปที่แก้/บีบอัดใหม่หรือเลือกdedupalgorithm. ถามจำนวนบัญชีทั้งหมด+จำนวนFamilyใหญ่เพื่อพื้นที่ฟรีระหว่างทำเอกสาร ยังไม่ตอบขณะบันทึกและไม่ใช้10concurrentแทนtotalusers. ไม่เริ่มcode.

### 2026-12-21 — จำนวนบัญชีและคนคาดใช้งานจริง

ผู้ใช้ตอบ “all user อาจจะมี 30 คน แต่คนที่เข้ามาใช้งานจริงๆ อาจจะมี 12 คน”. บันทึก30/12เป็นประมาณการ ไม่ตีความactive flag/12concurrent/คนในผังทั้งหมด และไม่เปลี่ยน10editorsบอร์ดเดียว. จำนวนFamilyยังไม่ได้ตอบ ถามเพิ่มแล้ว. กรอบคำนวณstorage-planning conditional12/30คนมีmembershipเดียวและใช้Memories/Capsulesเต็มquota+media caps ไม่ใช่forecast/คำตอบว่ามี1Family. Boardรูปไม่จำกัดต้องคิดเพิ่มพร้อมderived/backup/reuseจริง. ไม่เลือกprovider/library/GBหรือเริ่มcode.

### 2026-12-21 — ตระกูลใหญ่เดียวและกลุ่มย่อยประมาณ3กลุ่ม

ผู้ใช้ถามกลับเพราะคำว่าFamilyใหญ่ชวนสับสน และชี้แจงมีตระกูลใหญ่เดียว กลุ่มย่อยอาจ3. บันทึก1Familyกับอาจ3Family Groupsภายในพื้นที่เดียวกันตามศัพท์ปัจจุบัน ไม่ใช่เพิ่มFamilyใหม่3ครั้ง. แก้กรอบพื้นที่ให้จำนวนFamilyเป็นข้อมูลยืนยัน แต่การใช้quotaเต็ม/ขนาดไฟล์เต็มยังเป็นสมมติฐาน. ไม่hardcapกลุ่ม/ลบgrantFamilyเพิ่มเติม/แบ่งคนเท่ากันเอง. Nextประมาณปริมาณรูป/วิดีโอเริ่มต้น ไม่เลือกGB/provider/libraryหรือเริ่มcode.

### 2026-12-21 — จำนวนไฟล์unknownและทบทวนขอบเขตที่เหลือ

ผู้ใช้ตอบ “ยังไม่ทราบจำนวนรูปกับวิดีโอ ทำเอกสารต่อได้เลย”. บันทึกunknownและเดินreviewส่วนอื่น ไม่เพิ่มforecast/GBหรือถามย้ำตัวเลขเดียวกัน. Reviewลิงก์spec/ADRsและ9ประเด็นตั้งต้น แยกproduct gaps audience/สิทธิ์source/metadataจากcontract/QA; คงADR-0007retentionMedia/ProfileแยกจากADR-0031permanentcontainers ไม่เปิดถามลบทั้งสามโมดูลซ้ำ. ข้อเสนอไม่มีปุ่มปรับผู้ชมไฟล์จากคลังยังไม่ได้อนุมัติ ไม่เริ่มcode.

### 2026-12-21 — คลังไม่มีปุ่มเปลี่ยนผู้ชมไฟล์โดยตรง

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อคลังไม่มีปุ่มปรับผู้ชมรูปตรง ให้ปรับที่เนื้อหาต้นทางและตรวจsourceก่อนเผยแพร่. ยืนยันADR-0033/MED-27–28 คงflowMemoriesฉบับเผยแพร่ใหม่/BoardFamily/ProfileFamily/Capsuleguardsเดิม ไม่ให้metadataeditขยายไฟล์เอง. Reviewข้อเสนอเดิมปิดด้วยคำตอบแล้ว ถัดไปซ่อนsourceกระทบหลายreferencesเป็นข้อเสนอใหม่ยังไม่อนุมัติ. ไม่เริ่มcode.

### 2026-12-21 — ซ่อนsourceส่งผลทุกจุดที่ใช้ไฟล์เดียวกัน

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อให้uploader+FOที่เห็นไฟล์ซ่อนsourceหลังยืนยันทุกจุดจะเป็นplaceholder โดยไม่ลบถาวร; ลบรูปจากBoard/Memoriesเฉพาะจุดยังเฉพาะจุด. บันทึกADR-0033/MED-29–31 ไม่ให้สิทธิ์จัดวัตถุ=sourcehide/ไม่เปิดrefsหรือbodyที่ดูไม่ได้/ไม่คืนbytesหรือquotaจากhide. Nextแสดงกลับmanualhideกับconsentholdเป็นข้อเสนอใหม่ยังไม่อนุมัติ ไม่เริ่มcode.

### 2026-12-21 — แสดงsourceกลับและconsent hold

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อunhideทั่วไปโดยuploader/FOที่ยังมีสิทธิ์ได้ แต่ถ้าถอนconsent/คำขอซ่อนต้องตรวจ+ความยินยอมจำเป็นก่อน ไม่ให้ผู้ดูแลคืนเอง. บันทึกADR-0033/MED-32–34 แยกเหตุmanualhideจากhold ไม่ข้ามscope/time/statusหรือrestorepermanentcontainer. Nextไม่มีปุ่มลบsourceตรงในคลัง/cleanuporphanตามretentionยังเป็นข้อเสนอ ไม่เปลี่ยน30วันMediaเองหรือเริ่มcode.

### 2026-12-21 — ไม่มีปุ่มลบsourceโดยตรงในคลัง

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อคลังไม่มีปุ่มลบsourceตรง เอารูปออกตามจุดใช้งานแล้วระบบจัดการไฟล์ที่ไม่มีการใช้งานเหลือตามretention เพื่อไม่ลบไฟล์ที่ยังใช้ที่อื่น. ยืนยันADR-0033/MED-35–36 ไม่สร้างสิทธิ์ลบtargetจากownershipsource ไม่ตั้งเวลาcleanupหรือลดretentionเอง ไม่เปลี่ยนpermanentcontainerเป็นtrash. Nextวันที่ไฟล์แยกEvent DateMemoriesยังเป็นข้อเสนอ; ย่อnoticeMediaในrequirements/READMEไปลิงก์specแทนสำเนายาวโดยไม่ลบคำตอบที่ยืนยัน. ไม่เริ่มcode.

### 2026-12-21 — วันที่รูปแยกวันที่เหตุการณ์ของMemories

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อวันที่รูปในคลังแยกMemoriesEventDate แก้วันที่รูปไม่เปลี่ยนวันของความทรงจำหรือLifeBookอัตโนมัติ. ยืนยันADR-0033/MED-37–38/LB-20 แยกการreuseหลายเรื่องไม่syncdates และสิทธิ์source metadataไม่ให้target-edit. Nextชื่อรูป/วันที่/แท็กเป็นข้อมูลเสริมไม่บังคับยังเป็นข้อเสนอ ไม่เลือกsource date format/import/libraryหรือเริ่มcode.

### 2026-12-21 — ข้อมูลประกอบรูปเป็นoptional

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อชื่อรูป/วันที่รูป/แท็กในคลังเป็นข้อมูลเสริมไม่บังคับทุกภาพ เติมทีหลังตามสิทธิ์ ยังconsent/เงื่อนไขuploadเดิม. ยืนยันADR-0033/MED-39–40 ไม่ตัดrequiredProfile/Memories/Capsule/systemmetadataหรือเพิ่มสิทธิ์แก้sourceให้คนใช้ซ้ำ. ถามชนิดมือถือของครอบครัวระหว่างทำเอกสารเพื่อinputformats ยังรอคำตอบ ไม่เลือกlibrary/providerก่อนรอบที่กำหนดหรือเริ่มcode.

### 2026-12-21 — อุปกรณ์ทั้งiPhoneและAndroid

ผู้ใช้ตอบ “มีทั้ง iPhone และ Android”. บันทึกเป้าทดสอบflowupload/แสดงข้ามเครื่อง ไม่ใช่ยืนยันทุกformat/รุ่นเครื่องขั้นต่ำ. ตรวจApple/MDNสดหลังอ่านresearch04ที่resolvedแล้ว แยกfactsจากproposalHEIF/HEICและวิดีโอที่ยังไม่เลือก ไม่แก้research04/pricing/เลือกlibrary. พบcurrent requirements PP-01–02ยังมีบท/ปก/ทีละหน้า จึงแก้ตรงADR-0034LifeBookที่ผู้ใช้ยืนยันแล้ว ไม่ใช่เพิ่มscope. NextHEIFเป้าหมายตามProgressยังไม่ได้อนุมัติ ไม่setup/code.

### 2026-12-21 — ยืนยันเป้าหมายภาพนิ่งHEIF/HEICจากiPhone

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อเป้ารับHEIF/HEICจากiPhoneแปลงwebmainเองเพื่อญาติไม่แปลงก่อน ภายใต้ต้องตรวจความเป็นไปได้ฟรีก่อนรับรอง/เลือกเครื่องมือ. บันทึกเป็นproduct goalในADR-0032/MED-43–44 ไม่ใช่researchตัดสินแทนหรือdecoderทำงานแล้ว. Input20MB/main2048px2MB/ไม่rawซ้ำ/สิทธิ์เดิมคงอยู่ ไม่เพิ่มvideoHEVC conversion/motion/RAW/animation. NextJPEG/PNG/WebPภาพนิ่งรวมHEIFตามเป้าที่ตอบแล้วเป็นข้อเสนอinputlistยังไม่อนุมัติ ไม่setup/code.

### 2026-12-21 — รายการinputภาพนิ่งรุ่นแรก

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อJPEG/PNG/WebPและHEIF-HEIC ภาพชนิดอื่นแจ้งไม่รองรับ ไม่รับanimated/RAW. บันทึกADR-0032/MED-45–46 ตรวจชนิดจริง ไม่เอาextension/acceptแทนvalidation ไม่เลือกoutputformat/libraryจากinputlist. JPEG/JPGอ้างformatเดียวกัน ส่วนanimationในPNG/WebPไม่ผ่านกฎภาพนิ่ง. NextvideoMP4H264AAC/no unsupported conversionเป็นข้อเสนอ ต้องให้ผู้ใช้รับทราบข้อจำกัดไฟล์iPhoneบางชนิด ไม่อนุมัติจากรายการภาพนิ่ง. ไม่setup/code.

### 2026-12-21 — วิดีโอMP4/H264/AACรุ่นแรก

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อMP4/H264/AACเมื่อมีเสียง ชนิดอื่นแจ้งส่งไฟล์ที่รองรับไม่auto-convert หลังแจ้งบางคลิปiPhoneต้องแปลงก่อน. บันทึกADR-0032/MED-47–48 ยัง100MB/10นาที+target capsเดิม ไม่รับจากextension/ชื่อcodecอย่างเดียว ต้องทดสอบprofile/OS/playbackจริง. ไม่เพิ่มvideoHEVC transcodeหรือvideoบนBoard/Profile. NextmainภาพJPEGทั่วไป/PNGเมื่อรักษาalphaเป็นข้อเสนอoutputpolicyยังไม่อนุมัติ ไม่เลือกlibrary/providerหรือsetup/code.

### 2026-12-21 — ยืนยัน output และปิดรอบโมเดล Media/Life Book

ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ต่อJPEGสำหรับภาพทั่วไป/PNGเมื่อต้องคงความโปร่งใส เก็บmainหนึ่งรูปแบบต่อภาพและดาวน์โหลดฉบับที่เก็บ. บันทึกADR-0032/MED-49–50แล้ว ไม่เพิ่มraworiginalหรือเปลี่ยนinputlist. ตรวจ9ขอบเขตและส่งงานcontract/processing/cleanup/งบ/QAไป19/20/21ตามreview; ไม่ใช้unknownปริมาณไฟล์เป็น0หรือผลผ่านstorageฟรี. ประวัติProgressเก่าเป็นข้อเสนอในเวลานั้น ให้ใช้Answer/ADRsล่าสุด. กลับ17วัน/หน้าแรกODซึ่งยังไม่ตอบ.
