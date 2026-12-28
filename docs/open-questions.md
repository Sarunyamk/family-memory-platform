# คำถามที่ยังเปิด / Decisions ที่รออยู่

อัปเดต: 2026-12-28 — เอกสารนี้แยก **ข้อตัดสินใจที่ยังเปิดอยู่จริง** ออกจากประวัติ OQ เดิม; รายละเอียดสถานะงานอยู่ใน [STATUS](STATUS.md) และ [work-plan](work-plan.md)

## สถานะรวม

- **Product decisions v1:** freeze แล้วเมื่อ 2026-12-23 ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md); tickets 01–23 ใน `.scratch/product-docs/issues/` เป็น `resolved` ทั้งหมด
- **คำถาม OQ-02/04/07/08/09/11/12/13 เดิม:** ถูกตัดสิน/freeze ในระดับนโยบายและ contract แล้ว (ดูตารางประวัติด้านล่าง) — สิ่งที่เหลือคือ **implementation, ค่าตั้งต้นบางค่า และ runtime/ops proofs** ซึ่งติดตามด้านล่าง ไม่ใช่การถามซ้ำข้อที่ยืนยันแล้ว
- รายการด้านล่างคือ decisions/inputs ที่ต้องได้คำตอบหรือทรัพยากรก่อนทำงานส่วนนั้น

## Decisions / Inputs ที่ยังเปิด (ปัจจุบัน)

| ID | เรื่อง | ต้องตัดสิน/ต้องได้อะไร | เจ้าของ/ผู้เกี่ยวข้อง | ผลกระทบ/เอกสารอ้างอิง |
| --- | --- | --- | --- | --- |
| OPEN-01 | **IT-011 Slice 2C — consent hold & cleanup** | flow ขอ/ถอน/อนุมัติ/ปลด consent hold (ใครทำได้/หลักฐาน/แจ้งเตือน), unhide ต้องผ่านอะไร, retention/cleanup cadence/owner, reference cleanup/orphan + bytes accounting; audience/duplicate ต่อ Board/Capsule | ผู้ใช้ product + Ops | [ADR-0033](adr/0033-media-library-visibility-and-bounded-reuse.md), [ADR-0037](adr/0037-privacy-consent-request-flow.md), [media](media.md), [work-plan](work-plan.md) ขั้น 1A/3 |
| OPEN-02 | **Ops20 / D1–D4 runtime & capacity** | GB/system storage cap, cleanup scheduler cadence/lease/owner, alert/observability thresholds, key custody/runbook, backup/restore drill (media 1+1, DB 2 weekly snapshots ตาม ADR-0045), staging/production env/access, free-tier capacity proof | ผู้ใช้ Project Owner + Ops | [ops-go-live-draft](ops-go-live-draft.md), [ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md), [test-plan-draft](test-plan-draft.md), [work-plan](work-plan.md) Phase 6 |
| OPEN-05 | **Device / proof inputs** | เครื่อง iPhone/Android จริง, ไฟล์ HEIC/HEIF/วิดีโอตัวอย่างจริง, บัญชี/สิทธิ์สำหรับ proof/staging/production, อนุมัติ production migration deploy | ผู้ใช้ Project Owner | [work-plan](work-plan.md) Phase 6, [proof-setup-checklist](proof-setup-checklist.md), [test-plan-draft](test-plan-draft.md) |
| OPEN-06 | **Runtime values ที่ยังเป็น baseline รอพิสูจน์** | ค่า rate-limit/lease/TTL/capacity บางค่าเป็น v1 candidate/provisional ต้องพิสูจน์กับ environment จริง (ไม่ใช่ blocker ของ Phase 0) | Ops/QA/ผู้ใช้ | [api-parameter-register](api-parameter-register.md), [cross-cutting contract](api-cross-cutting-contract.md), [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) §5 |

## ประวัติ OQ เดิมที่ resolved แล้ว (ไม่เปิดซ้ำ)

| OQ เดิม | ผลสุดท้าย | เอกสาร |
| --- | --- | --- |
| OQ-02 (roles/capability override) | 7 scoped roles; explicit deny เฉพาะ adjustable capability; catalog 7 รายการ; safeguards/last-owner/last-SA/Family invariant; representation/behavior freeze ตาม ADR-0006/0038/0046 | [permissions](permissions.md), [api-capability-contract](api-capability-contract.md), [ADR-0038](adr/0038-audit-tiers-and-capability-guard-boundaries.md) |
| OQ-04 (reference cleanup/retention) | reference graph + cleanup eligibility/accounting/retention นิยามในสัญญา; implementation ยังรอ IT-011 2C/IT-019 (OPEN-01/02) | [api-reference-cleanup-contract](api-reference-cleanup-contract.md) |
| OQ-07 (media access URL/export) | media/preview/thumbnail URL ใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/consent; export download ตรวจสิทธิ์ทุกครั้ง; mechanism/proof ต่อ IT-016/017/Phase 6 | [api-access-export-contract](api-access-export-contract.md), [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) |
| OQ-08 (sealed Capsule after Family delete) | เก็บ Capsule + รายชื่อผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิมเปิดได้; owner active ยกเลิก/ลบก่อนกำหนด; ไม่มีผู้รับเหลือค่อย purge; CAP-RS rules freeze; implementation รอ IT-023 | [api-capsule-restore-mechanism](api-capsule-restore-mechanism.md), [ADR-0036](adr/0036-cancelled-capsule-after-family-deletion.md), [time-capsule](time-capsule.md) |
| OQ-09 (blind restore) | FO/SA คืนข้อมูล private ภายใน 30 วันโดยเห็นเฉพาะ non-content metadata; คืนสิทธิ์เดิมไม่เพิ่ม admin; Member/Relationship implementation แล้ว (IT-008), ชนิดอื่นตาม module | [ADR-0007](adr/0007-privacy-consent-retention-export-deletion.md), [api-capsule-restore-mechanism](api-capsule-restore-mechanism.md) |
| OQ-11 (free-tier/storage) | งบ 0 บาท + Cloudflare R2/Vercel/Neon free-tier แนวทางยืนยัน; ค่า GB/system cap และ capacity proof ยังเป็น OPEN-02 | [tech-stack](tech-stack.md), [storage-planning](storage-planning.md) |
| OQ-12 (backup rotation) | media ของจริง 1 + สำเนา 1, DB weekly 2 snapshots, RPO≤7 วัน/RTO 24 ชม. ([ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)); drill/proof ยังเป็น OPEN-02 | [ops-go-live-draft](ops-go-live-draft.md) |
| OQ-13 (auth library) | Better Auth + ตาราง invite/activation/recovery ของเรา; internal placeholder email ตาม ADR-0044; English-only passphrase min 8 ตาม ADR-0058; implementation IT-004/005/006/007 แล้ว; runtime/security proof ต่อ IT-016/Phase 6 | [ADR-0009](adr/0009-local-invite-login-and-device-sessions.md), [ADR-0044](adr/0044-better-auth-internal-email-placeholder.md), [ADR-0058](adr/0058-english-only-passphrase-minimum-8.md), [authentication](authentication.md) |
| OPEN-03 (Motion decision gates) | M1.3 resolved ใน ADR-0106 (คง React Flow canvas + animated viewport, ไม่ใช้ View Transitions API); M1.6 resolved ใน ADR-0109 (CSS/Motion FLIP + stored source rect + fallback, ไม่ใช้ View Transitions API) — ไม่เหลือ decision gate ของ Motion M1; **M6 ยืนยันแนวทางแล้ว 2026-12-28:** Easter eggs/decorative motion required; Living Tree รูปสมาชิกเป็นใบ/ผล + entry growth animation ตาม Reactive Family Tree (MIT) + กิ่ง/ใบใหม่ผลิเมื่อเพิ่มสมาชิก (ไม่ต้อง prototype); Life Book M6.8 แนวทาง A CSS 3D + Motion shelf หน้าใหม่ระดับครอบครัว `/families/[familyId]/life-books`, หนังสือทุกเล่ม=สมาชิก active 1 คน, overlay เต็มจอ + ปัด/พลิก/เสียง/light-dark; WebGL/Three.js + sound อนุมัติหลักการภายใต้ guardrails (B/C เป็น progressive enhancement อนาคต) — **ไม่มี decision gate ค้างก่อนเริ่ม implement**; OPEN-04 resolved ADR-0130 | [ADR-0106](adr/0106-motion-tree-camera-root-group.md), [ADR-0109](adr/0109-motion-card-to-book-shared-element.md), [ADR-0128](adr/0128-motion-priority-and-living-tree-plan.md), [ADR-0130](adr/0130-member-birth-month-required-and-birthday-trigger.md), [motion-requirements](motion-requirements.md) §15.10 |
| OPEN-04 (Birthday trigger product decision) | **resolved 2026-12-28 — [ADR-0130](adr/0130-member-birth-month-required-and-birthday-trigger.md):** Member บังคับเดือนเกิด + ปีเกิด (หรือ “ไม่ทราบปีเกิด”), วันที่ไม่บังคับ; มีวัน → trigger ตรงวัน, ไม่มีวัน → eligible ตลอดเดือนเกิด (timezone Asia/Bangkok, living/unknown); implementation schema/API/UI รอทำใน work-plan ขั้น 1C | [ADR-0130](adr/0130-member-birth-month-required-and-birthday-trigger.md), [motion-requirements](motion-requirements.md) §15.10 M6.3/M6.4, [work-plan](work-plan.md) |

## เอกสารที่เกี่ยวข้อง

- สถานะ/แผน: [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md) · [roadmap](roadmap.md) · [requirements](requirements.md)
- สัญญา/mechanism: [api-contract](api-contract.md) · [api-privacy-request-flow](api-privacy-request-flow.md) · [api-access-export-contract](api-access-export-contract.md) · [api-reference-cleanup-contract](api-reference-cleanup-contract.md)
