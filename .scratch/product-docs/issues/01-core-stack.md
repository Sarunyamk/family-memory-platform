# 01 — ตรวจสอบ stack หลัก เวอร์ชัน และ free-tier baseline

Type: research
Status: resolved
Blocked by: none
Created: 2026-12-17

## Question

ตรวจสอบเวอร์ชัน stable ณ วันที่ 2026-12-17, licenses, peer dependency constraints และ free-tier/quota ที่เกี่ยวกับ stack หลักของ Our Roots:

- Runtime/tooling: Node LTS ที่รองรับ, package manager, Next.js App Router, React, TypeScript strict
- UI: Tailwind CSS, shadcn/ui (base-ui), Motion, React Hook Form, TanStack Query, Zod, `@xyflow/react`, `elkjs`, `react-konva` + `konva`, `zustand`
- Data/server: Prisma + Neon, `@neondatabase/serverless` ถ้าจำเป็น, Vercel Node runtime/Fluid compute/edge constraints ที่กระทบ Prisma
- Testing/QA: Vitest, Playwright, ESLint และ accessibility tooling ที่ใช้ร่วมได้
- ข้อจำกัด free tier ของ Vercel และ Neon ที่ควรรู้ก่อนออกแบบ (compute, storage, bandwidth, build, env)
- ระบุเวอร์ชันที่เข้ากันได้เป็นชุด, peer deps, ข้อจำกัดที่พบ และทางเลือกถ้ามี blocker; แยกข้อเท็จจริงจาก official docs กับ caveat/ราคาที่อาจเปลี่ยน

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/01-core-stack.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

ชุดเวอร์ชันที่เข้ากันได้ (ตรวจจาก official docs/registry ณ 2026-12-18; รายละเอียดเต็มและแหล่งอ้างอิงอยู่ที่ [.scratch/product-docs/research/01-core-stack.md](../research/01-core-stack.md)):

- **Runtime/tooling:** Node 26.15.1 (Active LTS, เป็น default บน Vercel) + pnpm 12.29.0 (หรือ npm 11.21.3) — Next 16.5.3 ต้องใช้ Node ≥20.9
- **Core:** `next` 16.5.3 + `react`/`react-dom` 19.3.1 + `typescript` **6.0.3** (ไม่ใช่ TS 7.1.2 เพราะ `typescript-eslint` 8.76.0 และ `eslint-config-next` 16.5.3 กำหนด peer `<6.1.0`; ทางเลือกคือติดตั้ง TS 7 แบบ side-by-side alias ตาม Next docs)
- **UI:** `tailwindcss`/`@tailwindcss/postcss` 4.3.5 + `postcss` 8.5.35 + shadcn CLI 4.24.1 (Base UI เป็น default) + `@base-ui/react` **1.9.0** — ห้ามใช้ `@base-ui-components/react` ที่ deprecated แล้ว; `motion` 15.0.3
- **Forms/data client:** `react-hook-form` 7.93.0 + `@hookform/resolvers` 7.0.22 + `zod` 4.6.7 + `@tanstack/react-query` 5.108.8 + `zustand` 5.1.0
- **Graph/canvas:** `@xyflow/react` 13.1.0 (มี breaking changes จาก v12) + `elkjs` **0.12.2** (0.13.0 ถูก deprecated; license EPL-2.0 OR GPL-3.0-or-later ต้องทบทวน) + `react-konva` 19.3.2 + `konva` 10.14.0 (peer ต้องใช้ React `^19.3.0`)
- **Data/server:** pin `prisma`/`@prisma/client`/`@prisma/adapter-neon` **7.10.1** — npm dist-tag `latest` ของ `prisma` ชี้ไปที่ `8.0.0-rc.45`; Prisma 7 ต้องมี `prisma.config.ts` และ generator `prisma-client` ที่ระบุ `output`; ใช้ `@neondatabase/serverless` 1.2.2; ทางเลือก `@prisma/adapter-pg` 7.10.1 + `pg` 8.23.1 (Neon Fluid compute แนะนำ TCP/pg) — บน Vercel ให้รัน Prisma บน Node runtime (`proxy.ts` เป็น Node-only; Edge ต้องใช้ adapter-neon)
- **Testing/QA:** `vitest` 5.1.2 + `vite` 8.4.4 (peer ไม่ใช่ optional) + `@vitejs/plugin-react` 6.3.1 + `jsdom` 31.3.0 + `@testing-library/react` 16.3.3 + `@playwright/test` 1.66.1 (รองรับ Node 22/24/26, Windows 11+) + `@axe-core/playwright` 4.14.1 (MPL-2.0) + `eslint` 10.17.0 + `eslint-config-next` 16.5.3 (มี peer warning กับ ESLint 10; ถ้าต้องการ zero peer warnings ใช้ ESLint 9.39.5)
- **Free-tier ที่ควรรู้:** Vercel Hobby — 100 deploys/วัน, build 1 concurrent/45 นาที, function สูงสุด 300s, bundle 250MB, 4 CPU-hrs + 360 GB-hrs ต่อเดือน, 1M invocations, 100GB Fast Data Transfer, env vars 1,000/64KB, cron วันละครั้ง, ไม่ต่อ Git org repo, หยุดให้บริการเมื่อเกิน quota; Neon Free — 100 projects, 10 branches/project, 100 CU-hrs/project/เดือน, autoscale ≤2 CU (8GB), scale-to-zero 5 นาที, storage 1GB/project (20GB/บัญชี), egress 5GB/project (เกินแล้ว HTTP 402 + suspend), ไม่มี SLA
- **Caveats:** ราคา/โควตา/quota เป็น snapshot ที่อาจเปลี่ยน — ต้อง re-check ตอน implement; ยังไม่ได้ทดลอง install/build/test จริง; `vitest-axe` ยังไม่ยืนยันว่าเข้ากับ Vitest 5 (แนะนำ `@axe-core/playwright` สำหรับ E2E a11y)

**สรุป:** ใช้ชุดเวอร์ชันข้างต้นได้โดยไม่มี blocker ระดับ static; จุดที่ต้องระวังคือ pin Prisma 7.10.1, เลี่ยง TS 7 (หรือใช้ side-by-side), เลี่ยง Base UI package เก่า, และทบทวน license ของ elkjs ก่อนใช้งานจริง
