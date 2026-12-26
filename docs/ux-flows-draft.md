# UX Flows — ร่างสำหรับ Phase 0.3

> **สถานะเอกสาร (2026-12-26):** v1 frozen specification ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) — เอกสารนี้เป็นข้อกำหนด/แนวทาง ไม่ใช่สถานะงานปัจจุบัน; ถ้อยคำเช่น “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่ freeze” ในเนื้อหาเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze. สถานะ implement และงานที่เหลือดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

อัปเดต 2026-12-22 — ร่างข้อกำหนด UX flow ที่ยังขาดใน prototype ตาม [requirements](requirements.md), [permissions](permissions.md), ADRs และ contract ร่าง; **ยังไม่ freeze/ยังไม่ทำ UI implementation**; แนวทาง UI library เลือกแล้ว 2026-12-22 (Tailwind 4 + shadcn/ui Base UI + Motion + RHF/Zod + TanStack Query + Zustand — [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md)) แต่หน้าจอ/flow/ข้อความยังไม่ freeze; ข้อเสนอภาพจำ/tokens ดู [ui-theme-direction-draft.md](ui-theme-direction-draft.md) (ยังไม่ freeze). ทุก flow ต้องมี loading/empty/error/conflict/no-permission, focus management และ a11y ตาม ticket 21.

## 1. เข้าใช้ครั้งแรก / Login / Session

| ขั้น | รายละเอียด |
| --- | --- |
| Bootstrap | SA คนแรกผ่าน private setup นอก public API; หน้าเว็บไม่มี public sign-up/รายชื่อ User/Family dropdown |
| Login | ฟอร์ม username + passphrase + checkbox "จำบนเครื่องส่วนตัวนี้" (default ไม่ติ๊ก); ผิด/ไม่มีบัญชี/Inactive แสดง generic error เดียวกัน; ผิด 5 ครั้ง/15 นาทีแจ้งรอโดยไม่บอกว่า username มีจริง |
| สำเร็จ | เข้า Family ล่าสุดที่ยังมีสิทธิ์; ถ้ามีหลาย Family แสดง switcher; session หมด/ถูกเพิกถอน → กลับ login โดยไม่ส่ง mutation เก่า |
| ลืมรหัส | ใช้ recovery codes/ช่องทางผู้ดูแลตาม authentication; หลังตั้งรหัสใหม่ revoke session เดิมทุกเครื่อง; ไม่มีอีเมล/LINE OTP |

## 2. Invite / Activation

- **SA สร้าง User:** กรอก username; แสดงลิงก์เชิญ/activation code ครั้งเดียว; ไม่ส่งอีเมลอัตโนมัติ (แจ้งผู้ใช้คัดลอก/ส่งเองช่องทางที่ตกลง)
- **Owner เชิญ User เดิม:** พิมพ์ username ตรงตัวที่รู้เอง (ไม่มี search/directory ข้าม Family), เลือก Member/role; ไม่พบ/Inactive/ไม่มีสิทธิ์ = 404 generic "ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง"; ผู้รับใช้บัญชีเดิม ไม่รีเซ็ตรหัส
- **หน้าผู้รับ:** แสดงชื่อเล่น/Family/role ก่อนยอมรับ; ปุ่มยอมรับ/ปฏิเสธ; ยอมรับสำเร็จครั้งเดียว (อีกอุปกรณ์เห็น generic "ใช้ไม่ได้"); ไม่ยอมรับ = ไม่เห็นเนื้อหา
- **Error/empty:** token หมดอายุ/ถูกใช้/ถูกเพิกถอน/รหัสผิดครบ 5 ครั้ง → ข้อความ generic เดียว; ไม่มีข้อมูล Family/ชื่อเล่นรั่ว

## 3. สลับ Family / Family context

- Switcher แสดงเฉพาะ Family ที่ยังมี membership; เลือกแล้วโหลด context/role/capability ปัจจุบันจาก server
- เปลี่ยน Family แล้วล้างมุมมอง/draft/Undo history ของ Family เดิม (draft local ผูก Family/target); ไม่นำข้อมูล Family เก่าค้างไปแสดง
- ไม่มีสิทธิ์/ถูกถอด membership → 404 generic; Toast/สถานะไม่เปิดเผยชื่อ Family ที่ไม่มีสิทธิ์
- ตั้งค่า Family (FO): ชื่อ/timezone; แจ้งผลการเปลี่ยน timezone กับ OD/การแสดงเวลา แต่ `openAt` Instant ของ Capsule เดิมไม่เปลี่ยน; ต้องยืนยัน/audit

## 4. Member Profile / Helper / Custodian / Soft delete

- รายชื่อ/ค้นหา/กรอง: ค้นชื่อเล่น/alias, กรองรุ่น/สถานะชีวิต; ไม่แสดงข้อมูลบัญชี User/อีเมล
- สร้าง Member: nickname บังคับ; birthYear (พ.ศ.) หรือเลือก "ไม่ทราบปีเกิด" อย่างใดอย่างหนึ่ง; ตรวจชื่อซ้ำแล้วเตือน+confirm ไม่ block; ไม่มีชื่อจริง/วันเกิดเต็ม
- แก้โปรไฟล์: เฉพาะ Profile Owner / Custodian ก่อนผูกบัญชี / Helper / Viewer แก้ของตัวเองได้ตาม ADR-0008/0016; conflict แสดงข้อมูลล่าสุด + คง input ให้ทบทวน ไม่ทับเงียบ
- รูป Portrait/Card: เลือกไฟล์ Family ที่เห็น+ใช้ได้ หรืออัปโหลดใหม่ผ่าน Profile context; fallback `cardImage → portrait → placeholder`; source ถูกซ่อน/ถอน consent → placeholder
- Helper/Custodian: Owner/Custodian/SA จัดการตามสิทธิ์; หลังผูกบัญชีเจ้าของต้องยืนยัน helper เดิม; helper มอบต่อ/แก้ graph/บัญชีไม่ได้
- ลบ Member: ยืนยันผลกระทบและถ้าเป็น tree root ต้องเปลี่ยน root ก่อน; หลังลบแสดง placeholder "สมาชิกที่ถูกลบ"; FO/SA restore ได้ภายใน 30 วัน (blind metadata-only); purge หลัง 30 วัน

## 5. Group / Roles / Capability override (FO/SA)

- FO จัดการสมาชิก/roles/กลุ่ม/GO ใน Family; GO จัดการเฉพาะกลุ่มตน (สมาชิก/role/metadata/root สาขา)
- Capability override: เลือกสมาชิก non-FO → capability catalog 7 รายการ → scope Family/Group → allow/deny → บันทึก; แสดง effective capabilities summary; FO ตั้ง FO target ไม่ได้ (403); SA ได้ทุก target
- แสดงผลทันที/audit; ถ้าถอด membership ลบ override ของ Family พร้อม audit; last-owner/last-SA/Family invariant แสดง error ชัดเจนพร้อม action แก้ (เพิ่ม/ย้าย Family ก่อน)
- ไม่มี generic PATCH role/status/time; ใช้ action/subresource ตาม route freeze

## 6. Media Upload / Processing / Duplicate / Library

| ขั้น | รายละเอียด |
| --- | --- |
| เริ่มจาก context | Board object, Memory draft scene/cover, Profile portrait/card, Capsule content — ไม่มี upload ลอย/cling กลาง |
| เลือกไฟล์ | แสดงชนิด/ขนาดที่รับ (ภาพนิ่ง ≤20MB; วิดีโอ MP4 H.264/AAC ≤100MB/≤10 นาที เฉพาะ Memories/Capsule); ปฏิเสธ animated/RAW/SVG ฯลฯ ชัดเจนก่อน/หลังตรวจจริง |
| อัปโหลด/ประมวลผล | แสดง uploading → processing → ready/failed/cancelled; server ตรวจ bytes/decoded/content จริง; ภาพ→web primary JPEG/PNG ≤2048px/≤2MB; strip GPS; ไม่ fallback raw |
| Error | แยก `INPUT_TOO_LARGE` (ไฟล์ใหญ่), `STORAGE_FULL` (พื้นที่เต็ม), `QUOTA_COUNT_FULL` (จำนวนเต็ม), `MEDIA_CAP_REACHED`, `SOURCE_NOT_READY`, `CONSENT_HOLD`; พื้นที่เต็มบล็อก upload ใหม่แต่ยังดู/แก้/ลบของเดิม |
| Failed/cancel | ล้มเหลวคงของเดิม/valid edition; retry/cancel per upload; temp cleanup 24 ชม.; ไม่ทำให้ไฟล์ public/ready |
| รูปซ้ำ | แสดงเฉพาะไฟล์เดิมที่ผู้ใช้เห็น+ใช้กับ target ได้; เลือกใช้เดิม/อัปโหลดใหม่; ไม่ auto merge เจ้าของ/metadata; ล้มเหลว/ถูกถอนสิทธิ์ → generic โดยไม่เผยไฟล์ |
| คลัง/picker | แสดงเฉพาะไฟล์ที่เข้าถึงได้ปัจจุบัน; source hidden/consent hold/revoked → ไม่แสดง/placeholder; ไม่มี direct source-delete หรือเปลี่ยน audience ในคลัง |
| Source metadata | uploader/FO ที่เห็นแก้ชื่อ/วันที่/แท็ก optional ได้; conflict แสดง latest+คง input; วันที่ source ไม่เปลี่ยน Memories Event Date/Life Book order |

## 7. Memories Draft / Publish / Like / Tag

- สร้างร่าง: ชื่อ/รายละเอียด optional; ค่าเริ่มต้นหมวด "กิจกรรมครอบครัว"/ธีม "สมุดภาพ"/รูปแบบ "อัลบั้ม"; ผู้ชมเริ่ม Family หรือกลุ่มที่ creator อยู่; ร่างไม่ครบเก็บได้
- จัดฉาก/สื่อ: หนึ่งรูปหรือคลิปต่อฉาก, ข้อความ optional, สลับลำดับ; ตรวจ caps 20 รูป+2 คลิป/10 นาที; สื่อไม่พร้อมเก็บ draft ได้แต่ publish ต้องผ่าน
- Publish: ตรวจ title/≥1 ฉาก/สื่อพร้อม-สิทธิ์-consent/audience; ขยายกลุ่ม→Family ต้องยืนยัน; ล้มเหลวคง draft/live edition เดิม + แสดง fieldErrors;Like เดิมไม่รีเซ็ต
- Unpublish/Archive: unpublish ซ่อนฉบับ/link/Like จากผู้ชม; archive แสดงอ่านอย่างเดียวในคลัง/Life Book/OD; draft-only archive ไม่เผยแพร่เอง; delete ถาวรต้องยืนยันและไม่มี restore
- Like: ผู้ชม published กด/ถอน Like ของตน; counts/ชื่อผู้ถูกใจกรองสิทธิ์ปัจจุบัน; archived/unpublished/draft/ไม่มีสิทธิ์กดไม่ได้
- Self-untag/Tag consent: เจ้าของ Member ที่ผูก User ถอดแท็กตนจาก Memories ที่ตนเห็นและไม่อยู่คลัง; หลังถอด creator/FO แท็กกลับไม่ได้จนเจ้าตัวกดยินยอมใหม่; ไม่อนุญาตให้ admin/helper กดแทน; แสดงข้อความอธิบายชัดเจน

## 8. Memory Board / Realtime (user-facing)

- สร้างบอร์ด: ชื่อ + ธีม 3 แบบ (ค่าเริ่มต้น "ความทรงจำดีดี"); ทุกสมาชิก active รวม Viewer สร้างได้; ไม่มี private/group board
- พื้นที่รวม: ซูม/เลื่อนดูแผ่น; เข้าแผ่นเพื่อแก้; ลาก/ย่อ/หมุน/ลากมุม/ครอป; วัตถุต้องอยู่ในขอบแผ่น; บนมือถือใช้ gesture + ปุ่มทดแทน/keyboard alternative
- Active edit: ถ้ามีคนแก้ชิ้นนั้น แสดงชื่อผู้แก้/รอ; User เดียวหลายหน้าต้องรอ; save/cancel ปล่อยชิ้น; หลุด/ปิดแอป server ปล่อย; stale หน้าเก่าไม่บันทึกทับ
- Save/conflict/unknown: แสดง saving/saved/error ตาม server confirmation; ผลไม่ทราบให้ตรวจ commandId/โหลดล่าสุดก่อน retry; conflict/lock/busy/archived แสดงข้อความและไม่ทับเงียบ
- Reconnect: โหลด committed state + catch-up; cursor เก่า/หมดอายุ → snapshot ใหม่; ไม่แสดง saved หลอก
- Archive/delete: archive เตือนถ้ามีคนกำลังแก้; หลัง archive อ่านได้แต่แก้/reaction/จัดแผ่นไม่ได้; delete ถามยืนยันถาวร ไม่มี trash/restore; draft ข้อความในเครื่อง ≤24 ชม. ตรวจสิทธิ์ก่อนคืน
- Presence: ชื่อเล่น/รูป/ตำแหน่ง/ชิ้นที่แก้; ไม่แสดงข้อความร่าง/unsaved; ล้างเมื่อออก/หลุด/ถูกถอน

## 9. Privacy / Consent Request

- User ยื่นคำขอผ่านฟอร์มในแอป (`access_export/correction/deletion/hide/consent_withdraw/other`) + ดูสถานะ/ยกเลิกคำขอของตน; Member ไม่มี User ผ่าน FO/Editor/ช่องทางติดต่อ; ไม่มี public unauth API
- แสดง state (`received/triage/awaiting_requester/in_progress/resolved/rejected/withdrawn`) และ outcome summary ที่เปิดเผยได้; ไม่มี internal notes/staff/ข้อมูลผู้อื่น
- Consent withdrawal: แสดงข้อความว่าข้อมูลจะถูกซ่อนชั่วคราวจนตรวจสอบ + placeholder; unhide ต้องผ่าน consent hold; ไม่ auto-delete/auto-unhide
- Error: requestId ไม่ใช่ของตน/ไม่มีจริง = 404 generic; duplicate open = 409 `PRIVACY_REQUEST_OPEN`; action ภายในใช้สิทธิ์โมดูลเดิม (ไม่ bypass)

## 10. On This Day / Time Capsule (Should features)

- **On This Day เว็บ:** แสดงส่วน "วันนี้" และ "เดือนนี้" ตาม Family timezone; ไม่มีรายการ = ซ่อน section; error แยกจาก empty + ปุ่มลองใหม่; ซ่อนเฉพาะตัวต่อรอบด้วย roundKey; เปิดการ์ดไป Memories ต้นฉบับตามสิทธิ์; ไม่มี popup บังคับ/read-ack/LINE
- **Time Capsule:** สร้าง/แก้ร่าง, เพิ่มผู้รับ (User ใน Family ≥1), ตั้ง openAt อนาคต, seal; owner preview ก่อนกำหนดได้ (ไม่ mark opened); หลังถึงกำหนด recipient เปิด content → ack สำเร็จเมื่อโหลดครบ, partial/error ไม่ mark; แจ้งเตือนบนเว็บ/ปิด popup ไม่ล้างรายการ; FO/SA ไม่อ่าน body/preview/URL ก่อนเวลา; cancel ปกติก่อนกำหนด → กลับเป็นร่าง ต้องตั้งเวลา/seal ใหม่; delete ถามยืนยันถาวร (delete ไม่มี restore, คืน count)
- **Family ถูกลบ (OQ-08):** ผู้รับ User เดิม Active ยังเห็น/เปิด content ตามกำหนดผ่าน actor-scoped flow (ข้อเสนอ `/api/me/capsules/...` RF-11; การแจ้งเตือนใช้ `/api/me/capsule-notifications`); เจ้าของเดิม Active preview/แก้ sealed ก่อนกำหนดได้ตามเงื่อนไขเดิม (ห้ามเพิ่มผู้รับ/ฟื้น Family), cancel/delete ก่อนกำหนดได้; ไม่มีผู้รับเหลือคงถึงกำหนดแล้ว purge (ไม่มีปุ่มให้ admin เปิด/กู้); FO/SA เดิมไม่มี scope, SA platform เห็น metadata/audit เท่านั้น ไม่มี body/preview/URL ก่อนเวลา; error/404 generic ไม่บอกการมีอยู่
- **D1 — cancelled draft หลังลบ Family (ADR-0036/ADR-0042):** owner Active ที่ cancel sealed หลัง Family ถูกลบเห็น **owner-only cancelled draft** ในรายการส่วนตัว (ข้อเสนอ `/api/me/capsules`; ป้าย “ยกเลิกแล้ว” ชัดเจน); แก้ข้อความ, ลบ/จัดลำดับ/เก็บสื่อเดิมได้; **ไม่ให้อัปโหลด/เพิ่มรูปหรือวิดีโอใหม่ใน v1**; ไม่มีปุ่ม re-seal/เพิ่มผู้รับ/แชร์/กู้ Family; ไม่มี notification/เปิดหรือแจ้งเตือนตามกำหนดเดิม; นับโควตาจนลบ; recipient ไม่เห็นรายการที่ถูกยกเลิก/ลบ; UI ต้องไม่บอกใบ้เนื้อหาแก่ผู้ไม่มีสิทธิ์

## 11. Error / Empty / Loading / Conflict / A11y patterns (ใช้ทุก flow)

- 404 generic: "ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง" — ไม่แสดงชื่อ/รูป/preview/ยืนยันการมีอยู่; 403 อ่านได้แต่แก้ไม่ได้: "ไม่มีสิทธิ์แก้ไข"; login/invite/recovery generic
- Empty แยกจาก error; loading บอกสถานะไม่ค้าง; ปุ่ม submit disabled ระหว่างประมวลผลและกัน double submit (idempotency key)
- Conflict: แสดงข้อมูลล่าสุด + คง input ที่ยังใช้ได้ ไม่ทับเงียบ; destructive action ต้องยืนยันและอธิบายผลกระทบ (archive/delete/ขยายผู้ชม)
- A11y: focus visible/restore, modal trap, label/alt text, keyboard alternative สำหรับ drag/crop/reaction, reduced motion, contrast, เป้า 360/390/768/1440; ไม่ใช้สีอย่างเดียวบอกสถานะ

## 12. Admin / Account / Quota / Export / Audit flows (เพิ่มเติม)

| Flow | ขั้นตอน/สถานะ | Error/guard สำคัญ |
| --- | --- | --- |
| Account & sessions | ดูข้อมูลบัญชี/รายการ session ของตน; ออกจาก session อื่น; logout; แสดง recovery codes ครั้งเดียวพร้อมคำเตือนเก็บปลอดภัย; เปลี่ยน passphrase ต้องยืนยันรหัสปัจจุบัน/reauth | session หมด/ถูกเพิกถอน → 401 กลับ login; ไม่เก็บรหัสผ่าน/recovery code ใน localStorage/log; revoke มีผลทั้ง API/realtime |
| SA จัดการบัญชี | สร้าง User (username), ออก/เพิกถอน/ออกใหม่คำเชิญ, ระงับ/เปิดใช้, เปลี่ยน platform role; ต้อง reauth ≤10 นาที; แสดงผล audit/สถานะ | ห้ามทำให้ Active SA คนสุดท้ายหาย/ถูกระงับ (รวมตัวเอง/คำสั่งพร้อมกัน) → 409; เปิด Active กลับต้องมี Family ≥1; ไม่มี public sign-up/รายชื่อ User |
| FO/SA จัดการคำขอโควตา | สมาชิกดูยอดใช้/remaining/คำขอของตน + ยื่น/ยกเลิก; FO/SA ดูคิวใน scope, อนุมัติด้วย grantedCeiling/ปฏิเสธ/ปรับตรง, SA ปรับ storage cap | pending เดียวต่อ user/family/feature (409); approve แทน ceiling ไม่บวกซ้อน; ลด ceiling ต่ำกว่า usage แจ้งว่าไม่ลบของเดิมแต่สร้างเพิ่มไม่ได้; storage/count/media cap แยกข้อความ; ไม่มีปุ่ม paid upgrade |
| Export | User/Family เริ่ม export (Family ต้อง reauth); แสดงสถานะ pending/processing/ready/failed/expired + วันหมดอายุ 7 วัน; กด download ตรวจสิทธิ์ปัจจุบันใหม่ทุกครั้ง; 1 active export ต่อ User | 409 `EXPORT_ALREADY_ACTIVE`; สิทธิ์หมด/ไฟล์หมดอายุ → 403/404/409 ตามนโยบายไม่เปิดเผยไฟล์; ไม่แสดง URL ถาวร; ไฟล์นอกระบบเรียกคืนไม่ได้ (ข้อความแจ้งชัด) |
| Audit viewer | FO เห็นเฉพาะ Family ตน, SA เห็นทั้งหมด; กรอง action/actor/ช่วงเวลา + cursor; แสดง field ที่ redacted แล้ว (action/target/actor/outcome/changeSummary) | ไม่มี body/ข้อความ/secret/URL; ไม่ log การอ่านปกติ; empty แยกจาก error; สิทธิ์เปลี่ยนระหว่างหน้า → ตัดรายการที่ไม่มีสิทธิ์ |
| Trash / Blind restore (FO/SA และเจ้าของ) | เฉพาะชนิดที่รองรับ (Member/Relationship ภายใน 30 วัน); รายการและรายละเอียดแสดงเฉพาะ metadata ที่ไม่ใช่เนื้อหา: ชนิด/วันที่ลบ/เจ้าของเดิม/จำนวน refs — ไม่มีชื่อ/preview/body/URL/สื่อ; กด restore ต้องยืนยันและแจ้งว่าจะคืน visibility/ผู้ชม/เจ้าของ/สิทธิ์เดิมเท่านั้น; เจ้าของ restore ของตนได้ | Board/Memories/Capsule ไม่มี trash/restore (ลบถาวรทันที); หมดอายุ/ถูก purge/ไม่มีสิทธิ์/ชนิดไม่รองรับ → 404/409 generic โดยไม่เผยการมีอยู่; restore ไม่ให้สิทธิ์อ่าน/admin เพิ่ม; audit ทุกครั้ง; UI ต้องไม่โชว์ชื่อ/ไอคอนเนื้อหาใน blind projection |

## 13. ยังเปิด/อ้างอิง

- UI library เลือกแนวทางแล้ว 2026-12-22 (Tailwind 4 + shadcn/ui Base UI + Motion + RHF/Zod + TanStack Query + Zustand + React Flow/ELK + react-konva/Konva — ADR-0035); ยังไม่ freeze รายละเอียด UI/ข้อความ/component/หน้าจอจริง; flow เหล่านี้เป็น baseline ให้ออกแบบหน้าจอจริงและทดสอบใน QA21 (`MBT-25–29`, `OTD-01–13`, `CAP-01–34`, `PRIV-01–10`, `MED-01–50`, `ROUTE-01–06`)
- **D1/OQ-08 route หลังลบ Family:** flow cancelled draft/preserved capsule ใช้ข้อเสนอ RF-11 `/api/me/capsules/...` **(RF-11 ยังไม่ freeze/ไม่ sign-off; ดู [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md) §2.1); ไม่รับอัปโหลดสื่อใหม่ v1 ตาม [ADR-0042](adr/0042-cancelled-capsule-no-new-media-v1.md) (แก้ข้อความ/ลบ/เรียงสื่อเดิมเท่านั้น); ขอบเขตโควตาหลังลบ Family ยังเปิด; UI/ข้อความสุดท้าย freeze กับ API/QA21
- **OQ-09 blind restore:** ชนิดที่รองรับ/field metadata/UI trash-restore ยังต้อง freeze กับ Ops20/QA21 (ดู [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md) §4)
- อ้างอิง: [requirements](requirements.md), [permissions](permissions.md), [authentication](authentication.md), [media](media.md), [stories](stories.md), [boards](boards.md), [time-capsule](time-capsule.md), [on-this-day](on-this-day.md), [api-privacy-request-flow](api-privacy-request-flow.md), [api-route-freeze-inventory](api-route-freeze-inventory.md), [ui-theme-direction-draft](ui-theme-direction-draft.md), ticket 21
- **ไม่มี product decision ใหม่; ไม่ resolve ticket; ไม่เริ่ม code.**
