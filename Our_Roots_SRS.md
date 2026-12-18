# Our Roots — Software Requirements Specification

Family Memory Platform • ฉบับส่งต่อ AI Agent

Version 1.0 Draft \| 17 ธันวาคม 2569 \| ภาษาไทย + Technical English

เป้าหมาย: เก็บเรื่องราวของวันนี้ให้เป็นความทรงจำของวันพรุ่งนี้ ผ่านแผนผังตระกูลแบบการ์ดไพ่ หนังสือชีวิต บอร์ดความทรงจำ และภาพยนตร์ครอบครัว

## สถานะและวิธีใช้เอกสาร

Must = เงื่อนไขบังคับสำหรับ MVP; Should = หลัง MVP; Proposed = แนวทางออกแบบที่เสนอให้ Agent ตรวจสอบก่อนลงมือ ไม่ใช่ข้อกำหนดที่เจ้าของผลิตภัณฑ์ยืนยันทั้งหมด

เอกสารนี้เป็นแหล่งอ้างอิงหลักสำหรับวางแผนและพัฒนาโปรเจกต์ใหม่ ไม่เชื่อมกับ Recipe Book เดิม ให้สร้าง repository ใหม่ และใช้ข้อมูลสมมติในการทดสอบเท่านั้น

## สารบัญ

**1** ขอบเขตและลำดับความสำคัญ

**2** ผู้ใช้และ UX / Design system

**3** Family Tree และตัวอย่างภาพ

**4** Personal Profile

**5** Memory Boards

**6** Living Stories

**7** Should-have features

**8** Architecture และ Tech Stack

**9** Data model และ business rules

**10** API และ security

**11** Media / operations / performance

**12** Roadmap และ testing

**13** คำสั่งส่งต่อ AI Agent

# 01 ขอบเขตและ Priority

| Priority | Feature                                  | Release    |
| -------- | ---------------------------------------- | ---------- |
| Must     | Family Tree + Family Card representation | MVP        |
| Must     | Personal Profile แบบหนังสือ              | MVP        |
| Must     | Memory Boards หลายบอร์ด                  | MVP        |
| Must     | Living Stories แบบฟิล์ม                  | MVP        |
| Must     | Auth, family access, media, backup       | Foundation |
| Should   | Family Legacy                            | R1.1       |
| Should   | On This Day + LINE opt-in                | R1.2       |
| Should   | Time Capsule                             | R1.2       |

## ขอบเขตที่ยังไม่ทำ

Family Pok Deng, สำรับไพ่สำหรับเล่นเกมเต็มรูปแบบ, public social network, AI portrait generation อัตโนมัติ, multiplayer editing แบบ CRDT, native mobile app, video rendering/export ไม่รวมใน MVP; การ์ดบุคคลบน Family Tree เป็น Must ไม่ใช่โมดูลเกม

## ตัวชี้วัดความสำเร็จ (Proposed)

สมาชิกเปิดดูผัง ค้นหาญาติ และอ่านเรื่องราวได้เองบนมือถือ; ผู้แก้ไขสร้างบอร์ดหรือเรื่องเล่าได้โดยไม่ต้องใช้เครื่องมือภายนอก; ข้อมูลและไฟล์สื่อยังเข้าถึงได้เมื่อกลับมาเปิดใหม่ และไม่มีการรั่วไหลข้ามครอบครัว

## Roles

| Role          | สิทธิ์                                                             |
| ------------- | ------------------------------------------------------------------ |
| Owner         | จัดการครอบครัว เชิญสมาชิก โอนสิทธิ์ export และลบตามนโยบาย          |
| Editor        | เพิ่ม/แก้ไขสมาชิก ความสัมพันธ์ บอร์ด เรื่องเล่า และสื่อที่มีสิทธิ์ |
| Viewer        | อ่านเนื้อหาที่อนุญาต ไม่แก้ไข                                      |
| Member record | บุคคลในผัง ไม่จำเป็นต้องมีบัญชี User                               |

ทุกผู้ใช้ต้องได้รับเชิญก่อนเข้าครอบครัว; อนุญาตหลายครอบครัวต่อบัญชี แต่ MVP เริ่มกับครอบครัวเดียวใน UI. Guest public link ปิดไว้ก่อน

# 02 Mobile-first UX และ Design System

**UX-01** ผู้ใช้หลักอายุ 30–70 ปี ใช้มือถือเป็นหลัก; ภาษาไทยเป็น default, ไม่บังคับเรียนรู้ gesture เพียงอย่างเดียว

**UX-02** ตัวอักษรเนื้อหาอย่างน้อย 16px แนะนำ 17–18px, touch target 48×48px, contrast ตาม WCAG 2.2 AA, รองรับ text zoom 200%

**UX-03** ทุก gesture ต้องมีทางเลือกปุ่ม เช่น +/−, Fit, ย้อนกลับ, เลื่อนหน้า, ย้ายวัตถุด้วยเมนู; ไม่ใช้ hover เป็นทางเดียว

**UX-04** Bottom navigation: หน้าหลัก / ตระกูล / บอร์ด / เรื่องเล่า / เพิ่มเติม; แสดงชื่อเมนูภาษาไทยพร้อมไอคอน

**UX-05** แสดง loading, empty, error, offline และ retry ชัดเจน; แจ้งสถานะบันทึก; ยืนยันก่อนลบ; มี undo เมื่อเหมาะสม

**UX-06** เคารพ prefers-reduced-motion; ไม่เล่นเสียงอัตโนมัติ; ภาพมี alt text, วิดีโอมี caption หรือ transcript เมื่อมีข้อมูล

## Visual direction: Modern Heritage

| Token              | ค่าเสนอ                                                     |
| ------------------ | ----------------------------------------------------------- |
| Background / Paper | \#F7F3E9 / \#FFFCF4                                         |
| Ink / Forest       | \#263B31 / \#355748                                         |
| Gold / Accent      | \#A17C42 / \#80443C                                         |
| Typography         | Noto Sans Thai สำหรับเนื้อหา; serif สำหรับหัวข้อที่อ่านง่าย |
| Cards              | งาช้าง กรอบทองบาง รูปเหมือนบุคคลจริง ไม่ใช่การ์ตูนเด็ก      |
| Motion             | 150–300ms สำหรับ UI; เปิดหนังสือและฟิล์มแบบลด motion ได้    |

หน้าหลักแสดงภาพความทรงจำเด่น ปุ่มเข้า Family Tree และบอร์ด/เรื่องเล่าล่าสุด ไม่ใช้หน้าตา admin dashboard; ให้ Agent ทำ mock UI ก่อนลง schema รายละเอียด

# 03 Family Tree + Portrait Cards (Must)

![ภาพอ้างอิงแผนผังตระกูลจากผู้ใช้](assets/image1.png)

ภาพอ้างอิงที่ผู้ใช้ส่ง: แนว The Williamson (ภาพขนาดเล็ก ไม่ยืนยันต้นฉบับหรือผู้สร้าง) ใช้เป็นทิศทางการจัดวางเท่านั้น ไม่คัดลอกงานออกแบบ

## ตัวอย่างใหม่: ผังแบบการ์ดไพ่

![ตัวอย่างแผนผังตระกูลแบบการ์ดไพ่](assets/image2.png)

Concept diagram สร้างใหม่เพื่ออธิบาย layout; ใช้ภาพแทนบุคคลชั่วคราว ไม่ใช่ภาพ Portrait จริง. เส้นคู่สมรสแยกจากเส้นบิดามารดา–บุตร

# 03 Family Tree — Functional requirements

**FT-01** แสดงสมาชิกเป็นการ์ดไพ่แนว realistic heritage: ภาพจริงหรือภาพ stylized ที่ยังคงลักษณะมนุษย์ ชื่อ/ชื่อเล่น ปีเกิดตามข้อมูล; ไม่บังคับใส่อันดับไพ่ตามลำดับอาวุโส

**FT-02** Infinite canvas: pan, pinch zoom, +/−, fit all, center selected, ค้นชื่อและ focus; overview แสดงกิ่ง/ชื่อ, zoom ใกล้แสดงภาพและรายละเอียด; viewport ไม่ตัดสมาชิก

**FT-03** แสดง parent-child และ partner ด้วยเส้นต่างประเภท; พี่น้องคำนวณจาก parent ร่วมกัน; รองรับ parent ไม่ทราบข้อมูล, adoption, step-parent, อดีตคู่สมรส โดยไม่บังคับเพศหรือสถานะ

**FT-04** จัดผังตามรุ่นอัตโนมัติด้วย ELK; Editor ปรับตำแหน่งและบันทึก layout แยกจาก relationship; ปุ่ม reset layout ไม่แก้ข้อมูลจริง

**FT-05** แตะการ์ดเปิด Profile Book; ย้อนกลับแล้วคืน zoom/viewport เดิม; ค้นหาบุคคลที่ยังไม่ได้เชื่อมกับผังได้

**FT-06** Editor เพิ่ม/แก้ไขสมาชิกและความสัมพันธ์ผ่าน form ที่อ่านง่าย; server ป้องกัน self-link, duplicate edge และวงจร parent ancestry; แสดงข้อความผิดพลาดชัดเจน

**FT-07** เก็บ original portrait และภาพการ์ดแยกกัน; อัปโหลดภาพที่สร้างจากเครื่องมือภายนอกได้; ต้องขออนุญาตบุคคลที่เกี่ยวข้องและระบุภาพที่ผ่าน AI; ไม่เรียก AI API ใน MVP

**FT-08** รองรับ list view สำหรับผู้ที่ใช้ canvas ไม่สะดวก; ปุ่มขยายกิ่งและ legend ความสัมพันธ์; export ภาพผังเป็น Should

## Acceptance criteria

AC-FT: บนมือถือ 360px สามารถค้นหาและเปิดบุคคลจากผัง 100 คนได้; pinch และปุ่ม zoom ใช้งานได้; เมื่อ reload ตำแหน่งที่บันทึกยังอยู่; การสร้าง parent cycle ถูกปฏิเสธ; Viewer ไม่สามารถแก้ข้อมูลผ่าน API; รูปที่ไม่มีให้แสดง placeholder

# 04 Personal Profile — Life Book (Must)

**PP-01** เปิดจากการ์ดบุคคล, รูป tagged, บอร์ด หรือ Story; deep link /members/{id} ต้องตรวจสิทธิ์ครอบครัว

**PP-02** แสดงแบบหนังสือ: ปก ชื่อ รูป และสารบัญ; มือถือทีละหน้า desktop สองหน้าคู่; ปุ่มก่อนหน้า/ถัดไปและเลือกบท; swipe เป็นทางเลือก

**PP-03** บทแนะนำตัว: ชื่อจริง ชื่อเล่น วันเกิด/เสียชีวิต (optional และยอมรับปีอย่างเดียว), อาชีพ งานอดิเรก คำพูด ความชอบ ประวัติย่อ

**PP-04** บทครอบครัว: พ่อแม่ คู่สมรส ลูก พี่น้อง; กดชื่อหรือการ์ดเพื่อเปิดหนังสือคนอื่น; แสดงเส้นทางย้อนกลับและกลับสู่ผัง

**PP-05** บทความทรงจำ: รูป เสียง วิดีโอ บอร์ด และ Story ที่ tag บุคคล; ไม่ต้องอัปโหลดซ้ำ; เรียงตามวันที่เมื่อมีข้อมูล

**PP-06** Editor เพิ่ม/แก้ไขข้อมูลและสื่อ; ข้อมูลบางส่วนอาจเว้นว่างได้; บุคคลไม่มีบัญชีหรือเสียชีวิตแล้วมี Profile ได้

**PP-07** ข้อมูลอ่อนไหว เช่น วันเกิดเต็ม ให้จำกัดตามสิทธิ์; ไม่แสดงอายุที่คำนวณจากวันไม่ครบเป็นค่าที่แน่นอน; มี placeholder เมื่อไม่มีข้อมูล

## Acceptance criteria

AC-PP: เปิดหนังสือจากผังได้และกดต่อไปยังญาติได้; ปุ่มย้อนกลับไม่ทำ viewport หาย; บนมือถือไม่มี horizontal overflow; ภาพหรือ Story ที่ tag เพิ่มใหม่ปรากฏโดยไม่สร้างสำเนา; reduced motion ใช้งานได้

# 05 Memory Boards (Must)

**MB-01** สร้างบอร์ดได้หลายรายการ: ชื่อ ปก คำอธิบาย เจ้าของ วันที่ และสิทธิ์; รองรับบอร์ดส่วนตัวหรือแชร์ภายในครอบครัว

**MB-02** Infinite canvas: pan/zoom, เพิ่มภาพ ข้อความ sticky note การ์ดสมาชิก เส้นและรูปทรงพื้นฐาน; รองรับแตะเลือก ลาก ย่อ/ขยาย หมุน จัด layer และ lock

**MB-03** เครื่องมือมือถือ: bottom toolbar, เมนูเพิ่มรูปจาก gallery/camera, ปุ่ม Fit, undo/redo; แยก view mode กับ edit mode เพื่อลดการลากผิด

**MB-04** บันทึกตำแหน่ง x/y, width/height, rotation, zIndex, type, style และ reference ID; ใช้ world coordinate ไม่ใช่ตำแหน่ง pixel ของจอ

**MB-05** Auto-save หลังหยุดแก้ไขประมาณ 800ms (เสนอ), แสดง saving/saved/error; optimistic update พร้อม version; กรณี conflict ให้ reload หรือบันทึกสำเนา ห้าม overwrite เงียบ ๆ

**MB-06** มี editor หนึ่งคนต่อบอร์ดใน MVP ด้วย lease ที่หมดอายุได้และ server ตรวจ version; สมาชิกอื่นดูได้; realtime cursor/CRDT เป็นระยะถัดไป

**MB-07** ใช้ Media ID เดิมซ้ำได้หลายบอร์ด; ลบวัตถุบนบอร์ดไม่ลบไฟล์ต้นฉบับ; tag สมาชิกและเชื่อม Story ได้

**MB-08** รองรับ undo/redo ใน session และ soft delete; snapshot ก่อนการแก้ไขสำคัญ; ไม่รับ arbitrary HTML หรือ script จากข้อความ

## Acceptance criteria

AC-MB: สร้างสองบอร์ดได้ เพิ่มรูปเดียวกันทั้งสองบอร์ด ย้าย/หมุน/ปรับขนาดแล้ว refresh ยังได้ตำแหน่งเดิม; ลบจากบอร์ดแรกไม่กระทบอีกบอร์ด; network failure แจ้ง retry; การแก้ไขชน version ตอบ 409 และไม่สูญข้อมูล

# 06 Living Stories — Film Studio (Must)

**LS-01** สร้าง Story พร้อมชื่อ ปก เรื่องย่อ วันที่เหตุการณ์ (optional), tags และสมาชิกที่เกี่ยวข้อง; สถานะ draft/published/archived

**LS-02** Story ประกอบด้วย scene เรียงลำดับได้; scene มีภาพหรือวิดีโอ ข้อความ เสียงบรรยาย ระยะเวลา และ transition; เพิ่ม/ลบ/สลับลำดับผ่านปุ่มและ drag

**LS-03** Player แนวฟิล์ม 35mm ใช้ film strip, frame, warm tone; เล่น/หยุด/ข้าม/ย้อน/seek, เปิดปิดเสียง, ปรับระดับเสียง; ไม่ autoplay audio

**LS-04** รองรับ fade และ pan/zoom พื้นฐาน; duration ของ scene ต้องสอดคล้องกับ media metadata; หากเสียงยาวกว่า ให้ผู้ใช้เลือกขยาย scene หรือ trim แบบไม่ทำลายต้นฉบับ

**LS-05** Editor ดู preview ก่อน publish; Viewer ดูเฉพาะเรื่องที่ publish และมีสิทธิ์; link จาก Profile และบอร์ดไปยัง Story ได้

**LS-06** รองรับรูป JPEG/PNG/WebP, audio ที่ browser รองรับ และ MP4 ที่เข้ากันได้; ตรวจ metadata และแจ้งหาก codec เล่นไม่ได้; AI cartoon และ render MP4 export ไม่อยู่ MVP

**LS-07** เล่นทีละ scene และ preload เฉพาะฉากถัดไป; มี caption/transcript ที่แก้ได้; fallback เป็นภาพและข้อความหากสื่อเล่นไม่ได้

## Acceptance criteria

AC-LS: สร้าง 3 scenes พร้อมภาพและเสียง สลับลำดับ บันทึก แล้วเปิดเล่นตามลำดับบน Android/iOS browser; pause/resume ถูกต้อง; เปิดเสียงหลัง user gesture; draft ไม่ปรากฏต่อ Viewer; ผู้ไม่มีสิทธิ์เปิด URL สื่อไม่ได้

# 07 Should-have modules

## Family Legacy

**FL-01** สร้างบทความประเภทสูตรอาหาร กิจกรรม กติกา ประเพณี คำสอน; ข้อมูลชื่อ รายละเอียด ผู้ถ่ายทอด สมาชิกที่เกี่ยวข้อง และสื่อ; ไม่เชื่อม Recipe Book เดิม

**FL-02** รองรับ draft/published, search/filter และ link สู่ Profile; บทความสูตรอาหารใช้รายการส่วนผสม/ขั้นตอนแบบ structured optional

**AC-FL** สร้างบทความพร้อมภาพและบุคคล แล้วค้นและเปิดจาก Profile ได้

## On This Day

**OD-01** ค้นความทรงจำจากเดือน/วันของ event date ไม่ใช่ upload timestamp; ข้ามรายการที่มีเพียงปี; ใช้ timezone Asia/Bangkok เป็น default และรองรับ timezone ต่อครอบครัว

**OD-02** แสดงบนหน้าแรกพร้อมจำนวนปี; สมาชิกเลือก opt-in ประเภทการเตือน; ไม่ส่งความทรงจำที่ถูกซ่อนหรือมีสิทธิ์จำกัด

**OD-03** LINE Messaging API ผ่าน Official Account, account linking แบบยืนยันตัวตน, webhook ตรวจ signature, idempotency key ต่อ recipient/event/date; เก็บ delivery status และ retry แบบจำกัด

**AC-OD** วันที่ตรงกันแสดงผล; ผู้ opt-out ไม่รับ LINE; job ซ้ำไม่ส่งซ้ำ; กำหนด policy 29 ก.พ. ก่อน implement

## Time Capsule

**TC-01** สร้างข้อความ/รูป/เสียง/วิดีโอ เลือกผู้รับและวันเวลาเปิด; draft → sealed → unlocked; server ตรวจเวลาจริงและสิทธิ์ทุกครั้ง

**TC-02** sealed ห้ามอ่าน body/media ผ่าน API หรือ signed URL ก่อนกำหนด แม้รู้ ID; กำหนดนโยบายแก้ไข/ถอนโดยผู้ส่งก่อน seal; ไม่มีการเปิดอัตโนมัติโดย Admin

**TC-03** Cron ส่งแจ้งเตือนเมื่อถึงเวลา แต่สิทธิ์เปิดอิงเวลาฝั่ง server ไม่ขึ้นกับ cron; บันทึก openedAt ต่อผู้รับ

**AC-TC** ก่อนเวลาคืน 403/404; หลังเวลาผู้รับเปิดได้แม้ cron ไม่รัน; ผู้ไม่ใช่ผู้รับเปิดไม่ได้

# 08 Technology & Architecture (Proposed)

| Layer          | Decision                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------- |
| Application    | Next.js App Router + TypeScript strict; full-stack, Node runtime; ไม่แยก BE              |
| UI             | React, Tailwind CSS, shadcn/ui เฉพาะ primitive, Motion                                   |
| Tree / layout  | @xyflow/react + elkjs                                                                    |
| Book           | Custom responsive pagination + Motion; page-flip optional                                |
| Boards         | react-konva + konva, Zustand เฉพาะ editor state                                          |
| Stories        | HTML5 audio/video + Motion; custom scene player                                          |
| Data           | Supabase PostgreSQL + Prisma (server-only) ** รอถามฉันอีกที ฉันอยากใช้ neon free cloud** |
| Auth           | Supabase Auth; SSR cookies; invite-only ** รอถามฉันอีกที **                              |
| Storage        | Cloudflare R2 private bucket + AWS SDK S3 presigned URLs                                 |
| Validation     | Zod + React Hook Form; TanStack Query สำหรับ client server state                         |
| Hosting / jobs | Vercel Node runtime + Cron (Should); LINE Messaging API                                  |
| QA             | ESLint, TypeScript, Vitest, Playwright, accessibility checks                             |

ให้ Agent ตรวจสอบ stable version, peer dependencies, license, free-tier/quota และ Node LTS ที่รองรับจาก official docs ก่อน pin เวอร์ชันใน package.json และ commit lockfile; เอกสารไม่รับรองราคา/โควตาปัจจุบัน

## Request flow

Browser → Next.js Route Handler → Auth / Authorization → Zod → Service → Repository (Prisma) → PostgreSQL. Browser อัปโหลดตรงไป R2 ด้วย signed PUT หลังได้รับอนุญาต; Next.js ตรวจสิทธิ์และ finalize metadata. ไม่มี secret ใน client bundle

Supabase Auth ใช้ยืนยันตัวตน; Prisma ใช้ DB role เฉพาะ server ซึ่งอาจ bypass RLS ดังนั้นทุก query ต้อง scope family และตรวจ authorization ใน service/repository; ห้ามสมมติว่า RLS ป้องกัน Prisma อัตโนมัติ. ปิด direct client access ไป application tables หรือกำหนด RLS แบบ deny-by-default

# 09 Data model — Logical schema

Proposed: UUID primary key, timestamptz UTC, createdAt/updatedAt, createdBy และ deletedAt ตามความเหมาะสม; familyId ในข้อมูล tenant ทั้งหมด. ใช้ migration และ FK/unique/check constraints ร่วมกับ service validation

| Entity                     | Key fields / relations                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| UserProfile                | id = auth user ID, displayName, locale, timezone                                                              |
| Family / FamilyUser        | family(id,name,timezone); familyUser(familyId,userId,role,status), unique pair                                |
| Invitation                 | familyId,email,tokenHash,expiresAt,usedAt,role                                                                |
| Member                     | familyId, name,nickname,birthDate?,birthYear?,deathDate?,bio,portraitMediaId?,cardMediaId?, optional userId   |
| Relationship               | familyId,fromMemberId,toMemberId,type,subtype,startDate?,endDate?                                             |
| TreeLayout                 | familyId,memberId,x,y,version; unique family/member                                                           |
| Media                      | familyId,storageKey,thumbnailKey,mime,size,checksum,status,visibility,createdBy                               |
| MediaMember                | mediaId,memberId; unique pair; tag metadata optional                                                          |
| Memory                     | familyId,title,description,eventDate?,eventYear?,visibility                                                   |
| MemoryMember / MemoryMedia | memoryId + memberId/mediaId; unique pairs                                                                     |
| Board                      | familyId,title,ownerId,visibility,version,leaseUntil,leaseUserId                                              |
| BoardObject                | boardId,type,x,y,w,h,rotation,zIndex,locked,payload JSONB,mediaId?,memberId?                                  |
| BoardRevision              | boardId,version,snapshot JSONB,createdBy                                                                      |
| Story / StoryScene         | familyId,title,status,visibility,eventDate; scene(storyId,order,mediaId?,audioId?,text,durationMs,transition) |
| StoryMember / BoardMember  | storyId/boardId + memberId; unique pairs                                                                      |
| Legacy / Capsule           | Should: content/status/date/visibility; recipients junction and media links                                   |
| Audit / Notification       | actorId,action,targetId,familyId; delivery key,status,attempts                                                |

FK ข้าม tenant ต้องป้องกันด้วย composite FK (familyId,id) หรือ transaction validation ที่ครอบคลุมทุก reference; indexes ที่ familyId, relationship endpoints, boardId, storyId+order และ event month/day ตาม query plan

# 10 Business rules & API contract

**BR-01** Parent edges เป็น directed graph และห้าม cycle; partner edge เป็น canonical unordered pair; พี่น้อง derive จาก parent ร่วมกัน; ตรวจ duplicate และ cross-family

**BR-02** Member ≠ User; role เป็นสิทธิ์ต่อ family ไม่ใช่ global role; private content จำกัด owner/allowed users; Viewer อ่านได้เฉพาะที่อนุญาต

**BR-03** Soft delete ก่อน; ห้าม cascade ลบ media ที่ยังถูกอ้างอิง; purge ต้องตรวจ reference และ retention; owner transfer ก่อนออกจาก family

**BR-04** วันที่ไม่ครบเก็บ precision แยก; UTC สำหรับ timestamp, date-only สำหรับวันเกิด/เหตุการณ์; ห้ามเดาวันที่จากปี

**BR-05** ทุก write ตรวจ version เมื่อแก้ไข canvas; transactions สำหรับ relationship/scene order; client ไม่กำหนด actor หรือ role เอง

| Route (prefix /api/families/{fid})         | Method / purpose                           |
| ------------------------------------------ | ------------------------------------------ |
| /members, /members/{id}                    | GET/POST, GET/PATCH/DELETE                 |
| /relationships, /relationships/{id}        | GET/POST, PATCH/DELETE                     |
| /tree-layout                               | GET/PUT (version)                          |
| /media/presign, /media/{id}/complete       | POST: initiate/finalize                    |
| /media/{id}/access                         | GET: authorized signed URL                 |
| /boards, /boards/{id}                      | GET/POST, GET/PATCH/DELETE                 |
| /boards/{id}/objects                       | GET/PATCH batch + expectedVersion          |
| /boards/{id}/lease                         | POST/DELETE acquire/release                |
| /stories, /stories/{id}/scenes             | CRUD; reorder transaction                  |
| /stories/{id}/publish                      | POST                                       |
| /legacy, /on-this-day, /capsules           | Should; CRUD/read/open                     |
| /api/cron/notifications; /api/webhook/line | Should; authenticated job / signed webhook |

API JSON envelope: {data: ...} หรือ {error:{code,message,fieldErrors?,requestId}}; 400 invalid, 401 unauthenticated, 403 forbidden, 404 missing/hidden, 409 conflict, 413 size, 429 rate limit. Pagination cursor สำหรับรายการใหญ่; validate request และ response; ไม่คืน stack trace/secret

# 11 Security, Media & Non-functional requirements

**SEC-01** ทุก route ตรวจ session, family membership, role และ object visibility; ป้องกัน IDOR; invite token hash + expiry + one-time; secure cookies, CSRF/origin checks สำหรับ mutation, rate limiting

**SEC-02** R2 private; presigned URL อายุสั้น เช่น 5 นาที; ตรวจ mime/size และ magic bytes หลัง upload; staging → ready หลัง validate; ปฏิเสธ SVG/HTML, executable และไฟล์เกิน limit; CORS จำกัด origin

**SEC-03** ไม่ส่ง secret ไป client; หลีกเลี่ยง log PII/signed URL; redact metadata GPS ของ preview; original private; เก็บ consent และให้สมาชิกขอแก้/ซ่อนภาพได้

**MEDIA-01** เก็บต้นฉบับหนึ่งครั้ง + thumbnail 400px + preview 1200px; lazy load, viewport culling, progressive loading; ใช้ storage key ไม่ใช่ public URL; ตรวจ quota ก่อน upload

**MEDIA-02** Proposed limits: image 15MB, audio 30MB, video 100MB; direct upload ไม่ผ่าน Next.js request body; ตรวจสอบข้อจำกัด runtime/codec จริงก่อนใช้; failed upload cleanup

**NFR-01** เป้าทดสอบเสนอ: 100 members, 200 board objects, 20 scenes; บนมือถือกลางและ simulated 4G หน้าแรก LCP ≤ 3s ที่ p75 ใน test run; canvas interaction ≥ 30fps โดยประมาณ; API metadata p95 ≤ 800ms ไม่รวม upload

**NFR-02** รองรับ 360–1440px, Safari iOS และ Chrome Android รุ่นที่ยังได้รับการสนับสนุน; offline read/write เต็มรูปแบบไม่อยู่ MVP แต่ต้องแจ้ง network error ไม่เสีย draft เงียบ ๆ

**OPS-01** Backup DB และไฟล์ต้นฉบับแยก provider อย่างน้อยรายสัปดาห์ (เป้า RPO 7 วัน/RTO 24 ชม.); ทดสอบ restore; export JSON + media manifest และไฟล์สื่อ; ไม่ถือ free plan เป็น backup

**OPS-02** แยก dev/staging/prod; migration review, logging requestId, error monitoring, storage budget alert; ป้องกันข้อมูลจริงใน seed/test และ public repository

ตัวเลข NFR และขนาดไฟล์เป็นเป้าหมายเสนอ ไม่ใช่ผล benchmark หรือ SLA ที่ได้รับการยืนยัน

# 12 Repository, delivery plan & test matrix

## Folder structure (Proposed)

src/app/(auth), src/app/(family)/\[familyId\]/{tree,members,boards,stories,legacy,capsules}; src/app/api/; src/features/{tree,profile,boards,stories}; src/components/ui; src/server/{auth,services,repositories,storage}; src/lib; src/schemas; prisma/{schema.prisma,migrations,seed.ts}; tests/{unit,integration,e2e}; docs/

## Environment contract

DATABASE_URL (pooled runtime), DIRECT_URL (migration ตาม Prisma version), NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, APP_URL; Should: CRON_SECRET, LINE_CHANNEL_SECRET, LINE_CHANNEL_ACCESS_TOKEN. .env.example ใส่ placeholder เท่านั้น

| Milestone | Deliverable / gate                                                                       |
| --------- | ---------------------------------------------------------------------------------------- |
| P0        | Mock UI ทุก Must feature; review card visual, book, mobile board/film ก่อน schema freeze |
| P1        | Auth, family scope, invite, DB migration, media + seed; security integration tests       |
| P2        | Family Tree + Profile; FT/PP acceptance ผ่าน                                             |
| P3        | Memory Boards; save/conflict/mobile tests ผ่าน                                           |
| P4        | Living Stories; media playback + publish tests ผ่าน; MVP release                         |
| P5        | Legacy → On This Day → Time Capsule; LINE integration หลัง opt-in                        |

## Test matrix

Unit: graph cycles, sibling derivation, date precision, timezone/leap day, validators, scene duration. Integration: auth, cross-tenant denial ทุก CRUD, media permission, board version conflict, capsule unlock. E2E: invite/login → add member → tree → book → create board → story publish → viewer; mobile touch and viewport; keyboard, screen reader, reduced motion, no overflow; upload failure and retry. Restore drill and smoke test staging before release.

# 13 AI Agent — Implementation instructions

ใช้เอกสารนี้เป็น baseline requirement. ก่อนเริ่มให้ตรวจ repository, toolchain และ dependency constraints; หาก repo ว่างให้ scaffold Next.js App Router TypeScript. ห้ามนำ Recipe Book มาเป็น dependency หรือแก้ project อื่น

**Step 1** สร้าง docs/requirements.md, docs/architecture.md, docs/decisions.md, docs/tasks.md; map FR IDs → tasks → acceptance tests; ระบุ assumptions และ open questions

**Step 2** สร้าง mock data ครอบครัวสมมติ 3–4 รุ่น; ทำ mobile prototype ตามภาพอ้างอิงและการ์ดไพ่ realistic; ส่ง screenshots 360/390/768/1440px; ขอ review design ก่อน finalize

**Step 3** ทำ schema/migration/seed + auth + storage adapter + authorization tests ก่อน feature CRUD; ไม่ใช้ service role key ใน browser

**Step 4** ทำ vertical slice ทีละ milestone; ใช้ typed API, shared Zod schemas, small components, server-only modules; ไม่ใช้ any โดยไม่มีเหตุผล; ไม่สร้าง abstraction ซับซ้อนเกินจำเป็น

**Step 5** ทุก PR รัน lint, typecheck, unit/integration/e2e ที่เกี่ยวข้อง และ build; migration ต้องไม่ทำลายข้อมูล; บันทึก test evidence และข้อจำกัดจริง

**Step 6** ส่ง README setup, env example, DB migration/seed instructions, R2 setup/CORS, deployment guide, backup/restore, test commands, feature status และ known issues; ห้ามอ้างว่าทดสอบแล้วถ้าไม่ได้รัน

## Definition of Done

FR/AC ผ่าน, responsive และ accessibility ตรวจแล้ว, unauthorized access ถูกปฏิเสธ, persistence/rollback/error handling ทำงาน, no secrets, documentation updated, tests reproducible, review approved. Should features ไม่บล็อก MVP

## Open decisions ก่อน production

เจ้าของระบบยืนยันชื่อ/แบรนด์, วิธี login (email OTP หรือ magic link), role และ private visibility, consent/retention, ภาพการ์ดและการใช้ AI, ความละเอียดต้นฉบับ, ค่าใช้จ่ายและ storage budget, notification timing, วันที่ 29 ก.พ., นโยบาย Time Capsule revoke. Agent เสนอ default ได้แต่ห้ามถือว่าอนุมัติแล้ว

## Official technical references (ตรวจ version ก่อนใช้งาน)

nextjs.org/docs • supabase.com/docs • prisma.io/docs • developers.cloudflare.com/r2/ • reactflow.dev • konvajs.org • eclipse.dev/elk/ • developers.line.biz/en/docs/messaging-api/ • vercel.com/docs/cron-jobs • w3.org/TR/WCAG22/

ภาพต้นฉบับ The Williamson ไม่สามารถยืนยันแหล่งที่มาได้จากภาพอ้างอิงขนาดเล็ก; ภาพ concept ในเอกสารเป็นผังสมมติที่สร้างใหม่ ไม่ใช่ UI ที่ implement แล้ว
