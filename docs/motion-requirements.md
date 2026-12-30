# Motion / Animation Requirements — Our Roots

อัปเดต: 2026-12-28 — ขยายจาก reference ผู้ใช้รอบล่าสุด (Ambient Animation, Scroll Storytelling, Mascot Behavior System, Physical Interaction/Modern Skeuomorphism, Signature Animation, Family Tree Animation, Emotional Animation, Easter Eggs, Motion Levels, Definition of Done) ใช้คู่กับ [ADR-0047](adr/0047-mascot-and-motion-design.md), [ADR-0060](adr/0060-shared-polish-home-login-transitions-and-profile-book.md), [ADR-0061](adr/0061-animation-system-ambient-scroll-mascot-and-dod.md), [mascot-design-and-motion.md](mascot-design-and-motion.md), [shared-code-registry.md](shared-code-registry.md)

> **สรุปงาน Motion/Animation ที่ยังทำไม่เสร็จ (กลับมาทำที่นี่):** รวบรวมไว้ที่ §15 Backlog ด้านล่าง — อัปเดตล่าสุด 2026-12-28; ห้ามติ๊กงานที่ยังไม่มีหลักฐาน/ผลรันจริง

## 1. กติกากลาง

- **Animation เป็นส่วนหนึ่งของ Design System ตั้งแต่ต้น:** ทุกหน้าจอ/flow ใหม่ต้องออกแบบ motion ตั้งแต่วันแรกผ่าน token/state กลาง ไม่ทำเป็นของแถมทีหลัง
- **ไม่บล็อกงานหลัก:** animation เล่นหลัง/ระหว่าง state จริง; ห้ามแสดง saved/success ก่อน server ยืนยัน; error ต้องหยุด/ย้อนพร้อมข้อความช่วยเหลือที่อ่านได้
- **Reduced motion:** `prefers-reduced-motion: reduce` → ปิดการวิ่ง/บิน/เด้ง/เอียง/parallax/scroll-linked/ambient ทั้งหมด เหลือสถานะสุดท้าย/ข้อความ aria-live ทันที; ปุ่มยังมี feedback ข้อความ/สี
- **ไม่บังคับใช้ใน Form/Editor:** Scroll Storytelling ใช้ในหน้า Home/หน้าอ่านเรื่องราว ไม่บังคับในหน้าฟอร์มหรือ editor ที่ต้องการความเร็ว
- **Performance:** ใช้ transform/opacity เป็นหลัก, ไม่เกิด layout shift, หยุด ambient เมื่อออกนอก viewport หรือซ่อน tab, ไม่มี animation queue สะสมจากการกดเร็ว; ไม่เพิ่ม library เสียเงิน (Motion `motion` 15.0.3 + CSS/SVG 3D ที่มีอยู่)
- **Accessible/Thai-first:** ชื่อไทย, 48px targets, รองรับ touch + keyboard ไม่พึ่ง hover, ไม่ใช้สี/animation อย่างเดียวสื่อสถานะ, ไม่ autoplay เสียง; **เสียงประกอบ (อนุมัติ 2026-12-28):** ต้องเกิดหลัง user action, มี mute/จำค่าได้, ไม่ autoplay, และภาพยังต้อง reduced-motion static
- **Original assets/3D:** SVG/CSS/3D วาดใหม่ในโปรเจกต์; 3D ใช้ CSS transforms/perspective/spring แบบนุ่มนวลเป็นค่าเริ่มต้น; **WebGL/Three.js อนุมัติหลักการ 2026-12-28** ให้ใช้เมื่อจำเป็นภายใต้ guardrails: ฟรี/opensource, lazy load, fallback CSS/SVG, reduced static, พิสูจน์ bundle/perf บนมือถือ, ขออนุมัติต่อ increment และห้ามคัดลอกงาน/asset ที่มีลิขสิทธิ์
- **State machine กลาง:** อาตี๋ใช้ `mascot-state.ts` กลาง ห้ามแต่ละหน้าสร้างพฤติกรรม mascot เองจนขาดความสอดคล้อง

## 2. Motion Levels (Design System)

| Level | ช่วงเวลา | ใช้กับ | สถานะ |
| --- | --- | --- | --- |
| Instant Feedback | 0–100 ms | focus, สีปุ่ม, input, สถานะตอบสนองทันที | token `MOTION_LEVELS.instant` |
| Micro-interaction | 100–250 ms | button, checkbox, toggle, hover, chip | token `MOTION_LEVELS.micro`; shared primitives + logo opacity (ADR-0126) ใช้แล้ว |
| Component Transition | 200–400 ms | modal, tab, menu, accordion, filter, page fade | token `MOTION_LEVELS.component`; page/toolbar/panel + mood neutral/calm ใช้แล้ว (ADR-0126) |
| Signature Interaction | 400–800 ms | card-to-book, tree growth, page flip | token `MOTION_LEVELS.signature`; logo/branch/scroll reveal/book shell ใช้แล้ว (ADR-0126) |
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
| เพิ่มสมาชิก | การ์ดใบใหม่ห้อยเข้าสู่ผัง | Implemented (2026-12-27, ADR-0108): การ์ดใหม่แจกจาก deck หลังกิ่งวาดจาก parent พร้อม stagger ตามรุ่น; reduced static |
| เปิด Profile | การ์ดขยาย/เปลี่ยนเป็นหนังสือ | **Implemented (2026-12-27, ADR-0109/0125):** tree card → profile header card FLIP (ADR-0109) + ปุ่ม “เปิด Life Book” บน profile header card → overlay การ์ด morph ไปปก Life Book (fixed, 420ms + smooth scroll settle) → ปกเปิดเผยเรื่องแรก (ADR-0125); reduced instant/static, empty Life Book ไม่มี CTA |
| เปลี่ยนหน้าหนังสือ | พลิกกระดาษ | **Implemented (2026-12-27, ADR-0123; upgraded + committed 2026-12-28, ADR-0129):** Life Book เดิมเป็นหนังสือปกแข็ง (ปกมีสัน/กรอบ/ornament/ชื่อสมาชิก) เปิดเป็นสองหน้าคู่ (มือถือหน้าเดียว) + gutter/ribbon/ขอบหนังสือ/ภาพปกความทรงจำ + page curl next/prev + shadow 460ms, cover เปิด/ปิด `rotateY(0↔-108deg)` 460ms, reduced instant/static; list การ์ดเดิม fallback; **M6.8 Life Book Shelf + full-screen book (implemented + committed 2026-12-28, code `98971ab`/`e087461`, ADR-0131/0132):** dark Warm Lit Wooden Shelf 2 ชั้นชิดขอบ plank (gap 0) สันหนังสือเท่านั้น hover/focus/tap pull-out, ไม่มี light/dark toggle/list view; overlay เต็มจอ CSS 3D + leaf ตามนิ้วระหว่างลาก (ปล่อยเกิน 30% complete/ไม่ถึง snap back 240ms), desktop controls 3 ปุ่ม+drag/swipe+ลูกศร/Escape, tablet/mobile ซ่อน controls gesture-only, mobile compact two-page spread, WebAudio sound toggle, reduced instant; Member `lifeBookColor` picker/hex/preview/auto text tone (WCAG luminance/contrast) แสดงบนสัน/ปกบนชั้น+overlay cover |
| เปลี่ยนฉากใน Memory Player | เลื่อน/เฟดตามทิศทางก่อนหน้า-ถัดไป | **Implemented (Memories 2026-12-26, ADR-0097):** `memory-player-forward`/`memory-player-backward` 0.3s fade+translateX ±14px; reduced static |
| ถึงฉากสุดท้ายใน Memory Player | การ์ด “จบความทรงจำ” fade-in + ปุ่มกลับรายการ/ถูกใจ | **Implemented (Memories 2026-12-27, ADR-0118):** `.our-closing-card` opacity+translateY 300ms motion-safe; reduced static; shared Like state กับส่วน Like; ไม่บังคับผู้ใช้ |
| เลื่อนหน้า Memory detail | ส่วนอ่าน header/player/scenes ปรากฏแบบ fade-up ครั้งเดียว | **Implemented (2026-12-27, ADR-0119):** `ScrollReveal` opacity 0/y18 → 1/0 0.6s motion-safe; once; reduced static ตั้งแต่ paint แรก; forms/editor ไม่ animate |
| เปิดเว็บช่วงเทศกาล/กลางคืน | อาตี๋แต่งธีมปีใหม่/สงกรานต์/ลอยกระทง หรือชุดนอน | **Implemented (2026-12-27, ADR-0120):** `resolveMascotOccasion` local-time windows + static inline SVG overlay/`[data-mascot-occasion="night"]` pajama palette; festival > night; reduced static; no external assets |
| Memory empty state | อาตี๋โผล่ขึ้นมาใน empty state | **Implemented (2026-12-27, ADR-0121):** `MemoryMascotPeek` `.our-mascot-peek` opacity/translateY 22px→0 420ms motion-safe; state empty; list + detail scenes empty; reduced static |
| อัปโหลดรูป | ภาพค่อย ๆ ปรากฏแบบ Polaroid | **Implemented (2026-12-26):** ฉากใหม่ใน `MemorySceneManager` (ADR-0096) + รูปโปรไฟล์/การ์ดสมาชิกใน `MemberImageManager` หลังบันทึกสำเร็จ (ADR-0098) — polaroid arrival rotate/scale/opacity 0.6s; reduced static |
| ลาก/ปล่อยรูป | เอียงตามแรงลาก + เด้งกลับ | Planned (Memory Boards Phase 4) |
| กด Like | หัวใจกระจายออกมา | **Implemented (Memories 2026-12-27, ADR-0114):** Like/Unlike สำเร็จ → heart beat + spark burst (Like) + ตัวเลข/pressed จาก server; reduced static; **Boards (M4): implemented IT-013D 2026-12-30 (ADR-0138)** |
| บันทึกสำเร็จ | Checkmark ถูกวาด | **Implemented (2026-12-27, ADR-0115):** shared `VerifiedNotice` (แยก pattern จาก `TreeSavedNotice`) ใช้กับ Tree root save, Memory draft save, Scene saved/upload-add, Member profile save + profile image manager notice; วาดเฉพาะหลัง server 200; reduced static |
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
| Mascot | หายใจ กะพริบตา มองรอบ ๆ | **Implemented:** `AtteeMascot` breathing/bob + CSS eye blink + accessory variants; gaze panning (`att-e-gaze` 11s, idle/longIdle, pause offscreen/hidden, reduced static) 2026-12-26 ADR-0102; pointer-aware gaze (mouse pointer follows ≤4 SVG units ใน idle/longIdle, touch/reduced/offscreen กลับ scripted/static) 2026-12-27 ADR-0111 |
| ภาพถ่ายเด่น | ลอยขึ้นลงเบา ๆ | **Implemented (Memories 2026-12-26, ADR-0094):** Memories list covers + detail scene photos + player photo (`AmbientPhotoFloat`; pause offscreen/hidden; reduced static); tree cards hover lift; decorative photo cards ใน scroll scene; Gallery page ยังไม่มี |
| แสงแดด | แสงเปลี่ยนความเข้มช้า ๆ | **Implemented:** `.ambient-sunlight` alternate opacity/scale |
| หน้าแรก | เมฆเคลื่อนผ่านฉากหลัง | **Implemented:** `.home-clouds` 3 ก้อน drifting ใน hero |
| Idle State | อาตี๋นั่งพัก/อ่านหนังสือ/หลับ | **Implemented (2026-12-26, ADR-0100):** `longIdle`/`saving` behaviors + zzz/book accessories; auto long-idle หลัง idle 20s, รีเซ็ตตาม pointer/keyboard/touch/scroll, pause นอกจอ/ซ่อน tab, reduced static |

กติกา: ใช้เฉพาะบริเวณที่ไม่รบกวนการอ่าน/แก้ไขข้อมูล, ไม่จำเป็นต้องขยับทุกองค์ประกอบพร้อมกัน, หยุดเมื่อ tab hidden (`visibilitychange`) หรือออกนอก viewport (IntersectionObserver ผ่าน `useAmbientActive`)

## 6. Scroll Storytelling — การเลื่อนหน้าจอคือการเดินทาง

**Implemented (Home public, 2026-12-25):** `HomeScrollStory` ใช้ `useScroll`/`useTransform` ผูกกับ scroll โดยตรง (ย้อนกลับได้เมื่อเลื่อนขึ้น):
- Scroll ผ่านต้นไม้ → กิ่ง/รากวาดด้วย `pathLength` และใบไม้ขยาย (`HomeTreeScrollScene`)
- Scroll ผ่านภาพถ่าย → การ์ดภาพความทรงจำเคลื่อนเข้ามาประกอบเป็นอัลบั้ม (`HomeAlbumScrollScene`)
- Scroll ผ่าน Timeline → เส้นเวลาและ marker เคลื่อนผ่านรุ่น/เหตุการณ์ (`HomeTimelineScrollScene`)
- Scroll ถึง Family Legacy → หนังสือ 3D ปกเปิดออกเผยหน้า + ฟิล์มเรื่องเล่าเลื่อนเข้ามา (`HomeBookScrollScene`)
- Scroll ถึงท้ายหน้า → อาตี๋ (`state="welcome"`, interactive) โผล่โบกมือ; แตะเพื่อทักทายกลับได้
- Scroll ย้อนกลับ → scroll-linked transforms ย้อนกลับตามธรรมชาติ; reduced motion แสดง final composed scenes

**Planned/Partial:** กล้องเดินทางเข้าสู่โลกของครอบครัวแบบ cinematic ต่อเนื่อง, scroll storytelling ในหน้าอ่านเรื่องราว/Memories/Living Stories จริง, Timeline ใช้ข้อมูลจริง, film unroll/Life Book หน้าจริง, และ performance scroll บนมือถือจริง; **Memory detail read-only scroll reveal Implemented 2026-12-27 (ADR-0119):** header/player/scenes ใช้ `ScrollReveal` แบบ once, forms/editor static, reduced static

## 7. Mascot Behavior System — อาตี๋มีบุคลิกจริง

Central state machine: `src/components/mascot/mascot-state.ts` (`ATTEE_MASCOT_BEHAVIORS`, `ATTEE_MASCOT_DEFAULT_LABELS`) + `attee-mascot-accessory.tsx`; `AtteeMascot` รับ `state`, `interactive`, `label`

| State | พฤติกรรม | Accessory/สถานะ |
| --- | --- | --- |
| welcome | โบกมือทักทาย | wave lines; ใช้ใน Login door + Home finale + tap react |
| idle | หายใจ/แกว่งเบา/กะพริบตา | default; CSS blink + breathing |
| longIdle | นั่งพัก/หลับ | zzz accessory + timer อัตโนมัติ 20s idle (reset activity, pause offscreen/hidden) 2026-12-26 ADR-0100 |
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
| สับเปลี่ยนการ์ด | Card Shuffle | **Implemented (Boards 2026-12-30, ADR-0151):** ปุ่ม "สับเปลี่ยนการ์ด" บน canvas — one-shot shuffle แผ่นบอร์ดแบบ stagger/tilt (±18px/±1.8deg) ตาม `MOTION_MOODS.playful` 0.42s + max stagger 320ms; ปุ่ม disabled ระหว่างเล่น; ไม่เปลี่ยนข้อมูล/ตำแหน่ง; reduced static |
| เปิดกองภาพถ่าย | Fan Spread | **Implemented (Memories 2026-12-27, ADR-0122):** `MemorySceneAlbumFan` ใน Memory detail — ปุ่ม “เปิดพัดภาพ” → การ์ดฉากกระจายเป็นพัด (our-scene-fan-open 420ms, transform/opacity, reduced static) + list เดิมเป็นทางเลือก |
| หยิบภาพจากอัลบั้ม | Pull-out | **Implemented (Memories 2026-12-27, ADR-0122):** เลือกการ์ด (click/tap/Enter/Space) → ดึงออกกลางหน้ากลาง `translateY(-24px) scale(1.08)` z-index สูงสุด + caption `role=status`; reduced เปลี่ยนทันที |
| พลิกหนังสือ | Page Curl + Shadow | **Implemented (2026-12-27, ADR-0123; open-book 2026-12-28, ADR-0129):** `MemberLifeBookReader` หนังสือปกแข็งเปิดสองหน้าคู่/หน้าเดียว mobile + page curl `rotateY` 26°/-22° + opacity/shadow overlay 460ms motion-safe; reduced เปลี่ยนทันที; **M6.8 Life Book Shelf + full-screen book + Member `lifeBookColor` implemented + committed 2026-12-28 (ADR-0131/0132, code `98971ab`/`e087461`):** dark shelf 2 ชั้นชิดขอบ, สันหนังสือเท่านั้น, เอา light/dark + list view ออก, desktop controls+drag, tablet/mobile gesture-only live leaf ตามนิ้ว 30%, mobile compact two-page spread, Member color picker/hex/auto text tone |
| ปิดหนังสือ | Cover Closing | **Implemented (2026-12-27, ADR-0123):** cover หมุน `rotateY(-108° ↔ 0°)` 460ms + closing timer/immediate reduced; reader ปิดเป็นค่าเริ่มต้น, list การ์ดเดิมยังเป็นทางเลือก |
| เปิดซองจดหมาย | Envelope Unfold | Planned |
| ดึงม้วนฟิล์ม | Film Unroll | **Partial:** decorative film strip ใน home journey; จริง Planned |
| เปิดกล่อง | Lid Opening | Planned (Time Capsule) |

แนวทาง: ใช้ CSS 3D (`perspective`, `rotateY`, `translateZ`, `preserve-3d`) + Motion springs; ตัวอย่าง 3D ที่ทำแล้ว: Login doorway, Home book cover; ต้องมี fallback/reduced-motion และไม่บังคับ drag (มีปุ่ม/รายการทดแทน)

## 9. Signature Animations

1. **The Growing Roots** — เพิ่มสมาชิกใหม่แล้วกิ่งค่อย ๆ งอกจากสมาชิกเดิมก่อนการ์ดใหม่ปรากฏ: **Implemented (2026-12-27, ADR-0108)** — member creation บันทึก arrival marker, กิ่งใหม่วาดจาก parent (ADR-0107) ก่อนการ์ด deal จาก deck พร้อม stagger ตามรุ่น; reduced static
2. **Memory Bloom** — ภาพความทรงจำกระจายออกเหมือนดอกไม้บานใน Gallery/Collection: **Implemented (Memories 2026-12-26, ADR-0095):** การ์ด Memories bloom entrance (opacity/translateY/scale + stagger 4 จังหวะ, reflective mood 0.9s, reduced static)
3. **Life Comes Alive** — การ์ดสมาชิกขยายเป็นปกหนังสือแล้วเปิดเผยเรื่องราว: **Implemented (2026-12-27, ADR-0109/0125)** — profile overview expand + Life Book book shell + home 3D book; tree card → profile header shared-element FLIP (ADR-0109); profile header CTA “เปิด Life Book” → card-to-cover handoff overlay morph ตาม live cover rect (420ms + scroll settle) → existing 3D cover opens to first story (ADR-0125); reduced instant/static; cross-route tree click ยังต้องกด CTA บน profile เพื่อเปิดเรื่อง (ไม่ auto-open)

## 10. Family Tree Animation เพิ่มเติม

| User Action | Animation | Priority | สถานะ |
| --- | --- | --- | --- |
| ขยายกิ่งลูกหลาน | เส้นเติบโต + การ์ดปรากฏตามรุ่น | Must | **Implemented (2026-12-27, ADR-0105/0108):** card entrance stagger + expand enter morph + เส้นกิ่งที่ถูกเปิดวาดต่อเนื่อง 360ms (`useTreeEdgeArrival` fold growth) + fitView; reduced static |
| พับกิ่งลูกหลาน | การ์ดย่อ/เคลื่อนกลับหาพ่อแม่ | Must | **Implemented (2026-12-27, ADR-0105):** hidden cards (ghosts) glide กลับ anchor ของกิ่ง + inner card scale/fade 280ms ก่อน unmount; badge/fitView เหมือนเดิม; reduced motion ซ่อนทันที |
| เปลี่ยน Group | การ์ดร่วมคงตำแหน่งต่อเนื่อง | Must | **Implemented (2026-12-27, ADR-0106):** คง React Flow canvas ข้าม `?group=`; shared cards glide 280ms; camera `setViewport` ไป stored viewport ของ scope นั้นหรือ fit/readable root; กลับตาม storage/fold; reduced jump (ไม่ใช้ View Transitions API) |
| เปลี่ยน Root | กล้องเคลื่อนหาศูนย์กลางใหม่ | Must | **Implemented (2026-12-27, ADR-0106):** คง canvas ข้าม `treeRevision`; camera flight fit/readable root ของผังใหม่ + shared cards glide; บันทึก viewport ใหม่; reduced jump |
| จัด Layout ใหม่ | การ์ดเคลื่อนต่อเนื่อง | Must | **Implemented (2026-12-26/27, ADR-0103/0106):** shared cards start at previous layout positions across remounts และเคลื่อนต่อเนื่องแบบ in-place เมื่อข้าม group/root บน canvas เดียวกัน (280ms transform); reduced motion jumps |
| สร้างความสัมพันธ์ | เส้นวาดจากต้นทาง→ปลายทาง | Must | **Implemented (2026-12-27, ADR-0107):** cross-route arrival intent จาก relationship manager (added relationship ids + treeRevision); วาดเฉพาะ edge ใหม่/เปลี่ยนด้วย stroke-dashoffset 360ms; reduced motion แสดงเส้นสุดท้ายทันที; ไม่ replay ทั้งผัง |
| ลบความสัมพันธ์ | เส้นค่อย ๆ หาย | Should | **Implemented (2026-12-27, ADR-0107):** ghost ของ edge เดิม (geometry จาก snapshot) fade opacity 280ms ใน viewport portal ก่อนหลุด DOM; reduced motion ไม่มี ghost; ถ้าไม่มี snapshot ข้าม fade (fallback) |
| ค้นหานอกสาขา | การ์ดปรากฏจากขอบ/พื้นที่ชั่วคราว | Should | **Implemented:** `TreeTemporaryMemberView` fade/slide (reduced static) |
| กลับจาก Temporary View | กล้องกลับ viewport เดิม | Must | **Implemented:** canvas คง mount ซ่อนไว้ → กลับ viewport/zoom/selected เดิมทันที |
| Zoom In/Out | รายละเอียดการ์ดค่อย ๆ ปรากฏ/ลด | Should | **Implemented (2026-12-26, ADR-0101):** `getTreeDetailReveal` 0.55–0.85 zoom + CSS vars, life-years details fade/settle, nickname always visible; reduced static always visible |
| เลือกบุคคล | Highlight เส้นที่เกี่ยวข้อง | Should | **Implemented (2026-12-26, ADR-0099):** `buildTreeFlowModel` mark `highlighted`/`dimmed`; `TreeRelationshipEdge` strokeWidth +0.8 / dimmed opacity 0.28 + 0.2s fade; reduced static |
| เปิด Profile | Shared-element Card-to-Book | Must | **Implemented (2026-12-27, ADR-0109):** tree card rect captured on plain click → profile header card FLIP inverse transform (translate/scale) → settle 360ms; fallback static สำหรับ deep link/refresh/back-forward/no-rect; reduced static; ไม่ใช้ View Transitions API |
| เพิ่มสมาชิก | การ์ดแจกจากกองไพ่ | Should | **Implemented (2026-12-27, ADR-0108):** การ์ดใหม่เริ่มที่ deck stack ใต้ผัง (ซ่อนระหว่าง lead 160ms) แล้ว deal ไปตำแหน่งจริง 360ms พร้อม stagger ตามรุ่น/พี่น้อง; ลูกหลานที่ถูกพับถูกขยายให้เห็น; reduced static |

ข้อเน้น: **Layout Transition สำคัญมาก** — เมื่อพับกิ่ง/เปลี่ยน Root การ์ดไม่ควรกระโดดทันที; ต้องออกแบบ node position interpolation/FLIP ร่วมกับ React Flow และ camera fitView ต่อไป

## 11. Emotional Animation

| เหตุการณ์ | Motion Direction | Mood | สถานะ |
| --- | --- | --- | --- |
| เพิ่มสมาชิกใหม่ | สดใส ใบไม้แตกยอด | playful | **Implemented (1C.2 `3261ebc`):** arrival marker → กิ่ง/ใบใหม่ sprout + card deal (ADR-0133/0108) |
| วันเกิด | เค้ก/เทียน/confetti | celebratory | **Implemented local (1C.3, ADR-0134):** Member profile ตาม ADR-0130 (timezone ครอบครัว; exact day/birth month; deceased excluded), balloon/confetti + AtteeMascot `birthday`, one-shot per member/day, reduced static |
| วันครบรอบ | หัวใจ/ภาพความทรงจำ | celebratory/reflective | **Implemented local (1C.3, ADR-0134):** memory event date day precision ตรงวันนี้ ≥1 ปี → heart pulse note (relationship anniversary ยังไม่มีเดือน/วันใน schema) |
| On This Day | ภาพค่อย ๆ ปรากฏจากปฏิทิน | reflective | Planned (Phase 7) — **M6.4 required (ADR-0128)** |
| พบภาพเก่า | ภาพค่อย ๆ ชัดขึ้น | reflective | **Implemented local (1C.3, ADR-0134):** memory event year ≥20 ปี → `.our-old-photo-reveal` sepia→clear; reduced static |
| อ่านเรื่องราวผู้ล่วงลับ | Soft Fade แสงนุ่มนวล | reflective | **Implemented local (1C.3, ADR-0134):** memory story tagged deceased → remembrance soft-fade note/veil |
| เปิด Time Capsule | ตื่นเต้น/ค่อย ๆ เปิดเผย | celebratory | Planned (Phase 7) — **M6.5 required (ADR-0128)** |
| บันทึกเรื่องราวแรก | อาตี๋แสดงความยินดี | celebratory | **Implemented local (1C.3, ADR-0134):** first published memory → one-shot sprout + AtteeMascot `memoryFound` |

## 12. Easter Eggs & Discovery (REQUIRED ตามผู้ใช้ 2026-12-28 — ไม่ใช่ optional; M6.2/M6.3, ADR-0128)

> **ไม่ใช่ optional:** ผู้ใช้ย้ำ 2026-12-28 ว่าความสวยงาม/motion/animation เป็นเรื่องสำคัญ; Easter eggs/decorative motion ต้องทำและอยู่ในแผน M6 (ทำ Motion/Visual บนหน้าจอที่มีอยู่ก่อน Boards ตาม ADR-0128 อัปเดต 2026-12-28; ไม่ตัดออกจาก backlog)

| การกระทำ | สิ่งที่เกิดขึ้น | สถานะ |
| --- | --- | --- |
| แตะอาตี๋ | ตอบสนอง/โบกมือ | **Implemented:** interactive Attee (Home finale) → welcome reaction |
| แตะต้นไม้ | ใบไม้ร่วงเล็กน้อย | **Partial:** ambient leaves; แตะแล้วร่วง Planned — **M6.2 required (ADR-0128)** |
| เปิดเว็บตอนกลางคืน | อาตี๋ชุดนอน | **Implemented (2026-12-27, ADR-0120):** `night` 22:00–05:00 local → CSS pajama palette + inline SVG nightcap/moon/stars overlay (static, no external assets); full mascot usage |
| เปิดในวันเกิด | ลูกโป่งที่ Profile | Planned — **M6.3 required (ADR-0128); เงื่อนไข ADR-0130** (มีวัน→ตรงวัน; มีแค่เดือน→ช่วงเดือนเกิด) |
| ช่วงปีใหม่/สงกรานต์/ลอยกระทง | ของตกแต่งเทศกาล | **Implemented (2026-12-27, ADR-0120):** `new_year` 25 ธ.ค.–5 ม.ค., `songkran` 13–15 เม.ย., `loy_krathong` ตามตารางวันที่ 2025–2030 (local date); static inline SVG motifs; festival overrides night |
| เพิ่มความทรงจำแรก | ปลดล็อกภาพต้นอ่อน | Planned — **M6.3 required (ADR-0128)** |
| กลับมาใช้งานอีกครั้ง | อาตี๋กล่าวต้อนรับ | Planned — **M6.3 required (ADR-0128)** |
| เปิดอัลบั้มหน้าสุดท้าย | ข้อความพิเศษท้ายเล่ม | Planned — **M6.3 required (ADR-0128); Memories scene player closing card ทำแล้ว (ADR-0118); Life Book/album reader ยังเหลือ** |

## 13. Definition of Done (UI/Motion)

- [x] Interactive primitives มี feedback (hover/press/focus/selected/disabled) — Button/ButtonLink/FilterChip/Nav/Input
- [x] ทุก Interactive Component ใหม่มี feedback ครบทุก state — audit 2026-12-28, ADR-0127; เพิ่ม disabled/busy ให้ `FilterChip`/`MemoryLikeChip` (pending = disabled + `aria-busy` + opacity 0.6 + label “กำลังบันทึก...”) และ `aria-expanded` ให้ `MemorySceneAlbumFan`; Matrix ครบใน ADR-0127; unit +3 (325 passed), browser smoke feedback + error ผ่าน
- [x] Loading / Success / Error / Empty state components มีอยู่ในฟีเจอร์หลัก (Tree, Members, Profile, Family)
- [x] ใช้ Motion tokens กลาง (`MOTION_DURATIONS`/`EASING`/`SPRINGS`/`LEVELS`/`MOODS`) ไม่กระจายค่าในหน้าจอ
- [x] Animation หยุด/เปลี่ยนทิศเมื่อกดซ้ำ — Attee tap กันคิว; audit ครบทุก motion interaction 2026-12-28, ADR-0127 (player rapid next→prev เปลี่ยนเป็น `--backward`, fan toggle, reader closing guard, handoff in-flight guard, like sync ref guard + disabled/busy, tree fold/view/camera); smoke ผ่าน
- [x] ไม่มี animation queue สะสมจากการกดเร็วใน mascot tap ปัจจุบัน
- [x] ไม่แสดง Success ก่อน server ยืนยัน (Tree root save ใช้ `TreeSavedNotice` หลัง 200)
- [x] รองรับ Touch/Keyboard ไม่พึ่ง Hover (ปุ่ม/ลิงก์/การ์ดใช้ click/focus; mascot interactive รองรับ Enter/Space)
- [x] Reduced motion ปิด ambient/scroll/transition ทั้งหมด (Playwright ตรวจแล้ว)
- [x] หยุด Ambient เมื่อออกนอก viewport/ซ่อน tab (`useAmbientActive`: visibilitychange + IntersectionObserver)
- [ ] **Decorative motion & Easter eggs (M6 — REQUIRED ไม่ใช่ optional ตาม ADR-0128):** Living Tree กิ่งไม้/ใบไม้ (M6.1) + tree decorative motion (M6.2) committed `3261ebc` (ADR-0133); **M6.3/M6.4 triggers + M6.6 state wiring/polish implemented + committed 2026-12-29 (`dda8d59`) (ADR-0134 — committed 2026-12-29 (`dda8d59`): birthday, welcome back, first-memory sprout, last-page Life Book, memory anniversary, old-photo reveal, deceased remembrance, new-member sprout; state audit + shelf empty mascot)**; M6.5/Phase 7 ยังไม่เริ่ม
- [x] ไม่มี layout shift จาก animation (transform/opacity; ตรวจ overflow 0 หลายจอ)
- [ ] ตรวจ Performance บนมือถือจริง (LCP/CLS/INP/30fps)
- [x] Automated Visual/Axe review desktop + mobile (Playwright/axe 0 ใน scope ที่ทดสอบ)
- [ ] User visual review + video/Playwright trace ของ interaction สำคัญ
- [ ] ได้รับ User Approval ก่อนระบุว่า UI/Motion สมบูรณ์

## 14. หลักฐาน implement รอบ Animation System (2026-12-25 — committed+pushed `b71a492`…`3cc63da`, ADR-0060/0061)

- Shared tokens: `src/lib/constants/ui/motion.ts` เพิ่ม `MOTION_LEVELS` (instant→cinematic) + `MOTION_MOODS` (playful/celebratory/calm/reflective/neutral) + `motion.test.ts`
- Ambient: `AmbientBackdrop` (global), `useAmbientActive` (pause offscreen/hidden), `TreeAmbientLeaves`, `.home-clouds`, `.attee-eye` blink + accessory micro-animations; reduced motion ปิดทุก loop
- Mascot: `mascot-state.ts` 14 states + accessories, `attee-mascot-accessory.tsx`, `AtteeMascot` รองรับ `state`/`interactive`/tap welcome + offscreen pause + blinking; ผูก state กับ login/tree loading/empty/error/member/family/home finale
- Home Scroll Story: `HomeScrollStory` + 4 scenes (`HomeTreeScrollScene`, `HomeAlbumScrollScene`, `HomeTimelineScrollScene`, `HomeBookScrollScene`) ใช้ `useScroll`/`useTransform`, 3D book cover + film strip, mascot finale, ย้อนกลับได้
- Tests: unit **155 passed / 39 skipped** (49 files passed / 12 skipped); e2e **11 passed** (9 เดิม + 2 polish tests ที่อัปเดต assertions journey/ambient/reduced motion); full-stack browser: home 4 scenes/4 timeline steps/ambient/scroll transforms change & reverse/mascot interactive/visibility pause; login normal vs reduced; tree 6 ambient leaves; profile empty state; overflow 0/axe 0 ไม่มี page error
- ข้อจำกัด: scroll-linked scenes ใช้ได้ใน Chromium/Playwright ที่ทดสอบ ยังไม่วัด mobile GPU/FPS จริง; full page camera journey, tree layout morph transitions, shared-element card-to-book, physical drag/page curl, emotional triggers/easter eggs และ ambient offscreen สำหรับ canvas นอกจอ (มี IntersectionObserver) ยัง Planned; automated axe ไม่ใช่ manual a11y review; CI ยังตรวจไม่ได้ (gh ไม่ได้ login)
- งานที่ยังไม่เสร็จทั้งหมดถูกยกไปติดตามใน §15 ด้านล่าง (ไม่บล็อกงานถัดไป Member UI Slice 3B-C / Life Book Memories IT-015 แต่ต้องกลับมาทำเมื่อฟีเจอร์ปลายทางพร้อม)

## 15. Backlog — Motion/Animation ที่ยังไม่เสร็จ (อัปเดต 2026-12-26; กลับมาทำที่นี่)

> กติกา: ทำข้อไหนเสร็จให้เปลี่ยน `[ ]` → `[x]` พร้อมหลักฐาน/commit และอัปเดตตาราง §4–§13; **ห้ามติ๊กถ้ายังไม่มีผลรันจริง**. ทุกข้อต้องคง reduced-motion, ไม่บล็อกการอ่าน/แก้ไขข้อมูล, ไม่เพิ่ม dependency/บริการเสียเงินโดยไม่คุยก่อน. งานเหล่านี้เป็น motion enhancement ไม่บล็อกฟังก์ชันหลัก

### 15.1 Family Tree — Must ก่อน (ดู §10)

- [x] **Node layout interpolation / relayout morph** เมื่อพับ/ขยาย/เปลี่ยน root/group/จัด layout ใหม่: การ์ดเคลื่อนต่อเนื่องไม่กระโดด — `selectMorphStartPositions`/`readTreeLayoutPositions`/`saveTreeLayoutPositions` + `useTreeLayoutMorph` + CSS node transform transition 280ms; reduced static 2026-12-26, ADR-0103; unit +2, browser smoke ผ่าน (family→group 15 distinct transforms, reduced 1)
- [x] **Fold exit/enter morph:** การ์ดลูกหลานย่อ/เคลื่อนกลับหาพ่อแม่ก่อนซ่อน + ตอนขยายเริ่มจาก anchor/parent ที่เห็นอยู่แล้ว glide ไปตำแหน่งจริงพร้อม stagger ตามรุ่น — `buildCollapseFoldMotion`/`buildExpandFoldMotion` + `useTreeFoldMotion` + CSS fold-exit/enter (ปิด `onlyRenderVisibleElements` ชั่วคราวกัน React Flow cull node ที่ delay สูง) 2026-12-27, ADR-0105; unit +3, browser smoke desktop+mobile ผ่าน (ghost 17 transforms, entering 7 ใบ 16–17 transforms, reduced static, axe/overflow 0)
- [x] **Camera animation:** เปลี่ยน root/group เป็น camera flight ต่อเนื่อง + fitView; เปลี่ยน group ให้การ์ดที่ใช้ร่วมกันคงตำแหน่งต่อเนื่อง — คง React Flow canvas เดียว (`useTreeCameraMotion` + `resolveTreeFitViewport` + `useTreeIdentityReset`, ปิด `onlyRenderVisibleElements` ระหว่าง camera motion) 2026-12-27, ADR-0106 (decision: keep canvas/animated viewport, ไม่ใช้ View Transitions API); unit +4, browser smoke desktop+mobile ผ่าน (group 14–15 distinct viewports/shared 14–16 transforms, stored viewport restore, fold restore, fit/go-to-root, root save, reduced jump)
- [x] **Edge draw/fade:** สร้างความสัมพันธ์แล้วเส้นวาดจากต้นทาง→ปลายทาง; ลบแล้วค่อย ๆ หาย — `computeTreeEdgeArrivalMotion`/`recordTreeEdgeArrival` + `useTreeEdgeArrival` + `TreeRelationshipEdge` draw overlay + `TreeEdgeGhosts` (ViewportPortal snapshot) 2026-12-27, ADR-0107; unit +5, browser smoke ผ่าน (create partner: 20 draw frames/dashoffset 1→0/เฉพาะ edge ใหม่; delete: 13 ghost frames/opacity 1→0/เฉพาะ edge เดิม; reduced static; regression fold+camera smokes ผ่าน)
- [x] **Zoom in/out detail reveal:** รายละเอียดบนการ์ดค่อย ๆ ปรากฏ/ลดตาม zoom — `getTreeDetailReveal` + CSS variables (`--tree-detail-reveal`/`--tree-detail-shift`), life-years reveal 0.55–0.85 zoom, reduced static visible 2026-12-26, ADR-0101; unit +2, browser smoke ผ่าน
- [x] **เลือกบุคคล → highlight เส้นความสัมพันธ์โดยตรง** — `buildTreeFlowModel` + `TreeRelationshipEdge` (highlight strokeWidth +0.8, unrelated opacity 0.28, 0.2s fade; reduced static) 2026-12-26, ADR-0099; unit +1, browser smoke ผ่าน
- [x] **Shared-element Card-to-Book:** การ์ดในผัง → หน้า Profile overview header card — `captureTreeCardToBookIntent`/`consumeTreeCardToBookIntent`/`buildCardToBookStartStyle` + `useCardToBookFlight` + `MemberProfileSharedCard` FLIP 360ms; fallback/deep-link/back-forward/reduced static; เลือก CSS/Motion FLIP ไม่ใช้ View Transitions API (ADR-0109, 2026-12-27); unit +4, browser smoke desktop+mobile ผ่าน
- [x] **เพิ่มสมาชิก → การ์ดแจกจากกองไพ่ + Growing Roots:** กิ่งงอกจากสมาชิกเดิมแล้วการ์ดใหม่ปรากฏ — `recordTreeMemberArrival` + `resolveMemberArrivalFolds` + `useTreeMemberArrivalMotion` + `TreeCardDeck` + fold edge growth 2026-12-27, ADR-0108; unit +6, browser smoke ผ่าน (create member UI → branch draw 1 edge + deck/deal transform deck→final + events; expand 8 edges draw + 7 fold-enter; reduced static)
- [x] **Outside-branch temporary view / กลับจาก temporary view:** เทียบ prototype + fade/slide ตอนเปิด/กลับ (enter y12→0 scale .985→1 220ms, exit y0→-8 180ms, canvas fade กลับ 220ms) — `buildTreeTemporaryViewMotion`/`buildTreeBoardReturnMotion` + `TreeTemporaryMemberView` paper sheet + `TreeWorkspace` hold board ระหว่าง exit; `scroll-mt` กัน sticky header บัง; reduced static + canvas reduced audit (การ์ดไม่ผูก tilt style/handler, leaves/selected ring/details/edge/fold/deal/camera static) 2026-12-27, ADR-0110; unit +3, browser smoke desktop+mobile+320+reduced ผ่าน (viewport/zoom/fold/selected คงเดิม, overflow 0, axe main 0)

### 15.2 Mascot Behavior System (ดู §7)

- [x] **ผูก state ที่ยังไม่มี trigger จริง:** `birthday` trigger ใช้แล้วบน Member profile (1C.3, ADR-0134 — exact-day/birth-month ตาม ADR-0130); `timeCapsule` ยังรอ Phase 7; `longIdle`/`goodbye`/`memoryFound` ทำแล้ว (ADR-0100/0112/0113) — **เหลือ `timeCapsule` (Phase 7)**
- [x] **Gaze panning (มองไปรอบ ๆ)** และ **Idle อัตโนมัติ** (นั่งพัก/อ่านหนังสือ/หลับ) — Idle อัตโนมัติ (`longIdle` timer 20s + activity/visibility reset) ADR-0100; gaze panning (`att-e-gaze` 11s เฉพาะ idle/longIdle, pause offscreen/hidden, reduced static) ADR-0102 — 2026-12-26; pointer-aware gaze (M2.1, mouse `pointerType` เท่านั้น, radial clamp ≤4 SVG units จากแนวดวงตา, CSS vars `--attee-gaze-x/y` + `data-mascot-gaze="pointer"`, กลับ scripted เมื่อออก/touch/blur/offscreen/reduced) 2026-12-27, ADR-0111
- [x] **ตรวจ state wiring ครบทุกหน้า (audit 1C.3, ADR-0134):** ตรวจ login/home/members/forms/memories/media/Life Book shelf/tree — state `welcome`/`empty`/`error`/`saving`/`uploading`/`success`/`memoryFound`/`birthday` ใช้ครบ; เพิ่ม `AtteeMascot empty` บน Life Book Shelf empty state (polish); ฟอร์ม create/edit บางหน้าไม่ใส่ mascot inline โดยเจตนา (ใช้ busy/notice เดิม) — matrix อยู่ใน ADR-0134
- [x] **ตรวจ rapid state transitions/queue ซ้ำ (audit 1C.3, ADR-0134):** trigger ใหม่ทุกตัวไม่มี timer/interval queue; birthday/first-memory ใช้ one-shot storage + rAF cleanup; welcome ใช้ effect เดียว + rAF cleanup; reduced static ครอบคลุมทุก animation ใหม่; smoke ยืนยัน reload ไม่ replay ซ้ำ

### 15.3 Ambient Animation (ดู §5)

- [x] **ภาพถ่ายเด่นลอยขึ้นลงเบา ๆ** ใน Memories/Gallery จริง — Memories list covers + detail scene photos + player photo (`AmbientPhotoFloat`, pause offscreen/hidden, reduced static) 2026-12-26, ADR-0094; Gallery page ยังไม่มีหน้า
- [x] **Ambient ในหน้าอ่านเรื่องราว Living Stories** หลังมีหน้า (ห้ามใส่ใน Form/Editor) — `MemoryStoryAmbientScroll` ใน Memory detail reader (`!display.isDraftOnly`): fixed ambient layer หลัง content z10, 6 motes drift 11–18s, 2 parallax layers ตาม `useScroll` (far -64px/near +92px), fixed reading-progress line `scaleX` 3px, `useAmbientActive` pause + reduced static/hide progress; ไม่ mount ใน draft-only/Form/Editor; 2026-12-27, ADR-0124; unit +2 (314 passed), browser smoke desktop scroll/reduced/mobile + draft/archived ผ่าน (overflow 0, axe main 0)
- [ ] **Performance/device proof ของ ambient** (mobile GPU, canvas offscreen, hidden tab — มี `useAmbientActive` แล้ว แต่ยังไม่มี device proof)

### 15.4 Physical Interaction / Modern Skeuomorphism + 3D (ดู §8)

- [x] **ลากการ์ด + rotate ตามแรง + ปล่อย spring**, Card Shuffle — **M4 Boards implemented 2026-12-30:** IT-013D drag/resize/rotate + release spring + Like heart bloom (ADR-0138); **Card Shuffle + mood triggers implemented + verified + committed 2026-12-30 (code `7574771`) (ADR-0151):** ปุ่ม "สับเปลี่ยนการ์ด" บน canvas (one-shot playful 0.42s + stagger/tilt, ไม่เปลี่ยนข้อมูล) + object deal-in หลังสร้างสำเร็จ (`our-board-object-deal` playful) + `buildBoardMoodStyle` CSS vars; unit 475 passed/47 skipped + targeted smoke `smoke-m4-boards-shuffle-mood.mjs` ผ่าน (desktop + reduced mobile, no overflow); ยังไม่รัน full e2e/axe/device/Firefox/Safari/perf
- [x] **Fan Spread / Pull-out photo** (Memories album) — optional `MemorySceneAlbumFan` ระหว่าง player กับ scene grid เดิม; open button, per-scene button + `aria-pressed`, caption `role=status`, list เดิมคงอยู่, CSS-only animation/reduced static, `buildSceneFanStyle` clamp spread 104px/angle 16°; 2026-12-27, ADR-0122; unit +4 (308 passed), browser smoke desktop click/keyboard/reduced + mobile touch ผ่าน (axe main 0, overflow 0)
- [x] **Page Curl / Cover Closing** (Life Book reader) — `MemberLifeBookReader` + `useMemberLifeBookReader` + `resolveLifeBookTurnDirection`; ปุ่มเปิด/ปิดหนังสือ (`aria-expanded`), prev/next, status หน้า X จาก N, CSS 3D page curl 460ms + `::after` curl shadow, cover เปิด/ปิด `rotateY(-108°/0°)` 460ms, reduced instant/static; list การ์ด Life Book เดิมยังเป็น fallback; 2026-12-27, ADR-0123; unit +4 (312 passed), browser smoke desktop click+close/reduced/mobile touch ผ่าน (axe main 0, overflow 0)
- [x] **Living Tree branching form (แผนผังแบบต้นไม้แตกกิ่งก้าน + entry growth animation) — M6.1 implemented + committed 2026-12-29 (ADR-0133 — code `3261ebc`):** กิ่งไม้ cubic bezier แทนเส้นความสัมพันธ์ (พ่อแม่→ลูก + ใบไม้, คู่ครอง + หัวใจ, อดีตคู่ + หัวใจแตก) + legend เหลือ 3 แบบ + ระยะห่างสมาชิกกว้างขึ้น; กิ่งทุกเส้นลากเส้นค่อย ๆ วาด + ใบผลิ/sway + หัวใจ pop + replay + กิ่งใหม่เมื่อเพิ่มสมาชิก; คงการ์ด/พื้นหลัง/controls/detail เดิม (detail subtype เดิม); unit 349 passed/47 skipped + targeted smoke `smoke-living-tree-v2.mjs` desktop/mobile/reduced ผ่าน; ยังไม่รัน regression smokes เดิม/device/Firefox/Safari/perf
- [x] **Tree decorative motion — M6.2 implemented + committed 2026-12-29 (ADR-0133 — code `3261ebc`):** ใบ sway/ร่วง + แตะพื้นต้นไม้→ใบร่วง + กิ่ง/ใบ sprout เมื่อเพิ่มสมาชิก + pause นอกจอ/ซ่อน tab + reduced static; targeted smoke desktop/mobile/reduced ผ่าน (axe main 0/overflow 0); ยังไม่รัน device/Firefox/Safari/perf
- [ ] **Envelope Unfold**, **Film Unroll**, **Lid Opening** (Time Capsule) — **M6.5 required (ADR-0128); Time Capsule อยู่ Phase 7; Film Unroll/Envelope ทำเมื่อ surface พร้อม; WebGL/Three.js อนุมัติหลักการ 2026-12-28 ภายใต้ guardrails (ฟรี/lazy/fallback/perf/reduced/อนุมัติต่อชิ้น)**
- [ ] **3D realism:** ปัจจุบัน CSS 3D (login door, home book cover, book shell) — **WebGL/Three.js อนุมัติหลักการ 2026-12-28** (“ได้ ok”) ให้พิจารณาเมื่อ CSS/SVG ให้ผลไม่พอ: ต้องฟรี/opensource, lazy-load, มี fallback, reduced static, พิสูจน์ bundle/perf มือถือ, ขออนุมัติต่อ piece; **ห้ามคัดลอกโค้ด/asset ที่มีลิขสิทธิ์** — ยังไม่เพิ่ม dependency ในรอบนี้
- [x] **Polaroid upload appearance** — Memories scene add/upload (2026-12-26, ADR-0096) + Member profile image หลังบันทึกสำเร็จ (2026-12-26, ADR-0098); reduced static; ยังไม่มี device performance proof (อยู่ §15.3/§15.9)

### 15.5 Signature Animations (ดู §9)

- [x] **The Growing Roots (ของจริง):** เพิ่มสมาชิก → กิ่งงอกจากสมาชิกเดิม → การ์ดใบใหม่ปรากฏ — member creation UI/relationship manager บันทึก arrival markers หลัง server สำเร็จ; กิ่งวาดผ่าน edge draw overlay; การ์ด deal จาก deck พร้อม stagger ตามรุ่น; reduced static 2026-12-27, ADR-0108
- [x] **Memory Bloom:** ภาพความทรงจำกระจายออกเหมือนดอกไม้บานใน Gallery/Memory Collection — Memories list cards bloom entrance (opacity/translateY/scale + stagger, `MOTION_MOODS.reflective`/`MOTION_LEVELS.micro`, reduced static) 2026-12-26, ADR-0095; Fan Spread/Pull-out แยกอยู่ §15.4
- [x] **Life Comes Alive (เต็มรูปแบบ):** shared-element การ์ดสมาชิก → ปกหนังสือ → เปิดเผยเรื่องราว — tree card → profile header FLIP (ADR-0109) + CTA “เปิด Life Book” บน header card → `.our-book-handoff` overlay morph ตาม live Life Book cover rect (420ms, smooth scroll + settle, pointer-events none/aria-hidden) → cover เปิดเผยหน้าเรื่องแรก (reuse M3.2 cover open) + focus toggle; reduced/no-rect/open แล้ว fallback scroll+focus ไม่มี overlay; empty Life Book ไม่มี CTA; 2026-12-27, ADR-0125; unit +6 (320 passed), browser smoke desktop+reduced+empty+mobile + regression M1.6/M3.2 ผ่าน (overflow 0, axe main 0)

### 15.6 Emotional Animation (ดู §11)

- [x] **Trigger จริงตามเหตุการณ์ (1C.3, ADR-0134 — committed `dda8d59`):** เพิ่มสมาชิกใหม่ (leaf sprout, 1C.2), วันเกิด (ADR-0130), วันครบรอบ (memory event date), พบภาพเก่า (≥20 ปี), อ่านเรื่องผู้ล่วงลับ (soft fade), บันทึกเรื่องราวแรก (first memory sprout + `memoryFound`) — ทำแล้ว; **เหลือ Phase 7:** On This Day, เปิด Time Capsule (M6.4/M6.5)
- [x] **ใช้ `MOTION_MOODS` จริงใน component:** `buildMemoryBloomStyle` (`reflective`, ADR-0095) + M5.1 token adoption (`neutral`/`calm`/`playful` ใน PageTransition, profile book experience, VerifiedNotice, logo, tree/card/nav pills, ADR-0126, 2026-12-27) + M4 Boards `buildBoardMoodStyle("playful")` ให้ shuffle/deal-in (ADR-0151, 2026-12-30) — เลือก mood ตามเหตุการณ์ ไม่ใช้ speed เดียวทุกจุด

### 15.7 Easter Eggs & Discovery (ดู §12 — REQUIRED ไม่ใช่ optional ตามผู้ใช้ 2026-12-28; M6.2/M6.3, ADR-0128)

- [x] แตะอาตี๋ → ตอบสนอง/โบกมือ (ทำแล้วเฉพาะ Home finale; ถ้าจะขยายไปจุดอื่นให้เพิ่มในรายการนี้)
- [x] แตะต้นไม้ → ใบไม้ร่วงเล็กน้อย — implemented + committed 2026-12-29 (ADR-0133, code `3261ebc`): แตะพื้นว่าง canvas → ใบร่วงชั่วคราว 9 ใบ (reduced ไม่ spawn), pause นอกจอ; targeted smoke desktop/mobile ผ่าน
- [x] เปิดเว็บตอนกลางคืน → อาตี๋ในชุดนอน (22:00–05:00 local; `data-mascot-occasion="night"` + CSS pajama palette/overlay inline SVG static; 2026-12-27, ADR-0120; unit +3, smoke local-time/reduced/mobile ผ่าน)
- [x] เปิดในวันเกิด → ลูกโป่งที่ Profile — implemented + committed 1C.3 (ADR-0134, code `dda8d59`): exact-day/birth-month ตาม ADR-0130 + balloon/confetti + AtteeMascot `birthday`, one-shot ต่อวัน, reduced static; smoke ผ่าน
- [x] ช่วงปีใหม่/สงกรานต์/ลอยกระทง → ของตกแต่งเทศกาล (`new_year` 25 ธ.ค.–5 ม.ค., `songkran` 13–15 เม.ย., `loy_krathong` ตามตารางวันที่ 2025–2030; festival priority > night; static inline SVG tokens; 2026-12-27, ADR-0120)
- [x] เพิ่มความทรงจำแรก → ปลดล็อกภาพต้นอ่อน — implemented + committed 1C.3 (ADR-0134, code `dda8d59`): first published memory → animated sprout + `memoryFound` (one-shot; reduced static); smoke ผ่าน
- [x] กลับมาใช้งานอีกครั้ง → อาตี๋กล่าวต้อนรับ — implemented + committed 1C.3 (ADR-0134, code `dda8d59`): Home banner เมื่อกลับมาข้ามวัน + AtteeMascot `welcome` + dismiss; reduced static; smoke ผ่าน
- [x] เปิดอัลบั้มจนถึงหน้าสุดท้าย → ข้อความพิเศษท้ายเล่ม — implemented + committed 1C.3 (ADR-0134, code `dda8d59`): Life Book profile reader + shelf overlay แสดงข้อความท้ายเล่ม (`data-life-book-final-note`/`data-shelf-final-note`); Memories scene player closing card เดิม (ADR-0118); reduced static; smoke ผ่าน

### 15.8 Motion Levels / Token Adoption (ดู §2–§3)

- [x] **ใช้ `MOTION_LEVELS` / `MOTION_MOODS` ใน component จริง:** เริ่มใช้ใน `buildMemoryBloomStyle` (`MOTION_MOODS.reflective` + `MOTION_LEVELS.micro`, 2026-12-26 ADR-0095); M5.1 เปลี่ยน component/hook เดิมที่ใช้ `MOTION_DURATIONS`/`MOTION_SPRINGS` + literal durations เป็น `MOTION_LEVELS`/`MOTION_MOODS` ทั้งหมด (PageTransition neutral, ScrollReveal signature, MemberProfileBookExperience calm/neutral/signature, VerifiedNotice playful, BranchingRootsLogo signature/micro/playful, NavActiveIndicator/TreeViewSwitch calm, tree inline neutral, useTreeCardMotion playful/calm/neutral; คง legacy tokens เป็น deprecated เฉย ๆ ไม่มี runtime import) 2026-12-27, ADR-0126; unit +2 (322 passed), browser smoke home/profile/tree/reduced + regression smokes ผ่าน

### 15.9 Definition of Done ที่ยังเปิด (ดู §13)

- [x] ตรวจ feedback ครบทุก state (hover/press/focus/selected/disabled/loading/success/error/empty) ของ interactive component ใหม่ทุกตัว — audit 2026-12-28, ADR-0127; `FilterChip` + `MemoryLikeChip` pending disabled/busy/opacity, list disable-while-pending, shared detail/closing pending, `MemorySceneAlbumFan` aria-expanded; unit +3 (325 passed), smoke desktop/reduced/mobile + focused error path ผ่าน (axe `main` 0, overflow 0)
- [x] Animation หยุด/เปลี่ยนทิศเมื่อกดซ้ำครบทุก interaction (ไม่ใช่แค่ mascot tap) — audit 2026-12-28, ADR-0127; player rapid reversal, fan toggle, reader closing guard, Life Comes Alive in-flight repeat guard, like synchronous double-click guard (1 request), tree fold/view/camera existing evidence; smoke ผ่าน
- [ ] **Performance มือถือจริง:** LCP/CLS/INP/30fps ของ ambient/scroll/tree transitions (ยังไม่มี device proof)
- [ ] **User visual review** (desktop + mobile) + **video/Playwright trace** ของ interaction สำคัญ
- [ ] **ได้รับ User Approval** ก่อนระบุว่า UI/Motion สมบูรณ์
- [ ] ตรวจ Firefox/Safari/200% zoom/device เพิ่มเติมจากหลักฐาน Chromium/Playwright เดิม
- [ ] **Decorative motion / Easter eggs (M6 — REQUIRED ตาม ADR-0128):** Living Tree + tree decorative motion **committed `3261ebc` (ADR-0133)**; M6.3/M6.4 triggers + M6.6 state wiring/polish **implemented + committed 2026-12-29 (`dda8d59`) (ADR-0134 — committed 2026-12-29 (`dda8d59`): birthday/welcome back/first memory/last page/anniversary/old photo/remembrance/new-member sprout + state audit)**; M6.5/Phase 7 ยังไม่เริ่ม

### 15.10 แผนทำ Motion รอบถัดไป (อัปเดต 2026-12-28 — ต้องอนุมัติ scope ก่อนเริ่มแต่ละ increment)

> แผนนี้ไม่เปลี่ยนสถานะ `[x]` ของ §15.1–§15.9 — รายการที่ยัง `[ ]` คือยังไม่ทำ. ทุก increment ต้องทำเป็น slice เล็ก (code + unit test + targeted browser smoke + ADR + อัปเดตเอกสาร), คง `prefers-reduced-motion` เป็น final static state, ไม่บล็อกการอ่าน/แก้ไขข้อมูล, success effect รอ server ยืนยันก่อน, ใช้ transform/opacity เป็นหลัก, ไม่เพิ่ม dependency/บริการเสียเงินโดยไม่คุยก่อน

**ลำดับที่แนะนำ (อัปเดต 2026-12-29, ADR-0128/0133/0134):** M1 Family Tree (done) → M2 Mascot & micro-delight (done) → M3 Memories/Life Book physical & scroll (done) → M5.1 token adoption (done) + M5.2 feedback/repeat-direction audit (done) → **M6.7 Life Book open-book (done, committed) → birth data ADR-0130 (done, committed) → M6.8 Life Book Shelf/book/color (done, committed) → M6.1/M6.2 Living Tree relationship branches (done, committed `3261ebc`) → M6.3/M6.4 triggers + M6.6 state wiring/polish (implemented + committed 2026-12-29 (`dda8d59`), ADR-0134 — committed 2026-12-29 (`dda8d59`))** → **M4 Boards (IT-013/014)** → **M5 QA/device/visual proof (Phase 6, หลัง M6)** → Phase 7 motion (On This Day/Time Capsule + M6.4/M6.5 ส่วนที่ผูก Phase 7)

#### M1 — Family Tree Motion (Must ก่อน; รายการติดตามใน §15.1)

| ID | Increment | แนวทาง/ขอบเขต | Acceptance / หลักฐานที่ต้องมี | สถานะ |
| --- | --- | --- | --- | --- |
| M1.1 | **Node layout interpolation / relayout morph** | คงตำแหน่ง node ที่แสดงบน canvas แล้ว interpolate ไปตำแหน่งใหม่เมื่อ fold/expand/เปลี่ยน root/group/จัด layout (React Flow node position interpolation + FLIP/transform; ไม่อ่าน/แก้ layout ฝั่ง server) | การ์ดเคลื่อนต่อเนื่องไม่กระโดดในทุกกรณี; fold badge/selection ไม่กระพริบ; reduced motion = ตำแหน่งสุดท้ายทันที; unit + browser smoke fold/expand/root; ไม่มี overflow | Implemented 2026-12-26 (ADR-0103) |
| M1.2 | **Fold exit/enter morph** | ตอนพับ: การ์ดลูกหลานย่อ/เคลื่อนกลับหาพ่อแม่/จุดเริ่มกิ่งก่อนซ่อน; ตอนขยาย: ย้อนกลับพร้อม stagger ตามรุ่น (ใช้ `compute-tree-fold-view` + exit animation) | พับแล้วไม่มีการ์ดค้าง/กระโดด; badge ซ่อน N คนถูกต้อง; reduced motion ซ่อน/แสดงทันที; browser smoke พับ/ขยาย | Implemented 2026-12-27 (ADR-0105) |
| M1.3 | **Camera animation root/group + fitView** | เปลี่ยน root/group เป็น camera flight ต่อเนื่องด้วย motion duration; เปลี่ยน group ผ่าน `TreeBranchSwitcher` ให้การ์ดที่อยู่ทั้งสองสาขาคงตำแหน่ง/เคลื่อนต่อเนื่อง (decision: คง canvas + animated viewport, ไม่ใช้ View Transitions API) | root/group/ปุ่ม fit/จุดเริ่มต้นเคลื่อนต่อเนื่อง; กลับจาก group แล้ว viewport/fold เดิมตาม storage; reduced motion กระโดดทันที; decision note ใน ADR | Implemented 2026-12-27 (ADR-0106) |
| M1.4 | **Edge draw/fade** | สร้างความสัมพันธ์แล้วเส้นวาดจากต้นทาง→ปลายทาง (stroke dash/pathLength ตาม segment); ลบแล้วค่อย ๆ หาย; ส่ง arrival intent จาก relationship manager (เช่น marker keyed treeRevision/relationshipId) แล้วเล่นบนผัง | วาดเฉพาะเส้นใหม่/เปลี่ยน; ไม่ replay ทั้งผัง; reduced static; unit flow model + browser smoke (ถ้า cross-route ต้องมี fallback) | Implemented 2026-12-27 (ADR-0107) |
| M1.5 | **Growing Roots + card deal + expand branch line growth** | เพิ่มสมาชิก/ความสัมพันธ์แล้วกิ่งงอกจากสมาชิกเดิมก่อนการ์ดใหม่ปรากฏ; การ์ดใหม่แจกจากกอง/deck + entrance stagger ตามรุ่น; ขยายกิ่งแล้วเส้นเติบโตต่อเนื่อง; ใช้ pattern arrival marker แบบ `findAddedScene`/Polaroid | กิ่งวาดจาก parent → การ์ดใหม่ปรากฏหลัง server ยืนยัน; reduced motion แสดงการ์ด/เส้นสุดท้ายทันที; browser smoke สร้างสมาชิก/ความสัมพันธ์แล้วกลับผัง | Implemented 2026-12-27 (ADR-0108) |
| M1.6 | **Shared-element Card-to-Book** | การ์ดในผัง → หน้า Profile/Life Book (`MemberProfileBookExperience`/book shell); **decision: CSS/Motion FLIP + fallback ไม่ใช้ View Transitions API** | เลือกแนวทางพร้อม ADR ก่อนเริ่ม; มี fallback/reduced static; ไม่พัง back/forward และ deep link; browser smoke desktop/mobile | Implemented 2026-12-27 (ADR-0109) |
| M1.7 | **Outside-branch temporary view polish + canvas reduced-motion audit** | เทียบ prototype, เก็บรายละเอียด fade/slide ตอนเปิด/กลับ temp view, ตรวจ reduced motion/overflow หลังแก้ canvas ข้างเคียง | visual/reduced/overflow ผ่าน; ไม่เปลี่ยน viewport/zoom/fold/selected เดิม | Implemented 2026-12-27 (ADR-0110) |

#### M2 — Mascot & micro-delight (ไอเดียที่เสนอเพิ่ม §15.11 + ต่อยอด §15.2)

1. Pointer-aware gaze → mascot goodbye → memoryFound after publish → Like heart bloom → verified checkmark rollout → MediaImage load-in → notice micro-motion → scene player closing card → scroll reveal → seasonal variants (รายละเอียด checkbox ใน §15.11)
2. ทุกตัวต้องไม่บังคับ interaction/ไม่กลบเนื้อหา, เคารพ reduced motion, ไม่รอ animation ก่อนทำ mutation และ success effect ต้องเกิดหลัง server 200 เท่านั้น
3. ก่อนเพิ่ม state trigger ใหม่ ให้ตรวจ state wiring/rapid transition ใน §15.2 และอัปเดต `mascot-state.ts` labels/behavior ถ้าจำเป็น

#### M3 — Memories / Life Book physical & scroll (ต่อจาก §15.3–§15.5)

1. **Fan Spread / Pull-out photo** ใน Memories scene album/gallery (interaction แยกจาก auto animation; ต้องมีปุ่ม/list ทางเลือกสำหรับ touch/keyboard) — **Implemented 2026-12-27 (ADR-0122):** `MemorySceneAlbumFan` + `buildSceneFanStyle`; open/close button, card buttons click/tap/Enter, pull-out + caption, existing list alternative, reduced static; unit +4, smoke desktop/reduced/mobile ผ่าน
2. **Page Curl / Cover Closing** ใน Life Book/Memory reader (CSS 3D + fallback; reduced motion เป็นการเปลี่ยนหน้าทันที) — **Implemented 2026-12-27 (ADR-0123):** `MemberLifeBookReader` ใน Member profile Life Book; open/close cover 3D, prev/next page curl + shadow, status counter, list เดิม fallback, reduced instant; unit +4, smoke desktop/reduced/mobile ผ่าน
3. **Living Stories ambient/scroll** เมื่อมีหน้าอ่านเรื่องราวจริง (ห้ามใส่ใน Form/Editor) — **Implemented 2026-12-27 (ADR-0124):** `MemoryStoryAmbientScroll` ใน published/archived Memory detail reader; ambient fixed layer + 6 drifting motes + 2 scroll parallax layers + top reading progress; draft-only/form ไม่มี ambient; reduced static; unit +2, smoke desktop/reduced/mobile/draft/archived ผ่าน
4. **Life Comes Alive** ต่อเนื่องจาก Card-to-Book (§M1.6) — **Implemented 2026-12-27 (ADR-0125):** profile header CTA “เปิด Life Book” → card-to-cover fixed overlay morph (translate+scale ตาม live cover rect, 420ms + scroll settle) → reader เปิดหน้าแรกด้วย cover 3D เดิม; reduced/ไม่มี rect/เปิดอยู่แล้ว = scroll+focus/open ทันที; empty Life Book ไม่มี CTA; unit +6, smoke desktop/reduced/empty/mobile + regression M1.6/M3.2 ผ่าน

#### M4 — Boards (IT-013/014 — หลังมีฟีเจอร์บอร์ดจริง)

1. Drag/rotate ตามแรง + ปล่อย spring, Card Shuffle, Like heart บนบอร์ด, mood triggers ตามเหตุการณ์ (ดู §8/§11/§4)
   - **IT-013D first slice (implemented + verified + committed 2026-12-30 (code `3233a38`) — [ADR-0138](adr/0138-it013d-board-editor-and-m4-first-slice.md)):** drag/resize/rotate วัตถุตามแรง + ปล่อย release spring (`our-board-release-move/resize/rotate` 320–340ms, reduced static) + Like heart bloom บนบอร์ด (heart beat 420ms + 3 sparks หลัง server ยืนยัน Like, reduced ปิด animation/ซ่อน sparks)
   - **Card Shuffle + mood triggers (implemented + verified + committed 2026-12-30 (code `7574771`) — [ADR-0151](adr/0151-m4-boards-card-shuffle-and-mood-triggers.md)):** ปุ่ม "สับเปลี่ยนการ์ด" บน canvas (44px) + one-shot sheet shuffle (stagger/tilt ±18px/±1.8deg, playful 0.42s ease-out; disabled ระหว่างเล่น; ไม่เปลี่ยนข้อมูล/ตำแหน่ง/ไม่มี request) + `board-motion.ts` mood CSS vars/ms + `buildBoardSheetStyle` shuffle vars (ใช้งานจริง) + object created ผ่าน UI แสดง `our-board-object-deal` (playful 0.42s, reduced static); unit 475 passed/47 skipped + targeted smoke desktop/reduced-mobile ผ่าน (no overflow, no page errors, cleanup DB 0)

#### M5 — Token adoption + QA / device proof (ก่อนปิด Phase / go-live)

1. ใช้ `MOTION_LEVELS`/`MOTION_MOODS` ใน component เดิมที่ยังใช้ `MOTION_DURATIONS`/`MOTION_SPRINGS` (คงค่าเดิมหรือ map ให้ตรงระดับก่อน refactor) — **Implemented 2026-12-27 (ADR-0126, M5.1):** runtime component/hook ทั้งหมดใช้ `MOTION_LEVELS`/`MOTION_MOODS` (deprecated legacy tokens ไม่ถูก import; บังคับด้วย unit test), spring สำคัญแปลงเป็น duration/bounce จาก mood; unit +2, smoke home/profile/tree/reduced + regression ผ่าน
2. ตรวจ DoD §15.9 ให้ครบ: feedback ทุก state, หยุด/เปลี่ยนทิศเมื่อกดซ้ำ, performance มือถือจริง (LCP/CLS/INP/30fps), Firefox/Safari/200% zoom/device, visual review + Playwright trace/video, user approval — **M5.2 feedback/repeat-direction audit Implemented 2026-12-28 (ADR-0127):** audit matrix + pending disabled/busy + sync repeat guards + aria-expanded fan; unit +3 (325 passed), smoke desktop/reduced/mobile + focused error ผ่าน — **ยังเปิด:** device performance/Firefox/Safari/200% zoom/visual review/trace/video/user approval (Phase 6 — ทำหลัง M6 เพื่อให้ visual QA ครอบ Living Tree/decorative motion)

#### M6 — Living Tree & Delight (REQUIRED — decorative motion, Easter eggs, living tree; ทำ Motion/Visual บนหน้าจอที่มีอยู่ก่อน Boards ตาม ADR-0128 อัปเดต 2026-12-28)

> **ไม่ใช่ optional:** ผู้ใช้ย้ำ 2026-12-28 ว่าความสวยงาม/motion/animation สำคัญมาก; M6 เป็น required scope ที่ต้องทำก่อนถือ Motion/Visual สมบูรณ์ — ลำดับใหม่: ปิด motion/visual บนหน้าจอที่มีอยู่ (M6.8, M6.1–M6.4, M6.6 + birth data ADR-0130) ก่อน Boards; ส่วนที่ผูก Phase 7 (On This Day/Time Capsule + M6.5) ทำพร้อม Phase 7 — **M6.7/M6.8 committed; 1C.0 committed; 1C.1 committed; 1C.2 committed (`3261ebc`); M6.3/M6.4/M6.6 implemented + committed 2026-12-29 (ADR-0134 — code `dda8d59`; birthday/welcome back/first memory/last page/anniversary/old photo/remembrance/new-member sprout + state audit); M6.5/Phase 7 ยังไม่เริ่ม**

| ID | Increment | แนวทาง/ขอบเขต | Dependencies | Acceptance / หลักฐาน |
| --- | --- | --- | --- | --- |
| M6.1 | **Living Tree branching form + growth animation (implemented + committed 2026-12-29, ADR-0133 — code `3261ebc`)** | **ขอบเขตสุดท้ายหลังผู้ใช้ตรวจ prototype 2026-12-29:** กิ่งไม้ cubic bezier แทนเส้นความสัมพันธ์ — พ่อแม่→ลูก + ใบไม้ (ยุบ subtype ทั้งหมดเหลือ “พ่อแม่”), คู่ครอง + หัวใจ (ยุบ “คู่สมรส” เหลือ “คู่ครอง”), อดีตคู่ + หัวใจแตก; legend เหลือ 3 รายการ; กิ่งทุกเส้น **ลากเส้นค่อย ๆ วาด** + ใบผลิ/sway + หัวใจ pop; ปุ่มเล่นการเติบโต replay; ระยะห่างสมาชิกกว้างขึ้น (columnGap 56/rowGap 104, desktop readable min zoom 0.52); **คงการ์ดสมาชิกเดิม, พื้นหลัง/โทนสีเดิม, controls/fold/group/root/temp/list/detail เดิม (detail subtype เดิม)**; reduced static | unit **349 passed/47 skipped** (112/14) + format/lint 0 warnings/typecheck/build; targeted smoke `smoke-living-tree-v2.mjs` desktop/mobile/reduced: 10 edges/43 leaves/5 hearts (1 former), legend 3, early branch draw >0.1→settled, replay resets all, highlight 3/dim 7, fold expand 12 cards, leaf fall 9, arrival 120ms, axe main 0/overflow 0/no errors; **ยังไม่รัน** full e2e/integration/M1 tree regression smokes/Firefox/Safari/real device/perf 300–1,000 |
| M6.2 | **Tree decorative motion & ambient (implemented + committed 2026-12-29, ADR-0133 — code `3261ebc`)** | ใบไม้ sway เบา ๆ (deterministic delay/duration), แตะพื้นว่างต้นไม้→ใบร่วงชั่วคราว 9 ใบ (`§15.7`), กิ่ง/ใบใหม่ sprout เมื่อเพิ่มสมาชิก (arrival marker → --branch-delay 120ms + original card deal), pause leaf sway เมื่อ canvas นอกจอ/ซ่อน tab; reduced motion static และไม่ spawn ใบร่วง; ไม่บังการ์ด/pointer | unit + targeted smoke desktop/mobile/reduced ผ่าน (fall leaves 9, ambient paused, arriving edges 4, axe main 0, overflow 0); ยังไม่รัน device/Firefox/Safari/200% zoom/perf |
| M6.3 | **Easter eggs & return moments (required) — implemented + committed 2026-12-29 (ADR-0134 — code `dda8d59`)** | เปิดในวันเกิด → ลูกโป่ง/confetti + AtteeMascot `birthday` ที่ Profile **ตาม ADR-0130** (exact day/birth-month, timezone ครอบครัว, deceased excluded, one-shot ต่อวัน; reduced static); ความทรงจำแรก → animated sprout + `memoryFound`; กลับมาใช้งานอีกครั้ง → AtteeMascot `welcome` บน Home (ข้ามวัน); Life Book หน้าสุดท้าย → ข้อความท้ายเล่มทั้ง profile reader + shelf overlay; `timeCapsule` trigger รอ Phase 7 | increment birth data ADR-0130 (แล้ว) | unit + targeted smoke `smoke-m6-3-4-triggers.mjs` desktop/mobile/reduced ผ่าน (one-shot reload static, axe main 0, overflow 0, no errors); screenshots `v7-m6-*`; ยังไม่รัน device/Firefox/Safari/perf |
| M6.4 | **Emotional / celebration triggers — implemented + committed 2026-12-29 (ADR-0134 — code `dda8d59`)** | เพิ่มสมาชิกใหม่ leaf sprout (1C.2); วันเกิด cake/confetti ตาม ADR-0130 (1C.3); วันครบรอบ memory event date day precision ≥1 ปี → heart pulse; พบภาพเก่า event year ≥20 ปี → sepia→clear; อ่านเรื่องผู้ล่วงลับ (memory tagged deceased) → soft-fade remembrance; บันทึกเรื่องราวแรก → first memory sprout + `memoryFound`; On This Day/Time Capsule = Phase 7 (M6.4/M6.5) | ข้อมูลวันเกิด ADR-0130 (แล้ว); memory tags/eventDate เดิม | mood/trigger mapping (`MOTION_MOODS`/CSS); reduced static; targeted smoke desktop/mobile/reduced ผ่าน (anniversary/remembrance/old-photo/first-sprout); visual review screenshots; ยังไม่รัน device/Firefox/Safari/perf |
| M6.5 | **Physical / 3D set pieces** | Envelope Unfold, Film Unroll, Lid Opening (Time Capsule); 3D richness — CSS 3D/SVG ก่อน; **WebGL/Three.js อนุมัติหลักการ 2026-12-28** ภายใต้ guardrails: ฟรี/lazy/fallback/reduced static/perf proof/อนุมัติต่อชิ้น; เสียงได้แบบ user-initiated + mute + ไม่ autoplay | Time Capsule/Phase 7; approval ต่อ set piece | prototype/approval; reduced static/fallback; ไม่เพิ่ม dependency โดยไม่คุย; หลักฐาน bundle/perf |
| M6.6 | **Mascot/state wiring & delight polish — audit + polish 2026-12-29 (ADR-0134 — committed `dda8d59`)** | ตรวจ state wiring ครบทุกหน้า (login/home/members/forms/memories/media/Life Book shelf/tree); เพิ่ม `AtteeMascot empty` บน Life Book Shelf empty state; rapid transitions/queue audit: trigger ใหม่ไม่มี timer/interval queue, one-shot storage + rAF cleanup, reduced static ครอบคลุม | ต่อเนื่องทุก increment | audit matrix ใน ADR-0134 + `memory-moment-trigger-guards.test.ts` + smoke reload/no-queue ผ่าน; ยังไม่รัน full page-by-page visual/device audit |
| M6.7 | **Life Book — open book experience** | หนังสือปกแข็ง: ปกสัน/กรอบ/ornament/ชื่อสมาชิก, เปิดเป็นสองหน้าคู่ (≥640px) หรือหน้าเดียว (มือถือ) + gutter/ribbon/ขอบหนังสือ, ภาพปกความทรงจำจริง (`coverMediaId`) + fallback bookplate, page curl เดิม; คง list fallback/data hooks/handoff | **ทำแล้ว + committed 2026-12-28 (ADR-0129)** | unit + targeted smoke desktop/reduced/mobile + regression M3.2/M3.4 ผ่าน; overflow 0/axe main 0; reduced static |
| M6.8 | **Life Book Shelf + full-screen book + Member `lifeBookColor` (แนวทาง A — CSS 3D + Motion shelf)** | **Implemented + committed 2026-12-28, code `98971ab`/`e087461` (ADR-0131/0132):** **หน้าใหม่ระดับครอบครัว `/families/[familyId]/life-books`** (ลิงก์จาก nav/FamilyCard) + **หนังสือ 1 เล่ม = สมาชิก active 1 คน** (ทุกคน; 0 ความทรงจำ=สมุดว่าง + empty state; จำนวน/เนื้อหาตามสิทธิ์ผู้ชม); **ชั้นไม้ dark Warm Lit Wooden Shelf 2 ชั้นชิดขอบ plank (gap 0)** เห็นเฉพาะสันหนังสือ hover/focus/tap ดึงออก (เอา light theme/ปุ่มสลับ dark-light และ list view/ปุ่มรายการออก); **overlay เต็มจอ CSS 3D:** ปกแข็งกรอบทอง/ribbon/ขอบกระดาษ, open/close cover, page turn 680ms, live drag leaf ตามนิ้ว (ปล่อยเกิน 30% complete / ไม่ถึง snap back 240ms), desktop controls 3 ปุ่ม + drag/swipe + ลูกศร/Escape, tablet/mobile ซ่อน controls gesture-only (tap cover open; tap left/edge/swipe right first/swipe left past last close; drag right page left=next, left page right=prev; reduced instant), mobile compact two-page spread, WebAudio sound toggle user-initiated/mute/ไม่ autoplay, focus/status a11y; **Member `lifeBookColor String?`** (optional `#RRGGBB`/null=palette อัตโนมัติ; native picker+hex+preview+clear ใน create/edit; auto text tone จาก WCAG luminance/contrast; แสดงบนสัน/ปกบนชั้น+overlay cover); tokens/no raw hex; คง Life Book เดิมใน profile + handoff M3.4; reference Scrolltide/Quarto/Subframe/Wensity/Avara/SunUI/React Bits (แนวคิดเท่านั้น); **ไม่ใช้ WebGL/เพิ่ม dependency** | **implemented + committed 2026-12-28 (ADR-0131/0132, code `98971ab`/`e087461`)** | unit **341 passed/47 skipped** (110/14) + format/lint/typecheck/build ผ่าน; targeted smoke `smoke-m6-8-shelf-v2.mjs` desktop 1280×900/mobile 390×844 touch/reduced/color: shelf gap 0 ทั้ง 2 ชั้น, live leaf ตามนิ้ว + commit/snap, gesture-only mobile controls hidden, color picker/hex/preview/luminance + create/edit/clear persistence, axe main 0, overflow 0, no page errors; visual screenshots ตรวจแล้ว; **ยังไม่รัน** full e2e/integration/Firefox/Safari/real device/manual SR/300–1,000 shelf perf |

### 15.11 M2 Ideas (committed ครบแล้ว) + หมายเหตุแผน Motion ที่เหลือ

> รายการ M2.1–M2.11 ด้านล่าง committed ครบแล้ว (2026-12-26–27). แผน motion ที่เหลือทั้งหมดดู §15.10: M6.7 (done) → birth data ADR-0130 (done) → M6.8 Life Book Shelf/book/color (done) → M6.1/M6.2 Living Tree relationship branches + growth/decorative motion (committed 2026-12-29 `3261ebc`, ADR-0133) → M6.3/M6.4/M6.6 triggers + state wiring (implemented + committed 2026-12-29 (`dda8d59`), ADR-0134 — committed 2026-12-29 (`dda8d59`)) → M4 Boards (พร้อม IT-013/014) → M5 QA/device/visual proof (Phase 6) → Phase 7 + M6.5; ทุก increment ใหม่ต้องมี unit/targeted smoke + reduced static + ADR — รอบ 3 (2026-12-29): เอาดิม edges ออก (ทุกกิ่ง opacity เต็ม; selected เน้นเส้นหนาขึ้น), จัดกลุ่มลูกใต้ anchor พ่อแม่ (อรุณ/เพ็ญใต้สมปอง+มาลี), multi-partner กระจายซ้าย-ขวา (mink กลาง chaw/chawwwww); unit 349 passed/47 skipped; smoke v2 อัปเดตผ่าน (screenshots v6-tree-fixes-*)

- [x] **M2.1 Pointer-aware mascot gaze:** เมื่อ `idle`/`longIdle` และ pointer เป็น mouse ให้ตาจ้องตาม pointer แบบจำกัดมุม (±ไม่เกิน 4 SVG units) แล้วกลับสู่ `att-e-gaze` เดิม; touch/reduced motion ใช้ scripted gaze/static; pause offscreen/hidden — `mascot-pointer-gaze.ts` (anchor แนวดวงตา + radial clamp 4 units) + `useMascotPointerGaze` (window pointermove/pointerdown/mouseout/blur, rAF, CSS vars) + `AtteeMascot` wiring + CSS `[data-mascot-gaze="pointer"] .attee-eye-gaze` 2026-12-27, ADR-0111; unit +5, browser smoke desktop (idle+longIdle+leave+offscreen+touch) / mobile touch / reduced ผ่าน
- [x] **M2.2 Mascot goodbye wave on sign-out:** ก่อนออกจากระบบแสดงท่า `goodbye` สั้น ๆ (≤600ms หรือใช้ timeout fallback) โดยไม่หน่วงการ logout; reduced motion/logout ล่าช้า = ข้ามทันที — `sign-out-goodbye.ts` (remaining cap 600ms) + `useSignOut` (request เริ่มทันที, timer fallback ล้าง goodbye, reduced/slow skip) + `SignOutButton` (AtteeMascot idle→goodbye + wave, `data-signout-phase`, error reset ทันที) 2026-12-27, ADR-0112; unit +3, browser smoke desktop fast/slow/fail/reduced + mobile real sign-out ผ่าน
- [x] **M2.3 Mascot `memoryFound` after successful publish / first memory moment:** หลัง publish สำเร็จ (server 200) หรือเปิดความทรงจำที่เพิ่งเผยแพร่ แสดง mascot `memoryFound` แบบไม่บังคับ/ไม่กลบเนื้อหา (เช่น badge/inline notice); ต้องเลือก surface ตอนเริ่ม increment — เลือก **inline success notice ใน `MemoryLifecycleActions` หลัง publish 200**; `shouldShowMemoryFoundMascot` gating + `noticeAction` ใน hook + `AtteeMascot state="memoryFound"` (photo accessory) ใน banner `role="status"` เดิม 2026-12-27, ADR-0113; unit +2, browser smoke desktop success/failure/reduced + mobile ผ่าน (axe main 0, overflow 0)
- [x] **M2.4 Like heart bloom:** เมื่อ Like/Unlike สำเร็จ (200) ให้หัวใจ/ปุ่ม Like เต้นเบา ๆ + ตัวเลขเปลี่ยน (ของเดิม §4 “กด Like → หัวใจกระจายออกมา”); Memories list + detail; reduced static; ห้ามเล่นก่อน server ยืนยัน — `nextMemoryLikeBloom` nonce หลัง 200 + shared `MemoryLikeChip` (heart SVG + beat 420ms + 3 spark burst เฉพาะ liked) + CSS reduced static 2026-12-27, ADR-0114; unit +2, browser smoke list/detail/reduced/mobile ผ่าน (pending/failure ไม่ replay, overflow 0, axe main 0)
- [x] **M2.5 Verified checkmark rollout:** ใช้ pattern checkmark วาดหลัง server ยืนยัน (`TreeSavedNotice`) กับ memory draft save, scene upload/add complete, member profile save — ควบคู่ notice ข้อความเดิม; reduced static — shared `VerifiedNotice` (extract จาก `TreeSavedNotice`) + ใช้ใน `MemoryDraftMetadataForm`, `MemorySceneManager` (noticeVerified หลัง `run()` สำเร็จ; cancel plain), member profile edit/create redirect notice (`?profileSaved=1`/`?profileCreated=1`), `MemberImageManager` message; 2026-12-27, ADR-0115; unit +2, browser smoke draft/scene/profile/reduced/mobile ผ่าน (animation seen, reduced 0 animation, overflow 0, axe main 0)
- [x] **M2.6 MediaImage load-in settle:** เมื่อ signed image โหลดสำเร็จ ให้ fade/scale เบา ๆ จาก fallback (ไม่ใช้ blur filter เพื่อเลี่ยงต้นทุน GPU); reduced static; ใช้กับ Memories/Members/Tree โดยไม่ทำให้ layout shift — `MediaImage` คง fallback `.our-media-fallback` ใต้ image + `.our-media-image` opacity 0/scale .985 → `--settled` opacity 1/transform none transition 420ms หลัง onLoad (double rAF) 2026-12-27, ADR-0116; unit +2, browser smoke Members/Tree/Memories/reduced/mobile ผ่าน (transitionend 420ms, layout เดิม, reduced 0 events, overflow 0)
- [x] **M2.7 Notice enter/leave micro-motion:** status/error notice (role=status/alert) fade/slide เบา ๆ แบบ motion-safe โดยไม่หน่วงการอ่าน/aria-live; reduced static; ใช้กับ notice ที่มีอยู่ — CSS `.our-notice-reveal` + `our-notice-in` (opacity 0→1, translateY -6px→0, 220ms) เฉพาะ motion-safe, ไม่มี JS/delay/display:none; reduced `animation:none; opacity:1; transform:none`; ใช้กับ `VerifiedNotice` + notice เดิม Memories/Members/Tree/Auth/Media picker/explorer 2026-12-27, ADR-0117; unit +2, browser smoke alert/status/reduced/mobile ผ่าน (mid frames fade+slide, animationend 220ms, reduced 0 events, overflow 0)
- [x] **M2.8 Scene player closing card:** ฉากสุดท้ายแสดง “จบความทรงจำ” แบบ fade-in พร้อมปุ่มกลับรายการ/ถูกใจ (ต่อยอดข้อความพิเศษท้ายอัลบั้มใน §15.7); reduced static; ไม่บังคับผู้ใช้ — `MemorySceneClosingCard` แสดงเมื่อ `player.isLast` เท่านั้น: heading “จบความทรงจำ” + “ขอบคุณที่อ่านจนจบ”, `ButtonLink` กลับรายการ, Like ใช้ `MemoryLikeChip` ร่วม state ผ่าน `MemoryLikeProvider`/`MemoryLikeContext` (sync กับส่วน Like, pending/bloom หลัง server 200, error แยก section/closing), archived read-only badge, draft-only ไม่มี Like; CSS `.our-closing-card` + `our-closing-card-in` opacity 0→1/translateY 8px→0 300ms motion-safe; reduced `animation:none; opacity:1; transform:none`; 2026-12-27, ADR-0118; unit +2, browser smoke desktop sync/error/reduced/mobile/draft ผ่าน (animationend 300ms, overflow 0, axe main 0)
- [x] **M2.9 Memory detail scroll reveal:** ใช้ `ScrollReveal` กับส่วนอ่านอย่างเดียวของหน้า Memory detail (header/player/scenes) แบบ once; ห้ามใช้ในฟอร์ม/editor; reduced static — ห่อเฉพาะ header+badges (`gap-6 sm:gap-8`), `MemoryScenePlayer` (delay 0.04), scene `<ol>`/`EmptyState` (delay 0.08); lifecycle/form/scene manager/tag/like ไม่อยู่ใน reveal; `ScrollReveal` เพิ่ม `data-scroll-reveal="true"` + CSS reduced override `opacity: 1 !important; transform: none !important` กัน SSR/hydration flash; 2026-12-27, ADR-0119; unit +2 (299 passed), browser smoke desktop scroll+once/reduced/mobile/draft ผ่าน (overflow 0, axe main 0)
- [x] **M2.10 Seasonal & time-based mascot variants (ต่อยอด §15.7):** accessory ธีมปีใหม่/สงกรานต์/ลอยกระทง และชุดนอนช่วงกลางคืน (22:00–05:00) แบบ local-time; เป็น optional/easter egg, reduced static, ไม่มี asset ภายนอก/ค่าใช้จ่าย — `resolveMascotOccasion` (local Date; `new_year` 25 ธ.ค.–5 ม.ค., `songkran` 13–15 เม.ย., `loy_krathong` map 2025–2030, `night` hour ≥22/<5, festival > night) + `useMascotOccasion` (null SSR → `new Date()` on mount, refresh 60s/visibilitychange, active-gated) + `AtteeMascotOccasionOverlay` inline static SVG + `data-mascot-occasion`/`data-mascot-occasion-layer`, CSS `[data-mascot-occasion="night"]` pajama palette; no external assets/animations; 2026-12-27, ADR-0120; unit +3 (302 passed), browser smoke mocked local time new_year/songkran/loy_krathong/night/neutral/reduced ผ่าน (overflow 0, axe main 0, no external requests)
- [x] **M2.11 Mascot peek on Memory empty/end states:** ใช้ mascot state `memoryFound`/`empty` ใน Memories empty state หรือท้าย player ตามบริบท (ตรวจ state wiring §15.2 ก่อนใช้; ต้องไม่ซ้ำกับ M2.3/M2.8) — เลือก empty states กับ `state="empty"`: `MemoryMascotPeek` (`data-memory-mascot-peek="empty"`, CSS `.our-mascot-peek` + `our-mascot-peek-in` opacity 0→1/translateY 22px→0 420ms motion-safe, reduced static) ใน Memories list empty + Memory detail scenes empty; ไม่แตะ `MemoryLifecycleActions` (`memoryFound` ยังเฉพาะ publish success M2.3) และไม่เพิ่ม mascot ใน `MemorySceneClosingCard` (M2.8); 2026-12-27, ADR-0121; unit +2 (304 passed), browser smoke list desktop/reduced/mobile + detail empty ผ่าน (overflow 0, axe main 0)

**หมายเหตุการพึ่งพา/การตัดสินใจ:**
- `birthday` trigger: **OPEN-04 resolved 2026-12-28 — ADR-0130**: Member เก็บ `birthMonth`+ปีเกิดบังคับ (year known) และ `birthDay` ไม่บังคับ; มีวัน→ตรงวัน, ไม่มีวัน→eligible ตลอดเดือนเกิด (living/unknown; timezone Asia/Bangkok); ต้องทำ increment schema/API/UI ก่อนผูก trigger (accessory `cake` พร้อมแล้ว)
- `timeCapsule`/On This Day อยู่ใน Phase 7 (ยังไม่มีหน้า)
- M1.3 (ADR-0106) และ M1.6 (ADR-0109) resolved: เลือก CSS/Motion/canvas ที่มีอยู่ + fallback ไม่ใช้ View Transitions API เป็นแนวทางหลัก (ลด browser/async-navigation complexity และไม่ต้องมีโค้ดสองชุด); M1.1–M1.7 ครบแล้ว (M1.7 ADR-0110); M2.1 Pointer-aware mascot gaze committed `c417252` (ADR-0111); M2.2 Mascot goodbye wave on sign-out committed `e95a24e` (ADR-0112); M2.3 Mascot `memoryFound` หลัง publish สำเร็จ committed `9d9a964` (ADR-0113); M2.4 Like heart bloom หลัง Like/Unlike 200 committed `d373d76` (ADR-0114); M2.5 Verified checkmark rollout committed `26e224f` (ADR-0115); M2.6 MediaImage load-in settle committed `569eaf3` (ADR-0116); M2.7 Notice enter/leave micro-motion committed `a19899f` (ADR-0117); M2.8 Scene player closing card committed `5a8a2a1` (ADR-0118); M2.9 Memory detail scroll reveal committed `a9b6fd3` (ADR-0119); M2.10 Seasonal & time-based mascot variants committed `5327535` (ADR-0120); M2.11 Mascot peek on Memory empty states committed `1bf0088` (ADR-0121) — M2.1–M2.11 ครบแล้ว; M3.1 Memory scene fan spread & pull-out photo committed `53efa35` (ADR-0122); M3.2 Life Book reader page curl & cover closing committed `fbd6b67` (ADR-0123); M3.3 Living Stories ambient/scroll committed `634bf69` 2026-12-27 (ADR-0124); M3.4 Life Comes Alive committed `41e2c97` 2026-12-27 (ADR-0125); M5.1 token adoption committed `6015863` 2026-12-27 (ADR-0126); M5.2 feedback/repeat-direction audit committed `5dc3490` 2026-12-28 (ADR-0127) → Boards IT-013/014 + M4 → **M6 Living Tree & Delight (REQUIRED, ADR-0128)** → M5 device/visual QA (Phase 6) → **M6.7 (committed) → birth data ADR-0130 → M6.8 (ยืนยันแนวทาง A แล้ว) → M6.1/M6.2/M6.3/M6.4/M6.6 → M4 Boards IT-013/014 → M6.5/Phase 7 + M5 device/visual QA (Phase 6)**
- ทุกข้อใน M1–M3 ต้องรักษา `prefers-reduced-motion`, ไม่เพิ่ม dependency เสียเงิน, และไม่ถือว่า device/visual proof ผ่านจนกว่าจะรันจริง


