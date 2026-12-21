# ทบทวนข้อกำหนด On This Day บนเว็บ

2026-12-21 — [17](issues/17-on-this-day-line.md) ปิดเฉพาะข้อกำหนดเว็บจากคำยืนยันผู้ใช้ใน Comments. อ่าน [สเปก](../../docs/on-this-day.md)/[ADR-0026](../../docs/adr/0026-defer-on-this-day-with-web-reminders.md). OTD ทุกข้อเป็น Planned ไม่มีผลทดสอบจริง.

## Trace ข้อกำหนดและ edge cases

requirements OD-01–03/baseline ถูกแทนตาม ADR-0026 เฉพาะขอบเขตเว็บปัจจุบัน ไม่ถือว่าส่วน LINE ใน baseline ได้คำตอบแล้ว.

| ข้อกำหนดเว็บที่ยืนยัน | Scenario |
| --- | --- |
| Memories เผยแพร่ตามผู้ชมปัจจุบัน Family/กลุ่ม ไม่สร้างสำเนาหรือสิทธิ์จากการเตือน | OTD-03/04/10/11 |
| วันครบจับคู่วันเดือนในปีก่อนตาม Family timezone เริ่ม Asia/Bangkok ไม่อิงเวลาเครื่องหรือวันอัปโหลด | OTD-01/02/13 |
| เดือน+ปีไม่ทราบวันแสดงตลอดเดือนปัจจุบันที่ตรงกันในปีก่อน แยกหัวข้อรายเดือน ไม่เดาวัน; year-only/unknown ไม่เข้าเกณฑ์ | OTD-02/07/08 |
| 29 ก.พ. เฉพาะวันที่จริงในปีที่มี ไม่เลื่อนหรือแปลงวันที่ครบเป็นรายเดือน | OTD-05 |
| เข้าถึงรายการที่เข้าเกณฑ์ได้ทั้งหมด เรียงปีเหตุการณ์ล่าสุดก่อน | OTD-06 |
| หน้าแรกวันนี้/เดือนนี้ในความทรงจำ เปิดต้นฉบับ ไม่มี popup บังคับหรือสถานะอ่านค้างแบบ Capsule | OTD-03/08 |
| ซ่อนเฉพาะตัวในรอบวัน/เดือน ไม่เปลี่ยนต้นฉบับหรือคนอื่น ปีถัดไปเข้าเกณฑ์ใหม่ | OTD-09 |
| รวม published archive เปิด readonly; ไม่รวมร่าง/unpublish/ลบ/ถอนสิทธิ์ | OTD-10 |
| หมดสิทธิ์ทั้งรายการไม่เผยการ์ด/ชื่อ/preview; เสียสิทธิ์เฉพาะไฟล์ใช้ placeholder ตาม Media เดิม | OTD-04/11 |
| empty ซ่อนหัวข้อนั้น โหลดแสดงสถานะ ผิดพลาดแจ้งลองใหม่ ไม่ตีความ error เป็น empty | OTD-12 |
| เปิดค้างข้ามรอบปรับอัตโนมัติ กลับเข้าเว็บตรวจรอบและสิทธิ์ล่าสุด | OTD-13 |

## งานรับช่วงที่ยังไม่เสร็จ

| ผู้รับ | ผลลัพธ์ที่ยังต้องทำ |
| --- | --- |
| [19 API](issues/19-api-contract.md) | Query แยก precision/วัน/เดือน/ปีเก่า, เวลา Family, paging และ tie-breaker, dismissal ต่อ User/Memory/รอบ, current authorization ทั้ง Memory และ source, refresh/cache/error contract. ภายหลังเปลี่ยน timezone ต้องทดสอบขอบเขตรอบ ไม่เพิ่มหน้าตั้งค่าเอง |
| [20 Ops](issues/20-ops-go-live.md) | เวลาอ้างอิงและการสังเกตข้อผิดพลาด/ความสดข้อมูลตามเว็บ ไม่สร้าง cron/LINE digest หรือค่าใช้จ่ายจากการปิดข้อกำหนดนี้ |
| [21 QA](issues/21-testing-accessibility-performance.md) | ขยาย OTD-01–13 เป็นข้อมูลทดสอบ: leap year, date precision, timezone boundary, hide per user, archive/revoke/delete, source placeholders, paging, background/resume/เครื่องเวลาผิด, loading/empty/error และสิทธิ์ระหว่างเปิดต้นฉบับ |

LINE linking/opt-in/digest/retry/ข้อความบน lock screen ยังไม่ได้ตัดสินใจในงานเว็บ ต้องเปิดงานแยกเมื่อผู้ใช้กลับมาทำ ไม่ใช้ resolved17 อ้างว่า LINE พร้อม. ลำดับพัฒนา Tree → Board → Memories ก่อน OD/Time Capsule เหมือนเดิม.

Phase 0.2 ยังไม่ผ่าน gate; หลังเอกสารพร้อมต้องคุย library/แนวทางโค้ดก่อน setup/scaffold/code. การปิด ticket นี้ไม่ใช่ผล runtime/QA/บริการฟรีผ่าน.
