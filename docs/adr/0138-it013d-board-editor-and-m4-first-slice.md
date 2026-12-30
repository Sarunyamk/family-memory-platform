# ADR-0138 — IT-013D Board editor UI, object interactions และ Motion M4 ชุดแรก (drag/resize/rotate/release spring, Like heart)

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `3233a38`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0017](0017-family-board-space-and-object-ownership.md), [ADR-0018](0018-family-owner-manages-all-boards.md), [ADR-0033](0033-media-library-visibility-and-bounded-reuse.md), [ADR-0128](0128-motion-priority-and-living-tree-plan.md), [ADR-0135](0135-it013a-board-core-api-and-assumptions.md), [ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [boards.md](../boards.md), [motion-requirements.md](../motion-requirements.md), [work-plan.md](../work-plan.md) ขั้น 2

## บริบท / ขอบเขต

- ต่อจาก IT-013C (`26f1336`/`5c51cf1`) ที่มี freeform family canvas + detail overlay แบบอ่านอย่างเดียว + เพิ่มรูป/edit settings/archive/delete แล้ว รอบนี้ทำ **IT-013D**: เปิดให้บอร์ด active แก้ไขวัตถุได้จริงใน overlay workspace เดิม พร้อม keyboard/screen-reader alternatives, save/conflict/cancel และ Motion M4 ชุดแรก
- **อยู่ในรอบนี้:**
  - Selection วัตถุบนแผ่น (คลิก/โฟกัส/Enter/Space; คลิกพื้นที่ว่างเพื่อยกเลิก) + selection frame + pointer handle หมุน/ย่อขยาย
  - Pointer gestures: ลากย้าย (clamp ตาม rotated AABB ในแผ่น), resize จากมุมล่างขวา (free aspect; image/sticker คงสัดส่วน; pin มุมซ้ายบนที่หมุนแล้ว), rotate ตาม pointer รอบ center + normalize `(-180, 180]`; gesture นอกขอบแผ่นถูก reject (คง draft ล่าสุด)
  - Release spring animation หลังปล่อย gesture (`move`/`resize`/`rotate`) + reduced-motion static
  - Accessible step controls ใน inspector: ย้าย ±24, ย่อ/ขยายรอบ center ×0.9/×1.1, หมุน ±15° (ทดแทน pointer gesture สำหรับ keyboard/AT)
  - Add-object toolbar: ข้อความ, โน้ต, แท็กสมาชิก (รายชื่อสมาชิก active จาก server), สติ๊กเกอร์ 10 แบบ (กริด 44px); รูปภาพยังใช้ media panel เดิม (คลังครอบครัว/upload) ต่อกับ `requestCreateBoardObject` กลาง; วัตถุใหม่อยู่กลางแผ่นแล้วถูก select
  - Payload edit forms ต่อชนิด (ข้อความ: ข้อความ/สี/ขนาดฟอนต์; โน้ต: ข้อความ/สีพื้น/สีตัวอักษร/ขนาด; แท็กสมาชิก: เปลี่ยนสมาชิก; สติ๊กเกอร์: เปลี่ยนลาย; รูปภาพ: แสดง note ว่า crop/replace-media ยังไม่มาในรอบนี้) + validation/dirty/reset/cancel (reset ไม่ยิง PATCH) + save
  - Lock/unlock, นำหน้า/ส่งหลัง (layer), ลบวัตถุแบบ confirm inline `alertdialog` (ยกเลิก/ยืนยันถาวร 204) + notice หลังลบ
  - Reactions Like/Dislike ต่อวัตถุ (ไม่รวมสติ๊กเกอร์): server-confirmed toggle/switch/clear, Like heart bloom + sparks หลัง 200, reaction badge บนวัตถุ + summary บนแผ่นอัปเดตทันที; viewer/สมาชิก active ทุกคนกดได้
  - Conflict 409 `REVISION_CONFLICT` → notice พร้อมปุ่มโหลดข้อมูลล่าสุด (refetch detail ทั้งก้อน) + error message อื่นแยก
  - Permissions UI: object creator / board creator / `board.manage_all` แก้/ล็อก/เลเยอร์/ลบวัตถุได้; สมาชิกอื่นเลือกดูได้แต่ inspector เป็น read-only (ไม่เห็น transform/payload/lock/delete) + กด reaction ได้; archived board ไม่มี editor/add bar/inspector และวัตถุไม่ interactive; viewer สร้าง/แก้/ลบวัตถุของตัวเองได้
  - มือถือ-first: touch ปุ่ม/จุดจับ ≥44px, ไม่มี horizontal overflow ที่ 390px, inspector/ฟอร์มไหลคอลัมน์เดียว
  - Reduced motion: ปิด transition/animation ของ editor object, release spring, heart beat, sparks
- **ไม่อยู่ในรอบนี้ / เลื่อนตามที่ตกลง:**
  - Image crop UI + replace-media UI (payload image แสดง note; API/domain เดิมมีอยู่แล้ว)
  - Card Shuffle + mood triggers (IT-014), realtime/presence/undo/active edit session (IT-014A/B/C)
  - Multi-select/group, copy/duplicate board, line/audio/video objects (นอก v1)
  - Sticker artwork/license final QA, Board upload media เข้า family library/hide-unhide (IT-011)
  - Full physical screen-reader/device audit (มี keyboard selection, step controls, focus/aria states และ axe 0 แล้ว แต่ยังไม่ทดสอบกับ screen reader จริง/มือถือจริง)
- **ไม่แตะ backend contract, schema, migration หรือ dependency:** ใช้ API เดิมทั้งหมด (`POST .../objects`, `PATCH/DELETE .../objects/{objectId}`, `PUT .../objects/{objectId}/layer`, `PUT/DELETE .../objects/{objectId}/reaction`, media library/upload เดิม); ไม่มี `/preview/**`/mock route; ไม่มี raw hex ใน `.ts/.tsx` นอก domain/tokens; ไม่มี `if (`/`switch (` ใน `.tsx`

## การตัดสินใจ / Implementation

### 1. Workspace orchestration และข้อมูล

- `BoardDetailOverlay` ยังเป็น dialog shell (focus trap/Escape/body lock/focus restore) + โหลด detail สดผ่าน `useBoardDetail`; แยกเนื้อหาเป็น `BoardDetailWorkspace` (toolbar + stage + inspector + side panels เดิม summary/media/settings/lifecycle)
- `useBoardDetail` เพิ่ม `applyObjectUpdated`, `applyObjectDeleted`, `applyObjectReaction`: อัปเดต objects/counts/sort ตาม layer และ sync กลับ list ผ่าน `onBoardSynced`; reaction อัปเดตเฉพาะ state ไม่ bump revision
- `loadBoardsPageData` โหลด active members (`deletedAt: null`, select id/nickname/alias, order nickname/id) เพิ่มจาก `listBoards` ใน Promise เดียวกัน → `page.tsx` → `BoardsExplorer` → `BoardDetailOverlay` → `BoardDetailWorkspace` → `BoardAddObjectBar`/`BoardObjectInspector` (โหลดจาก server ครั้งเดียว; ไม่มี API ใหม่)
- `requestCreateBoardObject` รับ `CreateBoardObjectInput` ทั้ง 5 ชนิด แทน `requestCreateBoardImageObject` เดิม; `useBoardMediaComposer` เปลี่ยนมาเรียกตัวกลางนี้ (path คลัง/upload เดิมยังทำงานเหมือนเดิม)

### 2. Geometry / permissions / defaults / validation (pure + tests)

- `src/domain/boards/board-object-editor-geometry.ts`: `normalizeBoardObjectRotation` (`(-180, 180]`, round 2), `moveBoardObjectBy` (clamp rotated AABB ภายในแผ่น; ถ้าใหญ่กว่าแผ่นจัดกลาง), `scaleBoardObjectAroundCenter` (clamp 16–4096, คง center, คืน null ถ้า rotated AABB ล้น), `rotateBoardObjectBy` (±delta, normalize, null ถ้าล้น), `rotateBoardObjectFromPointer` (atan2 จาก center, delta, null ถ้าล้น), `resizeBoardObjectFromPointer` (local delta ใน rotated frame, pin มุมซ้ายบนที่หมุนแล้ว; `preserveAspect` project scale ตาม aspect เดิม; null ถ้าล้น) — unit tests ครอบคลุม clamp/aspect/rotated bounds
- `buildDefaultBoardObjectTransform` (tested) จัดวัตถุใหม่กลางแผ่น 960×640 (clamp ขนาดตาม sheet); `BOARD_OBJECT_DEFAULTS` + palettes สีข้อความ/โน้ตย้าย/เพิ่มใน `src/domain/constants/board-objects.ts` (hex อยู่เฉพาะ domain)
- `canManageBoardObjectForViewer` ใน `board-permissions.ts` (+ tests): object creator ∪ board creator ∪ `board.manage_all` — mirror กฎ server เพื่อแสดง/ซ่อน affordance เท่านั้น (server ยังเป็น authority)
- `board-object-form-validation.ts` (+ test ใหม่ 5 tests): `validateBoardObjectTextInput`, `parseBoardObjectFontSizeInput`, `buildBoard{Text,Sticky,MemberTag,Sticker}PayloadSubmission` (คืน null เมื่อ disabled/ไม่ dirty/invalid/ไม่มีสมาชิก) เพื่อให้ TSX ไม่มี branch `if (` และ validation อยู่ที่เดียว

### 3. `useBoardObjectEditor` — state, gestures, mutations, feedback

- State: `selectedObjectId`, optimistic `draftTransform`, `dragging {objectId, mode}`, `release {objectId, mode, nonce}` (เคลียร์ด้วย timer 340ms + cleanup), `pendingObjectId`, `reactionPendingObjectId`, `errorMessage`, `conflict`, `savedNotice`, `likeBloom {objectId, nonce}`
- Selection: `selectObject`/`clearSelection` (ไม่เปลี่ยนขณะ gesture), `handleObjectKeyDown` (Enter/Space), `handleStagePointerDown` (คลิกพื้นว่างยกเลิก)
- Gestures: pointer capture บน wrapper/handle, `clientToSheet` แปลงพิกัดเป็นหน่วยแผ่นด้วย stage rect; pointer move คำนวณ candidate ผ่าน geometry; release → `showRelease` + PATCH `{expectedObjectRevision, transform}`; pointer cancel/draft ไม่เปลี่ยน → ไม่ยิง request; pending guard กัน concurrent mutation
- Step controls: nudge/scale/rotate ผ่าน geometry เดียวกัน + `showRelease` + PATCH; scale/rotate ที่ล้นขอบแสดง `transformOutOfBoundsNotice` โดยไม่ยิง request
- Mutations: `savePayload` (PATCH payload), `toggleLock` (PATCH locked เดี่ยวตาม schema), `sendLayer` (PUT layer front/back), `deleteObject` (DELETE 204) — สำเร็จอัปเดต parent state + savedNotice; ล้มเหลว 409 → `conflict`, อื่นๆ → `errorMessage` พร้อม `formatApiErrorNotice`
- Reactions: `react` คำนวณ clearing (กดค่าเดิม) → DELETE หรือ PUT; สำเร็จอัปเดต reaction state และถ้า Like ใหม่สำเร็จ → เพิ่ม `likeBloom` nonce; sticker/archived ถูกกัน; pending guard

### 4. Components / accessibility / responsive

- `BoardEditorObject` + `BoardObjectContentView`: wrapper absolute ตาม transform %; active board → `role="button" tabIndex=0 aria-pressed` + `sr-only` prefix ประเภท; selection frame + handle หมุน (top-center) และ resize (bottom-right) เป็น `aria-hidden` pointer targets 44px (ทางเลือกคือปุ่ม step ใน inspector); archived → `data-interactive="false"` ไม่มี role/tabIndex/pointer handlers; member tag ใช้ link เฉพาะโหมดอ่าน (โหมดแก้เป็น div กัน nested interactive) — `board-object-preview.tsx` เดิมถูกลบแทนที่ด้วย `board-object-content.tsx` + `board-editor-object.tsx`
- `BoardObjectInspector`: type heading + creator, conflict notice, error/saved status, `BoardReactionControls`, read-only/locked notes, transform readout + step buttons (grid 2 คอลัมน์), payload editor, lock + layer front/back + delete confirm `alertdialog` (inline); ปุ่ม pending disable; เนื้อหาทั้งหมดเป็น Thai copy ใน `boards-content.ts`
- `BoardAddObjectBar` + `useBoardObjectCreate`: toolbar 4 ปุ่ม `aria-expanded`, ฟอร์มต่อชนิด (validation, palettes, sticker grid, member select), submit POST + pending/error, สำเร็จปิดฟอร์ม + auto-select; image ยังมาจาก `BoardMediaPanel` เดิม
- `BoardObjectPayloadEditor`: แยกฟอร์มต่อชนิดในไฟล์เดียว (similar family), reset ทำงาน local โดยไม่ยิง request, save disabled เมื่อไม่ dirty/invalid; `key` remount ตาม revision หลังบันทึก
- CSS ใหม่ทั้งหมดใน `globals.css` ใต้ `/* IT-013D ... */`: `.our-board-editor-object` states/dragging/selection/handles/release keyframes, color swatches/picker 44px, sticker grid 44px, inspector note, reaction buttons 44px/heart bloom/sparks; reduced-motion block เดิมเพิ่มการปิด transition/animation/transform ของ editor object/reaction และซ่อน sparks; ใช้ CSS vars/color-mix เท่านั้น (ไม่มี raw hex)
- Responsive: layout เดิม single column <1024px, desktop 2 คอลัมน์ (stage + inspector/side); touch targets ≥44px (ปุ่ม Button md 48px, handle/swatch/sticker/reaction 44px); `touch-action: none` บน interactive object/handle

## หลักฐาน

- Unit: **431 passed / 47 skipped** (137 passed / 14 skipped files) — เพิ่ม/ปรับ `src/domain/boards/board-object-editor-geometry.test.ts` (5 tests: normalize rotation, rotated-AABB move clamp, center scale/reject, step+pointer rotate, free/aspect resize pin rotated top-left), `src/features/boards/utils/build-default-board-object-transform.test.ts`, `board-object-form-validation.test.ts` (5 tests: text validation, font-size parse, payload builders guard/dirty/color normalize), `board-permissions.test.ts` (`canManageBoardObjectForViewer`: object creator/board creator/manage_all/other viewer)
- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน (production build; ไม่มี migration/dependency/API contract change)
- Targeted browser smoke `smoke-it013d-board-editor.mjs` (production build + dev DB `foundation_dev`; fixture owner + existing visible profile media + member `mink` + temp `family_viewer`; 3 temp boards: pointer/inspector board P, UI-creation board C, archived board A; cleanup DB ตรวจแล้ว 0 fixture boards / 0 temp viewer / 0 orphan board uploads, existing profile media คงอยู่, `auth_rate_limit` เคลียร์):
  - **Selection + pointer gestures:** คลิกเลือกข้อความ → inspector + selection frame + handle 2 จุด (`role="button"`, `aria-pressed="true"`); pointer move (80,70 → 170.77,128.35) → PATCH 200 + `data-release-kind="move"` animation `our-board-release-move` + notice "บันทึกการจัดวางแล้ว" + revision +1; drag ไปมุมขวาล่าง → clamp x=620,y=520 (960−width, 640−height); drag กลับกลาง; resize มุมล่างขวา 340×120 → 404.83×165.38 (pin x/y, release `our-board-release-resize`); rotate handle +30° → `rotation: 30.03` (release `our-board-release-rotate`, width/height คงเดิม)
  - **Step controls:** หมุนซ้าย 15° → 15.03°, ย้ายขวา +24 → x=170.61, ขยายขึ้น ×1.1 → 445.31×181.92 (center คงที่) ทุกปุ่ม PATCH 200
  - **Payload:** ฟอร์มข้อความ validation (ว่าง → "กรุณากรอกข้อความ" + save disabled), เปลี่ยนข้อความ+สีอิฐแดง → PATCH 200 (`payload.color: "#9e342b"`), reset → ค่าเดิม + save disabled + **0 PATCH** ใน 250ms; sticker payload ดอกไม้→ดาว → PATCH 200; image inspector แสดง note crop/replace-media + reaction buttons
  - **Lock/layer/delete:** นำหน้า/ส่งหลัง PUT layer 200 → layer 3/0 + DOM z-index 3/1; ล็อก PATCH 200 → locked=true, handles 0, ซ่อน transform/payload/delete, ลากแล้ว **0 PATCH** + transform ไม่เปลี่ยน; ปลดล็อก → controls + handles กลับ; ลบวัตถุ → `alertdialog` ยกเลิกแล้วยังอยู่ → ยืนยัน DELETE 204 → object หาย + inspector ปิด + workspace notice "ลบวัตถุแล้ว" + objects เหลือ 2
  - **Reactions:** Like PUT 200 → likeCount 1, `aria-pressed=true`, heart `data-bloom="true"` nonce >0 animation `our-board-heart-beat`, badge "ถูกใจ 1" + summary; Like ซ้ำ DELETE 200 → 0; Dislike PUT 200 → dislike 1; สลับ Like PUT 200 → like 1/dislike 0
  - **Image:** resize aspect-preserving 220×275 → 259.22×324.02 (ratio คงเดิม, pin x/y); note crop/replace-media แสดง; sticker inspector แสดง "สติ๊กเกอร์ไม่มีการตอบสนอง" ไม่มี reaction buttons
  - **Conflict 409:** remote PATCH x=620 (revision +1) → คลิก step จาก UI เดิมได้ PATCH 409 `REVISION_CONFLICT` → conflict notice "ข้อมูลวัตถุเปลี่ยนจากที่อื่น" + description + reload; axe 0; โหลดข้อมูลล่าสุด → detail โหลดใหม่แสดง object ที่ x=620 (left 64.58%) + inspector ถูกล้าง + conflict หาย
  - **Add via UI (Board C):** ข้อความ, โน้ต (เลือกสีพื้นครีมอ่อน → `#fff2dc`), แท็กสมาชิก (member select 14 ตัวเลือก → mink), สติ๊กเกอร์ (ดอกไม้→ดาว), รูปภาพจากคลังครอบครัว → 5 objects/1 image, summary "5 วัตถุ · 1 รูป", object ใหม่ auto-selected; axe 0
  - **Archived (owner):** `data-editable="false"`, ไม่มี add bar/editor hint/inspector, object `data-interactive="false"` ไม่มี role/tabindex/handles, ข้อความยังอ่านได้, คลิกแล้วไม่เลือก, axe 0
  - **Viewer:** ไม่มี drag handle บน canvas; เปิด Board C เห็น add bar + media panel แต่ไม่มี settings/lifecycle; โฟกัสวัตถุข้อความของ owner → inspector read-only (note "คุณแก้ไขวัตถุนี้ไม่ได้...", ไม่มี transform/payload/lock/delete/handles) + Enter select ได้; Like/Dislike/Clear บนข้อความ owner ผ่าน PUT/DELETE 200 (owner-side GET: likeCount 1, likedBy viewer, viewerReaction null; viewer-side GET: viewerReaction like); sticker non-reactable; viewer สร้างข้อความของตัวเองผ่าน UI → POST 201 auto-selected + handles 2 + transform/payload/lock/delete แสดง; step ย้ายขวา +24 PATCH 200; แก้ payload PATCH 200; ลบของตัวเอง DELETE 204 + workspace notice + objects กลับเป็น 5; axe 0; no page errors
  - **Mobile 390×844 touch:** ไม่มี horizontal overflow ทั้ง document/overlay scroller; แตะวัตถุเพื่อเลือก → handles 44×44 (2), step button/reaction button/swatch ≥44px, แตะ step → PATCH 200 x+24, แตะ Like toggle DELETE/PUT 200; เปิดฟอร์มเพิ่มสติ๊กเกอร์ → 10 ตัวเลือก ≥44px, ไม่ overflow, ยกเลิกได้; axe 0; no page errors
  - **Reduced motion:** editor content `transitionDuration: 0s`; ลากวัตถุ → PATCH 200 + release state มี `data-release-kind="move"` แต่ animationName `none`; Like bloom → `data-bloom="true"`, heart svg animationName `none`, 3 sparks `display: none`, reaction button transition 0s; no page errors
  - **Axe (scope `main`, WCAG 2 A/AA + 2.1/2.2 AA):** 0 violations ทุก state — editor idle/selected/conflict/add-form-open/all-objects/viewer-readonly/archived/mobile-selected; screenshots `boards-smoke-it013d/01-editor-selected-desktop`, `02-editor-all-objects-desktop`, `03-editor-conflict-desktop`, `04-viewer-readonly-desktop`, `05-archived-readonly-desktop`, `06-editor-mobile-selected`, `07-editor-mobile-inspector`, `08-editor-reduced` ตรวจแล้ว (แก้ touch target swatches/picker เป็น 44px และ generic pending label/notice หลังลบก่อนปิดรอบ)

## ข้อจำกัด / ต่อไป

- โค้ด committed แยก topic แล้ว (`3233a38`); เอกสาร/ADR-0138 commit แยก + push ตาม workflow; increment ถัดไปคือ IT-014 (รวม Motion M4 ที่เหลือ: Card Shuffle, mood triggers) หรือ image crop/replace-media UI ต้องรออนุมัติก่อนเริ่ม
- Image crop + replace-media UI ยังไม่มีในรอบนี้ (payload image แสดง note); sticker artwork/license final QA, Board upload media library/hide-unhide ยังเป็นงานเดิม (IT-011/OPEN-08)
- Motion M4 ที่เหลือ (Card Shuffle, mood triggers) และ realtime/presence/undo/active edit session อยู่ใน IT-014A/B/C; M4 ชุดนี้มี drag/resize/rotate + release spring + Like heart bloom บนบอร์ดแล้ว
- Delete confirm เป็น inline `alertdialog` ไม่ได้ trap focus/Escape โดยอัตโนมัติ (ผู้ใช้ Tab ไปปุ่มยืนยัน/ยกเลิกได้) — ถ้าต้องการ modal focus management เต็มรูปแบบให้พิจารณาใน QA a11y รอบถัดไป
- ยังไม่รัน full e2e/integration/full-page axe (นอก `main` ยังมี pre-existing app-shell account link label mismatch), device/Firefox/Safari/200% zoom/real screen reader/perf, production/proof deploy; ยังไม่มี keyboard arrow nudging บนตัววัตถุโดยตรง (ใช้ปุ่ม step แทน) และไม่มี multi-select/group
