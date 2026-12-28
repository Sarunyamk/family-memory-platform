# ADR-0112 — Motion backlog M2.2: AtteeMascot goodbye wave on sign-out

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `e95a24e`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §15.2, §15.11 M2.2; [ADR-0100](0100-motion-mascot-long-idle.md), [ADR-0102](0102-motion-mascot-gaze-panning.md), [ADR-0111](0111-motion-mascot-pointer-gaze.md)

## Decision note

- **แสดง `goodbye` สูงสุด 600ms โดยไม่หน่วง logout:** ปุ่มออกจากระบบที่ `/account` (`SignOutButton`) แสดง `AtteeMascot` ขนาด `sm` อยู่แล้ว (state `idle`); เมื่อกดออกจากระบบจะเปลี่ยนเป็น state `goodbye` + wave accessory + label “อาตี๋โบกมือลาระหว่างออกจากระบบ” และปุ่มเปลี่ยนเป็น disabled “กำลังออกจากระบบ...”
- **Request เริ่มทันทีพร้อม animation:** `requestSignOut()` ถูกเรียกก่อน/พร้อมกับการแสดง goodbye ไม่รอ animation จบ; เมื่อ request สำเร็จจะรอเฉพาะเวลาที่เหลือของเพดาน 600ms (`getSignOutGoodbyeRemainingMs`) แล้ว `window.location.assign("/")`
- **Timeout fallback:** timer effect ล้าง state `goodbye` กลับเป็น `idle` ที่ 600ms เสมอ แม้ request ยังไม่ตอบ; ถ้า logout ใช้เวลานานกว่า 600ms จะไม่รอเพิ่ม (navigate ทันทีเมื่อ response กลับมา); ถ้า request ล้มเหลวจะยกเลิก goodbye ทันที แสดง error และคืนปุ่มให้กดใหม่ได้
- **Reduced motion:** `useReducedMotion()` → ข้าม goodbye ทั้งหมดและไม่รอ remainder (request เริ่มทันที, navigate ทันทีเมื่อสำเร็จ); mascot ยังคง static `idle` ตาม reduced-motion CSS เดิม
- **ไม่เปลี่ยน API/auth flow:** ใช้ `requestSignOut()` และ `AUTH_ROUTES.home` เดิม; ไม่มี schema/route/dependency ใหม่; `data-signout-phase` (`idle`/`goodbye`/`pending`) ใช้เป็น state marker ของ UI/smoke

## การเปลี่ยนแปลง

- `src/features/auth/utils/sign-out-goodbye.ts` (+`.test.ts`):
  - `SIGN_OUT_GOODBYE_DURATION_MS = 600`
  - `getSignOutGoodbyeRemainingMs({startedAt, now, reduceMotion})` → เหลือเวลาไม่เกิน 600ms; reduced motion / non-finite timestamp → 0; elapsed ≥ 600 → 0; clock skew ถูก clamp ที่ 600
  - unit tests +3
- `src/features/auth/hooks/use-sign-out.ts`:
  - เพิ่ม state `goodbye` + effect timer ล้างที่ 600ms (timeout fallback); เริ่ม request ทันที; สำเร็จ → รอ `remainingMs` ถ้ามีแล้ว navigate; ล้มเหลว → `setGoodbye(false)` + error + `setPending(false)` ทันที; reduced motion → ไม่ตั้ง `goodbye`, `remainingMs=0`
  - return `{ pending, goodbye, error, signOut }`
- `src/features/auth/components/sign-out-button.tsx`:
  - แสดง `AtteeMascot size="sm" state={goodbye ? "goodbye" : "idle"} className="h-20 w-auto shrink-0"` คู่กับปุ่มในแถว `flex-wrap items-center gap-3` (ปุ่ม `min-w-40 flex-1`), wrapper `data-signout-phase` (`goodbye`/`pending`/`idle`), label เฉพาะ goodbye; error `role="alert"` เดิม
- ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex; ไม่มี migration/dependency ใหม่

## Evidence

- Unit: `pnpm test` → **285 passed / 47 skipped** (87 passed / 14 skipped files; +3 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-mascot-signout-goodbye.mjs`; stub home navigation เฉพาะ mock cases เพื่อวัดเวลาไม่ให้ปนเวลา render หน้า `/` จริง):
  - **Desktop 1280×1000 (fast mocked sign-out 60ms):** initial phase/mascot `idle`, overflow 0; click → `goodbye` + mascot `goodbye` + label “อาตี๋โบกมือลาระหว่างออกจากระบบ” + wave visible + ปุ่ม disabled “กำลังออกจากระบบ...”; request เริ่มที่ 49ms หลัง click (ไม่รอ animation), goodbye ปรากฏที่ 59ms, navigate สำเร็จที่ 664ms ไป `/`; no page errors
  - **Desktop slow mocked sign-out 1000ms:** goodbye ถูกล้างเป็น `pending`/mascot `idle` ที่ 664ms ระหว่างรอ (ปุ่มยัง disabled, path `/account`); navigate ที่ 1063ms — ไม่มี extra 600ms หลัง response; no page errors
  - **Desktop failure mocked 503 (120ms):** error alert แสดงที่ 279ms, phase/mascot `idle`, ปุ่มกลับมากดได้, path ยัง `/account`; no page errors
  - **Reduced motion desktop (mocked 150ms):** ระหว่าง pending เป็น `pending`/mascot `idle` ไม่มี `goodbye` เลย; navigate ที่ 202ms; no page errors
  - **Mobile 390×844 touch + real sign-out:** overflow ก่อนกด 0; click → `goodbye` + wave visible, การ์ดกว้าง 316px, overflow 0; real `POST /api/auth/sign-out` ใช้ ~3887ms — ณ ~700ms ระหว่างรอเป็น `pending`/mascot `idle` (goodbye ถูกล้าง≤600ms); navigate 8ms หลัง response (รวม 3895ms); หลังออกจากระบบเข้า `/account` ถูกพาไป `/login?next=%2Faccount`; no page errors
  - ตรวจ screenshot มือถือ (`signout-goodbye-mobile.png`): mascot + ปุ่ม “กำลังออกจากระบบ...” อยู่ในการ์ดบัญชี ไม่ล้นจอ
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; double-click guard ไม่ได้ทดสอบตรง (ปุ่ม disabled ระหว่าง pending); ไม่มี axe รอบนี้; screenshot desktop ไม่ได้เก็บ; timer 600ms พึ่ง `window.setTimeout` (แท็บ background อาจ throttled แต่ navigation ยังผูกกับ response + timeout fallback)

## สถานะ backlog

- ปิด §15.11 **M2.2 Mascot goodbye wave on sign-out**; อัปเดต §15.2 ว่า `goodbye` มี trigger จริงแล้ว (เหลือ `birthday`, `memoryFound`, `timeCapsule`)
- ถัดไป: **M2.3 `memoryFound` หลัง publish สำเร็จ/เปิด memory ใหม่** → M2.4 Like heart bloom → M2.5 verified checkmark rollout → M2.6 MediaImage load-in settle → M2.7 notice micro-motion → M2.8 scene player closing card → M2.9 memory detail scroll reveal → M2.10 seasonal/time variants → M2.11 mascot peek → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
