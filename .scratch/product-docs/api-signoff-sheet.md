# API freeze sign-off sheet — รายการที่ต้องยืนยันก่อน freeze (ticket 19)

อัปเดต 2026-12-22 — [19](issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้เป็น **ใบลงนาม/ตรวจรับรวม** สำหรับผู้ใช้/Ops20/QA21/library review เพื่อดูทุกเรื่องที่ต้องตัดสินในที่เดียว; รายละเอียด/ทางเลือกอยู่ใน [api-freeze-decisions-brief.md](api-freeze-decisions-brief.md) และ [api-route-freeze-inventory.md](../../docs/api-route-freeze-inventory.md). **ทุกข้อเป็นข้อเสนอ ยังไม่ freeze**; รอบ techstack/library/coding/scaffold บันทึกผลแล้ว 2026-12-22 ([ADR-0035](../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md)) แต่ **ไม่ได้ทำให้ D1–D4/RF/technical/OQ-13/proofs ผ่าน** — การติ๊ก/บันทึก decision ต้องอัปเดตเอกสารต้นทาง + commit ก่อนถือว่าปิด.

## A. ผลิตภัณฑ์/พฤติกรรม (ผู้ใช้/เจ้าของผลิตภัณฑ์)

| ID | เรื่อง | ตัวเลือก/ข้อเสนอ | คำแนะนำใน brief | ต้องยืนยันเมื่อ | สถานะ |
| --- | --- | --- | --- | --- | --- |
| D1 | OQ-08 เจ้าของ active cancel sealed Capsule หลัง Family ถูกลบ | A1 owner-only cancelled draft / A2 owner-only read-only / A3 purge; แก้เนื้อหาได้ไหม/retention | A1 (owner-only cancelled draft) | ก่อน freeze OQ-08 | [ ] |
| D2 | Privacy/consent request flow | unified request record + state machine (ข้อเสนอใน flow) / per-module / email-only; owner/SA vs FO-Editor, SLA pause/calendar, retention, duplicate, delivery ให้ Member ไม่มี User | unified + manual Ops workflow (§8 ของ flow) | ก่อน freeze/implement privacy flow | [ ] |
| D3 | Audit event tiers | Tier 1 ADR บังคับ / Tier 2 แนะนำทำเพิ่ม / Tier 3 Ops เลือก; denied/failed outcomes | Tier 1+2 เป็นชุดเริ่มต้น; Tier 3 เลือกเฉพาะที่มีประโยชน์ | ก่อน freeze audit catalog | [ ] |
| D4 | Guard audit OQ-02 `CAP-OV-13/14` | A: capability allow/deny ไม่ตัด baseline/creator/ownership; `graph.manage`/family_editor ไม่ให้ blind restore (แนะนำ) / B: deny จำกัด creator/ownership ได้ (ต้องแก้ ADR) | A | ก่อน freeze OQ-02 | [ ] |

## B. Route freeze (RF-01–10; API/QA/Ops)

| ID | เรื่อง | ข้อเสนอใน inventory | ต้องยืนยัน/Owner | สถานะ |
| --- | --- | --- | --- | --- |
| RF-01 | Media upload intake | concrete ต่อ context: boards/memories draft/members/capsules | API freeze | [ ] |
| RF-02 | Media upload lifecycle | flat `/api/families/{familyId}/media-uploads/{uploadId}` + complete/retry/duplicate-choice | API freeze + QA21 (idempotency) | [ ] |
| RF-03 | Export + tree PDF download | `POST .../download` ตรวจสิทธิ์/audit ทุกครั้ง; tree PDF download route; ไม่มี bearer 7 วัน | API freeze + Ops20/QA21 proof | [ ] |
| RF-04 | Blind restore routes | Member/Relationship per-type; ไม่มี wildcard; ชนิดอื่นตาม retention policy | API freeze + Ops20 (OQ-09) | [ ] |
| RF-05 | Capsule open/preview/ack | `GET .../content` (recipient), `GET .../preview` (owner), `POST .../opened` | API freeze + QA21 | [ ] |
| RF-06 | Single-purpose PATCH | เก็บ PATCH allowlist แคบหรือย้ายเป็น action subresource/PUT | API freeze | [ ] |
| RF-07 | DELETE body/header revision | body `{ expectedAuthorizationRevision }` vs header precondition; ห้าม query mutation | API freeze + QA21 | [ ] |
| RF-08 | Notifications/OD/tree routes | freeze ชื่อ/plural; ไม่มี LINE/read-ack cron endpoint | API freeze | [ ] |
| RF-09 | Privacy routes | ตาม flow D2; ไม่มี public unauth API | ผู้ใช้/Ops20 + API freeze | [ ] |
| RF-10 | Internal ops/jobs | ไม่มี public trigger; private runbook/CLI | Ops20 + API freeze | [ ] |

## C. Technical/mechanism sign-off (D5; QA21/technical + library cycle)

| เรื่อง | ข้อเสนอ/ตัวเลือก | ต้องมีหลักฐาน/หมายเหตุ | สถานะ |
| --- | --- | --- | --- |
| Media access URL (OQ-07) | signed URL ≤5 นาที / proxy ตรวจสิทธิ์ทุก request / hybrid | expiry/clock skew/cache/CDN/egress/free-tier; provider ยังไม่เลือก | [ ] |
| Export download transport | server-mediated auth ทุกครั้ง + token สั้น/one-time หรือ stream; ไม่มี bearer 7 วัน | range/retry/invalidation/cleanup 7 วัน | [ ] |
| Idempotency | header `Idempotency-Key` เท่านั้น; K1 24 ชม./K2 7 วัน (ข้อเสนอ); body ไม่มี key | cleanup/lease/TTL/storage รอ Ops20/QA21 | [ ] |
| Unknown route/wrong method + versioning | 404 generic / 405 `METHOD_NOT_ALLOWED` (ข้อเสนอ); breaking → `/api/v2` | freeze กับ routing/QA | [ ] |
| Paging/body/rate limits | paging default 20/max 100, body 64KiB/1MiB (ข้อเสนอ), rate buckets/numbers | ต้องทดสอบ 10 editors/บอร์ด, viewers, upload จริง | [ ] |
| Session/CSRF/CSP/cookie/session | draft defaults proposal: cookie `or_session`, CSRF header `X-CSRF-Token` + double-submit/Origin check, cookie flags ตาม cross-cutting §2 (ดู parameter register §7) | กลไก/header/CSP/session storage freeze หลัง security/library review | [ ] |
| Realtime transport/lease/timeout | แนวทาง transport เลือกแล้ว 2026-12-22: Cloudflare DO + WebSocket (ADR-0035); logical surface + REALTIME-01–06 drafts; token/lease/timeout/replay buffer/rate ยังเปิด | ต้องพิสูจน์ multi-client/reconnect/revoke/free-tier/10 editors + viewers | [ ] |
| Search/collation/Thai text | normalization/collation/search query limit ยังเปิด | freeze กับ architecture/QA | [ ] |
| Serialization/date/units | RFC3339 UTC, EventDate precision, ปี พ.ศ./C.E., MB/MiB/GB/ปัดเศษ | freeze กับ architecture/UX/Ops/OQ-11 | [ ] |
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
| Library/coding conventions/scaffold discussion + record | ผู้ใช้ + ทีม | roadmap/pre-code-plan | [ ] |

## E. ใบลงนามเมื่อตัดสิน (template)

| วันที่ | ID/เรื่อง | ผู้ตัดสิน | Decision/ทางเลือกที่เลือก | อัปเดตเอกสาร/commit |
| --- | --- | --- | --- | --- |
| — | — | — | — | — |

- กติกา: decision ที่ยืนยันแล้วต้องอัปเดตเอกสารต้นทาง (requirements/ADR/contract/freeze checklist/ticket) และ commit; รายการที่ยังไม่ยืนยันคง `[ ]`; ห้ามติ๊กผ่านแทนผู้มีอำนาจ; **เอกสารนี้ไม่ใช่หลักฐาน runtime/QA/Ops และไม่ใช่ Phase 0 exit.**
