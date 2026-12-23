# Proof evidence log — Phase 0 (เริ่ม 2026-12-22)

> **สถานะ 2026-12-23:** บันทึกหลักฐาน EV-001–EV-021 ตาม [phase0-proof-plan-draft.md](phase0-proof-plan-draft.md); Phase 0 gate ผ่านและ v1 frozen ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md). แต่ละแถวเป็นผลบางส่วน/หลักฐาน feasibility หรือ mechanism; runtime gates เต็มรูปแบบที่ยังไม่รันอยู่ใน ADR-0046 §5 และ [test-plan-draft.md](test-plan-draft.md). ข้อความ “ยังไม่มี install/บัญชี/MCP/runtime test” ด้านล่างเป็นสถานะก่อนหน้าหลักฐานรอบหลัง.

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

## EV-003 — ติดตั้ง/ตรวจ dependency บน Windows ในโฟลเดอร์ proof (PROOF-02 บางส่วน) — 2026-12-22

- สถานที่: `C:/Users/Mink/AppData/Local/Temp/opencode/family-memory-proof-2026-12-22` (นอก repo; ไม่มีไฟล์ใน repo; ไม่ใช่ scaffold ของโปรเจกต์).
- `pnpm install` (pnpm 12.25.1, Windows, Node 24.21.0) ครั้งแรกติด ERR_PNPM_IGNORED_BUILDS (`@prisma/engines@7.10.1`, `prisma@7.10.1`); แก้ด้วย `pnpm approve-builds --all` (บันทึก `allowBuilds` ใน `pnpm-workspace.yaml` ของโฟลเดอร์ proof) แล้ว Prisma postinstall สำเร็จ.
- **Peer conflict ที่พบ:** `eslint@10.17.0` ใช้กับ `eslint-config-next@16.5.3` ไม่ได้เพราะ plugin ภายใน (`eslint-plugin-import`/`jsx-a11y`/`react`) ต้องการ eslint ≤9; เปลี่ยนเป็น `eslint@9.39.5` → `pnpm peers check` = "No peer dependency issues found" (eslint 9.39.5 มี deprecation notice; ติดตามการรองรับ ESLint 10 ของ Next).
- คำสั่ง version ทำงานบน Windows: `tsc 6.0.3`, `next 16.5.3`, `vitest 5.1.2 win32-x64 node-v24.21.0`, `playwright 1.66.1`, `eslint v9.39.5`, `prisma 7.10.1` (`schema-engine-windows.exe` ถูกดาวน์โหลด/ตรวจเจอ), `@prisma/client 7.10.1`.
- `better-auth@1.7.31` import ได้ใน Node; prisma client import ตรง ๆ ยัง error เพราะยังไม่ได้ `prisma generate` (คาดหมาย; ยังไม่มี schema).
- **Security audit (pnpm audit):** ครั้งแรกพบ high 2 รายการ: `effect@3.20.0` (ReDoS; ผ่าน `@prisma/config` ของ Prisma CLI; patched ≥3.22.1) และ `mysql2@3.24.4` (SQL injection ใน NO_BACKSLASH_ESCAPES; ผ่าน better-auth/Prisma optional; patched ≥3.25.0). ทดลอง override ใน `pnpm-workspace.yaml` ของ proof (`effect: 3.22.1`, `mysql2: 3.27.0`): `pnpm install` ผ่าน, `pnpm peers check` ผ่าน, `prisma -v` ผ่าน, `pnpm audit` = **0 vulnerabilities**; ยังต้องยืนยันว่า override ไม่กระทบ Prisma CLI/Better Auth และบันทึก license/เวอร์ชันจริงก่อน pin.
- **ยังไม่ทดสอบ:** Playwright browser download/รัน, Next build/route, Prisma generate/migrate กับ Neon, FFmpeg, license file ภายในทุกแพ็กเกจ; ยังไม่ผ่าน PROOF-02 เต็ม.

## EV-004 — Sharp/HEIC และ FFmpeg (PROOF-05 บางส่วน) — 2026-12-22

- `sharp@0.35.6` prebuilt บน Windows: decode/encode PNG, JPEG, WebP ทำงาน (สร้างภาพ PNG 32x24 ผ่าน); `sharp.versions` มี `heif 1.23.7`, `vips 8.18.8`, `webp 1.6.0`; `sharp.format.heif.input` buffer/file = true.
- **ปัญหาที่พบ:** เปิด metadata ของไฟล์ HEIC ตัวอย่าง (`example.heic` จาก repo libheif, 1280x854, compression HEVC) อ่านได้ แต่เมื่อ decode/resize ถูกปฏิเสธ: `Support for this compression format has not been built in: HEVC (a suitable decoder plugin is libde265)`. **Sharp prebuilt อย่างเดียวไม่รองรับการ decode HEIC/HEVC ตามเป้าหมายผู้ใช้.**
- **แนวทางที่ทดลองผ่าน (ยังไม่เลือก/freeze):** `heic-convert@2.1.0` (ISC; ดึง `libheif-js@1.23.7` license LGPL-3.0) แปลง `example.heic` → JPEG ได้ ~322 ms, รวม Sharp resize/encode ~356 ms, ไฟล์ JPEG ~319KB (1280x854 ขอบยาว 1600); `pnpm audit` ยัง 0. ต้อง review license LGPL-3.0 และทดสอบไฟล์ HEIC ใหญ่/จริง (สูงสุด 20MB) บน Vercel 2GB/300s + ตรวจ decoded bounds/คุณภาพ.
- **FFmpeg/ffprobe:** เครื่องนี้ยังไม่มี (`which` ไม่พบ); ยังไม่ได้เลือก Windows build/package หรือตรวจ license/codec/bundle size — ต้องทำใน PROOF-05 ก่อนสรุปวิดีโอ.
- **ผล:** PROOF-05 ยังไม่ผ่าน; มีข้อค้นพบสำคัญคือต้องมี HEIC decoder เพิ่ม/ทางเลือกอื่น หรือกลับมาคุยผู้ใช้ถ้าไม่ผ่าน license/เวลาประมวลผล.

## EV-005 — Better Auth 1.7.31 source check (PROOF-01 บางส่วน) — 2026-12-22

- ตรวจไฟล์ใน `node_modules/better-auth/dist/` ของโฟลเดอร์ proof (ไม่มีการรัน DB):
  - `dist/api/routes/sign-up.mjs`: schema ของ `POST /sign-up/email` มี `email: z.email()` เป็น field บังคับ (รูปแบบอีเมลต้องถูกต้อง) — endpoint สมัครสมาชิกมาตรฐานยังต้องมีอีเมล.
  - `dist/plugins/username/index.mjs`: เป็น plugin เสริม email/password สำหรับ username login (ไม่พบ endpoint สมัครสมาชิกแบบไม่มีอีเมลในไฟล์นี้).
- **ผล:** แนวทาง Better Auth + ตาราง/ขั้นตอน invite ของเราต้องทดสอบวิธีสร้าง User ฝั่ง server ผ่าน adapter (ไม่ผ่าน public sign-up) หรือใช้ field/plugin เสริม; ยังไม่ยืนยันว่า Better Auth ยอมให้ `email` ว่าง/ไม่มีจริงได้หรือไม่ และห้ามเก็บอีเมลจริง/ผูกบริการอีเมลตาม ADR-0009. ต้องทดสอบกับ DB จริงใน PROOF-01 (Neon branch) ก่อนสรุป; ถ้าต้องใช้ค่าอีเมลสังเคราะห์/internal เท่านั้น ให้ประเมินว่าเข้าข่าย “ไม่บังคับกรอกอีเมล/ไม่เก็บอีเมลจริง” หรือไม่ และบันทึกเป็น decision ก่อน freeze.

## EV-006 — ตรวจบัญชีจริงผ่าน MCP (PROOF-03 บางส่วน) — 2026-12-23

- เชื่อม MCP ทางการ 3 ตัวสำเร็จ (Orca/OpenCode): Cloudflare (`https://mcp.cloudflare.com/mcp`), Vercel (`https://mcp.vercel.com`), Neon (`https://mcp.neon.tech/mcp`); ตรวจแบบอ่านอย่างเดียว ไม่มี secrets ในบันทึกนี้.
- **Vercel:** team `Mink6464's projects` plan **hobby** (ยืนยันจาก `list_teams`/`get_team`); มี 4 โปรเจกต์เดิม (ไม่แตะ); `list_billing_charges` ช่วง 2026-12-01 ถึง 2026-12-23 ตอบ 404 `costs_not_found` (ไม่มีรายการค่าใช้จ่ายในช่วง; ยังไม่ใช่หลักฐาน capacity/usage ครบ).
- **Neon:** 1 organization plan **free** (`org-cold-surf-41277446`, `managed_by: vercel`); มี 2 โปรเจกต์เดิม `transaction`/`todolist` (branch `main` archived, logical_size ~31MB/โปรเจกต์, เป็น Vercel production branch — ห้ามแตะ/ไม่สร้าง branch บนข้อมูลเดิม). `create_project` ผ่าน MCP ถูกปฏิเสธ `404 organization is managed by Vercel`; `get_project_consumption` ถูกปฏิเสธ `403 included with Launch plans and above`. ยังไม่มี project/branch แยกสำหรับ proof และยังทดสอบส่วนนี้ไม่ได้.**
- **Cloudflare:** บัญชี 1 บัญชี; workers script เดิม 1 ตัว, Durable Objects namespaces = 0; R2 ยังไม่เปิดใช้งาน (`GET .../r2/buckets` ตอบ error 10042 "Please enable R2 through the Cloudflare Dashboard"); subscription/usage calls ตอบ `403 insufficient_scope: billing:read` เพราะ OAuth ที่ให้ไว้ยังไม่พอ (น่าจะ Read only/Minimal) → ยังอ่านโควตา billing โดย API ไม่ได้และยังสร้าง resource ไม่ได้.
- **สิ่งที่ต้องให้เจ้าของบัญชีทำก่อนดำเนินการต่อ:** (1) สร้าง Neon database/project ฟรีแยกสำหรับ proof ผ่าน Vercel Dashboard (Storage/Neon) หรือ Neon-managed org ใหม่ (org เดิมสร้างผ่าน MCP ไม่ได้); (2) เปิด R2 ใน Cloudflare Dashboard (ผูกบัตรเฉพาะกรณี 1A/no charge; ห้าม paid) และสร้าง bucket สำหรับ proof หรือ reconnect MCP เป็นสิทธิ์ที่สร้าง resource ได้; (3) ถ้าต้องให้ agent อ่าน usage/billing และสร้าง DO namespace ต้อง reconnect Cloudflare MCP ให้มี scope นั้น (Full access ชั่วคราวหรือ API token แบบจำกัดสิทธิ์ผ่าน secret/env).
- **ผล:** PROOF-03 ยังไม่ผ่าน; ได้ข้อเท็จจริงแผน/ข้อจำกัดจริงแล้วบางส่วน; ไม่มีการสร้าง/แก้/ลบ resource ใหม่บน cloud ในรอบนี้.

## EV-007 — Neon project พร้อมใช้ + ตรวจ R2/บัญชีซ้ำ (PROOF-03/04 ต่อ) — 2026-12-23

- **Neon:** ผู้ใช้สร้างโปรเจกต์ใหม่ผ่าน Vercel แล้ว; ตรวจผ่าน MCP พบ `plain-cherry-61906954` ชื่อ **`family-memory-platform`** ใน org free เดิม, region **`aws-us-east-2` (US East / Ohio)**, PostgreSQL 18, compute 0.25–0.25 CU, history retention 21,600 วินาที (6 ชม.), `creation_source: vercel_marketplace`, usage/create-time 0, synthetic storage 0; โปรเจกต์เดิม 2 ตัว (`transaction`/`todolist`) ไม่ถูกแก้ไข. **หมายเหตุ:** region ไม่ใช่ Singapore และชื่อไม่ตรงกับที่เสนอไว้ (`family-memory-proof`); ใช้ทำ proof ได้ แต่ก่อน production ควรพิจารณา region/ที่เก็บจริง (ยังไม่มีข้อมูล).
- **Cloudflare R2 (ยืนยันซ้ำจาก MCP):** bucket เดียว `family-memory-platform`, สร้าง 2026-12-23, location `APAC`, storage class `Standard`, jurisdiction `default`, objects 0; managed `r2.dev` domain **disabled**, custom domains 0, CORS ไม่มี, lifecycle มีเฉพาะ default multipart abort 7 วัน, lock ไม่มีกฎ → **private ตามค่าเริ่มต้น**.
- **Cloudflare Billing (จากภาพหน้าจอผู้ใช้):** Subscriptions แสดง **Workers Free — Active** (ไม่มี Workers Paid) และ **R2 Paid — Renews on Jan 23, 2027**; payment method มีบัตรหลัก 1 ใบ (ไม่ได้บันทึกรายละเอียดบัตรในเอกสารนี้). R2 เป็นบริการแบบ usage-based ที่ต้องมี subscription ตอนเปิดใช้; อยู่ในโควตาฟรี (10 GB-month, Class A 1M/เดือน, Class B 10M/เดือน, egress ฟรี) = $0; ยังไม่ได้ยืนยันใบแจ้งหนี้/usage ผ่าน API เพราะ MCP สิทธิ์ปัจจุบันไม่มี `billing:read` — ต้องให้ผู้ใช้ตรวจ Invoices/Usage ใน dashboard หรือ reconnect สิทธิ์.
- **ผล:** PROOF-03 ยังไม่ผ่านเต็ม (ยังไม่วัดโควตาจริง/ยังไม่ยืนยัน billing ผ่าน API); พร้อมเริ่ม PROOF-01 บน Neon project ใหม่เมื่อมี connection string ในไฟล์ env นอก repo (ห้าม secret ในแชท/repo).

## EV-008 — PROOF-01 runtime บน Neon: Better Auth 1.7.31 + Prisma 7 + Neon adapter (partial pass) — 2026-12-23

- สถานที่ทดลอง: โฟลเดอร์ proof นอก repo; ฐานข้อมูล Neon project `family-memory-platform` (`plain-cherry-61906954`, branch `main`, direct connection จาก `.env.proof`; **ไม่พิมพ์/ไม่บันทึก connection string ในเอกสาร**); ไม่มีไฟล์โปรเจกต์จริง/ไม่เริ่ม Phase 1.
- **Prisma 7 + Neon:** `prisma generate` และ `prisma db push` (หลังผู้ใช้ให้ความยินยอมชัดเจนผ่าน `PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION`) สร้าง 4 ตาราง `auth_user`, `auth_session`, `auth_account`, `auth_verification` บน PostgreSQL 18.7 สำเร็จ; Prisma Client (`prisma-client` TS) รันบน Node 24.21.0 ผ่าน `@prisma/adapter-neon` + `@neondatabase/serverless`; query ทดสอบคืน `neondb`/`18.7`.
- **ข้อค้นพบ dependency เพิ่ม:** Prisma CLI โหลด `prisma7.config.ts` ไม่ได้เพราะ `jiti@2.7.0` (ผ่าน `@prisma/config`/`c12`) ขาด `dist/babel.cjs`; override `jiti@2.6.1` ใน `pnpm-workspace.yaml` ของ proof แก้ได้ (บันทึกเป็น candidate pin ก่อน scaffold; ยังต้องพิสูจน์ซ้ำตอน install จริง).
- **Better Auth setting ที่ใช้:** `prismaAdapter`, `emailAndPassword` (enabled, min 15, max 128, requireEmailVerification false), `username` (min 3, max 30, normalization false, immutable), `advanced.database.generateId: "uuid"`, `advanced.cookies.session_token.name: "or_session"`, `session` `expiresIn` 30 วัน/`updateAge` 14 วัน/`disableSessionRefresh: true`/`cookieCache.enabled: false`, `rateLimit.storage: "memory"` + custom rule `/sign-in/username` 5/15 นาที.
- **ผลทดสอบที่ผ่าน (ทดสอบ synthetic, ลบ user ทดสอบออกหลังจบ):**
  - ไม่ส่งอีเมล (`sign-up/email` ไม่มี field email) → **400 VALIDATION_ERROR** (`[body.email] Invalid input: expected string, received undefined`) — Better Auth มาตรฐานบังคับ field อีเมล.
  - ส่งอีเมลภายในจำลอง `proof-...@local.invalid` + username + รหัสผ่านไทย → **200**, user id เป็น **UUID v4**, `emailVerified:false`, ล็อกอินด้วย `/sign-in/username` ได้ **200** โดยไม่มีการส่ง/ตรวจอีเมล; `requireEmailVerification:false`.
  - รหัสผ่านไทย: 14 ตัว → 400 `PASSWORD_TOO_SHORT`; 15 ตัว → 200; 128 ตัว → 200; 129 ตัว → 400 `PASSWORD_TOO_LONG`; ช่องว่างต้น/ท้ายไม่ถูก trim (ล็อกอินด้วยค่าที่ trim แล้ว → 401).
  - รหัสผ่านเก็บเป็น hash ใน `auth_account.password` (`providerId:"credential"`), ไม่มี plaintext ใน row/DB.
  - username exact case-sensitive เมื่อ `normalization:false`; ตัวพิมพ์เปลี่ยน → 401; ชื่อซ้ำ → 400 `USERNAME_IS_ALREADY_TAKEN`.
  - `get-session` ได้ user/session; `expiresAt` = วันที่สร้าง + 30 วัน (ไม่เลื่อนเมื่อ `disableSessionRefresh:true`); sign-out แล้ว cookie เดิมได้ body `null` (สถานะ 200).
  - `revoke-other-sessions` เก็บ session ปัจจุบันไว้และทำให้ session อื่นเป็น null; `revoke-sessions` ล้างทั้งหมด; `change-password` + `revokeOtherSessions:true` เปลี่ยนรหัสสำเร็จ (เก่า 401/ใหม่ 200) และทำให้ cookie เดิมใช้ไม่ได้ (client ต้องเก็บ token/cookie ใหม่จาก response).
  - Origin: POST `/sign-out` และ `/revoke-sessions` ที่มี cookie + `Origin: http://evil.example` → **403 INVALID_ORIGIN**; แต่ POST `/sign-in/username` (ยังไม่มี cookie) + evil Origin → **200** — ต้องเพิ่ม middleware ตรวจ Origin กับทุก auth POST (login/invite/recovery) ตาม D5a.
  - Rate limit memory: ยิงรหัสผิด 5 ครั้งจาก IP เดียวกันได้ 401 ครั้งที่ 6 → **429**.
  - Cookie: HTTP baseURL ได้ `or_session=<redacted>; Max-Age=2592000; Path=/; HttpOnly; SameSite=Lax`; HTTPS baseURL ได้ **`__Secure-or_session`** + `Secure` (Better Auth เติม `__Secure-` เอง) → ต้องปรับ contract/cookie name หรือยอมรับ prefix นี้.
- **ยังไม่ผ่าน/เปิดต่อ:** (1) การใช้ field อีเมลภายในจำลอง (`@local.invalid`) ต้องให้ผู้ใช้ยืนยันว่ายอมรับได้หรือไม่ (ไม่แสดง/ไม่ส่งเมล/ไม่ใช่ที่อยู่อีเมลจริง; ถ้าห้ามมี field email เลยต้อง custom/เปลี่ยนวิธี); (2) login CSRF/Origin middleware ของเราเอง; (3) rate-limit storage ต้องไม่ใช่ memory ใน serverless (database/custom table ยังไม่ทดสอบ); (4) recovery codes/invite/activation/re-auth/throttle ของเราต้องสร้าง/ทดสอบจริง; (5) dual session policy remembered 30d+idle 14d / non-remembered 12h+idle 1h ต้องใช้ wrapper/field เพิ่ม (native Better Auth ตั้งได้แค่ชุดเดียว); (6) test users ถูกลบแล้ว แต่ schema auth ยังอยู่ในฐานข้อมูล proof; ยังไม่ทดสอบ Vercel/build/deploy.
- **ผล:** PROOF-01 partial pass (core credential/username/Thai/hash/revoke/rate-limit/origin-with-cookie) — ยังไม่ปิด OQ-13/Phase 0; ไม่มี code ใน repo.
- **ผู้ใช้ยืนยัน 2026-12-23:** ใช้ค่าอีเมลภายในจำลองแบบไม่ส่งจริงได้ → [ADR-0044](adr/0044-better-auth-internal-email-placeholder.md); ยังเหลือ PROOF-01 gaps ตาม ADR.

## EV-009 — FFmpeg/ffprobe และสื่อ (PROOF-05 บางส่วน) — 2026-12-23

- ทดลองในโฟลเดอร์ proof: `@ffmpeg-installer/ffmpeg@1.1.0` (npm license field LGPL-2.1) + `@ffprobe-installer/ffprobe@2.1.2` (LGPL-2.1); `pnpm audit` ยัง 0 vulnerabilities.
- บน Windows: ไบนารีทำงานได้; FFmpeg `N-92722-gf22fcd4483` (build 2018-12); ffprobe รายงานเวอร์ชัน 20230213-2296078 (ตามค่าที่แพ็กเกจรายงาน; ต้องตรวจคู่ไบนารีจริง).
- สร้างไฟล์ทดสอบ 1 วินาที 320x240 H.264/AAC (`proof-test.mp4`) สำเร็จ 18,179 bytes; `ffprobe -show_format -show_streams` อ่าน codec h264/aac ได้; ffmpeg ดึง poster JPEG 6,890 bytes สำเร็จ.
- **ความเสี่ยง/license:** ไบนารี FFmpeg ปี 2018 เก่า (เสี่ยงช่องโหว่/codec รุ่นใหม่) และ config เปิด `--enable-gpl --enable-version3 --enable-libx264` → เป็น GPL build แม้ package field ระบุ LGPL; ต้องเลือก build ที่ใหม่/ตรวจ license/source-offer ก่อน freeze (เช่น `ffmpeg-static` เป็น GPL-3.0-or-later หรือ build ทางการ LGPL) และทดสอบ MP4 จากมือถือจริง ขนาด ≤100MB/≤10 นาที/ปฏิเสธเกิน/decoded bounds/เวลาใน Vercel 300s/2GB.
- **HEIC ซ้ำจาก EV-004:** Sharp prebuilt decode HEVC ไม่ได้; `heic-convert@2.1.0` (`libheif-js` LGPL-3.0) แปลงไฟล์ตัวอย่าง 1280x854 ได้ ~356ms — ยังต้องทดสอบไฟล์ iPhone จริง/ใหญ่สุด 20MB/คุณภาพ/เวลาบน Vercel และ review license.
- **ผล:** PROOF-05 ยังไม่ผ่าน; มีแนวทางทำงานได้แต่ยังต้องเลือก build/license และทดสอบจริงบนไฟล์มือถือ/Vercel.

## EV-010 — R2 object smoke + PROOF-04 backup/encrypt/restore (partial) — 2026-12-23

- **R2 smoke (Full access; ระหว่างนี้ผู้ใช้เปิด Cloudflare Full access ชั่วคราวโดยปิดเฉพาะ billing):**
  - `whoami` เป็นบัญชีเดิม; bucket `family-memory-platform` (Standard/APAC/private) อ่านได้.
  - อัปโหลดไฟล์ทดสอบ `proof-evidence/smoke-1797996616112.txt` (30 bytes) → สำเร็จ; list เห็น object (`size:30`, `last_modified: 2026-12-23T03:30:17.903Z`); ลบ object → สำเร็จ; list ปิดท้ายเป็น `[]` → bucket กลับมามี 0 objects.
  - ยังอ่าน billing/subscription ผ่าน MCP ไม่ได้เพราะผู้ใช้ปิด billing permission ตามเจตนา; ใช้หลักฐานหน้าเว็บ/ภาพถ่ายแทน.
- **PROOF-04 backup/restore (ทดสอบในโฟลเดอร์ proof):**
  - เครื่องมี PostgreSQL client tools `C:\Program Files\PostgreSQL\18\bin` (pg_dump/pg_restore/psql 18.1) แต่ไม่ได้อยู่ใน PATH ปกติ; ใช้กับ Neon Postgres 18.7 ได้.
  - สร้าง marker user สังเคราะห์ใน `auth_user`, รัน `pg_dump --format=custom --no-owner --no-privileges --file=... --dbname=<direct>` → สำเร็จ (24.3 วินาที รวม wake/cold; ไฟล์ **11,703 bytes**, sha256 `edd717...6ac4`, 20 TOC entries).
  - เข้ารหัส AES-256-GCM (คีย์ทดสอบชั่วคราวนอก repo; ไฟล์ `.dump.enc` 11,731 bytes) → ถอดรหัสอัตโนมัติเทียบเท่าต้นฉบับ (`roundtripEqual: true`).
  - ลบ marker ออกจาก DB หลัก; สร้างฐานข้อมูลแยก `proof_restore_034927` ใน project proof; `pg_restore` ไฟล์ dump ลงฐานข้อมูลนั้นสำเร็จ; query marker กลับมาได้ (id/email/username ตรง) → **restore สำเร็จในฐานข้อมูลแยก ไม่แตะข้อมูลหลัก**.
  - **ยังไม่ผ่าน PROOF-04 เต็ม:** ยังไม่ได้ทดสอบ rotate 5 weekly snapshots เก็บ ≥30 วัน/ลบเก่าหลัง backup ใหม่, operator/key custody จริง, upload ไฟล์สำรองขึ้น R2 (แม้ทดสอบ R2 put/list/delete แยกแล้ว), restore drill ตามเวลา RTO 24 ชม. บน environment จริง/backup deletion ledger filter, encryption key management; ฐานข้อมูล `proof_restore_034927` ยังคงอยู่ใน project proof (จะลบ/ใช้ซ้ำตอน cleanup ตามขั้นตอน).
- **ผล:** PROOF-03/04 มีหลักฐานบางส่วน; ยังไม่ใช่ Phase 0 exit; ไม่มี code ใน repo.

## EV-011 — คำนวณเพดาน R2 ฟรีกับ OQ-11/OQ-12 (วิเคราะห์จากข้อเท็จจริงที่ยืนยัน) — 2026-12-23

- ข้อเท็จจริง: R2 Free = **10 GB-month/บัญชี** (Standard เท่านั้น), Class A 1M/เดือน, Class B 10M/เดือน, egress ฟรี (EV-006/desk check 2026-12-15); bucket `family-memory-platform` ปัจจุบันมี 0 objects, Standard/APAC/private; พื้นที่สำรอง/media ทั้งหมดอยู่บัญชีเดียวกัน.
- ข้อเท็จจริงสินค้า/ops: backup rotation = 5 weekly snapshots เก็บแต่ละชุด ≥30 วัน + RPO≤7 วัน/RTO 24 ชม. (OQ-12, ADR-0007); Ops plan ระบุสำรอง DB + retained media + manifest; ประมาณพื้นที่ 5× (compressed dump + retained media) + temp/drill; Media/ไฟล์หลัก ≤2MB/ภาพ, วิดีโอ ≤100MB/คลิป; 20 รูป+2 คลิปต่อ Memories/Capsule; โควตาผู้ใช้ 5/5/5 ต่อ Family; ปริมาณไฟล์จริงยังไม่ทราบ (ห้ามใช้ 0/เต็ม quota เป็น forecast).
- **คำนวณกรณีสำรอง media ครบ 5 ชุดใน R2:** เมื่อใช้ต่อเนื่อง พื้นที่ = ไฟล์หลัก/derived (1×) + สำเนาสำรอง 5 ชุด (5×) = ประมาณ **6×**; จาก 10 GB-month เหลือเพดานไฟล์หลัก/media รวมประมาณ **1.6–1.7 GB** (ยังไม่หัก DB dump/export ชั่วคราว/ไฟล์ค้าง cleanup; ควรเหลือ margin ~1.4–1.5 GB) → ถ้าผู้ใช้/uploads ใช้ถึงเพดาน ระบบต้องตอบ `STORAGE_FULL` บล็อก upload ใหม่แต่ยังดู/แก้/ลบได้ตามกฎ; ไม่มี paid auto-upgrade.
- **คำนวณกรณีสำรองเฉพาะ DB+manifest (ไม่สำเนา media 5 ชุด):** media หลักใช้ได้ถึง ~10 GB (หัก dump/export/margin) แต่ **ไม่ตรงนโยบายสำรอง media 5 ชุด** ตาม Ops plan/OQ-12 เดิม; ต้องแก้ ADR/OQ-12 หรือหาที่สำรองอื่น.
- **ความเสี่ยงอื่นที่ยังไม่ปิด:** (1) DO Free 100,000 requests/day + 13k GB-s/day + 5M reads/100k writes/day — 10 editors+viewers อาจเกินได้หากใช้งานยาว/มี presence ถี่ ต้องวัดจริง/ออกแบบ coalesce/hibernation; (2) Neon Free 1 GB/project ต่อ DB — audit 1 ปี/idempotency/BoardCommand ต้องวัด; (3) Vercel Hobby function 300s/2GB/body 4.5 MB/log 1h/bandwidth — ต้องวัด; (4) ไฟล์ backup ที่เข้ารหัสแล้วยังต้องทดสอบ upload ขึ้น R2/rotation 5 ชุด/ลบชุดเก่าและ restore drill.
- **สถานะ:** เป็นการวิเคราะห์ข้อจำกัด ไม่ใช่การเลือกนโยบาย; ต้องให้ผู้ใช้/Ops20 ตัดสินแนวทาง OQ-11/OQ-12 ก่อน freeze; ไม่มี paid plan/ไม่ลด quota เงียบ; ยังไม่มี capacity proof จาก workload จริง.
- **อัปเดต 2026-12-23:** ผู้ใช้เลือกนโยบายใหม่ → [ADR-0045](adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md) (media 1+1, DB weekly 2 snapshots); ตัวเลข 5 ชุดใน EV-011 เป็นข้อมูลประกอบประวัติ ไม่ใช่นโยบายปัจจุบัน; ดู EV-012.

## EV-012 — นโยบาย backup ใหม่ (ADR-0045) + capacity ที่ปรับแล้ว — 2026-12-23

- **ผู้ใช้ยืนยัน 2026-12-23:** media ของจริง 1 ชุด + สำเนาสำรอง 1 ชุด; ฐานข้อมูลสำรองรายสัปดาห์ **2 snapshots** (เก็บ 2 ชุดล่าสุด; ลบชุดเก่าสุดเมื่อเกิน 2 หลัง backup ใหม่สำเร็จ); RPO ≤7 วัน/RTO เป้า 24 ชม.; ไม่มี paid plan.
- **คำนวณ capacity ใหม่:** primary + backup media = ~2× → R2 Free 10 GB-month เหลือ media หลักประมาณ **4.5–5 GB** (แนะนำ cap ปลอดภัย ~4.5 GB เผื่อ DB dumps/export/temp/margin; Ops20 ต้อง freeze เพดาน Family/system จริง); DB snapshots 2 ชุดมีขนาดเล็กมาก (ตัวอย่าง dump 11,703 bytes/ชุด จาก EV-010) → แทบไม่กระทบ 10 GB.
- **สิ่งที่ต้องพิสูจน์ต่อ:** คัดลอก media สำรอง 1 ชุดขึ้น R2/ตรวจ checksum; rotate DB 2 weekly (ใหม่สำเร็จ→ลบเก่าเมื่อเกิน 2), restore drill ทั้ง media+DB, deletion ledger filtering ไม่คืนของลบถาวร, encryption/key custody/alert; ข้อจำกัดที่ยอมรับ: ไม่กันบัญชี R2 หายทั้งบัญชีและย้อน media เวอร์ชันเก่าไม่ได้.
- **ผล:** PROOF-04 ยังไม่ผ่านเต็ม; policy เปลี่ยนแล้ว บันทึกใน ADR-0045 + sync เอกสาร/ops/parameter/cleanup/proof plan; ไม่มี paid service/code ใน repo.

## EV-013 — media 1+1 upload ขึ้น R2 + DB 2-snapshot rotation simulation (PROOF-04 ต่อ) — 2026-12-23

- **Media 1+1 (R2):** สร้างไฟล์ JPEG ทดสอบ 64×48 (286 bytes, sha256 `b4af3bd2...49a42d7`) แล้วอัปโหลด 2 วัตถุ: `proof-evidence/media/sha256/<hash>.jpg` (primary) และ `backup/media/sha256/<hash>.jpg` (สำเนาสำรอง 1 ชุด) → สำเร็จทั้งคู่; list เห็น 2 วัตถุขนาด 286 bytes เท่ากัน; ลบทั้งสองแล้ว list = `[]` (bucket กลับ 0 objects). ยืนยันแนวทาง 1+1 ทำงานกับ R2 bucket เดียวกันได้; ไม่ได้ทดสอบ retention/การลบตาม deletion ledger จริง.
- **DB 2 weekly rotation (mechanism):** รัน `pg_dump` เพิ่ม 2 ครั้ง (`week2.dump` 11,569 bytes ใช้ 36.9 วิ, `week3.dump` 11,569 bytes ใช้ 27.9 วิ — ช้าเพราะ Neon Free scale-to-zero/US East จากไทย); ไฟล์เดิม `proof-...dump` (11,703 bytes) เป็นชุดเก่า; จำลองกติกาเก็บ 2 ชุดล่าสุดและลบชุดเก่าสุดเฉพาะหลัง backup ใหม่สำเร็จ → เก็บ `week3.dump`,`week2.dump` และลบชุดเก่า 1 ไฟล์ (เหลือ 2 ชุด).
- **ยังไม่ผ่าน PROOF-04 เต็ม:** ยังไม่ทดสอบ schedule จริง/rotate ข้ามสัปดาห์, upload DB dump ที่เข้ารหัสขึ้น R2 (put binary R2 ทดสอบแยกแล้วกับ media), deletion-ledger filtering ตอน restore, media backup sync รายสัปดาห์/การลบ, key custody, restore drill ครบวงจร; เวลา dump ~28–37 วิต่อครั้งบน proof env (RPO/RTO ยังผ่านเป้า 7 วัน/24 ชม. ในระดับกลไก).
- **ผล:** policy ADR-0045 ใช้งานได้บางส่วน; ไม่มี paid/code ใน repo; ยังไม่ resolve 19/20/21.

## EV-014 — PROOF-01 gaps: Origin guard สำหรับ login + shared rate-limit storage (partial pass) — 2026-12-23

- เพิ่มตาราง `auth_rate_limit` (id uuid/key text unique/count int/lastRequest bigint) ในฐานข้อมูล proof ตาม schema ของ Better Auth `rateLimit` model; ตั้ง `rateLimit.storage:"database"`, `modelName:"rateLimit"`, custom rule `/sign-in/username` 5 ครั้ง/15 นาที.
- **Origin middleware proof:** wrapper ตรวจ `Origin` ของทุก POST/PUT/PATCH/DELETE ก่อนเรียก Better Auth handler; ทดสอบ `POST /sign-in/username` (ยังไม่มี cookie) จาก `http://evil.example` → **403 INVALID_ORIGIN** (เดิม Better Auth ปล่อยผ่าน 200); request จาก origin ที่อนุญาตผ่านตามปกติ.
- **Shared rate-limit storage proof:** สร้าง Better Auth 2 instance (`A`,`B`) ชี้ DB เดียวกันจำลอง serverless หลายอินสแตนซ์; ยิงรหัสผิด 5 ครั้งผ่าน A → 401 ทั้ง 5 และมีแถว `203.0.113.111|/sign-in/username` count=5 (`lastRequest` BIGINT) ใน DB; ครั้งที่ 6 ยิงผ่าน **instance B** → **429** (Too many requests) → พิสูจน์ว่า state ใช้ร่วมกันข้ามอินสแตนซ์ได้; cleanup user/rateLimit rows แล้ว (เหลือ 0).
- **ข้อสังเกต performance:** การล็อกอินผิดแต่ละครั้งใน proof env ใช้เวลา ~2 วินาที (รวม scrypt/hash + DB/Neon Free US East) — ต้องวัด login latency ใน QA/perf ก่อน freeze; ยังไม่ใช่ผล benchmark.
- **ยังเปิดก่อนปิด PROOF-01:** recovery codes/invite/activation/re-auth/throttle ของเรายังไม่สร้าง/ทดสอบจริง; dual session policy (remembered 30d+idle14d / non-remembered 12h+idle1h) ยังต้อง wrapper/field; rate-limit TTL cleanup/สลับ bucket ยังไม่ทดสอบ; cookie name `__Secure-or_session` บน HTTPS ยังต้อง sync contract; password hash params/เวลาใน production ต้องวัด; login rate-limit per-account/device/per-IP ผสมยังต้องทดสอบครบ.
- **ผล:** PROOF-01 partial pass เพิ่มขึ้น; ไม่มี code ใน repo; ไม่ resolve ticket 19/20/21.

## EV-015 — Invite/Recovery tables + Dual session policy proof (partial pass) — 2026-12-23

- ทดสอบในโฟลเดอร์ proof กับฐานข้อมูล Neon proof (ตารางทดสอบ `auth_invitation`, `auth_recovery_code`, `auth_session_policy`; ล้างข้อมูลทดสอบหลังจบ):
- **Invitation/activation:** token สุ่ม 32 bytes + activation code 6 หลัก เก็บเฉพาะ sha256 hash; DB ไม่มี plaintext. ผิด code 5 ครั้ง → ครั้งที่ 5 เปลี่ยน status เป็น `revoked` และ attempts=5; ใช้ถูกครั้งแรก → `accepted` + consumed_at; ใช้ซ้ำ → `already_accepted` (ไม่รับซ้ำ); หมดอายุ 24 ชม. → `expired`; cleanup rows แล้ว.
- **Recovery codes:** สร้าง 10 รหัส (128-bit random ก่อน encode) เก็บเฉพาะ hash; ใช้ครั้งแรก update ได้ 1 แถว ครั้งที่สอง 0 แถว; สร้างชุดใหม่ → เพิกถอน batch เก่า (old code update 0) และ new code ใช้ได้ 1; ไม่มี plaintext; cleanup แล้ว.
- **Dual session policy (real Better Auth session + policy table/wrapper):** remembered absolute 30 วัน/idle 14 วัน: day13 allow, day20 after activity allow แต่ next idle ถูก cap ที่ absolute, day31 → reject `absolute_expired`; non-remembered absolute 12 ชม./idle 1 ชม.: 30min allow, 89min allow (idle เลื่อน), 149min+1s → reject `idle_expired`, 12h5m → reject `absolute_expired`.
- **ข้อจำกัด:** นี่เป็น proof ของ logic/ตารางที่เสนอในโฟลเดอร์ทดสอบ ไม่ใช่ production code; ยังไม่ทดสอบ invite redemption ผ่าน HTTP/rate-limit/IP/CSRF, recovery flow กับหน้า UI/reauth, การผูก User-Member/Family invariant จริง, cleanup TTL/ผูกกับ Ops; ยังไม่ผ่าน PROOF-01 เต็ม.
- **ผล:** ปิดช่องว่างเชิงความเป็นไปได้ของ invite/recovery/dual session ได้บางส่วน; ไม่มี code ใน repo; ไม่ resolve 19/20/21.

## EV-016 — PROOF-06 realtime smoke: Worker + Durable Object + WebSocket 10 clients — 2026-12-23

- สร้าง Worker proof แยกชื่อ **`family-memory-proof-room`** ผ่าน Cloudflare API โดยไม่แตะ Worker เดิม (`design-system-studio-and-playground`): module Worker + Durable Object class `ProofRoom` (SQLite-backed migration `new_tag v1`, binding `ROOM`), เปิด workers.dev subdomain; URL `https://family-memory-proof-room.sarunya46mk.workers.dev/` ตอบ 200 ข้อความ `family-memory-proof-room`.
- ทดสอบ WebSocket ที่ `wss://family-memory-proof-room.sarunya46mk.workers.dev/ws?room=proof-10-editors`:
  - เปิด **10 clients พร้อมกัน** สำเร็จใน **548 ms**;
  - แต่ละ client ส่ง 1 ข้อความ (`command`) รวม 10 ข้อความ → ทุก client ได้รับครบ **10/10** ข้อความใน **119 ms** (broadcast ผ่าน DO);
  - ปิด connections เรียบร้อย.
- **ผ่านเฉพาะ smoke ของ transport/DO + 10 clients:** ยังไม่ทดสอบ server-authoritative room contract (snapshot/handshake/cursor/commandId/active-edit/reconnect/revoke/presence/draft), Hibernation/duration/row read-write/storage quota จริง, multi-viewers, reconnect หลัง DO restart; Worker proof ยังคงอยู่ในบัญชี (ควรลบ/ปิดหลังจบ proof ตามการยืนยันของผู้ใช้); ไม่มี paid plan.
- **ผล:** PROOF-06 partial pass (10 clients transport works); ยังไม่ปิด QA21/Ops20; ไม่มี code ใน repo.

## EV-017 — PROOF-04: encrypted DB dump + manifest ขึ้น R2 จริง, อ่านกลับตรวจ SHA-256, ถอดรหัส/ตรวจ dump, ลบแล้ว bucket 0 objects — 2026-12-23

- อัปโหลด `backups/database/2026-12-23T03-49-27-776Z.dump.enc` (11,731 bytes, sha256 `1c02c93e...8d3ace`) ขึ้น bucket `family-memory-platform` ผ่าน Cloudflare R2 REST API สำเร็จ; `GET` object คืน 11,731 bytes และ SHA-256 ตรงกับไฟล์ต้นทาง (`1c02c93e...8d3ace`).
- ถอดรหัส AES-256-GCM ด้วยคีย์ proof นอก repo: ได้ custom dump 11,703 bytes sha256 `edd71725...6e6ac4` (ตรงกับ dump ต้นฉบับใน EV-010), `pg_restore --list` status 0 จำนวน 20 entries.
- อัปโหลด manifest JSON (419 bytes: key/ขนาด/ciphertext sha256/plaintext sha256/encryption layout) แล้ว `GET` กลับมาตรวจ field ตรงกัน; ลบทั้ง object และ manifest แล้ว list `backups/` และทั้ง bucket = `[]` (0 objects).
- **ยังไม่ผ่าน PROOF-04 เต็ม:** เป็นการอัปโหลด/ตรวจด้วยมือ ไม่มี scheduled job ข้ามสัปดาห์, ยังไม่ทดสอบ deletion-ledger filtering ตอน restore, media backup sync/การลบ, key custody ผู้ถือคนเดียว/operator, alert และ restore drill ครบ RTO 24 ชม. (EV-010 restore ลง DB แยกแล้วใน lab); ไม่มี paid plan/code ใน repo; **ไม่ resolve 19/20.**

## EV-018 — PROOF-06 deeper room contract + 10 editors/5 viewers capacity proof (partial pass) — 2026-12-23

- **สภาพแวดล้อม:** อัปเดต Worker proof `family-memory-proof-room` (นอก repo; DO class `ProofRoom` แบบ SQLite-backed + WebSocket Hibernation API `ctx.acceptWebSocket`) เป็น harness ทดสอบ logical room contract โดยใช้ synthetic actor (`?actor=`) และเก็บ mock committed state/commands/edit sessions ใน DO SQLite เพื่อทดสอบลำดับ/สิทธิ์ — **ไม่ใช่ production code และไม่ได้พิสูจน์สถาปัตยกรรมสุดท้ายที่ committed state อยู่ใน Neon + Prisma transaction**; ค่า lease 600 ms / buffer 5 events ใช้เพื่อเร่งการทดสอบ (candidate จริง 30s/500 ยังไม่ freeze).
- **Room contract (69 checks ผ่านทั้งหมดในรันนี้):**
  - snapshot 200 objects + `stateCursor`/`snapshotVersion`/`activeEditSummary` ไม่มี key `presence`/`draft`; unknown actor → 403 `FORBIDDEN`; WS handshake คืน `ready` พร้อม snapshot/cursor และ cid ไม่ซ้ำกัน 4 connections (A, B, viewer V, A tab2).
  - Active edit: A ได้สิทธิ์ `obj-000` (event seq 1); B และ A tab2 ขอชิ้นเดียวกัน → 409 `ACTIVE_EDIT_BUSY`; A tab2 แก้ `obj-001` ได้; viewer ขอแก้ → 403 `FORBIDDEN`; active summary แสดง `obj-000`; B ใช้ session ของ A save → 409 `EDIT_SESSION_EXPIRED`.
  - Lease expiry/stale page: A ได้ `obj-003`, รอ 850 ms (lease 600 ms) → B acquire สำเร็จด้วย session ใหม่; A ส่ง save ด้วย session เก่า → 409 `EDIT_SESSION_EXPIRED`; B save ได้ `obj-003` revision 2 (x=77,y=88), `obj-000` ยัง revision 1; active summary ว่างหลัง save.
  - Idempotency: B save `obj-004` ด้วย `commandId` C2 สำเร็จ (revision 2, seq 12); retry payload เดิม → result เดิม `replayed:true`, seq ยัง 12 (ไม่มี event ซ้ำ), object ไม่เปลี่ยน; payload ต่าง → 409 `IDEMPOTENCY_KEY_REUSED`; `GET /commands/C2?actor=editor1` → 200, viewer → 404 generic, ไม่มี → 404; TTL ผลคำสั่งประมาณ 24 ชม.
  - Reconnect/replay: V ปิดที่ seq 12; ระหว่างออฟไลน์มี acquire+save (3 events 13–15); reconnect ด้วย cursor `epoch:12` → `ready.replayed` 3 events เรียง 13,14,15 (edit_session_changed active, object_updated, edit_session_changed released) และไม่มี snapshot; หลังทำอีก 6 events จน buffer 5 เห็นไม่ครบ cursor เดิม → HTTP 409 `SNAPSHOT_EXPIRED`; โหลด snapshot ใหม่ที่ seq 21 แล้ว resume ได้ replay 0.
  - Presence: ส่ง `{x,y,selectedObjectId,draft:"DRAFT_SECRET"}` → ผู้รับได้เฉพาะ allowed fields, ไม่มี draft และไม่มี `DRAFT_SECRET`; ไม่มี event/sequence/ตาราง presence เพิ่ม; ส่ง burst 12 ครั้งใน 1 วินาที → 10 ครั้งถึงผู้รับ, 2 ครั้งได้ 429 `RATE_LIMITED`; หลังพ้น window ส่งต่อได้; ปิด socket → ผู้รับได้ `status:"left"`.
  - Revoke กลางทาง: revoke `editor0` → คืน `releasedSessions:1, closedConnections:2`; A/A2 ถูกปิด code 4403 reason `REVOKED`; B ยังเชื่อมต่อได้และ acquire `obj-008` ต่อได้; snapshot/WS ของ actor ที่ถูก revoke → 403.
  - Validation: JSON เสีย → `INVALID_MESSAGE`; type ไม่รู้จัก → `UNKNOWN_MESSAGE_TYPE`; commandId ผิดรูป → 400 `VALIDATION_ERROR`; object ไม่มี → 404 `OBJECT_NOT_FOUND`; save payload ผิด → 400 `VALIDATION_ERROR`.
- **Capacity ในห้องเดียว (DO เดียว): 10 editors + 5 viewers + 200 objects:** เปิด WS ทั้ง 15 connections พร้อมกัน **372 ms**; ยิง acquire 10 พร้อมกันได้ผล **56 ms** และ event 150 delivery (10 events × 15 clients) ใน **22 ms**; ยิง save 10 พร้อมกันได้ผล **67 ms** และ event 300 delivery (20 events × 15 clients) ใน **28 ms**; ทุก client ได้ **30 events ต่อเนื่อง sequence 1–30 ไม่มีช่องว่าง** (รวม 450 event deliveries); snapshot สุดท้าย 10 objects revision 2 และอีก 190 ยัง revision 1; final sequence 30, 15 sockets. ตัวเลขเวลาเป็นรอบรันจากเครื่องไทยไป Cloudflare proof worker ไม่ใช่ benchmark production.
- **ยังไม่ผ่าน PROOF-06 เต็ม:** ยังไม่พิสูจน์ Hibernation จริง/DO eviction หลัง idle, duration/row reads-writes/storage quota จริง, GraphQL/analytics usage ของบัญชี, การแบ่ง committed state ใน Neon/Prisma + DO coordination ตาม S9, auth จริง/ทุก endpoint, ค่า lease 30s/buffer 500, multi-room หลาย DO พร้อมกัน, และยังไม่ cleanup Worker proof. ไม่มี paid plan/code ใน repo; **ไม่ resolve 19/20/21.**

## EV-019 — PROOF-05: ตรวจ FFmpeg รุ่นใหม่ (`ffmpeg-static@5.3.0`) + ทดสอบวิดีโอ 30 วินาที/720p และไฟล์ยาว 601 วินาที — 2026-12-23

- **รุ่น/สิทธิ์:** `ffmpeg-static@5.3.0` (npm license **GPL-3.0-or-later**, repo eugeneware/ffmpeg-static) ดาวน์โหลด `ffmpeg.exe` Windows x64 **82,797,568 bytes**; `ffmpeg -version` = **`6.1.1-essentials_build-www.gyan.dev`** (built gcc 12.2.0), configure มี `--enable-gpl --enable-version3 --enable-static --enable-libx264 --enable-libx265` → **ไบนารีเป็น GPLv3** (ไม่ใช่ LGPL แม้บางเอกสารจะพูดถึง LGPL build ของ upstream). `ffprobe` ที่ใช้คือ `@ffprobe-installer/ffprobe@2.1.2` binary `2023-02-13-git-2296078397-essentials_build-www.gyan.dev` ก็ configure `--enable-gpl --enable-version3` เช่นกัน. `pnpm audit` = 0 vulnerabilities หลังเพิ่ม.
- **ทดสอบวิดีโอสังเคราะห์บน Windows (โฟลเดอร์ proof นอก repo):**
  - สร้าง MP4 H.264/AAC 1280×720 30fps 30 วินาที (`testsrc2` + sine 440Hz): สำเร็จใน **2,404 ms**, ไฟล์ **10,957,198 bytes**; `ffprobe` อ่าน h264 1280×720 30/1 + aac + duration 30.000000 สำเร็จ (649 ms รวม start); ดึง poster JPEG ที่ 1 วินาที (`-q:v 3`) สำเร็จใน **118 ms**, ไฟล์ **52,777 bytes**.
  - สร้างไฟล์ทดสอบระยะเวลา 601 วินาที (160×90 1fps H.264, 2,220,431 bytes, 109 ms) → `ffprobe` รายงาน duration **601.000000** (ใช้ตรวจกติกาเกิน 10 นาที = ปฏิเสธได้; ไฟล์นี้ลบทิ้งหลังทดสอบ).
- **ทางเลือกที่ยังไม่ทดสอบ:** official FFmpeg-Builds (BtbN) มี `ffmpeg-n9.1-latest-win64-lgpl-9.1.zip` (HEAD 200, Content-Length 177,983,414 bytes) แต่ยังไม่ได้ดาวน์โหลด/ทดสอบ/แพ็กกับ Vercel. `node-av@7.1.0` (MIT wrapper + native optional packages) เป็นอีกแนวทางแต่ยังไม่ประเมิน/ไม่เปลี่ยน library ที่ผู้ใช้ยืนยัน.
- **ยังไม่ผ่าน PROOF-05 เต็ม:** ยังต้องเลือก build/license (GPLv3 กับ LGPL build/วิธีแพ็กกับ Vercel Linux function/ขนาด/เวลา), ทดสอบไฟล์ iPhone จริง/HEIC ใหญ่สุด 20MB/วิดีโอ ≤100MB ≤10นาที, decoded bounds/คุณภาพ/เวลา 2GB RAM 300s; ยังไม่มี production code/paid plan; **ไม่ resolve 19/20/21.**

## EV-020 — PROOF-04 deletion-ledger filtering แบบ append-only บน Postgres/Neon (partial pass) — 2026-12-23

- **สภาพแวดล้อม:** สร้าง DB ทดสอบชั่วคราวนอก repo ใน project proof (`proof_ledger_*` + `proof_ledger_restore_*`), จำลองตาราง `media`, `entity` (board_object/memory/capsule), `deletion_ledger` (`soft_delete`/`restore`/`purge`/`permanent_delete` + metadata ids only) และ trigger ปฏิเสธ UPDATE/DELETE บน ledger; ลบ DB ทดสอบทิ้งหลังจบ (ตรวจแล้วเหลือเพียง `proof_restore_034927` เดิม).
- **ข้อมูลทดสอบ:** board_object ที่เคย soft delete แล้ว permanent delete, capsule ที่ owner permanent delete หลังลบ Family, memory ปกติ 1 แถว, memory soft delete 1 แถว และ preserved sealed Capsule หลังลบ Family (family_id null, `family_deleted_at` มีค่า, `open_at` อนาคต, `preserved=true`) ที่ไม่มี tombstone; media 222 ถูกอ้างโดย memory ทั้ง live และ soft-deleted.
- **ผล:** `pg_dump` custom **8,008 bytes** (sha256 `de1fe29c...6d`, ใช้ 95.6 วิ รวม cold start) → `pg_restore` ลง DB แยกสำเร็จ (12.6 วิ). ก่อนกรองมี 5 entities / 4 ledger rows; หลังใช้ deletion ledger กรอง `permanent_delete`: เหลือ **3 entities** — board_object และ capsule ที่ลบถาวรหายไป (`0` แถว), preserved sealed Capsule ยังอยู่ (`state=sealed`, openAt ยังอนาคต, preserved=true), shared media ยังมี live ref 1 + soft-deleted ref 1, memory ที่ soft delete ยังเป็น soft-deleted (ไม่ถูกคืนเป็น live), ledger ยังครบ 4 rows; ลอง UPDATE/DELETE ledger ถูก trigger ปฏิเสธ (`ledger is append-only`) และจำนวน row ไม่เปลี่ยน.
- **ยังไม่ผ่าน PROOF-04 เต็ม:** เป็น proof ของแนวคิดตาราง/trigger/ขั้นตอนกรองตอน restore เท่านั้น ไม่ใช่ schema/migration/Prisma หรือ pipeline จริง; ยังไม่มี scheduled backup job, ไม่ได้ทดสอบ key custody/alert, การ purge/cleanup จริง, OQ-08 capsule open/notify และ race ทั้งหมด; ไม่มี code/paid plan ใน repo; **ไม่ resolve 19/20/21.**

## EV-021 — PROOF-02: Next.js production build + Playwright/Chromium + axe บน Windows (partial pass) — 2026-12-23

- **สภาพแวดล้อม:** โฟลเดอร์ proof นอก repo (Next.js 16.5.3, React 19.3.1, TypeScript 6.0.3, Node 24.21.0, Windows); หน้าทดสอบเล็ก `app/page.tsx` + client button + `app/api/health/route.ts`.
- **Next build:** `pnpm exec next build` (Turbopack) exit 0 ใช้เวลา **7,347 ms** — compiled 432 ms, TypeScript check 2.8 วิ, สร้าง 4 หน้าจบใน 277 ms; routes `/` (static), `/api/health` (dynamic), `/_not-found`. **ข้อค้นพบสำหรับ scaffold:** build แรก fail `TS6053` เพราะ TypeScript 6.0.3 ไม่มี `lib.esnext.d.ts`; เปลี่ยน `tsconfig.compilerOptions.lib` เป็น `["dom","dom.iterable","es2022"]` แล้วผ่าน; Next ปรับ `jsx` เป็น `react-jsx` และเพิ่ม `.next/dev/types/**/*.ts` ใน include ให้อัตโนมัติ.
- **Playwright/axe:** ติดตั้ง Chromium ของ Playwright 1.66.1 (`chromium-1260`, Chrome for Testing 161.0.8219.4, ดาวน์โหลด 316.7 MiB + headless shell 138.9 MiB); `next start` พร้อมใน 1,488 ms; เปิดหน้า 390×844 locale th-TH: title/lang/heading ถูกต้อง, ปุ่มเพิ่มจำนวนคลิก 2 ครั้ง counter 0→2 (hydration ทำงาน), `/api/health` = 200 `{ok:true,runtime:"nodejs"}`, axe ตาม WCAG 2.0/2.1/2.2 A/AA = **0 violations, 17 passes, 0 incomplete**, console errors 0; browser run 1,585 ms.
- **ยังไม่ผ่าน PROOF-02 เต็ม:** เป็นหน้า proof เล็ก ไม่ใช่ UI/หน้าจอจริง; ยังไม่ทดสอบ Next build บน Vercel/Linux, license file จริงของทุก dependency, CI/audit ตอน scaffold จริง; ไม่มี production code/paid plan ใน repo; **ไม่ resolve 19/20/21.**

## ยังไม่มีหลักฐานในรอบนี้

- PROOF-01 (Better Auth runtime/no-email/session) — มีเพียง desk check เอกสาร;
- PROOF-03 (บัญชี/console limits + capacity) — ยังไม่สร้าง/เชื่อมบัญชี;
- PROOF-04 (backup/restore) — ยังไม่มี drill;
- PROOF-02 (ติดตั้ง/peer/audit) — มี EV-003 บางส่วน (ติดตั้งในโฟลเดอร์ proof บน Windows สำเร็จหลัง approve builds + override audit; ยังไม่ทดสอบ build/Playwright/Prisma generate/Neon);
- PROOF-05 (media) — มี EV-004 บางส่วน (Sharp decode PNG/JPEG/WebP ได้ แต่ HEIC/HEVC decode ไม่ได้; `heic-convert`/`libheif-js` เป็นแนวทางที่ทดลองผ่านบางส่วน; FFmpeg ยังไม่มี);

- **สถานะรวม:** PROOF-02/05 เริ่มแล้วบางส่วน + PROOF-03 ตรวจบัญชีจริงแล้วบางส่วน (EV-001–EV-006) — ยังไม่ใช่ Phase 0 exit; ไม่ resolve ticket 19/20/21; ไม่มี paid service/secret ใน log นี้; โฟลเดอร์ proof อยู่นอก repo และไม่ได้ commit ไฟล์ที่ติดตั้ง; ติดขั้นตอนสร้าง Neon project ใหม่/R2/Cloudflare scope ที่ต้องให้เจ้าของบัญชีทำใน dashboard.
