# API freeze sign-off sheet — รายการที่ต้องยืนยันก่อน freeze (ticket 19)

> **อัปเดต 2026-12-23:** final v1 freeze/technical defaults/RF-11/Ops-QA defaults ลงนามโดย agent ภายใต้คำสั่งผู้ใช้ fast-track → [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md); ticket 19 resolved และ Phase 0 gate ผ่าน. ตารางด้านล่างเป็นบันทึก sign-off D1–D5 เดิม.

อัปเดต 2026-12-22 — [19](issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้เป็น **ใบลงนาม/ตรวจรับรวม** สำหรับผู้ใช้/Ops20/QA21/library review เพื่อดูทุกเรื่องที่ต้องตัดสินในที่เดียว; รายละเอียด/ทางเลือกอยู่ใน [api-freeze-decisions-brief.md](api-freeze-decisions-brief.md) และ [api-route-freeze-inventory.md](../../docs/api-route-freeze-inventory.md). **ผู้ใช้ยืนยัน sign-off 2026-12-22:** D1 A1-editable, D2 unified + defaults, D3 Tier 1+2 + Tier 3 deny เฉพาะ, D4 A, RF-01–10 ครบ, D5a–e (baseline/provisional), Theme A — บันทึกใน [ADR-0036–0040](../../docs/adr/) และเอกสารต้นทาง; **ยังไม่ freeze mechanism/field/enum/route names สุดท้าย, OQ-13/OQ-11/OQ-12 proofs และ Ops20/QA21 evidence**; การติ๊ก/บันทึก decision ต้องอัปเดตเอกสารต้นทาง + commit ก่อนถือว่าปิด.

## A. ผลิตภัณฑ์/พฤติกรรม (ผู้ใช้/เจ้าของผลิตภัณฑ์)

| ID | เรื่อง | ตัวเลือก/ข้อเสนอ | คำแนะนำใน brief | ต้องยืนยันเมื่อ | สถานะ |
| --- | --- | --- | --- | --- | --- |
| D1 | OQ-08 เจ้าของ active cancel sealed Capsule หลัง Family ถูกลบ | A1 owner-only cancelled draft (แก้/ลบได้) / A2 owner-only read-only / A3 purge; นับโควตาจนลบ; เก็บจนกว่า owner ลบ | A1-editable | ก่อน freeze OQ-08 | [x] A1-editable — [ADR-0036](../../docs/adr/0036-cancelled-capsule-after-family-deletion.md) |
| D2 | Privacy/consent request flow | unified request record + manual Ops workflow / per-module / email-only; เจ้าของ/state/SLA pause/retention/duplicate/Member-no-User | unified + manual Ops workflow (defaults) | ก่อน freeze/implement privacy flow | [x] unified + D2b defaults — [ADR-0037](../../docs/adr/0037-privacy-consent-request-flow.md); SLA 7 วันตามปฏิทิน [ADR-0041](../../docs/adr/0041-privacy-sla-calendar-days.md); เขตเวลา/รูปแบบแสดงผล/alert Ops20 detail |
| D3 | Audit event tiers | Tier 1 ADR บังคับ / Tier 2 แนะนำทำเพิ่ม / Tier 3 Ops เลือก; denied/failed | Tier 1+2 + Tier 3 เฉพาะ export_deny/blind_restore_denied; denied/failed security/privacy-sensitive | ก่อน freeze audit catalog | [x] D3-A — [ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md) |
| D4 | Guard audit OQ-02 `CAP-OV-13/14` | A: capability allow/deny ไม่ตัด baseline/creator/ownership; `graph.manage`/family_editor ไม่ให้ blind restore / B: deny จำกัด creator/ownership ได้ | A | ก่อน freeze OQ-02 | [x] D4-A — [ADR-0038](../../docs/adr/0038-audit-tiers-and-capability-guard-boundaries.md) |

## B. Route freeze (RF-01–10; API/QA/Ops)

| ID | เรื่อง | ข้อเสนอใน inventory | ต้องยืนยัน/Owner | สถานะ |
| --- | --- | --- | --- | --- |
| RF-01 | Media upload intake | concrete ต่อ context: boards/memories draft/members/capsules | API freeze | [x] 2026-12-22 |
| RF-02 | Media upload lifecycle | flat `/api/families/{familyId}/media-uploads/{uploadId}` + complete/retry/duplicate-choice | API freeze + QA21 (idempotency) | [x] 2026-12-22 |
| RF-03 | Export + tree PDF download | `POST .../download` ตรวจสิทธิ์/audit ทุกครั้ง; tree PDF download route; ไม่มี bearer 7 วัน | API freeze + Ops20/QA21 proof | [x] 2026-12-22 |
| RF-04 | Blind restore routes | Member/Relationship per-type; ไม่มี wildcard; ชนิดอื่นตาม retention policy | API freeze + Ops20 (OQ-09) | [x] 2026-12-22 |
| RF-05 | Capsule open/preview/ack | `GET .../content` (recipient), `GET .../preview` (owner), `POST .../opened` | API freeze + QA21 | [x] 2026-12-22 |
| RF-06 | Single-purpose PATCH | เก็บ PATCH allowlist แคบ 4 รายการ (platform-role, membership, generation, storage-cap) + expected revision/guard/audit; ไม่มี generic PATCH | API freeze | [x] 2026-12-22 |
| RF-07 | DELETE revision | JSON body `{ expectedAuthorizationRevision, reason? }`; ห้าม query mutation; ต้องมี client/proxy validation tests | API freeze + QA21 | [x] 2026-12-22 |
| RF-08 | Notifications/OD/tree routes | ตามข้อเสนอ inventory; ไม่มี LINE/read-ack cron/webhook endpoint | API freeze | [x] 2026-12-22 |
| RF-09 | Privacy routes | ตาม unified flow D2; ไม่มี public unauth API | ผู้ใช้/Ops20 + API freeze | [x] 2026-12-22 |
| RF-10 | Internal ops/jobs | ไม่มี public trigger; private runbook/CLI | Ops20 + API freeze | [x] 2026-12-22 |

> **RF-11 (ข้อเสนอใหม่หลัง D1/OQ-08, ยังไม่ sign-off/ไม่ freeze):** preserved Capsule หลังลบ Family ใช้ actor-scoped `/api/me/capsules/...` (list/detail/edit/cancel/delete/preview/content/opened) — ดู [api-capsule-restore-mechanism.md](../../docs/api-capsule-restore-mechanism.md) §2.1 และ [api-route-freeze-inventory.md](../../docs/api-route-freeze-inventory.md); ต้อง freeze ชื่อ route/field/guard + **ไม่รับอัปโหลดสื่อใหม่ v1 ตาม [ADR-0042](../../docs/adr/0042-cancelled-capsule-no-new-media-v1.md); เหลือโควตาหลังลบ Family.**

## C. Technical/mechanism sign-off (D5; QA21/technical + library cycle)

| เรื่อง | ข้อเสนอ/ตัวเลือก | ต้องมีหลักฐาน/หมายเหตุ | สถานะ |
| --- | --- | --- | --- |
| Media access URL (OQ-07) | signed URL ≤5 นาที / proxy ตรวจสิทธิ์ทุก request / hybrid | expiry/clock skew/cache/CDN/egress/free-tier; provider ยังไม่เลือก | [x] baseline: default TTL 60s/no-store, ≤5 นาที (D5a 2026-12-22); mechanism/proof ยังเปิด |
| Export download transport | server-mediated auth ทุกครั้ง + token สั้น/one-time หรือ stream; ไม่มี bearer 7 วัน | range/retry/invalidation/cleanup 7 วัน | [x] baseline: POST + auth ทุกครั้ง (D5a 2026-12-22); token/stream proof ยังเปิด |
| Idempotency | header `Idempotency-Key` เท่านั้น; pattern, K1 24 ชม./K2 7 วัน, lease 60s | cleanup/lease/TTL/storage รอ Ops20/QA21 | [x] baseline (D5a 2026-12-22); proof ยังเปิด |
| Unknown route/wrong method + versioning | 404 generic / 405 `METHOD_NOT_ALLOWED`; breaking → `/api/v2` | freeze กับ routing/QA | [x] D5a 2026-12-22 |
| Paging/body/rate limits | paging default 20/max 100, body 64KiB/1MiB + header 16KiB; rate numbers ข้อเสนอ §7 | ต้องทดสอบ 10 editors/บอร์ด, viewers, upload จริง | [x] paging/body accepted (D5a); rate numbers provisional (D5e) |
| Session/CSRF/CSP/cookie/session | cookie `or_session`, CSRF header `X-CSRF-Token` + double-submit/Origin check, flags ตาม cross-cutting §2 | กลไก/header/CSP/session storage freeze หลัง security/library review | [x] baseline accepted (D5a); security proof ยังเปิด |
| Realtime transport/lease/timeout | transport Cloudflare DO + WebSocket (ADR-0035); logical surface + REALTIME-01–06 drafts; token/lease/timeout/replay buffer/rate ยังเปิด | ต้องพิสูจน์ multi-client/reconnect/revoke/free-tier/10 editors + viewers | [ ] transport เลือกแล้ว; ค่า/proof ยังเปิด |
| Search/collation/Thai text | NFC; substring ไทย/อังกฤษ (Latin case-insensitive), escape wildcard, ไม่ตัดวรรณยุกต์/สระ; deterministic + id tie-breaker; ไม่ทำ Thai dictionary collation | freeze กับ architecture/QA | [x] D5d 2026-12-22; QA21 Thai search proof pending |
| Serialization/date/units | ปี พ.ศ. บน wire; system timestamps RFC3339 UTC; bytes integer + decimal MB/GB | freeze กับ architecture/UX/Ops/OQ-11 | [x] D5b/D5c 2026-12-22; cap/GB/OQ-11 proof pending |
| Auth library compatibility (OQ-13) | แนวทางที่เลือก: Better Auth + ตาราง invite/activation/recovery ของเราเอง (ADR-0035); no-email credential/passphrase/session/remember-device/revocation/recovery/rate-limit interop | ต้องพิสูจน์ OQ-13; ถ้าไม่ผ่านกลับมาคุยผู้ใช้ | [ ] |

## D. Ops/QA evidence sign-off (D6; ยังไม่มีผลรัน; Planned)

| หลักฐาน | Owner | อ้างอิง | สถานะ |
| --- | --- | --- | --- |
| Security/IDOR/CSRF/session/revoke/reauth/rate-limit/public generic/no leak | QA21 + security | freeze checklist §4 / D6 | [ ] |
| Multi-client realtime (10 editors/บอร์ด, multi-tab, reconnect/revoke/unknown result/presence) | QA21 | REALTIME-01–06, MBT-25–29 | [ ] |
| Media pipeline/format/size/GPS/cleanup 24 ชม./URL revoke | QA21 + Ops20 | MED-01–50, URL-EXP-01–10 | [ ] |
| Tree 300/1,000 คน 10 รุ่น, Board 200 objects, mobile/a11y/browser matrix | QA21 | TR-01–18, MBT-29, PARAM-07 | [ ] |
| Restore drill/backup 5 weekly ≥30 วัน/deletion ledger/OQ-08/OQ-09/OQ-12 | Ops20 + QA21 | CLEAN-10/11, CAP-RS-01–08, PARAM-05/08 | [ ] |
| Cleanup/reservation/reconciliation/bytes/export lifecycle/OQ-04 | Ops20 + QA21 | CLEAN-01–12, PARAM-08 | [ ] |
| Free-tier/GB/egress/provider limits (OQ-11) | Ops20 + research + ผู้ใช้ยืนยันผล | storage-planning, OQ-11 | [ ] |
| Library/coding conventions/scaffold discussion + record | ผู้ใช้ + ทีม | roadmap/pre-code-plan | [x] 2026-12-22 (ADR-0035) |
| UI/Theme direction selection | ผู้ใช้ | ui-theme-direction-draft | [x] A Modern Heritage 2.0 (ADR-0040) |
| แผนพิสูจน์ OQ-11/OQ-12/OQ-13/dependency/media/realtime | agent + Ops20/QA21 | [phase0-proof-plan-draft.md](../../docs/phase0-proof-plan-draft.md) (PROOF-01–07, evidence template) | [ ] แผนมีแล้ว ยังไม่มีผลรัน/บัญชี/MCP |

## E. ใบลงนามเมื่อตัดสิน (template)

| วันที่ | ID/เรื่อง | ผู้ตัดสิน | Decision/ทางเลือกที่เลือก | อัปเดตเอกสาร/commit |
| --- | --- | --- | --- | --- |
| 2026-12-22 | D1–D4, RF-01–10, D5a–e, Theme A | ผู้ใช้ (Project Owner) | A1-editable; unified privacy flow + defaults; Tier 1+2 + Tier3 deny เฉพาะ; D4-A; RF ครบ 10 ข้อ (RF-06 PATCH allowlist 4 รายการ, RF-07 DELETE JSON body); D5a baseline, D5b decimal, D5c พ.ศ. wire, D5d NFC substring, D5e rate provisional; Theme A | [ADR-0036–0040](../../docs/adr/), เอกสาร contract/sign-off; commit ล่าสุด main |
| 2026-12-22 | SLA/สื่อ/Ops เพิ่มเติม + เริ่มพิสูจน์ | ผู้ใช้ (Project Owner) | SLA privacy request = 7 วันตามปฏิทิน (168 ชม. ไม่หักเสาร์-อาทิตย์/วันหยุด; pause awaiting_requester ครั้งเดียวคงเดิม); cancelled draft หลังลบ Family ไม่อัปโหลด/เพิ่มสื่อใหม่ v1 (แก้ข้อความ/ลบ-เรียงสื่อเดิม); Project Owner ถือบัญชี/กุญแจคนเดียว v1 (agent เตรียม runbook/โค้ดอ่าน env); เริ่มขั้นพิสูจน์ได้ | [ADR-0041–0043](../../docs/adr/), [STATUS](../../docs/STATUS.md) |
| 2026-12-23 | Final v1 freeze + Phase 0 gate | agent ภายใต้คำสั่งผู้ใช้ fast-track | v1 field/enum/route/RF-11/schema S1–S11/realtime/media/rate defaults frozen; Ops20 timezone Asia/Bangkok, alert in-app, storage guard 4.5 GB primary, backup policy ADR-0045, FFmpeg v1 GPLv3 private server, undated go-live; QA21 thresholds/CI gates; deferred runtime gates ใน Phase 2–6; **Phase 0 gate PASSED** | [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md), [phase0-exit-checklist](phase0-exit-checklist.md), [STATUS](../../docs/STATUS.md) |

- กติกา: decision ที่ยืนยันแล้วต้องอัปเดตเอกสารต้นทาง (requirements/ADR/contract/freeze checklist/ticket) และ commit; รายการที่ยังไม่ยืนยันคง `[ ]`; ห้ามติ๊กผ่านแทนผู้มีอำนาจ; **เอกสารนี้ไม่ใช่หลักฐาน runtime/QA/Ops และไม่ใช่ Phase 0 exit.**
