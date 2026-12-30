# ADR-0147 — IT-013E Board image crop % form + replace-media UI

วันที่: 2026-12-30
สถานะ: implemented + verified + committed 2026-12-30 (code `7988761`); docs commit แยก topic
เกี่ยวข้อง: [ADR-0136](0136-it013b-board-objects-reactions-and-media-references.md), [ADR-0137](0137-it013c-boards-canvas-ui-and-media-selection.md), [ADR-0138](0138-it013d-board-editor-and-m4-first-slice.md), [ADR-0140](0140-it014b-active-edit-sessions-and-undo-redo.md), [work-plan.md](../work-plan.md) ขั้น 2, [OPEN-08](../open-questions.md)

## บริบท / ขอบเขต

- ต่อจาก IT-013D (`3233a38`) inspector ของ image object แสดงเพียงข้อความ note (`payloadImageNote`) เพราะ backend มี crop (normalized 0..1, ≥0.01) + `POST .../objects/{objectId}/replace-media` (reset crop + fit กรอบเดิม + reset revision + edit session บังคับ) พร้อมตั้งแต่ IT-013B/IT-014B แล้ว — รอบนี้ทำ UI ให้ครบ:
  - **Crop form:** ช่องกรอกเปอร์เซ็นต์ 0–100 (`x`, `y`, `width`, `height`) → normalize เป็น 0..1; เต็มเฟรม `0 / 0 / 100 / 100` → `crop: null` (ไม่ครอป); validation ฝั่ง client (`invalid` 0–100 / `min_size` ≥1% / `out_of_bounds` ขอบเกิน 100%) + ข้อความ error ต่อช่อง; dirty/reset/save ผ่าน `BoardPayloadButtons` เดิม; บันทึกด้วย `savePayload` (PATCH object เดิม + edit session) → push history `payload`; undo/redo image crop ผ่าน `buildBoardObjectUndoPatch` (`{ payload: { crop } }`, เต็มเฟรม → `null`) ใช้ revision/conflict-skip เดิม
  - **Replace media:** ปุ่ม "เปลี่ยนรูปภาพ" เปิด `MediaLibraryPicker` (visible library ของครอบครัว) inline ใน inspector; เลือก → `POST .../replace-media` ด้วย `{ mediaId, expectedObjectRevision, editSessionId, clientInstanceId }` + `Idempotency-Key`; ใช้ `ensureEditSession`/`forgetSession`/`handleFailedMutation` เดิม; สำเร็จ → `onObjectUpdated` + notice "เปลี่ยนรูปภาพแล้ว" + ปิด picker; crop รีเซ็ตเป็น `null` (server) และ inspector remount ตาม revision → ช่อง crop กลับเป็น `0/0/100/100`; **ไม่ push history** เพราะ media swap replay/undo ไม่รองรับ — history entry ของ crop เดิมจะถูก conflict-skip ตาม revision โดยไม่เขียนทับ
  - **Wiring:** `BoardObjectPayloadEditorProps` +`familyId` +`onReplaceMedia?`; `BoardObjectInspectorProps` +`familyId`; `board-detail-workspace.tsx` ส่ง `familyId`; `use-board-object-editor.ts` เพิ่ม `replaceMedia(object, mediaId)` + return
  - **Helpers:** `src/features/boards/utils/board-object-crop-form.ts` (`boardCropToPercentValues`, `validateBoardCropPercentValues`, `cropsEqual`, `isBoardCropFormDirty`; +`.test.ts`), `src/features/boards/utils/request-replace-board-media.ts`, `src/features/boards/utils/build-board-object-undo-patch.ts` (+test image crop); copy ใหม่ใน `constants/boards-content.ts` (`imageCrop*`, `replaceMedia*`, ปรับ `payloadImageNote`)
- **ไม่อยู่ในรอบนี้ / ค้างต่อ:**
  - Crop แบบ interactive drag handle/zoom preview (รอบนี้ใช้ช่องกรอก % ตาม schema), upload/ถ่ายรูปใหม่ระหว่าง replace (รอบนี้เลือกจากคลังครอบครัวที่มองเห็น), undo ของ replace-media, mobile smoke เฉพาะของ inspector ใหม่ (ใช้ layout เดิม `TextField` + grid เดิม; axe desktop initial/validation/picker ผ่าน)
  - IT-014C increment 7/production, IT-014B create/delete/layer undo + history persistence, M4 Card Shuffle/mood triggers, IT-011 media 2C/consent hold, IT-016 CSP/security, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy (รวม `20261230000000_it014_board_commands_and_outbox`)
- **ไม่มีการเปลี่ยน:** backend/schema/migration/dependency/Worker (`replace-media` route + `boardObjectCropSchema` เดิมถูกใช้ตามสัญญา)

## การตัดสินใจ / Implementation

### 1. Crop % form (`board-object-crop-form.ts` + `board-object-payload-forms.tsx`)

- `validateBoardCropPercentValues(values)`: parse ตัวเลข 0–100 (trim; ว่าง/นอกช่วง/NaN → `invalid`); ถ้ามี invalid → คืน errors ทันที; ตรวจ `width`/`height` ≥ `cropMinSize * 100` (1%) → `min_size`; ตรวจ `x + width > 100` / `y + height > 100` (epsilon 1e-4) → `out_of_bounds`; ผ่าน → normalize `/100`; ถ้าเป็น `x=0,y=0,width=1,height=1` → `crop: null`
- `boardCropToPercentValues(crop)`: null → `0/0/100/100`; crop → ปัด 2 ตำแหน่ง (`toFixed(2)` แล้วตัดศูนย์ท้าย)
- `isBoardCropFormDirty(originalCrop, values)`: invalid ถือว่า dirty; ถูกต้องเทียบ `cropsEqual` (epsilon)
- `BoardImagePayloadForm` ใน `board-object-payload-forms.tsx`: `TextField` 4 ช่อง (`type=number`, `inputMode=decimal`, min 0 max 100 step 1; id `board-edit-image-crop-{x,y,width,height}-{objectId}`) + error ต่อช่อง + `BoardPayloadButtons` (save disabled เมื่อ invalid/ไม่ dirty; reset กลับค่าจาก `object.payload.crop`) + section เปลี่ยนรูปภาพ (`Button` + `MediaLibraryPicker` เมื่อเปิด)
- `BoardObjectPayloadEditor` เลือกฟอร์มตาม type เดิม; image branch ส่ง `familyId`/`onReplaceMedia`; `.tsx` ไม่มี `if (`/`switch (` (ใช้ ternary/`Boolean(...) && ...` ตามกฎ)

### 2. Image crop undo/redo

- `buildBoardObjectUndoPatch("payload", image)` คืน `{ payload: { crop: target.payload.crop ? {...} : null } }` — ใช้ `savePayload` เดิม push history `payload` (before/after object) และ undo/redo PATCH ผ่าน edit session เดิม; conflict skip ไม่เขียนทับยังทำงานเหมือน object อื่น

### 3. Replace-media flow (`request-replace-board-media.ts` + `use-board-object-editor.ts`)

- `requestReplaceBoardMedia(params)` → `sendJsonEnvelope<BoardObjectView>` POST `/api/families/{familyId}/boards/{boardId}/objects/{objectId}/replace-media` body `{mediaId, expectedObjectRevision, editSessionId, clientInstanceId}` + `idempotencyKey`
- `replaceMedia(object, mediaId)` ใน hook: guard `pending !== null || !canManageObject(object) || object.locked`; `ensureEditSession(object)`; set pending + clear feedback; เรียก helper; `handleFailedMutation(error, session, replaceMediaErrorPrefix)` เมื่อ fail (คืน `false`); สำเร็จ → `forgetSession`, `onObjectUpdated(envelope.data)`, `setSavedNotice(replaceMediaSuccess)` (ไม่ push history), คืน `true`
- `handleReplaceSelect` ในฟอร์ม: กัน `replaceBusy`, set busy → เรียก `onReplaceMedia(object, mediaId)` → ปิด picker เมื่อสำเร็จ; ปุ่มแสดง "กำลังบันทึก..." ระหว่างทำงาน

## หลักฐาน

- Unit: **463 passed / 47 skipped** (146 passed / 14 skipped files; +3 tests ใน `board-object-crop-form.test.ts` [percent convert/validate/full-frame null/dirty], +1 test image crop undo patch, ปรับ invalid validation test เป็น 2 เคส) — `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test`, `pnpm build` ผ่าน
- Targeted smoke `smoke-it013e-board-image-crop-replace.mjs` (production build + dev DB `foundation_dev`; owner fixture + existing visible media `35d97fab-...`; log `smoke-it013e-run4.log`) — **PASS**:
  - image inspector แสดงหัวข้อ "รูปภาพ", inputs `0/0/100/100`, save/reset disabled, hint + "ยังไม่มีการเปลี่ยนแปลง"; axe `main` 0
  - กรอก `10/10/60/60` → save → PATCH body `payload.crop {x:0.1,y:0.1,width:0.6,height:0.6}` + `expectedObjectRevision` + `editSessionId` + `clientInstanceId`; API crop ตรง, revision +1; stage `.our-board-image-crop-inner` inline `left/top -16.6667%`, `width/height 166.6667%`
  - undo → PATCH `payload.crop null`, revision +1, stage computed left/top `0px` + เต็มกรอบ; redo → PATCH crop กลับ + stage width 166.67%
  - validation: `x=90,width=20` → "ขอบการครอปต้องไม่เกิน 100%", `width=0.5` → "ความกว้างและความสูงต้องไม่น้อยกว่า 1%", `width=""` → "กรุณากรอกตัวเลข 0–100" + save disabled ทุกกรณี; reset กลับ `10/10/60/60` + save disabled; axe 0
  - เปิด picker (`section[aria-label="เลือกรูปจากคลังสื่อ"]`, axe 0) → "ใช้รูปนี้" → POST `/objects/{id}/replace-media` body `{mediaId, expectedObjectRevision, editSessionId, clientInstanceId}` + `Idempotency-Key`; สำเร็จ → notice "เปลี่ยนรูปภาพแล้ว", picker ปิด, revision +1, `payload.crop null`, transform คงเดิม `220×275` ที่ `(300,180)`, inputs กลับ `0/0/100/100`, stage computed left/top `0px` เต็มกรอบ, `media_reference` ของ object มี 1 แถว
  - หลัง replace-media กด undo → conflict notice "ไม่สามารถย้อนกลับรายการนี้ได้..." โดยไม่ส่ง PATCH และ crop ยัง `null` (revision ไม่เปลี่ยน) — ไม่เขียนทับ
  - no page errors; cleanup DB: fixtureBoards 0, familyBoards 0, orphanUploads 0, existingMedia 1, rateLimit 0, orphanBoardObjects 0, outbox/idempotency รอบนี้ 0; ลบ orphan `media_reference` (`board_object_image`) 13 แถวที่ค้างจาก smoke รอบก่อน (ownerId ไม่มี `board_object` แล้ว) → เหลือ 0
  - screenshots: `boards-smoke-it013e/01-image-inspector-initial.png`, `02-image-cropped.png`, `03-image-picker-open.png`, `04-image-replaced.png`
- **ยังไม่รัน:** full e2e/integration, Firefox/Safari/device/real screen reader/perf, mobile smoke ของ crop/replace form, replace-media ด้วย media คนละ aspect ใน UI (server tests เดิมครอบการ fit; smoke ใช้ media เดิม aspect 0.8), error-path UI (409/403/network) ใน targeted smoke, upload รูปใหม่ระหว่าง replace

## ข้อจำกัด / ต่อไป

- Crop ใช้ช่องกรอกเปอร์เซ็นต์ (ไม่ใช่ drag handle/zoom preview) — ตรง schema normalized 0..1 ปัจจุบัน; หากต้องการ interactive crop ต้องออกแบบ/ทดสอบเพิ่ม (รวม pointer/touch)
- Replace-media เลือกได้เฉพาะรูปที่มองเห็นได้ในคลังครอบครัว (media eligibility เดิม: profile library purposes หรือ upload context ของบอร์ดเดียวกัน); ไม่มี upload/camera ใน flow นี้; เปลี่ยนรูปแล้วไม่ push history — crop history เดิมจะ conflict-skip; transform ถูก fit ในกรอบเดิมตาม aspect ของรูปใหม่ (server; smoke ใช้ aspect เดิม)
- ยังค้างเดิม: IT-014C increment 7/production (`ROOM_APP_URL`+cron จริง, alert/metrics exporter, profile-photo upload UI+CSP, DO Hibernation eviction proof, production Worker deploy/free-tier proof), IT-014B create/delete/layer undo + history persistence, M4 Card Shuffle/mood triggers, IT-011 media 2C/consent hold, IT-016 security/CSP, full e2e/integration/Firefox/Safari/device/real screen reader/perf, proof/staging/production migration deploy
