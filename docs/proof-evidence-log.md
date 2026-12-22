# Proof evidence log — Phase 0 (เริ่ม 2026-12-22)

บันทึกหลักฐานการพิสูจน์ตาม [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md). **ทุกแถวเป็นผลบางส่วน/การอ่านข้อมูล ไม่ใช่ Phase 0 exit; ยังไม่มี install/บัญชี/MCP/runtime test.**

## EV-001 — สภาพเครื่องพัฒนา (2026-12-22) — ข้อมูลเริ่มต้น

| รายการ | ค่าที่พบ | หลักฐาน/หมายเหตุ |
| --- | --- | --- |
| OS/working dir | Windows (`win32`), `C:\Users\Mink\Desktop\works\family-memory-book` | สภาพแวดล้อมที่ agent รัน |
| Node.js | `v24.21.0` | `node --version`; ต่ำกว่า baseline research (26.15.1) แต่ผ่าน engines ของแพ็กเกจที่ตรวจใน EV-002 |
| pnpm | `12.25.1` | `pnpm --version`; ต่างจาก baseline research (12.29.0) |
| npm | `11.19.0` | `npm --version` |
| install/lockfile | ยังไม่มี | ยังไม่เริ่ม scaffold/Phase 1 |

- ผล: **ข้อมูลสภาพแวดล้อมเท่านั้น** ไม่ใช่การผ่าน PROOF-02; ต้องตัดสิน pin Node/pnpm และทดสอบ Windows install จริงใน proof environment.

## EV-002 — npm registry metadata (PROOF-02 บางส่วน) — 2026-12-22

วิธีการ: `npm view <pkg> version license engines peerDependencies --json` (อ่าน registry เท่านั้น; ไม่ได้ติดตั้ง). ตัวอย่างผลสำคัญ:

| Package | version ที่ registry คืน | License | Engines/peer ที่เกี่ยวข้อง | ข้อสังเกต |
| --- | --- | --- | --- | --- |
| next | `16.5.3` | MIT | node `>=20.9.0`; peer react `^18.2 \|\| ... \|\| ^19.0.0` | ตรง baseline research; ใช้กับ Node 24.21.0 ได้ตาม engine |
| react / react-dom | `19.3.1` | MIT | react-dom peer react `^19.3.1` | คู่กันผ่าน; ต้องตรวจ peer ของ UI อื่นตอน install |
| typescript (latest) | `7.1.2` | Apache-2.0 | node `>=16.20.0` | **ไม่ควรใช้ latest ทันที:** `eslint-config-next@16.5.3` peer ต้องการ `typescript >=4.8.4 <6.1.0` จึงต้อง pin `typescript@6.0.3` (ตรวจแล้วว่ามี Apache-2.0) หรือเปลี่ยน lint config |
| tailwindcss | `4.3.5` | MIT | — | ตรง baseline |
| @base-ui/react | `1.10.0` (baseline research 1.9.0) | MIT | peer react `^17\|\|^18\|\|^19`; date-fns `^4`, `@date-fns/tz` | พบเวอร์ชันใหม่กว่า baseline; ต้องทดสอบ peer/การใช้งานก่อน pin (1.9.0 ก็ยังมี) |
| motion | `15.0.3` | MIT | peer react `^18\|\|^19` | ตรง baseline |
| react-hook-form / @hookform/resolvers | `7.94.0` / `7.0.25` | MIT | resolvers peer zod `^3.25\|\|^4.0.0`, RHF `^7.55` | สูงกว่า research เล็กน้อย; ต้อง pin ตอน install |
| zod | `4.6.7` | MIT | — | ตรง baseline |
| @tanstack/react-query | `5.108.9` | MIT | peer react `^18\|\|^19` | ตรงแนว baseline |
| zustand | `5.1.1` | MIT | peer react `>=18` | ตรงแนว baseline |
| @xyflow/react | `13.1.0` | MIT | node `>=20`; peer react/react-dom `>=18` | ตรง baseline |
| elkjs | `0.12.2` | **EPL-2.0 OR GPL-3.0-or-later** | — | ต้อง review license ก่อนใช้จริง |
| react-konva / konva | `19.3.2` / `10.14.0` | MIT | react-konva peer react `^19.3.0`, react-dom `^19.3.0`, konva `^10` | ต้องใช้ react 19.3.x คู่กัน |
| prisma (latest tag) | `8.0.0-rc.45` | Apache-2.0 | — | **เป็น release candidate:** ต้อง pin `prisma@7.10.1` (ตรวจแล้วว่ามี, Apache-2.0, engines `^20.19 \|\| ^22.12 \|\| >=24.0`) คู่ `@prisma/client@7.10.1`, `@prisma/adapter-neon@7.10.1`, `@neondatabase/serverless@1.2.2` (MIT) |
| better-auth | `1.7.31` | MIT | peer รองรับ next `^14\|\|^15\|\|^16`, react `^18\|\|^19`, prisma `^5\|\|^6\|\|^7`, vitest `^2–^5` | เอกสาร/peer เข้ากับ stack หลักได้; **OQ-13 ยังต้องทดสอบ no-email/session/revoke จริง** |
| sharp | `0.35.6` | Apache-2.0 | node `>=20.9.0` | ยังไม่ทดสอบ HEIC/Windows binary |
| vitest | `5.1.2` | MIT | node `^22.12 \|\| ^24.0 \|\| >=26.0` | Node 24.21.0 ผ่าน |
| @playwright/test | `1.66.1` | Apache-2.0 | node `>=20` | ยังไม่ติดตั้ง browser |
| @axe-core/playwright | `4.14.1` | **MPL-2.0** | node `>=22.12.0`; peer playwright-core `>=1.0.0` | license ต้อง review; Node 24 ผ่าน |
| eslint / prettier | `10.17.0` / `3.10.3` | MIT | eslint node `^20.19 \|\| ^22.13 \|\| >=24` | ตรง baseline |
| eslint-config-next | `16.5.3` | MIT | peer eslint `>=9`; **typescript `>=4.8.4 <6.1.0`** | เป็นเหตุผลที่ต้องใช้ TS 6.0.3 ไม่ใช่ 7.1.2 |

- **สรุป EV-002 (partial):** metadata ระดับ registry ผ่านการอ่านและพบข้อจำกัดที่ต้อง pin: `typescript@6.0.3` (ไม่ใช่ 7.1.2), `prisma@7.10.1` (ไม่ใช่ 8 rc), ต้องตัดสิน `@base-ui/react` 1.9.0 vs 1.10.0 หลังทดสอบ; license ที่ต้อง review: `elkjs` (EPL/GPL), `@axe-core/playwright` (MPL-2.0), FFmpeg build (ยังไม่ตรวจ).
- **ยังไม่ผ่าน PROOF-02 เต็ม:** ยังไม่ได้ install/lockfile, ยังไม่ทดสอบ Windows native modules (sharp/Prisma/Playwright), ยังไม่ `npm audit`, ยังไม่ตรวจ license file จริง/FFmpeg binary.

## ยังไม่มีหลักฐานในรอบนี้

- PROOF-01 (Better Auth runtime/no-email/session) — มีเพียง desk check เอกสาร;
- PROOF-03 (บัญชี/console limits + capacity) — ยังไม่สร้าง/เชื่อมบัญชี;
- PROOF-04 (backup/restore) — ยังไม่มี drill;
- PROOF-05/06/07 (media/realtime/jobs/DB/CI) — ยังไม่เริ่ม.

- **สถานะรวม:** เริ่ม PROOF-02 บางส่วน (EV-001/EV-002) — ยังไม่ใช่ Phase 0 exit; ไม่ resolve ticket 19/20/21; ไม่มี paid service/secret ใน log นี้.
