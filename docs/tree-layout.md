# ผังต้นไม้ — สรุปพฤติกรรมและแผนตรวจรับ

> **สถานะเอกสาร (2026-12-26):** v1 frozen specification ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) — เอกสารนี้เป็นข้อกำหนด/แนวทาง ไม่ใช่สถานะงานปัจจุบัน; ถ้อยคำเช่น “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่ freeze” ในเนื้อหาเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze. สถานะ implement และงานที่เหลือดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

อัปเดต 2026-12-19. สถานะ: **สรุปพฤติกรรมที่ผู้ใช้ยืนยันและแผนส่งต่อจาก ticket 12 ไม่ใช่ผลทดสอบ implementation และยังไม่ freeze API/library**. กฎผลิตภัณฑ์อยู่ใน [requirements](requirements.md), [ADR-0014](adr/0014-shared-tree-layout-and-personal-view.md), [ปีเกิด ADR-0015](adr/0015-required-member-birth-year.md) และ [โปรไฟล์ ADR-0016](adr/0016-profile-ownership-and-delegated-editing.md). ตารางตรวจรับเป็นงานที่จะรันภายหลัง ไม่ใช่รายการที่ผ่านแล้ว.

## 1. โมเดลและขอบเขตที่ตกลงแล้ว

- Family เป็นตระกูลอิสระ; กลุ่มย่อยอยู่ภายใน Family. ผังสาขาอิงกราฟเดียวกัน ไม่สร้างสำเนา Member และไม่ใช้รายชื่อสมาชิกกลุ่มเป็นตัวตัดคนออกจากสายสัมพันธ์.
- Root เป็นคนหรือคู่บุคคลต้นสาย ไม่จำเป็นต้องเป็นผู้สร้าง/เจ้าของกลุ่ม: ผังใหญ่ในตัวอย่างเริ่มตา–ยาย สาขา A2 เริ่ม A2. ไม่ hardcode ตัวอย่างหรือจำนวนลูก 8 คน.
- Family Owner ตั้ง root ผังใหญ่; Group Owner ตั้ง root สาขาตน. เลือก Member ใน Family เดียวกัน; เปลี่ยนจุดเริ่มต้นไม่เปลี่ยนความสัมพันธ์/สิทธิ์/สมาชิกกลุ่ม.
- เพิ่มบรรพบุรุษเหนือ root ไม่เปลี่ยน root เอง; generation ยังคำนวณตามกราฟ/override เดิม. ก่อนลบ Member ที่เป็น root ต้องเปลี่ยนทุก root ที่อ้างอิงโดยผู้มีสิทธิ์ก่อนลบ รวม root คู่และการอ้างอิงหลายผัง.
- ตำแหน่งการ์ดเป็นผังร่วม ระบบจัดจากความสัมพันธ์อัตโนมัติ ไม่มี manual card drag ในรุ่นแรก. Zoom/pan/fold เป็นมุมมองส่วนตัว แยก User/Family/บริบทผัง/เครื่อง; ไม่ sync ข้ามเครื่องในรุ่นแรก.
- คนเดียวมีการ์ดเดียวต่อผัง แม้เชื่อมหลายสาย; คู่แต่ละคนมีการ์ด/ป้ายสถานะและลูกเชื่อมตาม parent edges จริง. ผังสาขารวมลูกหลานทุก subtype และคู่ แต่ไม่ไล่ต่อพ่อแม่/พี่น้องของคู่เอง; เปิดบุคคลเหล่านั้นแยกได้.
- แยกประเภทเส้นด้วยรูปแบบและป้าย พร้อม legend ไม่ใช้สีอย่างเดียว. รู้ตัวพ่อแม่แต่ subtype `unknown` ยังมี edge; ไม่รู้ตัวพ่อแม่ไม่มี edge/Member เปล่า.
- พี่น้องเรียงพี่ไปน้อง ซ้ายไปขวา ปรับลำดับผ่านรายการโดยผู้มีสิทธิ์แก้ความสัมพันธ์ ไม่ใช้การลากการ์ด. ชื่อเล่นบังคับ; ปีเกิดต้องกรอกปี พ.ศ. หรือเลือกไม่ทราบอย่างชัดเจน ไม่เดาปี/ไม่แสดงอายุถ้าไม่ทราบ.

## 2. Flows ที่ยืนยันแล้ว

| เหตุการณ์ | พฤติกรรม |
| --- | --- |
| เปิดบริบทผังครั้งแรก | เริ่มที่ root พร้อมคู่/ลูกชั้นถัดไป รุ่นลึกพับพร้อมจำนวนคนที่ซ่อน ขยายทีละชั้นได้ |
| กลับมาภายหลัง | คืน zoom/pan/fold ที่จำไว้ในเครื่องนั้น มีปุ่มกลับจุดเริ่มต้น; ไม่บังคับพับใหม่ทุกครั้ง |
| เพิ่ม/แก้ความสัมพันธ์ | เลือกบุคคล → form/preview → บันทึก → ระบบจัดผังเท่าที่จำเป็น คงคนที่เลือกในหน้าจอ ไม่กลับ root; ไม่รับรองว่าพิกัดคนอื่นคงเดิมทั้งหมด |
| พับกิ่งที่เชื่อมหลายสาย | คนที่ยังมีทางผ่านกิ่งเปิดยังแสดง พร้อมเส้นของทางที่เปิด ไม่ลบข้อมูล/เปลี่ยนมุมมองผู้อื่น |
| ค้นคนในกิ่งพับ | เลือกผล → ขยายเฉพาะทางจำเป็น → focus คนที่เลือก ไม่ขยายทุกกิ่ง |
| ค้นคนนอกสาขา/ไม่เชื่อม root | เปิดมุมมองชั่วคราวที่คนนั้น กลับผังเดิมพร้อมมุมมองเดิมได้ ไม่เปลี่ยน root |
| เปิด Life Book แล้วกลับ | คืน viewport/คนที่เลือกตาม FT-05 และ AC-PP |
| ดูแบบรายชื่อ | ค้นชื่อเล่น/ฉายา กรองรุ่น/สถานะชีวิต เปิด Life Book หรือดูคนนั้นในผังได้ |
| ผังใหญ่แสดงไม่ลื่น | แจ้งและเสนอเลือกสาขา/รายชื่อ/ค้นหา พร้อมบอกว่ายังมีข้อมูลส่วนอื่น ไม่ตัดข้อมูลออกเงียบ ๆ |
| รุ่น override ขัดกับกราฟ | เตือนพร้อมค่าที่คำนวณ ผู้มีสิทธิ์คง override หรือกลับใช้ค่าคำนวณได้ ไม่แก้ทับเอง |
| ส่งออกผัง (Should) | PDF เท่านั้นที่ยืนยัน เลือกทั้งผัง/สาขา/ระดับรุ่น มี preview; ผังใหญ่หลายหน้าพร้อมภาพรวม/จุดเชื่อมและเลขหน้า |

การรายงานข้อมูลที่ยังไม่แสดงไม่ใช่การรับรอง unlimited capacity หรือ free-tier feasibility. Threshold การวาด/โหลดต้องวัดตามอุปกรณ์ก่อนกำหนด ไม่เดาเลข node cap ในเอกสารนี้.

## 3. สิทธิ์และการแก้ข้อมูล

ใช้ [ตาราง roles/actions](permissions.md) เป็นภาพรวม และตรวจสิทธิ์จริงตาม requirements ทุก action. Viewer/ผู้ช่วยโปรไฟล์ไม่รับสิทธิ์แก้ relationships จากสิทธิ์แก้รูป/ประวัติ. การตั้ง root ก็ไม่ให้สิทธิ์แก้ความสัมพันธ์เพิ่ม.

ข้อมูลพื้นฐาน/รูปแก้โดยเจ้าของ ผู้ดูแลแทนก่อนผูกบัญชี หรือผู้ช่วยเฉพาะโปรไฟล์. ผูกบัญชีเจ้าของแล้วพักผู้ช่วยเดิมจนเจ้าของหรือ Super Admin ยืนยันใหม่; Super Admin ย้ายผู้ดูแลแทนก่อนมีบัญชีได้พร้อม audit. User Inactive ไม่ย้ายเจ้าของ/ลบข้อมูลเอง.

โปรไฟล์หรือความสัมพันธ์เดียวกันแก้ซ้อนกันต้องแจ้งข้อมูลล่าสุดและคงฟอร์มให้ทบทวนก่อนบันทึกใหม่ ไม่ทับเงียบ; ก่อนบันทึกซ้ำตรวจสิทธิ์ล่าสุด และความสัมพันธ์ต้องผ่าน graph invariants. ผู้ใช้ยืนยัน UX ของความสัมพันธ์แล้วตาม ADR-0014; ไม่เพิ่มสิทธิ์แก้ graph ให้ผู้ช่วยโปรไฟล์. version/transaction/merge คนละฟิลด์/การเปลี่ยน root พร้อมลบ ส่งต่อ ticket 19 ตาม UX นี้ ไม่ใช้แทน automatic object merge/per-user undo ของ Memory Board.

## 4. แผน navigation/accessibility review

ส่วนนี้แปลง UX-01–UX-06/FT-02/FT-05/FT-08 ที่มีอยู่เป็นรายการออกแบบและตรวจภายหลัง ไม่เพิ่มระดับมาตรฐานหรือเลือก framework.

- [ ] ปุ่มซูม/Fit/center/กลับ root/พับ–ขยายมีชื่อไทยและ accessible name; pan/เลือกคน/จัดลำดับทำได้โดยไม่ต้องลาก ไม่ใช้ hover เป็นทางเดียว.
- [ ] Keyboard เข้าถึง search, filters, คนในรายการ, ปุ่มเปิด Life Book และ form; ไม่มี focus trap; ปิด form/กลับจากหนังสือแล้วมี focus ที่เข้าใจได้. Key bindings รายละเอียดให้ review พร้อม UI ภายหลัง.
- [ ] มีปุ่ม/เมนูที่แตะได้เป็นทางเลือก gesture ด้วย ไม่ถือว่า keyboard อย่างเดียวทดแทน touch drag ครบแล้ว. แนวทางจาก [W3C Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) ตรวจ 2026-12-19.
- [ ] Focus ไม่ถูก toolbar/bottom navigation ที่แอปวางไว้บังจนหมด; ทดสอบเปิดแป้นพิมพ์บนมือถือ. อิง [W3C Focus Not Obscured (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) ซึ่งเป็น AA ไม่ปะปนกับ enhanced AAA.
- [ ] Body ≥16px, targets 48×48px ตามข้อกำหนดโครงการ (ไม่ลดเหลือค่า generic 44px ของ skill), contrast ตาม WCAG 2.2 AA, zoom ข้อความ 200%, reduced motion และคำอธิบายเส้นที่ไม่อาศัยสี.
- [ ] รายชื่อและรายละเอียดความสัมพันธ์มีลำดับอ่าน/ชื่อบุคคลที่ screen reader ใช้ได้ ไม่บังคับอ่านเส้นบน canvas อย่างเดียว; ภาพ fallback/ชื่อเล่น/ปีที่ไม่ทราบยังสื่อความหมาย.
- [ ] ตรวจ loading/empty/no results/permission denied/missing Member/network error/retry/save status. เช่น หากคนที่เลือกถูกลบ ต้องสื่อว่าไม่พบพร้อมทางกลับที่ใช้ได้ ไม่ปล่อยหน้าว่างหรืออ้างว่าบันทึกสำเร็จทั้งที่ล้มเหลว. Microcopy/ตำแหน่ง control เป็น UX draft สำหรับ review.

ตรวจแนวทางเฉพาะเรื่องด้วย skill ui-ux-pro-max (`dragging movements`, `focus not obscured`, domain `ux`) ได้ผลตรงประเด็น; ผล search เป็น input review ไม่ใช่หลักฐานว่าหน้าจอผ่าน a11y แล้ว. Prototype ปัจจุบันเป็น mock ที่ยังลากการ์ดได้ จึงไม่ใช่ acceptance ของ flow auto-only ล่าสุด.

## 5. แผนตรวจรับที่จะส่งต่อ QA

ทุกแถวด้านล่าง: **ยังไม่รัน**. แผน/device matrix/เกณฑ์ release ต้องตรวจรับรวมใน [ticket 21](../.scratch/product-docs/issues/21-testing-accessibility-performance.md). ไม่สร้าง fixture code/test/build ใน Phase 0 นี้.

| ID | ชุดข้อมูล/สถานการณ์ | ผลที่ต้องตรวจ | Requirement/source |
| --- | --- | --- | --- |
| TR-01 | คู่ตา–ยายมีลูก 8 คน เปิดทั้งผัง/สาขา A2 มีชื่อเล่น/ฉายา/ปี พ.ศ./ภาพและคนไม่มีภาพ | Root ถูกบริบท ไม่ใช่ผู้สร้าง; depth ครั้งแรก/จำมุมมองแยกถูกต้อง; Portrait Card/ข้อมูล/fallback ภาพตามข้อกำหนดเดิม | FT-01/02/04/07/08, ADR-0002/0014 |
| TR-02 | เพิ่มบรรพบุรุษเหนือ root และลบคนที่เป็น root หลายผัง | จุดเริ่มต้นคงเดิม; ลบไม่ได้จนทุก reference มี root ที่ใช้ได้; role ถูก scope | FT-04/06, ADR-0014 |
| TR-03 | คู่ปัจจุบัน/อดีตคู่ มีลูกคนละสายและเกิดปีเดียวกัน | Parent edges/ป้าย/ลำดับพี่น้องถูกต้อง ไม่เดาว่าคู่ปัจจุบันเป็นพ่อแม่ทุกคน | FT-03/06, ADR-0003/0014 |
| TR-04 | biological/adoptive/step/foster/known-parent-unknown-type และไม่รู้ตัวพ่อแม่ | เส้น/legend แยกได้ ไม่มี Member เปล่า; ไม่สร้าง step edge จากคู่ใหม่เอง | FT-03/06, ADR-0003 |
| TR-05 | คนเดียวเชื่อมสองสาย พับสลับกิ่ง | การ์ดเดียว คนยังแสดงผ่านกิ่งเปิด จำนวนที่ซ่อนไม่ชวนเข้าใจว่าเป็นบุคคลซ้ำ | FT-03/08, ADR-0014 |
| TR-06 | Search hidden branch/outside branch/disconnected Member แล้วกลับ | ขยายเฉพาะทาง/มุมมองชั่วคราว/คืน viewport ไม่เปลี่ยน root | FT-02/05/08, AC-FT/PP |
| TR-07 | Search ชื่อเล่น/ฉายา กรองรุ่น/living/deceased/unknown | ผลตรงตัวกรอง เปิด Life Book/ผังได้ รวม empty state | FT-05/08, ADR-0014 |
| TR-08 | เพิ่ม/แก้ความสัมพันธ์และ override รุ่น | Preview/graph validation ถูก, auto layout คง selected Member ในจอ, override เตือนไม่ทับเอง | FT-04/06, ADR-0002/0014 |
| TR-09 | self/duplicate/cross-Family/cycle, biological >2 parents และคู่ที่เป็นญาติทางเลือด | ปฏิเสธสิ่งต้องห้าม; warning/confirm ที่อนุญาตตาม ADR ไม่เปลี่ยนเป็น hard block | FT-06, ADR-0003, SEC-01 |
| TR-10 | Viewer, Group Owner อย่างเดียว, Family Editor, Profile Helper | คนไม่มีสิทธิ์แก้ graph ไม่บันทึกได้แม้เรียกตรง; ตั้ง root ถูก scope | FT-06, AC-FT, ADR-0006/0014/0016 |
| TR-11 | Creator caretaker → ผูกเจ้าของ → ยืนยันผู้ช่วย; ย้าย caretaker ก่อนมีบัญชี | เจ้าของ/สิทธิ์พัก/การมอบใหม่/audit ถูกต้อง เครดิต/ข้อมูลเดิมคงอยู่ | PP-06/07, ADR-0016 |
| TR-12 | Owner/helper แก้โปรไฟล์เดียวกัน และ Family Editors แก้ความสัมพันธ์เดียวกันสองอุปกรณ์; ถอนสิทธิ์ก่อน retry | แจ้งข้อมูลล่าสุด คงฟอร์ม ไม่ทับเงียบ ตรวจ graph invariants และไม่เขียนหลังถูกถอนสิทธิ์ | FT-06, PP-06/07, ADR-0014/0016, SEC-01 |
| TR-13 | ปีเกิดจริง/เลือกไม่ทราบ/ไม่ตอบ/ปีเสียชีวิต nullable | ไม่ตอบไม่ผ่าน; ไม่ทราบไม่เดาปี/อายุ ไม่เพิ่มวันเดือนหรือชื่อจริง | PP-03/07, ADR-0015 |
| TR-14 | Deep link เมื่อยังไม่ login/ต่าง Family/ไม่พบ Member | ผ่าน auth และ scope, ไม่เปิดเผย resource ข้าม Family, flow กู้คืนเข้าใจได้ | SEC-01, ADR-0006/0009 |
| TR-15 | Keyboard/single-pointer/48px/text zoom/reduced motion/screen reader | ทำงานหลักผ่าน list/control ได้; อ่าน/โฟกัสถูกต้อง ไม่มี app UI บัง focus จนหมด | UX-01–06, FT-02/05/08 |
| TR-16 | PDF ทั้งผัง/สาขา/ระดับรุ่น/ข้ามหน้า ด้วย Viewer และผู้ไม่มีสิทธิ์เข้า Family | Preview/scope/คำไทย/ภาพ/legend/เลขหน้าอ่านได้; ข้อมูลที่เลือกไม่หาย ไม่รวม private/ต้นฉบับที่ไม่มีสิทธิ์ | FT-08 Should, ADR-0014/0006 |
| TR-17 | Network fail/retry, Member ถูกลบระหว่างดู, Inactive/ถูกถอด Family | สถานะถูกต้อง ไม่บันทึกหลอก/รั่วข้อมูล และเปลี่ยนสิทธิ์ตามกฎเดิม | UX-05, SEC-01, ADR-0013/0016 |
| TR-18 | 100/300/1,000 Member, 10 รุ่น, ญาติหลายคู่/หลายสาย/คนไม่เชื่อม root | วัดเป้า performance และ fallback โดยข้อมูลไม่ถูกตัดเงียบ | AC-FT, NFR-01 |

### วิธีเตรียมหลักฐาน performance (ข้อเสนอวิธีวัด ยังไม่ใช่ผล/เกณฑ์ QA ที่ freeze)

- ใช้ข้อมูลสมมติ 100 คนเป็น regression baseline และ 300/1,000 คนถึง 10 รุ่นเป็นเป้าหลัก; เพิ่มกรณีเกินเป้าเพื่อดู fallback ไม่ตั้ง hard cap 10 รุ่นหรือรับประกันทุกเครื่อง.
- แยกวัดโหลดข้อมูล/layout/render/media และกิจกรรม search/pan/zoom/fold เพื่อไม่เอาแค่เปิดหน้าได้มาอ้างว่าผังลื่น; ทดสอบภาพ/ฟอนต์โหลดช้าและรายชื่อด้วย.
- เป้าเดิม NFR-01: LCP ≤3s p75 simulated mobile 4G, metadata API p95 ≤800ms, interaction ≥30fps. ต้องกำหนด sample count, hardware/browser/throttling และวิธีเก็บ frame/latency ใน ticket 21 ก่อนตัดสินผ่าน ไม่ลดตัวเลขเองเมื่อไม่ผ่าน.
- ตรวจบน viewport 360px และชุดอุปกรณ์ Android/iOS/desktop ที่ QA ยืนยัน; ระบุข้อมูล/commit/เครื่อง/การตั้งค่าและผลดิบทุกครั้ง. ห้ามใช้ผล prototype หรือแค่ FPS desktop แทนมือถือจริง.
- เลข node ที่ render/load, culling/virtualization, ที่คำนวณ layout server/client และ cache เป็นการตัดสินใจทางเทคนิคที่ต้องพิสูจน์; แนวทาง library ที่ผู้ใช้ยืนยัน 2026-12-22 คือ React Flow/ELK (ADR-0035) แต่ยังต้องพิสูจน์ performance/implementation ใน API19/QA21 และไม่ถือว่าผ่านจาก research หรือ prototype.

## 6. งานส่งต่อจาก ticket 12

| เจ้าของงานต่อ | สิ่งที่ต้องรับช่วง | สถานะ |
| --- | --- | --- |
| Ticket 12 / ผู้ใช้ | UX ความสัมพันธ์แก้ซ้อนใช้แจ้งข้อมูลล่าสุด/คงฟอร์มเช่นเดียวกับโปรไฟล์ | ผู้ใช้ยืนยัน yes แล้ว ดู Comments ของ ticket 12 |
| Ticket 19 / API | บังคับ ownership/helpers/root scope, version/transaction/idempotency; root replacement/deletion races, sibling order persistence และ binding User transitions | มี behavioral inputs; contract ยังไม่ freeze |
| Ticket 14 / realtime | ความเปลี่ยนแปลง graph/permission ที่ต้องสะท้อนถึงคนดู, revoke/reconnect; แยกจาก board-object merge/undo | ยังเปิดตาม dependencies |
| Ticket 21 / QA | รับแผน TR-01–18, device matrix/methodology/evidence และ thresholds ที่ไม่ถูกวัดใน Phase 0 | ยังไม่รันทดสอบ |
| Ticket 23 / media | Portrait/card source references, consent/reuse และ visibility ของรูปที่ใช้ใน PDF | รับกฎสิทธิ์ผัง ไม่ freeze media lifecycle แทน |

ไม่มีคำตอบ server/client layout, schema/ETag หรือ library ที่ตัดสินใจแฝงในแผนนี้. การปิด [ticket 12](../.scratch/product-docs/issues/12-tree-layout-scale.md) เป็นการปิดขอบเขตพฤติกรรม/เอกสารพร้อมส่งต่อเท่านั้น ไม่ใช่การผ่าน QA/benchmark/Phase 0 gate; contracts, feasibility และหลักฐาน runtime ยังต้องทำตาม tickets ปลายทางและ pre-implementation discussion.
