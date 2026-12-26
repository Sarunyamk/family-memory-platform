# Coding Conventions & Project Scaffold — Our Roots

อัปเดต: 2026-12-24 — เปลี่ยนกฎ UI/TSX เป็น **incremental real-feature** (§6.1): ไม่ทำ preview ใหม่ ทำหน้าจริง/flow จริงผูก API และแจ้ง URL ตรวจ UI เมื่อฟีเจอร์เสร็จ; ข้อตกลง convention รอบ Phase 2 (ผู้ใช้ยืนยัน 2026-12-23) ยังใช้; ยึดร่วมกับ [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md), [ADR-0056](adr/0056-real-auth-login-invite-recovery-help.md). สถานะ repo: Phase 0 gate ผ่าน, Phase 1 scaffold เสร็จ, Phase 2–3 backend ถึง IT-009 3A (tree read/layout) committed `d6dd46d`; UI slice 0–3 preview committed `83ad98b` และ preview auth ถูกเลิกใช้แล้ว; real auth feature committed `c256be3` (CI `51570945606`); กำลังตรวจ real app shell + Members directory/profile/relatives/Life Book (`/`, `/account`, `/families/{familyId}/members`, `/families/{familyId}/members/{memberId}`) ใน working tree และ preview ทั้งหมดถูกลบแล้ว — ดู [STATUS](STATUS.md) และ [Shared code registry](shared-code-registry.md)

## 1. หลักการกลาง

- **Single source of truth (SSOT):** กฎธุรกิจ ค่าคงที่ enum schema และข้อความ error กลางต้องประกาศที่เดียวและอ้างอิงร่วมกันทั้ง client/server; ห้ามนิยามซ้ำในหลายไฟล์
- **No duplicate code:** ก่อนสร้างฟังก์ชัน/component ใหม่ ให้ค้นใน [shared-code-registry.md](shared-code-registry.md) ก่อน; ถ้าใช้ซ้ำหรือมีความหมายทั่วไป ให้ย้ายเป็น shared และลงทะเบียน
- **Server เป็นผู้ตัดสิน:** สิทธิ์/visibility/consent/ownership/quota/saved state ตรวจที่ server ทุกคำสั่ง; client preview ไม่ถือเป็น saved และไม่เชื่อ validation ฝั่ง client
- **Security/privacy by default:** ไม่มี secret ใน client/log/repo; generic 403/404 ตามที่ยืนยัน; log redaction; consent/time gate ไม่ถูกข้ามด้วย role หรือ UI
- **ภาษา:** UI และเอกสารโครงการเป็นภาษาไทย; identifier/ชื่อ field/API/โค้ด/comment/docstring เป็นภาษาอังกฤษ; ใช้คำศัพท์ตาม [GLOSSARY](../GLOSSARY.md)
- **เข้าถึงได้และมือถือก่อน:** WCAG 2.2 AA ตาม [requirements](requirements.md) และ [test-plan-draft](test-plan-draft.md) (คีย์บอร์ด/focus/contrast/reduced motion/touch target/Thai typography)
- **ไม่ hardcode โดยไม่จำเป็น:** ค่าที่ใช้ซ้ำหรือเป็นค่ากลางต้องอยู่ใน constants/config ตาม §4; ข้อความ UI ที่ใช้ครั้งเดียวอาจอยู่กับ component ได้ แต่ถ้าใช้ ≥2 ที่ให้ย้ายเข้า constants

## 2. Stack และเครื่องมือ (สรุป)

รายละเอียดอยู่ที่ [tech-stack.md](tech-stack.md): TypeScript 6.0.3 strict + Next.js 16.5.3 App Router full-stack; pnpm 12.25.1; React 19.3.1 + Tailwind CSS 4.3.5 + shadcn/ui (Base UI) + Motion; React Hook Form + Zod + TanStack Query + Zustand; React Flow/ELK และ react-konva/Konva; Prisma 7.10.1 + Neon; Better Auth 1.7.31 + ตารางโดเมน; Cloudflare R2 + Durable Objects/WebSocket; Vercel Hobby + Schedules/`waitUntil`; Sharp + FFmpeg/ffprobe (`ffmpeg-static` 6.1.1 สำหรับ private family server); Vitest 5.1.2 + Playwright 1.66.1 + `@axe-core/playwright` + GitHub Actions + ESLint 9.39.5 + Prettier 3.10.3

## 3. ลำดับทำงาน: ก่อนเขียน → หลังเขียน → ส่งตรวจ → commit

### 3.1 ก่อนเริ่มเขียนโค้ดทุกครั้ง

1. อ่าน [STATUS](STATUS.md) → [roadmap](roadmap.md) → ticket/งานที่ทำ → ADR และสเปกที่เกี่ยวข้อง (`requirements.md`, `GLOSSARY.md`, `api-*.md`, `architecture-data-model-draft.md`, spec ของโมดูลนั้น)
2. อ่านไฟล์นี้ + [tech-stack.md](tech-stack.md) + [shared-code-registry.md](shared-code-registry.md)
3. ตรวจ `git status` / `git log -1` ว่าไม่มีงานค้างหรือไฟล์ของคนอื่นปน; ตรวจไฟล์ที่จะแตะก่อนแก้
4. สรุปขอบเขตงานสั้น ๆ ก่อนลงมือ: จะแก้อะไร/ไม่แก้อะไร, ไฟล์ที่จะเพิ่ม/แก้, acceptance/ทดสอบที่จะเขียน, dependency ใหม่ (ต้องตรวจเวอร์ชัน/license/audit ก่อน)
5. ตรวจ secret: ห้ามอ่าน/พิมพ์ค่าใน `.env` หรือ `.env.local`, ห้าม commit `.env*` (ยกเว้น `.env.example`)

### 3.2 หลังเขียนเสร็จ ต้องทดสอบอะไรบ้าง

เลือกตามขอบเขตงาน แต่ค่าเริ่มต้นคือ:

- **Unit (Vitest):** logic/domain/validation/invariant ที่แก้ — วางข้างไฟล์ `*.test.ts`
- **Integration (Vitest + DB แยก):** ถ้าแตะ schema/auth/permission/idempotency/quota/media — รันใน transaction แล้ว rollback; ห้ามใช้ข้อมูลจริง; ใช้ `RUN_DB_TESTS=1` + `DATABASE_URL` ของ DB ทดสอบ
- **E2E (Playwright):** ถ้าแตะหน้าเว็บ/flow สำคัญ + ตรวจ axe/WCAG ตาม scope — อยู่ `tests/e2e/`
- **คำสั่งพื้นฐาน:**
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm format:check`
  - `pnpm build`
  - `pnpm test:e2e` (ถ้าแตะ UI)
  - `pnpm test:integration` (ถ้าแตะ DB)
  - `pnpm audit` (ถ้าเพิ่ม/เปลี่ยน dependency)
- ทดสอบทั้งเคสสำเร็จและเคสผิด: 400/401/403/404/409, validation, สิทธิ์ข้าม Family, secret leak; ต้องรันจริงก่อนรายงานว่าผ่าน
- ห้ามอ้างว่าผ่าน runtime/free-tier/security/device/performance โดยไม่มีผลรันจริง
- **คำสั่งผู้ใช้ 2026-12-25 — ลดภาระการทดสอบ:** หลังแก้โค้ดให้ทดสอบเท่าที่จำเป็นเพื่อยืนยันว่าไม่มี bug/error — เน้น `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (unit) และ `pnpm build`; **ไม่ต้องรัน `pnpm test:e2e` หรือ integration/DB suites ทุก increment** เพราะใช้เวลามาก; จะรันเมื่อผู้ใช้ขอหรือเมื่อการเปลี่ยนแปลงจำเป็นต้องตรวจ flow/DB นั้นจริง ๆ; ยังคงบันทึกสิ่งที่ไม่ได้ทดสอบ/ข้อจำกัดตามจริงและไม่ถือว่า runtime gates ผ่าน

### 3.3 ส่งให้ผู้ใช้ตรวจก่อน commit (กฎบังคับตั้งแต่ 2026-12-23)

1. หลังเขียน+ทดสอบเสร็จ **อัปเดตเอกสารที่เกี่ยวข้องให้ครบก่อนส่ง** (STATUS, ADR/spec/README/shared-code-registry/ticket ตามผลกระทบ) และอัปเดต [PROGRESS.md](PROGRESS.md): ติ๊กงานที่เสร็จพร้อมหลักฐาน, ระบุงานถัดไป และรายการที่รอตรวจ/อนุมัติ; ห้ามติ๊กผ่านงานที่ไม่มีหลักฐาน
2. **หยุด** แล้วส่งสรุปให้ผู้ใช้ตรวจ:
   - สิ่งที่เปลี่ยน + เหตุผล
   - รายการไฟล์ที่เพิ่ม/แก้
   - ผลทดสอบจริง (คำสั่งไหนผ่าน/ไม่ผ่าน/ยังไม่ได้รัน)
   - ข้อจำกัด/ความเสี่ยง/สิ่งที่ยังไม่ได้ทดสอบ
   - `git diff --stat` และจุดสำคัญของ diff
3. **รอผู้ใช้ตอบอนุมัติก่อน** — ห้าม `git commit` และห้าม `git push` (รวมถึงงานเอกสาร) จนได้รับอนุมัติ
4. ถ้าผู้ใช้สั่งแก้ → แก้ → ทดสอบใหม่ → อัปเดตเอกสาร/PROGRESS → ส่งตรวจใหม่
5. เมื่ออนุมัติแล้วจึง commit และ push ตามที่ผู้ใช้อนุมัติ

## 4. โครงสร้างโปรเจกต์ ไฟล์ และ constants (Feature-first + shared)

```text
src/
  app/                    # Next.js App Router: routes/layouts/route handlers/server actions (orchestration บาง ๆ)
  features/<feature>/     # feature-owned code (เช่น auth, families, boards, media, tree, memories, capsule)
    components/           # UI ของฟีเจอร์ (component หลัก 1 ไฟล์ 1 component)
    hooks/                # client hooks ของฟีเจอร์
    schemas/              # Zod schema + z.infer type ต่อไฟล์
    server/               # service/authorization/repository ของฟีเจอร์
    utils/                # helper เฉพาะฟีเจอร์
    constants/            # ค่าคงที่เฉพาะฟีเจอร์ แยกไฟล์ตามเรื่อง
  components/
    ui/                   # reusable primitives (shadcn/Base UI wrappers)
    ...                   # shared composite components
  domain/
    <domain>/
      schemas/            # shared Zod schemas (ถ้าใช้ข้ามฟีเจอร์) + inferred types
      types/              # shared pure types ที่ใช้ข้ามฟีเจอร์
    constants/            # domain constants แยกไฟล์ตามเรื่อง (enums/status/limits/error codes)
  server/                 # server-only: env.ts, db/, auth, authz, audit, jobs, adapters
  lib/
    constants/            # app-level constants แยกไฟล์ตามเรื่อง (routes, env names, UI copy กลาง)
    ...                   # browser-safe utilities/config
prisma/                   # schema.prisma, migrations, seed
tests/e2e/                # Playwright E2E
docs/shared-code-registry.md
```

### 4.1 การแยกไฟล์และชื่อไฟล์

- **ชื่อไฟล์/โฟลเดอร์ทั้งหมดใช้ `kebab-case`** รวมไฟล์ component เช่น `custom-button.tsx` → export `CustomButton`; React component ใช้ `PascalCase`, hook ขึ้นต้น `use`, ตัวแปร/ฟังก์ชัน `camelCase`, ค่าคงที่ `UPPER_SNAKE_CASE`, field API `camelCase`
- **แยกตามหน้าที่เสมอ:** util/function, types/Zod/data, component, constants, server service ไม่ปนกันในไฟล์เดียว
- **Component:** component หลัก **1 ไฟล์ 1 component**; component ตระกูลเดียวกันที่คล้ายกัน (เช่น `CustomButton`, `SvgButton`, `VariantButton`) อยู่ในไฟล์เดียวได้; page/layout/feature component อื่นแยกไฟล์ชัดเจน
- **Shared util/function:** **1 ไฟล์ต่อ 1 ฟังก์ชันที่แชร์** (เช่น `src/lib/date/format-thai-date.ts`); helper เล็ก ๆ ที่ใช้ภายในไฟล์เดียวอยู่กับเจ้าของได้; ทุก shared util/hook/component ต้องบันทึกใน [shared-code-registry.md](shared-code-registry.md) และอัปเดตทุกครั้งที่เพิ่ม/แก้
- **Zod/types:** ไฟล์ schema มี Zod schema + `z.infer` type ในไฟล์เดียว; type กลางที่ใช้ข้ามฟีเจอร์แยกไว้ `types/`; ห้ามประกาศ type ซ้ำกับ `z.infer`
- **Constants:** แยกโฟลเดอร์ `constants/` แล้วแยกไฟล์ตามเรื่อง (เช่น `routes.ts`, `errors.ts`, `limits.ts`, `enums.ts`) — ห้ามยัดรวมไฟล์เดียว; ตำแหน่ง:
  - `src/domain/constants/<topic>.ts` → ค่า domain (enums/status/limits/error codes/invariants)
  - `src/lib/constants/<topic>.ts` → ค่า app (route paths, env names, UI copy กลาง, design token config)
  - `src/features/<feature>/constants/<topic>.ts` → ค่าที่ใช้เฉพาะฟีเจอร์
- **Tests:** unit/integration วางข้างไฟล์ (`*.test.ts`), E2E อยู่ `tests/e2e/`
- `src/features/<feature>` import ข้ามฟีเจอร์ผ่าน public export ที่ตั้งใจเท่านั้น; shared UI ไปอยู่ `src/components`; `src/app` ทำ routing/layout/route handler/server action บาง ๆ แล้วเรียก service ใน `src/features/<feature>/server` หรือ `src/server` — **ไม่เขียน business rule ยาวใน route component**
- `src/domain` เป็นที่เดียวของ schema/types/enums/constants/invariants ที่ client/server ใช้ร่วม; ห้าม import React/Next/Prisma/server-only secret
- `prisma/` เป็น SSOT ของโครงสร้างฐานข้อมูลและ migration; seed/fixtures ใช้ข้อมูลสังเคราะห์

### 4.2 Environment variables (Zod บังคับก่อนใช้)

- **Server env:** `src/server/env.ts` — Zod schema + `getServerEnv()` (server-only; ห้าม client import); ตรวจแบบ **lazy ตอนเรียกใช้ครั้งแรก** และ error ทันทีถ้าขาด/ผิด โดยบอกเฉพาะชื่อ field ห้าม echo secret
- **Public env:** `src/lib/env.ts` — Zod schema เฉพาะ `NEXT_PUBLIC_*` (prefixed variables) ที่ client ใช้ได้; ห้ามใส่ secret
- ห้ามเรียก `process.env` กระจายในไฟล์อื่นโดยตรง; ต้องผ่าน module กลาง; `.env`/`.env.local` ถูก ignore และห้าม commit; `.env.example` เป็น placeholder เท่านั้น
- Next.js/Prisma อ่าน `.env.local` ก่อน `.env`; ค่า env จากระบบปฏิบัติการมี precedence สูงสุด

## 5. TypeScript และรูปแบบโค้ด

- เปิด `strict` + `noUncheckedIndexedAccess`; หลีกเลี่ยง `any` (ใช้ `unknown` + narrow/parse); ห้าม non-null assertion โดยไม่มีเหตุผลรองรับ
- ใช้ Zod เป็น SSOT ของ validation/types ที่ขอบเขต (form, route handler, server action, job, ข้อมูลจากระบบนอก) และ `z.infer` แทนการประกาศ type ซ้ำ
- ใช้ ESLint + Prettier (`printWidth 100`, double quotes, trailing comma, semi) เป็นมาตรฐาน; ไม่ปิด rule โดยไม่มีเหตุผล/คอมเมนต์; จัด import และหลีกเลี่ยง circular dependency
- ใช้ path alias `@/` (`@/*` → `src/*`); หลีกเลี่ยง relative path ยาวข้าม feature
- Comment/docstring ภาษาอังกฤษอธิบายเหตุผล/invariant/ข้อจำกัด ไม่บรรยายโค้ดซ้ำ; ข้อความ UI/error ที่ผู้ใช้เห็นเป็นภาษาไทยจากแหล่งกลาง
- **ยืนยันจาก PROOF-02 (2026-12-23):** กับ TypeScript 6.0.3 ให้ระบุ `tsconfig.compilerOptions.lib` เป็นชุดเจาะจง เช่น `["dom","dom.iterable","es2022"]` — อย่าใส่ `"esnext"` เพราะ TS 6.0.3 ไม่มีไฟล์ `lib.esnext.d.ts` (Next build จะ fail `TS6053`); Next 16.5.3 จะปรับ `jsx` เป็น `react-jsx` และเพิ่ม `.next/dev/types/**/*.ts` ให้เองตอน build

## 6. Component, state และ data flow

- **Server Components First:** component เป็น Server Component โดยค่าเริ่มต้น; ใช้ `'use client'` เฉพาะ leaf component ที่ต้องใช้ `useState`/`useEffect`/event handler/browser API/animation จริง ๆ และมีเหตุผล; ห้ามใส่ `'use client'` ใน `page`/`layout` หรือ component ใหญ่โดยไม่จำเป็น
- **ข้อยกเว้น `'use client'`:** `error.tsx` ตามข้อกำหนด Next.js, client provider boundary (`src/app/providers.tsx` หรือเทียบเท่าที่มีเหตุผล), และ interactive leaf components (เช่น form/ปุ่ม/canvas/player); UI async ใช้ Suspense/`loading.tsx` ตามความเหมาะสม
- **Reuse:** primitive ที่ใช้ซ้ำ (button/dialog/form field ฯลฯ) อยู่ใน `src/components/ui`; shared composite อยู่ใน `src/components`; component เฉพาะฟีเจอร์อยู่ใน `src/features/<feature>/components`; แยก component เมื่อช่วย reuse/อ่านง่าย ไม่แยกจนสื่อสารยาก
- จัดการ server state ด้วย TanStack Query (หรือ Next server data ตามความเหมาะสม); Zustand สำหรับ transient UI/editor state เท่านั้น; ห้ามเก็บสำเนา server state ซ้ำ; form ใช้ React Hook Form + `zodResolver` และ schema จาก `src/domain`/feature
- Mutation ที่มี idempotency/conflict ต้องใช้ key/precondition ตาม API contract; แสดง `saved` หลัง server ยืนยันเท่านั้น; draft ข้อความในเครื่อง ≤24 ชม. ตาม [board-collaboration](board-collaboration.md) และตรวจสิทธิ์ก่อนคืน/ส่ง
- Error/ผลลัพธ์ใช้ envelope และ error code กลางตาม [api-contract](api-contract.md)/[api-cross-cutting-contract](api-cross-cutting-contract.md); ข้อความ 403/404 กลางตาม ADR-0006 (ห้าม hardcode ข้อความกระจาย)

### 6.1 Incremental real-feature UI/TSX (บังคับก่อนเริ่มงาน UI)

- **ไม่ทำ preview ใหม่:** ห้ามสร้าง route `/preview/**` ใหม่ หน้า mock/preview-only component หรือ mock data เพื่อโชว์ UI; preview เดิม (เช่น `/preview/ui/**`, `/preview/auth/**`) เป็น legacy/interim ให้เลิกใช้และลบ/แทนที่ด้วยหน้าจริงเมื่อถึงฟีเจอร์นั้น (อัปเดต 2026-12-24 ตามคำสั่งผู้ใช้)
- **หนึ่ง increment = หนึ่งหน่วยจริงที่ตรวจได้:** หนึ่งหน้าจริง หนึ่ง flow หรือหนึ่ง component family ที่ผูก server/client logic และข้อมูล/สัญญา API จริง (หรือ state ที่มีเหตุผลรองรับ) เท่านั้น; ห้ามทำหลายหน้า/หลาย flow รวมกันเป็นชิ้นใหญ่
- **เขียนเป็นชิ้นย่อยให้ตรวจได้:** เรียงลำดับ types/constants → server/data → utils/hooks → components → route/page → tests; แต่ละไฟล์แยกหน้าที่ตาม §4.1
- **ก่อนลงมือทุก increment:** ระบุขอบเขต, ไฟล์ที่จะเพิ่ม/แก้, acceptance และ checks ที่จะรันแบบสั้น ๆ; ถ้าต้องเปลี่ยน contract/backend/route ที่ไม่มีอยู่ ให้แยกงาน backend และส่งตรวจตามรอบของมันก่อน ไม่ซ่อนไว้ใน UI increment
- **ขอบเขตคุณภาพ:** คง Server Components First (§6), ใช้ `'use client'` เฉพาะ leaf ที่จำเป็นจริง, ใช้ design tokens/primitives ที่มีอยู่ก่อนสร้างใหม่, ครอบคลุม loading/empty/error/conflict/no-permission ตาม flow, mobile-first 360px, Thai typography, keyboard/focus/alt/reduced motion ตาม §8 และอัปเดต [shared-code-registry.md](shared-code-registry.md) เมื่อเพิ่ม shared component/util
- **ตรวจก่อนส่ง:** รัน local app ที่เปิดดูได้จริง + checks ตาม §3.2 (`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`; ตามคำสั่งผู้ใช้ 2026-12-25 ไม่ต้องรัน `pnpm test:e2e`/integration ทุกครั้ง — ใช้ quick targeted smoke เฉพาะจุดที่จำเป็น) แล้วบันทึกผลรันจริง/ข้อจำกัด; ห้ามอ้างผลที่ไม่ได้รัน
- **หยุดพักเพื่อ review ทุก increment:** ส่งสรุป (สิ่งที่เปลี่ยน, ไฟล์, คำสั่ง/ผลรันจริง, ข้อจำกัด/ความเสี่ยง, `git diff --stat`, แผน commit ตาม topic) และ URL `localhost:3000` สำหรับตรวจ UI ของฟีเจอร์ที่เสร็จ แล้วหยุดรอผู้ใช้ตรวจ/อนุมัติก่อน `git commit`/`git push` และก่อนเริ่ม increment ถัดไป; ถ้าผู้ใช้สั่งแก้ ให้แก้ → ตรวจใหม่ → อัปเดตเอกสาร/PROGRESS → ส่งตรวจใหม่
- **หลังอนุมัติ:** commit/push ตาม topic ของ increment นั้น และอัปเดต PROGRESS/STATUS ก่อนเริ่ม increment ถัดไป; รายละเอียดขั้นตอนอยู่ที่ [workflow §4](agents/workflow.md)

## 7. Server, authorization, audit และ privacy

- ทุก route handler/server action ต้อง authenticate → authorize (account Active/Family membership/role/ownership/visibility/time/consent/quota) → validate → service → repository; ห้ามเชื่อ actor/target จาก client โดยตรง
- ใช้ helper กลางใน `src/server` สำหรับ session/authz/audit/idempotency/error mapping; ไม่กระจายการเช็ก role แบบ string ใน component
- ใช้ transaction/constraint/serializable ตาม invariant ที่ต้อง atomic (invite accept, last-owner guard, quota/reservation, delete/restore, Capsule seal/open ฯลฯ); หลีกเลี่ยง race
- Audit events ตาม [api-audit-events-draft](api-audit-events-draft.md) (Tier 1+2 + Tier 3 เฉพาะ deny สำคัญตาม ADR-0038); audit ต้องไม่เก็บ body/secret/URL ที่มี token
- Media: ตรวจ bytes/ชนิด/content ไม่เชื่อ extension/MIME จาก client; ใช้ Sharp/FFmpeg ฝั่ง server/worker ตาม ADR-0032; ไม่เก็บ raw fallback; cleanup/temporary ตาม retention
- Realtime: การเปลี่ยนแปลง state ต้องผ่าน server-authoritative command; presence/draft/preview แยกจาก committed state และไม่เก็บประวัติ cursor; ตัด connection/สิทธิ์เมื่อถูกถอน

## 8. UI, styling และ accessibility

- Tailwind CSS 4 แบบ CSS-first + design tokens; หลีกเลี่ยง inline style/CSS ซ้ำ; ใช้ component จาก `src/components/ui` (shadcn/Base UI) ก่อนสร้างใหม่
- Mobile-first ตาม viewport 360/390/768/1440; ฟอนต์/ระยะอ่าน/ปุ่มแตะเป็นไปตาม requirements; รองรับภาษาไทย/ช่องว่าง/ข้อความยาว
- ทุก flow ต้องมี loading/empty/error/conflict/no-permission; ใช้ focus management, keyboard, label, alt, reduced motion; หลีกเลี่ยงใช้สีอย่างเดียวสื่อความหมาย
- Motion ใช้เท่าที่ช่วยให้เข้าใจและเคารพ `prefers-reduced-motion`; ไม่ blockers การใช้งานหลัก

## 9. Testing, CI และ Definition of Done

- **Unit:** Vitest สำหรับ domain/invariants/validators/authorization/quota/date/media rules
- **Integration:** Vitest + Neon test branch/DB แยก (ข้อมูลสังเคราะห์) สำหรับ API/DB/auth/idempotency/media jobs; ห้ามใช้ข้อมูลจริง/secret จริง
- **E2E/Browser:** Playwright สำหรับ flow สำคัญ, multi-client realtime, device/viewport matrix; `@axe-core/playwright` + manual checklist ตาม WCAG 2.2 AA
- **CI:** GitHub Actions สำหรับ lint/typecheck/unit/integration/build/contract/schema checks และ E2E/a11y smoke ตามความเหมาะสม; ต้องบันทึกผล/artifact/commit; ไม่มี secret ใน log
- **DoD:** งานเสร็จเมื่อ code + tests ตาม trace + security/a11y/perf checks ตาม scope + docs/STATUS/ticket อัปเดต + หลักฐานผลรันจริง + ผ่านการตรวจของผู้ใช้ก่อน commit; test เดิม 15 รายการของ prototype ไม่ใช่ acceptance ของระบบจริง

## 10. Git workflow, review และเอกสาร

- **ห้าม commit/push ก่อนผู้ใช้อนุมัติ** (กฎ 2026-12-23 แทนคำสั่งเดิม 2026-12-18): ทำงาน → ตรวจ/ทดสอบ → ส่งสรุปให้ผู้ใช้ตรวจ → รออนุมัติ → commit/push; ใช้กับงานเอกสารด้วย
- **แยก commit ตามเรื่อง (คำสั่งผู้ใช้ 2026-12-23):** หนึ่ง commit = หนึ่งเรื่อง/หนึ่ง topic ที่ relate กัน (เช่น CI fix, convention/docs, feature slice เดียว) ห้ามรวมหลายเรื่องที่ไม่เกี่ยวข้องกันใน commit เดียว; ถ้ารอบงานเดียวมีหลาย topic ให้ระบุแผนแบ่ง commit ในสรุปส่งตรวจ และ commit แยกตามแผนหลังได้รับอนุมัติ; เอกสารประกอบของ topic นั้นให้อยู่กับ commit ของ topic นั้นหรือแยก docs commit ตามที่ระบุ
- ใช้ prefix แบบ conventional: `docs:`, `feat:`, `fix:`, `test:`, `refactor:`, `chore:`; ข้อความสรุปสิ่งที่เปลี่ยนและเหตุผลสั้น
- ก่อน commit: ตรวจ `git status`, tests/checks ตาม scope, `git diff --check`, อัปเดตเอกสาร/STATUS/ADR ที่เกี่ยวข้อง และได้รับการอนุมัติแล้ว
- ห้าม commit `.env`, secret, build output, `node_modules`, `src/generated` หรือไฟล์ชั่วคราว; ไม่อ้าง commit/push ถ้ายังไม่ได้รันจริง
- การเปลี่ยน convention/architecture ให้บันทึก ADR หรืออัปเดตเอกสารนี้พร้อมเหตุผล; links ภายในใช้ relative path

## 11. Windows-only development

- เครื่องพัฒนาเป็น Windows ตามที่ผู้ใช้ยืนยัน; ใช้ pnpm/Node scripts ที่ cross-platform (หลีกเลี่ยง bash-only syntax/flags ใน package scripts)
- Local DB ใช้ Neon branch/DB แยก ผ่าน env/connection string — ไม่ต้องติดตั้ง Docker; ต้องแยก branch/env และไม่ใช้ข้อมูลจริง
- คำสั่งใน README ต้องใช้ได้บน PowerShell/cmd (และ CI Linux); หลีกเลี่ยง path separator แบบ hardcode

## 12. สถานะ scaffold ปัจจุบัน (2026-12-24)

- Phase 1 scaffold เสร็จ: `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, ESLint/Prettier, Tailwind 4, Vitest/Playwright, `.env.example`, CI workflow, `src/app` + `/api/health`
- Phase 2–3 backend foundation ถึง IT-009 3A tree read/layout API + performance dataset committed `d6dd46d` (ดู [STATUS](STATUS.md), [ADR-0051](adr/0051-it009-tree-read-layout-and-perf-assumptions.md)); UI tokens/primitives/app shell + preview slices 0–3 committed `83ad98b`
- Real auth feature committed `c256be3` (CI `51570945606`; [ADR-0056](adr/0056-real-auth-login-invite-recovery-help.md)); **preview ทั้งหมดถูกลบแล้ว**
- Real app shell + Members directory/profile/relatives/Life Book committed `d28a149`, `d752f55`, `3635bc3`, `6fff8a2`, `4177819`, `29d52b9` (CI `51593306218`; ADR-0057); passphrase policy English-only ASCII minimum 8 committed `3d853bc` (+ docs `29d52b9`; CI `51593306218`; ADR-0058); preview ทั้งหมดถูกลบแล้ว
- ปัจจุบัน: real Family Tree UI — `/families/{familyId}/tree` + root setter (`PUT /api/families/{familyId}/tree/root`) + nav `แผนผัง`/FamilyCard link — implement + local checks แล้วใน working tree รอตรวจ/อนุมัติ ([ADR-0059](adr/0059-real-family-tree-ui-react-flow-and-root-setter.md)); unit 133 passed/39 skipped, e2e 9 passed, build/full-stack dev DB check (axe 0) ผ่าน; fixture ชั่วคราว + dev server wrapper สำหรับตรวจ UI — **revision 2026-12-24:** portrait cards 156×204 + paper-cut illustration/pip/paper canvas overlays + shared `AtteeMascot`/motion tokens + button/chip squash + tree hover tilt/morph switch/save check + reduced-motion (requirement [motion-requirements.md](motion-requirements.md), ADR-0059 §Revision); unit 151 passed/39 skipped, full-stack axe 0 desktop/mobile/configured — **สถานะ: ยังไม่ตกแต่งเสร็จสมบูรณ์** (Business/Flow เสร็จ; Visual/Prototype อยู่ระหว่างตรวจรอบแก้; Motion partial) — ห้ามสรุปว่าเสร็จ/พร้อม commit ก่อนผู้ใช้ตรวจ visual+motion; รายการ Planned ดู [motion-requirements.md](motion-requirements.md); bugfix: edge SVG lines/ mascot arms/ partner line offset; unit 151 passed/39 skipped — **Group branch/root UI 2026-12-24 (working tree รอตรวจ):** `/families/[familyId]/tree?group=<groupId>` + `TreeBranchSwitcher` + group-scoped loader (`listGroups`/`actorHasCapability(..., groupId)`/`readFamilyTree` group) + root setter/settings/unset ส่ง `groupId` ไป `PUT .../groups/{groupId}/tree/root` + storage scope แยก `family`/`group:<groupId>`; unit 151 passed/39 skipped (+5); browser: group unset→set root 200→4 nodes→reload→group fold 2 nodes/badge→storage keys แยก, axe 0 desktop/mobile, unknown/malformed group not-found, signed-out deep link คง query — **committed+push 2026-12-24:** `662f89f` motion foundation, `c8668f9` interactive tree/folding/groups/root, `417b5fd` docs; **working tree รอตรวจ:** outside-branch temporary view + conflict check (search ทั้งใน/นอกสาขา, `TreeTemporaryMemberView`, คง viewport/selection/root, unit 151 passed/39 skipped, browser axe 0 desktop/mobile/group) — **Polish pass 2026-12-24 (working tree รอตรวจ/ยังไม่ commit, ADR-0060):** shared `PageTransition`/`ScrollReveal`/`BranchingRootsLogo`/`NavActiveIndicator`, home hero+story, login doorway, profile book shell/Attee empty states; unit 151 passed/39 skipped, e2e 11 passed, axe 0/no overflow; ยังไม่ commit รอตรวจ — **Animation System expansion 2026-12-25 (working tree รอตรวจ/ยังไม่ commit, ADR-0061):** motion levels/moods tokens; AmbientBackdrop/useAmbientActive/TreeAmbientLeaves; home scroll story 4 scenes; mascot state machine 14 states/accessories/interactive/eye blink; expanded motion-requirements + DoD; unit 155 passed/39 skipped; browser axe 0/overflow 0/reduced static — **Committed 2026-12-25:** animation system `b71a492`…`3cc63da`; **IT-011 Slice 1 — committed+pushed 2026-12-25 (`e94568c`…`d4bb036`; `next/image` `fill`+`unoptimized`):** `src/features/media/**` (MediaImage/access cache), `MemberAvatar`, `MemberImageManager`/hook, tree portrait real-image fallback, profile loader `canEditProfile`; unit 162 passed/39 skipped, e2e 11 passed; browser mock R2 axe 0/overflow 0/no page error
- IT-011 Slice 2A — committed+pushed 2026-12-25 (`3ba2a12`…`981a5e8`; [ADR-0063](adr/0063-it011-slice2a-media-library-reuse-metadata-hide.md)): `src/server/media/media-library.ts` + routes `GET /media`, `GET/PATCH /media/{mediaId}`, `POST .../hide|unhide`; `/families/[familyId]/media` real page/explorer/detail/grid/toolbar; profile `MediaLibraryPicker` (`เลือกจากคลัง`); shared `sendJsonEnvelope`; `assertProfileMediaEligible` reuse across Family member profile media/slots; unit 166 passed/43 skipped, integration 4 passed, e2e 11 passed, browser fixture (mock signed access only) conflict/hide/unhide/picker reuse verified, axe 0/overflow 0/no page errors
- IT-011 Slice 2B + R2 SigV4 fix + real R2/CORS proof — committed+pushed 2026-12-25 (`c9b6cf8`…`87d7058`; [ADR-0064](adr/0064-it011-slice2b-duplicate-detection-and-choice.md), [ADR-0065](adr/0065-r2-real-upload-proof-and-sigv4-header-auth-fix.md)): migration `20261225030000_it011_media_input_sha256` (`Media.inputSha256` + index); duplicate complete/choice/replay guards + route `.../duplicate-choice` K2; profile manager duplicate prompt UI; fixed `signAwsV4Headers` Authorization; real R2 server-side + browser CORS direct upload/duplicate/use_existing/upload_new/cancel proof ผ่าน; final fixture real media 1 รายการ `ภาพครอบครัวตัวอย่างบน R2` portrait สมปอง revision 2, pool used 42,930/reserved 0/pending 0; unit 166 passed/46 skipped (+r2 7), integration 3+4, e2e 11; ค้าง environment: production/proof migration deploy, HEIC/iPhone/device proof
- Member Management UI Slice 1–2 — Create/edit profile + BuddhistYearPicker + mandatory initial relationships + profile relationship manager (2026-12-25, committed `efeeb5d`/`42c4429`/`ee9b38e` — [ADR-0066](adr/0066-member-management-ui-create-and-edit-profile.md), [ADR-0067](adr/0067-member-relationship-management-and-mandatory-initial-relationships.md)): `/families/[familyId]/members/new` (gated `graph.manage`, `loadMemberCreatePageData`, ฟอร์ม + `InitialRelationshipsSection` บังคับ relation ก่อน POST member), `/members/[memberId]/edit` (`loadMemberEditPageData` + `resolveProfileEditPermission`), `/members/[memberId]/relationships` (`loadMemberRelationshipsPageData` + `MemberRelationshipsManager`), CTA `เพิ่มสมาชิก`/`แก้ไขโปรไฟล์`/`จัดการความสัมพันธ์`; `MemberProfileForm` + `useMemberProfileForm` (RHF+zod, explicit birth known/unknown, `BuddhistYearPicker` ปฏิทินปี พ.ศ. decade grid + manual fallback + partner purposes, death≥birth, optional text→null, duplicate nickname warning+explicit confirm, edit 409 latest summary + preserve input + adopt/overwrite, create→relations sequential orchestration พร้อม warning confirm/partial-state retry/conflict refresh), `relationship-form-fields`/`relationship-edit-form`/`relationship-warning-panel`/`initial-relationships-section`, `useMemberRelationshipManager` (add/edit/delete/restore + conflict refresh + local snapshot sync), pure helpers `member-relationship-form.ts`/`member-profile-form.ts`/`buddhist-year.ts`, request utils ผ่าน `sendJsonEnvelope`/`getJsonEnvelope`, `TextAreaField` shared; Server Components First, client leaves เฉพาะฟอร์ม/manager, 48px targets, Thai-first, WCAG 2.2 AA, no raw hex, ไม่มี `if (`/`switch (` ใน `.tsx`, backend IT-008 เดิมไม่แก้; unit **189 passed/46 skipped**, e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture real API/DB verified create/relations/warning/partial/manager/edit/add/delete/restore/conflict/duplicate regression, mobile axe 0/overflow 0/no page errors
- Relationship child-of-couple option (2026-12-25, committed `1db6c0f` — [ADR-0068](adr/0068-relationship-child-of-couple-option.md)): ทิศทาง `focus_is_child_of_couple` + couple dropdown (`MemberRelationshipCouple`, `loadActivePartnerCouples` มี `excludeMemberId`; married/partnered/former, active endpoints), ขยายคู่เป็น 2 parent-child edges ผ่าน `buildCreateRelationshipIntents`/`buildCreateRelationshipPayloadFromIntent`, validation/partial-satisfaction/duplicate/reverse-cycle ต่อ edge, saved entry `rowId`+`edge`, create orchestration partial note/lock/retry และ manager confirm หลาย warning ต่อเนื่อง, ไม่แก้ backend/schema/route/dependency, ไม่มี `if (`/`switch (` ใน `.tsx`; unit **191 passed/46 skipped** (+2), e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture real API/DB verified create child of couple, manager add couple + partial warning, mobile axe 0/overflow 0/no page errors; cleanup รักษา mink ของผู้ใช้ (12 members) + treeRevision 8
- Member UI Slice 3A — Create-page profile image picker (2026-12-25, committed `9d4c7a2` — [ADR-0069](adr/0069-member-create-profile-image-picker.md)): `MemberCreateImageFields` ในหน้า `/members/new` (portrait/cardImage slots, preview `MediaImage`, `MediaLibraryPicker` visible library, `เลือกรูปจากคลัง`/`เปลี่ยนรูป`/`ล้างรูป`, disabled ระหว่างส่ง/ซ่อนเมื่อ partial), `createMediaIds`+`setCreateMediaId` ใน `useMemberProfileForm`, `MemberCreateMediaInput` ใน `buildCreateMemberPayload` (omit empty), media field-error mapping, reuse backend IT-008 เดิม; unit **192 passed/46 skipped** (+1), e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture real API/DB/R2 verified portrait/card select+clear, mobile picker axe 0/overflow 0, create 201 + MediaReference + profile รูปจริง, cleanup รักษาข้อมูลผู้ใช้ (13 members/treeRevision 12)
- Member UI Slice 3B-A — Generation override UI (2026-12-25, committed `c160f48` — [ADR-0070](adr/0070-member-generation-override-ui.md)): `MemberGenerationManager`/`useMemberGenerationManager` ใน profile overview เฉพาะ `graph.manage` (effective/computed, badge auto/override/conflict, override input 1–1,000,000, reset computed, confirm `CONFIRM_REQUIRED` + `confirmConflict:true`, conflict `REVISION_CONFLICT` + refresh, snapshot sync), `loadMemberProfilePageData` treeRevision, `MemberProfileDetailView` fields, `member-generation-form.ts` (+test)/`request-set-member-generation.ts` (K1), backend เดิมไม่แก้; unit **195 passed/46 skipped** (+3), e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture real API/DB verified invalid/conflict/confirm/override/reset, mobile axe 0/overflow 0/no page errors; cleanup รักษาข้อมูลผู้ใช้ (13 members/treeRevision 12)
- Member UI Slice 3B-B — Member delete + blind restore (2026-12-25, committed `d09fa0d` — [ADR-0071](adr/0071-member-delete-and-blind-restore-ui.md)): `MemberDeleteSection`/`useMemberDelete` (confirm, `DELETE` K2, root-block hint+link, revision conflict refresh, redirect+notice), `loadMemberListPageData` blind deleted metadata 30 วัน (id+deletedAtLabel, FO/SA vs owner-linked) + treeRevision, `DeletedMembersSection`/`useDeletedMembersRestore` (short id+วันเวลา, restore K2, snapshot sync, conflict refresh), members page searchParams notice + explorer key treeRevision; backend เดิมไม่แก้; unit **195 passed/46 skipped**, e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture real API/DB verified root block/conflict/delete/blind list/restore + mobile axe 0/overflow 0/no page errors; cleanup รักษาข้อมูลผู้ใช้ (13 members/treeRevision 12/treeRoots เดิม)
- Member UI Slice 3B-C — Profile helpers/custodian management (2026-12-25, committed `c787037` — [ADR-0072](adr/0072-member-profile-helpers-and-custodian-ui.md)): `loadMemberCustodyData` + `MemberCustodyManager`/`useMemberCustodyManager` ใน `MemberProfileOverview` (แสดงเฉพาะ SA/เจ้าของ/ผู้ดูแลแทนก่อนผูกบัญชี/helper), ownership badge, helper list + status, add helper select, remove inline confirm, owner/SA confirm checkboxes (disabled จนกว่ารายชื่อเปลี่ยน), SA custodian picker (locked หลังผูกบัญชี), `expectedCustodyRevision` + K1, snapshot sync `custodyRevision`, `REVISION_CONFLICT` refresh; `member-custody-content.ts`, `member-custody-form.ts` (+test), request utils 4 ไฟล์; backend/schema/route/dependency เดิมไม่แก้; unit **200 passed/46 skipped** (+5), browser smoke production build/dev DB add/remove/confirm/custodian/mobile overflow 0/no page errors; e2e/integration/axe ไม่ได้รันตามกฎ lightweight
- Member UI Slice 3B-D — Sibling/child order management (2026-12-25, committed `8592365` — [ADR-0073](adr/0073-member-sibling-order-ui.md)): `loadMemberSiblingGroups` + `MemberSiblingOrderManager`/`useMemberSiblingOrder` ในหน้า relationships (กลุ่มพี่น้อง/กลุ่มลูก ≥2 children, effective order แบบ tree layout), ปุ่มเลื่อนขึ้น/ลง (ไม่ drag), pending badge + `บันทึกลำดับ`/`ยกเลิก`, `PUT .../sibling-orders/{parentSetKey}` (`expectedTreeRevision` + K1), snapshot sync, `REVISION_CONFLICT`/`STATE_CONFLICT` → `โหลดข้อมูลล่าสุด`, `member-sibling-order-content.ts`, `member-sibling-order.ts` (+test), `request-set-sibling-order.ts`; backend/schema/route/dependency เดิมไม่แก้; unit **204 passed/46 skipped** (+4), browser smoke production build/dev DB verified move/cancel/conflict/save/mobile overflow 0; e2e/integration/axe ไม่ได้รันตามกฎ lightweight
- IT-015 Slice 1 — Memories foundation schema + draft metadata API (2026-12-25, committed `3653548` — [ADR-0074](adr/0074-it015-memories-foundation-and-draft-metadata-api.md)): migration `20261225040000_it015_memories_foundation` (6 enums + `memory` table; apply dev DB แล้ว), `constants/memories.ts`, `schemas/memory.ts` (+test), `server/memories/memories.ts` (+test), `quota-usage.ts` (count memories), idempotency actions, API `POST /memories`, `GET /memories/{memoryId}`, `PATCH /memories/{memoryId}/draft` (K1, expectedDraftRevision, audience group creator check, cover media eligibility); unit **212 passed/46 skipped** (+8), format/lint/typecheck/build ผ่าน; HTTP smoke production build/dev DB verified create/update/detail/conflict/validation/idempotency/quota/unauth/no page errors; e2e/integration/axe ไม่ได้รันตามกฎ lightweight; ยังไม่ทำ scenes/tags/publish/delete/Like/list/UI
- IT-015 Slice 2 — Draft scenes, media eligibility, and draft media upload context (2026-12-25, committed `58b0f1c` — [ADR-0075](adr/0075-it015-slice2-draft-scenes-and-media.md)): migration `20261225050000_it015_memory_scenes` (table `memory_scene`; apply dev DB แล้ว), `memory-scenes.ts` + routes scenes add/patch/delete/reorder, `memory-media-eligibility.ts` (+test), `memory-media-uploads.ts` + route `draft/media-uploads`, `media-upload-context.ts` combined authorizer, `media-access.ts` guard `memory_draft` media, `memory-access.ts` shared, `MemoryView.scenes`, caps 20 images + 2 videos/scene text ≤500/video ≤600s, K1 + expectedDraftRevision + audit + MediaReference; unit **217 passed/46 skipped** (+5), format/lint/typecheck/build ผ่าน; HTTP smoke production build/dev DB verified scenes/reorder/delete/caps/validation/MediaReference/upload validation/no page errors; ไม่ได้ทดสอบ upload R2 จริง, ไม่ได้รัน e2e/integration/axe ตามกฎ lightweight
- IT-015 Slice 3 — Member tags, self-untag, and re-tag consent guard (2026-12-25, committed 2026-12-26 `4ea273d` — [ADR-0076](adr/0076-it015-slice3-memory-tags-and-consent.md)): migration `20261225060000_it015_memory_tags` (`memory_tag`, `memory_tag_guard`; apply dev DB แล้ว), `domain/memories/tag-guard.ts` (+test), schemas `tagMemberIds`/self-untag/tag-consent, `memory-tags.ts` + routes `self-untag`/`tag-consents`, `updateMemoryDraft` tag validation/sync/guard check, `MemoryView.tagMemberIds`, audit actions; unit **222 passed/46 skipped** (+5), format/lint/typecheck/build ผ่าน; HTTP smoke production build/dev DB verified add/untag/blocked/consent/retag/round2/stale/validation/multi-tag + DB rows; e2e/integration/axe ไม่ได้รันตามกฎ lightweight; ไม่ได้ทดสอบ consent no-guard 409/archived/published paths
- IT-015 Slice 4 — Published editions, lifecycle, list/detail projection, and Life Book resolver (2026-12-26, committed 2026-12-26 `821f459` — [ADR-0077](adr/0077-it015-slice4-published-editions-lifecycle-and-life-book.md)): migration `20261226000000_it015_published_editions` (`Memory.archivedFromStatus`/`archivedAt` + CHECK; `memory_published_edition` snapshot + `memory_published_scene` + FK/index/CHECK; apply dev DB แล้ว), `memory-access.ts` `getMemoryAudienceContext`, `memory-published-view.ts` (+test) media placeholder/cover fallback/edition projection, `memory-lifecycle.ts` publish/unpublish/archive/unarchive + replay access, `memory-read.ts` detail/list/Life Book resolver, `memory-tags.ts` edition tag sync, `life-book.ts` default resolver, routes `GET /memories` + `POST .../memories/{memoryId}/{publish,unpublish,archive,unarchive}` (K2 required), error codes `PUBLISH_NOT_READY`/`PUBLISH_CONFIRM_REQUIRED`/`AUDIENCE_SOURCE_NOT_ALLOWED`/`MEMORY_ARCHIVED`; unit **225 passed/46 skipped** (+3), format/lint/typecheck/build ผ่าน; HTTP smoke production build/dev DB ผ่าน; e2e/integration/axe ไม่ได้รันตามกฎ lightweight
- IT-015 Slice 5 — Memory likes and confirmed permanent delete (2026-12-26, committed 2026-12-26 `89f5edb` — [ADR-0078](adr/0078-it015-slice5-likes-and-permanent-delete.md)): migration `20261226010000_it015_memory_likes` (`memory_like`; apply dev DB แล้ว), `memory-likes.ts` (+test), `memory-delete.ts`, `memory-read.ts` likes projection, `memory-access.ts` shared permission helpers, `memoryArchivedError`, routes like PUT/DELETE + memory DELETE 204, constants/schemas; unit **227 passed/46 skipped** (+2), format/lint/typecheck/build ผ่าน; HTTP smoke production build/dev DB ผ่าน; e2e/integration/axe ไม่ได้รันตามกฎ lightweight
- IT-015 Slice 6A — Memories list page, navigation, and like toggle UI (2026-12-26, committed 2026-12-26 `9a36b55` — [ADR-0079](adr/0079-it015-slice6a-memories-list-ui.md)): route `/families/[familyId]/memories` + loading skeleton + nav/FamilyCard, `features/memories` explorer/toolbar/card/hook/server loader/utils + tests, tabs/cursor/loading-error-empty/stale protection + real like toggle; unit **229 passed/46 skipped** (+2), format/lint/typecheck/build ผ่าน; browser smoke production build/dev DB ผ่าน; e2e/integration/axe ไม่ได้รันตามกฎ lightweight; ยังไม่มี create/detail/editor/player
- IT-015 Slice 6B — Memory detail page with scenes, tags, and like control (2026-12-26, committed 2026-12-26 `333fbee` — [ADR-0080](adr/0080-it015-slice6b-memory-detail-ui.md)): route detail + loader/display builder + like control/hook + card link; unit **229 passed/46 skipped**, format/lint/typecheck/build ผ่าน; browser smoke production build/dev DB ผ่าน; e2e/integration/axe ไม่ได้รันตามกฎ lightweight; ยังไม่มี create/edit/lifecycle/delete/player UI
- IT-015 Slice 6C — Memory lifecycle and permanent delete actions UI (2026-12-26, committed 2026-12-26 `644b015` — [ADR-0081](adr/0081-it015-slice6c-lifecycle-delete-actions-ui.md)): lifecycle/delete actions บน detail + hook + request utils + display status/canManage + list deleted banner; unit **229 passed/46 skipped**, format/lint/typecheck/build ผ่าน (0 warnings); browser smoke production build/dev DB ผ่าน; e2e/integration/axe ไม่ได้รันตามกฎ lightweight; ยังไม่มี create/edit/player UI
- ขั้นถัดไป: IT-015 Slice 6D — UI create draft/edit metadata/scenes/tags/self-untag/upload + album/scene player + conflict/consent states + Motion backlog §15 (ต้องอนุมัติ scope ก่อนเริ่ม) → Boards (IT-013/014) → IT-011 Slice 2C consent/cleanup/audience (เมื่อตัดสินใจ) → deploy migrations production/proof + HEIC/device proof; IT-015 Slice 1 committed `3653548` (ADR-0074), Slice 2 committed `58b0f1c` (ADR-0075), Slice 3 committed `4ea273d` (ADR-0076), Slice 4 committed `821f459` (ADR-0077), Slice 5 committed `89f5edb` (ADR-0078), Slice 6A committed `9a36b55` (ADR-0079), Slice 6B committed `333fbee` (ADR-0080), Slice 6C committed 2026-12-26 (`644b015`; ADR-0081)
