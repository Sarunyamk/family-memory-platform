# 23 — ไฟล์จาก iPhone และ Android: ข้อเท็จจริงเพื่อปิดข้อกำหนด

ตรวจเอกสารทางการ 2026-12-21 ภายใต้ [ticket23](../issues/23-memory-media-life-book.md). ผู้ใช้ยืนยันว่าครอบครัวมีทั้งiPhoneและAndroid. นี่เป็นข้อมูลประกอบ/แผนตรวจ ไม่ใช่accepted format list/library/providerหรือผลทดสอบอุปกรณ์.

## ขอบเขตเทียบงานเดิม

อ่าน [research04เดิม](04-r2-media.md) แล้ว ไม่ทำวิจัยR2/pricing/codec librariesซ้ำและไม่แก้ticket04ที่resolved. รายงานเดิมระบุaccepted formats/target devicesเป็นข้อค้าง; รอบนี้เติมข้อเท็จจริงด้านfile input/ชนิดสื่อจากofficial docsเท่านั้น. ตัวเลข/codec/pipelineในresearchเก่าไม่ใช่ข้อกำหนดล่าสุด ใช้ [media](../../../docs/media.md)/ADR-0032/0033.

## ข้อเท็จจริงที่ตรวจ

- AppleระบุiPhoneที่รองรับสามารถถ่ายภาพHEIFและวิดีโอHEVC; โหมดMost Compatibleใช้JPEG/H.264สำหรับสื่อใหม่. บางช่องทางแบ่งปันอาจแปลงรูปแบบ แต่เอกสารไม่ได้รับรองว่าเว็บfile pickerทุกเครื่องส่งJPEG/H.264เสมอ. จึงไม่ใช้การแปลงอัตโนมัติของOSเป็นเงื่อนไขที่รับประกันโดยไม่ทดสอบ [Apple Support](https://support.apple.com/en-us/116944).
- MDNอธิบายJPEG/PNG/WebPและรูปแบบภาพเคลื่อนไหว รวมAPNGที่ใช้นามสกุลPNGได้และWebPที่เป็นanimationได้. นามสกุลที่ดูเหมือนภาพทั่วไปจึงไม่แทนการตรวจภาพนิ่งตามข้อกำหนด. การรองรับแสดงผลบนเว็บก็ไม่พิสูจน์ว่าpipelineแอปdecode/validate/encodeได้ [MDN image formats](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types).
- ไฟล์วิดีโอมีcontainerกับcodecแยกกัน MP4มีcodecได้หลายแบบ; การเห็นนามสกุลMP4ไม่พอรับรองเล่นข้ามเครื่อง. MDNระบุMP4+H.264+AACเป็นชุดที่รองรับกว้าง แต่ต้องตรวจไฟล์/อุปกรณ์จริง และไม่ใช้คำแนะนำนี้เลือกตัวแปลงหรือรับรองlicense/costเอง [MDN containers](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Containers), [MDN video codecs](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Video_codecs).
- HTMLfile inputให้เลือกไฟล์จากเครื่องได้ แต่acceptเป็นตัวช่วยเลือก ไม่ใช่validation ต้องตรวจฝั่งรับด้วย. การยกเลิกpickerเป็นเส้นทางปกติที่ต้องรักษางานเดิม [MDN file input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file).

ไม่มีการดาวน์โหลด/แปลงไฟล์จริง สมัครบริการ หรือติดตั้งlibraryในรอบนี้. ไม่เพิ่มวิดีโอให้Board/รูปProfile และไม่เปลี่ยนกฎไม่รับanimated/RAWหรือวิดีโอใหญ่ไม่auto-transcode.

## แผนตรวจตั้งต้น — ยังไม่ผ่าน runtime

| ต้นทาง → ผู้ชม | สิ่งที่ต้องตรวจ |
| --- | --- |
| iPhone → iPhone และAndroid | เลือกรูปจากเครื่อง/ชนิดไฟล์ที่ได้จริง, orientation/สัดส่วน, processing/ready, previewและเปิดในBoard/Memories/Profile/Capsuleตามสิทธิ์ |
| Android → Android และiPhone | flowเดียวกัน รวมรูปจากกล้อง/ภาพหน้าจอ/ไฟล์เก่า โดยไม่เหมารวมว่าAndroidทุกรุ่นส่งformatเดียว |
| วิดีโอในMemories/Capsule | ตรวจcontainer+video/audio codecจริง, duration≤10นาที/size≤100MB, เล่นข้ามเครื่องและsilent/no audioเมื่อไม่มีเสียงตามไฟล์; ไม่รับเพียงextensionหรือเล่นได้บนเครื่องผู้ส่ง |
| error/cancel | ไม่รองรับ/เสีย/เกินค่า/แปลงล้มเหลวต้องมีเหตุและทางเลือกส่งใหม่ ไม่เผยraw fallback ไม่ทำหายรูปvalid/ข้อความเดิม |
| source/target permissions | ทุกขั้นยังตรวจscope/consent/สถานะ/เวลาCapsule ไม่มีpublic URLหรือข้ามสิทธิ์เพราะOSแปลงไฟล์ให้ |

SafariบนiPhoneและChromeบนAndroidเป็นคู่ทดสอบตั้งต้นที่เสนอให้QAวางแผน ไม่ใช่ผู้ใช้ยืนยันรุ่นเครื่อง/OS/browser หรือรับรองครอบคลุมทุกเครื่อง. เก็บmatrixจริงเมื่อQAทำงาน ไม่ถามผู้สูงอายุเลือกcodec/library.

## เป้าหมายที่ผู้ใช้ยืนยันเพิ่มเติม — ยังไม่ใช่ผลพิสูจน์

หลังอ่านข้อเท็จจริงและคำถามเสนอเป้าหมาย ผู้ใช้ตอบ “yes ทำเอกสารต่อได้เลย” ยืนยันเป้ารับภาพนิ่งHEIF/HEICและแปลงเป็นwebmainทั้งสองฝั่ง ภายใต้input20MB/main2048px2MB/ไม่เก็บrawซ้ำ. การอนุมัติเก็บใน [ADR-0032](../../../docs/adr/0032-web-image-primary-and-video-admission.md)/media ไม่ใช่ข้อสรุปจากresearchหรือผลพิสูจน์ฟรี. ต้องตรวจdecoder/resources/qualityโดยไม่เลือกlibraryก่อนรอบที่ตกลง. ไม่รวมLive Photo motion/RAW/animationหรือvideo HEVC conversionจากข้อเสนอนี้.

หากยังทำเป้าหมายนี้ไม่ได้ในงบ/ทรัพยากร ต้องนำข้อจำกัดมาให้ผู้ใช้ตัดสินใจก่อนลดscopeหรือบอกว่ารองรับแล้ว. รายการinputภาพนิ่งJPEG/JPG/PNG/WebP/HEIF-HEICผู้ใช้ยืนยันเพิ่มเติมในADR-0032/mediaแล้ว วิดีโอMP4/H264/AACเมื่อมีเสียงหรือไม่มีเสียงผู้ใช้ยืนยันเพิ่มเติมในADR-0032/mediaแล้ว ชนิดอื่นแจ้งส่งไฟล์ที่ผ่านไม่auto-convert; outputรูป/ขั้นต่ำอุปกรณ์จริงยังต้องปิด ไม่ใช่ผลจากการมีiPhone/Androidเพียงอย่างเดียว. แยกคำตอบผู้ใช้ออกจากข้อเท็จจริงMDNและผลทดสอบที่ยังไม่มี.
