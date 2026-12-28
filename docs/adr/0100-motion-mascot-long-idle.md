# ADR-0100 — Motion backlog §15.2: AtteeMascot auto long-idle timer

วันที่: 2026-12-26
สถานะ: committed 2026-12-26 (`a0b0314`) — implemented + local checks + targeted browser smoke; ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §5, §7, §15.2; [ADR-0061](0061-animation-system-ambient-scroll-mascot-and-dod.md)

## การตัดสินใจ

- เพิ่ม auto long-idle ให้ `AtteeMascot` เมื่อ `state === "idle"` และไม่มี activity เป็นเวลา 20 วินาที (`ATTEE_MASCOT_LONG_IDLE_MS = 20000` ใน `mascot-state.ts`) → เปลี่ยน `effectiveState` เป็น `longIdle` (ท่าพัก/zzz accessory)
- แยก logic เป็น shared hook `useMascotLongIdle` (`src/components/mascot/use-mascot-long-idle.ts`, client):
  - timer เริ่มเมื่อ `enabled` (`state === "idle"`), `active` (จาก `useAmbientActive` — หยุด/รีเซ็ตเมื่อออกนอกจอหรือซ่อน tab) และไม่ `reacting`
  - รีเซ็ตกลับเป็น idle และเริ่มนับใหม่เมื่อมี activity: `pointerdown`, `keydown`, `touchstart`, `scroll` (document listeners, cleanup ครบ)
  - `AtteeMascot` รับ prop `longIdleAfterMs?: number` (default 20s, `0` ปิด)
  - `motionKey` คงเป็น `"idle"` ระหว่าง `longIdle` เพื่อไม่ remount `motion.div` (ref ของ `useAmbientActive` ต้องเกาะ node เดิม; ป้องกัน observer รายงาน detached แล้ว reset วน)
- reduced motion: `shouldAnimate` เดิมยังเป็น false → `longIdle` แสดงเป็น static (ไม่มี breathing/zzz animation); state/accessory ยังเปลี่ยนตาม timer
- เพิ่ม test ใน `attee-mascot.test.ts` (+1) ตรวจ constant/hook/activity reset และ `motionKey`

## Evidence

- `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (**243 passed / 46 skipped**, 76 passed / 14 skipped files; +1 test), `pnpm build` ผ่าน
- targeted browser smoke production build + dev DB (หน้า member profile ที่มี mascot idle; scroll เข้า view เพื่อให้ `useAmbientActive` active) ผ่าน:
  - เริ่มต้น `data-mascot-state="idle"`
  - หลัง inactivity ~19.8s (จาก timer 20s) → `data-mascot-state="longIdle"` และ `.att-e-accessory--zzz` แสดง
  - กดคีย์ (`Shift`) → กลับเป็น `idle` ทันที, ไม่มี `longIdle` ค้าง
  - ไม่มี page errors; ไม่มี DB mutation (clear rateLimit เท่านั้น)
- **ไม่ได้รัน e2e/integration/axe รอบนี้ตามกฎ lightweight**; ยังไม่ทดสอบ reduced-motion browser ของ longIdle, การ pause ขณะ offscreen/hidden, activity ประเภทอื่น (`pointerdown`/`touchstart`/`scroll`) ใน browser (unit/source ตรวจ listeners ครบ); ยังไม่มี device performance proof

## สถานะ backlog

- §15.2 “Idle อัตโนมัติ (นั่งพัก/อ่านหนังสือ/หลับ)” ทำแล้วผ่าน timer 20s + activity/visibility reset; “Gaze panning” และ state triggers อื่น (`birthday`, `memoryFound`, `timeCapsule`, `goodbye`) ยังไม่ทำ
- ยังไม่ทำ: mascot state triggers ตาม flow ใหม่, gaze panning, Family Tree layout interpolation/fold morph/camera, Living Stories ambient, Easter eggs, device performance proof
