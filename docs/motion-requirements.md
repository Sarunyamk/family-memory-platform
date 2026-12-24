# Motion / Animation Requirements — Our Roots

อัปเดต: 2026-12-25 — ขยายจาก reference ผู้ใช้รอบล่าสุด (Ambient Animation, Scroll Storytelling, Mascot Behavior System, Physical Interaction/Modern Skeuomorphism, Signature Animation, Family Tree Animation, Emotional Animation, Easter Eggs, Motion Levels, Definition of Done) ใช้คู่กับ [ADR-0047](adr/0047-mascot-and-motion-design.md), [ADR-0060](adr/0060-shared-polish-home-login-transitions-and-profile-book.md), [ADR-0061](adr/0061-animation-system-ambient-scroll-mascot-and-dod.md), [mascot-design-and-motion.md](mascot-design-and-motion.md), [shared-code-registry.md](shared-code-registry.md)

## 1. กติกากลาง

- **Animation เป็นส่วนหนึ่งของ Design System ตั้งแต่ต้น:** ทุกหน้าจอ/flow ใหม่ต้องออกแบบ motion ตั้งแต่วันแรกผ่าน token/state กลาง ไม่ทำเป็นของแถมทีหลัง
- **ไม่บล็อกงานหลัก:** animation เล่นหลัง/ระหว่าง state จริง; ห้ามแสดง saved/success ก่อน server ยืนยัน; error ต้องหยุด/ย้อนพร้อมข้อความช่วยเหลือที่อ่านได้
- **Reduced motion:** `prefers-reduced-motion: reduce` → ปิดการวิ่ง/บิน/เด้ง/เอียง/parallax/scroll-linked/ambient ทั้งหมด เหลือสถานะสุดท้าย/ข้อความ aria-live ทันที; ปุ่มยังมี feedback ข้อความ/สี
- **ไม่บังคับใช้ใน Form/Editor:** Scroll Storytelling ใช้ในหน้า Home/หน้าอ่านเรื่องราว ไม่บังคับในหน้าฟอร์มหรือ editor ที่ต้องการความเร็ว
- **Performance:** ใช้ transform/opacity เป็นหลัก, ไม่เกิด layout shift, หยุด ambient เมื่อออกนอก viewport หรือซ่อน tab, ไม่มี animation queue สะสมจากการกดเร็ว; ไม่เพิ่ม library เสียเงิน (Motion `motion` 15.0.3 + CSS/SVG 3D ที่มีอยู่)
- **Accessible/Thai-first:** ชื่อไทย, 48px targets, รองรับ touch + keyboard ไม่พึ่ง hover, ไม่ใช้สี/animation อย่างเดียวสื่อสถานะ, ไม่ autoplay เสียง
- **Original assets/3D:** SVG/CSS/3D วาดใหม่ในโปรเจกต์; 3D ใช้ CSS transforms/perspective/spring แบบนุ่มนวล ไม่ใช่ WebGL หนักโดยไม่มีเหตุ; ต้องไม่บังการอ่านหรือบังคับ interaction
- **State machine กลาง:** อาตี๋ใช้ `mascot-state.ts` กลาง ห้ามแต่ละหน้าสร้างพฤติกรรม mascot เองจนขาดความสอดคล้อง

## 2. Motion Levels (Design System)

| Level | ช่วงเวลา | ใช้กับ | สถานะ |
| --- | --- | --- | --- |
| Instant Feedback | 0–100 ms | focus, สีปุ่ม, input, สถานะตอบสนองทันที | token `MOTION_LEVELS.instant` |
| Micro-interaction | 100–250 ms | button, checkbox, toggle, hover, chip | token `MOTION_LEVELS.micro`; shared primitives ใช้แล้ว |
| Component Transition | 200–400 ms | modal, tab, menu, accordion, filter, page fade | token `MOTION_LEVELS.component`; page/toolbar/panel ใช้แล้ว |
| Signature Interaction | 400–800 ms | card-to-book, tree growth, page flip | token `MOTION_LEVELS.signature`; บางส่วนใช้กับ logo/book/branch |
| Cinematic Experience | 800–2,000 ms หรือผูกกับ scroll | Homepage journey, Time Capsule, celebration | token `MOTION_LEVELS.cinematic`; ใช้กับ scroll scenes บางฉาก |
| Ambient (แยกประเภท) | ต่อเนื่อง (2.8–36s loops) | background, leaves, clouds, sunlight, mascot idle | CSS ambient animations + pause hooks |

## 3. Motion Moods

`MOTION_MOODS` ใน `src/lib/constants/ui/motion.ts` กำหนดทิศทางอารมณ์: **playful** (สนุก), **celebratory** (ฉลอง), **calm** (สงบ), **reflective** (ใคร่ครวญ/นุ่มนวล), **neutral** (ปกติ) — ใช้เลือกความเร็ว/ easing ให้เหมาะกับเหตุการณ์ ไม่ให้ทุกเหตุการณ์สนุกเหมือนกัน

## 4. ตาราง User Action หลัก

| User Action | Animation ที่ต้องการ | สถานะ |
| --- | --- | --- |
| เปิดเว็บไซต์ | Logo ค่อย ๆ แตกกิ่งเป็นต้นไม้ | **Implemented:** `BranchingRootsLogo` original SVG pathLength + leaf spring; reduced static |
| Login | เปิดประตูเข้าสู่บ้านครอบครัว | **Implemented:** `LoginDoorWelcome` CSS 3D door open + Attee welcome; reduced open static |
| เปลี่ยนเมนู | Morphing Page Transition | **Implemented:** `PageTransition` root fade + `NavActiveIndicator` layoutId morph + tree view switch; cross-route shared element ยัง Planned |
| Hover การ์ด | การ์ดลอย/เอียงตามเมาส์ | **Implemented (Tree):** `useTreeCardMotion`; touch/reduced ปิด tilt |
| กดปุ่ม | Squash & Stretch | **Implemented:** shared Button/ButtonLink/FilterChip motion-safe active scale |
| เพิ่มสมาชิก | การ์ดใบใหม่ห้อยเข้าสู่ผัง | Planned (รอ member/relationship creation UI); tree cards มี entrance stagger แล้ว |
| เปิด Profile | การ์ดขยาย/เปลี่ยนเป็นหนังสือ | **Partial:** `MemberProfileBookExperience` + Life Book book shell; cross-route shared-element Card-to-Book ยัง Planned |
| เปลี่ยนหน้าหนังสือ | พลิกกระดาษ | Planned (รอ Memories/pagination IT-015) |
| อัปโหลดรูป | ภาพค่อย ๆ ปรากฏแบบ Polaroid | Planned (IT-011) |
| ลาก/ปล่อยรูป | เอียงตามแรงลาก + เด้งกลับ | Planned (Memory Boards Phase 4) |
| กด Like | หัวใจกระจายออกมา | Planned (Memories/Boards) |
| บันทึกสำเร็จ | Checkmark ถูกวาด | **Implemented (Tree root save):** `TreeSavedNotice`; pattern พร้อมใช้กับ save อื่น |
| ค้นหาสมาชิก | กล้องเคลื่อนไปหาการ์ด | **Implemented (Tree):** `setCenter` + selected pulse ring |
| Loading | ตัวละครกำลังเติบโต/รดน้ำต้นอ่อน | **Partial:** `AtteeMascot state="loading"` watering accessory + skeleton; growth journey เต็มรูปแบบ Planned |
| Empty State | อาตี๋ชี้/ชวนเพิ่มข้อมูล | **Implemented:** Attee `state="empty"` ใน tree/member/family empty states |
| เปิด Time Capsule | กล่องเปิดออกพร้อมแสง | Planned (Phase 7) |
| เล่น Living Stories | ฟิล์มเคลื่อนผ่านหน้าจอ | Planned (Phase 7); มี film strip decorative ใน Home journey |

## 5. Ambient Animation — เว็บไซต์มีชีวิตตลอดเวลา

| องค์ประกอบ | Animation | สถานะ |
| --- | --- | --- |
| Background | รูปทรงธรรมชาติเคลื่อนช้า ๆ | **Implemented:** `AmbientBackdrop` blobs/leaves/sunlight (global, fixed behind content) |
| ต้นไม้ | ใบไม้ไหวตามลม | **Implemented (Home):** tree scroll scene leaves + `HomeStory`; pages อื่น planned |
| Family Tree | ใบไม้เล็ก ๆ เคลื่อนไหวบริเวณกิ่ง | **Implemented:** `TreeAmbientLeaves` 6 ใบใน canvas, pause นอก viewport/ซ่อน tab |
| Mascot | หายใจ กะพริบตา มองรอบ ๆ | **Implemented:** `AtteeMascot` breathing/bob + CSS eye blink + accessory variants; gaze panning planned |
| ภาพถ่ายเด่น | ลอยขึ้นลงเบา ๆ | **Partial:** tree cards hover lift; decorative photo cards ใน scroll scene; Memories photos Planned |
| แสงแดด | แสงเปลี่ยนความเข้มช้า ๆ | **Implemented:** `.ambient-sunlight` alternate opacity/scale |
| หน้าแรก | เมฆเคลื่อนผ่านฉากหลัง | **Implemented:** `.home-clouds` 3 ก้อน drifting ใน hero |
| Idle State | อาตี๋นั่งพัก/อ่านหนังสือ/หลับ | **Partial:** `longIdle`/`saving` behaviors + zzz/book accessories; auto long-idle timer Planned |

กติกา: ใช้เฉพาะบริเวณที่ไม่รบกวนการอ่าน/แก้ไขข้อมูล, ไม่จำเป็นต้องขยับทุกองค์ประกอบพร้อมกัน, หยุดเมื่อ tab hidden (`visibilitychange`) หรือออกนอก viewport (IntersectionObserver ผ่าน `useAmbientActive`)

## 6. Scroll Storytelling — การเลื่อนหน้าจอคือการเดินทาง

**Implemented (Home public, 2026-12-25):** `HomeScrollStory` ใช้ `useScroll`/`useTransform` ผูกกับ scroll โดยตรง (ย้อนกลับได้เมื่อเลื่อนขึ้น):
- Scroll ผ่านต้นไม้ → กิ่ง/รากวาดด้วย `pathLength` และใบไม้ขยาย (`HomeTreeScrollScene`)
- Scroll ผ่านภาพถ่าย → การ์ดภาพความทรงจำเคลื่อนเข้ามาประกอบเป็นอัลบั้ม (`HomeAlbumScrollScene`)
- Scroll ผ่าน Timeline → เส้นเวลาและ marker เคลื่อนผ่านรุ่น/เหตุการณ์ (`HomeTimelineScrollScene`)
- Scroll ถึง Family Legacy → หนังสือ 3D ปกเปิดออกเผยหน้า + ฟิล์มเรื่องเล่าเลื่อนเข้ามา (`HomeBookScrollScene`)
- Scroll ถึงท้ายหน้า → อาตี๋ (`state="welcome"`, interactive) โผล่โบกมือ; แตะเพื่อทักทายกลับได้
- Scroll ย้อนกลับ → scroll-linked transforms ย้อนกลับตามธรรมชาติ; reduced motion แสดง final composed scenes

**Planned/Partial:** กล้องเดินทางเข้าสู่โลกของครอบครัวแบบ cinematic ต่อเนื่อง, scroll storytelling ในหน้าอ่านเรื่องราว/Memories/Living Stories จริง, Timeline ใช้ข้อมูลจริง, film unroll/Life Book หน้าจริง, และ performance scroll บนมือถือจริง

## 7. Mascot Behavior System — อาตี๋มีบุคลิกจริง

Central state machine: `src/components/mascot/mascot-state.ts` (`ATTEE_MASCOT_BEHAVIORS`, `ATTEE_MASCOT_DEFAULT_LABELS`) + `attee-mascot-accessory.tsx`; `AtteeMascot` รับ `state`, `interactive`, `label`

| State | พฤติกรรม | Accessory/สถานะ |
| --- | --- | --- |
| welcome | โบกมือทักทาย | wave lines; ใช้ใน Login door + Home finale + tap react |
| idle | หายใจ/แกว่งเบา/กะพริบตา | default; CSS blink + breathing |
| longIdle | นั่งพัก/หลับ | zzz accessory; timer อัตโนมัติ Planned |
| searching | ถือแว่นขยาย | magnifier |
| loading | รดน้ำต้นอ่อน | watering can + drops + sprout |
| uploading | ถือรูปภาพเดินไปเก็บ | photo |
| saving | ตั้งใจเขียนหนังสือ | book + pencil |
| success | กระโดดดีใจ | sparkles |
| error | ทำหน้าสงสัย | question |
| empty | ชี้ไปยังปุ่มเพิ่มข้อมูล | dotted pointer |
| birthday | ถือเค้กวันเกิด | cake + candles |
| memoryFound | หยิบภาพถ่ายขึ้นมา | photo |
| timeCapsule | ถือกล่องของขวัญ | gift |
| goodbye | โบกมือลา | wave lines |

เพิ่ม `useAmbientActive` หยุด loop เมื่อ offscreen/ซ่อน tab, reduced motion static, interactive tap/Enter/Space เปลี่ยนเป็น welcome ชั่วคราว (ไม่ต่อคิวเมื่อกดเร็ว) — การผูก state ตามบริบทครบทุกหน้า (searching/uploading ระหว่าง flow จริง) Planned ตามฟีเจอร์

## 8. Physical Interaction — Modern Skeuomorphism

| Interaction | Effect | สถานะ |
| --- | --- | --- |
| หยิบการ์ด | Lift + Shadow | **Partial:** tree card hover lift/selected |
| ลากการ์ด | Rotation ตามทิศทาง | **Planned:** Boards (year 1 tree ไม่มี manual drag) |
| ปล่อยการ์ด | Spring Settlement | Planned (Boards) |
| สับเปลี่ยนการ์ด | Card Shuffle | Planned |
| เปิดกองภาพถ่าย | Fan Spread | **Partial:** photo album scroll scene (ไม่ใช่ interaction) |
| หยิบภาพจากอัลบั้ม | Pull-out | Planned |
| พลิกหนังสือ | Page Curl + Shadow | Planned (IT-015) |
| ปิดหนังสือ | Cover Closing | Planned |
| เปิดซองจดหมาย | Envelope Unfold | Planned |
| ดึงม้วนฟิล์ม | Film Unroll | **Partial:** decorative film strip ใน home journey; จริง Planned |
| เปิดกล่อง | Lid Opening | Planned (Time Capsule) |

แนวทาง: ใช้ CSS 3D (`perspective`, `rotateY`, `translateZ`, `preserve-3d`) + Motion springs; ตัวอย่าง 3D ที่ทำแล้ว: Login doorway, Home book cover; ต้องมี fallback/reduced-motion และไม่บังคับ drag (มีปุ่ม/รายการทดแทน)

## 9. Signature Animations

1. **The Growing Roots** — เพิ่มสมาชิกใหม่แล้วกิ่งค่อย ๆ งอกจากสมาชิกเดิมก่อนการ์ดใหม่ปรากฏ: **Planned** (รอ member/relationship creation UI; มี foundation path draw + tree entrance stagger)
2. **Memory Bloom** — ภาพความทรงจำกระจายออกเหมือนดอกไม้บานใน Gallery/Collection: **Planned** (รอ Memories/Gallery IT-015)
3. **Life Comes Alive** — การ์ดสมาชิกขยายเป็นปกหนังสือแล้วเปิดเผยเรื่องราว: **Partial** — profile overview expand + Life Book book shell + home 3D book; cross-route shared element ยัง Planned

## 10. Family Tree Animation เพิ่มเติม

| User Action | Animation | Priority | สถานะ |
| --- | --- | --- | --- |
| ขยายกิ่งลูกหลาน | เส้นเติบโต + การ์ดปรากฏตามรุ่น | Must | **Partial:** card entrance stagger + fitView; line growth ต่อเนื่อง Planned |
| พับกิ่งลูกหลาน | การ์ดย่อ/เคลื่อนกลับหาพ่อแม่ | Must | **Partial:** fold ซ่อน nodes + fitView; exit morph Planned |
| เปลี่ยน Group | การ์ดร่วมคงตำแหน่งต่อเนื่อง | Must | Planned (route remount/fade; shared card continuity ต้องออกแบบเพิ่ม) |
| เปลี่ยน Root | กล้องเคลื่อนหาศูนย์กลางใหม่ | Must | **Partial:** fitView หลังเปลี่ยน revision; camera animation Planned |
| จัด Layout ใหม่ | การ์ดเคลื่อนต่อเนื่อง | Must | Planned (React Flow node position transition) |
| สร้างความสัมพันธ์ | เส้นวาดจากต้นทาง→ปลายทาง | Must | Planned (relationship form/persist UI) |
| ลบความสัมพันธ์ | เส้นค่อย ๆ หาย | Should | Planned |
| ค้นหานอกสาขา | การ์ดปรากฏจากขอบ/พื้นที่ชั่วคราว | Should | **Implemented:** `TreeTemporaryMemberView` fade/slide (reduced static) |
| กลับจาก Temporary View | กล้องกลับ viewport เดิม | Must | **Implemented:** canvas คง mount ซ่อนไว้ → กลับ viewport/zoom/selected เดิมทันที |
| Zoom In/Out | รายละเอียดการ์ดค่อย ๆ ปรากฏ/ลด | Should | Planned |
| เลือกบุคคล | Highlight เส้นที่เกี่ยวข้อง | Should | Planned |
| เปิด Profile | Shared-element Card-to-Book | Must | Planned (ดู ADR-0060/0061; ต้องตัดสินใจ View Transitions) |
| เพิ่มสมาชิก | การ์ดแจกจากกองไพ่ | Should | Planned (รอ creation UI) |

ข้อเน้น: **Layout Transition สำคัญมาก** — เมื่อพับกิ่ง/เปลี่ยน Root การ์ดไม่ควรกระโดดทันที; ต้องออกแบบ node position interpolation/FLIP ร่วมกับ React Flow และ camera fitView ต่อไป

## 11. Emotional Animation

| เหตุการณ์ | Motion Direction | Mood | สถานะ |
| --- | --- | --- | --- |
| เพิ่มสมาชิกใหม่ | สดใส ใบไม้แตกยอด | playful | Planned |
| วันเกิด | เค้ก/เทียน/confetti | celebratory | Accessory cake พร้อม; page trigger Planned |
| วันครบรอบ | หัวใจ/ภาพความทรงจำ | celebratory/reflective | Planned |
| On This Day | ภาพค่อย ๆ ปรากฏจากปฏิทิน | reflective | Planned (Phase 7) |
| พบภาพเก่า | ภาพค่อย ๆ ชัดขึ้น | reflective | Planned |
| อ่านเรื่องราวผู้ล่วงลับ | Soft Fade แสงนุ่มนวล | reflective | Planned |
| เปิด Time Capsule | ตื่นเต้น/ค่อย ๆ เปิดเผย | celebratory | Planned (Phase 7) |
| บันทึกเรื่องราวแรก | อาตี๋แสดงความยินดี | celebratory | Planned |

## 12. Easter Eggs & Discovery (Optional ไม่บล็อกฟังก์ชันหลัก)

| การกระทำ | สิ่งที่เกิดขึ้น | สถานะ |
| --- | --- | --- |
| แตะอาตี๋ | ตอบสนอง/โบกมือ | **Implemented:** interactive Attee (Home finale) → welcome reaction |
| แตะต้นไม้ | ใบไม้ร่วงเล็กน้อย | **Partial:** ambient leaves; แตะแล้วร่วง Planned |
| เปิดเว็บตอนกลางคืน | อาตี๋ชุดนอน | Planned |
| เปิดในวันเกิด | ลูกโป่งที่ Profile | Planned |
| ช่วงปีใหม่ | ของตกแต่งเทศกาล | Planned |
| เพิ่มความทรงจำแรก | ปลดล็อกภาพต้นอ่อน | Planned |
| กลับมาใช้งานอีกครั้ง | อาตี๋กล่าวต้อนรับ | Planned |
| เปิดอัลบั้มหน้าสุดท้าย | ข้อความพิเศษท้ายเล่ม | Planned |

## 13. Definition of Done (UI/Motion)

- [x] Interactive primitives มี feedback (hover/press/focus/selected/disabled) — Button/ButtonLink/FilterChip/Nav/Input
- [ ] ทุก Interactive Component ใหม่มี feedback ครบทุก state
- [x] Loading / Success / Error / Empty state components มีอยู่ในฟีเจอร์หลัก (Tree, Members, Profile, Family)
- [x] ใช้ Motion tokens กลาง (`MOTION_DURATIONS`/`EASING`/`SPRINGS`/`LEVELS`/`MOODS`) ไม่กระจายค่าในหน้าจอ
- [ ] Animation หยุด/เปลี่ยนทิศเมื่อกดซ้ำ — Attee tap กันคิว; ที่เหลือตรวจครบเมื่อมี interaction เพิ่ม
- [x] ไม่มี animation queue สะสมจากการกดเร็วใน mascot tap ปัจจุบัน
- [x] ไม่แสดง Success ก่อน server ยืนยัน (Tree root save ใช้ `TreeSavedNotice` หลัง 200)
- [x] รองรับ Touch/Keyboard ไม่พึ่ง Hover (ปุ่ม/ลิงก์/การ์ดใช้ click/focus; mascot interactive รองรับ Enter/Space)
- [x] Reduced motion ปิด ambient/scroll/transition ทั้งหมด (Playwright ตรวจแล้ว)
- [x] หยุด Ambient เมื่อออกนอก viewport/ซ่อน tab (`useAmbientActive`: visibilitychange + IntersectionObserver)
- [x] ไม่มี layout shift จาก animation (transform/opacity; ตรวจ overflow 0 หลายจอ)
- [ ] ตรวจ Performance บนมือถือจริง (LCP/CLS/INP/30fps)
- [x] Automated Visual/Axe review desktop + mobile (Playwright/axe 0 ใน scope ที่ทดสอบ)
- [ ] User visual review + video/Playwright trace ของ interaction สำคัญ
- [ ] ได้รับ User Approval ก่อนระบุว่า UI/Motion สมบูรณ์

## 14. หลักฐาน implement รอบ Animation System (2026-12-25, working tree รอตรวจ/ยังไม่ commit)

- Shared tokens: `src/lib/constants/ui/motion.ts` เพิ่ม `MOTION_LEVELS` (instant→cinematic) + `MOTION_MOODS` (playful/celebratory/calm/reflective/neutral) + `motion.test.ts`
- Ambient: `AmbientBackdrop` (global), `useAmbientActive` (pause offscreen/hidden), `TreeAmbientLeaves`, `.home-clouds`, `.attee-eye` blink + accessory micro-animations; reduced motion ปิดทุก loop
- Mascot: `mascot-state.ts` 14 states + accessories, `attee-mascot-accessory.tsx`, `AtteeMascot` รองรับ `state`/`interactive`/tap welcome + offscreen pause + blinking; ผูก state กับ login/tree loading/empty/error/member/family/home finale
- Home Scroll Story: `HomeScrollStory` + 4 scenes (`HomeTreeScrollScene`, `HomeAlbumScrollScene`, `HomeTimelineScrollScene`, `HomeBookScrollScene`) ใช้ `useScroll`/`useTransform`, 3D book cover + film strip, mascot finale, ย้อนกลับได้
- Tests: unit **155 passed / 39 skipped** (49 files passed / 12 skipped); e2e **11 passed** (9 เดิม + 2 polish tests ที่อัปเดต assertions journey/ambient/reduced motion); full-stack browser: home 4 scenes/4 timeline steps/ambient/scroll transforms change & reverse/mascot interactive/visibility pause; login normal vs reduced; tree 6 ambient leaves; profile empty state; overflow 0/axe 0 ไม่มี page error
- ข้อจำกัด: scroll-linked scenes ใช้ได้ใน Chromium/Playwright ที่ทดสอบ ยังไม่วัด mobile GPU/FPS จริง; full page camera journey, tree layout morph transitions, shared-element card-to-book, physical drag/page curl, emotional triggers/easter eggs และ ambient offscreen สำหรับ canvas นอกจอ (มี IntersectionObserver) ยัง Planned; automated axe ไม่ใช่ manual a11y review; CI ยังตรวจไม่ได้ (gh ไม่ได้ login)
