# Reference lifecycle, cleanup และ storage accounting — ร่าง OQ-04 (ต่อ ticket 19)

> **v1 frozen 2026-12-23 — [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md):** เอกสารนี้เป็นส่วนหนึ่งของ v1 frozen specification; ข้อความ “ร่าง/ข้อเสนอ/ยังไม่ freeze” ด้านล่างเป็นสถานะก่อน freeze/ประวัติใน git และให้ยึด ADR-0046 กับค่าที่ระบุไว้ในเอกสารนี้เป็นหลัก.

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. ต่อจาก [api-action-contract-modules.md](api-action-contract-modules.md) (Media/Quotas/Privacy ops), [api-cross-cutting-contract.md](api-cross-cutting-contract.md) และ [api-trace-matrix.md](api-trace-matrix.md). รวบข้อเสนอ **reference graph, cleanup eligibility, count-vs-bytes accounting, retention/export/backup/restore และ race conditions** ของ OQ-04/OQ-11/OQ-12. **ยังเป็นร่างก่อน freeze**: ตัวเลข retention/backup capacity/provider/cleanup schedule/reservation/reconciliation และ library ยังไม่เลือก; ไม่มี runtime proof.

## 1. Reference model (เอกสาร/ความสัมพันธ์ ไม่ใช่ final schema)

| แหล่งอ้างอิง (reference owner) | อ้างไฟล์/media | เมื่อสร้าง/ลบ ref | สถานะที่มีผลต่อการเก็บไฟล์ |
| --- | --- | --- | --- |
| Board object ชนิด image | Media primary 1 ไฟล์ (placement/crop ไม่แก้ไฟล์ต้นฉบับ) | สร้าง object/แทนรูป = เพิ่ม ref; ลบ object/ลบทั้งบอร์ด = ลบ ref; crop/transform/lock/layer ไม่เพิ่ม/ลบไฟล์ | บอร์ดปกติ/คลังยังใช้ไฟล์; บอร์ดลบถาวรไม่นับ ref; Media ถูกซ่อน/ถอน consent แสดง placeholder แต่ยังเก็บไฟล์ตามสิทธิ์เจ้าของ/นโยบาย |
| Memories scene/cover | Media primary 1 ไฟล์ต่อ scene/cover | scene/cover add/replace/remove หรือลบ Memories ถาวร = เปลี่ยน/ลบ ref; unpublish/archive ยังเก็บ ref; draft เก็บ ref ที่ยังไม่พร้อมได้ | draft/published/archived ยังนับ ref; draft ไม่เปิดให้คลัง/ผู้ชม; ลบถาวรไม่นับ ref; source ซ่อน/ถอน consent ไม่ลบไฟล์เอง |
| Member Profile portrait/cardImage | Media primary 1 ไฟล์ต่อภาพ | ตั้ง/แทน/ล้างรูป = เปลี่ยน ref; Member soft delete/ซ่อนโปรไฟล์ = ยังเก็บ ref ระหว่างกู้คืน/รอ purge (ข้อเสนอ); purge Member = ลบ ref | soft-deleted ภายใน 30 วันยังกู้คืนได้; purge แล้วไม่คืน; fallback cardImage → portrait → placeholder |
| Time Capsule content | Media primary รูป/คลิป | เจ้าของเพิ่ม/แทน/ลบก่อนกำหนด = เปลี่ยน ref; sealed edit ที่ล้มเหลวคง ref ฉบับเดิม; cancel กลับ draft คง ref; ลบ Capsule ถาวร = ลบ ref; Family ถูกลบไม่ลบ ref ของ sealed Capsule ก่อนเปิด (OQ-08/CAP-33/34) | ก่อนถึงกำหนด/หลังเปิด/ไม่มีผู้รับใช้ได้เหลืออยู่ต้องคง ref ตาม retention/OQ-08; ลบถาวรแล้วไม่นับ ref |
| Media derived/thumbnail/preview/poster | ไฟล์ย่อยที่สร้างจาก primary | ไม่ใช่ source of truth; สร้างใหม่ได้จาก primary ที่ยังเก็บ (ไม่ fallback raw input) | ลบ/cleanup ตาม primary/นโยบาย; ต้องไม่แสดงถ้า primary ถูกซ่อน/ถอน consent/ไม่มีสิทธิ์ |
| Upload ชั่วคราว/input/processing | ไฟล์ input ชั่วคราว/derived ระหว่างประมวลผล | ไม่ใช่ ref ถาวร; ผูก uploadId/expiry/owner | failed/cancel 24 ชม. (ADR-0007) หรือตาม processing retention; ห้ามกลายเป็นคลัง/public/fallback; นับ bytes จน cleanup จริง |
| Export artifact (ZIP manifest/media/PDF) | สำเนาที่สร้างใหม่ตาม export job | ผูก exportId/actor/Family; TTL 7 วัน (ADR-0007) | download ตรวจสิทธิ์ทุกครั้ง; หมดอายุ/ลบแล้วไม่นับ; ไม่คืน container ที่ลบถาวร/ไม่รวม private คนอื่น |
| Backup snapshot | สำเนา DB+ไฟล์หลัก/สื่อที่เก็บจริง | media สำเนาสำรอง 1 ชุด + DB weekly 2 snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)) | แยกจาก live storage; restore ต้องกรอง permanent-delete ledger/sealed Capsule rules; ยังไม่พิสูจน์ capacity/operator |

- “ไฟล์หลัก” = ฉบับเว็บที่เก็บจริง (รูป JPEG/PNG ตาม ADR-0032; วิดีโอที่ผ่านเกณฑ์) ไม่มี raw original ถาวร; การ reuse/crop/transform/วางซ้ำอ้าง primary เดิม ไม่คัดลอกไฟล์หลักเพิ่ม; ห้ามใช้การอ้างอิงข้าม Family/ข้ามเวลา Capsule.
- Reference ที่ยังมีผลต่อการคงไฟล์: draft ทุกสถานะ, published, archived, unpublished (เก็บไว้ให้ publish ใหม่), hidden ทั่วไป (unhide ได้), consent hold/คำขอซ่อนที่ยังไม่ผ่าน, sealed Capsule ที่ยังไม่ถึงกำหนด/Family ถูกลบแต่ยังไม่ purge, soft-deleted entity ที่ยังอยู่ใน retention 30 วัน, export artifact ที่ยังไม่หมดอายุ. Permanent-deleted container ไม่นับ ref.
- ห้าม client ส่ง “รายการ ref ทั้งหมด” มาเป็นหลักฐาน cleanup; server ต้อง query ref ปัจจุบันจากทุกแหล่ง/ทุกสถานะเองภายใน transaction/ขั้นตอน cleanup และไม่ใช้สิทธิ์ผู้สั่งลบเป็นตัวกำหนด ref.

## 2. Cleanup eligibility และลำดับการทำงาน (ข้อเสนอ)

1. **Candidate:** primary Media/derived/temp/export artifact ที่ถึงรอบพิจารณา (ไม่มี ref, หมดอายุ, failed/cancel, export expired, purge หลัง soft delete 30 วัน) — การซ่อน/ถอนสิทธิ์/ลบที่จุดใช้งานไม่ถือเป็น candidate โดยตรงจน ref หมดและผ่าน retention ตามเหตุ
2. **Recheck ณ เวลา cleanup:** ตรวจ ref ปัจจุบันทุกแหล่ง (draft/published/archive/unpublish/hide/consent/capsule/restore window/export) + ตรวจว่ามี ref ใหม่เพิ่มระหว่างจัดคิวหรือไม่; ถ้ามีให้ยกเลิก candidate
3. **Claim/lock:** จอง/เปลี่ยนสถานะไฟล์เป็น deleting/claimed แบบมีเงื่อนไข (conditional update/transaction) เพื่อกัน upload/attach ใหม่ชนกับ cleanup; upload/attach ต้องตรวจ claim ก่อนเพิ่ม ref
4. **Delete physical:** ลบ primary/derived ตามลำดับอย่างปลอดภัย; ถ้าล้มเหลวคงสถานะ pending_cleanup เพื่อ retry (idempotent) ไม่ทำเครื่องหมายคืน bytes ก่อนลบสำเร็จจริง
5. **Accounting update:** ลด bytes/usage ตามขนาดไฟล์ที่ลบสำเร็จจริง + audit/log (ไม่เก็บเนื้อหา/URL); ปิด cleanup job; retry ได้ไม่นับซ้ำ
6. **Race กฎสำคัญ:** สร้าง ref ใหม่ระหว่าง cleanup → cleanup ต้องแพ้และไม่ลบไฟล์; consent hold/unhide ระหว่าง cleanup → ยกเลิก/คงไฟล์ตามนโยบาย; ลบ container/permanent delete ระหว่าง upload/cleanup → ตรวจ status ล่าสุด; Capsule due/cancel/Family delete ระหว่าง cleanup → ตรวจ entitlement/time; ทุกอย่าง server-authoritative

## 3. Count quota vs bytes/storage (ยืนยันเดิม + ข้อเสนอเชิงเทคนิค)

| เรื่อง | กติกา |
| --- | --- |
| Count quota | นับต่อ User/Family/feature (Board/Memories/Capsule เริ่มต้น 5 ต่อคนต่อ Family) รวม draft/archive/sealed/opened; คืนจำนวนเมื่อ permanent delete สำเร็จเท่านั้น; ยกเลิก/ล้มเหลว/retry ซ้ำ/soft-hidden ไม่คืน; เปลี่ยน draft เป็นสถานะอื่นไม่สร้าง slot ใหม่ |
| Media caps | Memories/Capsule สูงสุด 20 รูป + 2 คลิป ต่อรายการ, คลิปละ ≤10 นาที ทุก role; Board ไม่มีเพดานจำนวนรูป/วัตถุ; เพิ่ม count quota ไม่เพิ่มเพดานสื่อ |
| Bytes/Family pool | พื้นที่ไฟล์กองกลาง Family ไม่แยก GB/RAM ต่อ User; นับไฟล์หลัก/derived/thumbnail/preview/poster/temp/failed/export artifact ตามนโยบาย; backup แยกหรือไม่ต้อง freeze กับ Ops20 (ข้อเสนอ: backup อยู่นอก live quota และมี budget แยก) |
| Reservation | ก่อนรับ upload ใหม่ต้องตรวจเพดาน Family + รวมระบบ + bytes ที่ใช้ + ไฟล์รอ cleanup/processing + reservation; จองแบบมีขอบเขต; finalize ปรับตาม bytes จริง; เกิน/ล้มเหลวคืน reservation และ cleanup; ห้ามติดลบ |
| Reclaim | Hide/unhide/ลบUsagePoint ไม่คืน bytes ทันที; ลบ container สำเร็จคืน count ทันทีแต่ bytes คืนเมื่อ cleanup จริง; รายงาน pending_reclaim แยกจาก used; ไม่บอกผู้ใช้ว่าพื้นที่คืนแล้วก่อนลบไฟล์จริง |
| เต็ม | Count เต็มหรือ storage เต็มแยก error/ข้อความ (`QUOTA_COUNT_FULL`/`STORAGE_FULL`/`INPUT_TOO_LARGE`); storage เต็มบล็อก upload ใหม่/derived ใหม่ แต่ยังดู/แก้/ย้าย/ลบของเดิมตามสิทธิ์; admin ปรับ count/GB ตาม scope ไม่ได้เพิ่ม body/time/สิทธิ์; ไม่มี paid upgrade อัตโนมัติ |
| Visibility/reuse | คลัง/reuse ตรวจสิทธิ์ปัจจุบัน; source ซ่อน/ถอน consent/ไม่ ready ไม่ได้ใช้; การใช้ไฟล์เดิมไม่สร้าง primary file ใหม่แต่ยังตรวจ media caps + derived/reservation; ไม่คืนพื้นที่จากการซ่อน/แสดงกลับ/ย้ายไฟล์เอง |

## 4. Retention และจังหวะ purge (สรุปจาก ADR/OQ ที่ยืนยันแล้ว)

| ข้อมูล/เหตุการณ์ | Retention/ผล | หมายเหตุ |
| --- | --- | --- |
| Soft-deleted ชนิดที่ยังมี restore (Member/Relationship/ข้อมูล kinds ที่กำหนด) | 30 วันกู้คืนได้ (FO/SA; blind restore private ตาม OQ-09) | purge หลัง 30 วัน; ลบ refs/permanent; shared media ยังอยู่ถ้ามี ref อื่น |
| Board/Memories/Capsule รายตัว | ยืนยันถาวรทันที ไม่มี trash/restore (ADR-0031) | ลบ container/refs; count quota คืนเมื่อสำเร็จ; shared media/ไฟล์ที่ใช้ที่อื่นคงอยู่; backup/restore ต้องไม่คืน |
| Consent withdrawal/คำขอซ่อน | ซ่อนชั่วคราวจนกว่าจะตรวจ/ยินยอม; unhide ต้องผ่าน consent hold | ไม่ลบไฟล์ถาวรอัตโนมัติจากคำขอนี้; ไม่คืน count/bytes |
| Failed/cancel upload | 24 ชั่วโมง (ADR-0007) | input/derived/temporary cleanup; ไม่มี public/fallback raw |
| Export artifact | 7 วัน | link/authorization download ตรวจสิทธิ์ทุกครั้ง; หมดอายุ→ลบ; retention 7 วัน |
| Invitation/token | token 24 ชม.; เก็บ record 30 วันหลังใช้/หมดอายุ; recovery/invite single-use | ไม่เก็บ plaintext token; audit |
| Audit log | 1 ปี | ไม่เก็บ body/content/secret; ทุก export/restore/quota/admin/capability/delete สำคัญ |
| Backup | media สำเนาสำรอง 1 ชุด + DB weekly 2 snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)) | ลบ DB snapshot เก่าสุดเมื่อเกิน 2 ชุดหลัง backup ใหม่สำเร็จ; capacity/operator/drill ยัง Ops20/QA21 |
| Sealed Capsule (OQ-08) | ก่อนถึงกำหนด/Family ถูกลบ: เก็บ+ผู้รับเดิมจนถึงกำหนด; ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; ลบรายตัวถาวรทันที | CAP-33/34; ไม่คืน container ที่ลบถาวรผ่าน backup |
| Unverified account | 7 วัน | Ops20 retention schedule; ไม่ลบเนื้อหาครอบครัวจากบัญชีไม่ active อัตโนมัติ |
| Ops cleanup job | ข้อเสนอ: job idempotent, checkpoint/retry, batch/limit, monitoring, audit event (ไม่ log body/URL); ตาราง/ความถี่/provider รอ Ops20 | ต้องไม่ใช้ client timer / localStorage เป็นหลักฐาน cleanup |

## 5. Export / backup / restore (ข้อเสนอและข้อห้าม)

- Export: สร้าง ZIP/manifest/media เฉพาะไฟล์หลักที่เก็บจริงตามสิทธิ์ผู้ขอ (ADR-0032/0033/0034); exclude private/body/ก่อนเวลา Capsule/ไม่มีสิทธิ์; 1 active export ต่อ User; artifact retention 7 วัน; link/authorization download ตรวจสิทธิ์ปัจจุบันทุกครั้ง (OQ-07); ไฟล์ที่ผู้ใช้ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้; audit; ไม่นับเป็น ref ถาวรของ content ต้นทาง.
- Backup: media 1+1 และ DB weekly 2 snapshots ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)), RPO ≤7 วัน/RTO เป้า 24 ชม.; ต้องมี deletion ledger/tombstone แยกที่ restore pipeline อ่านได้ เพื่อไม่คืน Board/Memories/Capsule ที่ยืนยันลบ; shared media ที่ยัง live ref อยู่ต้องไม่หาย; sealed Capsule ต้องคงถึงกำหนดตาม OQ-08; provider/key/operator/drill/capacity ยังต้องพิสูจน์ Ops20/OQ-11.
- Restore: หลัง restore ต้อง revalidate current rights/status/consent/Capsule time/deletion ledger; replay/cleanup ต้อง idempotent; ห้ามคืน private body ที่ถูกลบ/หมดสิทธิ์; restore drill ต้องทดสอบทั้ง positive/negative (ไม่มี container deleted resurrection).
- Caches/downloads: invalidate/recheck signed URL ตาม TTL OQ-07; export link revoke; CDN/edge cache ต้องไม่เก็บ private/consent hold ข้ามสิทธิ์; log redaction ตาม cross-cutting.

## 6. Test scenarios (Planned) และ trace

| ID (ข้อเสนอ) | Scenario/expected | Trace |
| --- | --- | --- |
| CLEAN-01 | ลบ object/scene/profile image ที่จุดใช้งานแล้ว ไม่มี ref อื่น → ไฟล์ยังไม่ลบจน cleanup; hide/unhide ยังได้; bytes ลดหลังลบจริงเท่านั้น | MED/QT/API-C-12 |
| CLEAN-02 | รูปเดียวใช้ Board + Memories + Profile + Capsule (ที่มีสิทธิ์) → ลบที่หนึ่งไม่ลบไฟล์; ลบ ref สุดท้ายแล้ว cleanup ตาม retention จึงลบ | MED-09–14, API-C-12 |
| CLEAN-03 | ห้าม direct source-delete/เปลี่ยน audience ผ่านคลัง; source ซ่อน/consent hold ยังคงไฟล์; unhide ผ่าน consent guard; placeholder ทุกจุด | MED/ADR-0033/0034 |
| CLEAN-04 | Capsule sealed draft/after due/family deleted/no recipients remainder → คงไฟล์/ref ตาม CAP-33/34 จนถึงกำหนด/purge; ลบ Capsule ถาวรตัด ref; shared media คงอยู่ | OQ-08/CAP-33/34 |
| CLEAN-05 | Permanent delete Board/Memories/Capsule → count quota คืนเมื่อสำเร็จครั้งเดียว; hide/ล้มเหลว/cancel/retry ไม่คืน; bytes ยัง pending จน cleanup | API-C-07/12, QT |
| CLEAN-06 | Storage เต็ม → upload ใหม่/derived ใหม่ fail `STORAGE_FULL`; count quota ปรับไม่เพิ่ม GB; งานเดิมดู/แก้/ลบได้ตามสิทธิ์; reservation/reconciliation ไม่ติดลบ | QT-17–26, API-C-08 |
| CLEAN-07 | Concurrent attach ใหม่/cleanup หรือ upload/finalize ชน cleanup → cleanup ไม่ลบไฟล์ที่ได้ ref ใหม่; retry idempotent; lock/claim ตรวจ transaction | API-C-07/12 |
| CLEAN-08 | Failed/cancel upload → cleanup temporary/input/derived 24 ชม.; ไม่มี raw fallback/public URL; area คืนจริงหลังลบ | MED-01–50 |
| CLEAN-09 | Export artifact 7 วัน/download ตรวจสิทธิ์ทุกครั้ง; expired ลบ; restore/backup ไม่คืน container ที่ลบถาวร/deleted sealed capsule | OQ-07/08, OPS |
| CLEAN-10 | Retention 30 วัน soft-delete/blind restore ภายใน window สำเร็จ/ก่อน purge; หลัง purge purge files/index/cache/notification; blind restore ไม่เห็น body | OQ-09/ADR-0007 |
| CLEAN-11 | Backup media 1+1 และ DB weekly 2 snapshots (ADR-0045); backup ใหม่ล้มเหลวไม่ลบชุดเก่า/ไม่ลดจำนวน; restore drill ใช้ deletion ledger/sealed rule; key/alert | OQ-12/Ops20/QA21 |
| CLEAN-12 | Race: consent hold/hide/unhide/revoke ระหว่างรอ cleanup/access/export → ตรวจ latest state; no deleted/revoked content leak; cache/log redaction | API-C-03/10/12 |

- Trace: [api-action-contract-modules.md](api-action-contract-modules.md) Media/Quotas/Privacy ops, [api-cross-cutting-contract.md](api-cross-cutting-contract.md), [api-trace-matrix.md](api-trace-matrix.md), media/quotas/ADR-0007/0029/0031/0032/0033/0034. ทั้งหมด Planned ไม่มี runtime/ops proof.

## 7. ยังเปิดก่อน freeze

- OQ-04: cleanup job cadence/lease/size/provider, reservation/reconciliation algorithm, export/derived/backup byte accounting policy, cross-service consistency/audit detail, restore deletion-ledger design.
- OQ-11: GB/bytes limits/provider/free-tier feasibility (ยังไม่เลือก paid service); OQ-12: capacity/operator/drill/key; OQ-07: URL revoke proof; OQ-08/OQ-09 mechanisms; library/provider/coding conventions.
- ไม่มี product decision ใหม่ในเอกสารนี้; ไม่ resolve ticket 19; ไม่เริ่ม code/library.
