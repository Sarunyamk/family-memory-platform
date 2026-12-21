# คำถามที่ยังเปิดก่อน implementation

> **Active23 — media/storage:** รูปmain2048px/2MBและvideo100MB/10นาทียืนยันแล้ว ADR-0032. input≤20MB/ภาพนิ่งเท่านั้นยืนยันแล้ว ไม่รับanimated/RAW รอsupported formats/decoded bounds/output quality/GBรวม/รายละเอียดmetadata/เปลี่ยนaudience/tagging/queryใน [media](media.md)/[quotas](quotas.md). สรุปหลังcompactใน [.scratch/product-docs/HANDOFF.md](../.scratch/product-docs/HANDOFF.md);OD17ยังไม่ตอบวัน/หน้าแรก.

> **Capsule ปิดรอบโมเดลแล้ว:** 18 resolved ตาม ADR-0027/0028/0029 และ [สเปก](time-capsule.md)/CAP-01–32/TC-AC trace ยังไม่รันจริง งาน contract/Media/ops/QA รับต่อ. Active23 Media/Life Book; 17 OD บนเว็บopenพักคำถามวันเหตุการณ์/หน้าแรก ไม่เปิดคำถาม Capsule เดิมซ้ำ.

> **คำชี้แจงล่าสุด 2026-12-21:** OD บนเว็บ/Time Capsule พัฒนาหลัง main features; เฉพาะ LINE ทีหลัง. ยังวางแผนเอกสารได้ ไม่พักคำถาม OD ทั้งโมดูลตามการตีความเดิม ดู ADR-0026. Active: 18 Capsule.

> **ข้อกำหนดปัจจุบัน 2026-12-20:** [ticket 15 Memories](../.scratch/product-docs/issues/15-living-stories-model.md) ปิดรอบโมเดล/พฤติกรรมแล้ว: 5 หมวด/3 ธีม/อัลบั้ม-ภาพเป็นฉาก, ผู้ชม Family/หนึ่งกลุ่ม, Like และ lifecycle ตาม [ADR-0024](adr/0024-memories-audience-and-likes.md). แผน MM-01–18 และ ST mapping อยู่ใน [สเปก](stories.md) ยังไม่รันจริง; API/Media/ops/QA ยังต้องปิดรายละเอียด ไม่ใช่ Phase 0 exit.

ปรับปรุง: 2026-12-19 — ดัชนีนี้แยกข้อกำหนดที่ยังไม่ตัดสินใจออกจาก [requirements](requirements.md) ไม่ใช่คำตอบหรือการ reopen tickets ที่ resolved แล้ว สถานะงานจริงยังอยู่ใน tickets; `Question`/`Progress` เก่าใน resolved tickets เป็นประวัติ

คลังและreuseยืนยัน [ADR-0033](adr/0033-media-library-visibility-and-bounded-reuse.md): เห็นเฉพาะไฟล์ที่เข้าถึงได้ปัจจุบัน ผู้ชมปลายทางต้องไม่เกินต้นทาง; group-only→Family Boardปฏิเสธ ไม่ข้ามCapsuleเวลา. upload audienceตามพื้นที่/placeholderเมื่อถอนสิทธิ์ยืนยันแล้ว Profile sourceยืนยันADR-0034แล้ว คลังไม่เปิดเปลี่ยนaudienceโดยตรงยืนยันแล้ว ซ่อนsourceโดยuploader/FOที่เห็นหลังยืนยันยืนยันแล้ว แสดงกลับทั่วไปตามสิทธิ์/ไม่ข้ามconsent holdยืนยันแล้ว คลังไม่มีdirect source-deleteยืนยันแล้ว OQ-04ยังเปิดcleanup lifecycle/retention schedule ไม่ปิดทั้งmatrix.

ผู้เพิ่มไฟล์/FOที่มีสิทธิ์เห็นแก้ข้อมูลประกอบได้ และแทนรูปBoard/MemoriesเฉพาะจุดตามADR-0033ยืนยันแล้ว ไม่ขยายสิทธิ์ต้นทางจากreuse. upload audienceตามพื้นที่และplaceholderเมื่อถอนสิทธิ์ยืนยันแล้ว Profile source/LifeBookรวมอัตโนมัติยืนยัน [ADR-0034](adr/0034-profile-image-sources-and-derived-life-book.md) แล้ว ลำดับวันที่/ไม่ทราบวันที่ท้ายและรวมคลังยืนยันแล้ว ถอดแท็กตนยืนยันแล้ว ป้องกันแท็กกลับMemoriesเดิมยืนยันแล้ว กดอนุญาตโดยเจ้าตัวยืนยันแล้ว metadataแก้ชนแจ้งล่าสุด+คงinputยืนยันแล้ว เพิ่มไฟล์ผ่านพื้นที่ต้นทางเท่านั้นยืนยันแล้ว รูปซ้ำเลือกใช้เดิม/ใหม่ตามสิทธิ์ยืนยันแล้ว ได้30บัญชี/12คนคาดใช้งานจริงแล้ว เริ่มต้น1Familyใหญ่/อาจ3กลุ่มย่อยยืนยันแล้ว จำนวนรูป/วิดีโอเริ่มต้นผู้ใช้ยังไม่ทราบ ไม่บล็อกเอกสารอื่น/ไม่ตั้งforecastแทน. คลังไม่มีปุ่มเปลี่ยนsource audienceยืนยันแล้ว สิทธิ์ซ่อนsourceหลายจุดยืนยันแล้ว แสดงกลับทั่วไปตามสิทธิ์/consent holdยืนยันแล้ว คลังไม่มีdirect source-deleteยืนยันแล้ว วันที่ไฟล์แยกMemoriesEventDateยืนยันแล้ว ชื่อ/วันที่/แท็กsourceoptionalยืนยันแล้ว คิวมือถือ/processing/cleanupและงานAPI/QAอยู่ [ผลทบทวน23](../.scratch/product-docs/media-life-book-review.md).

## 1. ข้อขัดแย้งและรายละเอียดข้ามโมดูล

แต่ละประเด็นต้องบันทึกคำตอบใน ticket ที่ระบุและอัปเดต ADR/requirements ที่เกี่ยวข้อง เมื่อคำตอบเปลี่ยนกฎที่เคยยืนยันต้องระบุว่าแทนที่ข้อใด ผู้ใช้ตัดสินใจเรื่องพฤติกรรม/สิทธิ์; agent เตรียมตัวเลือกและหลักฐานทางเทคนิค

| ID | คำถามและหลักฐานที่ยังไม่ตรง/ไม่ครบ | ที่รับคำตอบ | ผู้ตัดสินใจ / ช่วงที่ต้องปิด |
| --- | --- | --- | --- |
| OQ-02 | เจ้าของ/ผู้ดูแลแทน/ผู้ช่วย/lifecycle และ UX ข้อมูลโปรไฟล์/ความสัมพันธ์แก้ซ้อนยืนยันแล้วใน ADR-0014/0016; version/transaction ส่งต่อ contracts. ประเด็นเดิม deny ข้าม scope/Editor ที่เห็น private ผ่าน allowlist แก้ได้หรือไม่ยังเปิด | [API/authorization contract](../.scratch/product-docs/issues/19-api-contract.md), ประกอบ [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md); input จาก [ผังที่ปิดแล้ว](../.scratch/product-docs/issues/12-tree-layout-scale.md) | ผู้ใช้/agent ตามประเด็น / ปิด authorization ตาม dependencies ก่อน freeze |
| OQ-03 | Default visibility `family` แต่ Group Editor สร้างเนื้อหาได้เฉพาะกลุ่ม: UI ค่าเริ่มต้น/ตัวเลือกที่ไม่มีสิทธิ์เป็นอย่างไร; prototype ปรับตามสิทธิ์อยู่แล้วแต่ยังไม่ใช่ decision ใหม่ | [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md), [Story](../.scratch/product-docs/issues/15-living-stories-model.md) และ API | ผู้ใช้ / ก่อนสร้างเนื้อหา |
| OQ-04 | Member Profile/ผังเห็นทั้ง Family แต่ Media มี visibility: Profile sourceทั้งFamily/reuseไม่ขยายผู้ชม/placeholderยืนยันแล้ว; คลังไม่เปลี่ยนaudienceโดยตรง/ซ่อนแสดงกลับยืนยันแล้ว คลังไม่มีdirect source-deleteยืนยันแล้ว เหลือcleanup/retention schedule/mapping contractรายละเอียด | [R2/media research](../.scratch/product-docs/issues/04-r2-media.md) สำหรับข้อเท็จจริง, [วัตถุบอร์ด](../.scratch/product-docs/issues/13-board-object-model.md)/[Story](../.scratch/product-docs/issues/15-living-stories-model.md)/API สำหรับคำตอบผลิตภัณฑ์ | ผู้ใช้ + agent เสนอตารางสิทธิ์ / ก่อน schema Media และ reuse |
| OQ-05 | Life Bookรวมโปรไฟล์+Memoriesที่แท็กMemberอัตโนมัติยืนยันแล้ว ไม่จัดบทแยก; ลำดับEvent Date/รวมคลังยืนยันแล้ว ถอดแท็กตนยืนยันแล้ว ป้องกันแท็กกลับเดิมยืนยันแล้ว กดยินยอมโดยเจ้าตัวยืนยันแล้ว metadataแก้ชนยืนยันแล้ว ทางอัปโหลดต้นทางเท่านั้นยืนยันแล้ว รูปซ้ำเลือกใช้เดิม/ใหม่ยืนยันแล้ว ได้30บัญชี/12คนคาดใช้งานจริงแล้ว เริ่มต้น1Familyใหญ่/อาจ3กลุ่มย่อยยืนยันแล้ว รูป/วิดีโอเริ่มต้นยังไม่ทราบ เดินวันที่sourceแยกMemoriesEventDateยืนยันแล้ว ชื่อ/วันที่/แท็กsourceoptionalยืนยันแล้ว เดินprocessing/query/เทียบprecisionตามreviewต่อ | [ความทรงจำ คลังสื่อ และ Life Book](../.scratch/product-docs/issues/23-memory-media-life-book.md); API รับผลรวม | ผู้ใช้ / ก่อน freeze data model; สร้าง ticket แล้ว ยังไม่เลือกคำตอบ |
| OQ-07 | Access URL media ≤5 นาที, export link 7 วัน และ requirement revoke ทันที: กลไกเข้าถึง/เพิกถอนและช่วงเวลาค้างของ URL ที่ออกแล้วคืออะไร | [API contract](../.scratch/product-docs/issues/19-api-contract.md), [ops](../.scratch/product-docs/issues/20-ops-go-live.md), media research | ผู้ใช้ยืนยันผลกระทบ + agent เสนอวิธี / ก่อนออกแบบ download/export |
| OQ-08 | Sealed Capsule ต้องเก็บหลัง Family ลบ แต่ผู้รับอาจไม่มี membership; ใครเปิดได้อย่างไร ผู้ส่งถอนหลัง seal ได้เมื่อไร และ export/backup ป้องกันเปิดก่อนเวลาอย่างไร | [Time Capsule](../.scratch/product-docs/issues/18-time-capsule.md) | ผู้ใช้ / ก่อน Capsule schema และ purge/export ที่เกี่ยวข้อง |
| OQ-09 | กฎ Inactive/ถอด Family/group leave และข้อมูล/เครดิตที่คงไว้ยืนยันแล้ว; ยังต้องกำหนด restore private โดย Owner โดยไม่เห็น body | [ops](../.scratch/product-docs/issues/20-ops-go-live.md) และ [API](../.scratch/product-docs/issues/19-api-contract.md) | ผู้ใช้ยืนยัน UX ที่จำเป็น + agent ร่างวิธี / ก่อน restore implementation |
| OQ-11 | งบ 0 บาทยืนยันแล้ว แต่ R2 มี allowance/ส่วนเกินและยังไม่พบ hard cap ที่รับรองบิลศูนย์; ต้องหาทาง storage/quotas ที่ผ่านเงื่อนไข และตรวจความพร้อมจริงโดยไม่เปิด paid subscription | [ผลวิจัย media](../.scratch/product-docs/research/04-r2-media.md), [Memory/Media](../.scratch/product-docs/issues/23-memory-media-life-book.md) และ [ops](../.scratch/product-docs/issues/20-ops-go-live.md) | Agent เตรียมข้อเท็จจริง/ทางเลือก ผู้ใช้ยืนยันผลต่อการใช้งาน / ก่อนเลือกบริการ |
| OQ-12 | ADR-0007 กำหนด backup 30 วันพร้อม weekly×4 ซึ่งไม่ให้ช่วงอายุสำเนาเท่ากันตลอดเวลา ต้องตกลง rotation ตามอายุ/จำนวนจุดกู้ พร้อมพื้นที่และ operator โดยไม่ลด retention เอง | [ผลวิจัย ops](../.scratch/product-docs/research/06-ops-backup.md), [operations](../.scratch/product-docs/issues/20-ops-go-live.md) | ผู้ใช้ยืนยันนโยบาย + agent ร่างวิธีกู้ / ก่อน backup implementation |
| OQ-13 | วิธีเข้าใช้เลือกแล้วตาม ADR-0009: local invite + passphrase + session ไม่ผูก email/LINE; ยังต้องพิสูจน์ baseline auth รองรับ no-email credential/roles/revocation ได้จริงหรือเสนอ integration ทางเลือก โดยไม่บังคับอีเมล/เลือก library ก่อนรอบที่ตกลง | [authentication](authentication.md), [บัญชี/คำเชิญ](../.scratch/product-docs/issues/11-auth-invite-multifamily.md) และ API | Agent ตรวจความเข้ากันได้เมื่อเลือก library หลังเอกสารพร้อม / ก่อน implementation ที่เกี่ยวข้อง |

### ประเด็นที่ยืนยันแล้ว

Ticket 15 resolved รอบ [Memories](stories.md): 5 หมวด/3 ธีม/สองรูปแบบ, ผู้ชม/การเปลี่ยนผู้ชม, Like ตามสิทธิ์และ lifecycle ยืนยันแล้ว ตาม ADR-0021/0022/0024. MM-01–18/ST trace ครบ 20 กรณี Planned ไม่ใช่ผลรันหรือ Phase exit. API 19/Media 23/Ops 20/QA 21 ยังรับ contract/limits/source/retention/atomicity/a11y/runtime ต่อ. Ticket 16 resolved เพราะผู้ใช้ตัด Legacy ออกตาม ADR-0025 ไม่มีคำถามสูตรอาหาร/ผู้ถ่ายทอดค้างในผลิตภัณฑ์แล้ว.

Ticket 14 resolved ด้านพฤติกรรมและ logical architecture: ส่วนกลางยืนยันสิทธิ์/saved, active edit ทีละคนต่อชิ้น, presence ชั่วคราว, draft ≤24 ชั่วโมง, Undo/Redo ตาม coverage/history/หน่วย gesture ที่ยืนยัน ใช้ [collaboration](board-collaboration.md)/ADR-0019/0020/[logical contract](board-realtime-contract-draft.md). 19/20/21 ยังต้องปิดค่าพารามิเตอร์/API/persistence/retention/expiry/free-tier inputs และพิสูจน์ multi-client; ไม่ถือว่าผ่าน Phase 0 gate หรือเลือก library/provider. ถัดไป ticket 15 Stories ไม่เปิดถาม semantics บอร์ดเดิมซ้ำ.

Ticket 13 resolved เฉพาะโมเดลบอร์ด/UX: [boards](boards.md) และแผน [MBT-01–29](board-acceptance.md) ที่ยังไม่รันระบบจริง รวมแท็กอิงโปรไฟล์ปัจจุบัน/เปิด Life Book/placeholder. รูปโปรไฟล์เห็นทั้ง Family ตามเดิม; คำถาม Q2 รูปแปะบอร์ดมีการถามกลับเรื่อง profile จึงต้องยืนยันขอบเขต media matrix ใน OQ-04/ticket 23/19 ก่อน freeze ไม่ถือว่าปิดสิทธิ์ต้นทาง Media/consent ทั้งระบบ. งานถัดไป realtime ticket 14.

บอร์ด: [ADR-0017](adr/0017-family-board-space-and-object-ownership.md) ยืนยันพื้นที่รวมของ Family ไม่มีบอร์ด private/group; ทุกสมาชิกรวม Viewer สร้างบอร์ด/เพิ่มและแก้วัตถุตนได้ ผู้สร้างบอร์ดแก้ทุกชิ้น; ผู้สร้างและ Family Owner จัดตำแหน่ง/ขนาดแผ่นได้. ไม่ถามสิทธิ์เหล่านี้ซ้ำ. OQ-02/03 ส่วน private/group-default จึงไม่ใช้กับ Board; โมดูลอื่นและ contract ยังต้องปิด. ผู้ใช้ยืนยันหลัก explicit deny เหนือ grant แต่ scope/representation ส่งต่อ API ไม่ถือว่าทำเสร็จใน mock.

OQ-10 ปิดพฤติกรรมผังแล้วใน [ticket 12](../.scratch/product-docs/issues/12-tree-layout-scale.md): [สเปก/แผนตรวจรับ](tree-layout.md) และ ADR-0014–0016 รวม UX conflict ของความสัมพันธ์ที่ผู้ใช้ยืนยันล่าสุด. version/transaction/media references และหลักฐาน benchmark ส่งต่อ tickets 14/19/21/23 ไม่ใช่คำถามผังที่ต้องถามซ้ำหรือผลทดสอบผ่าน.

OQ-01 ปิดขอบเขต self-profile แล้วตาม [ADR-0008](adr/0008-viewer-self-member-profile-edit.md) และกฎเจ้าของ/ผู้ช่วยเฉพาะโปรไฟล์ตาม [ADR-0016](adr/0016-profile-ownership-and-delegated-editing.md); ไม่ให้สิทธิ์แก้ relationships จาก self-profile/helper. วงจรบัญชีปิดแยกใน ticket 11; capability precedence ยังคง OQ-02/API contract.

พฤติกรรม login และ initial admin ของ OQ-06/OQ-13 ยืนยันแล้วผ่านการมอบหมายจากผู้ใช้และคำตอบผู้ดูแลคนเดียว ดู [ADR-0009](adr/0009-local-invite-login-and-device-sessions.md); แถวที่ยังอยู่ด้านบนระบุเฉพาะคำถาม/หลักฐานที่ยังค้าง ไม่กลับไปถาม OTP/LINE/public dropdown ซ้ำ

OQ-09 ส่วน Inactive ยืนยันว่าไม่ลบอะไรตาม [ADR-0010](adr/0010-account-deactivation-preserves-family-data.md); OQ-06 ส่วน single-use creation grant และ eligibility ของผู้เคยเข้าร่วมยืนยันตาม [ADR-0011](adr/0011-single-use-additional-family-creation-grants.md) แล้ว อย่าถามซ้ำหรือรวม Inactive กับ leave/delete

OQ-06 policy บัญชีครบแล้ว: grant ไม่หมดอายุเอง, ป้องกัน Active Super Admin คนสุดท้ายตาม [ADR-0012](adr/0012-last-active-super-admin-protection.md), ไม่มี self-leave Family แต่ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงอยู่ตาม [ADR-0013](adr/0013-family-membership-and-group-exit.md) ดู [account lifecycle](account-lifecycle.md); infrastructure recovery/runbook และการพิสูจน์ integration ยังคงอยู่ใน ops/API ไม่ใช่คำถามบัญชีที่ต้องถามผู้ใช้ซ้ำ

## 2. งานที่ยังเปิดใน tracker

มี ticket เพิ่มสำหรับ Memory/Media/Life Book แล้ว; สถานะสรุปล่าสุดอยู่ใน [STATUS](STATUS.md) และต้องอ่าน dependencies/สถานะปัจจุบันจากไฟล์ ticket โดยตรง ไม่ใช้จำนวนจาก snapshot เก่าเลือกงาน

| ประเภท | งานที่ยังเปิด | ผลที่ต้องได้ |
| --- | --- | --- |
| คุยกับผู้ใช้ | [Media/quotas — active](../.scratch/product-docs/issues/23-memory-media-life-book.md), [On This Day — พักคำถาม](../.scratch/product-docs/issues/17-on-this-day-line.md) | ผู้ใช้แทรกข้อจำกัดรายบุคคล/ขอเพิ่ม; OD ยังไม่ตอบ Event Date/หน้าแรก, Capsule ปิดโมเดลเดิมแต่รับ quota addendum; LINE ภายหลัง |
| คุยกับผู้ใช้ | [Memory/Media/Life Book](../.scratch/product-docs/issues/23-memory-media-life-book.md) | Tagging, Life Bookมุมมองรวม/ธุรกรรมแท็กกลับ/รายละเอียดquery และรายละเอียดmedia visibility/reference; เป็น dependency ของ API contract |
| คุยกับผู้ใช้ | [Story](../.scratch/product-docs/issues/15-living-stories-model.md), [Legacy](../.scratch/product-docs/issues/16-family-legacy.md), [On This Day/LINE](../.scratch/product-docs/issues/17-on-this-day-line.md), [Capsule](../.scratch/product-docs/issues/18-time-capsule.md) | โมเดล/สถานะ/UX/acceptance ครบทุกโมดูล |
| Agent ร่างให้ผู้ใช้พิจารณา | [API](../.scratch/product-docs/issues/19-api-contract.md), [operations/go-live](../.scratch/product-docs/issues/20-ops-go-live.md), [QA/delivery](../.scratch/product-docs/issues/21-testing-accessibility-performance.md) | Contract, env/backup/restore/runbooks, เกณฑ์ทดสอบและ Definition of Done |

คำตอบผู้ใช้ล่าสุด: งบบริการตั้งต้น 0 บาท, เว็บครอบครัวใช้ฟรี/ไม่ใช้ library เสียเงิน, pilot ประมาณ 10 คนพร้อมกันและต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกัน ดู [requirements](requirements.md) และ Comments ของ map บัญชีทั้งหมดประมาณ30/คนคาดใช้งานจริง12 (ไม่ใช่concurrent)แล้ว; เริ่มต้น1Familyใหญ่/อาจ3กลุ่มย่อยยืนยันแล้ว; จำนวนคนในกลุ่มเมื่อจำเป็น, viewersพร้อมกันเพิ่ม, ปริมาณไฟล์จริง (ผู้ใช้ยังไม่ทราบและให้เดินเอกสารต่อ ไม่ถามซ้ำตอนนี้) และเจ้าของ operations ยังต้องคุยก่อนเลือกบริการถาวร; research ต้องตรวจว่า free tier ทำ requirement ได้จริง ผล research ที่ resolved เป็น input ไม่ใช่หลักฐานอนุมัติ provider หรือยืนยัน install/build ผ่าน

Research ที่เสร็จแล้ว: [R2/media](../.scratch/product-docs/research/04-r2-media.md), [LINE/งานตามเวลา](../.scratch/product-docs/research/05-line-cron.md), [backup/ops](../.scratch/product-docs/research/06-ops-backup.md) LINE ไทยฟรี 300 ข้อความ/เดือนอาจไม่พอ daily digest ถึง 10 คน; มี Schedules beta ใหม่ที่ต้องประเมินแยกจาก legacy Cron; ข้อมูลเหล่านี้ส่งต่อการตัดสินใน tickets On This Day/ops ไม่เปลี่ยนพฤติกรรมส่งเอง

## 3. เอกสารและหลักฐานที่ยังต้องผลิต

- Architecture/data model รวม scoped roles/capabilities, Group, Invitation, Memory และ media references; ห้ามคัด logical schema เก่าที่ขัด ADR มาใช้
- API และ environment contract ปัจจุบันแทน Supabase/lease assumptions เดิม
- UX flows จริงของ login/invite, สร้าง/สลับ Family, แก้ Member, จัดการกลุ่ม/สิทธิ์, upload, privacy requests และ Should features; [prototype limitations](../prototype/README.md) ยังมีหลายรายการที่ไม่ได้ทำ
- FR/AC → implementation ticket → test → milestone; device/performance matrix, multi-client/security/a11y tests และ restore drill ที่รันจริง
- Dependency/provider verification ก่อน pin และหลักฐาน build/test เมื่อได้รับงาน implementation; รอบจัดเอกสารไม่ได้ทำ research ซ้ำหรือรัน prototype tests

การ reconcile เอกสารเสร็จไม่เท่ากับการปิดคำถามเหล่านี้ งานบัญชี/คำเชิญและ research พื้นฐานปิดแล้ว ขั้นถัดไปเลือก frontier ปัจจุบัน (เลขแรกคือผังต้นไม้) และคุย Memory/Media/Boards ตาม [แผนก่อน coding](../.scratch/product-docs/pre-code-plan.md)
