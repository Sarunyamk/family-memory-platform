# Shared Code Registry — Our Roots

อัปเดต: 2026-12-23 — ทะเบียนกลางของ **shared util/function, shared hook และ shared component** ตาม [coding-conventions.md](coding-conventions.md) §4

## กฎการใช้และอัปเดต

- **ค้นก่อนสร้าง:** ก่อนสร้างฟังก์ชัน/component ใหม่ ให้ค้นไฟล์นี้และโค้ดเดิมก่อน; ถ้ามีอยู่แล้วให้ reuse/ต่อยอด ไม่สร้างซ้ำ
- **ลงทะเบียนทุกครั้ง:** เมื่อเพิ่ม/แก้/ลบ shared util/function, shared hook หรือ shared component ต้องอัปเดตตารางนี้ในงานเดียวกัน และส่งให้ผู้ใช้ตรวจก่อน commit
- **เกณฑ์ shared:** ใช้ตั้งแต่ 2 ฟีเจอร์ขึ้นไป หรือเป็น helper กลางของระบบ (env/db/auth/authz/audit/format/date/media/constants); helper ที่ใช้ภายในไฟล์เดียวไม่ต้องลงทะเบียน
- **1 ไฟล์ต่อ 1 ฟังก์ชันที่แชร์** (ตาม coding conventions); component ตระกูลเดียวกันที่คล้ายกันอยู่ในไฟล์เดียวได้
- คอลัมน์: `Name` (identifier จริงในโค้ด), `Path`, `Type` (`util`/`hook`/`component`), `Purpose`, `Input → Output / Props`, `Used by`, `Example` (ตัวอย่างสั้นที่ไม่ใส่ secret/ข้อมูลจริง), `Updated`
- ห้ามใส่ secret, connection string หรือข้อมูลผู้ใช้จริงในตัวอย่าง

## ทะเบียนปัจจุบัน

| Name | Path | Type | Purpose | Input → Output / Props | Used by | Example | Updated |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `parseServerEnv` | `src/server/env.ts` | util (server) | Validate server env ด้วย Zod; error บอกเฉพาะชื่อ field ไม่ echo secret | `source?: EnvSource` → `ServerEnv` (throw `Error` ถ้าผิด) | `getServerEnv`, tests | `parseServerEnv({ ...process.env })` | 2026-12-23 |
| `getServerEnv` | `src/server/env.ts` | util (server) | อ่าน/validate server env แบบ lazy และ cache หลังเรียกครั้งแรก; server-only ห้าม import ฝั่ง client | — → `ServerEnv` | server code ที่ต้องใช้ env | `const env = getServerEnv();` | 2026-12-23 |
| `getDatabaseUrl` | `src/server/env.ts` | util (server) | Validate/คืน `DATABASE_URL` สำหรับ Prisma adapter | — → `string` | `getPrisma`, DB scripts | `new PrismaNeon({ connectionString: getDatabaseUrl() })` | 2026-12-23 |
| `resetServerEnvCacheForTests` | `src/server/env.ts` | util (test helper) | ล้าง cache ของ `getServerEnv` ระหว่าง tests | — → `void` | future env tests | `resetServerEnvCacheForTests()` | 2026-12-23 |
| `getPrisma` | `src/server/db/prisma.ts` | util (server) | Singleton Prisma 7 client พร้อม `PrismaNeon` adapter | — → `PrismaClient` | server repositories/services | `const db = getPrisma();` | 2026-12-23 |

## ยังไม่มีรายการในกลุ่มนี้

- Shared hooks: ยังไม่มี (จะเริ่มเมื่อมี logic ฝั่ง client ที่ใช้ซ้ำ ≥2 ฟีเจอร์)
- Shared components (`src/components` / `src/components/ui`): ยังไม่มี (Phase 1 มีเฉพาะหน้า scaffold `src/app/page.tsx`; UI primitives จะเพิ่มเมื่อเริ่ม UI slice ใน Phase 2+)
- Shared domain schemas/types: ยังไม่มี (schema ปัจจุบันอยู่ใน `prisma/schema.prisma`; domain Zod schemas จะเพิ่มในฟีเจอร์แรกที่ใช้งาน)

## เอกสารที่เกี่ยวข้อง

- [coding-conventions.md](coding-conventions.md)
- [architecture-data-model-draft.md](architecture-data-model-draft.md)
- [api-contract.md](api-contract.md), [GLOSSARY.md](../GLOSSARY.md)
