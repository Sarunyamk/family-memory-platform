# ADR-0120 — Motion backlog M2.10: Seasonal & time-based mascot variants

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `5327535`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §12, §15.7, §15.11 M2.10; [mascot-design-and-motion.md](../mascot-design-and-motion.md) §2; [ADR-0100](0100-motion-mascot-long-idle.md), [ADR-0111](0111-motion-mascot-pointer-gaze.md)

## Decision note

- **Resolve จาก local time เท่านั้น:** `resolveMascotOccasion(date)` ใน `mascot-occasion.ts` ใช้ `Date` getters ฝั่ง local (`getFullYear/getMonth/getDate/getHours`) — ไม่ใช้เวลา server/UTC และไม่เรียก API ภายนอก:
  - `new_year`: 25 ธ.ค. – 5 ม.ค. (รวมวันสิ้นสุด)
  - `songkran`: 13–15 เม.ย. (รวมวันสิ้นสุด)
  - `loy_krathong`: วันขึ้น 15 ค่ำเดือน 12 ไทยตามตารางวันที่ตรวจแล้ว 2025–2030 (5 พ.ย. 2025, 24 พ.ย. 2026, 13 พ.ย. 2027, 1 พ.ย. 2028, 20 พ.ย. 2029, 9 พ.ย. 2030) — ปีที่ไม่มีในตารางจะไม่แสดงธีมลอยกระทง (fall through เป็น `night`/`null`) และต้องทบทวนตารางรายปี; ไม่เพิ่ม dependency/algorithm จันทรคติ
  - `night`: ช่วง 22:00–05:00 ตาม local hour (`hour >= 22 || hour < 5`) → ชุดนอน
  - **Priority:** เทศกาลมาก่อน `night` (เช่น คืนลอยกระทง/คืนปีใหม่ยังแสดงธีมเทศกาล), ไม่มีอะไรตรง → `null`
- **ไม่ทำให้ SSR/hydration ไม่ตรงกัน:** `useMascotOccasion(active)` เริ่ม state เป็น `null` ทั้ง server/client แล้วจึงคำนวณ `new Date()` ใน `useEffect` หลัง mount; อัปเดตทุก 60 วินาทีและเมื่อ `visibilitychange` เฉพาะขณะ `active` (รวม offscreen/hidden pause ผ่าน `useAmbientActive` เดิม); cleanup interval/listener ครบ — ธีมจึงเป็น optional easter egg ที่ไม่กระทบ layout/ข้อมูล
- **Inline SVG ล้วน ไม่มี asset ภายนอก/ค่าใช้จ่าย:** `AtteeMascotOccasionOverlay` วาด motif เป็น project-owned SVG paths ในไฟล์ component ใช้ palette tokens (`--or-*`) เท่านั้น ไม่มี `<img>`/`url(...)`/http request และ **ไม่มี animation บน overlay** (static ทุกโหมด รวม reduced motion); เพิ่ม token ชุดนอน `--or-attee-pajama`, `--or-attee-pajama-dark`, `--or-attee-pajama-star` ใน `globals.css`
  - `new_year`: โคมไฟ/ดาว/ประกาย festival สีทอง-อิฐ
  - `songkran`: สายมาลัยดอกไม้ + หยดน้ำสีเขียวน้ำเงิน
  - `loy_krathong`: กระทงใบตอง/ดอกไม้/เทียน + ประกายไฟลอย
  - `night`: เปลี่ยนสีเสื้อ/กางเกง/หมวกเป็นชุดนอนผ่าน CSS variables `[data-mascot-occasion="night"]` + หมวกนอนหางยาวปอมปอม ดาว/พระจันทร์เสี้ยว; ยังคงแว่น/ป้าย/รายละเอียดตัวการ์ตูนเดิม
- **Overlay อยู่ใต้ state accessory:** render `AtteeMascotOccasionOverlay` ก่อน `AtteeMascotAccessory` เพื่อให้ accessory ตาม state (photo/book/wave/zzz ฯลฯ) ยังเห็นด้านบน; root มี `data-mascot-occasion`, layer มี `data-mascot-occasion-layer` และ `aria-hidden="true"` (ไม่เพิ่ม label/ไม่บัง action; mascot interactive ยังคลิก/Enter/Space ได้เหมือนเดิม)
- ไม่มี schema/API/migration/dependency ใหม่; ไม่มี `if (`/`switch (` ใน `.tsx`; ไม่มี raw hex ใน component (token hex อยู่ใน `globals.css` ตาม conventions)

## การเปลี่ยนแปลง

- `src/components/mascot/mascot-occasion.ts` (+`mascot-occasion.test.ts` +3 tests): `MASCOT_OCCASIONS`, `MascotOccasion`, `resolveMascotOccasion` (local date/time windows, Loy Krathong map 2025–2030, festival > night priority)
- `src/components/mascot/use-mascot-occasion.ts`: client hook (`null` SSR initial → `new Date()` on mount, 60s refresh, visibilitychange, active-gated, cleanup)
- `src/components/mascot/attee-mascot-occasion-overlay.tsx`: inline static SVG motifs 4 แบบ (no external assets, no animation)
- `src/components/mascot/attee-mascot.tsx`: เรียก `useMascotOccasion(active)`, เพิ่ม `data-mascot-occasion`, render overlay ก่อน state accessory
- `src/app/globals.css`: tokens `--or-attee-pajama*` + `[data-mascot-occasion="night"]` variable overrides (ไม่มี animation ใหม่; reduced-motion เดิมครอบ `.attee-eye/.attee-eye-gaze/.attee-accessory` แล้ว)
- docs: ADR-0120 + updates

## Evidence

- Unit: `pnpm test` → **302 passed / 47 skipped** (95 passed / 14 skipped files; +3 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB (`smoke-motion-mascot-occasions.mjs`; public Home `/` signed-out, `timezoneId: "Asia/Bangkok"`, mocked client `Date`; ไม่แตะข้อมูล/ไม่ต้อง login, cleanup auth_rate_limit):
  - **New Year local 2026-12-27 14:00 (UTC+7):** `data-mascot-occasion="new_year"`, layer `new_year` 1 จุด, layer/animations 0 (overlay static), root box 106×146, layer อยู่ภายใน SVG, overflow 0, axe `main` 0, external requests `[]`, no page errors
  - **Songkran local date:** fixed `2026-04-12 17:30 UTC` = `2026-04-13 00:30` Bangkok → `data-mascot-occasion="songkran"` (พิสูจน์ว่าใช้ local date ไม่ใช่ UTC date เดิม 12 เม.ย.), layer garland/droplets, overflow 0, axe 0, external requests `[]`, no errors
  - **Loy Krathong local 2026-11-24 14:00:** `loy_krathong`, layer krathong, layer animations 0, overflow 0, axe 0, external requests `[]`, no errors
  - **Night mobile 390×844 touch:** fixed `2026-07-15 16:30 UTC` = `2026-07-15 23:30` Bangkok → `data-mascot-occasion="night"`; computed `--or-attee-shirt: #5f72a8`, `--or-attee-pants: #435585` (pajama palette ถูกใช้จริง), layer `night` มีป้าย/หมวกนอน/ดาว/จันทร์เสี้ยว, overflow 0, axe 0, external requests `[]`, no errors; screenshot (mascot + viewport) ตรวจแล้ว
  - **Neutral day 2026-07-15 14:00:** ไม่มี `data-mascot-occasion`, layer 0, overflow 0, axe 0, no errors
  - **Reduced motion mobile (loy_krathong):** layer ยังแสดง static, `root.getAnimations({subtree:true})` 0, layer animations 0, child `animationName: none`/`transform: none`, overflow 0, axe 0, no errors; screenshot ตรวจแล้ว
  - ตรวจ screenshot ของ mascot ทั้ง 4 ธีม + neutral แล้ว: motif อ่านออก ไม่ทับ state accessory (`welcome` wave), อยู่ใน viewBox, night outfit/หมวกนอนอ่านเป็นชุดนอนได้
  - หมายเหตุ: วันที่จริง 2026-12-27 อยู่ในช่วงปีใหม่ → ผู้ใช้จะเห็นธีมปีใหม่บนหน้า public หลัง hydration ทันที (smoke ใช้ mocked Date เพื่อทดสอบทุกธีม deterministic)
- **ไม่ได้รัน:** full e2e/integration/axe full-page/device/perf, Firefox/Safari/200% zoom, real-device visual/frame-rate; real clock rollover ข้าม 22:00/เทศกาล (unit boundary tests + hook source; smoke ใช้ mocked Date คงที่); mascot states อื่นนอก `welcome` (overlay ใช้ร่วมทุก state แต่ยังไม่ smoke state manager/empty/loading ใน browser); หลาย mascot พร้อมกันในหน้าเดียว; reduced บน desktop; desktop viewport screenshot (ใช้ locator screenshot); ช่วงสิ้นปี/ข้ามปี 2026→2027 และปี 2031+ ที่ไม่มีใน Loy Krathong map; user opt-out prop (ไม่มี prop ปิด)

## สถานะ backlog

- ปิด §15.11 **M2.10 Seasonal & time-based mascot variants** และอัปเดต §15.7 (Easter eggs: คืน/เทศกาล) + §12 table
- ถัดไป: **M2.11 Mascot peek on Memory empty/end states** → M3 → M5; Boards IT-013/014 + M4 หลังปิด Memories + Motion
