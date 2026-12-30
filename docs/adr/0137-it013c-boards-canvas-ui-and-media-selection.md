# ADR-0137 — IT-013C Boards freeform family canvas UI, sheet placement และ media selection

วันที่: 2026-12-30
สถานะ: implemented + committed 2026-12-30 (code `26f1336`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0017](0017-family-board-space-and-object-ownership.md), [ADR-0018](0018-family-owner-manages-all-boards.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [ADR-0135](0135-it013a-board-core-api-and-assumptions.md), [ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md), [boards.md](../boards.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- หลัง IT-013A (`a9e2432`/`375045c`) และ IT-013B (`39dbb25`/`f9bb310`) committed+pushed ผู้ใช้กำหนดลำดับถัดไปเป็น **IT-013C**: `/families/[familyId]/boards` real UI space + create/theme/archive/delete states + nav links + media selection context
- **ปรับทิศทาง 2026-12-30 หลังผู้ใช้ตรวจรอบแรก:** ผู้ใช้ไม่ต้องการให้หน้าภาพรวมเป็น **cardboard grid** เรียงการ์ด แต่ต้องการความรู้สึกแบบ **FigJam — บอร์ดหลายแผ่นวางกระจายกันตาม position ที่ผู้ใช้กำหนดบนผืนกระดานเดียว** และยืนยันแนวทาง: ใช้พิกัด `sheet.x / sheet.y / sheet.width / sheet.height` ที่มีอยู่แล้วใน Board API (`PUT .../boards/{boardId}/sheet-layout`) ปรับหน้าภาพรวมเป็น **freeform family canvas** ก่อน แล้วจึงต่อ IT-013D (editor gestural)
- **อยู่ในรอบนี้:** route จริง `/families/[familyId]/boards` (Server Component + `loading.tsx`) · **freeform Family canvas** แสดงแผ่นบอร์ดตาม `sheet` จริง พร้อม pan/zoom/fit (wheel, background drag, touch pan/pinch, ปุ่มซูม/แสดงทุกแผ่น) · **auto-scatter** แผ่นใหม่ไม่ทับแผ่นเดิม · **manager drag/keyboard placement** ของแผ่นผ่าน `sheet-layout` API เดิม · create panel (ชื่อ/คำอธิบาย/ธีม default `memory`) · detail overlay อ่านอย่างเดียวครบ 5 object types + settings/theme edit + archive/unarchive + permanent delete confirm · media picker จากคลังครอบครัว + Board upload context (initiate → PUT → complete → duplicate choice → create centered image object) · nav เพิ่ม `บอร์ด` (6 items) + bottom nav 6 cols/compact labels + FamilyCard link · empty/loading/error/conflict/read-only/reduced-motion states
- **ไม่อยู่ในรอบนี้:** IT-013D editor/gesture/keyboard-screen-reader alternatives/crop/lock/layer/reaction mutation UI + zoom-into-sheet morph + Motion M4 (drag/rotate/release spring, Card Shuffle, Like heart, mood triggers) · IT-014 Realtime/DO/WebSocket/undo/presence/capacity proof · sticker artwork/license final QA · Board upload media library inclusion/hide-unhide (IT-011) · production/proof deploy
- **ไม่แตะ backend contract, schema หรือ migration;** ใช้ API เดิมทั้งหมด (boards list/create/get/update/delete/archive/unarchive, sheet-layout, objects create image, board media-uploads + generic complete/duplicate-choice/cancel, media library list/detail/access) — ไม่มี dependency ใหม่ และไม่มี `/preview/**`/mock route

## การตัดสินใจ / Implementation

### 1. Route และ Server/Client boundary

- `src/app/families/[familyId]/boards/page.tsx` เป็น Server Component (force-dynamic) ใช้ `loadFamilyPageContext` (auth + family membership) + `loadBoardsPageData` → `listBoards` limit 12 (`BOARD_WALL_PAGE_SIZE`); ส่ง `currentUserId`, `timezone`, `canManageAllBoards` (`context.family.effectiveCapabilities.includes("board.manage_all")`) ให้ client explorer
- `loading.tsx` แสดง skeleton เป็นกรอบ canvas พร้อมแผ่นกระดาษกระจาย (aria-busy + ข้อความโหลด)
- `BoardsExplorer` เป็น client orchestrator: create panel + notice + `BoardsCanvas` + load-more + `BoardDetailOverlay`; `BoardsCanvas` ครอบ hook `useBoardViewport` (view) + `useBoardSheetPlacement` (sheet drag/keyboard persist); hook logic ทั้งหมดอยู่ใน `.ts` (ไม่มี `if (`/`switch (` ใน `.tsx`, ไม่มี raw hex ใน `.ts/.tsx`; สีทั้งหมดอยู่ใน `globals.css` tokens/vars)

### 2. Freeform Family Canvas (FigJam-like multi-sheet space)

- **พิกัดโลก:** `.our-board-canvas-viewport` เป็นกรอบ interactive (สูง `clamp(420px, 66dvh, 760px)`; มือถือ `clamp(360px, 52dvh, 560px)`) พื้นโทนกระดาษอุ่น + จุด grid ที่ขยับ/สเกลตาม pan/zoom ผ่าน CSS vars (`--canvas-zoom`, `--canvas-inv-zoom`, `--canvas-pan-x/y`); `.our-board-canvas-world` ใช้ `transform: translate3d(x,y,0) scale(zoom)` โดยแผ่นแต่ละใบเป็น absolute ที่ `left/top/width/height = sheet.x/y/width/height` (ไม่มีการ์ด grid/รายการแถว)
- **view math (pure, tested):** `board-canvas-view.ts` — `clampBoardCanvasZoom` (0.08–2.4), `computeBoardCanvasFitView` (fit ทุกแผ่นใน padding 32, fit zoom สูงสุด 1, รองรับพิกัดลบ/หลายแผ่น), `zoomBoardCanvasAtPoint` (ชี้จุดใต้ pointer คงที่ขณะซูม), `BOARD_CANVAS_ZOOM_STEP = 1.25`
- **interaction (`useBoardViewport`):** wheel zoom รอบ pointer (native listener `passive:false` + preventDefault), ลากพื้นว่างเพื่อ pan (pointer capture; ไม่เริ่ม pan เมื่อกดปุ่ม/ลิงก์/controls), touch 2 นิ้ว pinch zoom + pan พร้อม midpoint/anchor (pointer map + gesture state; `touch-action: none`), ปุ่ม `−` / ค่า `%` / `+` / `แสดงทุกแผ่น` (44px target, aria-label ไทย), fit อัตโนมัติครั้งแรกเมื่อวัดขนาดได้และ fit เมื่อ `fitSignal` เปลี่ยนหลังสร้างบอร์ด, ResizeObserver + rAF วัดขนาด
- **แผ่นบอร์ดบน canvas (`BoardCanvasSheet`):** `<button>` เต็มแผ่น (`container-type: inline-size`, cqw units) แสดง `BoardThemeArt` ตามธีม + ป้ายชื่อบอร์ด (paper-cut dark plate) + ชิปธีม/จำนวนวัตถุ-รูป/archived; คลิกเปิด detail overlay เดิม; ไม่มี aria-label ทับ visible text (ใช้ `sr-only` prefix "เปิดดูแผ่นบอร์ด:"); archived ลด saturation + chip "อยู่ในคลัง"
- **responsive legibility:** font ของ title/chips ใช้ `max(cqw, calc(Npx * var(--canvas-inv-zoom)))` ทำให้เมื่อซูมออกมากบนมือถือ (เช่น fit 2 แผ่นห่างกัน ~14%) ข้อความบนแผ่นยังอ่านได้ขั้นต่ำ ~11px/9px; drag handle ใช้ `scale(var(--canvas-inv-zoom))` คงขนาด 44px screen target
- **pan/zoom controls:** hint ข้อความ (desktop/mobile แยกข้อความ), ปุ่ม controls อยู่มุมขวาล่าง, sheet art decorations ไม่ intercept pointer (`pointer-events:none`); empty state อยู่กลาง canvas พร้อม AtteeMascot `empty`; ไม่มี overflow แนวนอนที่ 390px

### 3. Auto-scatter ตอนสร้างบอร์ด

- `findOpenBoardSheetPosition` (pure, tested) ค้นหา spiral รอบ origin ด้วย step `width+96`, `height+96` พร้อม jitter deterministic (±48/±40) และระยะกันซ้อน 64 หน่วย; แผ่นแรกอยู่ (0,0); ตรวจขอบ `BOARD_LIMITS.sheetX/Y` และ fallback ขวาของ cluster ถ้าเต็ม
- `useBoardsWall.handleBoardCreated` เป็น async: หลัง POST create สำเร็จ คำนวณช่องว่างจากแผ่นปัจจุบัน แล้วถ้าตำแหน่งต่างจาก default (0,0) เรียก `PUT .../{boardId}/sheet-layout` ด้วย `expectedSpaceRevision = created.spaceRevision`, K1 UUID key ก่อนเพิ่มการ์ด/notice; ถ้า placement ล้มเหลวก็ยังเพิ่มบอร์ดที่ตำแหน่ง default พร้อม notice `placementFallbackNotice`; สำเร็จเพิ่ม `BoardListView` counts 0 + notice `createSuccess` + `fitSignal++` ให้ canvas fit ใหม่; create form รอ `onCreated` async ก่อนคืนปุ่ม (submitting ครอบทั้ง create+place)
- **สร้างบอร์ดถัดไปไม่ทับกัน:** smoke ยืนยันบอร์ดที่ 2 ถูกวางที่ (-1064,-705) `spaceRevision 2` โดยอัตโนมัติ

### 4. Manager sheet placement (pointer + keyboard) ผ่าน `sheet-layout`

- `useBoardSheetPlacement` แสดง drag handle เฉพาะแผ่นที่ **active และ `canManageBoardForViewer`** (creator ∪ `board.manage_all`); viewer/สมาชิกทั่วไปและ archived boards ไม่มี handle แต่ยัง pan/zoom/เปิดดูได้
- handle เป็น `<button>` 44px screen target (visual icon 32px, inverse-scaled) มุมขวาบนของแผ่น; `aria-label` "ย้ายแผ่น: {name}" + title hint
  - **pointer:** pointer capture บน handle, touch-action none, threshold 3px, แปลง delta px → world units ด้วย zoom ปัจจุบัน, preview optimistic ผ่าน state `preview`, clamp/round เป็น integer ภายในขอบ sheet; ปล่อยแล้วบันทึก `PUT .../sheet-layout` (K1 optional UUID key) ด้วย `expectedSpaceRevision = board.spaceRevision`; ระหว่างบันทึก handle disabled + `role="status"` "กำลังบันทึกตำแหน่งแผ่น..."; สำเร็จ merge `BoardView` กลับรายการ (คง counts) + clear preview; ล้มเหลว revert preview + alert พร้อมปุ่ม "โหลดข้อมูลล่าสุด" (`refresh` ดึงหน้าแรกใหม่)
  - **keyboard:** โฟกัส handle แล้วกดลูกศรเพื่อย้าย 24 หน่วย (Shift = 120), debounce บันทึก 350ms หลังหยุดกด; รองรับเป็นทางเลือกที่ไม่ต้องลาก; handle disabled ระหว่าง save; ปุ่มซูม/fit เป็นปุ่มจริงสำหรับ keyboard ด้วย
- `sheet-layout` ยังไม่เปิด resize/rotate ใน UI รอบนี้ (drag move only); archived หรือไม่ใช่ manager ไม่มีสิทธิ์แก้ layout ตาม server rules เดิม

### 5. Detail overlay และ media selection context (คงจากรอบแรก)

- `BoardDetailOverlay` dialog เต็มจอ (`role="dialog" aria-modal`, focus trap/Escape/body lock/focus restore) โหลด detail สด + read-only preview ครบ 5 object types (sheet-relative % / rotation / z-order / crop / font cqw; media/member placeholders; member profile link; original stroke stickers 10 แบบ; reaction badge + summary) — object transforms ยังอิงพิกัดภายในแผ่น (0..sheet.width/height) ไม่ผูกกับ sheet.x/y
- Managers: `BoardSettingsForm` (ชื่อ/คำอธิบาย/ธีม, `expectedBoardRevision`, key reset หลัง revision เปลี่ยน, conflict 409 banner reload), `BoardLifecyclePanel` (archive/unarchive K2, permanent delete confirm `alertdialog` K2 + wall/canvas removal + notice, archived read-only ซ่อน settings/media แต่ unarchive/delete ยังมี)
- Media: `MediaLibraryPicker` + `requestMediaLibraryDetail` (visible family library) หรือ Board upload context (`POST .../boards/{boardId}/media-uploads` → PUT signed URL → `POST .../media-uploads/{uploadId}/complete` → duplicate choice → `POST .../objects` image centered ด้วย `buildDefaultBoardImageTransform`, K1 UUID) — Members active ทุกคนรวม Viewer เพิ่มรูปบนบอร์ด active ได้; ไฟล์ใหม่ยังไม่เข้า family media library/ยังไม่มี hide-unhide (OPEN-08)
- Navigation: `บอร์ด` ระหว่าง `lifeBooks`/`stories` (6 items), bottom nav 6 cols + compact 11px label, FamilyCard link `บอร์ดความทรงจำ`

### 6. CSS / Motion / Accessibility

- CSS ใหม่ทั้งหมดใน `globals.css` ใต้ `/* IT-013C ... */`: theme vars, canvas viewport/world/sheet/title/meta/handle/controls/hint/skeleton, theme picker, panel, stage/object previews, overlay/detail cards/reaction summary; ไม่มี raw hex ใน `.ts/.tsx`
- Motion เบา: panel enter, overlay fade, canvas sheet hover lift/shadow, handle/controls transitions; reduced-motion ปิด animation/transition และ hover transforms (คง static positions) — รวมใน reduced block เดิมท้าย `globals.css`
- Accessibility: dialog keyboard/Escape/focus restore, sheet buttons content-derived names, handle keyboard arrows, 44px zoom/fit/handle targets, role status/alert, label-in-name safe (ไม่ใช้ aria-label ทับ visible text), axe main 0 ทุก state

## หลักฐาน

- Unit: **418 passed / 47 skipped** (134 passed / 14 skipped files; +11 test files ใน `src/features/boards/utils/`: permissions, default image transform, object ordering, preview styles, list-state, image file validation, sticker, reaction summary, date, **board-canvas-view 5 tests**, **find-open-board-sheet-position 4 tests**)
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (production build; ไม่มี migration ใหม่)
- Targeted browser smoke `smoke-it013c-boards-ui.mjs` (production build + dev DB `foundation_dev`; fixture owner + existing ready profile media + temp `family_viewer`; cleanup DB ตรวจแล้ว 0 fixture boards/temp user/orphan board uploads/board upload media; existing profile media คงอยู่; append-only audit/ledger/idempotency คงอยู่):
  - **Canvas/sheet placement:** empty canvas state; สร้างบอร์ดผ่าน UI แล้ว fit view; **ลาก drag handle** → `PUT sheet-layout` 200, sheet (0,0) → (109,67), `spaceRevision` +1; **โฟกัส handle + ArrowRight** → debounce PUT 200, x 133, `spaceRevision` +1; **สร้างบอร์ดที่ 2 ผ่าน UI** → auto-scatter (-1064,-705), `spaceRevision 2`, canvas fit ใหม่; `02-canvas-scattered-desktop` screenshot แสดง 2 แผ่นกระจายมุมต่างกัน (37%) ตรวจแล้ว
  - **Owner UI:** edit name/theme (`travel`) → notice/title; add image from family library → 1 object/1 image; upload real generated PNG ผ่าน Board upload context → complete → create image → 2 objects/2 images; archive → read-only + archived chip; unarchive → controls กลับ; delete cancel → ยังอยู่ → confirm → dialog ปิด/card หาย/notice; FamilyCard link; no page errors
  - **Viewer:** ไม่เห็น `.our-board-sheet-drag-handle` เลย (0 handles); create panel เปิด/ยกเลิกได้; เปิด board active เห็น preview ครบ 5 object types + member link + reaction summary; ไม่เห็น settings/lifecycle; media panel ยังมี; archived read-only ไม่มี media panel/settings/lifecycle
  - **Mobile 390×844:** bottom nav 6 items/ป้าย "บอร์ด" active; ปุ่ม `ซูมเข้า` เปลี่ยน `%`, `แสดงทุกแผ่น` reset, canvas fit 2 แผ่น 14%, canvas height mobile ทำให้ controls อยู่เหนือ bottom nav, overflow 0 ทั้ง canvas/overlay; axe main 0
  - **Reduced motion:** canvas sheet `animationName: none`, transition static (`0s`/`1e-05s`), overlay animation none; Escape ปิด dialog + คืน focus ให้ sheet button
  - **Axe (scope `main`):** 0 violations ทุก state — empty canvas/create panel/overlay empty/overlay with images/overlay archived/canvas viewer/overlay viewer all objects/canvas mobile/overlay mobile; ตรวจ screenshots `boards-smoke/01-canvas-empty-desktop`, `02-canvas-scattered-desktop`, `03-overlay-images-desktop`, `04-overlay-viewer-all-objects`, `05-canvas-mobile`, `06-overlay-mobile`, `07-canvas-reduced` แล้ว (แก้ contrast ปุ่ม fit, title plate, min font mobile, drag handle visual)
- **ยังไม่ได้รัน:** full e2e/integration suites, full-page axe (นอก `main` ยังมี pre-existing app-shell mobile account avatar `label-content-name-mismatch`), device/Firefox/Safari/200% zoom/real screen reader/perf/free-tier capacity, production/proof deploy; automated touch pinch/pan gesture simulation (ทดสอบปุ่ม zoom/fit บน mobile + view math unit tests; ยังไม่ได้ simulate multi-touch pinch จริง), browser load-more pagination (fixture quota default 5 จึงมี <12 boards), conflict 409 banner reload, duplicate-choice upload UI, viewer add-image mutation, signed image decode (smoke เห็น fallback placeholder สำหรับ media fixture เดิม; upload complete สร้าง Media สำเร็จ) — ต้องเก็บเพิ่มใน IT-013D/QA/IT-011; R2 objects จาก smoke upload อาจเหลือใน dev bucket (cleanup ลบเฉพาะ DB); การ resize/rotate แผ่นใน canvas ยังไม่มี UI (move only)

## ข้อจำกัด / ต่อไป

- ยังเป็น read-only preview + add image + canvas/sheet placement เท่านั้น: ยังไม่มี editor ลาก/หมุน/ย่อ/ครอป/ล็อก/เลเยอร์/แก้ข้อความ/โน้ต/แท็ก/สติ๊กเกอร์/reaction ใน UI, ไม่มี zoom-into-sheet editing transition, ไม่มี keyboard/screen-reader editing alternatives (IT-013D) และยังไม่มี Motion M4
- ยังไม่เพิ่ม Board upload media เข้า Family media library หรือ hide/unhide source (IT-011/013C ตาม OPEN-08), ยังไม่ปิด sticker artwork/license final QA
- โค้ด committed แยก topic แล้ว (`26f1336`); เอกสาร/ADR-0137 commit แยก + push ตาม workflow; increment ถัดไปคือ IT-013D (ต้องรออนุมัติก่อนเริ่ม) ตาม work-plan
