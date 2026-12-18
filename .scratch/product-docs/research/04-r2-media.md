# 04 — R2 และ media pipeline: หลักฐานและขอบเขตงบศูนย์

ตรวจ: **2026-12-18** จากเอกสารทางการสด; งานวิจัยเท่านั้น ไม่เลือก provider/library และไม่เริ่ม setup มีข้อจำกัดว่าไม่มี research skill ติดตั้งในรายการ session จึงทำตาม workflow ของ repo และตรวจ official docs โดยตรง

## ข้อสรุป

private object storage + direct upload + รูป derived ทำได้ทางเทคนิค แต่ **ยังรับรองค่าใช้จ่ายศูนย์และ pipeline วิดีโอทุกชนิดไม่ได้** R2 มี monthly free allowance บน subscription ที่คิดเงินส่วนเกิน; ไม่พบหลักฐาน hard cap ของ R2 ที่รับรองบิล 0 บาท ผู้ใช้ 10 คนแก้บอร์ดเดียวกันไม่ได้บอกปริมาณสื่อ/จำนวนการอ่าน จึงยังคำนวณ free-tier fit จริงไม่ได้ งานนี้ปิดคำถามวิจัย ไม่ปิด decision เรื่อง media limits/provider หรือ Phase 0 gate

## ข้อเท็จจริง: R2

- [ราคา R2](https://developers.cloudflare.com/r2/pricing/): Standard ฟรี 10 GB-month, Class A 1 ล้าน, Class B 10 ล้านต่อเดือน; egress ฟรี; Infrequent Access ไม่มี free tier และมี retrieval/minimum storage duration ค่า A $4.50/ล้าน, B $0.36/ล้าน; PUT/COPY/LIST เป็น A, GET/HEAD เป็น B, DELETE/abort multipart ฟรี ปัด usage ขึ้นตามหน่วยคิดเงิน
- หน้า pricing สดประกาศ Standard เดิม $0.015/GB-month; subscription ใหม่/สมัครใหม่ตั้งแต่ **2027-01-01** เป็น $0.0185 และของเดิมเปลี่ยน **2027-03-15** ตารางอาจแสดงราคาใหม่แล้ว ต้องใช้วันที่มีผล ไม่คัดราคาใน search snippet เก่า
- [เริ่มต้น R2](https://developers.cloudflare.com/r2/get-started/) ต้อง checkout subscription และคิดเงินรายเดือน; [หน้า product](https://www.cloudflare.com/products/r2/) กล่าวเริ่มฟรีโดยไม่ใช้บัตร แต่ไม่ได้อธิบาย enrollment/account eligibility หรือการหยุดส่วนเกินอย่างชัดเจน **สถานะการต้องใช้บัตรสำหรับบัญชีจริงยังไม่ยืนยัน** ห้ามเขียนว่าต้องใช้บัตรแน่นอนหรือไม่ต้องใช้บัตรแน่นอนจากการคาดเดา; ยังไม่ได้เปิดบัญชี/checkout
- [Workers spend management](https://developers.cloudflare.com/workers/platform/spend-management/) ระบุชัดว่า limit ครอบคลุม Workers requests/CPU และ **ไม่ครอบคลุม R2** อีกทั้ง reporting/block มี delay ไม่ใช่เพดานบิลเป๊ะ ไม่พบ official R2 hard spending cap จากหน้าที่ตรวจ ต้องยืนยันกับ account/support ก่อนใช้เป็นฐานรับประกันศูนย์บาท
- [Presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/): GET/PUT/HEAD/DELETE อายุ 1 วินาที–7 วัน; ใครมี URL ใช้งานได้จนหมดอายุ; sign ฝั่ง server โดยไม่เรียก R2 รองรับ S3 endpoint ไม่ใช่ custom domain; POST form upload ไม่รองรับ กำหนด Content-Type ตอน sign ได้แต่ไม่พิสูจน์เนื้อหาไฟล์
- [CORS](https://developers.cloudflare.com/r2/buckets/cors/): browser ต้องมี origin/method/header policy แม้ signature ถูกต้อง ให้ allow เฉพาะแอปและ header ที่ต้องใช้ (Content-Type/checksum) และ expose ETag ตามจำเป็น CORS ไม่แทน authorization
- [Limits](https://developers.cloudflare.com/r2/platform/limits/): single PUT สูงสุด 5 GiB, multipart ประมาณ 4.995 TiB, metadata 8,192 bytes; 15/30/100 MB จึงต่ำกว่า storage limit มาก แต่ยังเป็น **proposed product limits** และไม่แปลว่า runtime ประมวลผลไหว
- [S3 compatibility](https://developers.cloudflare.com/r2/api/s3/api/): bucket versioning APIs ยังไม่รองรับ; ไม่ถือว่า R2 มี S3 version history/undelete โดยอัตโนมัติ รองรับ checksum ตาม algorithm/type matrix (เช่น CRC64NVME full object, SHA256 composite) จึงต้องตรวจ SDK/header ที่ใช้จริง ห้ามถือ ETag เป็น SHA256 หรือ MD5 ของไฟล์ multipart เสมอ เก็บ application digest แยกได้; metadata ของผู้ส่งไม่ใช่ข้อมูลที่เชื่อถือได้
- [Lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/): กรอง prefix, expire และ abort incomplete multipart ได้; default multipart abort 7 วัน; การลบมักภายใน 24 ชม.หลัง expiration ไม่ใช่เวลาแน่นอน จึงไม่พอสำหรับรับประกัน failed upload cleanup ภายใน 24 ชม.ตาม ADR-0007 ต้องมี app cleanup job/reconcile และ lifecycle เป็นชั้นสำรอง

## รูปภาพ: ทางเลือกและข้อจำกัด

| ทางเลือก | หลักฐาน | ผลต่อแอป |
| --- | --- | --- |
| Sharp ใน Node.js function | [Sharp install](https://sharp.pixelplumbing.com/install/), [output](https://sharp.pixelplumbing.com/api-output/), [constructor](https://sharp.pixelplumbing.com/api-constructor/) | native package ต้องตรง OS/arch; resize 400/1200 และ re-encode ได้; output ปกติ strip metadata อย่าใช้ keepMetadata/withMetadata โดยไม่ตรวจ GPS; auto orientation ก่อนลบ EXIF; metadata read อย่างเดียวไม่ใช่ full decode |
| Vercel Hobby | [function limits](https://vercel.com/docs/functions/limitations), [Hobby](https://vercel.com/docs/plans/hobby) | request/response body 4.5 MB, bundle 250 MB, memory 2 GB; Fluid Compute max 300s; รุ่นเก่าที่ไม่มี Fluid มีข้อจำกัดต่างกัน ต้องตรวจ deployment จริง; ขนาด input ที่อัดมาไม่บอก RAM เมื่อ decode |
| Cloudflare Worker ทำภาพเอง | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) | Free 100k requests/day, CPU 10 ms/request, RAM 128 MB; ไม่ควรอ้างว่ารัน native Sharp/FFmpeg เดิมใน isolate ได้ การมี node compatibility ไม่เท่ากับ native subprocess |
| Images Free + binding | [ราคา Images](https://developers.cloudflare.com/images/pricing/), [binding](https://developers.cloudflare.com/images/optimization/binding/) | 5,000 unique transformations/month; เกินแล้ว transformation ใหม่ error 9422 ไม่คิดเงินใน Free; 2 ขนาด≈2 transforms/ภาพ/เดือน (ถ้าพารามิเตอร์คงที่); storage ใน Images ต้อง Paid; binding รับ bytes จาก private R2 ได้ ไม่จำเป็นต้องเปิด original public |

Sharp default pixel limit ประมาณ 268 ล้านยังสูงมากสำหรับงานนี้ ต้องกำหนด max width/height/pixels/channels/pages และ resource timeout จาก benchmark ไม่ปิด safety limit; ใช้ failOn สำหรับ truncated/invalid input พร้อม decode จนได้ output จริง ทดสอบ JPEG เสีย, EXIF GPS/orientation, decompression bomb, animation และ HEIC จากโทรศัพท์จริง ข้อมูล HEIF/HEIC ใน Sharp ขึ้นกับ libvips/libheif build ไม่รับรอง iPhone ทุกไฟล์จาก extension อย่างเดียว ยังไม่ตัดสินว่า 400/1200 หมายถึงขอบยาวหรือกรอบ crop และไม่ยืนยัน format allowlist แทน ticket media

สำหรับ Vercel ให้ส่ง binary browser → R2 โดยตรง; function รับเพียง upload ID แล้ว fetch private object ภายในเพื่อประมวลผล ผลลัพธ์เขียนกลับ R2 ไม่ตอบ binary 15 MB ผ่าน route การทำหลัง response ต้องมี durable job/status/retry ไม่ถือว่า fire-and-forget จะรันสำเร็จเสมอ Hobby ใช้กับ personal/noncommercial และชน quota อาจหยุดบริการ; ไม่อัปเกรดเอง

## เสียง/วิดีโอและ transcript

- [ffprobe](https://www.ffmpeg.org/ffprobe.html) อ่าน container, streams, codec, duration และแสดง JSON ได้; [FFmpeg](https://ffmpeg.org/ffmpeg.html) ทำ decode/poster/transcode ได้ แต่ metadata/probe สำเร็จไม่รับประกันไฟล์ทั้งชิ้นไม่เสีย ต้องแยก probing, representative/full decode ตามนโยบาย validation และ budget
- [MDN codec/container](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/codecs_parameter) และ [codec guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Video_codecs): MP4 เป็น container อาจเป็น HEVC/codec/profile ที่เครื่องเป้าหมายไม่รองรับ; MP4 H.264 + AAC เป็นฐาน compatibility กว้าง ส่วน WebM VP8/VP9/AV1 + Opus ต้องทดสอบ Safari/iOS รุ่นเป้าหมาย ไม่เปลี่ยน extension แล้วถือว่าแปลง codec แล้ว ใช้ canPlayType/capability เป็นตัวช่วยและทดสอบ playback จริงรวม seek/range/rotation/audio sync
- ไฟล์ 100 MB ไม่บอก duration/resolution/bitrate; 30 MB audio ก็เช่นกัน CPU/temporary disk/timeout และ quota เดือนต้อง benchmark ก่อนยืนยัน FFmpeg บน Vercel Node อาจ pack binary ได้แต่ไม่มี managed transcode ฟรีรวมมา ไม่รับรองว่าจะทัน 300s ทุกไฟล์; ชน bundle limit ได้ Worker Free ไม่ใช่ตัวแทน transcode server
- [Cloudflare Stream](https://developers.cloudflare.com/stream/pricing/) แบบเก็บ/stream วิดีโอซื้อ storage ขั้นละ $5/1,000 นาทีต่อเดือน และ delivery $1/1,000 นาที จึงไม่ผ่านงบเริ่ม 0 บาท อย่าสับสนกับ Media Transformations free allocation: เป็นผลิตภัณฑ์/metric อีกแบบที่ต้องตรวจ privacy/input limits และความพร้อมแยกต่างหาก
- [Mux pricing](https://www.mux.com/pricing) มี Free ไม่ต้องใช้บัตร เก็บได้ **10 on-demand assets**, 100k delivery minutes/month; signed URL security มีให้ แต่ความจุไม่พอรับรองคลังครอบครัวระยะยาว และ pricing overview ระบุ static renditions เป็น paid add-on จึงต้องยืนยัน feature จริงใน Free account ก่อนพึ่ง MP4 download/export ห้ามเปลี่ยนไป PAYG ที่มี monthly credit โดยถือว่าเป็น zero-cost plan; ยังไม่ตรวจ live account behavior เมื่อ delivery หมด และไม่อนุมาน auto-charge จาก free tier
- caption/transcript แบบกรอกเองเก็บ text ใน DB และ timed captions เป็น WebVTT พร้อม language/timing แยกจากไฟล์ original ได้ ไม่บังคับ speech API/AI; ต้อง inherit visibility และ purge/export scope ของ media การ auto-transcribe เป็นทางเลือกที่ยังไม่ยืนยัน (MVP ไม่มี AI API ตาม requirements) ไม่เพิ่มเพียงเพราะผู้ให้บริการแถมฟรี
- [Sharp](https://sharp.pixelplumbing.com/) Apache-2.0; native dependencies มี license ของตัวเอง [FFmpeg legal](https://www.ffmpeg.org/legal.html) LGPL-2.1-or-later โดย optional GPL parts ทำให้ build เป็น GPL (เช่น libx264) และ codec patent เป็นประเด็นแยกจาก license ฟรี ต้อง inventory exact binary/build ก่อนเลือก ไม่มีข้อเสนอซื้อ license/library

## ข้อเสนอ pipeline สำหรับพิจารณา (ยังไม่ใช่ decision)

1. authorize session + Family/visibility/role ก่อนสร้าง upload session, จอง bytes/quota แบบ atomic รองรับ 10 editors ไม่ให้แย่งพื้นที่จนเกินเพดาน; random key ที่ server กำหนดใน private quarantine อย่าให้ client เลือก path ของ ready original/derived
2. presign PUT อายุสั้น + CORS แคบ; client upload ตรง R2 แล้ว finalize ด้วย session ID ตรวจ actor/expiry/idempotency ฝั่ง server; filename/MIME/size จาก client เป็นเพียงคำกล่าวอ้าง
3. HEAD/check size/checksum จริง ตามด้วย bounded sniff/magic bytes + decoder/probe allowlist; ปฏิเสธ executable, SVG, HTML และชนิดไม่รองรับ ไม่เสิร์ฟไฟล์ quarantine; signature/content-type/checksum ไม่ใช่ antivirus ไม่กล่าวว่าไฟล์ปลอดไวรัสเพียงเพราะ decode ได้ หากต้องมี malware scanning ต้องกำหนด threat policy/runner แยกก่อน production
4. copy/promote เป็น immutable original key ใหม่แล้ว validate bytes นั้น ปิดช่อง PUT URL เดิมเขียนทับหลังตรวจ; สร้าง derived 400/1200/poster ที่ไม่มี GPS และ register version/hash/status แบบ idempotent; ready หลังสิ่งจำเป็นสำเร็จเท่านั้น ไม่ส่ง original พร้อม GPS เป็น fallback ของ thumbnail error
5. จัด pending/processing/ready/failed + retry/backoff/job lease/reconcile; cleanup quarantine/orphan/multipart ที่ล้มเหลวตาม ADR-0007 24 ชม. รวมกรณี finalize ไม่เคยเรียก; lifecycle ช่วยสำรอง ต้องไม่มี rule อายุสั้นกิน ready original
6. GET ทั้ง original/derived ต้อง authorize ใหม่แล้วออก signed link ≤5 นาทีตาม ADR-0006; URL เป็น bearer และ role revoke ไม่ทำให้ URL ที่ออกแล้วหมดอายุทันที ถ้าต้อง revoke ทุก read ให้ใช้ authenticated gateway; จำกัด cache ไม่ให้ private รั่วและรองรับ range/renew ระหว่างดูวิดีโอ ห้าม public bucket/r2.dev
7. purge หลัง soft-delete 30 วันตรวจ references/reuse แล้วลบทุก variant; ไม่ใช้ expire bucket ทั้งก้อนเพราะ capsule/retention/reference มีข้อยกเว้น Backup 30 วันและ export ZIP 7 วันก็กิน storage/operations ต้องนับรวม; ADR-0007 export signed link 7 วันขัด TTL ≤5 นาทีใน ADR-0006 ต้องมี decision ว่าลิงก์ 7 วันเป็น app download token ที่แลก short-lived URL หรืออย่างอื่น งานวิจัยไม่แก้ ADR เอง

## โมเดลงบและงานที่ยังต้องยืนยัน

สมมติเพื่อคำนวณเท่านั้น: 100 รูป ×15 MB + 10 เสียง ×30 MB + 20 วิดีโอ ×100 MB = 3.8 GB originals ก่อน derived/quarantine/export/backup; สี่ full snapshot รวม originals อีก 15.2 GB จึงเกิน 10 GB ถ้าอยู่บัญชี R2 เดียว แม้มีแค่ 10 คน ไม่ใช่การยืนยันว่าจะมีไฟล์จำนวนนี้ incremental backup ต้องมี recovery plan และไม่ใช่เหตุให้ลด retention เงียบ ๆ

- ต้องได้จำนวนสื่อ/เดือน, ความยาว/ความละเอียดวิดีโอ, ขนาดเก็บสะสม, views/range requests, quota ที่ยอมให้หยุด upload/read, งบ headroom สำหรับ backup/export และผู้ดูแล job; จำนวนคนแก้พร้อมกันอย่างเดียวไม่พอ
- R2 hard zero-bill cap/checkout card เป็นข้อเท็จจริงที่ยังไม่ยืนยันจากบัญชีจริง: hold การเลือก provider ภายใต้งบศูนย์ไว้; app quota/rate limit ลดความเสี่ยง แต่ไม่ใช่หลักฐานรับประกันบิลเพราะ URL reuse/retries/traffic นอก gateway และ reporting delay
- ต้องยืนยัน accepted formats/limits/duration, behavior เมื่อ codec ไม่รองรับ (ปฏิเสธ/แปลง/รอ processing), target device matrix, crop rule, transcript scope ใน decision tickets; ไม่ลด requirement 10 editors หรือเพิ่ม paid conversion เอง
- หลังเอกสารพร้อมเท่านั้นจึงคุย libraries/coding conventions ตาม AGENTS; implementation verification ภายหลังต้องทดสอบ corrupt/oversized/codec, signed expiry/revoke/IDOR, concurrent reservation/finalize, abandoned upload, reference-aware purge, GPS removal, runtime/quotas และ recovery ก่อนเปิดใช้งาน

ตรวจรอบนี้: เทียบ scope ticket กับหัวข้อทั้งหมดและ ADR-0006/0007; ไม่มี account signup, benchmark, deploy หรือ application tests ดังนั้นข้อเสนอทางเทคนิคยังต้องพิสูจน์ใน runtime จริง
