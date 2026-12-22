# สรุปส่งต่อหลัง compact

อัปเดต 2026-12-22 — เริ่มที่ [STATUS](../../docs/STATUS.md) ตรวจGit/ticketsสด แล้วใช้workflow/requirements/open questionsที่ลิงก์จากSTATUS

## จุดเริ่มต่อ

- Phase 0.2 เอกสาร; active [19 API contract](issues/19-api-contract.md) claimed, owner OpenCode รับช่วงจาก Codex; 17ปิดข้อกำหนดเว็บ/23ปิดโมเดลแล้ว
- Tracker resolved20 / claimed1 / open2; อ่าน [review17](on-this-day-review.md)/[แผนAPI19](api-contract-plan.md). ยังไม่ผ่านPhase0/library discussion/runtime.
- อ่าน [ผลทบทวน23และส่งต่อ](media-life-book-review.md): โมเดลปิดแล้ว API19/Ops20/QA21รับcontract/processing/cleanup/GB/ผลทดสอบจริง
- ผู้ใช้ยังไม่ทราบจำนวนรูปและวิดีโอเริ่มต้น และให้เดินเอกสารต่อ. บันทึกปริมาณไฟล์เป็นunknown ไม่ใช้0หรือยอดเต็มquotaแทนforecast ไม่ถามตัวเลขเดิมซ้ำตอนนี้ ไม่กำหนดGBหรือรับรองfree-tier fitจากข้อมูลที่ยังไม่มี.
- ยืนยันคลังไม่มีปุ่มเปลี่ยนผู้ชมไฟล์โดยตรง และuploader/FOที่เห็นsourceซ่อนทุกจุดหลังยืนยันได้ ไม่ลบถาวร/คืนพื้นที่; แสดงกลับทั่วไปตามสิทธิ์ได้แต่ไม่ข้ามconsent holdยืนยันแล้ว; คลังไม่มีdirect source-deleteยืนยันแล้ว วันที่sourceแยกEventDateMemoriesยืนยันแล้ว ชื่อ/วันที่/แท็กsourceoptionalยืนยันแล้ว ถัดไปมือถือ/processingและcleanup contractตามreview
- ยืนยันใช้ทั้งiPhone/Android อ่าน [หลักฐานมือถือ](research/23-mobile-media-input.md) ไม่ใช่allowlistหรือruntimeผ่าน
- ยืนยันเป้าหมายรับภาพนิ่งHEIF/HEICแปลงwebmainโดยระบบแล้ว ยังไม่ใช่ผลพิสูจน์pipelineฟรีหรือlibraryที่เลือก
- ยืนยันinputภาพนิ่งJPEG/JPG/PNG/WebP/HEIF-HEIC ชนิดอื่น/animated/RAWไม่รับ ยังต้องพิสูจน์pipelineจริง
- ยืนยันวิดีโอMP4/H264/AACเมื่อมีเสียงหรือไม่มีเสียง ภายใต้100MB/10นาที ชนิดอื่นแจ้งไม่รองรับไม่auto-convertแล้ว ไม่เพิ่มvideoบนBoard/Profile
- ยืนยันแล้ว: ไฟล์หลักฉบับเว็บใช้ JPEG สำหรับภาพทั่วไป และ PNG เมื่อจำเป็นต้องรักษาพื้นหลังโปร่งใส เก็บไฟล์หลักเพียงหนึ่งรูปแบบต่อภาพ ดาวน์โหลดได้ฉบับที่เก็บตามสิทธิ์. ยังคงขอบยาว≤2048px/≤2MB รักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalหรือJPEG+PNGคู่ถาวร. ต้องพิสูจน์quality/alpha/orientation/resource/readinessจริง ไม่เลือกlibrary/providerจากคำตอบนี้.

## ข้อมูลเริ่มต้นที่ยืนยันแล้ว

- 1ตระกูลใหญ่ (Family) กับอาจ3กลุ่มย่อย (Family Groups) ในพื้นที่เดียว ไม่ใช่3Familyแยก ไม่แบ่งคนเท่ากันเอง
- ประมาณ30บัญชีทั้งหมด/12คนคาดใช้งานจริง ไม่ได้ยืนยัน12concurrent ไม่ตั้งคนที่เหลือInactive; คงอย่างน้อย10editorsบอร์ดเดียว
- ดู [กรอบพื้นที่](../../docs/storage-planning.md): แถว12/30ใช้quotaเต็มเป็นscenario ไม่ใช่forecast; ไม่คูณจำนวนกลุ่ม ไม่เลือกGB/providerหรืออ้างfree-tier fit

## ข้อตกลงหลัก — อ่านรายละเอียดจากspecs

- [Quotas](../../docs/quotas.md)/ADR-0030: ต่อUser/Familyเริ่ม5Board/5Memories/5Capsulesรวมร่าง ทุกroleถูกนับ ปรับเพดานจำนวนรายคนแยกจากพื้นที่
- Family storage poolร่วมกัน; SAปรับGBภายใต้systemcap FOดูแล/ขอเพิ่มแต่แก้GBเองไม่ได้เว้นมีSA ไม่เพิ่มpaidplan
- Memories/Capsule20รูป+2คลิปต่อรายการ; Boardไม่มีเพดานจำนวนรูป/วัตถุ แต่ยังติดไฟล์/พื้นที่/สิทธิ์/performance
- ลบทั้งBoard/Memories/Capsuleถาวรหลังยืนยัน ไม่มีtrash/restore ตามADR-0031; sourceที่ใช้ที่อื่นไม่ลบ คืนbytesตามcleanupจริง ไม่เปลี่ยนretentionMedia/Profile/backupทั้งหมดเอง
- [Media](../../docs/media.md)/ADR-0032: รูปinput20MB ภาพนิ่งไม่animated/RAW; main2048px/2MBรักษาสัดส่วนไม่crop/upscale ไม่เก็บraworiginalถาวรซ้ำ; video100MBและ10นาทีต่อคลิป ไม่autoแปลงใหญ่
- ADR-0033: คลังกรองสิทธิ์ปัจจุบัน reuseไม่ขยายผู้ชม, metadataผู้เพิ่ม+FOที่เห็น, แทนรูปเฉพาะจุด, conflictแจ้งlatest+คงinputทบทวน, uploadใหม่ผ่านบริบทต้นทางจากโทรศัพท์ได้
- รูปซ้ำที่ใช้ได้ให้เลือกใช้เดิม/อัปโหลดใหม่ ไม่auto mergeหรือเผยไฟล์ที่ไม่มีสิทธิ์; วิธีตรวจจริงยังไม่เลือก
- [Life Book](../../docs/life-book.md)/ADR-0034: รวมProfile+Memoriesที่แท็กอัตโนมัติ กรองสิทธิ์ต้นทาง วันที่ล่าสุดก่อน/unknownท้าย รวมpublished archiveแบบreadonly ไม่มีบทแยก
- Profileรูปใช้sourceอนุญาตทั้งFamilyหรือuploadใหม่ระบุFamily สิทธิ์เปลี่ยนรูปยังOwner/Custodian/Helper ไม่ใช่FOจากrole
- [แท็กสมาชิก](../../docs/member-tags.md): self-untagเฉพาะMemoriesที่เห็นและไม่อยู่คลัง บล็อกretagคู่รายการ-Memberเดิมจนเจ้าตัวกดอนุญาตเอง ไม่auto-add/adminproxy ไม่เปลี่ยนBoardtagหรือห้ามแท็กรายการอื่น

## Scope และจุดห้ามข้าม

- Tree → Board → Memoriesก่อน; On This Dayเว็บ/Time Capsuleหลังmainfeatures; LINEภายหลัง; Legacyตัดออกทั้งหมด ไม่ใช่backlog
- CapsuleFO/SAไม่มีสิทธิ์อ่านbodyก่อนเวลาจากrole และFOแก้bodyคนอื่นไม่ได้; ใช้spec/ADRsเดิม
- หลังเอกสารพร้อมต้องคุยlibrary/แนวทางโค้ดกับผู้ใช้แยกก่อนsetup/scaffold/code ห้ามถามเลือกlibraryในรอบเอกสารนี้
- Owner เชิญ User เดิมเข้า Family ด้วย username แบบตรงตัวที่รู้เอง ไม่มี directory/search/partial match ข้าม Family; ไม่พบ/Inactive/ไม่มีสิทธิ์ตอบ generic (ยืนยัน 2026-12-22)
- Explicit deny ใช้เฉพาะ adjustable capability เหนือ role/capability grant; ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family (ดูโปรไฟล์/ผัง, สร้าง Board/Memories/Capsule ของตน, แก้โปรไฟล์ตัวเอง) และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety; FO ตั้ง/ถอน deny ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role), ระดับ FO/platform เป็นของ SA เท่านั้น (ยืนยัน 2026-12-22)
- OQ-07 URL/export: media/preview/thumbnail URL ที่ออกแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent; export download ตรวจสิทธิ์/ตัดได้ทันทีทุกครั้งที่โหลด (ไม่พึ่ง signed bearer link 7 วัน); ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้ (ยืนยัน 2026-12-22; เหลือกลไก/หลักฐาน Ops/QA)
- OQ-08 sealed Capsule หลังลบ Family: เก็บ Capsule+รายชื่อผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิม Active login เปิดได้เมื่อถึงกำหนดแม้ไม่มี membership ของ Family ที่ลบ; เจ้าของ Active ยกเลิก/ลบก่อนกำหนด; FO/SA ไม่อ่าน body/preview/URL; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ไม่มีผู้รับใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; CAP-33/34 (ยืนยัน 2026-12-22; เหลือกลไก/หลักฐาน)
- Family invariant: Active User ต้องมี Family ใหญ่ ≥1 Family; ถอด membership/ลบ Family ที่ทำให้ Active User เหลือศูนย์ถูกบล็อกจนกว่าจะเพิ่มเข้า Family อื่น (ไม่มี auto-move); pending/unactivated exempt จนกว่า accept/activate; Inactive ก่อนเปิด Active ต้องมี ≥1 Family
- OQ-09 blind restore: FO/SA กู้คืนข้อมูล private ภายใน 30 วันโดยเห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา (ชนิด/วันที่ลบ/เจ้าของ/จำนวน refs) ไม่มีชื่อ/preview/body/สื่อ; restore คืน visibility/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์/admin; audit; เจ้าของกู้คืนของตนได้ (ยืนยัน 2026-12-22; เหลือ authorization/transaction)
- OQ-02 catalog: capability override ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline (`graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read`); ไม่มี content-edit/Profile/Capsule ของคนอื่น/time/privacy; role-only powers (Family settings/membership/role/Owner/creation grant/GB/storage cap/platform role) ไม่อยู่ใน override รุ่นแรก; FO ตั้ง/ถอน allow/deny เฉพาะ non-FO และไม่เกินระดับ/scope, ระดับ FO/platform/Family Owner เป็นของ SA (ยืนยัน 2026-12-22; representation/inheritance/role mapping/revocation ยังเปิด OQ-02)
- Break-glass: ไม่ทำช่องทางในแอปรุ่นแรก (ยืนยัน 2026-12-22); ไม่มี role/ปุ่ม/API ให้ SA/FO อ่าน private; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ (ขอความยินยอมเจ้าของ/คำสั่งศาล); offline infrastructure runbook มี audit/แจ้งเจ้าของ ไม่นับเป็น feature
- OQ-12 backup rotation: 5 weekly snapshots เก็บแต่ละชุด≥30 วัน ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน; RPO≤7วัน/RTOเป้า24ชม.; capacity/operator/restore drill ยังต้องพิสูจน์ Ops20/OQ-11/QA21
- Local commitsอนุญาต: แจ้งงาน → ตรวจ → รายงานก่อนcommit → แจ้งhash/next; ไม่push/PR/ซื้อบริการ
- Worktree OpenCode รอบ 2026-12-19 แยกอยู่และ drafts ยังไม่ตรวจรับ; main เดิน ticket 19 ต่อ; baseline SRS/research/prototypeไม่ใช่current requirements/runtime evidence

## หลักฐาน

MED50 / LB20 / QT26เป็นแผนตรวจรับ ยังไม่มีruntime/device/processing/free-budget fit. แต่ละรอบตรวจlinks/metadata/diffตามscope และตรวจGitสดก่อนรายงานclean/hash. ยังไม่ผ่านPhase0 gate

## จุดเริ่มต่อAPI

[ร่างAPIกลาง](../../docs/api-contract.md) มีguards/error proposals/revision/idempotency/API-C-01–12Planned, [route/action map ร่าง](../../docs/api-action-map.md), [สัญญาต่อ action ร่าง Foundation](../../docs/api-action-contract.md), [รอบ Modules ร่าง](../../docs/api-action-contract-modules.md) และ [Cross-cutting ร่าง](../../docs/api-cross-cutting-contract.md) (idempotency K0–K3/security/rate-limit/paging/errors), [Capability override ร่าง](../../docs/api-capability-contract.md) (OQ-02 catalog/role presets/inheritance/audit/tests CAP-OV-01–12) [API traceability matrix](../../docs/api-trace-matrix.md) ร่าง (API-C/module acceptance→tests+open proofs; §2.1 action-group map; §4 scenario index) [Reference/cleanup/storage ร่าง](../../docs/api-reference-cleanup-contract.md) (OQ-04 refs/cleanup/accounting/backup CLEAN-01–12) และ [Capsule หลังลบ Family/blind restore ร่าง](../../docs/api-capsule-restore-mechanism.md) (OQ-08/OQ-09 CAP-RS-01–08), [Media access URL/export download ร่าง](../../docs/api-access-export-contract.md) (OQ-07 URL-EXP-01–10), [Parameter register ร่าง](../../docs/api-parameter-register.md) (ค่ายืนยัน/ข้อเสนอ/เปิด + PARAM-01–08) และ [Field/ID/revision conventions ร่าง](../../docs/api-field-conventions.md) (FIELD-01–06), [Routing/URL/versioning conventions ร่าง](../../docs/api-routing-conventions.md) (ROUTE-01–05), [Enum/field naming register ร่าง](../../docs/api-enums-fields-draft.md) และ [API freeze checklist](api-freeze-checklist.md) (สรุปช่องว่างก่อน freeze/เงื่อนไขปิด 19) และ [decision brief D1–D6](api-freeze-decisions-brief.md) (ทางเลือก OQ-08 cancel/privacy flow/audit tiers/guard audit/technical/proofs; ยังไม่ตัดสิน). ข้อความ 404/403 หลังlogin ยืนยันแล้ว 2026-12-22: อ่านไม่ได้→“ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”โดยไม่เผยชื่อ/รูป/preview/การมีอยู่; อ่านได้แต่แก้ไม่ได้→“ไม่มีสิทธิ์แก้ไข”; หน้าlogin/activation/คำเชิญคงgeneric. คำเชิญ User เดิมและขอบเขต explicit deny ยืนยันแล้ว 2026-12-22.

19ยังclaimed ต้องปิด product gaps/OQ ที่ค้างก่อน freeze (OQ-02 representation/inheritance/role-preset mapping/revocation/tests, OQ-04 cleanup/retention, OQ-07 mechanism/proof URL/export, OQ-08 mechanism/purge/export/backup proof, OQ-09 authorization/transaction proof, OQ-11 storage/GB, OQ-12 capacity/operator/drill proof, OQ-13 auth library), technical values/TTL/limits/rate-limit/sibling order/storage units/URL/cleanup (ร่างใน [cross-cutting](../../docs/api-cross-cutting-contract.md)), per-action test trace→Ops20/QA21 ต่อ ไม่freezecontractหรือเลือกlibraryจากdraft. 17เว็บปิดตามreview/OTD13; LINEภายหลัง.
