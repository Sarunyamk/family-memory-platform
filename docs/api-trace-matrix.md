# API traceability matrix — ticket 19 (Planned)

อัปเดต 2026-12-22 — [19](../.scratch/product-docs/issues/19-api-contract.md) claimed, owner OpenCode. เอกสารนี้ map ข้อกำหนด/acceptance เดิม → contract ร่าง ([api-contract.md](api-contract.md), [api-action-contract.md](api-action-contract.md), [api-action-contract-modules.md](api-action-contract-modules.md), [api-cross-cutting-contract.md](api-cross-cutting-contract.md), [api-capability-contract.md](api-capability-contract.md), [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md), [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md), [api-access-export-contract.md](api-access-export-contract.md), [api-parameter-register.md](api-parameter-register.md), [api-field-conventions.md](api-field-conventions.md), [api-routing-conventions.md](api-routing-conventions.md), [api-enums-fields-draft.md](api-enums-fields-draft.md), [api-action-map.md](api-action-map.md)) → scenario ที่ต้องส่ง QA21/Ops20. **ทุกแถวเป็น Planned ยังไม่มี runtime/security/device/multi-client test ใดผ่าน; ไม่ใช่ Phase 0 exit.**

## 1. API-C กลาง → spec/ADR → evidence ที่ต้องมี

| API-C | contract ที่ตรวจ | spec/ADR ต้นทาง | QA/Ops evidence ที่ต้องเพิ่ม (Planned) |
| --- | --- | --- | --- |
| API-C-01 | Foundation A/B/C rows; cross-cutting §2/§4; 404/403 copy | ADR-0006, permissions, authentication, account lifecycle, requirements SEC-01 | cross-Family IDOR, target/actor spoof, Member ไม่มี User, 404/403 ข้อความรวม/ไม่มีชื่อ/รูป/preview/สถานะ, login/invite public generic, owner invite username exact, audit redaction |
| API-C-02 | Foundation §2; [api-capability-contract.md](api-capability-contract.md); Modules D/E/F/I guards | ADR-0006/0017/0024/0027/0028/0034, permissions | อ่านได้แต่แก้ไม่ได้ → 403 ไม่มีสิทธิ์แก้ไข; SA+FO ไม่อ่าน Capsule body/preview/URL ก่อนเวลา/ข้ามกลุ่ม; deny เฉพาะ catalog; baseline/role-only ไม่ถูกตัด; allow ไม่เปิด content/time/privacy |
| API-C-03 | Foundation idempotency/replay; Modules ทุกกลุ่ม guards; cross-cutting §1/§2 | ADR-0006, permissions, media/ADR-0033 | revoke กลางงาน: save/command/upload/export/ack ถูกปฏิเสธ; replay ไม่คืน body/metadata/URL เมื่อไม่มีสิทธิ์; cache/picker/link เก่าไม่เปิด; realtime re-evaluate |
| API-C-04 | Foundation revision units; Modules revision units; cross-cutting §1 | ADR-0014/0016/0019/0020/0021/0024/0026/0033 | revision conflict profile/graph/source/draft/Board/capsule/update metadata; latest + คง input; Board command/undo/busy; concurrent last-owner/last-SA/Family invariant |
| API-C-05 | cross-cutting §1.1–1.3; Modules idempotency rows | ระบบ/สัญญาข้อมูล; ADR-0006/0011/0030/0031 | retry key เดิม payload เดิม/ต่าง, in-flight, validation error, key หมดอายุ, unknown result ไม่สร้างซ้ำ: create Family/grant/quota/Media/Board/Memories/Capsule/export |
| API-C-06 | cross-cutting §1; Modules status/replay rows | ADR-0002/0019/**0020**/0030 | ตรวจสถานะคำสั่งไม่เปิดผล/การมีอยู่ของคำสั่งคนอื่น; timeout ไม่สรุป success/failure; command identity replay ตามสิทธิ์; IDOR บน result lookup |
| API-C-07 | cross-cutting §1.3; action contracts atomic rows | ADR-0011/0012/0013/0019/0024/0027/0029/0030/0031 | สร้างพร้อมกันที่ขอบ quota; consume grant ครั้งเดียว; publish readiness+refs; seal/cancel/due; quota approve/direct adjust/request; last-owner/last-SA; Family invariant; race กับ retry/revoke |
| API-C-08 | cross-cutting §2/§4; Modules F/G rows | ADR-0006/0030/0032/0033, media, quotas | count เต็ม/storage เต็ม/ไฟล์ input ใหญ่/processing/ไม่ ready แยก error; ไม่เพิ่มสิทธิ์/ไม่ทำลาย valid; ภาพนิ่ง HEIF→JPEG/PNG, video MP4 H.264/AAC limits จริง; ไม่ auto-convert/trim/fallback raw |
| API-C-09 | cross-cutting §1/§4; Modules input/conflict rows | ADR-0001/0006/0016/0021/0033, keep-input policies | validation/conflict เก็บ input ตามนโยบายโมดูล; ไม่คืน latest เมื่อไม่มีสิทธิ์; ไม่สร้าง permanent draft storage; stale draft/tag/consent ไม่ replay |
| API-C-10 | cross-cutting §3; Modules projections/lists/OD/Life Book/quota | ADR-0006/0014/0024/0033/0034, permissions | read projection/search/paging/export/preview ไม่คืน body/source/ชื่อ/count/next hint ที่ไม่มีสิทธิ์; cache invalidation; shared Family storage ไม่เท่า shared audience |
| API-C-11 | cross-cutting §2; Modules edit session/presence/snapshot/command | ADR-0019/0020, board-collaboration | active edit เก่าหลัง release/reconnect; หน้าเก่าหลัง archive/delete/ถึงเวลา Capsule; revoke ระหว่างแก้; multi-tab User เดียว; snapshot/catch-up ข้าม event ไม่ได้ |
| API-C-12 | Modules delete/cleanup rows; Foundation blind restore | ADR-0031/0007/0029, requirements BR-03/retention | ลบ Board/Memories/Capsule ยืนยันถาวรไม่มี restore/ไม่คืนผ่าน backup; shared Media คงอยู่; count คืนหลังลบสำเร็จ; bytes คืนหลัง cleanup จริง; blind restore private metadata-only ไม่เพิ่มสิทธิ์ |

## 2. Module acceptance → contract → test ที่ยังต้องทำ

| กลุ่ม acceptance/spec | contract rows | test scenarios ที่ต้องรัน (Planned) |
| --- | --- | --- |
| Authentication/บัญชี: ADR-0009, authentication, ticket 11 | Foundation A/B/C; cross-cutting §2 | login สำเร็จ/ผิด generic; lock 5/15 นาที + IP/device; session absolute/idle 30d+14d / 12h+1h; logout/revoke/reset/suspend ตัด API+realtime; invite token 24h ครั้งเดียว/5 wrong/revoked/สองอุปกรณ์; recovery; recovery codes; no-email auth compatibility (OQ-13); เปลี่ยนรหัส + reauth ≤10 นาที; Owner invite exact username |
| Family/Group/roles: ADR-0004/0005/0006/0013, permissions | Foundation B; [api-capability-contract.md](api-capability-contract.md); cross-cutting §1 | role additive/union/scope; FO/GO/editor/viewer; capability catalog allow/deny/authority/inheritance; **Active User ≥1 Family** ทุกทาง (ถอด membership/ลบ Family/pending/unactivated/Inactive reactivate); no self-leave; last FO; group deletion references; audit read scope |
| Member/Profile/relations/tree: FR FT/PP, ADR-0014/0015/0016, TR-01–18 | Foundation C; cross-cutting §3 | profile ownership/custodian/helper; Viewer self-profile; conflict latest+keep input; Member canonical fields/B.E. years/no full date; graph invariants/cycle/>2 bio/blood partner warnings; sibling order/generation override/root guards; root deletion refs; Life Book ordering/unpublished/archived/source placeholder; PDF export rights (Should); performance 300/1,000 คน 10 รุ่น (QA21) |
| Profile image/media sources: ADR-0032/0033/0034 | Foundation C, Modules F/I; Life Book rows | Profile image source Family/upload; fallback; hidden source placeholder; consent/AI label; Life Book does not grant edit; file refs cleanup |
| Boards/Realtime: [requirements](requirements.md) MB-01–08, [board-acceptance.md](board-acceptance.md) MBT-01–29, ADR-0017/0018/0019/0020 | Modules D; cross-cutting §1/§2/§3; [board-realtime-contract-draft.md](board-realtime-contract-draft.md) | board/theme/sheet layout/archive/delete; object types/styles/crop/lock/layer/bounds; reactions one/account/state; active edit one/object incl same user multi-tab; 10 editors/board; undo/redo coverage/skip/redo/per-page; reconnect/snapshot/catch-up/revoke; presence no draft/cursor history; delete archive race; restore none; permission roles/FO all boards |
| Memories: MM-01–18/ST trace, ADR-0021/0022/0024/0031/0034 | Modules E; Foundation C (read); cross-cutting §3/§4 | draft/published edition; category/theme/format defaults & change in draft; audience Family/one group creator belongs; publish readiness/media/audience confirm; unpublish/archive/delete permanent/quota/Like lifecycle/current rights; self-untag/tag consent guard/stale draft/retry; no private/allowlist; no narration/transcript; scene media caps 20+2/10min; no restore |
| Media: MED-01–50, ADR-0032/0033 | Modules F; cross-cutting §1/§2/§3 | upload context only; actual bytes/type/decode/limits; image input ≤20MB still JPEG/PNG/WebP/HEIF-HEIC no animated/RAW; main ≤2048px/≤2MB JPEG/PNG; video MP4 H.264/AAC ≤100MB/≤10min; processing/readiness/failure cleanup/retry/cancel; duplicate use existing/new no leak; library visibility; metadata edit conflict; hide/unhide consent hold; replace at point only/cleanup refs; access URL ≤5min/export download revoke; no direct source delete/source audience change |
| Quotas/storage: QT-01–26, quotas, ADR-0030/0031 | Foundation G; Modules J/ops | defaults 5 Board/5 Memories/5 Capsule per User/Family incl drafts/archive; mixed media 20+2/10min; count ceilings separate from bytes/storage; lowering below usage doesn't delete; quota request one pending/cancel/approve/direct adjust/close received; FO scope all Family incl groups; SA GB cap only; storage full block new upload not view/edit/delete; delete returns count immediately/bytes only after cleanup; no paid upgrade |
| On This Day เว็บ: OTD-01–13, ADR-0026, ticket 17 | Modules H; cross-cutting §3 | Family timezone round/day-month; EventDate precision year/month/day/unknown; leap day actual; year < current; sort year desc/tie; paging; per-user dismissal period; hidden source placeholder/whole item hidden; empty hides section/error retry/refresh on round cross; published archive; no draft/unpublished/deleted/no-right; no LINE job/popup/read-ack |
| Time Capsule: CAP-01–34, TC-01–03, ADR-0027/0028/0029/0031 | Modules I; Action map I; cross-cutting §1/§2 | create quota; owner edit pre-due even sealed; readiness/continuation; recipients ≥1 same Family User; openAt future/FO change notify owner; after due lock body/recipients/date all roles; seal/cancel/reopen; permanent delete no restore/count quota; recipient Inactive/revoked/restored behavior; web notification per recipient/dismiss popup only; open content success vs fail; ack per recipient/cross-device/idempotent; **Family deleted (CAP-33/34)** recipients/owner/no-recipient purge; timezone change Instant unchanged; CAP-01–34 still Planned |
| Privacy/export/admin/ops: ADR-0007/0013/0031, requirements SEC-01–03/OPS-01–02 | Modules J; cross-cutting §2/§4; blind restore; backup OQ-12 | consent attestation/AI/GPS strip; privacy requests outside scope unknown flow; export User/Family filter/one active/7-day link-but-revoke-download; family delete/guard/Family invariant; policy delete not restore; backup 5 weekly ≥30d/restore drill/no deleted containers resurrection; audit retention 1y; no break-glass app route; logs redaction; free-tier/GB/provider proof |
| Cross-cutting: security/session/CSRF/CORS, idempotency, paging, errors, webhook/cron boundary, field conventions | [api-cross-cutting-contract.md](api-cross-cutting-contract.md), [api-field-conventions.md](api-field-conventions.md) | per-action retry/replay/in-flight/key-reuse/expiry; session/revoke/reauth; rate buckets and generic errors; cursor tamper/cross-scope/rights change/insert-delete; cache invalidation; error mapping 400/401/403/404/409/413/415/422/429/5xx; FIELD-01–06; JOB-01–04 (no public cron/webhook; internal job idempotent/lease/latest-state/redaction/manual-trigger audit); audit event catalog อยู่ที่ [api-audit-events-draft.md](api-audit-events-draft.md); ROUTE-01–06 (namespace/URL scope, action subresource/HTTP method, status/async, no client field expansion/bulk v1, versioning/compat/header policy); no leak |

### 2.1 Action group → scenario IDs (cross-reference; Planned ทั้งหมด)

| กลุ่ม action | contract หลัก | scenario IDs ฝั่ง contract ที่ต้องอ้าง | module acceptance/spec |
| --- | --- | --- | --- |
| A บัญชี/session/เชิญ/recovery/Family creation | Foundation A | API-C-01/03/05/06; PARAM-01/02; FIELD-02/03/05; ROUTE-01/02/03; JOB-01/04 | authentication, account-lifecycle, ADR-0009/0011 |
| B Family/กลุ่ม/สมาชิก/role/owner/capability override/audit read | Foundation B + capability | API-C-01/02/04/05/07/10; CAP-OV-01–14; FIELD-01/02/05; PARAM-02/03; ROUTE-01/02/03; JOB-04 | permissions, ADR-0004–0013 |
| C Member/Profile/ผู้ช่วย/ผู้ดูแลแทน | Foundation C | API-C-01/02/04/05/09/10; FIELD-01–06; CAP-OV-13/14; CLEAN-01/02/10; PARAM-05 | TR-01–18; ADR-0008/0015/0016 |
| C Relationship/sibling/generation/tree/root | Foundation C | API-C-01/02/04/07; CAP-OV-01/02/03/13/14; CLEAN-10; FIELD-01/02/05; ROUTE-02 | TR-01–18; ADR-0002/0003/0014 |
| C Life Book read | Foundation C | API-C-03/10; FIELD-04; URL-EXP-03/04; CLEAN-03 | LB-01–20; ADR-0034 |
| D Boards metadata/ธีม/แผ่น/archive/delete | Modules D | API-C-01/02/03/04/05/07/11/12; CAP-OV-04/13; CLEAN-01/02/05/09; FIELD-02/05; ROUTE-02 | MBT-01–06, MBT-20–24; ADR-0017/0018/0031 |
| D Board objects/commands/Undo/reaction | Modules D | API-C-04/05/06/09/11; CAP-OV-04/13; FIELD-02/05; ROUTE-02/04; CLEAN-01/02/05 | MBT-07–19, MBT-23–24; ADR-0019/0020 |
| D Realtime active edit/snapshot/presence | Modules D + [board-realtime-contract-draft.md](board-realtime-contract-draft.md) | API-C-03/04/06/11; FIELD-03/04; PARAM-07; ROUTE-01; REALTIME-01–06 | MBT-25–29; board-collaboration; ADR-0019/0020 |
| E Memories draft/scenes/publish/archive/Like/tag consent | Modules E | API-C-02/03/04/05/07/08/09/12; CLEAN-01/02/05/12; FIELD-02/03/04; URL-EXP-03; CAP-OV-13/14 | MM-01–18; ST-01–20; LB-11–19; ADR-0021/0022/0024/0034 |
| F Media upload/complete/retry/cancel/library/metadata/hide/replace | Modules F | API-C-03/07/08/09/12; CLEAN-01–03/06–08/12; FIELD-02/03; PARAM-04; URL-EXP-01–04/08/10 | MED-01–50; ADR-0032/0033 |
| F Media access/download | Modules F + access/export | URL-EXP-01–04/08/10; PARAM-06; API-C-03/10/12; CLEAN-03/09/12 | MED access rows; ADR-0006/0007/0032/0033; SEC-02 |
| G Quotas/storage | Foundation G | API-C-05/07/08/12; PARAM-03/05/08; CLEAN-05/06; FIELD-05; ROUTE-02 | QT-01–26; ADR-0030/0031 |
| H On This Day เว็บ | Modules H | API-C-03/10; FIELD-04; ROUTE-04; URL-EXP-03/04; JOB-01/03 | OTD-01–13; ADR-0026 |
| I Time Capsule draft/seal/recipient/open-at/cancel/delete/open-ack/notify | Modules I | API-C-01/02/03/04/05/07/11/12; CAP-RS-01–06; CLEAN-04/10; URL-EXP-04/08; FIELD-04; PARAM-05/06; ROUTE-02 | CAP-01–34; ADR-0027/0028/0029/0031 |
| J Privacy/export/Family delete/blind restore/privacy request/audit/ops jobs | Modules J + cross-cutting §6 + [api-privacy-request-flow.md](api-privacy-request-flow.md) | API-C-01/03/05/06/10/12; URL-EXP-05–10; CAP-RS-01–08; CLEAN-09–12; PARAM-05/06/08; JOB-01–04; CAP-OV-03/07/10; PRIV-01–10 | OPS-01–02; SEC-01–03; tickets 20/21 |
| Cross-cutting (ทุก action) | Foundation §1 + cross-cutting + field/route | API-C-01–12; FIELD-01–06; JOB-01–04; ROUTE-01–06; PARAM-01–08 | QA21/Ops20; security/perf/restore/free-tier proof ยังไม่มี |

- ตารางนี้เป็น **cross-reference** ไม่ใช่การอ้างผลผ่าน; รายละเอียด scenario อยู่ในเอกสารเจ้าของแต่ละชุด (ดู §4) และยังต้อง map ต่อเป็น implementation test IDs หลัง freeze; `?` หมายถึงยังไม่ตัดสินว่า scenario นั้นครอบ action หรือไม่.

## 3. Open/product gaps ที่ยังไม่ปิดก่อน freeze

| เรื่อง | สถานะ | ที่ต้องปิด/หลักฐาน |
| --- | --- | --- |
| OQ-02 representation/inheritance/revocation/role-preset mapping/guard interaction | ขอบเขต catalog+ผู้มีอำนาจยืนยัน 2026-12-22; รายละเอียดใน [api-capability-contract.md](api-capability-contract.md) ร่าง (CAP-OV-01–14 + guard audit role presets/ownership/blind restore) | ยืนยัน enum/role preset mapping/guard interaction (CAP-OV-13/14)/audit schema/implementation tests; API-C-02 |
| OQ-04 refs lifecycle/retention/cleanup | [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md) (ร่าง: refs/cleanup/accounting/retention/backup; CLEAN-01–12) | ยืนยัน schedule/reservation/derivation/export-backup policy และทดสอบจริง/Ops20 proof |
| Privacy/request flow/owner | ร่าง [api-privacy-request-flow.md](api-privacy-request-flow.md) (PRIV-01–10; state machine/intake/mapping to module actions/SLA/audit) | freeze owner/state/SLA pause/calendar/route/enum/retention/Member-no-User delivery; Ops20 + ผู้ใช้ยืนยัน |
| OQ-07 URL/export revocation mechanism | ผลกระทบยืนยัน 2026-12-22; [api-access-export-contract.md](api-access-export-contract.md) ร่าง (URL-EXP-01–10 + ทางเลือก signed URL/proxy) | เลือก/พิสูจน์กลไก cache/revocation/export invalidation + Ops20/QA21 |
| OQ-08 Family-deleted sealed Capsule mechanism | [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md) ร่าง (CAP-RS-01–06) | entitlement storage/purge/export/backup/no-recipient purge; Ops20/QA21 |
| OQ-09 blind restore | [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md) ร่าง (CAP-RS-07–08) | authorization/transaction/UI/no-leak tests; Ops20/QA21 |
| OQ-11 storage/GB/free-tier | ยังเปิด | provider/free-tier/GB/bytes limits proof; Ops20/research/library cycle |
| OQ-12 backup rotation | นโยบายยืนยัน 2026-12-22 (5 weekly ≥30d) | capacity/operator/drill/key/alert; Ops20/QA21 |
| OQ-13 auth library compatibility | ยังเปิด (รอบ library) | no-email credential/session/rate-limit interop proof หลังรอบคุย library |
| Technical values/TTL/rate numbers/search/collation/algorithm/field names/route-versioning | [api-parameter-register.md](api-parameter-register.md) ร่าง (แยกยืนยัน/ข้อเสนอ/เปิด; PARAM-01–08) + [api-field-conventions.md](api-field-conventions.md) ร่าง (FIELD-01–06) + [api-routing-conventions.md](api-routing-conventions.md) ร่าง (ROUTE-01–06); ยังไม่ freeze | freeze ใน contract หลัง owner/QA/Ops review; ห้ามถือ contract ร่างเป็น final |

## 4. Scenario ID index (ทุกชุดเป็น Planned; ยังไม่รัน)

| กลุ่ม ID | ช่วง | เอกสารเจ้าของ | ใช้ตรวจอะไร |
| --- | --- | --- | --- |
| `API-C` | API-C-01–12 | [api-contract.md](api-contract.md) | สัญญากลาง guards/error/revision/idempotency/atomic/quota/projection/current rights/permanent delete |
| `TR` | TR-01–18 | [tree-layout.md](tree-layout.md) | ผัง/ความสัมพันธ์/root/layout/PDF/permission/conflict/performance |
| `MB` / `MBT` | MB-01–08 / MBT-01–29 | [requirements.md](requirements.md) (MB-01–04/05/06/07–08) / [board-acceptance.md](board-acceptance.md) | บอร์ด/ธีม/แผ่น/วัตถุ/lifecycle/realtime/Undo/draft/สิทธิ์ |
| `MM` / `ST` | MM-01–18 / ST-01–20 | [stories.md](stories.md) | Memories lifecycle/audience/media/Like/tags/format/theme |
| `MED` | MED-01–50 | [media.md](media.md) | upload/input/output/consent/reuse/hide/placeholder/cleanup/access |
| `OTD` | OTD-01–13 | [on-this-day.md](on-this-day.md) | OD เว็บ precision/round/timezone/sort/dismiss/empty-error/revoke |
| `CAP` | CAP-01–34 | [time-capsule.md](time-capsule.md) | Capsule states/time/recipients/open-ack/notify/delete/Family-deleted |
| `LB` | LB-01–20 | [life-book.md](life-book.md) | Life Book ordering/precision/rights/archive/tags |
| `QT` | QT-01–26 | [quotas.md](quotas.md) | quota count/request/ceiling/storage full/reclaim/admin scope |
| `CAP-OV` | CAP-OV-01–14 | [api-capability-contract.md](api-capability-contract.md) | capability allow/deny/authority/inheritance/audit/idempotency/immediate effect/ownership/restore guards |
| `CLEAN` | CLEAN-01–12 | [api-reference-cleanup-contract.md](api-reference-cleanup-contract.md) | references/cleanup race/count vs bytes/reservation/retention/export/backup/restore ledger |
| `CAP-RS` | CAP-RS-01–08 | [api-capsule-restore-mechanism.md](api-capsule-restore-mechanism.md) | Family-deleted sealed Capsule + blind restore |
| `URL-EXP` | URL-EXP-01–10 | [api-access-export-contract.md](api-access-export-contract.md) | media access URL/export download/revocation/cache/audit |
| `PARAM` | PARAM-01–08 | [api-parameter-register.md](api-parameter-register.md) | confirmed/proposed/open values enforcement + proof |
| `FIELD` | FIELD-01–06 | [api-field-conventions.md](api-field-conventions.md) | IDs/null-omit/unknown fields/partial update/time/EventDate/revision/projection/error precedence |
| `JOB` | JOB-01–04 | [api-cross-cutting-contract.md](api-cross-cutting-contract.md) §6 | no public cron/webhook; internal job idempotent/lease/latest-state/redaction/manual audit |
| `ROUTE` | ROUTE-01–06 | [api-routing-conventions.md](api-routing-conventions.md) | namespaces/URL scope, methods/action subresource/status, versioning/query/bulk/fields/header, RF concrete-route freeze/no placeholders |
| `REALTIME` | REALTIME-01–06 | [board-realtime-contract-draft.md](board-realtime-contract-draft.md) | snapshot/handshake/reconnect no gaps, active edit single editor, unknown-result/commandId, archive/delete/revoke races, presence/draft, 10 editors capacity |
| `PRIV` | PRIV-01–10 | [api-privacy-request-flow.md](api-privacy-request-flow.md) | intake channels/projection/state machine, Member-no-User, mapping to existing module actions/no bypass, export/delete/consent rules, SLA, races/rate |

- กติกา: ID เหล่านี้เป็น **แผนตรวจรับ** ไม่ใช่ผลรัน; ห้ามนำไปอ้างว่าผ่านจนมี evidence/implementation test IDs จริง; เมื่อเพิ่ม scenario ใหม่ให้ลงทะเบียนในเอกสารเจ้าของและอัปเดตดัชนีนี้; หลัง freeze ค่อย map แต่ละ action → scenario/implementation test/milestone; route RF-01–10 → scenario trace อยู่ใน [api-route-freeze-inventory.md](api-route-freeze-inventory.md) §4.

## 5. ข้อจำกัดของเมทริกซ์นี้

- เป็น **แผน/การ trace เอกสาร** เท่านั้น ไม่มี runtime, security, device, multi-client, performance, restore drill หรือ free-tier evidence
- การมี scenario/trace ไม่เท่ากับ acceptance ผ่าน; ต้องเพิ่ม test IDs/implementation tasks หลังปิด contract และผ่านรอบคุย library/coding conventions ตามที่ผู้ใช้กำหนด
- ไม่เพิ่ม endpoint สำหรับสิ่งที่ไม่ทำ: ไม่มี break-glass, ไม่มี restore Board/Memories/Capsule, ไม่มี direct source-delete ในคลัง, ไม่มี Legacy, ไม่มี LINE job, ไม่มี paid/billing, ไม่มี read receipts/mark-unread ของ Capsule, ไม่มีแทน private/group Board หรือ published private Memories
