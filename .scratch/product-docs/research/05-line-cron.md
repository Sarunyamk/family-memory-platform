# 05 — LINE Messaging API และงานตามเวลา ภายใต้งบ 0 บาท

ตรวจแหล่งทางการวันที่ **2026-12-18**; เป็นผล research ไม่ใช่การเลือก provider/library หรืออนุมัติ implementation อ่านร่วมกับ requirements และ ADR-0006/0007 (สิทธิ์ตาม Family/visibility และ LINE delivery log 90 วัน) ยังไม่ได้สร้าง OA หรือทดลองด้วยบัญชีจริง

## ผลที่มีผลต่อความเป็นไปได้

- LINE OA แผนไทยฟรี **300 ข้อความต่อเดือน**; ห้ามใช้ตัวอย่างญี่ปุ่น 200 เป็นราคาไทย ตัวเลข 10 คนพร้อมกันไม่ใช่จำนวนผู้รับ LINE ทั้งหมด จึงยังพิสูจน์ว่าเพียงพอไม่ได้
- ตัวอย่างคำนวณ: 10 ผู้รับ × 1 digest/วัน × 31 วัน = **310** เกินฟรี แม้ 30 วัน = 300 ก็ไม่เหลือโควตาสำหรับแจ้งเตือนอื่น การรวมหลายรายการเป็นหนึ่ง request ต่อคนช่วยได้ แต่ multicast ไม่ทำให้จำนวนผู้รับเหลือหนึ่ง
- Legacy Vercel Cron บน Hobby ยังรันได้ไม่ถี่กว่าวันละครั้งและอาจคลาดภายในชั่วโมง แต่ **Vercel Schedules public beta** เป็นของใหม่ที่ต้องแยกกัน: Hobby ทุก 15 นาทีได้ มี jitter 15 นาทีและเพดาน 5,000 runs/รอบ จึงห้ามสรุปรวมว่า Vercel ฟรีทำได้แค่วันละครั้ง หรือรับรองว่าตรงนาที
- งานครบกำหนด/สิทธิ์ Capsule ต้องตัดสินจากเวลาและข้อมูลฝั่ง server เสมอ งาน cron เป็นตัวกระตุ้น ไม่ใช่หลักฐานว่าเปิดอ่านได้แล้วหรือส่งสำเร็จ

## 1. OA ราคาและรูปแบบการส่ง

[หน้า LINE for Business ประเทศไทย](https://lineforbusiness.com/th/service/line-oa-features) แสดง Free 0 บาท/300, Basic 1,280 บาท/15,000 และ Pro 1,780 บาท/35,000 ต่อเดือน; แผนฟรีไม่มีข้อความเพิ่มเติม ส่วน paid ไม่อยู่ในงบที่อนุญาต ตัวเลขนี้เป็น snapshot ต้องตรวจใน OA Manager อีกครั้งก่อนเปิดใช้ ไม่ซื้อแพ็กเกจ/Chat add-on เพื่อทดลอง

[Messaging API pricing](https://developers.line.biz/en/docs/messaging-api/pricing/) ระบุว่านับตามผู้รับ ไม่ใช่จำนวน message objects ใน request; push/multicast/broadcast/narrowcast นับโควตา ส่วน reply ไม่นับ เมื่อเต็มจะส่งไม่ผ่านและตรวจเพดาน/ใช้จริงได้ด้วย quota และ quota/consumption endpoints ไม่ควรประมาณจาก log ของแอปอย่างเดียวเพราะ OA อาจมีการส่งจากเครื่องมืออื่น

[Send messages](https://developers.line.biz/en/docs/messaging-api/sending-messages/) รองรับ text, template, Flex และสื่อ โดย reply ตอบ event จากผู้ใช้ ส่วน push เริ่มส่งเองได้; broadcast ส่งถึงเพื่อน OA ทั้งหมดจึงไม่เหมาะกับการกรอง Family/private เป็นรายคน ไม่พบกฎ API บังคับ quiet hours จากหน้าดังกล่าว: เวลาส่ง/เวลางดรบกวนยังเป็นนโยบายผลิตภัณฑ์ ไม่ใช่สิทธิ์ให้ส่งได้ทุกเวลาโดยไม่ opt-in

[Messaging API reference](https://developers.line.biz/en/reference/messaging-api/) ระบุ reply token ใช้ครั้งเดียว ควรใช้ทันทีภายในประมาณหนึ่งนาที (นอกช่วงไม่รับประกัน) จึงใช้เก็บไว้ส่ง digest วันถัดไปไม่ได้; reply/push ได้สูงสุด 5 objects/request และ rate limit ของสอง endpoint นี้ 2,000 requests/วินาที อื่นต้องดูแยก endpoint ไม่ใช่อัตราเดียวทั้ง API; 429 อาจเป็น rate หรือ quota ต้องแยกสาเหตุก่อน retry; HTTP 200 ของ push ไม่ยืนยันว่าอ่านหรือรับถึงเครื่อง (เช่น block OA) สถิติ delivery เป็นผลรวม ไม่ใช่ใบรับรองอ่านราย User

## 2. ผูกบัญชีและ webhook

[User account linking](https://developers.line.biz/en/docs/messaging-api/linking-accounts/) มี flow ที่ไม่ต้องใช้ LINE Login/LIFF: ผู้ใช้เป็นเพื่อน OA → server ออก link token → เข้าเว็บ login บัญชีแอป → สร้าง nonce ผูกกับบัญชี → ตรวจ account-link webhook ก่อนบันทึก mapping ห้ามรับ userId จากช่องกรอก/ชื่อแสดงผลแล้วถือเป็นเจ้าของบัญชี token มีอายุสั้น/ใช้ครั้งเดียวตาม reference จึงต้องรับมือหมดอายุและการผูกซ้ำ

ถ้าอนาคตเลือก LINE Login/LIFF ให้ส่ง raw ID/access token ไปตรวจที่ server กับ channel ที่คาดไว้ ห้ามเชื่อผล getProfile/getDecodedIDToken จาก client ตาม [คำแนะนำ LINE](https://developers.line.biz/en/tips/2026/08/13/send-token-to-server/) และ user ID ข้าม channel ตรงกันเมื่ออยู่ provider เดียวกันตาม [FAQ](https://developers.line.biz/en/faq) การยืนยัน LINE identity ไม่เท่ากับให้ Family membership หรือ opt-in แจ้งเตือนโดยอัตโนมัติ

[Verify webhook signature](https://developers.line.biz/en/docs/messaging-api/verify-webhook-signature/): ตรวจ x-line-signature โดย HMAC-SHA256 ด้วย channel secret บน raw request body แล้วเทียบค่า Base64 ก่อนประมวลผล ห้าม parse/serialize เปลี่ยน body ก่อนตรวจ; ใช้การเทียบค่าที่ไม่รั่วเวลา เก็บ secret ฝั่ง server; LINE ไม่เผยแพร่ IP ต้นทางจึงใช้ IP allowlist แทน signature ไม่ได้

[Receive messages](https://developers.line.biz/en/docs/messaging-api/receiving-messages/) แนะนำทำงาน asynchronously; webhook redelivery ปิดโดยค่าเริ่มต้น เปิดได้เมื่อ endpoint ไม่ตอบ 2xx แต่ไม่รับประกันส่งถึง จำนวนครั้ง/ช่วง retry ไม่เปิดเผย event อาจซ้ำและสลับลำดับ ให้ deduplicate ด้วย webhookEventId และใช้ timestamp/สถานะปัจจุบัน ตรวจ follow/unfollow และรับ accountLink อย่าง idempotent; ตอบรับหลังเก็บงานที่จำเป็นอย่างทนทานแล้ว ไม่ตอบ 200 แล้วทิ้งงานไว้ใน memory อย่างเดียว

## 3. Retry, logs และความเป็นส่วนตัว

[Retry failed API requests](https://developers.line.biz/en/docs/messaging-api/retrying-api-request/) ใช้ X-Line-Retry-Key UUID ตั้งแต่ request แรกสำหรับ push/multicast/narrowcast/broadcast เท่านั้น ไม่ใช่ reply; retry timeout/5xx ด้วย backoff และ key เดิม 409 หมายถึงเคยรับ request แล้ว ไม่ใช่ต้องสร้าง key ใหม่ ส่งสำเร็จรับเข้าระบบไม่รับรองการส่งถึงจริง และ [reference](https://developers.line.biz/en/reference/messaging-api/) ระบุ key เก็บ 24 ชั่วโมง จึงต้องมี dedupe ถาวรในแอปสำหรับงานเก่า มิฉะนั้น retry หลัง 24 ชั่วโมงอาจส่งซ้ำ

ข้อเสนอที่ยังไม่ใช่ decision: เก็บ outbox/job สถานะ pending/accepted/failed/skipped พร้อม key เช่น User + Family + event/digest date + channel, attempt count, nextAttemptAt, request ID, HTTP/error code, เวลาจริงและเวลาที่ตั้งไว้; จำกัด attempts/อายุ และตรวจ quota/opt-out/membership/visibility ใหม่ก่อนส่งทุกครั้ง แยก accepted ออกจาก delivered/read อย่างชัดเจน

ADR-0007 กำหนด delivery log 90 วัน ต้องเก็บเองตาม quota DB ที่จะเลือก ไม่พึ่ง runtime logs เป็นคลังหลัก; ไม่เก็บ channel secret, access token, reply token, link token, raw webhook, เนื้อหาความทรงจำหรือ full LINE userId ลง console โดยไม่จำเป็น ลดข้อมูลและจำกัดคนอ่าน log ตามสิทธิ์ปฏิบัติการ

ข้อเสนอ privacy สำหรับการคุย ticket On This Day: ส่งข้อความกลางและลิงก์กลับแอปที่ต้อง login/ตรวจ visibility ใหม่ หลีกเลี่ยงภาพ ชื่อเรื่อง private หรือ signed media URL ใน Flex/template เพราะข้อมูลที่ส่งออก LINE อาจอยู่ใน notification preview/forward ต่อและเรียกคืนไม่ได้ ไม่ส่งรูป private ผ่าน public URL เพื่อให้ LINE fetch; ปิดแจ้งเตือนและ unlink ต้องยกเลิกงานค้างได้ การบล็อก OA ไม่ใช่หลักฐานถอน consent ของเนื้อหาในแอป

## 4. Vercel: แยก legacy Cron ออกจาก Schedules beta

| ประเด็น | Legacy Cron บน Hobby | Schedules beta บน Hobby |
| --- | --- | --- |
| ความถี่ | ไม่เกินวันละครั้งต่อ cron; deploy expression ถี่กว่านี้ไม่ผ่าน | ทุก 15 นาทีได้ |
| เวลา | UTC เท่านั้น; ภายในชั่วโมง เช่น 01:00–01:59 | IANA timezone; jitter คงที่ 15 นาที |
| จำนวน | 100 jobs/project | 1,000 schedules/team; static ≤100/deployment |
| เพดานรอบใช้งาน | ใช้ Function resources | 5,000 scheduled+manual runs/รอบ และสร้าง dynamic ≤500/รอบ |
| environment | production | preview/custom ได้ แต่ static ใหม่เริ่ม inactive นอก production |

แหล่ง: [Cron usage/pricing](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [ประกาศ 100 jobs](https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan), [Schedules overview](https://vercel.com/docs/schedules), [Schedules limits](https://vercel.com/docs/schedules/limits) ข้อมูลเดิม “Hobby 2 jobs” ล้าสมัย ไม่สร้างหลาย daily jobs เพื่อเลี่ยงข้อจำกัดความถี่

[Schedules concepts](https://vercel.com/docs/schedules/concepts) เตือนว่า runs อาจช้า/ซ้ำ/ซ้อน; occurrence อาจหมดอายุแล้วถูกข้าม และ path/function target **ไม่ retry** เมื่อ handler error/timeout; queue target มี retry แต่ต้องวิจัยค่าใช้จ่าย/ทรัพยากร queue แยกก่อนเสนอใช้ สำหรับหนึ่ง poll ทุก 15 นาที 31 วัน = 2,976 runs ยังไม่เกิน 5,000 แต่หลาย schedules + manual + environments แชร์เพดาน และเมื่อเกินจะ skip จนรอบใหม่ ตัวเลขนี้ไม่รับรองความจุ compute/DB

[Managing Cron Jobs](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs) ระบุ legacy ไม่ retry, ใช้ View Logs ตรวจผล, ควรป้องกัน overlap/duplicate; endpoint ต้องตรวจ Authorization: Bearer CRON_SECRET และปฏิเสธเมื่อ secret ไม่มี/ผิด ไม่เชื่อ User-Agent หรือ URL ลับอย่างเดียว; การ rotate secret ต้อง deploy ใหม่และตรวจ invocation แรก หลีกเลี่ยง caching route นี้

[Function limits](https://vercel.com/docs/functions/limitations): cron อยู่ภายใต้ Function duration; Hobby แบบ Fluid compute default/max 300 วินาที ส่วนโครงการเก่าไม่เปิด Fluid อาจ default 10/max 60 วินาที จึงต้องตรวจ runtime/config จริงและแบ่งงานเป็น batch มี checkpoint [Hobby plan](https://vercel.com/docs/plans/hobby) ฟรีสำหรับ personal/non-commercial และเกิน resource อาจต้องรอ reset ไม่ใช่ unlimited/SLA สำหรับครอบครัวล้วนมีแนวโน้มเข้าข่าย แต่ต้องตรวจเงื่อนไขก่อน deploy

Schedules เปิด [public beta 2026-11-05](https://vercel.com/changelog/vercel-schedules-is-now-in-public-beta); limits อาจเปลี่ยนและ target ใช้ Function/Queue resources ไม่ถือว่า beta จะฟรีและเหมือนเดิมตลอดไป ยังไม่เลือกใช้แทน baseline โดยอัตโนมัติ

## 5. ทางเลือกงบศูนย์และการทดสอบภายหลัง

- ลดจำนวนส่งด้วย digest/เฉพาะวันที่มีรายการ/ผู้ใช้กดขอแล้ว reply หรือดูในแอป: ไม่เพิ่มบริการ แต่เปลี่ยนพฤติกรรมแจ้งเตือน ต้องให้ผู้ใช้ตัดสิน; reply ไม่ใช่ทางแทน scheduled push ที่ทำงานเอง
- Cloudflare Workers Free + Cron Trigger เป็นตัวเลือกวิจัยต่อ: [pricing](https://developers.cloudflare.com/workers/platform/pricing/) ให้ 100,000 requests/วัน, CPU 10ms/invocation; [Cron docs](https://developers.cloudflare.com/workers/configuration/cron-triggers/) ใช้ scheduled handler/UTC และเก็บประวัติ 100 ครั้งล่าสุด ข้อจำกัด CPU ทำให้เหมาะกับตัวกระตุ้นเบา ไม่ใช่รับรองว่างาน media/backup หนักจะทำได้ ต้องตรวจ DB/network quota และทดลองก่อนเลือก
- ผู้ดูแลกดรันงานค้างหรือใช้เครื่องที่มีอยู่ตั้งเวลาได้โดยไม่ซื้อบริการ แต่เมื่อเครื่องปิด/เน็ตล่มจะไม่ทำงาน ไม่มี SLA และต้องดูแล secret/patch/backup เอง ไม่ใช่ zero-operations

แผนทดสอบเมื่อผ่าน Phase 0 (ยังไม่ลงมือ): ใช้ OA/channel ทดสอบแยก secret และผู้รับ allowlist; webhook HTTPS dev endpoint/tunnel ที่ไม่เผยข้อมูลจริง; ใช้ Verify webhook URL และ fixture body/signature ที่ถูก/ผิด/body ถูกแก้, events ว่าง/ซ้ำ/สลับลำดับ, block/unlink/หมดสิทธิ์ระหว่างรอส่ง; ทดสอบ reply หมดอายุ, quota เต็ม, 429/5xx/timeout/409 และ retry ข้าม 24 ชั่วโมงด้วย mock ไม่ยิง load test ใส่ LINE จริง

Legacy cron local เรียก handler เองเพราะ dev server ไม่จำลอง production scheduler ตาม manage docs; ใช้ clock ที่ควบคุมได้จำลอง Asia/Bangkok/UTC, missed day, ซ้ำ/ซ้อน, timeout, partial batch, deploy และ secret rotation; staging ต้องไม่ส่งเข้าครอบครัวจริง การทดสอบระบบจำลองไม่พิสูจน์ delivery SLA

## 6. สิ่งที่ยังต้องให้ผู้ใช้ตัดสิน/ตรวจบัญชีจริง

1. จำนวน opt-in ทั้งหมดและความถี่ของทุกชนิดแจ้งเตือนต่อเดือน; ใช้ OA ร่วมกันหรือแยกใครดูแล และใครถือ credentials (ยังไม่เลือกโครงสร้าง)
2. เมื่อ quota ใกล้หมด/เต็ม ให้เลื่อน ข้าม ลดความถี่ หรือดูในแอป; งบ 0 ยืนยันแล้วจึงไม่เสนออัปเกรดเป็นค่าเริ่มต้น
3. เวลาเป้าหมาย/quiet hours, ยอมช้าได้เท่าใด, ส่งย้อนหลังได้กี่วัน และข้อความเป็นกลางหรือมี preview อะไรที่ยินยอมให้ส่ง LINE
4. opt-in/unlink หลาย Family มีผลอย่างไร และ event ประเภทใดใช้โควตาก่อนกัน; ผูกกับการคุยบัญชีและ On This Day/Capsule ภายหลัง
5. ยอมรับ beta/change risk ของ Schedules หรือเลือกทางอื่นหลังเอกสารพร้อม; ตรวจ plan/region/quota จริงและ run logs retention ในบัญชีก่อน freeze ops spec ไม่มีการเลือก library หรือ coding conventions ในรายงานนี้

LINE Notify ใช้ไม่ได้แล้ว: [ประกาศ LINE วันที่ 2025-04-01 ในรายการ End of life](https://developers.line.biz/en/news/tags/end-of-life/) ยืนยันยุติบริการ 2025-03-31 และ API ใช้ไม่ได้ตั้งแต่ 2025-04-01 จึงไม่ใช่ทางเลือกฟรีสำหรับระบบใหม่
