# Coding Conventions & Project Scaffold — Our Roots

สถานะ: **ผู้ใช้ยืนยันแนวทาง 2026-12-22** (รอบ techstack/library/coding conventions/scaffold) ตาม [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md); เอกสารนี้เป็นกฎที่จะใช้เมื่อเริ่ม Phase 1 — **ยังไม่มี source code/scaffold/package.json ในรอบนี้**

## 1. หลักการกลาง

- **Single source of truth (SSOT):** กฎธุรกิจ ค่าคงที่ enum schema และข้อความ error กลางต้องประกาศที่เดียวและอ้างอิงร่วมกันทั้ง client/server; ห้ามนิยามซ้ำในหลายไฟล์
- **No duplicate code:** หลีกเลี่ยงการ copy-paste logic/component; แยก reusable component/helper เมื่อมีใช้ซ้ำหรือมีความหมายเฉพาะทาง; ไม่สร้าง abstraction เกินจำเป็นก่อนมีกรณีใช้จริง
- **Server เป็นผู้ตัดสิน:** สิทธิ์/visibility/consent/ownership/quota/saved state ตรวจที่ server ทุกคำสั่ง; client preview ไม่ถือเป็น saved และไม่เชื่อ validation ฝั่ง client
- **Security/privacy by default:** ไม่มี secret ใน client/log/repo; generic 403/404 ตามที่ยืนยัน; log redaction; consent/time gate ไม่ถูกข้ามด้วย role หรือ UI
- **ภาษา:** UI และเอกสารโครงการเป็นภาษาไทย; identifier/ชื่อ field/API/โค้ด/comment/docstring เป็นภาษาอังกฤษ; ใช้คำศัพท์ตาม [GLOSSARY](../GLOSSARY.md)
- **เข้าถึงได้และมือถือก่อน:** เป็นไปตาม WCAG 2.2 AA/เป้าหมายใน [requirements](requirements.md) และ [test-plan-draft](test-plan-draft.md) (คีย์บอร์ด/focus/contrast/reduced motion/touch target/Thai typography)

## 2. Stack และเครื่องมือ (สรุป)

รายละเอียดอยู่ที่ [tech-stack.md](tech-stack.md): TypeScript strict + Next.js App Router full-stack; pnpm; React 19 + Tailwind CSS 4 + shadcn/ui (Base UI) + Motion; React Hook Form + Zod + TanStack Query + Zustand; React Flow/ELK และ react-konva/Konva; Prisma 7 + Neon; Better Auth + ตารางโดเมน; Cloudflare R2 + Durable Objects/WebSocket; Vercel Hobby + Schedules/waitUntil; Sharp + FFmpeg/ffprobe; Vitest + Playwright + `@axe-core/playwright` + GitHub Actions + ESLint + Prettier

## 3. โครงสร้างโปรเจกต์ (Feature-first + shared)

โครงสร้างเป้าหมาย (จะสร้างจริงใน IT-001):

```text
src/
  app/                  # Next.js App Router: routes/layouts/route handlers/server actions (orchestration บาง ๆ)
  features/<feature>/   # feature-owned UI, hooks, schemas และ server services (เช่น boards, media, tree, memories, capsule, auth)
  components/           # shared reusable components; components/ui สำหรับ primitives ที่ generate/ห่อ shadcn
  domain/               # shared Zod schemas, domain types, enums, constants, invariants (SSOT) — ไม่ผูก framework/DB
  server/               # db/Prisma client, auth/session, authorization, audit, jobs, adapters (Cloudflare/Neon/Vercel)
  lib/                  # utilities/config ที่ไม่ผูก UI หรือ framework; browser-safe เท่านั้น
prisma/                 # schema.prisma, migrations, seed
e2e/                    # Playwright E2E และ multi-client scenarios
public/                 # static assets
docs/                   # เอกสารโครงการและ ADRs
```

- `src/app` ทำ routing/layout/route handler/server action แบบบาง ๆ แล้วเรียก service ใน `src/features/<feature>/server` หรือ `src/server`; **ไม่เขียน business rule ยาวใน route component**
- `src/features/<feature>/` แยก component/hook/schema/server service ของฟีเจอร์นั้น; import ข้าม feature ผ่าน public export ที่ตั้งใจเท่านั้น; shared UI ไปอยู่ `src/components`
- `src/domain/` เป็นที่เดียวของ Zod schema/types/enums/constants/invariants ที่ client/server ใช้ร่วม; ห้าม import React/Next/Prisma/server-only secret
- `src/server/` เป็น server-only (ใช้ `import 'server-only'`/แนวทางเทียบเท่า); ห้าม client import DB/env/secret/Prisma
- `src/lib/` เป็น utility/config ที่ browser-safe; อ่าน env ผ่าน module กลางและ validate ตอนเริ่มระบบ
- `prisma/` เป็น SSOT ของโครงสร้างฐานข้อมูลและ migration; seed/fixtures ใช้ข้อมูลสังเคราะห์
- `e2e/` สำหรับ Playwright; unit/integration tests วางใกล้โค้ดที่ทดสอบด้วยชื่อ `*.test.ts`/`*.spec.ts` (รายละเอียด test layout freeze ใน IT-001/IT-020)

## 4. TypeScript และรูปแบบโค้ด

- เปิด `strict` และใช้ TypeScript อย่างเข้มงวด; หลีกเลี่ยง `any` (ใช้ `unknown` + narrow/parse); ห้าม non-null assertion โดยไม่มีเหตุผลรองรับ
- ใช้ Zod เป็น SSOT ของ validation/types ที่ขอบเขต (form, route handler, server action, job, ข้อมูลจากระบบนอก) และ `z.infer` แทนการประกาศ type ซ้ำ
- ตั้งชื่อไฟล์/โฟลเดอร์แบบ kebab-case; React component PascalCase; hook ขึ้นต้น `use`; ตัวแปร/ฟังก์ชัน camelCase; ค่าคงที่ UPPER_SNAKE_CASE; field ใน API ใช้ camelCase ตาม contract
- ใช้ ESLint + Prettier เป็นมาตรฐาน (flat config เมื่อ scaffold); ไม่ปิด rule โดยไม่มีเหตุผล/คอมเมนต์; จัด import และหลีกเลี่ยง circular dependency
- ใช้ path alias กลาง (เช่น `@/`) ที่ตั้งใน `tsconfig`; หลีกเลี่ยง relative path ยาวข้าม feature
- Comment/docstring ภาษาอังกฤษอธิบายเหตุผล/invariant/ข้อจำกัด ไม่บรรยายโค้ดซ้ำ; ข้อความ UI/error ที่ผู้ใช้เห็นเป็นภาษาไทยจากแหล่งกลาง
- **ยืนยันจาก PROOF-02 (2026-12-23):** กับ TypeScript 6.0.3 ให้ระบุ `tsconfig.compilerOptions.lib` เป็นชุดเจาะจง เช่น `["dom","dom.iterable","es2022"]` — อย่าใส่ `"esnext"` เพราะ TS 6.0.3 ไม่มีไฟล์ `lib.esnext.d.ts` (Next build จะ fail `TS6053`); Next 16.5.3 จะปรับ `jsx` เป็น `react-jsx` และเพิ่ม `.next/dev/types/**/*.ts` ให้เองตอน build

## 5. Component, state และ data flow

- **Reuse:** primitive ที่ใช้ซ้ำ (button/dialog/form field ฯลฯ) อยู่ใน `src/components/ui`; shared composite อยู่ใน `src/components`; component เฉพาะฟีเจอร์อยู่ใน `src/features/<feature>/components`; แยก component เมื่อช่วย reuse/อ่านง่าย ไม่แยกจนสื่อสารยาก
- Server Components เป็นค่าเริ่มต้น; ใช้ Client Components เท่าที่จำเป็น (`'use client'`) และไม่ส่ง secret/ข้อมูลเกินสิทธิ์ลง client
- จัดการ server state ด้วย TanStack Query (หรือ Next server data ตามความเหมาะสม); Zustand สำหรับ transient UI/editor state เท่านั้น; ห้ามเก็บสำเนา server state ซ้ำ; form ใช้ React Hook Form + `zodResolver` และ schema จาก `src/domain`/feature
- Mutation ที่มี idempotency/conflict ต้องใช้ key/precondition ตาม API contract; แสดง `saved` หลัง server ยืนยันเท่านั้น; draft ข้อความในเครื่อง ≤24 ชม. ตาม [board-collaboration](board-collaboration.md) และตรวจสิทธิ์ก่อนคืน/ส่ง
- Error/ผลลัพธ์ใช้ envelope และ error code กลางตาม [api-contract](api-contract.md)/[api-cross-cutting-contract](api-cross-cutting-contract.md); ข้อความ 403/404 กลางตาม ADR-0006 (ห้าม hardcode ข้อความกระจาย)

## 6. Server, authorization, audit และ privacy

- ทุก route handler/server action ต้อง authenticate → authorize (account Active/Family membership/role/ownership/visibility/time/consent/quota) → validate → service → repository; ห้ามเชื่อ actor/target จาก client โดยตรง
- ใช้ helper กลางใน `src/server` สำหรับ session/authz/audit/idempotency/error mapping; ไม่กระจายการเช็ก role แบบ string ใน component
- ใช้ transaction/constraint/serializable ตาม invariant ที่ต้อง atomic (invite accept, last-owner guard, quota/reservation, delete/restore, Capsule seal/open ฯลฯ); หลีกเลี่ยง race
- Audit events ตาม [api-audit-events-draft](api-audit-events-draft.md) (tiers/fields ยังรอ D3/D4); audit ต้องไม่เก็บ body/secret/URL ที่มี token
- Media: ตรวจ bytes/ชนิด/content ไม่เชื่อ extension/MIME จาก client; ใช้ Sharp/FFmpeg ฝั่ง server/worker ตาม ADR-0032; ไม่เก็บ raw fallback; cleanup/temporary ตาม retention
- Realtime: การเปลี่ยนแปลง state ต้องผ่าน server-authoritative command; presence/draft/preview แยกจาก committed state และไม่เก็บประวัติ cursor; ตัด connection/สิทธิ์เมื่อถูกถอน (กลไก Cloudflare DO ยังต้องพิสูจน์)

## 7. UI, styling และ accessibility

- Tailwind CSS 4 แบบ CSS-first + design tokens; หลีกเลี่ยง inline style/CSS ซ้ำ; ใช้ component จาก `src/components/ui` (shadcn/Base UI) ก่อนสร้างใหม่
- Mobile-first ตาม viewport 360/390/768/1440; ฟอนต์/ระยะอ่าน/ปุ่มแตะเป็นไปตาม requirements; รองรับภาษาไทย/ช่องว่าง/ข้อความยาว
- ทุก flow ต้องมี loading/empty/error/conflict/no-permission; ใช้ focus management, keyboard, label, alt, reduced motion; หลีกเลี่ยงใช้สีอย่างเดียวสื่อความหมาย
- Motion ใช้เท่าที่ช่วยให้เข้าใจและเคารพ `prefers-reduced-motion`; ไม่ blockers การใช้งานหลัก

## 8. Testing, CI และ Definition of Done

- **Unit:** Vitest สำหรับ domain/invariants/validators/authorization/quota/date/media rules
- **Integration:** Vitest + Neon test branch (แยก/env; ข้อมูลสังเคราะห์) สำหรับ API/DB/auth/idempotency/media jobs; ห้ามใช้ข้อมูลจริง/secret จริง
- **E2E/Browser:** Playwright สำหรับ flow สำคัญ, multi-client realtime (2 clients, 10 editors/board, reconnect/revoke ตามที่จะ implement), device/viewport matrix
- **Accessibility:** `@axe-core/playwright` + manual checklist ตาม WCAG 2.2 AA
- **CI:** GitHub Actions สำหรับ lint/typecheck/unit/integration/build/contract/schema checks และ E2E/a11y smoke ตามความเหมาะสม; ต้องบันทึกผล/artifact/commit; ไม่มี secret ใน log
- **DoD:** งานเสร็จเมื่อ code + tests ตาม trace + security/a11y/perf checks ตาม scope + docs/ADR/STATUS/ticket อัปเดต + หลักฐานผลรัน; test เดิม 15 รายการของ prototype ไม่ใช่ acceptance ของระบบจริง
- ห้ามอ้างว่าผ่าน runtime/free-tier/security/device/performance โดยไม่มีผลรันจริง

## 9. Git workflow และเอกสาร

- คง workflow ปัจจุบัน: local commits บน `main` + push ขึ้น `origin/main` ตามที่ผู้ใช้อนุญาต; commit เล็กและตรง scope
- ใช้ prefix แบบ conventional: `docs:`, `feat:`, `fix:`, `test:`, `refactor:`, `chore:`; ข้อความสรุปสิ่งที่เปลี่ยนและเหตุผลสั้น
- ก่อน commit: ตรวจ `git status`, tests/checks ตาม scope, `git diff --check`, และเอกสาร/STATUS/ADR ที่เกี่ยวข้อง
- ห้าม commit `.env`, secret, build output, `node_modules` หรือไฟล์ชั่วคราว; ไม่อ้าง commit/push ถ้ายังไม่ได้รันจริง
- การเปลี่ยน convention/architecture ให้บันทึก ADR หรืออัปเดตเอกสารนี้พร้อมเหตุผล; links ภายในใช้ relative path

## 10. Windows-only development

- เครื่องพัฒนาเป็น Windows ตามที่ผู้ใช้ยืนยัน; ใช้ pnpm/Node scripts ที่ cross-platform (หลีกเลี่ยง bash-only syntax/flags ใน package scripts)
- Local DB ใช้ Neon branch (5B) ผ่าน env/connection string — ไม่ต้องติดตั้ง Docker; ต้องแยก branch/env และไม่ใช้ข้อมูลจริง
- คำสั่งใน README ต้องใช้ได้บน PowerShell/cmd (และ CI Linux); หลีกเลี่ยง path separator แบบ hardcode

## 11. ลำดับ scaffold ที่เสนอ (ยังไม่เริ่ม)

1. ตรวจ Phase 0 gate/sign-off + registry/versions/license; สร้าง `package.json`, `tsconfig` strict, ESLint/Prettier, pnpm lockfile, `.env.example` (placeholder)
2. ตั้งโครง `src/app`, `src/features`, `src/components/ui`, `src/domain`, `src/server`, `src/lib`, `prisma/`, `e2e/`
3. ตั้ง Tailwind 4 + shadcn/ui (Base UI) + token/theme + Motion เฉพาะที่ใช้
4. ตั้ง Prisma + Neon dev branch (เมื่อผู้ใช้อนุญาต MCP/secret), migration/seed workflow
5. ตั้ง Vitest/Playwright/axe + GitHub Actions; อัปเดต README ตอน setup/running/testing
6. บันทึกผล/หลักฐานใน IT-001/STATUS; ยังไม่เริ่ม IT อื่นจน dependency/เงื่อนไขพร้อม

> **สถานะปัจจุบัน:** เอกสารนี้เป็นข้อตกลง conventions/scaffold ล่วงหน้า ยังไม่ได้สร้างไฟล์หรือรันคำสั่งใดจาก §11.
