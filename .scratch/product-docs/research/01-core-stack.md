# 01 — Research: stack หลัก เวอร์ชัน peer deps และ free-tier baseline

> Review note 2026-12-18: ข้อจำกัด Cron วันละครั้งด้านล่างหมายถึง legacy Cron ไม่ใช่ภาพรวม scheduler ทั้งหมด ปัจจุบันมี Schedules public beta ให้ประเมินแยก ดู [LINE/scheduling research](05-line-cron.md) และ [ops research](06-ops-backup.md) ที่ตรวจเพิ่มแล้ว ยังไม่เลือกบริการหรือรับรอง free-tier fit จาก snapshot นี้

- **วันที่ตรวจ (snapshot):** 2026-12-18
- **สถานะ:** research เท่านั้น — ยังไม่ได้ติดตั้ง/بناء/รันจริงบนเครื่องหรือ Vercel; ทุกเวอร์ชัน/ราคา/โควตาต้อง **ตรวจซ้ำตอน implement**
- **วิธีตรวจ:** npm registry (`registry.npmjs.org/<pkg>/latest`, `dist-tags`, `engines`, `peerDependencies`, `license`) + official docs/pricing pages (nodejs.org, nextjs.org, tailwindcss.com, ui.shadcn.com, base-ui.com, motion.dev, vitest.dev, playwright.dev, vercel.com/docs, neon.com/docs, prisma.io/docs, devblogs.microsoft.com/typescript, reactflow.dev)
- **สัญลักษณ์:** ✅ = ยืนยันจาก official source ที่ระบุ URL | ⚠️ = caveat/ต้องตรวจซ้ำ | ❌ = ตัวเลือกที่เลี่ยงไม่ได้/blocker ที่ 발견

---

## 1. สรุปชุดเวอร์ชันที่เข้ากันได้ (recommended baseline)

ชุดนี้เลือกให้ peer dependencies ตรงกันทุกจุด และทุกตัวรองรับ **Node 26 LTS**:

| ชั้น | แพ็กเกจ | เวอร์ชันที่แนะนำ | License | Peer / ข้อกำหนดสำคัญ | แหล่งอ้างอิง |
|---|---|---|---|---|---|
| Runtime | Node.js | **26.15.1** (Active LTS "Lithium") | MIT | Vercel รองรับ 26.x (default), 24.x, 22.x เฉพาะ major | nodejs.org/dist/index.json; nodejs.org/en/about/previous-releases; vercel.com/docs/functions/runtimes/node-js/node-js-versions |
| Package manager | pnpm (หรือ npm 11.21.3 ที่มากับ Node 26) | **12.29.0** | MIT | Node ≥18; Vercel ตรวจ `pnpm-lock.yaml` แล้วรัน `pnpm install` | registry.npmjs.org/pnpm; vercel.com/docs/functions/runtimes/node-js |
| Framework | `next` | **16.5.3** | MIT | Node ≥20.9; peer `react`/`react-dom` `^18.2 \|\| ^19`; optional peer `@playwright/test ^1.51.1` | registry.npmjs.org/next; nextjs.org/docs/app/guides/upgrading/version-16 |
| UI runtime | `react` + `react-dom` | **19.3.1** | MIT | `react-dom` peer `react ^19.3.1` | registry.npmjs.org/react |
| Types | `@types/react` 19.3.4, `@types/react-dom` 19.3.0, `@types/node` 26.6.12 | ตามที่ระบุ | MIT | `@types/react-dom` peer `@types/react ^19.3.0` | npm registry |
| Language | `typescript` | **6.0.3** (แนะนำ) — หรือ 7.1.2 แบบ side-by-side (§2.1.2) | Apache-2.0 | Next 16 ต้องการ ≥5.1; `eslint-config-next` + `typescript-eslint` ประกาศรองรับ `<6.1.0` | registry.npmjs.org/typescript; nextjs.org/docs/app/api-reference/config/typescript |
| Styling | `tailwindcss` + `@tailwindcss/postcss` + `postcss` | **4.3.5** / **4.3.5** / **8.5.35** | MIT | ติดตั้งผ่าน PostCSS plugin + `@import "tailwindcss"` | registry.npmjs.org; tailwindcss.com/docs/installation/framework-guides/nextjs |
| Components | `shadcn` (CLI, devDep) | **4.24.1** | MIT | Node ≥20.18.1; `init -b base` เป็นค่า default | registry.npmjs.org/shadcn; ui.shadcn.com/docs/cli |
| Headless primitives | `@base-ui/react` | **1.9.0** | MIT | peer `react`/`react-dom`/`@types/react` `^17 \|\| ^18 \|\| ^19`; optional peer `date-fns ^4`, `@date-fns/tz ^1.2` | registry.npmjs.org/@base-ui/react; base-ui.com/react/overview/quick-start |
| Animation | `motion` | **15.0.3** | MIT | peer `react`/`react-dom` `^18 \|\| ^19` (optional); import จาก `motion/react` | registry.npmjs.org/motion; motion.dev/docs/react-upgrade-guide |
| Forms | `react-hook-form` + `@hookform/resolvers` | **7.93.0** / **7.0.22** | MIT | RHF peer `react ^16.8 \|\| ^17 \|\| ^18 \|\| ^19`; resolvers peer `zod ^3.25 \|\| ^4.0`, `react-hook-form ^7.55` | npm registry |
| Validation | `zod` | **4.6.7** | MIT | ไม่มี peer | registry.npmjs.org/zod |
| Server state | `@tanstack/react-query` | **5.108.8** | MIT | peer `react ^18 \|\| ^19`, `@types/react ^18 \|\| ^19` | registry.npmjs.org/@tanstack/react-query |
| Graph/tree canvas | `@xyflow/react` | **13.1.0** | MIT | Node ≥20; peer `react`/`react-dom` ≥18; depend `zustand ^5.0.15` ภายใน | registry.npmjs.org/@xyflow/react; reactflow.dev/learn/troubleshooting/migrate-to-v13 |
| Layout engine | `elkjs` | **0.12.2** | **EPL-2.0 OR GPL-3.0-or-later** | ไม่มี peer; **ห้ามใช้ 0.13.0** (deprecated บน npm) | registry.npmjs.org/elkjs |
| Board canvas | `react-konva` + `konva` | **19.3.2** / **10.14.0** | MIT / MIT | react-konva peer `react ^19.3.0`, `react-dom ^19.3.0`, `konva ^7.2.5 \|\| ^8 \|\| ^9 \|\| ^10`; konva peer canvas ต่าง ๆ เป็น optional (browser ไม่ต้องลง) | npm registry |
| Client state | `zustand` | **5.1.0** | MIT | optional peers ทั้งหมด; `react >=18` | registry.npmjs.org/zustand |
| ORM | `prisma` + `@prisma/client` | **7.10.1** (pin exact) | Apache-2.0 | Node `^20.19 \|\| ^22.12 \|\| >=24`; `@prisma/client` peer `typescript >=5.4.0`; **`prisma` dist-tag `latest` ชี้ไป 8.0.0-rc.45** → ต้องระบุ 7.10.1 | registry.npmjs.org/prisma; prisma.io/docs/llms/orm-v7.txt |
| Neon adapter | `@prisma/adapter-neon` (+ `@neondatabase/serverless` 1.2.2 ติดมาด้วย) | **7.10.1** | Apache-2.0 (adapter) / MIT (serverless) | adapter depend `@neondatabase/serverless >0.6.0 <2` → 1.2.2 ผ่าน | npm registry; prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql |
| ทางเลือก TCP | `@prisma/adapter-pg` + `pg` (+ `@vercel/functions`) | 7.10.1 / 8.23.1 / 4.0.4 | Apache-2.0 / MIT / Apache-2.0 | ใช้ได้เฉพาะ Node runtime (ไม่รองรับ Edge) | npm registry; neon.com/docs/guides/vercel-connection-methods |
| Config tooling | `dotenv` (18.0.10), `tsx` (4.23.16) | ตามที่ระบุ | BSD-2-Clause / MIT | `prisma.config.ts` อ่าน env ผ่าน dotenv | npm registry; neon.com/docs/guides/prisma |
| Unit/integration test | `vitest` + `vite` + `@vitejs/plugin-react` | **5.1.2** / **8.4.4** / **6.3.1** | MIT | Vitest: Vite ≥6.4 (peer `vite` non-optional), Node `^22.12 \|\| ^24 \|\| >=26`; plugin-react 6.3.1 peer `vite ^8.0.0` | registry.npmjs.org/vitest; vitest.dev/guide |
| Test DOM | `jsdom` | **31.3.0** | MIT | Node `^22.22.2 \|\| ^24.15.0 \|\| >=26`; peer `@napi-rs/canvas` optional | npm registry |
| Test utils | `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.15, `@testing-library/jest-dom` 8.0.0, `@vitest/coverage-v8` 5.1.2 | ตามที่ระบุ | MIT | RTL peer `react ^18 \|\| ^19`, `@testing-library/dom ^10`; jest-dom peer `vitest >=5 <6`, Node ≥22 | npm registry |
| E2E | `@playwright/test` | **1.66.1** | Apache-2.0 | Node ≥20; docs ระบุ Node latest 22.x/24.x/26.x | registry.npmjs.org/@playwright/test; playwright.dev/docs/intro |
| Accessibility test | `@axe-core/playwright` (+ `axe-core` 4.14.1) | **4.14.1** | **MPL-2.0** | Node ≥22.12; peer `playwright-core >=1.0.0` → เข้ากับ Playwright 1.66.1 | registry.npmjs.org/@axe-core/playwright |
| Lint | `eslint` + `eslint-config-next` | **10.17.0** / **16.5.3** | MIT | Next docs: รองรับ ESLint 9 และ 10; peer `typescript >=4.8.4 <6.1.0`; plugin บางตัวใน config ยังไม่ประกาศรองรับ ESLint 10 (§3) | registry.npmjs.org; nextjs.org/docs/app/api-reference/config/eslint |

> **หมายเหตุ license:** ทุกตัวเป็น permissive (MIT/Apache-2.0/BSD/ISC) ยกเว้น 2 ตัว: **`elkjs`** (`EPL-2.0 OR GPL-3.0-or-later`) และ **`axe-core` / `@axe-core/playwright`** (`MPL-2.0`) — ทั้งสองเป็น weak/file-level copyleft; ใช้งานแบบไม่แก้ไฟล์ไลบรารีและเป็น dependency/devDependency ปกติ แต่ควรให้เจ้าของผลิตภัณฑ์/ที่ปรึกษากฎหมายยืนยันก่อนใช้งานจริง (โดยเฉพาะ elkjs ที่เป็น runtime dependency ของ client bundle)

---

## 2. รายละเอียดและข้อจำกัด

### 2.1 Runtime / tooling

#### 2.1.1 Node.js LTS + Vercel
- ✅ ตาราง release nodejs.org (ตรวจ 2026-12-18): **v26 "Lithium" = LTS** (เริ่ม 2026-05-05, ล่าสุด 26.15.1 วันที่ 2026-12-17), v24 "Krypton" = LTS (24.24.0), v22 "Jod" = LTS (22.24.0); v20 EOL แล้ว (มี.ค. 2026); v27 ยัง Alpha
- ✅ Vercel: "Current available versions: **26.x (default), 24.x, 22.x** — only major versions are available; minor/patch ถูก roll out อัตโนมัติ"
- ✅ Node 26 ผ่าน `engines` ของทุกแพ็กเกจในชุดนี้ (Next ≥20.9; Prisma `^20.19 || ^22.12 || >=24`; Vitest `^22.12 || ^24 || >=26`; jsdom `^22.22.2 || ^24.15 || >=26`; ESLint `^20.19 || ^22.13 || >=24`; Playwright Node 22.x/24.x/26.x)
- ⚠️ `@types/node` 26.x เป็นชุดที่ตรงกับ runtime; ถ้าทีมเลือก Node 24 ให้เปลี่ยน `@types/node` เป็น 24.x และตั้ง Node version ที่ Vercel project settings ให้ตรงกัน

#### 2.1.2 Next.js 16.5.3 + React 19.3.1 + TypeScript
- ✅ Next 16.5.3: minimum Node **20.9.0**, minimum TS **5.1.0**; browsers Chrome/Edge/Firefox 111+, Safari 16.4+
- ✅ Next 16 เปลี่ยนสิ่งสำคัญ (จาก upgrade guide):
  - **Turbopack เป็น default** ทั้ง `next dev` และ `next build`; ถ้ามี custom `webpack` config ใน `next.config` การ `next build` จะ fail (ต้องย้ายไป `turbopack` หรือใช้ `--webpack`)
  - **`middleware` → `proxy`** (`proxy.ts`); **runtime ของ `proxy` เป็น `nodejs` เท่านั้น** ไม่รองรับ `edge`
  - **`next lint` ถูกถอด** → ใช้ ESLint CLI + flat config (`eslint.config.mjs`) กับ `eslint-config-next/core-web-vitals`
  - React 19.2+ features; `params`/`cookies()`/`headers()` เป็น async (มีมาตั้งแต่ 15)
  - `cacheComponents` (PPR) เป็น opt-in — ยังไม่เปิดใน baseline
- ✅ React: `react`/`react-dom` **19.3.1** เข้ากับ peer ของ Next 16.5.3 และเข้ากับทุกไลบรารีในชุด (ดู peer ในตาราง §1)
- ⚠️ **TypeScript 7.x (native Go compiler) ไม่เข้ากับ tooling ที่ยังต้องใช้ JS compiler API**:
  - `typescript` `latest` = **7.1.2** (2026-12-17); TS 7.0 GA 2026-07-08 เป็น native port และ **7.0 ไม่มี JS compiler API**
  - `typescript-eslint` 8.76.0 (2026-12-14) ยังประกาศ peer `typescript >=4.8.4 <6.1.0`; `eslint-config-next` 16.5.3 ก็ประกาศ `<6.1.0`; ถ้าติดตั้ง `typescript@7` ตรง ๆ เป็นชื่อ `typescript` → eslint config โหลดไม่ผ่าน
  - Next ESLint docs มีหัวข้อ **"With TypeScript 7"** แนะนำ alias แบบ side-by-side: `"@typescript/native": "npm:typescript@^7.0.2"` และ `"typescript": "npm:@typescript/typescript6@6.0.2"` (แพ็กเกจ `@typescript/typescript6` latest 6.0.2, มี bin `tsc6`)
  - Next 16.3+ รองรับ TS 7 ตอน `next build` โดยรัน project-local `tsc` CLI (`experimental.useTypeScriptCli` default เปิด); ถ้า alias ข้างต้น `typescript` = TS 6 → `next build` จะ type-check ด้วย TS 6
  - **สรุป:** baseline เลือก **TypeScript 6.0.3** (stable 6.x ล่าสุด) เป็น `typescript` ตัวเดียว → ใช้ strict mode ได้ ไม่มี peer conflict; ถ้าต้องการ TS 7 ให้ทำ side-by-side ตาม docs และตรวจซ้ำตอน implement (typescript-eslint tracking issue #10940 ยังเปิด)
- ⚠️ `@types/react` 19.3.4 / `@types/react-dom` 19.3.0 ต้องคู่กับ React 19.3.x

#### 2.1.3 Package manager
- pnpm 12.29.0 (MIT, Node ≥18; published 2026-12-10) หรือ npm 11.21.3 ที่มากับ Node 26
- ✅ Vercel ตรวจ lockfile: `pnpm-lock.yaml` → `pnpm install`; `package-lock.json` → `npm install`; เลือกเวอร์ชันผ่าน `packageManager`/corepack
- แนะนำ: ใส่ `"packageManager": "pnpm@12.29.0"` และ commit lockfile เดียว

### 2.2 UI stack

- ✅ **Tailwind CSS 4.3.5**: ติดตั้ง `tailwindcss @tailwindcss/postcss postcss`; สร้าง `postcss.config.mjs` ด้วย plugin `@tailwindcss/postcss`; ใน `globals.css` ใช้ `@import "tailwindcss";` (แนวทาง CSS-first ของ v4)
- ✅ **shadcn/ui + Base UI (มีการเปลี่ยนชื่อแพ็กเกจ — สำคัญ):**
  - Changelog 2026-07: **Base UI เป็น default ของ shadcn/ui** ตั้งแต่ ก.ค. 2026; Radix ยังรองรับเต็มที่ (`shadcn init -b base|radix|aria`)
  - CLI `shadcn` 4.24.1 (MIT; Node ≥20.18.1) — template มี `next`; component ถูก copy เข้า repo (ไม่ใช่ runtime dep ของ shadcn)
  - แพ็กเกจ Base UI ที่ถูกต้องคือ **`@base-ui/react` 1.9.0** (MIT, stable; published 2026-10-09); quick start: `pnpm add @base-ui/react`, import แบบ subpath เช่น `@base-ui/react/popover`
  - ❌ **`@base-ui-components/react` (1.0.0-rc.0, ต.ค. 2025) ถูก deprecate แล้ว** — npm deprecated message: "Package was renamed to @base-ui/react" → **ห้ามใช้ชื่อเก่า**
  - Base UI quick start แนะนำ `isolation: isolate` ที่ root container และ `body { position: relative }` (สำหรับ iOS 26+ Safari popups)
  - Base UI 1.9.0 peer: react/react-dom `^17 || ^18 || ^19` (React 19.3.1 ผ่าน), optional `date-fns ^4` + `@date-fns/tz ^1.2`
- ✅ **Motion 15.0.3** (`motion`, import จาก `motion/react`): peer react/react-dom `^18 || ^19` (optional)
  - ⚠️ v15 breaking/behavior changes (จาก upgrade guide): SVG values ถูกเขียนเป็น style (ไม่ใช่ attribute) เมื่อ browser รองรับ; `pathSpacing` default เปลี่ยนเป็น `1 - pathLength`; layout/drag โหลดตามต้องการ → ในเทสต์ต้อง `await preloadFeatures()` (หรือใช้ `motion/react-sync`); `AnimatePresence` ใส่ `inert` ให้ child ระหว่าง exit — มีผลกับ Playwright locator/click และ a11y
  - ใช้ `useReducedMotion` เพื่อทำตามข้อกำหนด reduced motion ของผลิตภัณฑ์
- ✅ **Forms/validation:** RHF 7.93.0 + `@hookform/resolvers` 7.0.22 + Zod 4.6.7 เข้ากัน (resolvers รองรับ zod ^3.25 || ^4.0)
- ✅ **TanStack Query 5.108.8:** peer React 18/19; ใช้เป็น client cache สำหรับ server state
- ✅ **zustand 5.1.0:** optional peers; ใช้กับ local UI state (ไม่ควรผูก store เดียวกับ internal store ของ React Flow — React Flow 13 ใช้ store เฉพาะของตัวเอง)
- ✅ **@xyflow/react 13.1.0** — เป็น **major ใหม่ (13.0.0 2026-11-16) มี breaking changes จาก v12** (เอกสาร/ตัวอย่างออนไลน์จำนวนมากยังเป็น v12):
  - `onNodesChange`/`onEdgesChange` รับ `NodeChangeset`/`EdgeChangeset` (ไม่ใช่ array) → เรียก `changes.applyTo(nodes)`; `applyNodeChanges`/`applyEdgeChanges` ถูกถอด
  - `useStore` ถูกแทนด้วย `useNodesStore`, `useEdgesStore`, `useViewportStore`, `useOptionsStore`, `useConnectionStore`, `useSelectionStore` (+ `useShallow`); type `Handle` → `HandleBounds`; `useHandleConnections` ถอด
  - `onConnectEnd`/`onReconnectEnd` คืน `to` เป็น flow coordinates; `nodeClickDistance` ถอด, `paneClickDistance` → `paneDragThreshold`
  - `fitViewOptions.padding` default 5% และค่าตัวเลขมีหน่วย px; styles อยู่ใน `@layer xyflow`; auto color mode; ไม่มี UMD (ESM)
  - React ≥18, Node ≥20; depend `zustand ^5.0.15`, `@xyflow/system 1.0.2`, `react-compiler-runtime`
- ⚠️ **elkjs 0.12.2:** license `EPL-2.0 OR GPL-3.0-or-later`; **0.13.0 ถูก deprecate บน npm** (published 2026-10-28) → pin `0.12.2`; ไม่มี TypeScript types ในตัว (ต้องตรวจวิธี import/worker และ `elk.bundled.js` ตอน implement — ยังไม่ได้ทดสอบ)
- ✅ **react-konva 19.3.2 + konva 10.14.0:** peer react-konva ต้องใช้ `react ^19.3.0` → React 19.3.1 ผ่าน; konva 10.14.0 อยู่ในช่วง `^10.0.0` ที่ react-konva รองรับ; konva peer `canvas`/`skia-canvas`/`@napi-rs/canvas` เป็น optional (ใช้เฉพาะ SSR/node canvas — ฝั่ง browser ไม่ต้องติดตั้ง) ⚠️ ถ้าจะ render Konva ฝั่ง server ต้องตรวจเพิ่ม

### 2.3 Data / server (Prisma + Neon + Vercel)

#### 2.3.1 Prisma 7.10.1 — ระวัง dist-tag `latest`
- ❌ บน npm ณ 2026-12-18: `prisma` **`latest` = 8.0.0-rc.45** (published 2026-12-17), `prev` = 7.10.1; `@prisma/client` `latest` = 7.10.1
- ✅ Prisma docs (llms/orm-v7.txt): "Prisma ORM 7 remains fully supported; install the CLI as `prisma@prev` and the client as `@prisma/client@7`"
- → **pin `prisma@7.10.1` และ `@prisma/client@7.10.1` (exact/`~7.10.1`)** อย่าใช้ `pnpm add -D prisma` ลอย ๆ; Prisma 8 เป็น RC ยังไม่ควรใช้ producción
- ✅ Prisma 7 เปลี่ยนวิธีตั้งโปรเจกต์ (จาก Prisma/Neon docs v7):
  - `generator client { provider = "prisma-client"; output = "...required..." }` — **`output` บังคับ**; import `PrismaClient` จากไฟล์ที่ generate (ไม่ใช่จาก `@prisma/client`)
  - datasource block ไม่มี `url` ใน schema → ตั้งใน **`prisma.config.ts`** (`defineConfig({ schema, datasource: { url: env("DIRECT_URL") } })`; ต้อง `import "dotenv/config"`)
  - **ต้องใช้ driver adapter** (`@prisma/adapter-neon` หรือ `@prisma/adapter-pg`) ส่งเข้า `new PrismaClient({ adapter })`
  - Neon guide ระบุว่า Prisma 7.10 `prisma migrate dev` **ไม่ generate client ให้** → รัน `prisma generate` หลังแก้ schema ทุกครั้ง
  - `prisma init` ของ v7 เขียน placeholder `.env` เป็น local DB และอาจสร้าง `prisma7.config.ts`; Neon แนะนำให้ข้าม `prisma init` และตั้งไฟล์เอง; ถ้ามีทั้งสอง config CLI จะโหลด `prisma7.config.ts`
  - `@prisma/client` peer `typescript >=5.4.0` (TS 6.0.3 ผ่าน; ยังไม่ทดสอบกับ TS 7)
- ✅ **สอง connection string ของ Neon** (Neon Prisma guide, updated 2026-11-23):
  - `DATABASE_URL` = pooled (`-pooler` host, PgBouncer transaction mode) → ใช้ตอน runtime ผ่าน adapter
  - `DATABASE_URL_UNPOOLED` = direct → ใช้กับ Prisma CLI/migrations (`prisma.config.ts`) เพราะ PgBouncer transaction mode ไม่รองรับ session ที่ CLI ต้องใช้
  - อาการที่พบบ่อย: `Cannot resolve environment variable: DATABASE_URL_UNPOOLED`, `P1002` advisory lock ค้างถ้ารัน migration ผ่าน pooled connection → ใช้ unpooled
  - `src/db.ts` ตัวอย่างจาก Neon: `new PrismaNeon({ connectionString: process.env.DATABASE_URL! })` (อาจตั้ง `connectionTimeoutMillis`; URL param `connect_timeout` ไม่มีผลกับ adapter)

#### 2.3.2 เลือก driver adapter บน Vercel (2 ทางที่ตรวจแล้ว)
| ทาง | แพ็กเกจ | Protocol | Runtime | ข้อดี/ข้อควรรู้ | แหล่งอ้างอิง |
|---|---|---|---|---|---|
| A (แนะนำสำหรับ baseline) | `@prisma/adapter-neon` + `@neondatabase/serverless` 1.2.2 | HTTP/WebSocket | Node และ Edge | เป็น official Neon Prisma guide; cold start ดี; ใช้ได้แม้ภายหลังมี Edge route | neon.com/docs/guides/prisma; prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql |
| B | `@prisma/adapter-pg` + `pg` 8.23.1 (+ `attachDatabasePool` จาก `@vercel/functions` 4.0.4) | TCP + pool | **Node เท่านั้น** (pg ไม่รองรับ Vercel Edge) | Neon ระบุว่าบน Vercel Fluid compute แนะนำ TCP pooling เพราะ instance ยัง warm และ reuse connection ได้; ต้องปิด idle connections ก่อน function ถูก suspend | neon.com/docs/guides/vercel-connection-methods (updated 2026-11-18) |

- ⚠️ ทั้งสองทางเป็น "official recommendation" คนละบริบท (Prisma/Neon integration guide ใช้ adapter-neon; Neon Vercel connection guide แนะนำ TCP+pool บน Fluid) — **ตัดสินใจตอน implement โดย benchmark latency จริง**; baseline เอกสารใช้ A เพราะเข้ากับ requirement "Edge-compatible ถ้าจำเป็น" และเป็น line เดียวกับ Prisma/Neon guide; ถ้าพบว่า latency TCP ดีกว่าจริงบน Fluid ให้สลับเป็น B ได้โดยไม่กระทบ schema
- ❌ `@neondatabase/serverless` **ไม่ใช่** driver ที่ Prisma ใช้ตรง ๆ — ต้องผ่าน `@prisma/adapter-neon` (adapter depend ไว้แล้ว `>0.6.0 <2` → 1.2.2)
- ⚠️ Vercel build: Prisma docs แนะนำ `"postinstall": "prisma generate"`; ถ้าเจอ `prisma: command not found` ให้ย้าย `prisma` ออกจาก devDependencies หรือให้ dependency resolution ถูกต้อง; migration ควรทำใน CI/CD (`prisma migrate deploy`) ด้วย direct/unpooled URL ไม่ใช่ผูกกับ Vercel build command (ป้องกัน schema นำหน้า code เมื่อ build fail); preview deployment ควรมี DB/branch แยก (Neon branching 10 branches/project บน Free)

#### 2.3.3 ข้อจำกัด Vercel runtime ที่กระทบ Prisma (official docs)
- ✅ **Node.js runtime เป็น default และแนะนำ** (`vercel.com/docs/functions/runtimes/node-js`); Fluid compute เปิด default สำหรับ project ใหม่
- ✅ Max duration: **Hobby 300 วินาที (default = max)**; Pro/Ent 300 default, 800 max, 1800 beta
- ✅ Memory/CPU: **Hobby 2 GB / 1 vCPU** (default = max); Pro/Ent 4 GB/2 vCPU
- ✅ Request/response body: **4.5 MB** default (response เกินไม่ได้ยกเว้น streamed; request 20 MiB เป็น public beta และต้อง Pro + memory 4GB + `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`) → ไฟล์สื่อต้อง upload ตรงไป R2 ด้วย presigned URL ไม่ผ่าน function
- ✅ Bundle size (uncompressed) **250 MB** (large functions beta 5 GB); file descriptors **1,024 shared**; single region โดย default (`iad1`) — Hobby เลือกได้ region เดียว
- ✅ Edge runtime: ต้องเริ่มส่ง response ภายใน 25 วินาที, stream ต่อได้ถึง 300 วินาที; `pg` ไม่รองรับ Edge; Next 16 `proxy.ts` เป็น Node.js runtime เท่านั้น
- ✅ Prisma บน Edge ต้องใช้ edge-compatible driver (`@neondatabase/serverless` ผ่าน `@prisma/adapter-neon`) และ Next docs ยังเตือนว่า `experimental.useTypeScriptCli` เป็น experimental
- **คำแนะนำ baseline:** ใช้ **Node.js runtime** กับทุก route handler/server action/`proxy.ts`; ไม่ใช้ Edge runtime ใน v1; ตั้ง `export const maxDuration` เฉพาะ route ที่จำเป็นและไม่เกิน 300s บน Hobby

### 2.4 Testing / QA

- ✅ **Vitest 5.1.2** (MIT): ต้องมี **Vite ≥ 6.4.0** และ **Node ≥ 22.12**; peer `vite ^6.4 || ^7 || ^8` เป็น **non-optional** → ต้องลง `vite` เอง (แนะนำ **vite 8.4.4** + `@vitejs/plugin-react` **6.3.1** ซึ่ง peer `vite ^8.0.0`); engines `^22.12 || ^24 || >=26`
- ✅ DOM env: `jsdom` 31.3.0 (MIT; Node `^22.22.2 || ^24.15.0 || >=26` — Node 26.15.1 ผ่าน) หรือ happy-dom; `@testing-library/react` 16.3.3 + `@testing-library/dom` 10.4.2 + `user-event` 14.6.15 + `jest-dom` 8.0.0 (peer vitest `>=5 <6`); coverage `@vitest/coverage-v8` 5.1.2
- ⚠️ Node engine ของ jsdom เข้มกว่า Vitest (ต้อง ≥22.22.2 / ≥24.15 / ≥26) → ถ้าเครื่อง dev ใช้ Node 22/24 ต้องอัป patch ให้ถึง; Node 26.15.1 ผ่าน
- ✅ **Playwright 1.66.1** (`@playwright/test`, Apache-2.0): npm engines Node ≥20; หน้า system requirements ระบุ **Node latest 22.x, 24.x หรือ 26.x**, Windows 11+/Server 2019+/WSL, macOS 14+, Debian 12/13, Ubuntu 22.04/24.04/26.04 → ⚠️ **Windows 10 ไม่อยู่ในรายการ** (ถ้ามีเครื่อง dev เป็น Win10 ต้องใช้ WSL/Linux container)
- ✅ **Accessibility:**
  - **ESLint:** `eslint-config-next` 16.5.3 ดึง `eslint-plugin-jsx-a11y ^6.10.0` (resolve เป็น **6.10.2**, published 2024-10-26) มาเป็น dependency โดยปริยาย — เป็น static a11y lint
  - **E2E:** `@axe-core/playwright` **4.14.1** (MPL-2.0; Node ≥22.12; peer `playwright-core >=1.0.0`) + `axe-core` 4.14.1 (MPL-2.0) → ใช้ร่วมกับ Playwright 1.66.1 ได้; ตรวจ WCAG 2.2 AA แบบ automated ได้บางส่วน ยังต้องมี manual keyboard/screen-reader checklist
  - **Component-level:** ⚠️ `vitest-axe` ล่าสุดคือ **0.1.0 (published 2022-10-21)** peer แค่ `vitest >=0.16.0` — **ยังไม่ยืนยันว่าใช้กับ Vitest 5 / React 19 ได้** (ต้องตรวจซ้ำตอน implement); ทางเลือก: `jest-axe` 11.0.0 (ยังไม่ยืนยันกับ Vitest 5), เรียก `axe-core` ตรง ๆ ในเทสต์ (ข้อจำกัด: jsdom ไม่มี layout จริง ทำให้ axe ตรวจบาง rule ไม่ได้), `@axe-core/react` 4.14.1 (dev console), หรือพึ่ง `@axe-core/playwright` ใน E2E เป็นหลัก

### 2.5 Free-tier limits (official, ตรวจ 2026-12-18 — ราคา/โควตาเปลี่ยนได้)

#### Vercel Hobby (vercel.com/docs/plans/hobby last_updated 2026-11-12; /docs/limits 2026-12-10; /docs/functions/limitations 2026-12-11; /docs/cron-jobs/usage-and-pricing)
| รายการ | Hobby (รวม/เดือน) | ผลต่อการออกแบบ Our Roots |
|---|---|---|
| Projects | 200 | พอ |
| Deployments | **100/วัน** (rate limit 100/ชม., 60/5 นาที) | ระวัง CI ที่ deploy ถี่ |
| Concurrent builds | **1** | build คิวทีละตัว |
| Build time | สูงสุด **45 นาที/deployment**; build machine 2 vCPU / 8 GB / disk 64 GB (per docs/plans/hobby) | Next build + prisma generate ต้องเบา |
| Functions — max duration | **300s** (default = max) | export/zip ขนาดใหญ่ต้องทำแบบ async/chunk หรือใช้ background job; ไม่มี worker ยาว |
| Functions — memory/CPU | 2 GB / 1 vCPU | Prisma + sharp/zip ต้องระวัง RAM |
| Function Invocations | 1,000,000/เดือน | พอสำหรับตระกูล ~300–1,000 คน |
| Active CPU | **4 CPU-hrs/เดือน** | งาน compute หนัก (image/video/zip) ต้องย้ายไป client/R2 |
| Provisioned Memory | 360 GB-hrs/เดือน | เช่น 2GB × 180 ชม. |
| Fast Data Transfer | **100 GB/เดือน** | ห้าม proxy ไฟล์สื่อผ่าน Vercel |
| Fast Origin Transfer | 10 GB/เดือน | |
| CDN Requests | 1,000,000/เดือน | |
| Image Transformations | 5,000/เดือน (cache reads 300K, writes 100K) | `next/image` optimization มีเพดาน → ควรใช้ R2 + ขนาดย่อที่เตรียมไว้ |
| Web Analytics / Speed Insights | 50,000 events/เดือน / 10,000 events 30 วัน | |
| Cron Jobs | สูงสุด 100/project แต่ **รันได้วันละครั้งเท่านั้น**, precision ±59 นาที | On This Day / แจ้งเตือน LINE ต้องรวมเป็น **daily cron เดียว** |
| Env vars | 1,000 ตัว/env/project; ขนาดรวม **64 KB** | |
| Runtime logs | เก็บ **1 ชั่วโมง** | observability ภายนอก/DB audit สำคัญ |
| Request/Response body | **4.5 MB** | อัปโหลดสื่อตรงไป R2 |
| Static file upload (CLI) | 100 MB | |
| เกินโควตา | **Hobby ถูก pause** (ส่วนใหญ่รอ 30 วัน) | ต้องมี budget guard และ plan B |
| Git repo | ❌ **Hobby project เชื่อม repo ที่เป็นของ Git organization ไม่ได้** — ต้องใช้ repo บัญชี personal หรืออัปเกรด Pro | **มีผลตอนตั้ง CI/CD** ถ้า repo อยู่ใต้ org |
| Domains | 50/project | |

#### Neon Free (neon.com/docs/introduction/plans last_updated 2026-12-16; neon.com/pricing.md 2026-12-14)
| รายการ | Free | ผลต่อการออกแบบ |
|---|---|---|
| Projects | 100 | |
| Branches | 10/project | พอสำหรับ dev/preview (ต้องตรวจ cleanup) |
| Compute | **100 CU-hours/project/เดือน** | ที่ 0.25 CU ≈ 400 ชม. หรือที่ 2 CU ≈ 50 ชม.; ตั้ง autoscale ต่ำ/ปิด compute ตอน idle |
| Autoscaling | สูงสุด **2 CU (8 GB RAM)** | target ตระกูล ~300–1,000 คนควรพอ ถ้า query ดี |
| Scale to zero | **หลัง idle 5 นาที (ปิดไม่ได้บน Free)** | request แรกหลัง idle ช้า (cold start) → UX/loading state; cron/health check ควรคำนึง |
| Storage (Postgres) | **1 GB/project**, รวมทั้งบัญชี **20 GB** | เก็บเฉพาะ metadata/ข้อความ; **ห้ามเก็บ binary สื่อใน DB** → R2 (ticket 04) |
| Public network transfer (egress) | **5 GB/project/เดือน** (รวม Postgres + Object Storage + Functions) | เกิน → **compute ถูก suspend + HTTP 402** จนถึงรอบบิลถัดไป; ระวัง query ที่ดึงข้อมูลใหญ่/export ผ่าน DB |
| Monitoring retention | 1 วัน | |
| History window / Instant restore | 6 ชม. (≤1 GB changes), no charge | |
| Snapshot | 1 manual snapshot | backup plan ต้องมี export เพิ่ม (ticket 06) |
| Neon Auth | 60k MAU/project | (auth เป็นเรื่อง ticket 02) |
| Object Storage / Functions | 5 GB/project / 10 active, 400 waiting capacity-hours, 1M invocations | ไม่ใช้ใน baseline (ใช้ R2/Vercel) |
| Read replicas | 3/project | |
| SLA / Private network | ไม่มี | |
| ลักษณะ plan | ฟรีถาวร ไม่ต้องใช้บัตร | |

**ข้อสรุป design จาก free tier:** (1) สื่อทุกชนิดไป R2 แบบ presigned direct upload/download ห้ามผ่าน Vercel function หรือเก็บใน Postgres; (2) จำกัด payload function ≤4.5 MB และ response ใช้ streaming ถ้าจำเป็น; (3) cron บน Hobby = วันละครั้ง → งาน On This Day/LINE รวมเป็น daily job; (4) ระวัง Neon egress 5 GB และ 1 GB storage — pagination + `select` เฉพาะ field + ไม่ส่ง blob/base64; (5) Hobby ใช้ Git org repo ไม่ได้และถูก pause เมื่อเกินโควตา → ต้องตัดสินใจเรื่อง repo/Pro ก่อน go-live

---

## 3. Blockers / risks ที่พบ (verified)

1. ❌ **`prisma` npm `latest` = 8.0.0-rc.45** — ถ้าไม่ pin จะได้ RC; ต้องใช้ `prisma@7.10.1` + `@prisma/client@7.10.1` (+ adapter 7.10.1)
2. ❌ **`@base-ui-components/react` ถูก rename/deprecate** → ใช้ `@base-ui/react` 1.9.0 (shadcn default = Base UI ตั้งแต่ ก.ค. 2026); ชื่อเก่าเป็น RC 1.0.0-rc.0
3. ⚠️ **TypeScript 7.1.2 (latest) ไม่รองรับโดย typescript-eslint 8.76.0 / eslint-config-next 16.5.3 ที่ยังต้องใช้ compiler API** → ใช้ TS 6.0.3 หรือ side-by-side alias (Next docs) — ตรวจ typescript-eslint #10940 ตอน implement
4. ⚠️ **ESLint 10.17.0 + eslint-config-next 16.5.3:** Next docs ระบุรองรับ ESLint 9 และ 10 แต่ plugin ภายใน (`eslint-plugin-react` 7.37.5, `eslint-plugin-jsx-a11y` 6.10.2, `eslint-plugin-import` 2.32.0) ยังประกาศ peer `eslint` สูงสุด `^9` → pnpm จะขึ้น peer warnings (หรือ fail ถ้าเปิด strict-peer-deps); ทางเลือก ESLint **9.39.5** (`maintenance` tag) เพื่อ zero warnings
5. ⚠️ **elkjs license `EPL-2.0 OR GPL-3.0-or-later`** และ **0.13.0 ถูก deprecate** → pin 0.12.2 + legal review
6. ⚠️ **`@xyflow/react` 13 เป็น major ใหม่ (breaking)** — โค้ด/ตัวอย่างที่อิง v12 (`useStore`, `applyNodeChanges`, array changes) ใช้ไม่ได้
7. ⚠️ **`react-konva` 19.3.2 บังคับ peer `react ^19.3.0`** → ต้องคุม React ≥19.3.0 (baseline 19.3.1 ผ่าน)
8. ⚠️ **Next 16:** Turbopack default (webpack config ทำให้ build fail), `middleware`→`proxy` (Node runtime เท่านั้น), `next lint` ถูกถอด → ต้องเขียน `eslint.config.mjs`
9. ⚠️ **Vitest 5 peer `vite` เป็น non-optional** และ `@vitejs/plugin-react` 6.x ต้องใช้ Vite 8 → ต้องลง `vite@8.4.4` เอง
10. ⚠️ **`vitest-axe` 0.1.0 (2022) ยังไม่ยืนยันกับ Vitest 5/React 19**; `@axe-core/playwright` 4.14.1 ใช้ได้ (MPL-2.0)
11. ⚠️ **Playwright ไม่อยู่ในรายการรองรับ Windows 10** (Windows 11+)
12. ⚠️ **Vercel Hobby:** เชื่อม Git org repo ไม่ได้, cron วันละครั้ง, body 4.5 MB, function 300s, CPU 4 ชม./เดือน, ถูก pause เมื่อเกิน; **Neon Free:** egress 5 GB/project (เกิน → 402/suspend), storage 1 GB, compute 100 CU-h, scale-to-zero 5 นาที

---

## 4. ทางเลือกถ้าติด blocker

- **TypeScript:** (A) `typescript@6.0.3` ตัวเดียว — แนะนำ; (B) `typescript@7.1.2` แบบ side-by-side: `"@typescript/native": "npm:typescript@^7.0.2"` + `"typescript": "npm:@typescript/typescript6@6.0.2"` (ตาม Next docs) แล้วตรวจ `eslint`/`next build` อีกครั้ง
- **ESLint:** ESLint 10.17.0 (ยอมรับ peer warnings, Next รองรับ) หรือ pin ESLint 9.39.5 (`maintenance`) เพื่อเลี่ยง warning; ถ้าต้องการเลี่ยง JS lint stack ทั้งหมดดู Biome 2.6.11 (ยังไม่ตรวจความเข้ากับ `eslint-config-next` — ไม่แนะนำเป็น baseline)
- **Prisma CLI:** ใช้ `prisma@7.10.1` เท่านั้น; เมื่อ Prisma 8 GA ค่อยประเมิน upgrade (RC ปัจจุบัน 8.0.0-rc.45)
- **DB transport:** adapter-neon (HTTP/WS, ใช้ได้ทั้ง Node/Edge) ↔ adapter-pg + `attachDatabasePool` (TCP, Node only, Neon แนะนำบน Fluid) — สลับได้โดยไม่แก้ schema
- **a11y component test:** ถ้า `vitest-axe` ใช้ไม่ได้ → ใช้ `@axe-core/playwright` ใน E2E + `jest-axe` (ตรวจกับ Vitest 5) หรือเรียก `axe-core` ตรง ๆ
- **ถ้าเกิน Hobby/Free:** Vercel Pro (เพิ่ม duration 800s, concurrency, cron ทุกนาที, org repo ได้), Neon Launch (unlimited storage, egress 500 GB/project, ปิด scale-to-zero ได้) — ราคาต้องตรวจ ณ วันอัปเกรด

---

## 5. Caveats / ต้องตรวจซ้ำตอน implement (must re-check)

- ทุกเวอร์ชันเป็น snapshot 2026-12-18 จาก npm dist-tags; **ให้ pin version ใน lockfile** และรัน `pnpm install` จริงแล้วดู peer warnings
- まだไม่ได้ทดสอบ `pnpm install`, `next build`, `prisma generate/migrate`, `vitest`, `playwright` บนเครื่องจริง — research นี้ยืนยันจาก registry/docs เท่านั้น
- TS 7.1/7.2 + typescript-eslint (#10940) + Prisma `@prisma/client` peer `typescript >=5.4` (ไม่ระบุ upper bound แต่ยังไม่ทดสอบกับ TS 7) — ตรวจเมื่อจะใช้ TS 7
- Prisma 8 GA / การเปลี่ยน `prisma.config.ts`, adapter API, `prisma generate` behavior ใน 7.11+
- Base UI / shadcn CLI ออกรวมเร็ว (Base UI 1.9.0 ต.ค. 2026; shadcn 4.24.1 ธ.ค. 2026) — ตรวจ `shadcn init` ว่าใช้ base เป็น default และ component ที่ต้องการรองรับ Base UI แล้ว
- Vercel: ตัวเลข Hobby (โดยเฉพาะ 4 CPU-hrs, 360 GB-hrs, cron วันละครั้ง, การเชื่อม Git org repo, 20 MiB request body beta) และ Neon Free (100 CU-hrs, 5 GB egress, scale-to-zero) เปลี่ยนได้ตามนโยบายผู้ให้บริการ — ตรวจซ้ำก่อนออกแบบ ops/go-live (ticket 20)
- Price/โควตาของ Vercel Pro / Neon Launch ยังไม่ได้เก็บรายละเอียดในรอบนี้ (นอกขอบเขต free-tier baseline)
- License ของ `elkjs` (EPL-2.0) และ `axe-core`/`@axe-core/playwright` (MPL-2.0) ต้องให้เจ้าของผลิตภัณฑ์/legal ยืนยัน
- `next/image` optimizer quota (5,000 transformations/เดือน) — ยังไม่ได้ประเมินจำนวนรูปจริงต่อเดือน
- Windows 10 ไม่ถูกระบุใน Playwright system requirements
- เอกสารนี้ไม่ใช่คำแนะนำทางกฎหมาย

---

## 6. Sources (ตรวจ 2026-12-18)

**Registry (npm):** `https://registry.npmjs.org/<pkg>` (fields `dist-tags`, `versions.<v>.peerDependencies`, `engines`, `license`, `time`) สำหรับ: next, react, react-dom, typescript, tailwindcss, @tailwindcss/postcss, postcss, shadcn, @base-ui/react, @base-ui-components/react, motion, react-hook-form, @hookform/resolvers, zod, @tanstack/react-query, @xyflow/react, zustand, elkjs, react-konva, konva, prisma, @prisma/client, @prisma/adapter-neon, @prisma/adapter-pg, @neondatabase/serverless, pg, @vercel/functions, dotenv, tsx, vitest, vite, @vitejs/plugin-react, jsdom, @testing-library/react, @testing-library/dom, @testing-library/user-event, @testing-library/jest-dom, @vitest/coverage-v8, @playwright/test, @axe-core/playwright, axe-core, vitest-axe, jest-axe, @axe-core/react, eslint, eslint-config-next, typescript-eslint, eslint-plugin-jsx-a11y, eslint-plugin-react, eslint-plugin-import, eslint-plugin-react-hooks, pnpm, @typescript/typescript6, @types/react, @types/react-dom, @types/node, lucide-react, class-variance-authority, tailwind-merge, clsx

**Official docs / blogs:**
- https://nodejs.org/dist/index.json
- https://nodejs.org/en/about/previous-releases
- https://nextjs.org/docs/app/getting-started/installation (lastUpdated 2026-12-04)
- https://nextjs.org/docs/app/guides/upgrading/version-16 (lastUpdated 2026-12-15)
- https://nextjs.org/docs/app/api-reference/config/typescript (lastUpdated 2026-12-01)
- https://nextjs.org/docs/app/api-reference/config/eslint (lastUpdated 2026-11-06)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0
- https://tailwindcss.com/docs/installation/framework-guides/nextjs
- https://ui.shadcn.com/docs/installation/next
- https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default
- https://ui.shadcn.com/docs/cli
- https://base-ui.com/react/overview/quick-start
- https://motion.dev/docs/react-upgrade-guide
- https://vitest.dev/guide/
- https://playwright.dev/docs/intro
- https://reactflow.dev/learn/troubleshooting/migrate-to-v13
- https://reactflow.dev/whats-new (13.x changelog)
- https://www.prisma.io/docs/llms/orm-v7.txt
- https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql.md
- https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/generating-prisma-client.md
- https://www.prisma.io/docs/orm/v7/prisma-client/deployment/serverless/deploy-to-vercel.md
- https://www.prisma.io/docs/orm/v7/prisma-client/deployment/edge/deploy-to-vercel.md
- https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers.md
- https://www.prisma.io/changelog.md
- https://neon.com/docs/guides/prisma.md (last updated 2026-11-23)
- https://neon.com/docs/guides/vercel-connection-methods.md (last updated 2026-11-18)
- https://neon.com/docs/introduction/plans.md (last updated 2026-12-16)
- https://neon.com/pricing.md (last updated 2026-12-14)
- https://neon.com/docs/connect/choose-connection.md (last updated 2026-11-06)
- https://vercel.com/docs/limits (last_updated 2026-12-10)
- https://vercel.com/docs/plans/hobby (last_updated 2026-11-12)
- https://vercel.com/docs/functions/limitations (last_updated 2026-12-11)
- https://vercel.com/docs/functions/runtimes/node-js/node-js-versions (last_updated 2026-10-29)
- https://vercel.com/docs/functions/runtimes/node-js (last_updated 2026-12-16)
- https://vercel.com/docs/cron-jobs/usage-and-pricing (last_updated 2026-11-05)
- https://vercel.com/docs/limits/fair-use-guidelines (last_updated 2026-12-15)
