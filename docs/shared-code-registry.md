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
| `getAuth` | `src/server/auth/config.ts` | util (server) | Lazy Better Auth singleton: Prisma adapter, username plugin, DB rate-limit, dual-session hook, public-signup guard handled by handler | — → Better Auth instance | `handleAuthRequest`, server auth helpers | `const auth = getAuth();` | 2026-12-23 |
| `handleAuthRequest` | `src/server/auth/handler.ts` | util (server) | Auth HTTP boundary: blocks public `/api/auth/sign-up/*` (404), enforces Origin/Referer on mutations, enforces session idle/absolute policy before Better Auth handler | `Request` → `Promise<Response>` | `src/app/api/auth/[...all]/route.ts`, future auth flows | `return handleAuthRequest(request);` | 2026-12-23 |
| `isAllowedAuthOrigin` | `src/server/auth/origin-guard.ts` | util (server) | Safe methods ผ่าน; mutation ต้องมี Origin/Referer ตรง allowlist (normalize origin) | `{method, origin, referer, allowedOrigins}` → `boolean` | `handleAuthRequest`, tests | `isAllowedAuthOrigin({ method, origin, referer, allowedOrigins })` | 2026-12-23 |
| `computeSessionPolicy` | `src/domain/auth/session-policy.ts` | util (domain) | คำนวณ absolute/idle expiry: remembered 30d/14d, non-remembered 12h/1h | `(rememberDevice, issuedAt: Date)` → `SessionPolicyWindow` | session store/tests | `computeSessionPolicy(true, issuedAt)` | 2026-12-23 |
| `evaluateSessionPolicy` | `src/domain/auth/session-policy.ts` | util (domain) | ตรวจ absolute ก่อน idle; คืน next idle (cap ที่ absolute) หรือ reason | `(policy, now: Date)` → `SessionPolicyEvaluation` | session store/tests | `evaluateSessionPolicy(policy, now)` | 2026-12-23 |
| `initializeSessionPolicy` | `src/server/auth/session-policy-store.ts` | util (server) | สร้าง/อัปเดต `SessionPolicy` จาก session ใหม่และปรับ `Session.expiresAt` เป็น absolute | `(db, {id, createdAt, expiresAt})` → `Promise<void>` | Better Auth session create hook | `await initializeSessionPolicy(db, session)` | 2026-12-23 |
| `enforceSessionPolicy` | `src/server/auth/session-policy-store.ts` | util (server) | ตรวจ idle/absolute ทุก request ที่มี session; หมดอายุลบ session ทันที; active เลื่อน idle | `(db, sessionId, now?)` → `Promise<SessionPolicyStatus>` | `handleAuthRequest` | `await enforceSessionPolicy(db, sessionId)` | 2026-12-23 |
| `issueRecoveryCodes` | `src/server/auth/recovery-codes.ts` | util (server) | ออก recovery codes 10 รหัส (≥128-bit), เก็บเฉพาะ SHA-256 hash, revoke ชุดเก่าแบบ atomic; plaintext คืนครั้งเดียว | `(db, userId, {count?, now?}?)` → `Promise<string[]>` | future recovery/invite flows | `const codes = await issueRecoveryCodes(db, userId);` | 2026-12-23 |
| `consumeRecoveryCode` | `src/server/auth/recovery-codes.ts` | util (server) | ใช้รหัสครั้งเดียวแบบ atomic (`updateMany` where usedAt/revokedAt null) | `(db, userId, code, now?)` → `Promise<boolean>` | future recovery flow | `const ok = await consumeRecoveryCode(db, userId, code);` | 2026-12-23 |
| `revokeRecoveryCodes` | `src/server/auth/recovery-codes.ts` | util (server) | เพิกถอนรหัสที่ยังไม่ถูก revoke ทั้งหมดของผู้ใช้ | `(db, userId, now?)` → `Promise<number>` | recovery/reset flows | `await revokeRecoveryCodes(db, userId);` | 2026-12-23 |

## ยังไม่มีรายการในกลุ่มนี้

- Shared hooks: ยังไม่มี (จะเริ่มเมื่อมี logic ฝั่ง client ที่ใช้ซ้ำ ≥2 ฟีเจอร์)
- Shared components (`src/components` / `src/components/ui`): ยังไม่มี (Phase 1 มีเฉพาะหน้า scaffold `src/app/page.tsx`; UI primitives จะเพิ่มเมื่อเริ่ม UI slice ใน Phase 2+)
- Shared domain schemas/types: ยังไม่มี (schema ปัจจุบันอยู่ใน `prisma/schema.prisma`; domain auth util `src/domain/auth/session-policy.ts` มี pure policy functions แล้ว; Zod schemas จะเพิ่มในฟีเจอร์แรกที่ใช้งาน)
- ฟังก์ชัน auth ภายในที่ยังไม่ลงทะเบียน (ใช้เฉพาะโมดูล auth): `createAuth`, `resetAuthCacheForTests`, `invalidOriginResponse`, `publicSignUpDisabledResponse`, `isFreshSession`, `isRememberedSessionLifetime`, `hashRecoveryCode`, `generateRecoveryCodes` — ใช้ภายใน `handler.ts`/`config.ts`/tests

## เอกสารที่เกี่ยวข้อง

- [coding-conventions.md](coding-conventions.md)
- [architecture-data-model-draft.md](architecture-data-model-draft.md)
- [api-contract.md](api-contract.md), [GLOSSARY.md](../GLOSSARY.md)
