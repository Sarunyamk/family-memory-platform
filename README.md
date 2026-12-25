# Our Roots — แพลตฟอร์มความทรงจำและผังครอบครัว

**Our Roots** (`family-memory-platform`) เป็นเว็บแอปสำหรับครอบครัวขนาดใหญ่หลายรุ่น ใช้บันทึกความสัมพันธ์ในครอบครัว ความทรงจำ รูปภาพ และวิดีโอ ให้ญาติทุกรุ่นดูและร่วมกันรักษาเรื่องราวของครอบครัวได้ โดยไม่ผูกบัญชีกับอีเมลหรือ LINE

> **สถานะโปรเจกต์ (อัปเดต 2026-12-25):** ✅ **Phase 0 gate ผ่าน** — v1 ข้อกำหนด/สัญญา API/โมเดลข้อมูล/ops/QA ถูก freeze ใน [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md) พร้อมหลักฐาน EV-001–EV-021. ✅ **Phase 1 Project Setup/scaffold เสร็จในระดับ local checks + CI** — Next.js 16.5.3 + TypeScript 6.0.3 strict + Tailwind 4 + Vitest + Playwright + GitHub Actions CI + `.env.example`. **กำลังทำ Phase 2–3 — Foundation + Family Tree:** IT-003–IT-012 foundation หลัก, real auth/app shell/members/profile/tree/relatives/Life Book และ IT-011 media foundation (Slice 1, 2A, 2B + R2 SigV4 fix + real R2/CORS proof) committed+pushed; **Member Management UI Slice 1–2 (ADR-0066/0067)** committed 2026-12-25 (`efeeb5d`/`42c4429`/`ee9b38e`) — create/edit member + ปฏิทินปี พ.ศ. + บังคับความสัมพันธ์เริ่มต้นตอนสร้างสมาชิก + หน้าจัดการความสัมพันธ์ในโปรไฟล์ (unit 189 passed/46 skipped, e2e 11 passed, real API/DB browser fixture ผ่าน); ยังไม่ deploy Vercel/Production DB/R2; runtime gates ตาม ADR-0046 §5; prototype เดิมเป็น mock เท่านั้น

## Project Overview

**ปัญหา:** เรื่องราวและความสัมพันธ์ของครอบครัวใหญ่หลายรุ่นมักกระจัดกระจายอยู่ตามแชต โทรศัพท์ และความจำของแต่ละคน ทำให้คนรุ่นหลังค้นหา/สานต่อประวัติครอบครัวได้ยาก และแอปทั่วไปมักบังคับสมัครผ่านอีเมล/LINE หรือมีค่าใช้จ่ายรายเดือน

**แนวทางของ Our Roots:**
- รวมผังครอบครัว โปรไฟล์สมาชิก และความทรงจำไว้ในพื้นที่เดียวของครอบครัว
- ให้สมาชิกทุกคนรวมผู้สูงอายุ/ผู้ใช้ทั่วไปสร้างและร่วมเพิ่มเนื้อหาได้ โดยมีสิทธิ์และ consent ที่ชัดเจน
- ใช้บัญชีที่ผู้ดูแลออกให้ (invite + passphrase + session) ไม่ต้องมีอีเมล/LINE
- ตั้งเป้าใช้งานฟรีในระดับบริการตั้งต้น (งบ 0 บาท) และออกแบบสำหรับครอบครัวใหญ่ 1 ตระกูล/กลุ่มย่อย โดยรองรับผู้แก้บอร์ดพร้อมกัน 10 คนในบอร์ดเดียว
- วางแผนทั้งเว็บและมือถือผ่านเบราว์เซอร์; เลือกและติดตั้ง stack แล้ว (TypeScript + Next.js full-stack, Neon/Prisma, Cloudflare R2, Vercel) ตาม [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md) — ฟีเจอร์ Phase 2 foundation อยู่ระหว่างพัฒนา (ยังไม่มี UI/Production deploy)

**สถานะปัจจุบัน:**
- ✅ Phase 0 — เสร็จ/ผ่าน gate 2026-12-23 → [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md); ข้อกำหนด/contract/schema/ops/QA v1 frozen; หลักฐาน Phase 0 อยู่ใน [proof-evidence-log](docs/proof-evidence-log.md) (EV-001–EV-021)
- **ขั้นถัดไป:** IT-011 Slice 1/2A/2B + R2 SigV4 fix + real R2/CORS proof committed+pushed (`e94568c`…`87d7058`; ADR-0062–0065) — **Member Management UI Slice 1–2 (create member, edit profile, BuddhistYearPicker, mandatory initial relationships, profile relationship manager)** committed 2026-12-25 (`efeeb5d`/`42c4429`/`ee9b38e`; ADR-0066/0067; unit 189 passed/46 skipped, e2e 11 passed, browser fixture ผ่าน create/edit/relations/warning/conflict/delete/restore, mobile axe 0/overflow 0) → Member UI Slice 3 (image picker on create, generation/helper/custodian/sibling order/delete-restore) → Life Book Memories (IT-015) / Boards → IT-011 Slice 2C consent hold/cleanup (เมื่อตัดสินใจ retention/consent flow) → deploy migrations production/proof + HEIC/device proof; runtime gates (Vercel/Production DB/R2/Ops20) ยังเปิด — ดู [STATUS](docs/STATUS.md), [PROGRESS](docs/PROGRESS.md), [ADR-0066](docs/adr/0066-member-management-ui-create-and-edit-profile.md), [ADR-0067](docs/adr/0067-member-relationship-management-and-mandatory-initial-relationships.md)
- Prototype ปัจจุบันเป็น HTML/CSS/JavaScript mock ที่เก็บข้อมูลใน `localStorage` ของเบราว์เซอร์ ใช้ดูแนวทาง UI เท่านั้น ไม่ใช่ระบบจริง

## Features

สถานะ: เอกสารวางแผน/ข้อกำหนด v1 freeze แล้ว; implementation อยู่ระหว่าง Phase 2 Foundation (auth/family/audit/media foundation บางส่วน) — UI และฟีเจอร์ส่วนใหญ่ยัง planned

| หมวด | ความสามารถที่วางแผน |
| --- | --- |
| ผังครอบครัว/Member | IT-008 commit แล้ว (`297d61f`…`f3e75b5`): Member Profile (ชื่อเล่น+ปีเกิด พ.ศ./ไม่ทราบ, รูป portrait/card), Profile Owner/Custodian/Helper, bind owner ตอน invite redeem, ผัง parent-child/partner, sibling order, generation + override, tree root Family/Group, soft delete/restore 30 วันแบบ blind metadata |
| อ่านผัง/Tree layout (IT-009 3A) | Commit แล้ว (`eea8862`…`d6dd46d`): `GET /api/families/{familyId}/tree` — family/group branch context (root+descendants+partners, ไม่ขยายฝั่ง partner), shared deterministic layout positions, safe card projection/no signed URL, root unset 200 empty, strict query/auth; 300/1,000 คน 10 รุ่น fixture + local benchmark (p95 local ยังไม่ผ่านเป้า 800ms เพราะ RTT); ยังไม่มี UI/React Flow renderer |
| UI slice 0 (IT-009 3B) | Commit แล้ว (`aa5df99`…`c3549de`, CI `51557138611`): Modern Heritage 2.0 tokens (`globals.css` + Tailwind 4), Noto Sans/Serif Thai เป็นไฟล์ TTF variable ใน `src/assets/fonts/` + OFL + `next/font/local` (`src/lib/fonts.ts`), shared primitives `Button`/`ButtonLink`/`Card`/`TextField`/`Badge`/`FilterChip`/`Skeleton`/`EmptyState`, responsive app shell แยกส่วนประกอบ `AppShell` → `Header` + `DesktopRail` + `BottomNav` + `SkipLink` (+ `HeaderBrandLink`/`DesktopBrandLink`/`BrandMark`/`FamilyChip`/`AccountAvatarLink`/`AccountLink`/`AccountAvatar`/`NavIcon`/nav links), class maps/constants แยกไฟล์, preview feature `src/features/ui-preview/**` หน้า `/preview/ui`; unit 96 passed, build, e2e 4 passed (axe mobile/desktop 0 violations, no overflow 360/390/768/1440); ยังไม่มี dark mode/mascot motion |
| UI slice 1 (IT-009 3B) | Commit แล้ว (`bdd05bd`…`0d86271`, CI `51559136430`): `src/features/members/**` — Member list/search (ค้นชื่อเล่น/ฉายา, กรองรุ่น/สถานะชีวิต, reset), `MemberProfileCard` (สถานะ/รุ่น/ปีเกิด พ.ศ. หรือไม่ทราบปีเกิด/override-conflict/owner label), loading/empty/error/no-permission/no-results states; preview `/preview/ui/members` + `/loading`, `/empty`, `/error`, `/no-permission`; unit 99 passed, build, e2e 7 passed (axe 0 violations ทุก state, no overflow 360/390/768/1440) |
| UI slice 2 (IT-009 3B) | Commit แล้ว (`e9374de`…`152cac3`, CI `51560600816`): `src/features/members/**` profile detail (header card + ข้อมูลส่วนตัว + ครอบครัว/ญาติ + `build-member-profile-detail-view`), Life Book section (การ์ดความทรงจำ/empty/loading/error), profile overview/relatives/Life Book components; preview `/preview/ui/members/profile` + `/loading`, `/empty-life-book`, `/error`; unit 100 passed, build, e2e 10 passed (axe 0 violations ทุก state, no overflow 360/390/768/1440) |
| UI slice 3 preview (IT-009 3B) | Commit แล้ว (`79ced7c`…`83ad98b`, CI `51563054525`): `src/features/auth/**` preview forms/states + preview shell/nav, routes `/preview/auth/**` (9 หน้า); unit 100 passed, e2e 14 passed; **เลิกใช้/ลบแล้ว** แทนที่ด้วย real auth feature (ADR-0056) |
| Real auth feature (IT-009 3B) | Commit แล้ว (`5352524`…`c256be3`, CI `51570945606`; ADR-0056): `/login`, `/invite`, `/recovery`, `/` session-aware + sign-out, shared API envelope helpers + `getViewerSession`; preview auth เดิมถูกลบ; unit 113 passed, e2e 16 passed, full-stack real check dev DB ผ่าน |
| Real app shell + Members/Profile/Life Book (IT-009 3B) | Committed `d28a149`, `d752f55`, `3635bc3`, `6fff8a2`, `4177819`, `29d52b9` + CI `51593306218` (ADR-0057): `GET /api/me`, `/account`, `/families/[familyId]/members` (server initial + client API search/filter/load-more), `/families/[familyId]/members/[memberId]` (profile facts/relatives/Life Book empty), AppShell nav home/members + FamilyCard tree link, loading/error states, preview ทั้งหมดถูกลบ; unit 122 passed/38 skipped, targeted integration, build, e2e 9 passed, full-stack real check dev DB ผ่าน + แก้ mobile header overflow |
| Passphrase policy (2026-12-24) | Committed `3d853bc` (+ docs `29d52b9`) + CI `51593306218` (ADR-0058): รหัสผ่านภาษาอังกฤษ printable ASCII เท่านั้น 8–128 ตัวอักษร ไม่รับไทย/Unicode อื่น, blocklist/variety, ตรวจ client+server (login 401 generic / change-password 422 / invite redeem 422), อัปเดต fixtures เป็นอังกฤษ; unit 124 passed/39 skipped, auth integration 6/6, invitations integration 7/7, e2e 9 passed |
| Real Family Tree UI (IT-009 3B, 2026-12-24) | Implement + local checks แล้ว รอตรวจ/commit (ADR-0059): `/families/[familyId]/tree` — `loadTreePageData` + `readFamilyTree` (family root context); React Flow renderer ใช้ server positions (custom member node, subtype dash/label/arrow edges, legend 8 รายการ, readable relationship summaries), controls ซูม/พอดีจอ/root + viewport persistence ต่ออุปกรณ์ + initial root-centered zoom 0.75 บนจอแคบ, search visible branch + focus, list view + filters generation/lifeStatus + ดูในผัง/profile links, hidden-member note + members link, root-unset state + root setter PUT `/tree/root` (Idempotency-Key + expectedTreeRevision) + เปลี่ยน root; nav `แผนผัง` + FamilyCard link; unit 133 passed/39 skipped, e2e 9 passed (signed-out tree redirect), build ผ่าน, full-stack dev DB fixture (11 members/3 gen, 9 visible/2 hidden/13 edges, mobile 390, root set 200, axe 0) | — **revision 2026-12-24:** `TREE_LAYOUT_METRICS` 156×204; portrait paper-cut placeholder cards + Thai pip + root mark + memorial star/life years; dotted paper stage + floating hint/round controls/zoom % + legend strip; grouped list; shared `AtteeMascot` + motion tokens + button/chip squash + card entrance/hover tilt/selected spring + view switch morph + save checkmark; unit 151 passed, full-stack hover/reduced-motion/root-save/axe 0 (desktop+mobile); ภาพจริงยังรอ IT-011; motion อื่น Planned ตาม [motion-requirements.md](docs/motion-requirements.md) — **Group branch/root UI 2026-12-24 (working tree รอตรวจ):** `?group=<groupId>` + `TreeBranchSwitcher` + group-scoped loader/root setter (`PUT .../groups/{groupId}/tree/root`) + แยก viewport/fold storage `family`/`group:<groupId>`; unit 151 passed/39 skipped (+5); browser fixture: group unset → set root PUT 200 → 4 nodes, reload, group fold 2 nodes/badge, axe 0 desktop/mobile, unknown/malformed group not-found, signed-out deep link คง query group; รายละเอียด [ADR-0059](docs/adr/0059-real-family-tree-ui-react-flow-and-root-setter.md) §Revision — **Committed+pushed 2026-12-24:** `662f89f` shared motion/Attee, `c8668f9` interactive tree + folding + group branch/root, `417b5fd` docs; **working tree รอตรวจ:** outside-branch temporary view + conflict check (unit 151 passed/39 skipped; browser temp view desktop/mobile/group axe 0, zoom/selection/root คงเดิม, 409 conflict notice+refresh) — ยังเหลือ visual/motion polish, IT-011, perf proof, relation edit UI — **Polish pass 2026-12-24 (working tree รอตรวจ/ยังไม่ commit, ADR-0060):** `PageTransition` root template + `ScrollReveal` + `NavActiveIndicator` layoutId morph, `BranchingRootsLogo` + home `HomeStory` scroll reveal, login `LoginDoorWelcome` CSS 3D doorway (reduced static), profile `MemberProfileBookExperience` + `member-book-shell`/`member-book-page`, Attee empty states; e2e +2 → 11 passed; unit 151 passed/39 skipped; browser fixture axe 0/no overflow ทั้ง desktop/mobile; ยังเหลือ cross-route shared element, page flip IT-015, IT-011, perf/device proof
| IT-011 Slice 1 — Profile images (2026-12-25) | Committed+pushed `e94568c`…`d4bb036` (ADR-0062; `next/image` `fill`+`unoptimized`): `MediaImage`/signed access cache + `MemberAvatar` + tree portrait real image + `MemberImageManager` (consent/AI, validate, initiate→PUT→complete→set image, two-step delete, blob preview, revision sync, mascot uploading/saving/success/error); backend เดิมไม่แก้; unit 162 passed/39 skipped (+7), e2e 11 passed, format/lint/typecheck/build ผ่าน; browser fixture (seeded media + mocked R2) profile/list/tree แสดงรูปจริง, upload/delete flow ผ่าน, axe 0/overflow 0/no page error; ยัง Planned Slice 2 library/reuse/hide/cleanup + real R2/HEIC proof |
| IT-011 Slice 2A — Media library/reuse/metadata/hide-unhide (2026-12-25) | Committed+pushed `3ba2a12`…`981a5e8` (ADR-0063): `media-library` service + list/detail/PATCH/hide/unhide routes (library = Family-wide member profile media only; hidden manager-only; K2 hide/unhide; consentHold blocks edit/unhide), `/families/[familyId]/media` page + explorer/detail panel/grid/toolbar, `MediaLibraryPicker` reuse in profile manager, `FamilyCard` คลังสื่อ link, shared `sendJsonEnvelope`; unit 166 passed/43 skipped (+4), integration 4 passed, e2e 11 passed, format/lint/typecheck/build ผ่าน; browser fixture (mocked signed access only) library desktop/mobile axe 0/overflow 0, real 409 conflict banner/input preserved/latest, save/hide/unhide revisions, picker reuse PUT 200 + member/list/tree image, no page errors; Planned Slice 2B duplicate-choice/consent workflow/cleanup + real R2/HEIC proof |
| IT-011 Slice 2B — Duplicate detection/choice (2026-12-25) | Working tree รอตรวจ/ยังไม่ commit (ADR-0064; migration `20261225030000_it011_media_input_sha256`): `Media.inputSha256` + index; `complete` คืน `duplicate_choice_required` + candidate list (member profile exact hash, ready/visible/no hold, limit 5; เก็บ temp/reservation รอเลือก), route `POST .../media-uploads/{uploadId}/duplicate-choice` (K2; use_existing ตรวจ hash/สิทธิ์ซ้ำ→cancel upload+release reservation→คืน mediaId เดิม, upload_new complete ต่อ+audit), replay guards ตรวจสิทธิ์/visibility; UI duplicate prompt ใน `MemberImageManager` (thumbnail/ชื่อ/วันที่, `ใช้รูปเดิม`/`อัปโหลดเป็นรูปใหม่`/`ยกเลิก`, blob preview/mascot), request utils/types; unit 166 passed/46 skipped, integration duplicate 3 passed + media library 4 passed, e2e 11 passed, format/lint/typecheck/build ผ่าน; browser fixture (real set-image; upload/choice/access mocked) prompt→use_existing revision 1→2, upload_new revision 2→3, cancel, axe 0/overflow 0/no page errors; Planned 2C consent hold flow/cleanup/audience + real R2/HEIC proof + production/proof migration deploy |
| Member Management UI Slice 1 — Create/Edit profile + Buddhist year picker (2026-12-25) | Committed 2026-12-25 (`efeeb5d`/`42c4429`/`ee9b38e`; ADR-0066): `/families/[familyId]/members/new` (gated `graph.manage`) + `/members/[memberId]/edit` (gated `resolveProfileEditPermission`) + `loadMemberEditPageData`; `MemberProfileForm` + `useMemberProfileForm` (RHF/zod, explicit birth known/unknown + `BuddhistYearPicker` ปฏิทินปี พ.ศ. decade grid + manual fallback, death≥birth, optional text→null, `TextAreaField`, request utils via `sendJsonEnvelope`); duplicate nickname warning+confirm; edit 409 conflict banner latest summary + preserve input + adopt-latest / explicit overwrite; mascot states; CTA list/profile; backend IT-008 reused unchanged; unit 189 passed/46 skipped current combined changes (+13 for Slice 1+year picker relative to prior 166: schema 4, form helpers 5, conflict parser 2, Buddhist year helpers 2; +10 more for Slice 2 relationship helpers 9 + year base 1), e2e 11 passed, format/lint/typecheck/build ผ่าน; browser fixture real API/DB verified create/duplicate/edit/conflict, mobile axe 0/overflow 0/no page errors |
| Member Management UI Slice 2 — Mandatory initial relationships + profile manager (2026-12-25) | Committed 2026-12-25 (`efeeb5d`/`42c4429`/`ee9b38e`; ADR-0067): หน้า `/members/new` บังคับความสัมพันธ์เริ่มต้นอย่างน้อย 1 รายการก่อนสร้างสมาชิก (ยกเว้นสมาชิกแรก) + `POST /members` → sequential `POST /relationships` (treeRevision ล่าสุด, warning `CONFIRM_REQUIRED` confirm, partial-state retry ไม่สร้างสมาชิกซ้ำ, conflict อ่าน revision ล่าสุด); `/members/[memberId]/relationships` + `loadMemberRelationshipsPageData` + `MemberRelationshipsManager` (add/edit subtype-role-partner years/delete/restore Owner-SA, warning panel, conflict banner+refresh, snapshot sync); CTA `จัดการความสัมพันธ์` ในหน้าโปรไฟล์; backend IT-008 เดิมไม่แก้; unit 189 passed/46 skipped, e2e 11 passed; browser fixture real API/DB verified initial required/warning/partial state, manager edit/add/delete/restore, 409 conflict→refresh→retry, duplicate nickname regression, mobile axe 0/overflow 0/no page errors; cleanup คืน fixture 11 members/treeRevision 3; Planned: generation/helper/custodian/sibling order/member delete-restore + image picker on create |
| Animation System expansion (2026-12-25) | Working tree รอตรวจ/ยังไม่ commit (ADR-0061): `MOTION_LEVELS`/`MOTION_MOODS`, ambient backdrop + pause hook + tree leaves + home clouds, `HomeScrollStory` 4 scenes (tree pathLength, album, timeline, 3D book + film strip) reverse ได้ + mascot finale, Mascot Behavior System 14 states + accessories + interactive/blink/pause, expanded `motion-requirements.md` + DoD; unit 155 passed/39 skipped, browser axe 0/overflow 0/reduced static/no page errors; ยัง Planned tree layout interpolation/shared-element/page curl/physical interactions/device perf |
| Life Book | IT-008 commit แล้ว (`297d61f`…`f3e75b5`): `GET .../members/{memberId}/life-book` คืน profile + การ์ด Memories เรียง Event Date ล่าสุดก่อน/unknown ท้าย พร้อม cursor ผูก actor/scope; Memories/แท็ก/consent จริงยังรอ IT-015 (resolver ค่าเริ่มต้นว่าง) |
| Memory Boards | กระดานความทรงจำประจำ Family, ธีม 3 แบบ, วัตถุ 5 ชนิด (รูป/ข้อความ/โน้ต/แท็กสมาชิก/สติ๊กเกอร์), reaction, archive/delete, Undo/Redo และการแก้ร่วมกันแบบ realtime |
| Memories | เรื่องเล่าแบบอัลบั้มหรือภาพเป็นฉาก, รูป/วิดีโอ, หมวด 3 ธีม/2 รูปแบบ, ผู้ชม Family หรือกลุ่มย่อย, publish/unpublish/archive/delete, Like, self-untag และ consent |
| Media | IT-010 commit แล้ว (`c801135`…`d6c9ff9`): ภาพนิ่ง JPEG/PNG/WebP/HEIF-HEIC (≤20MB → ฉบับเว็บ JPEG/PNG ≤2048px/≤2MB strip EXIF/GPS), วิดีโอ MP4 H.264/AAC ≤100MB/≤10นาที + poster/thumbnail (ไม่ transcode), private R2 signed URL (60 วิ); IT-012 commit แล้วเพิ่ม storage reservation/cap กับ upload; IT-008 เพิ่ม Member profile media context route (`.../members/{memberId}/media-uploads`); ยังไม่มี library/reuse/hide-unhide/consent hold (IT-011) |
| Quotas/storage | IT-012 commit แล้ว (`2102bae`…`3f031f4`): Quota/QuotaRequest (ค่าเริ่มต้น 5/5/5, คำขอ pending เดียว, อนุมัติ/ปฏิเสธ/ยกเลิก/ปรับตรง, quota.manage capability), StoragePool/StorageReservation (Family shared bytes, reserve/commit/pending cleanup 24 ชม., system cap env optional, SA storage cap, reconcile hook); count usage จาก Board/Memories/Capsule ยังรอโมดูลจริง |
| On This Day (เว็บ) | ย้อนดูความทรงจำในวัน/เดือนเดียวกันตาม timezone ของ Family พร้อมซ่อนเฉพาะตัว; LINE อยู่นอก scope รุ่นแรก |
| Time Capsule | เก็บข้อความ/รูป/วิดีโอส่งถึงผู้รับในอนาคต, ผู้รับต้องเป็น User ใน Family, ล็อกหลังถึงกำหนด, แจ้งเตือนบนเว็บและ acknowledgement ต่อผู้รับ |
| บัญชี/Session | Invite รายคน + activation code + passphrase, จำเครื่อง/ไม่จำเครื่อง, recovery codes, ระงับ/เปิดใช้บัญชี, หลาย Family ผ่าน creation grant |
| สิทธิ์/ความเป็นส่วนตัว | Roles 7 แบบตาม scope, capability override/deny เฉพาะงานบริหาร, consent, export/ลบ/ซ่อน/แก้ข้อมูล, blind restore, retention/audit |

รายละเอียดข้อกำหนด: [Requirements](docs/requirements.md) · [Glossary](GLOSSARY.md) · [ADRs](docs/adr/)

## Tech Stack

> **ยืนยันแนวทางแล้ว 2026-12-22** — [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md) · [Tech Stack](docs/tech-stack.md) · [Coding Conventions](docs/coding-conventions.md); Phase 0 gate ผ่าน + Phase 1 scaffold เสร็จ (2026-12-23) → มี `package.json`/`pnpm-lock.yaml`/source code เบื้องต้นแล้ว; **Phase 2 Foundation กำลังทำ** (IT-003 schema เสร็จ; ยังไม่ deploy/เชื่อม production DB/R2)

| ชั้น | แนวทางที่ยืนยัน |
| --- | --- |
| ภาษา/Framework | TypeScript strict + Next.js (App Router) full-stack single app — client และ server |
| Hosting/Runtime | Vercel Hobby (Node runtime) + pnpm/Node.js LTS (ตรวจ pin ตอน scaffold) |
| Database/ORM | Neon Postgres + Prisma 7 (local/dev DB = Neon branch ผ่าน MCP/env — ไม่ใช้ Docker) |
| Auth | Better Auth 1.7.31 บน DB เดียวกัน + ตาราง invite/activation/recovery ของเราเอง; IT-004 auth foundation (public signup disabled, Origin guard, shared DB rate-limit, dual session policy, recovery codes) + IT-005 invite flow (SA/Owner invite, inspect/redeem/decline, revoke/reissue, attempts/expiry/single-use, audit, public rate-limit) commit แล้ว (`708e593`) |
| Family/roles | IT-006 commit แล้ว (`711810c`…`87c4696`): Family creation + creation grants, settings/context, membership roles, owner/last-owner, Family invariant (Active User ≥1 Family), groups + group owner transfer/leave, capability catalog/evaluation/overrides, admin status/platform-role/last-SA guard |
| Audit/idempotency | IT-007 commit แล้ว (`31992bb`…`0e015c3`): audit changeSummary redaction (write/read), scoped audit read APIs (`/api/families/{familyId}/audit`, `/api/admin/audit`), signed scope-bound cursor, Idempotency-Key K1/K2 engine ครอบทุก K2 mutation + cleanup hook, Better Auth error envelope + requestId |
| Storage/Media | Cloudflare R2 (private) + Sharp/FFmpeg/ffprobe → IT-010 commit แล้ว: R2 SigV4 adapter (zero dependency) + in-memory fake, image/video pipeline/limits/readiness, upload complete/retry/cancel/status + access URL; IT-012 commit แล้ว: storage reservation/cap กับ upload + reconcile; IT-008: Member profile media upload context + authorization; ต้องพิสูจน์ R2 จริง/device/free-tier/license |
| Realtime | Cloudflare Durable Objects + WebSocket (server-authoritative; ต้องพิสูจน์ capacity/revoke) |
| UI/state/testing | React 19 + Tailwind CSS 4 + shadcn/ui (Base UI) + Motion + RHF/Zod + TanStack Query + Zustand + React Flow/ELK + react-konva/Konva; Vitest + Playwright + axe + GitHub Actions; ESLint + Prettier |
| Jobs | Vercel Schedules (public beta) + `waitUntil` |
| Prototype | HTML + CSS + JavaScript (Vanilla) แบบ static + `localStorage` ไม่มี build step (ไม่ใช่ stack production) |

รายละเอียดและข้อที่ยังต้องพิสูจน์: [docs/tech-stack.md](docs/tech-stack.md) §5 · [open questions](docs/open-questions.md) · [STATUS](docs/STATUS.md)

## Prerequisites

**สำหรับอ่าน/พัฒนาเอกสารรอบนี้:**
- Git
- Text editor หรือ Markdown viewer ใดก็ได้ (ไม่บังคับ)

**สำหรับลอง Prototype:**
- เบราว์เซอร์รุ่นใหม่ (Chrome, Edge, Firefox หรือ Safari) รองรับ JavaScript และ `localStorage`
- Node.js (ถ้าต้องการรัน prototype tests) — ใช้ `node --test` ที่มีในตัว ไม่ต้องติดตั้ง dependency เพิ่ม

**สำหรับพัฒนาเว็บแอปจริง (Phase 1 — scaffold แล้ว):**
- Windows/macOS/Linux + Git
- Node.js 24 (ทดสอบด้วย `v24.21.0`) และ pnpm `12.25.1` (ระบุใน `package.json`)
- ไม่ต้องใช้ Docker — เมื่อเริ่มเชื่อม DB ให้ใช้ Neon branch/connection string ผ่าน `.env.local`
- บัญชีผู้ใช้ถือเอง (Vercel Hobby, Cloudflare, Neon) และจะเชื่อมเมื่อพร้อมตั้งค่า env/ทรัพยากรจริง; repo นี้ไม่มี secret
- รายละเอียด dependency/เวอร์ชันที่ทดสอบอยู่ใน [docs/tech-stack.md](docs/tech-stack.md)

## Installation

**Clone repository:**
```bash
git clone https://github.com/Sarunyamk/family-memory-platform.git
cd family-memory-platform
```

**ติดตั้ง dependencies (เว็บแอปจริง):**
```bash
corepack enable
corepack prepare pnpm@12.25.1 --activate
pnpm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
```
- `pnpm-lock.yaml` ถูก commit แล้ว; ใช้ `pnpm install --frozen-lockfile` ใน CI
- `ffmpeg-static` จะดาวน์โหลด binary ตามแพลตฟอร์มตอน install (ต้องมีอินเทอร์เน็ต) และ `prisma`/`sharp` อาจต้องใช้ build script ที่อนุมัติใน `pnpm-workspace.yaml` แล้ว
- ไฟล์ `.env.local` ต้องไม่ถูก commit; ใส่ secret/connection string จริงเฉพาะในเครื่อง/ผู้ให้บริการ
- Prototype และ tests เดิมยังเปิดได้ทันทีหลัง clone (ไม่ต้องใช้ dependency ของเว็บแอป)

> หมายเหตุ: Phase 1 — Project Setup สร้าง scaffold เบื้องต้นแล้ว (Next.js 16.5.3 + TypeScript strict + Tailwind CSS 4 + Vitest + Playwright + GitHub Actions); ฟีเจอร์จริงเริ่มใน Phase 2 เป็นต้นไป

## Configuration

- **Environment variables / secrets:** ดูรายการ placeholder ทั้งหมดใน [`.env.example`](.env.example); คัดลอกเป็น `.env.local` หรือ `.env` แล้วกรอกค่าจริงในเครื่อง/ผู้ให้บริการเท่านั้น (ห้าม commit `.env*` ยกเว้น `.env.example`; ห้ามใส่ secret ใน client/log) — `.env` ถูก ignore โดย `.gitignore`; Next.js และ `prisma.config.ts` อ่าน `.env.local` ก่อนแล้วจึงอ่าน `.env` โดยค่า env จากระบบปฏิบัติการยังมี precedence สูงสุด
  - `NEXT_PUBLIC_APP_URL`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BACKUP_PREFIX`, `BACKUP_ENCRYPTION_KEY_BASE64` (และ `FFMPEG_PATH`/`FFPROBE_PATH` ถ้าต้องการ override)
- **Database (Phase 2 Foundation):**
  - Schema: [`prisma/schema.prisma`](prisma/schema.prisma) (generated client ที่ `src/generated/prisma` — ไม่ commit; `pnpm install`/`pnpm db:generate` สร้างให้)
  - Migration: `prisma/migrations/20261223000000_init_core` (check constraints + append-only triggers สำหรับ `audit_event`/`deletion_ledger`) + `20261224000000_it010_media_foundation` (media_upload/media/media_variant/media_reference + enums; commit แล้ว) + `20261224010000_it012_quotas_storage` (quota/quota_request/storage_pool/storage_reservation + enum/check constraints; commit แล้ว) + `20261224020000_it008_members_tree` (member/profile_helper/relationship/generation_state/sibling_order/tree_root + enum/check constraints + invitation memberId FK; committed `f3e75b5`) + `20261224030000_it009_tree_root_scope_unique` (TreeRoot unique เป็น `(familyId, scopeKey)` ให้หลาย Family ตั้ง family root ได้; apply `foundation_dev` แล้ว; รอตรวจ/commit)
  - คำสั่ง (ต้องมี `DATABASE_URL` ของ dev branch/DB แยกใน `.env.local`/`.env` หรือ env ระบบ; `prisma.config.ts` อ่าน `.env.local` แล้ว `.env`):
    ```bash
    pnpm db:generate     # prisma generate
    pnpm db:migrate      # prisma migrate deploy
    pnpm db:seed         # ตรวจการเชื่อมต่อแบบ idempotent (ยังไม่ seed ข้อมูลผู้ใช้จริง)
    ```
  - Integration invariants (ต้องมี DB ทดสอบแยก + `RUN_DB_TESTS=1`): `RUN_DB_TESTS=1 pnpm test:integration` — บน PowerShell ใช้ `$env:RUN_DB_TESTS="1"; pnpm test:integration`; test รันใน transaction แล้ว rollback ไม่ทิ้งข้อมูล
  - ฐานข้อมูล dev ที่ใช้ตรวจรอบนี้คือ `foundation_dev` ใน Neon proof project (แยกจาก production; ไม่มี secret ใน repo); production/staging DB จะตั้งเมื่อพร้อม deploy
- **External APIs:** ยังไม่มีการเชื่อมต่อ API ภายนอก/MCP ในโค้ดแอป; Cloudflare R2/Durable Objects, Neon และ Vercel จะตั้งค่าเมื่อพร้อมและผู้ใช้อนุญาต; ไม่มี paid plan/อัปเกรดอัตโนมัติ (แนวทาง ops/backup อยู่ใน [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md))
- **Prototype:** ไม่ต้องตั้งค่าใด ๆ; ถ้าต้องการรีเซ็ตข้อมูล mock ให้ล้าง site data/localStorage ของเบราว์เซอร์ใน origin ที่เปิด (ระบบไม่ auto reset ข้อมูลผู้ใช้)

## Running the Project

**เว็บแอปจริง (Phase 1 scaffold):**
```bash
pnpm dev                          # http://localhost:3000
pnpm build && pnpm start          # production build + start
pnpm lint
pnpm typecheck
pnpm test                         # Vitest unit tests
pnpm format:check                 # Prettier check
pnpm test:e2e                     # ต้อง build ก่อน; Playwright Chromium (ติดตั้ง browser ด้วย pnpm exec playwright install chromium)
```
- Health check: `GET /api/health` → `{ ok: true, service: "family-memory-platform", time: "..." }` (หน้านี้ยังไม่แตะ DB/R2)
- ฟีเจอร์จริง (auth/Family/tree/media/boards) ยังไม่ implement ใน Phase 1; จะเริ่ม Phase 2 ตาม [Roadmap](docs/roadmap.md)

**Prototype (mock ที่มีอยู่):**
- เปิดไฟล์ [`prototype/index.html`](prototype/index.html) ด้วยเบราว์เซอร์โดยตรง (ใช้ hash route เช่น `prototype/index.html#/boards`) หรือเสิร์ฟโฟลเดอร์ repo/prototype ด้วย static file server ที่มีอยู่
- Prototype ไม่มี backend, auth จริง หรือ realtime multi-client; ข้อมูลเก็บใน `localStorage` ของเบราว์เซอร์
- วิธีลองและข้อจำกัดโดยละเอียด: [prototype/README.md](prototype/README.md)

**รัน Prototype tests (ไม่ต้องติดตั้ง dependency):**
```bash
node --test prototype/tests/board-space.test.cjs
```

## Project Structure

| Path | หน้าที่ |
| --- | --- |
| `docs/` | ข้อกำหนดปัจจุบัน (v1 frozen), ADRs, สัญญา API, แผน ops/QA และเอกสารประกอบ |
| `docs/adr/` | Architecture/Product Decision Records (ADR-0001–0050) |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` | dependency/scripts ที่ pin แล้ว (Next.js 16.5.3, React 19.3.1, TypeScript 6.0.3, Prisma 7.10.1, Better Auth 1.7.31, Vitest, Playwright, ffmpeg-static 5.3.0) |
| `src/app/` | Next.js App Router (layout/page/globals.css + `/api/health`) — จุดเริ่มฟีเจอร์ใน Phase 2 |
| `tests/e2e/` | Playwright smoke test (`smoke.spec.ts`) |
| `.github/workflows/ci.yml` | CI พื้นฐาน: install → lint → typecheck → test → build |
| `.env.example` | รายการ env placeholder (ไม่มี secret จริง) |
| `prisma/` | `schema.prisma` (core foundation S1–S11 + media foundation + quotas/storage + members/tree), migrations `20261223000000_init_core`, `20261224000000_it010_media_foundation`, `20261224010000_it012_quotas_storage`, `20261224020000_it008_members_tree`, `seed.mts` (connectivity check) |
| `src/server/` | server-only code: `env.ts` (Zod validation), `db/prisma.ts` (Prisma 7 + Neon adapter), schema integration test |
| `src/features/`, `src/components/`, `src/domain/`, `src/lib/` | โครงสร้างเป้าหมายตาม [Coding Conventions](docs/coding-conventions.md); จะเริ่มสร้างเมื่อ implement auth/Family/UI ใน Phase 2 เป็นต้นไป |
| `prototype/` | HTML/CSS/JavaScript mock และ tests ของ prototype (ไม่ใช่ production) |
| `.scratch/product-docs/` | tickets, research, review, freeze/sign-off artifacts ภายใน (ประวัติ) |
| `docs/INDEX.md` | ดัชนีเอกสารทั้งหมดและลำดับการอ่าน |
| `asset/` | ไฟล์ภาพประกอบเดิมของเอกสาร/prototype |
| `README.md` | หน้าแรกของโปรเจกต์สำหรับผู้เข้ามาดู repo |
| `AGENTS.md` | กฎการทำงานของ coding agent ใน repo นี้ |
| `GLOSSARY.md` | คำศัพท์โดเมนกลาง |
| `Our_Roots_SRS.md` | SRS baseline เดิม (มีข้อความที่ถูกแทนที่แล้ว; ไม่ใช่ข้อกำหนดล่าสุดเพียงลำพัง) |
| `.gitignore` | กฎไม่ commit dependencies, build output, env และไฟล์ชั่วคราว |

> หมายเหตุ: `docs/` ยังเก็บชื่อไฟล์ `*-draft.md` ตามเดิมเพื่อไม่ให้ลิงก์เดิมเสีย แต่เนื้อหา v1 ถูก freeze ตาม [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md) แล้ว; runtime gates ที่เหลืออยู่ใน Phase 2–6 (ADR-0046 §5).

## Build & Deployment

- **Local build:** `pnpm build` (Next.js 16.5.3 Turbopack) ผ่านในเครื่องบน Windows Node 24.21.0; `pnpm start` เสิร์ฟที่ port 3000; CI พื้นฐานอยู่ใน `.github/workflows/ci.yml` (Ubuntu, Node 24, pnpm 12.25.1: lint → typecheck → test → build; ยังไม่ได้เพิ่ม Playwright/axe job ใน CI รอบแรก — รัน `pnpm test:e2e` หลัง build ในเครื่องก่อน)
- **Deployment:** ยังไม่มีการ deploy ขึ้น Vercel/production; ยังไม่มี production URL หรือขั้นตอน release; Vercel/Cloudflare/Neon resources จะสร้างเมื่อพร้อมและผู้ใช้อนุญาต; Vercel build/Schedules/production checks เป็น runtime gates ใน ADR-0046 §5
- **Prototype:** เป็น static files ไม่ต้อง build/deploy — เปิดดูในเครื่องได้ทันที
- **Ops/Go-live:** แนวทาง ops/backup/restore/monitoring/timezone/alert/storage guard อยู่ใน [ops-go-live-draft](docs/ops-go-live-draft.md) + [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md); scheduled jobs/restore drill จริงเป็น Phase 2/6 gates

## Git Workflow

**กฎปัจจุบัน (2026-12-23):**
- Branch หลัก: `main`; remote: `origin` → `https://github.com/Sarunyamk/family-memory-platform.git`
- **ต้องส่งงานให้ผู้ใช้ตรวจและรออนุมัติก่อน `git commit` และ `git push` ทุกครั้ง (รวมงานเอกสาร):** สรุปสิ่งที่เปลี่ยน/ไฟล์ที่แก้/ผลทดสอบจริง/ข้อจำกัด/`git diff --stat` → รออนุมัติ → จึง commit/push
- Commit message ใช้ conventional prefixes: `docs:`, `feat:`, `fix:`, `test:`, `refactor:`, `chore:`; ข้อความสั้นชัด
- ก่อนส่งตรวจ: ตรวจ `git status`, tests/checks ตาม scope, `git diff --check` และอัปเดต `docs/STATUS.md`/ticket ตาม workflow
- ห้าม commit `.env`, `.env.local`, secret, `node_modules`, `.next`, `src/generated` หรือไฟล์ชั่วคราว

**Pull Request / Branch (อนาคต):**
- ยังไม่มี branch protection หรือข้อตกลง PR flow เป็นทางการ; เมื่อเริ่ม implementation แนะนำใช้ branch ตามงาน เช่น `feat/<scope>`, `fix/<scope>`, `docs/<scope>` และเปิด PR พร้อมสรุปการทดสอบ/เอกสารอัปเดต
- รายละเอียด workflow ของ agent/ผู้ร่วมพัฒนา: [docs/agents/workflow.md](docs/agents/workflow.md), [AGENTS.md](AGENTS.md), [Coding Conventions](docs/coding-conventions.md)

## Testing

- **Prototype tests (มีอยู่):** `node --test prototype/tests/board-space.test.cjs` — ชุดทดสอบ mock รุ่นก่อนหน้า (ผลล่าสุดที่บันทึกไว้ 15/15) ตรวจ model ของบอร์ดใน VM แยก ไม่ใช่ acceptance ของระบบจริง; ดู [prototype/tests/README.md](prototype/tests/README.md) และ [prototype/README.md](prototype/README.md)
- **Prototype syntax check:** `node --check <file.js>` สำหรับไฟล์ JavaScript ของ prototype (ดูรายละเอียดใน prototype README)
- **เว็บแอปจริง (มี baseline แล้ว):**
  - `pnpm test` — Vitest unit test (`src/app/api/health/route.test.ts`) ผ่าน
  - `pnpm test:e2e` — Playwright Chromium smoke (`tests/e2e/smoke.spec.ts`) ผ่านหลัง build
  - `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm build` — ผ่านใน Phase 1 scaffold
  - เครื่องมือที่จะใช้เพิ่มเติม: Vitest (unit/integration), Playwright (E2E/device/multi-client), `@axe-core/playwright` (a11y) และ GitHub Actions CI บน Neon test branch; แผน/เกณฑ์อยู่ใน [test-plan-draft](docs/test-plan-draft.md) และ [ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md)
- ทุก scenario ของฟีเจอร์จริงยังเป็น **Planned** จนกว่าจะ implement และมีผลรันจริง; การมี smoke test ไม่ถือว่าฟีเจอร์ผ่าน acceptance

## System Architecture

**สถานะ (2026-12-23):** Phase 0 gate ผ่าน + v1 frozen ([ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md)); Phase 1 scaffold เบื้องต้นแล้ว (Next.js/TS/Tailwind/Vitest/Playwright/CI) — ฟีเจอร์จริงยังไม่ implement

- **Prototype ปัจจุบัน:** static client (HTML/CSS/JS) + `localStorage`; ไม่มี backend, database, auth หรือ realtime server
- **แนวทางระบบที่ freeze แล้ว (v1 — เริ่ม scaffold Phase 1):**
  - Web client + application/API ใน Next.js (App Router) full-stack single app บน Vercel Hobby; ตรวจ session/roles/consent/ownership/quota/revision ที่ server ทุกคำสั่ง (ดู [API contract](docs/api-contract.md) และ [action map](docs/api-action-map.md))
  - Data/storage: Prisma 7 + Neon Postgres; ไฟล์หลัก/สื่อ private บน Cloudflare R2; retention/cleanup/backup ตาม [ADR-0045](docs/adr/0045-backup-policy-media-one-plus-one-db-two-weekly.md)/[ADR-0046](docs/adr/0046-v1-freeze-and-phase0-gate.md) (scheduled jobs/restore drill เป็น Phase 2/6 gates)
  - Auth/session: Better Auth 1.7.31 + ตาราง invite/activation/recovery ของเราเอง (ADR-0009/0044; ผ่าน proof EV-008/014/015); IT-004 foundation `47d3c8f` (`/api/auth/[...all]`, session policy, rate-limit, recovery core); IT-005 invite flow `708e593`; IT-006 family/group/roles/capability/grant/admin guards `711810c`…`87c4696`; IT-007 audit/redaction/idempotency/envelope `31992bb`…`0e015c3`; IT-010 media foundation `c801135`…`d6c9ff9`; IT-012 quotas/storage accounting/reservation `2102bae`…`3f031f4`; IT-008 Member/Profile/helper/custodian/relationship/Life Book read `297d61f`…`f3e75b5` (ADR-0050); IT-009 3A tree read/layout API + 300/1,000-member performance dataset `eea8862`…`d6dd46d` (ADR-0051; local p95 ยังไม่ผ่านเป้า 800ms เพราะ RTT); UI slice 0 tokens/primitives/app shell preview committed `aa5df99`…`c3549de` (ADR-0052; CI `51557138611`); UI slice 1 member list/search/profile card + preview states committed `bdd05bd`…`0d86271` (ADR-0053; CI `51559136430`); UI slice 2 profile detail/relatives/Life Book preview committed `e9374de`…`152cac3` (ADR-0054; CI `51560600816`); UI slice 3 preview committed `79ced7c`…`83ad98b` (ADR-0055; CI `51563054525`) และ preview ทั้งหมดถูกลบแล้ว; real auth feature committed `5352524`…`c256be3` (ADR-0056; CI `51570945606`); **real app shell + Members/Profile/relatives/Life Book** committed `d28a149`, `d752f55`, `3635bc3`, `6fff8a2`, `4177819`, `29d52b9` (ADR-0057; CI `51593306218`), **passphrase policy English-only ASCII ขั้นต่ำ 8** committed `3d853bc` (ADR-0058); **Real Family Tree UI** implement + local checks แล้ว รอตรวจ/commit (ADR-0059; React Flow renderer + server layout, `GET /api/families/{familyId}/tree`, root setter PUT, list fallback; unit 151, e2e 9, build, full-stack dev DB + axe 0 (desktop/mobile/root-set); prototype/Theme/Motion revision 2026-12-24; ตอนนั้นยังไม่มี folding/outside-branch/group-root UI/PDF export (folding + group branch/root UI ทำแล้วในบันทึก 2026-12-24 ด้านล่าง); images รอ IT-011, Life Book Memories จริงรอ IT-015; runtime performance target ยังเปิด)
  - Realtime บอร์ด: Cloudflare Durable Objects + WebSocket แบบ server-authoritative (logical contract [board-realtime-contract-draft.md](docs/board-realtime-contract-draft.md); proof EV-016/018; production split/DO quota เป็น Phase 4/6 gate)
  - Media/Jobs: Sharp + FFmpeg/ffprobe (`ffmpeg-static` 6.1.1 สำหรับ private family server); Vercel Schedules + `waitUntil` (ดู [tech-stack](docs/tech-stack.md))
  - Ops layer: backup/restore, monitoring, cleanup jobs ตาม [ops-go-live-draft](docs/ops-go-live-draft.md) + ADR-0046 §5 (runtime gates ก่อน go-live)
- **ข้อมูล/ความสัมพันธ์:** concepts หลักอยู่ใน [requirements](docs/requirements.md), [permissions](docs/permissions.md), [GLOSSARY](GLOSSARY.md) และ ADRs; logical ER diagram/entities + schema S1–S11 frozen อยู่ใน [architecture-data-model-draft.md](docs/architecture-data-model-draft.md) (physical Prisma schema/migrations จะสร้าง Phase 2)

## API Documentation

- **API ของเว็บแอปจริง:** มี routes Foundation/IT-008/IT-009 3A ใน repo (auth/invite/family/group/member/relationship/media/quota/audit/tree read; ดู [STATUS](docs/STATUS.md), [PROGRESS](docs/PROGRESS.md)); ยังไม่ deploy Vercel/production และยังไม่มี UI
- **สัญญา API v1 (frozen 2026-12-23):**
  - [api-contract.md](docs/api-contract.md) — หลักการกลาง guards/error/revision/idempotency
  - [api-action-map.md](docs/api-action-map.md) — route/action map ร่าง
  - [api-action-contract.md](docs/api-action-contract.md) + [api-action-contract-modules.md](docs/api-action-contract-modules.md) — รายละเอียดต่อ action
  - [api-cross-cutting-contract.md](docs/api-cross-cutting-contract.md), [api-routing-conventions.md](docs/api-routing-conventions.md), [api-field-conventions.md](docs/api-field-conventions.md), [api-parameter-register.md](docs/api-parameter-register.md)
  - [api-freeze-checklist.md (.scratch)](.scratch/product-docs/api-freeze-checklist.md) และ [api-signoff-sheet.md (.scratch)](.scratch/product-docs/api-signoff-sheet.md) — สิ่งที่ยังต้องตัดสิน/ลงนามก่อน freeze
- **Swagger/OpenAPI ทางการ:** จะเพิ่มเมื่อเริ่ม implement API จริง; ปัจจุบันให้ใช้สัญญา v1 ที่ freeze แล้วเป็นหลัก

## Troubleshooting

**Prototype:**
- เปิดแล้วไม่พบบอร์ด: ต้องใช้ hash route เช่น `prototype/index.html#/boards` และเปิดผ่านเบราว์เซอร์ที่มี JavaScript เปิดอยู่
- ข้อมูล mock ไม่ตรง/ต้องการเริ่มใหม่: ล้าง site data หรือ `localStorage` ของ origin ที่เปิด (ระบบไม่ auto reset ข้อมูลผู้ใช้)
- `node --test prototype/tests/board-space.test.cjs` รันไม่ได้: ตรวจว่าได้ติดตั้ง Node.js และรันจาก repository root
- รูปภาพ/ฟีเจอร์บางส่วนใน prototype เป็นตัวอย่าง mock ไม่ใช่ media pipeline/realtime จริง — ดู [prototype limitations](prototype/README.md)

**เอกสาร:**
- หากเอกสารขัดกัน ให้ยึด [requirements](docs/requirements.md) + ADR/คำตอบที่ยืนยันแล้ว + [open questions](docs/open-questions.md); prototype/research ไม่ใช่ข้อกำหนดสุดท้าย
- ลิงก์เอกสารภายในใช้ relative path; หากย้ายไฟล์ต้องอัปเดตลิงก์และตรวจ `git diff --check`

**เว็บแอปจริง (Phase 1 scaffold):**
- `pnpm install` ช้า/ค้าง: ตรวจอินเทอร์เน็ต (ต้องดาวน์โหลด Prisma engines และ `ffmpeg-static`); ตรวจ Node 24.x/pnpm 12.25.1 และอนุญาต build scripts ใน `pnpm-workspace.yaml` (`pnpm approve-builds` ถ้าจำเป็น)
- `pnpm build`/`pnpm start` ต้องมี Node 24; ถ้าใช้ `pnpm test:e2e` ครั้งแรกให้รัน `pnpm exec playwright install chromium`
- `pnpm` เตือนเรื่อง `eslint@9.39.5` deprecated: เป็นเวอร์ชันที่เข้ากับ `eslint-config-next@16.5.3` (ดู EV-003); ติดตามการรองรับ ESLint 10 ของ Next
- ยังไม่มี DB/R2/auth ในแอป: `/api/health` ไม่ต้องใช้ `.env.local`; ฟีเจอร์ใน Phase 2 จะเริ่มอ่าน env จาก `.env.example`

## Maintainers

- **Project owner / repository owner:** Sarunyamk (GitHub: [@Sarunyamk](https://github.com/Sarunyamk))
- **Documentation/planning assistant:** OpenCode (AI coding agent ที่ช่วยร่างและตรวจเอกสารตาม workflow ใน repo นี้)
- การเปลี่ยนแปลงสำคัญควรอัปเดต ticket/ADR/STATUS และผ่านการยืนยันจากเจ้าของโปรเจกต์ตามขอบเขตงาน; ยังไม่มีทีม maintainer หลายคนหรือช่องทางติดต่ออย่างเป็นทางการอื่น

## Related Documents

| เอกสาร | ลิงก์ |
| --- | --- |
| ดัชนีเอกสารทั้งหมด | [docs/INDEX.md](docs/INDEX.md) |
| SRS baseline เดิม | [Our_Roots_SRS.md](Our_Roots_SRS.md) |
| Requirements ปัจจุบัน | [docs/requirements.md](docs/requirements.md) |
| Open questions | [docs/open-questions.md](docs/open-questions.md) |
| STATUS (งานล่าสุด/จุดเริ่มต่อ) | [docs/STATUS.md](docs/STATUS.md) |
| PROGRESS (checklist ความคืบหน้า/งานถัดไป) | [docs/PROGRESS.md](docs/PROGRESS.md) |
| Roadmap | [docs/roadmap.md](docs/roadmap.md) |
| Glossary | [GLOSSARY.md](GLOSSARY.md) |
| ADRs | [docs/adr/](docs/adr/) (รวม [ADR-0035](docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md)) |
| UI/Theme/Mascot | [docs/ui-theme-direction-draft.md](docs/ui-theme-direction-draft.md), [docs/mascot-design-and-motion.md](docs/mascot-design-and-motion.md) |
| Tech Stack ที่ยืนยัน | [docs/tech-stack.md](docs/tech-stack.md) |
| แผนพิสูจน์ Phase 0 (หลักฐาน EV-001–021) | [docs/phase0-proof-plan-draft.md](docs/phase0-proof-plan-draft.md), [docs/proof-evidence-log.md](docs/proof-evidence-log.md) |
| Coding conventions & scaffold | [docs/coding-conventions.md](docs/coding-conventions.md) |
| Agent workflow / domain / issue tracker | [docs/agents/workflow.md](docs/agents/workflow.md), [docs/agents/domain.md](docs/agents/domain.md), [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md) |
| Prototype + limitations | [prototype/README.md](prototype/README.md) |
| API freeze checklist / sign-off | [.scratch/product-docs/api-freeze-checklist.md](.scratch/product-docs/api-freeze-checklist.md), [.scratch/product-docs/api-signoff-sheet.md](.scratch/product-docs/api-signoff-sheet.md) |
| Research notes (ข้อมูลประกอบ ไม่ใช่ decision) | [.scratch/product-docs/research/](.scratch/product-docs/research/) |
| Phase 0.3 drafts | [Architecture/data model](docs/architecture-data-model-draft.md), [UX flows](docs/ux-flows-draft.md), [UI/Theme Direction](docs/ui-theme-direction-draft.md), [Test plan](docs/test-plan-draft.md), [Ops/go-live plan](docs/ops-go-live-draft.md), [Implementation task breakdown](docs/implementation-tasks-draft.md), [FR/AC→Task→Test trace](docs/fr-ac-task-test-trace-draft.md) |
| ER Diagram / Architecture data model | **ร่าง:** [architecture-data-model-draft.md](docs/architecture-data-model-draft.md) (logical ER diagram §2.1 + entities/invariants + ข้อเสนอ schema S1–S11 §5.1; stack/DB direction ยืนยันแล้ว แต่ schema/field/index/Prisma migration ยังไม่ freeze) |
| Swagger / OpenAPI | **ยังไม่มี** — รอ implementation/contract freeze |
| Wayfinder map | [.scratch/product-docs/map.md](.scratch/product-docs/map.md) |
| Pre-code plan | [.scratch/product-docs/pre-code-plan.md](.scratch/product-docs/pre-code-plan.md) |

**Edge routing 2026-12-24 (รอบสาม):** เอาป้ายข้อความทุกป้ายออกจากผังแล้ว (legend/detail เท่านั้น); partner line ต่อระหว่างการ์ด; ลูกทุกคนของคู่พ่อแม่branช์จาก **จุดกลางเส้นคู่สมรส** → trunk ลงระหว่างพ่อแม่ → sibling bus → ลูกแต่ละคนมีเส้นดิ่ง+ลูกศร+dash ตาม subtype (single child รวมเส้นเดียว; subtype ผสมวาดเส้นขนาน); unit 151 passed/39 skipped

**Branch folding 2026-12-24:** พับ/ขยายกิ่งลูกหลานราย parent-set (ค่าเริ่มต้นแสดง root+คู่+ลูกรุ่นถัดไป พับรุ่นลึกกว่า), การ์ดตัวแทนแสดง badge `ซ่อน N คน`, detail มีปุ่ม 48px `พับลูกหลาน/ขยายลูกหลาน` (ทั้งพ่อและแม่ของกิ่ง), คนที่ยังเชื่อมผ่านกิ่งอื่น/คู่ที่เปิดอยู่ยังแสดงต่อตามกฎ multi-path, ซ่อนเส้นของกิ่งที่พับ, จำสถานะพับต่ออุปกรณ์ (`localStorage ourroots:tree:folds:{familyId}:family`), search/list `ดูในผัง` ขยายเฉพาะเส้นทางที่จำเป็นแล้ว focus, fit view หลังพับ/ขยาย; unit 151 passed/39 skipped (+4 fold tests); ตอนนั้นยังเหลือ group root UI / search outside branch / real images IT-011 / perf proof (group root UI ทำต่อในรอบ Group branch/root UI ด้านล่าง)

**Group branch/root UI (2026-12-24, working tree รอตรวจ/อนุมัติ):** route `/families/[familyId]/tree?group=<groupId>` + `TreeBranchSwitcher` (select `ทั้งครอบครัว`/กลุ่มผ่าน URL), `loadTreePageData` โหลด `listGroups` ตรวจ group ว่าเป็นของ family (ไม่พบ/groupId ผิดรูป → not-found 404 body) + คำนวณ `canManageRoot` ตาม group scope (`actorHasCapability(..., groupId)`) + `readFamilyTree({rootContext:"group", groupContext})`, root setter/settings/unset ส่ง `groupId` ไป `PUT /api/families/{familyId}/groups/{groupId}/tree/root` (Idempotency-Key + expectedTreeRevision), viewport/fold storage แยก scope `family` กับ `group:<groupId>`; unit +5 (`tree-storage-scope.test.ts` 3 + `request-set-tree-root.test.ts` 2) → **151 passed / 39 skipped**; browser fixture dev DB (family A + group `สาขาบ้านสวน` ที่สร้างชั่วคราว): switcher มี 2 ตัวเลือก, เปลี่ยน select → `?group=...` แสดง unset title/form, บันทึก group root ผ่าน UI → PUT 200 `{scope:"group", groupName:"สาขาบ้านสวน"}` → 4 nodes (สมปอง/มาลี/อรุณ/เพ็ญ) + status 4/4, reload คงสถานะ, พับกิ่งกลุ่ม → 2 nodes + badge `ซ่อน 2 คน` + key `ourroots:tree:folds:{familyId}:group:{groupId}`, viewport keys แยก `...:family`/`...:group:{groupId}`, desktop/mobile axe 0/no overflow, unknown/malformed group แสดง not-found 404 body (HTTP 200 จาก streaming shell เดียวกับ route อื่นที่มีอยู่), signed-out deep link → `/login?next=...` คง query group, family root ไม่ถูกแก้ (configured 9 visible); **ยังเหลือ:** outside-branch temporary view/search นอกสาขา, revision-conflict/member-deleted UX, รูปจริง IT-011, performance proof

**Outside-branch temporary view + conflict check (2026-12-24, working tree รอตรวจ/ยังไม่ commit):** `loadTreePageData` โหลด directory สมาชิกนอกสาขา (`outsideMembers`) พร้อม `rootCandidates` จาก active graph ครั้งเดียว, toolbar search ค้นทั้งในสาขาและนอกสาขาผ่าน `filterTreeDirectoryMembers`; ผลนอกสาขาแสดง badge `นอกสาขา` + ปุ่ม `เปิดมุมมองชั่วคราว`; `TreeTemporaryMemberView` แสดงการ์ดชั่วคราว (portrait/facts/profile link) โดยซ่อน `TreeBoard` ไว้แต่ยัง mount อยู่ → ปุ่ม `กลับผังเดิม` คืน viewport/zoom/fold/selected เดิมโดยไม่เปลี่ยน root และย้าย focus กลับช่องค้นหา; hidden note อัปเดตข้อความให้ค้นหาเพื่อเปิดมุมมองชั่วคราว; conflict UX ของ root setter ยืนยันผ่าน browser route 409 `REVISION_CONFLICT` → แสดงข้อความ server + ปุ่ม `โหลดข้อมูลล่าสุด`; unit +1 (directory search) → **151 passed / 39 skipped**; full-stack dev DB fixture: family A ค้น `คุณทอง` → `พบ 1 คน (1 นอกสาขา)` → temp view (desktop/mobile axe 0/no overflow; zoom 114% คงเดิม, selected `สมปอง ใจดี` คงเดิม, root ไม่เปลี่ยน), group branch ค้น `สมชาย` → temp view → root เดิม 4 visible, ไม่มี page error; **ยังเหลือ:** visual/motion polish, รูปจริง IT-011, performance proof และ relationship edit UI

**Polish pass 2026-12-24 (working tree รอตรวจ/ยังไม่ commit — [ADR-0060](adr/0060-shared-polish-home-login-transitions-and-profile-book.md)):** shared `PageTransition` (opacity fade ที่ root template เลี่ยง transform บน fixed nav) + `ScrollReveal` + `NavActiveIndicator` (Motion layoutId morph เดสก์ท็อป/มือถือ) + `BranchingRootsLogo` (original SVG ราก→ลำต้น→กิ่ง→ใบ, reduced static) + home paper hero/`HomeStory` 3 การ์ด scroll reveal + signed-in home reveal & Attee empty; login `LoginDoorWelcome` CSS 3D ประตูเปิด + Attee ภายใน (reduced motion เปิดนิ่ง animation none) + `/login`; profile `MemberProfileBookExperience` (overview settle, relatives reveal, Life Book ใน `member-book-shell` + `member-book-page`, empty ใช้ Attee) + member/family empty states ใช้ Attee; motion tokens เพิ่ม `page/branch/book`; e2e +2 → **11 passed**, unit **151 passed/39 skipped**, format/lint/typecheck/build ผ่าน; full-stack browser fixture: home desktop/mobile logo/story/overflow 0/axe 0, login door animation ปกติ + reduced static/axe 0, profile desktop/mobile book shell + empty mascot/overflow 0/axe 0, tree 7 nodes/nav indicator/axe 0, no page errors; แก้ bug รอบแรก (Life Book opacity 0.35 + rotateY/x ทำให้ contrast fail + overflow 10px → scale/y opacity 1); **ยัง Planned:** cross-route shared element tree→profile, book page flip (รอ IT-015), IT-011 รูปจริง, LCP/INP/30fps/device/Firefox/Safari/visual regression

**Animation System expansion 2026-12-25 (working tree รอตรวจ/ยังไม่ commit — [ADR-0061](adr/0061-animation-system-ambient-scroll-mascot-and-dod.md)):** เพิ่ม `MOTION_LEVELS` (instant 0–100 / micro 100–250 / component 200–400 / signature 400–800 / cinematic 800–2000ms) + `MOTION_MOODS` (playful/celebratory/calm/reflective/neutral) ใน motion tokens; `AmbientBackdrop` + `useAmbientActive` (visibilitychange + IntersectionObserver pause; reduced motion ปิด) + `TreeAmbientLeaves` 6 ใบในผัง + home clouds/sunlight; `HomeScrollStory` 4 scroll-linked scenes (ต้นไม้ pathLength, อัลบั้มภาพประกอบ, timeline line/marker, หนังสือ 3D เปิด + film strip) ย้อนกลับได้ + mascot finale; **Mascot Behavior System กลาง** `mascot-state.ts` 14 states + `attee-mascot-accessory.tsx` (magnifier/watering/photo/book/sparkles/question/pointer/cake/gift/zzz/wave) + `AtteeMascot` รองรับ `state`/`interactive` (tap/Enter/Space → welcome), eye blink, pause นอกจอ/ซ่อน tab, reduced static; ขยาย `docs/motion-requirements.md` ครบ Ambient, Scroll Storytelling, Mascot, Physical/Modern Skeuomorphism, Signature, Family Tree priority, Emotional moods, Easter eggs, Motion Levels, DoD; unit **155 passed / 39 skipped**, e2e **11 passed** (final rerun ผ่าน); browser fixture: home scroll transforms change + reverse, ambient pause, reduced motion none, login/tree/profile axe 0/overflow 0; **ยัง Planned:** Family Tree layout interpolation/fold exit morph/line grow/shared-element Card-to-Book, drag/release/Polaroid/page-curl, mascot context wiring ครบ, device/FPS/LCP proof

**IT-011 Slice 1 — Profile image management UI + real member images (2026-12-25, committed+pushed `e94568c`…`d4bb036` — [ADR-0062](adr/0062-it011-profile-image-management-slice1.md)):** `MediaImage` (`next/image` `fill`+`unoptimized` ให้ดึง signed URL ตรง ไม่ผ่าน optimizer cache) + `loadMediaAccessUrl` cache/`useMediaAccessUrl` ขอ signed URL ผ่าน `POST .../media/{mediaId}/access` (thumbnail/preview) พร้อม fallback placeholder เมื่อโหลด/ปฏิเสธ/รูปเสีย; `MemberAvatar` แสดงรูปจริงใน profile header/รายชื่อสมาชิก, `TreeMemberPortrait` แสดงรูปจริงในผัง/list/detail/search/temporary view (falls back to paper-cut illustration); `loadTreeDirectory` project media ของ outside members; profile loader ตรวจ `resolveProfileEditPermission` → `canEditProfile`; `MemberImageManager` + `useMemberImageManager` รองรับอัปโหลด/เปลี่ยน/ลบ portrait/cardImage (consent + AI declaration, client validate JPEG/PNG/WebP/HEIC/HEIF ≤20MB, initiate→signed PUT→complete→set image พร้อม Idempotency-Key + expectedProfileRevision, two-step delete, local blob preview, revision sync/error refresh, mascot uploading/saving/success/error/idle); `AtteeMascot` เพิ่ม `key={effectiveState}` กัน WAAPI KeyframeEffect error เมื่อ state เปลี่ยนเร็ว; unit +7 → **162 passed / 39 skipped**, e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture (seeded ready media + mocked upload/access routes เพราะ env ไม่มี R2): profile manager desktop/mobile axe 0/overflow 0, seeded image แสดงใน header/list/tree card, invalid PDF ถูก reject, mocked upload flow ครบ (expectedProfileRevision 2 → preview blob + notice + mascot success), delete flow (revision 3 → notice + preview หาย), ไม่มี page error; **ยังไม่ทำ (Slice 2):** media library/reuse/duplicate/hide-unhide/consent hold/reference cleanup + real R2/HEIC/device proof

**IT-011 Slice 2A — Family media library, profile reuse, source metadata, hide/unhide (2026-12-25, committed+pushed `3ba2a12`…`981a5e8` — [ADR-0063](adr/0063-it011-slice2a-media-library-reuse-metadata-hide.md)):** `src/server/media/media-library.ts` + routes `GET /api/families/{familyId}/media`, `GET/PATCH .../media/{mediaId}`, `POST .../media/{mediaId}/hide|unhide` (K2 required Idempotency-Key + confirmImpact + expectedMediaRevision); library currently only Family-wide member profile media (ready/visible/no consentHold), hidden list manager-only (uploader/Family Owner), signed cursor + search name/photoDate, no signed URL/object key; PATCH metadata name/photoDate/tagMemberIds optional with strict schema, same-Family active member tags, revision conflict `details.latest`, consentHold blocks edit, audit `media_source_metadata_update`; hide/unhide bump revision + audit, hide allowed under consentHold but unhide 409 `CONSENT_HOLD`, hidden access 404, replay guard re-checks manager; profile reuse relaxes `assertProfileMediaEligible` across Family member profile media/slots while keeping target profile edit rights + expectedProfileRevision; real page `/families/[familyId]/media` (Server Component + client explorer: search, visible/hidden tabs, load more, hidden cards no preview, detail panel metadata form with conflict banner + latest + adopt-latest, hide/unhide confirm with impact count), `MemberImageManager` adds visible-only `MediaLibraryPicker` (`เลือกจากคลัง`) + `จัดการคลังสื่อ` link, `FamilyCard` adds `คลังสื่อ` link; shared `sendJsonEnvelope`; unit **166 passed/43 skipped** (+4), integration **4 passed** (dev DB, list/search/paginate/guards, metadata conflict/audit, hide/unhide/replay/consent/hold/refs, replay guard), e2e **11 passed**, format/lint/typecheck/build ผ่าน; full-stack browser fixture (mocked signed access URL only, real APIs) verified library desktop/mobile axe 0/overflow 0, real conflict 409 banner + input preserved + latest shown, save revision 3, hide revision 4 → hidden tab no preview → unhide revision 5, picker reuse PUT 200 revision 2 + notice/mascot success + header/list/tree image + impact 1, no page errors; **ยังไม่ทำ (Slice 2B):** duplicate detection/choice, consent hold request/approval flow+UI, cleanup/orphan retention/bytes, Board/Memories/Capsule audience coverage, real R2/HEIC proof
**IT-011 Slice 2B — Exact duplicate detection + explicit duplicate choice (2026-12-25, working tree รอตรวจ/ยังไม่ commit — [ADR-0064](adr/0064-it011-slice2b-duplicate-detection-and-choice.md)):** migration `20261225030000_it011_media_input_sha256` เพิ่ม `Media.inputSha256` + index `[familyId, inputSha256]` (SHA-256 hex ของ bytes ที่อัปโหลด คำนวณฝั่ง server; ไม่เก็บ raw); complete ของ member profile upload ตรวจ exact duplicate ใน Family (ready/visible/no consentHold/profile media, limit 5) → คืน HTTP 200 `{status:"duplicate_choice_required", uploadId, purpose, duplicateCandidates:[{mediaId,purpose,width,height,sourceMetadata:{name,photoDate}}]}` โดย revert upload เป็น uploading เก็บ temp/reservation ไว้ ไม่สร้าง Media; non-duplicate/context อื่นทำงานเดิม + บันทึก hash; replay guard ตรวจ upload ยังรอ + candidate ยัง visible (ซ่อนแล้ว 404); route ใหม่ `POST .../media-uploads/{uploadId}/duplicate-choice` (K2 required Idempotency-Key) `{choice:"use_existing",existingMediaId}` → ตรวจ hash/สิทธิ์ซ้ำ, ลบ temp, cancel upload + release reservation + audit `media_upload_duplicate_use_existing`, คืน mediaId เดิมโดยไม่สร้าง Media/Variant/Reference (ผูกโปรไฟล์ผ่าน PUT member images เดิม), `{choice:"upload_new"}` → complete ต่อด้วย skip duplicate check + audit `media_upload_duplicate_upload_new`; replay guard ตรวจสิทธิ์/visibility ปัจจุบัน; UI `MemberImageManager`/`useMemberImageManager` เพิ่ม phase `duplicate` + panel `พบรูปนี้ในคลังแล้ว` (candidate thumbnail/ชื่อ/วันที่, ปุ่ม `ใช้รูปเดิม`/`อัปโหลดเป็นรูปใหม่`/`ยกเลิก`, blob preview/Mascot states, duplicate choice→set image, cancel ผ่าน DELETE upload เดิม); unit **166 passed/46 skipped** (3 duplicate integration skipped ใน unit run), integration `media-duplicate.integration.test.ts` **3 passed** + `media-library.integration.test.ts` **4 passed** (rerun), e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture (real set-image; upload/choice/access mocked เพราะ env ไม่มี R2) verified prompt/candidates/thumbnail, use_existing PUT revision 1→2, upload_new PUT revision 2→3 + blob preview, cancel DELETE + preview cleared, mobile/desktop overflow 0/axe 0, no page errors; **ยังไม่ทำ (2C):** consent hold request/approval flow+UI, cleanup/orphan retention/bytes, Board/Memories/Capsule duplicate+audience, real R2/HEIC proof, production/proof migration deploy
**Member Management UI Slice 1 — Create member + edit profile + BuddhistYearPicker (2026-12-25, committed `efeeb5d`/`42c4429`/`ee9b38e` — [ADR-0066](adr/0066-member-management-ui-create-and-edit-profile.md)):** หน้า `/families/[familyId]/members/new` (Server Component; ต้องมี `graph.manage`; ปุ่ม `เพิ่มสมาชิก` บนรายชื่อ) + `/families/[familyId]/members/[memberId]/edit` (`loadMemberEditPageData` ตรวจ `resolveProfileEditPermission`; ปุ่ม `แก้ไขโปรไฟล์` เมื่อ canEditProfile) ใช้ backend IT-008 เดิม (POST/PATCH Members, K1 Idempotency-Key) ไม่แก้ schema/route; ฟอร์ม `MemberProfileForm` + `useMemberProfileForm` (RHF+zod schema, `useWatch`, revision ใน state), ฟิลด์ nickname/alias/birthMode known|unknown + birthYear/deathYear ผ่าน `BuddhistYearPicker` (ปฏิทินปี พ.ศ. decade grid + manual fallback)/lifeStatus/occupation/hobbies/catchphrase/likes/dislikes/bio (empty→null, ไม่เดาปีเกิด, death≥birth), `TextAreaField` shared primitive, request utils ผ่าน `sendJsonEnvelope`; duplicate nickname 409 → warning panel + `ยืนยันสร้างชื่อเล่นซ้ำ` (confirm flag เท่านั้น); edit 409 `REVISION_CONFLICT` → banner แสดง latest summary ทุกฟิลด์ + คง input + ปิดปุ่มบันทึกหลัก + mascot error → `ใช้ค่าล่าสุดจากเซิร์ฟเวอร์` หรือ `บันทึกทับด้วยค่าของฉัน` (ส่ง revision ล่าสุด, conflict ซ้ำได้); mascot idle/searching/saving/error/success; unit **179 passed/46 skipped** สำหรับ Slice 1+year picker (+13: schema 4, form helpers 5, conflict parser 2, Buddhist year helpers 2; หลัง Slice 2 รวมเป็น 189 passed/46 skipped), e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture (real API/DB): create validation/toggle/death-before-birth/full create revision 1/redirect, duplicate warning+confirm create, edit prefill+update revision 2, 409 conflict preserve/latest/adopt→save rev 4, conflict overwrite rev 6, year picker decade/manual/clear/create 2524, mobile create 390 & profile/edit axe 0/overflow 0, no page errors; cleanup test members + treeRevision 5→3 + rateLimit cleared (fixture 11 members)
**Member Management UI Slice 2 — Mandatory initial relationships + profile relationship manager (2026-12-25, committed `efeeb5d`/`42c4429`/`ee9b38e` — [ADR-0067](adr/0067-member-relationship-management-and-mandatory-initial-relationships.md)):** เพิ่มส่วน `ความสัมพันธ์เริ่มต้น (บังคับ)` ในหน้า `/members/new` (`loadMemberCreatePageData` + `InitialRelationshipsSection`/`RelationshipFormFields`): ต้องเลือกสมาชิกที่เกี่ยวข้องอย่างน้อย 1 รายการก่อนยิง `POST /members` (ยกเว้นครอบครัวยังไม่มีสมาชิกอื่น), validation ฝั่ง client ครอบ required/duplicate/พ่อแม่-ลูกสวนทาง/ปี พ.ศ. partner; หลังสร้างสมาชิกสำเร็จจะส่ง `POST /relationships` ตามลำดับด้วย treeRevision ล่าสุด + fresh K1 key; `CONFIRM_REQUIRED` แสดง warning panel ให้กดยืนยัน, ถ้า relation ล้มเหลวหลังสร้างสมาชิกจะซ่อนฟิลด์โปรไฟล์และแสดง partial state (`สร้างสมาชิกแล้ว แต่ยังบันทึกความสัมพันธ์ไม่ครบ`) + saved list + ปุ่ม retry เฉพาะแถวที่เหลือโดยไม่สร้างสมาชิกซ้ำ, `REVISION_CONFLICT` อ่าน treeRevision ล่าสุดจาก `GET /tree`; เพิ่มหน้า `/families/[familyId]/members/[memberId]/relationships` (`loadMemberRelationshipsPageData` + `MemberRelationshipsManager`/`useMemberRelationshipManager`) และปุ่ม `จัดการความสัมพันธ์` ในส่วนครอบครัวของโปรไฟล์: แสดงรายการความสัมพันธ์แบบอ่านง่าย, เพิ่ม, แก้ subtype/roleLabel/ปี partner, ลบพร้อมยืนยัน, รายการที่ลบภายใน 30 วัน + กู้คืนเฉพาะ Owner/SA, warning confirm, conflict banner + คงค่า + `โหลดข้อมูลล่าสุด` + retry, local snapshot sync (`server.treeRevision >= local.treeRevision`), `BuddhistYearPicker` รองรับ partner years/disabled; backend IT-008 เดิมไม่แก้, ไม่มี dependency/schema/route ใหม่; unit **189 passed/46 skipped** (+10: relationship helpers 9 + year base 1), e2e **11 passed**, format/lint/typecheck/build ผ่าน; browser fixture real API/DB: mandatory validation (members 11→11), create 2 relations → warning → partial state → confirm → profile redirect, manager parent/partner edit, duplicate/reverse-cycle validation, mobile 390 manager axe 0/overflow 0, external change conflict 409 → refresh latest → retry 201, delete → `ลบเมื่อ 25 ธ.ค. 2569` → restore active 3/deleted gone, duplicate nickname regression, no page errors; cleanup คืน fixture 11 members/treeRevision 3/14 relationships + rateLimit (append-only audit/deletion ledger remains); **ข้อจำกัด:** create+relations ไม่ atomic (บังคับเฉพาะ UI; backend contract ไม่เปลี่ยน), candidate picker โหลดสมาชิกทั้งหมดใน select, แก้ผู้ร่วมความสัมพันธ์ไม่ได้
> **สถานะความสมบูรณ์ของ Family Tree (2026-12-24):** Business/Flow ทำงานจริง แต่ **Visual/Prototype alignment อยู่ระหว่างตรวจรอบแก้ และ Motion ทำได้บางส่วน — ยังไม่ถือว่าตกแต่งเสร็จสมบูรณ์/พร้อม commit**; ดูรายการที่ยัง Planned ใน [motion-requirements.md](docs/motion-requirements.md) และ bugfix ล่าสุด (edge SVG lines, mascot arms, partner line offset) ใน [ADR-0059](docs/adr/0059-real-family-tree-ui-react-flow-and-root-setter.md) §Revision
