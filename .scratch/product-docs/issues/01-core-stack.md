# 01 — ตรวจสอบ stack หลัก เวอร์ชัน และ free-tier baseline

Type: research
Status: open
Blocked by: none
Created: 2026-12-17

## Question

ตรวจสอบเวอร์ชัน stable ณ วันที่ 2026-12-17, licenses, peer dependency constraints และ free-tier/quota ที่เกี่ยวกับ stack หลักของ Our Roots:

- Runtime/tooling: Node LTS ที่รองรับ, package manager, Next.js App Router, React, TypeScript strict
- UI: Tailwind CSS, shadcn/ui, Motion, React Hook Form, TanStack Query, Zod, `@xyflow/react`, `elkjs`, `react-konva` + `konva`, `zustand`
- Data/server: Prisma + Neon, `@neondatabase/serverless` ถ้าจำเป็น, Vercel Node runtime/Fluid compute/edge constraints ที่กระทบ Prisma
- Testing/QA: Vitest, Playwright, ESLint และ accessibility tooling ที่ใช้ร่วมได้
- ข้อจำกัด free tier ของ Vercel และ Neon ที่ควรรู้ก่อนออกแบบ (compute, storage, bandwidth, build, env)
- ระบุเวอร์ชันที่เข้ากันได้เป็นชุด, peer deps, ข้อจำกัดที่พบ และทางเลือกถ้ามี blocker; แยกข้อเท็จจริงจาก official docs กับ caveat/ราคาที่อาจเปลี่ยน

== โหมด: AFK ==
ทำโดย subagent เท่านั้น: ตรวจ official docs/pricing ปัจจุบัน บันทึกผลที่ `.scratch/product-docs/research/01-core-stack.md` แล้วเติม `## Answer` + ตั้ง `Status: resolved` โดยไม่แตะ `map.md` หรือ ticket อื่น

## Answer

<!-- เติมเมื่อ resolved -->
