# ADR-0109 — Motion backlog M1.6: Shared-element Card-to-Book (CSS/Motion FLIP)

วันที่: 2026-12-27
สถานะ: implemented + local checks + targeted browser smoke — committed 2026-12-27 (code `d7769ca`); ไม่มี migration/dependency ใหม่
เกี่ยวข้อง: [motion-requirements.md](../motion-requirements.md) §9, §10, §15.1, §15.5, §15.10 M1.6; [ADR-0106](0106-motion-tree-camera-root-group.md), [ADR-0108](0108-motion-tree-growing-roots-card-deal.md)

## Decision note (gate ก่อนเริ่ม)

- **เลือก: CSS/Motion FLIP + stored source rect + fallback (ไม่ใช้ View Transitions API)**
  - แนวทาง: ตอนผู้ใช้กด “เปิดโปรไฟล์และ Life Book” จากสมาชิกที่เลือกในผัง ให้เก็บ viewport rect ของ `.our-tree-card` ต้นทางไว้แบบ one-shot (sessionStorage + TTL 30s) แล้วหน้า Profile (`MemberProfileOverview`) ใช้ layout effect วัด rect จริงของ `MemberProfileHeaderCard` เป้าหมาย คำนวณ inverse FLIP transform (translate+scale ตาม center/size) เริ่มที่ตำแหน่งต้นทางแล้วปล่อยเป็น identity ด้วย CSS transition 360ms (`cubic-bezier(0.2, 0.8, 0.2, 1)`) — ใช้ Motion/CSS เดิมของโปรเจกต์ ไม่เพิ่ม dependency
  - Fallback ครบ: deep link/refresh/back-forward/ไม่มี rect/หมดอายุ/การ์ดซ่อนหรืออยู่นอกผัง → ไม่มี flight, ใช้ `MemberProfileBookExperience` entrance เดิม; reduced motion = consume intent แต่คงหน้า Profile นิ่ง (ไม่มี class/transition/flight); modifier/middle click ปล่อย native browser behavior (ไม่จับ rect)
  - **ไม่เลือก View Transitions API เป็นแนวทางหลัก** เพราะ Next App Router navigation เป็น async RSC fetch + React transition, ต้อง glue/experimental integration และ browser ที่ไม่รองรับ/reduced motion ก็ยังต้องมี fallback implementation อีกชุด; FLIP เดียวครอบคลุมทุก browser ได้ และสอดคล้อง decision ของ M1.3 (ADR-0106)

## การตัดสินใจ / การเปลี่ยนแปลง

- `src/features/members/utils/card-to-book-intent.ts` (+`.test.ts`):
  - types `CardToBookRect`, `TreeCardToBookIntent`; constants `CARD_TO_BOOK_DURATION_MS = 360`, `CARD_TO_BOOK_INTENT_TTL_MS = 30_000`
  - `storeTreeCardToBookIntent`: validate rect, round เป็น 2 ตำแหน่ง, เก็บ `sessionStorage` key `our-roots:card-to-book:${familyId}:${memberId}`
  - `captureTreeCardToBookIntent`: หา `.react-flow__node[data-id="${memberId}"] .our-tree-card`; ถ้า width/height > 0 เก็บ rect โดย clamp center เข้า viewport (เมื่อผู้ใช้เลื่อนลงไปที่แผงรายละเอียดจนการ์ดพ้นจอ จะเริ่มบินจากขอบจอใกล้สุดแทนที่จะ skip หรือกระโดดไกล); การ์ดที่ซ่อน (`display:none` ใน temporary view) width/height = 0 → ไม่เก็บ (fallback)
  - `consumeTreeCardToBookIntent`: อ่าน + ลบ key ทันที (one-shot), validate JSON/rect/TTL/clock skew
  - `buildCardToBookStartStyle({sourceRect, targetRect})`: center delta + non-uniform scale (`source.width/target.width`, `source.height/target.height`), opacity 0.78; คืน null ถ้า invalid หรือใกล้ identity มาก
  - `handleTreeCardProfileLinkClick(event, params)`: capture เฉพาะ plain left click ในแท็บเดิม (`button === 0`, ไม่มี meta/ctrl/shift/alt, `!defaultPrevented`); ไม่ `preventDefault` — anchor ทำงานเหมือนเดิม
- `src/features/members/hooks/use-card-to-book-flight.ts` + `src/features/members/components/member-profile-shared-card.tsx`:
  - `MemberProfileSharedCard` ครอบ `MemberProfileHeaderCard` ใน `MemberProfileOverview`; มี `data-card-to-book-target={memberId}` ไว้ตรวจ; ระหว่าง flight มี `data-card-to-book="flying"` + `data-card-to-book-phase` (`initial`/`settling`) และ class `our-card-to-book-flight` เฉพาะช่วง settling
  - layout effect ฝั่ง client: consume intent → ถ้า reduced motion หรือ rect ไม่ใช้ได้หยุด (static) → วัด target rect → `buildCardToBookStartStyle` → ตั้ง state `initial` (inline transform/opacity, ยังไม่ใส่ transition class → snap ไปตำแหน่งต้นทางก่อน paint) → หลัง 2 rAF เปลี่ยนเป็น `settling` (ใส่ class transition + style identity) → CSS transition 360ms; `transitionend` (`propertyName === "transform"`) หรือ timeout 440ms เคลียร์ state/class/style; cleanup ยกเลิก rAF/timer
  - `MemberProfileOverview` ใช้ `MemberProfileSharedCard` ครอบเฉพาะ header card; facts card/relatives/Life Book คงเดิม (Life Book cover ยังใช้ book-shell entrance เดิม — ไม่ใช่ shared element รอบนี้)
- `src/components/ui/button-link.tsx`: ขยาย `onClick` type ให้รับ `MouseEvent<HTMLAnchorElement>` (callers เดิมยังใช้ได้); `TreeMemberDetail` แนบ `handleTreeCardProfileLinkClick` กับปุ่ม “เปิดโปรไฟล์และ Life Book”
- CSS (`globals.css`): `.our-card-to-book-flight { position: relative; z-index: 3; transition: transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 360ms ...; will-change: transform; }`; ใต้ `prefers-reduced-motion: reduce` → `transition: none`
- Unit tests `card-to-book-intent.test.ts` (+4): FLIP transform math, invalid/identity null, one-shot store/consume, expired/malformed consume
- ไม่มี schema/API/migration/dependency ใหม่; ไม่ใช้ View Transitions API

## Evidence

- Unit: `pnpm test` → **274 passed / 47 skipped** (84 passed / 14 skipped files; +4 tests)
- Checks: `pnpm format:check`, `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build` ผ่าน
- Targeted browser smoke production build + dev DB — **desktop 1280×1000** (`smoke-motion-card-to-book.mjs`):
  - tree card ต้นทาง (`สมชาย`) rect 109×143 (zoom 0.667) → กด link “เปิดโปรไฟล์และ Life Book” → profile page:
  - event recorder: `transitionrun/start` (transform + opacity) duration `0.36s`, start matrix `matrix(0.24, 0, 0, 0.94, -166.08, -396.69)` (ย่อ+เลื่อนไปตำแหน่ง tree card), start rect `left=311, top=-79` (clamp center หลังเลื่อนหน้าไปที่แผงรายละเอียด), `transitionend` transform/opacity elapsed 360ms, target settle rect `left=288, top=274, 470×158`
  - หลังจบ: ไม่มี `data-card-to-book`/`data-card-to-book-phase`/`.our-card-to-book-flight`, computed transform `none`, opacity 1, intent ใน sessionStorage ถูกล้าง; main profile content axe 0 + overflow 0
  - **Fallback:** reload profile → 0 flight/transition events, ไม่มี attr/class; back ไป tree แล้ว forward กลับ profile → 0 flight events (ไม่ replay); reduced motion จาก tree → intent ถูก consume แต่ 0 transition/data attr/class และหน้า profile อยู่นิ่ง
  - no page errors
  - หมายเหตุ: full-page axe ที่ profile ยังพบ `label-content-name-mismatch` เดิมที่ account link ใน app shell (`aria-label` เป็น username แต่ไม่มี visible text เดียวกัน) — เป็น issue เดิมนอก scope; smoke จึง scope axe ที่ `main`
- Targeted browser smoke production build + dev DB — **mobile 390×844 touch** (`smoke-motion-card-to-book-mobile.mjs`):
  - tree card 127×165 → profile target 358×158; `transitionstart transform` 1 ครั้ง duration `0.36s`, start `matrix(0.37, 0, 0, 1.09, -72.53, -485.65)`; หลังจบไม่มี attr/class, intent ถูกล้าง, overflow 0, profile main axe 0; no page errors
- **ไม่ได้รัน:** full e2e/integration/axe/device/perf, Firefox/Safari/200% zoom; modifier/middle-click/new-tab behavior (logic guard เท่านั้น), profile entry จาก list/temporary view (ไม่มีการ์ดบนผัง → fallback), mobile reduced motion, bfcache back-forward โดยเฉพาะ (ทดสอบ full reload forward), Life Book cover shared element (คง book-shell entrance เดิม), real device frame rate

## สถานะ backlog

- ปิด §15.1 bullet “Shared-element Card-to-Book” (M1.6) และ decision gate ของ M1.6 (เลือก CSS/Motion FLIP + fallback; ไม่ใช้ View Transitions API)
- §10: เปิด Profile = Implemented (tree card → profile overview header card FLIP); §9 Life Comes Alive ยัง Partial สำหรับ morph ไปปกหนังสือ/เปิดเรื่องราวเต็มรูปแบบ
- ถัดไปใน M1: **M1.7 Outside-branch temporary view polish + canvas reduced-motion audit** → Memories/Life Book M2/M3 → Boards IT-013/014 + M4 → M5
