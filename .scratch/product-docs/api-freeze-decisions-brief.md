# API freeze decisions brief — ข้อเสนอ/ทางเลือกก่อนยืนยัน (ticket 19)

อัปเดต 2026-12-22 — [19](issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้ประกอบ [api-freeze-checklist.md](api-freeze-checklist.md) §4: รวบ **ทางเลือก ข้อดี/ข้อเสีย และคำถามที่ต้องให้ผู้ใช้/Ops20/QA21/library ยืนยัน** สำหรับ decisions สำคัญก่อน freeze. **ผู้ใช้ sign-off 2026-12-22:** D1–D4, RF-01–10, D5a–e, Theme A — บันทึกใน [ADR-0036–0040](../../docs/adr/) และ [api-signoff-sheet.md](api-signoff-sheet.md); ผลสรุปอยู่ท้ายเอกสาร. ยังต้องปิดรายละเอียด contract/field/enum/mechanism proof, OQ-11/OQ-12/OQ-13 และ Ops20/QA21 evidence; ไม่มี runtime test.

## 1. D1 — OQ-08: เจ้าของ active cancel sealed Capsule หลัง Family ถูกลบ

**สิ่งที่ยืนยันแล้ว:** sealed Capsule ที่ยังไม่ถึงกำหนดต้องเก็บพร้อมผู้รับเดิมจนถึงวันเปิดหลัง Family ถูกลบ; เจ้าของ active cancel/delete ก่อนกำหนดได้; FO/SA ไม่อ่าน body/preview/URL; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; cancellation ปกติ (ก่อน Family ถูกลบ) คืนเป็น draft คงเนื้อหาและกำหนดเดิมไม่เปิด/ไม่แจ้งเตือน (ADR-0027, CAP-19/20/33/34).

**คำถาม:** หลัง cancel ในสถานะ Family ถูกลบ เนื้อหา/record ควรอยู่ที่ใด มองเห็น/แก้ไขได้แค่ไหน และกินโควตาหรือไม่?

| ทางเลือก | พฤติกรรม | ข้อดี | ข้อเสีย/ข้อควรระวัง |
| --- | --- | --- | --- |
| A1 — owner-only cancelled draft (แนะนำ) | เก็บเป็น cancelled/draft record + เนื้อหาเดิมให้เจ้าของคนเดิมที่ active เท่านั้น; เจ้าของดู/ลบถาวรได้; **ไม่ re-seal/ไม่เพิ่มผู้รับ/ไม่ฟื้น Family เดิม**; ไม่มี notification/เปิดตามกำหนดเดิม; ยังนับโควตาจำนวน Capsule จน delete (คืนโควตาเมื่อลบถาวร); audit | ตรงกับพฤติกรรม cancel ปกติ/เจ้าของไม่เสียเนื้อหาตัวเอง; privacy แคบสุด (owner-only, ไม่มี Family members/FO/SA เห็น); ไม่คืนสิทธิ์ผู้รับ | ต้องกำหนดว่าแก้ข้อความ/สื่อใน cancelled record ได้หรือไม่ (ข้อเสนอ: คงเป็น read-only หรือ editable owner-only — ต้อง freeze), ลบถาวร/no restore, retention ถ้าเจ้าของไม่ลบ |
| A2 — owner-only cancelled record แบบ read-only | เหมือน A1 แต่เนื้อหาแก้ไม่ได้หลัง cancel; ดู/download/delete ได้เท่านั้น | ลดความเสี่ยงแก้ content ที่ไม่มี recipient validation; audit ชัด | เจ้าของอาจคาดหวังกลับเป็น draft ที่แก้ต่อได้เหมือนก่อน Family ถูกลบ; ต้องมี delete ถาวรชัด |
| A3 — ลบเนื้อหาทันทีเมื่อ cancel | cancel = purge record/content/refs; คืนโควตาทันที | ลดพื้นที่/privacy residue สูงสุด | ขัดพฤติกรรม cancel ปกติที่คืน draft คงเนื้อหา (ADR-0027/CAP-19); เจ้าของอาจเสียข้อมูลโดยไม่ตั้งใจ; ต้องยืนยันชัดก่อนทำ |

**ผลยืนยัน 2026-12-22:** ผู้ใช้เลือก **A1-editable** — cancelled draft owner-only ของเจ้าของเดิมที่ active; แก้ข้อความ/สื่อ/ลบถาวรได้; ไม่ re-seal/ไม่เพิ่มผู้รับ/ไม่ฟื้น Family/ไม่เปิดหรือแจ้งเตือนตามกำหนดเดิม; นับโควตา Capsule จนลบ; เก็บจนกว่า owner ลบ ([ADR-0036](../../docs/adr/0036-cancelled-capsule-after-family-deletion.md)). รายละเอียด schema/field และ mechanism ยังต้อง freeze ใน API19/Ops20/QA21.

## 2. D2 — Privacy/consent request flow (User + Member ไม่มี User)

**สิ่งที่ยืนยันแล้ว (ADR-0007):** User ขอ export/ลบ/ซ่อน/แก้ข้อมูลของตน; Member ไม่มี User ขอผ่าน Family Owner/Family Editor หรือช่องทางติดต่อ; มีฟอร์มในแอป + อีเมลที่ประกาศ; เป้าหมายตอบ 7 วันตามปฏิทิน; ข้อขัดแย้งให้ SA ตัดสิน; ทุกคำขอมี audit; ถอน consent → ซ่อนชั่วคราวจนตรวจ; unhide ต้องผ่าน consent hold; ห้าม auto-delete เกินนโยบายและห้าม admin อ่าน private เพิ่ม; audit retention 1 ปี.

**ข้อเสนอ state machine ขั้นต่ำ (ยังไม่ freeze):**

`received → triage → awaiting_requester? → in_progress → resolved | rejected | withdrawn`

| State | ความหมาย/owner | ข้อเสนอผลข้างเคียง |
| --- | --- | --- |
| `received` | บันทึกคำขอผ่านฟอร์มในแอป (User) หรือผ่าน FO/Editor/ช่องทางติดต่อ (Member ไม่มี User) | เก็บเฉพาะข้อมูลที่จำเป็น (ประเภทคำขอ, target ref, ผู้ส่ง, ช่องทาง, เวลา); ไม่เก็บ body/เอกสารเกินจำเป็น; audit `privacy_request` |
| `triage` | ผู้รับผิดชอบ (ข้อเสนอ: SA เป็นเจ้าของภาพรวม; FO/Editor ช่วยเฉพาะ Member ไม่มี User) ตรวจประเภท/ขอบเขต/ยืนยันตัวตน/ข้อมูลเพิ่มเติม | ไม่มี auto-delete/auto-unhide; ถ้าต้อง consent hold/ซ่อนให้ทำผ่าน action ที่มีอยู่และ audit แยก |
| `awaiting_requester` | รอข้อมูล/การยืนยันจากผู้ขอ (ถ้าจำเป็น) | SLA อาจหยุดหรือไม่หยุดต้อง freeze; ไม่เปิดเผยข้อมูลผู้อื่นระหว่างรอ |
| `in_progress` | ดำเนินการตามประเภท (export ผ่าน flow ปกติ, แก้/ลบ/ซ่อนผ่าน action ปกติ, consent ผ่าน flow consent hold) | ทุก action ใช้สิทธิ์/validation ของโมดูลนั้น ไม่ bypass; ไม่ให้สิทธิ์ admin อ่าน private |
| `resolved` / `rejected` / `withdrawn` | ปิดคำขอพร้อมเหตุผล/audit; `rejected` ต้องมีผู้มีอำนาจตัดสิน (ข้อขัดแย้ง SA) | ผู้ขอเห็นผลผ่านในแอป (User) หรือช่องทางติดต่อ (Member ไม่มี User); ไม่มี automated email/SMS/LINE ใน v1 — ตอบผ่านช่องทางที่ประกาศ/ในแอป |

**ผลยืนยัน 2026-12-22:** ใช้ **A) unified request record + manual Ops workflow** และรับ default ชุด D2b: SA เป็นเจ้าของภาพรวม/ข้อขัดแย้ง; FO/Editor ใน scope ส่งคำขอแทน Member ไม่มี User; SLA 7 วันตามปฏิทินจาก `received` หยุดนับเมื่อ `awaiting_requester` ครั้งเดียวพร้อมเหตุผล; duplicate 409; retention metadata/audit 1 ปีหลังปิด + redact summary; Member ไม่มี User ส่งมอบผ่าน SA/Ops runbook+audit (ไม่สร้าง User/ไม่ใช้ User export API); cancel ได้จนกว่า irreversible action; คำขอลบ Member ที่ผูก User ไม่ลบ/ปิด User/membership อัตโนมัติ; ไม่มี automated email/SMS/LINE v1. ปฏิทินวันหยุด/timezone/alert เป็น Ops20 detail ([ADR-0037](../../docs/adr/0037-privacy-consent-request-flow.md)); รายละเอียด route/field/guard อยู่ใน [api-privacy-request-flow.md](../../docs/api-privacy-request-flow.md) (routes accepted RF-09).

## 3. D3 — Audit event tiers (ADR ขั้นต่ำ vs ข้อเสนอเพิ่ม)

**ยืนยันตาม ADR-0006/0007 (ต้องมี):** เปลี่ยน role/permission, เพิ่ม/ถอดสมาชิก, สร้าง/ลบกลุ่ม, publish/unpublish/delete เนื้อหา, export ทุกครั้ง, delete Family, เปิด Capsule, invite/accept/revoke, blind restore; ไม่ log การอ่านปกติ; FO เห็นเฉพาะ Family/SA ทั้งหมด; retention 1 ปี.

| Tier | ตัวอย่าง (ชื่อ wire ข้อเสนอ) | ข้อเสนอ |
| --- | --- | --- |
| Tier 1 — ADR บังคับ | role_change, membership_add/remove, group_create/delete, capability_override, invite_create/redeem/revoke, content_publish/unpublish/delete, export_create, family_delete, capsule_open, blind_restore | ทำครบก่อน implementation; ห้ามเลื่อน |
| Tier 2 — แนะนำทำเพิ่ม | account_status_change, platform_role_change, family_create, creation_grant_*, profile_access_change (helper/custodian), capsule_seal/cancel/delete/recipient_change/open_at_change, quota_decision/quota_change/storage_cap_change, media_hide/unhide/consent_withdraw, export_download/deny/expire/invalidate | ช่วย audit/รับมือข้อร้องเรียน; ต้องยอมรับ noise/พื้นที่; ยังไม่ freeze |
| Tier 3 — เลือกได้/Ops ตัดสิน | member_create/delete, relationship_change, content_archive/board_archive/unarchive, privacy_request state transitions, blind_restore_denied | อาจมี volume สูง/ซ้ำกับ domain state; ให้ Ops20+ผู้ใช้เลือก; ถ้าไม่เก็บต้องบันทึกเหตุผล |

**ผลยืนยัน 2026-12-22:** Tier 1 + Tier 2 ครบ; Tier 3 เฉพาะ `export_deny` และ `blind_restore_denied`; denied/failed บันทึกเฉพาะกรณี security/privacy-sensitive; ไม่เก็บ failed validation ทั่วไป ([ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md)). ชื่อ event/field/outcome สุดท้ายยังต้อง freeze ใน audit catalog.

## 4. D4 — Guard audit OQ-02 (`CAP-OV-13/14`) sign-off

**ข้อเสนอ A (แนะนำ/ตรงกับ ADR เดิม):** capability allow/deny มีผลเฉพาะเส้นทาง capability; **ไม่ตัด** baseline สมาชิก (ดู Profile/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเอง) และไม่ตัด creator/object-owner/module ownership rights; `graph.manage`/`family_editor` **ไม่ให้ blind restore** (restore เป็น FO/SA ตาม scope หรือเจ้าของ/ผู้มีสิทธิ์เดิมตาม ADR-0007/OQ-09); deny capability ไม่ใช่เครื่องมือจำกัด ownership — ถ้าต้องการจำกัด creator ต้องมีกฎ ownership/module แยกในอนาคต.
**ข้อเสนอ B:** ให้ deny `board.manage_all`/`graph.manage` จำกัด creator/ownership ได้ — ต้องแก้/ตีความ ADR-0017/0018/0002 และเพิ่ม validation/ทดสอบใหม่; เสี่ยงขัดหลัก explicit deny ที่ผู้ใช้ยืนยัน (ไม่ตัด baseline/ไม่ข้าม ownership/privacy/time/consent).

**ผลยืนยัน 2026-12-22:** ผู้ใช้ยืนยันข้อเสนอ A — capability allow/deny ไม่ตัด baseline/creator/object-owner/module ownership; `graph.manage`/`family_editor` ไม่ให้ blind restore; FO/SA ตาม scope หรือเจ้าของ/ผู้มีสิทธิ์เดิม ([ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md)).

## 5. D5 — Technical/mechanism choices (เจ้าของ QA21/tech + library cycle; ไม่ใช่ product behaviour)

**ผลยืนยัน 2026-12-22 ([ADR-0039](../../docs/adr/0039-phase0-route-and-technical-defaults-signoff.md)):** D5a รับ baseline §7 ของ [api-parameter-register.md](../../docs/api-parameter-register.md) (wire/routing/idempotency/paging/body/media URL/export download/session+CSRF/revision/audit); D5b decimal MB/GB + bytes integer; D5c ปี พ.ศ. บน wire; D5d NFC/substring search; D5e rate-limit ตัวเลข provisional. mechanism/field/enum route names สุดท้ายและ proofs ยังต้องปิด; OQ-11/OQ-12/OQ-13 ยังเปิด.

| เรื่อง | ทางเลือก/ข้อเสนอ | ต้องใช้หลักฐาน/หมายเหตุ |
| --- | --- | --- |
| Media access URL (OQ-07) | A: signed object URL อายุ ≤5 นาที (residual ตามที่ผู้ใช้ยอมรับ) / B: app proxy ตรวจสิทธิ์ทุก request / C: hybrid | ต้องวัด expiry/clock skew/cache/CDN/egress/free-tier; ห้ามมี public bucket; provider/library ยังไม่เลือก |
| Export download | server-mediated ตรวจสิทธิ์ทุกครั้ง + storage token อายุสั้น/one-time หรือ proxy (ไม่ใช่ bearer 7 วัน) | ต้องพิสูจน์ auth check ทุก download/range/retry, invalidation เมื่อ content/สิทธิ์เปลี่ยน, cleanup 7 วัน |
| Idempotency | ใช้ `Idempotency-Key` header เดียว (ไม่ส่งซ้ำใน body), K1 24 ชม./K2 7 วัน (ข้อเสนอ), result minimal record | freeze หลัง Ops20/QA21 ประเมินพื้นที่/cleanup/unknown-result route |
| Unknown route/wrong method + versioning | unknown→404 generic; known path wrong method→405 `METHOD_NOT_ALLOWED` (เพิ่มใน catalog) หรือ 404; breaking change `/api/v2` | freeze กับ routing contract/QA; หลีกเลี่ยงการเปิดเผย route/resource |
| Rate limits/body limits/paging | buckets ต่อ endpoint, ตัวเลข/IP/device, default body 64KiB/1MiB, paging default 20/max 100 — ข้อเสนอ | ต้องทดสอบ 10 editors/บอร์ด, upload จริง, viewers, Thai search; ยังไม่ freeze |
| Realtime transport/lease/timeout | transport เลือก Cloudflare DO + WebSocket (ADR-0035); token/lease/timeout/replay buffer/rate ยังเปิด | ต้องพิสูจน์ multi-client/reconnect/revoke/10 editors/free-tier; OQ กับ library/QA21 cycle |
| Storage/free-tier (OQ-11), backup (OQ-12), auth library (OQ-13) | ยังเปิด; ต้องได้ข้อเท็จจริง provider/allowance/library compatibility | Ops20/QA21/research + ผู้ใช้ยืนยันผลก่อนเลือกบริการ; ไม่ paid plan |

## 6. D6 — Ops/QA proofs ที่ต้องมีก่อนเขียว (ไม่ใช่แค่เอกสาร)

| หลักฐาน | เจ้าของ | สถานะ |
| --- | --- | --- |
| Security/IDOR/CSRF/session/revoke/reauth/rate-limit/public generic/no leak | QA21 + security | Planned |
| Multi-client realtime: 10 editors/board, same user multi-tab, reconnect/revoke/unknown result, presence/no draft | QA21 | Planned |
| Media pipeline จริง: ชนิด/ขนาด/HEIC/MP4/quality/alpha/GPS/cleanup 24 ชม./URL revoke | QA21 + Ops20 | Planned |
| Tree 300/1,000 คน 10 รุ่น; Board 200 objects; mobile/a11y (WCAG 2.2 AA)/browser matrix | QA21 | Planned |
| Restore drill: backup 5 weekly ≥30 วัน, deletion ledger ไม่คืน Board/Memories/Capsule ที่ลบ, sealed Capsule/OQ-08, key/operator/alert | Ops20 + QA21 | Planned |
| Cleanup/reservation/reconciliation/bytes-correctness/export artifact lifecycle | Ops20 + QA21 | Planned |
| Free-tier capacity/GB/egress/provider limits | Ops20 + research/OQ-11 | ยังไม่มีข้อมูลจริง |

## 7. สรุปสิ่งที่ต้องให้ยืนยัน (เรียงตามลำดับที่ควรตัดสิน)

1. **ผู้ใช้:** D1 (A1/A2/A3 + แก้เนื้อหาได้ไหม) และ D4 (sign-off guard audit A/B)
2. **ผู้ใช้ + Ops20:** D2 (privacy flow owner/state/SLA/retention) และ D3 (audit Tier 2/3 + denied logging)
3. **Ops20:** OQ-04/07/08/11/12 mechanism/หลักฐาน/ตัวเลขที่วัด; D5 ที่เกี่ยวกับ capacity/egress/purge
4. **QA21/tech + library cycle:** D5 technical values/mechanism, OQ-13 Better Auth proof, realtime/media/search/testing mechanisms/values
5. **บังคับก่อน Phase 1 (บันทึกผลแล้ว 2026-12-22):** รอบคุย library/coding conventions/scaffold กับผู้ใช้ → [ADR-0035](../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [tech-stack](../../docs/tech-stack.md), [coding-conventions](../../docs/coding-conventions.md); ยังต้องปิด dependency/free-tier/OQ-13 proofs และ sign-off ก่อน install/scaffold

**ผลยืนยัน 2026-12-22 (sign-off):**
- **D1 (A1-editable):** cancelled Capsule หลัง Family ถูกลบเป็น cancelled draft ของเจ้าของเดิมที่ active เท่านั้น; แก้/ลบถาวรได้; ไม่ re-seal/เพิ่มผู้รับ/ฟื้น Family/เปิดหรือแจ้งเตือนตามกำหนดเดิม; นับโควตาจนลบ; เก็บจนกว่า owner ลบ — [ADR-0036](../../docs/adr/0036-cancelled-capsule-after-family-deletion.md)
- **D2:** unified request record + manual Ops workflow + defaults (SA owner, SLA 7 วันตามปฏิทิน pause awaiting once, duplicate 409, retention audit 1y, Member-no-User runbook, cancel until irreversible, no auto User delete) — [ADR-0037](../../docs/adr/0037-privacy-consent-request-flow.md)
- **D3/D4:** Tier 1+2 ครบ; Tier 3 เฉพาะ `export_deny`/`blind_restore_denied`; denied/failed security/privacy-sensitive; guard audit A (ไม่ตัด baseline/creator/ownership; graph.manage/family_editor ไม่ให้ blind restore) — [ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md)
- **D5a–e:** รับ baseline §7 ([api-parameter-register](../../docs/api-parameter-register.md) §7), หน่วย decimal MB/GB, ปี พ.ศ. บน wire, NFC/substring search, rate-limit provisional — [ADR-0039](../../docs/adr/0039-phase0-route-and-technical-defaults-signoff.md)
- **Theme:** A Modern Heritage 2.0 — [ADR-0040](../../docs/adr/0040-ui-theme-modern-heritage-2.md)
- **ยังไม่ใช่การ freeze รายละเอียด contract/mechanism:** OQ-11/OQ-12/OQ-13 proofs, exact field/enum/route names, calendar/timezone Ops, rate-limit numbers หลังวัด และ Ops20/QA21 evidence ยังต้องปิด; **ยังไม่ปิด ticket 19/20/21**

- Trace: [api-freeze-checklist.md](api-freeze-checklist.md) §4, [api-signoff-sheet.md](api-signoff-sheet.md) (ใบลงนามรวม D1–D4/RF-01–10/technical/evidence), [open-questions.md](../../docs/open-questions.md), [STATUS.md](../../docs/STATUS.md), tickets 19/20/21.
