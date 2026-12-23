# Wayfinder Map — เอกสารผลิตภัณฑ์ Our Roots

> **อัปเดต 2026-12-23 — ✅ Phase 0 gate ผ่าน + v1 frozen ([ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md)):** tickets 19 (API contract), 20 (Ops/go-live) และ 21 (QA/testing) resolved; ไม่มี active decision ticket; ขั้นถัดไป Phase 1 Project Setup/scaffold. รายละเอียดประวัติด้านล่างคงไว้.

> ล่าสุด2026-12-22: active19APIclaimed owner OpenCodeรับช่วงจากCodex มี [APIกลางdraft](../../docs/api-contract.md)/[route-action map ร่าง](../../docs/api-action-map.md)/[สัญญาต่อ action ร่าง Foundation](../../docs/api-action-contract.md)/[รอบ Modules ร่าง](../../docs/api-action-contract-modules.md)/[Cross-cutting ร่าง](../../docs/api-cross-cutting-contract.md)/[Capability override ร่าง](../../docs/api-capability-contract.md)/[trace matrix ร่าง](../../docs/api-trace-matrix.md)/[Reference/cleanup/storage ร่าง](../../docs/api-reference-cleanup-contract.md)/[Capsule หลังลบ Family + blind restore ร่าง](../../docs/api-capsule-restore-mechanism.md)/[Media access URL + export download ร่าง](../../docs/api-access-export-contract.md)/[Parameter register ร่าง](../../docs/api-parameter-register.md)/[Field conventions ร่าง](../../docs/api-field-conventions.md)/[Routing conventions ร่าง](../../docs/api-routing-conventions.md)/[Enum/field register ร่าง](../../docs/api-enums-fields-draft.md)/API-C-01–12Planned/[freeze checklist ร่าง](api-freeze-checklist.md)/[decision brief D1–D6](api-freeze-decisions-brief.md). ผู้ใช้ยืนยันUX403/404หลังlogin, OwnerเชิญUserเดิมด้วยusernameตรงตัวไม่มีdirectory/search, explicit denyเฉพาะadjustable capabilityไม่ตัดbaseline/ไม่ข้ามsafeguards+FOตัดได้เฉพาะnon-FO/ระดับFO-platformเป็นของSA, OQ-07ผลกระทบURL/export (media URL≤5นาที residual; exportตัดทันทีทุกdownload), OQ-08 sealed Capsule หลังลบ Family (CAP-33/34), Family invariant Active User≥1 Family, OQ-09 blind restore โดย FO/SA, OQ-02 catalog เฉพาะงานบริหาร/จัดการ (graph.manage/tree.root.manage/group.manage/board.manage_all/quota.manage/export.family/audit.read; ไม่แก้ Memories/Profile/Capsule/time/privacy; role-only powers ไม่อยู่ใน override) และไม่ทำ break-glass ในแอปรุ่นแรกแล้ว 2026-12-22; OQ-02 representation/inheritance/role mapping, OQ-04, OQ-07/08/09 mechanism/proof, OQ-11 storage/GB, OQ-12 capacity/operator/restore-drill proof (rotation ยืนยันแล้ว 5 weekly snapshots/≥30 วัน), OQ-13 auth library + technical values/TTL/limits/rate-limit ยังเปิดตาม [แผนAPI](api-contract-plan.md). 17เว็บ/23โมเดลปิดแล้ว Tracker20resolved/1claimed/2open; Phase0.2 ยังไม่เริ่ม code/install; รอบ techstack/library/coding conventions/scaffold (2026-12-22) บันทึกแนวทางแล้วที่ [ADR-0035](../../docs/adr/0035-tech-stack-libraries-conventions-and-scaffold.md), [tech-stack](../../docs/tech-stack.md), [coding-conventions](../../docs/coding-conventions.md) แต่ยังไม่อ้าง runtime/free-tier fit และยังไม่ผ่าน Phase 0 gate.

Type: map
Status: open
Tracker: local markdown (`.scratch/product-docs/`)
เริ่ม: 2026-12-17

## Destination

ชุดเอกสาร canonical ครบทั้งผลิตภัณฑ์ Our Roots ที่ทำให้ coding agent สร้าง family memory platform จริงได้ทันที — ครอบคลุมทุกโมดูล (Must-have และ Should-have) ที่ระดับ implement-ready เท่ากัน พร้อม Foundation (auth, family/roles, media, data, API/security), realtime collaboration, privacy/consent และ production readiness (observability, backup/restore, export, deployment, go-live)

"เสร็จ" = ไม่มีคำถามที่ยังเปิดอยู่หรือรอการตัดสินใจก่อนลงมือเขียนโค้ด; ทุก FR/AC ใน SRS และข้อกำหนดใหม่ถูก trace ถึงเอกสาร, ADR/Glossary, แผนทดสอบ และ milestone/task breakdown; ป้าย Must/Should ใช้เป็นลำดับส่งมอบเท่านั้น ไม่ใช่การตัดออกจากเอกสาร ข้อกำหนดล่าสุด: Legacy ตัดออก; OD บนเว็บ/TC ยังวางแผนแต่พัฒนาหลัง main features LINE ภายหลัง ตาม ADR-0025/0026. ไม่ตีความว่าทุก release ต้องรอ OD/LINE.

## Notes

### แหล่งอ้างอิงและรูปแบบเอกสาร
- จุดเริ่มต้นปัจจุบัน: [ดัชนีเอกสาร](../../docs/INDEX.md) → [requirements](../../docs/requirements.md); [open questions](../../docs/open-questions.md) แยกเรื่องที่ยังไม่ตัดสินใจและชี้กลับไป ticket ที่รับคำตอบ; ดู [แผนก่อน coding](pre-code-plan.md) สำหรับลำดับการคุย
- Baseline: `Our_Roots_SRS.md` (ไม่เขียนทับ) และ `prototype/` (mock UI ที่ทดสอบแล้วสำหรับ Must-have); เพิ่มข้อกำหนดใหม่จากบทสนทนาและ ticket ที่ปิดแล้ว — หากผู้ใช้ยืนยันต่างจาก SRS (เช่น ชื่อเล่นแทนชื่อจริง/นามสกุล, ปีเกิด-เสียชีวิตเก็บเฉพาะปี พ.ศ., กลุ่มย่อยใน Family, realtime multiplayer) ให้ยึดคำยืนยันล่าสุดและบันทึกเป็น ADR เมื่อ ticket ปิด
- เอกสาร final จะอยู่ใต้ `docs/` (requirements, architecture, data model, API contract, UX/UI, security/privacy, realtime, media, operations, test plan, delivery/traceability) + `GLOSSARY.md` + `docs/adr/` ตาม `docs/agents/domain.md`
- ภาษาไทยเป็นหลัก; ศัพท์เทคนิค ชื่อ field/API/code identifier และชื่อ entity เป็นภาษาอังกฤษ
- เอกสาร final ต้องไม่มี `Proposed`/TBD ลอย ๆ — ทุกอย่างต้องเป็น decision หรือ assumption ที่ระบุเจ้าของ/วิธีตรวจชัดเจน
- UI ภาษาไทย-first และเตรียมโครงสร้าง i18n แต่ไม่ทำภาษาอังกฤษเต็มรูปแบบในรุ่นแรก

### ข้อตัดสินใจระดับผลิตภัณฑ์ที่ยืนยันแล้ว
- **ขอบเขต:** ผลิตภัณฑ์ Our Roots สำหรับครอบครัวจริง เอกสารต้องครอบคลุมทั้ง Must-have (Family Tree, Personal Profile / Life Book, Memory Boards, Living Stories) และ Should-have (Time Capsule) ที่ระดับ implement-ready เท่ากัน; ลำดับส่งมอบคือ Must → Should Family Legacy ถูกตัดออกทั้งหมดตามคำสั่ง 2026-12-20 / ADR-0025; ไม่อยู่ใน destination แม้ baseline เดิมกำหนดไว้. OD บนเว็บและ TC อยู่ในแผนหลัง main features; LINE ภายหลังตาม ADR-0026 ฉบับชี้แจงล่าสุด.
- **ครอบครัวและกลุ่มย่อย:** หนึ่ง `Family` = พื้นที่ตระกูล/ครอบครัว (เช่น ตระกูลยายที่มี 5–8 สายอยู่ในผังเดียว) ภายในมี **กลุ่มย่อย/สาขา (family group)** เช่น `A2` = ตัวผู้ใช้และลูกหลาน; กลุ่มแบนไม่ซ้อนกัน มี `Group Owner` หนึ่งคน; สมาชิกหนึ่งคนอยู่ได้หลายกลุ่มพร้อมกัน; กลุ่มย่อยใช้กำหนดผู้ชมกิจกรรม/ความทรงจำและเนื้อหาอื่น ๆ — **Member ผูกกับ Family เดียว; ผู้ใช้หนึ่งคนอยู่ได้หลาย Family และมี Member record แยกต่อ Family โดยผูก `userId` เดียวกันได้; Family แรกสร้างได้เอง; Family เพิ่มเติมต้องได้ `canCreateFamily` จาก Family Owner หรือ Platform Super Admin (ทับ ticket 07 เดิม)**; `Member` ไม่จำเป็นต้องมีบัญชี `User`
- **คำว่า Public:** ผู้ใช้ยืนยัน (2026-12-18) ว่า “Public ทุกคน” = **สมาชิกทุกคนในตระกูลใหญ่** ไม่ใช่บุคคลภายนอก/อินเทอร์เน็ต; เนื้อหาตั้งค่าได้ว่าจะให้ทั้งตระกูลหรือเฉพาะกลุ่มย่อยที่กำหนด; การเปิดให้บุคคลภายนอก/อินเทอร์เน็ตยังอยู่นอกขอบเขต
- **บทบาทและผู้ชม (ticket 22):** 7 scoped role คือ `platform_super_admin`, `family_owner`, `group_owner`, `family_editor`, `group_editor`, `family_viewer`, `group_viewer`; User ถือหลาย role พร้อมกันได้; Family Owner มีได้หลายคน, Group Owner 1 คนต่อกลุ่ม; ผู้ชมเนื้อหา 3 ระดับ `family` / `groups` / `private` (default `family`); เห็นหลายกลุ่มแบบ union; `private` เห็นเฉพาะเจ้าของ + allowlist แม้แต่ owner/super admin; เนื้อหาตั้งผู้ชมได้กับ Board/Memory/Story/Capsule/Media; Member profile/ผังเห็นทั้ง Family; On This Day/search/แจ้งเตือนกรองตามผู้ชม; ลบกลุ่มที่ถูกเนื้อหาอ้างอิงไม่ได้
- **Authorization (ticket 09):** Permission Matrix ระดับ Family/Group ตาม ADR-0006; capability override ไม่เกินระดับ/ขอบเขตของตัวเอง + audit; Platform Super Admin เท่านั้นสร้าง/เชิญ User; private allowlist เฉพาะ Member ที่ผูก User รายบุคคล; Member Profile เห็นได้ทุกคนใน Family (อีเมลเฉพาะเจ้าของ + Super Admin); 401/403/404 + signed URL ≤ 5 นาที; realtime room ตรวจสิทธิ์ทุกครั้งและ Viewer read-only; audit log เฉพาะเหตุการณ์สำคัญ; export/delete/โอน ownership มีกฎ last-owner
- **ความเป็นส่วนตัว/การเก็บรักษา (ticket 10):** consent attestation ก่อนอัปโหลดข้อมูลผู้อื่น + ถอนแล้วซ่อนชั่วคราว; ป้าย AI + ลบ GPS จาก preview; soft delete 30 วัน → purge DB/R2/derived; shared media ไม่ถูกลบจนไม่มี reference; sealed Capsule ไม่ถูก purge ก่อนวันเปิด; retention (audit 1 ปี, delivery 90 วัน, invite 30 วัน, failed upload 24 ชม., export 7 วัน, backup 30 วัน, unverified 7 วัน); export ZIP ผ่าน signed link 7 วันกรองตาม visibility; incident แจ้งภายใน 72 ชม.
- **ขนาดและรุ่น:** เป้าหมายประมาณ 300 สมาชิกต่อ Family, รองรับถึง ~1,000 คนโดยไม่พัง; โมเดลไม่จำกัดจำนวนรุ่น และออกแบบ/ทดสอบถึง 10 รุ่น
- **ข้อมูลสมาชิก (ปรับ 2026-12-18):** ใช้ **ชื่อเล่น** เป็นชื่อหลัก (บังคับ) + **ฉายา** ช่องข้อความเดียว (ไม่บังคับ; ใส่หลายชื่อคั่นด้วยจุลภาคได้ เช่น “เจ้าตัวป่วน, ซาลาเปา”) — **ไม่เก็บชื่อจริงหรือนามสกุลเลย**; **ปีเกิดและปีเสียชีวิตเก็บเป็นปี พ.ศ. อย่างเดียวหรือ `null` เท่านั้น** (ไม่เก็บวัน/เดือนเกิดหรือวัน/เดือนเสียชีวิตเด็ดขาด); อายุคำนวณตามปี = ปีปัจจุบัน (พ.ศ.) − ปีเกิด (เช่น เกิด 2537 ปี 2569 = 32 ปี) และไม่แสดงอายุหากไม่มีปีเกิด; งานอดิเรก คำพูดติดปาก อาชีพ ความชอบ/ไม่ชอบ ประวัติย่อ; **`generation` คำนวณอัตโนมัติจากพ่อแม่: root = 1, ลูก = ค่าสูงสุดของพ่อแม่ + 1; Editor แก้ได้; คู่สมรสใช้รุ่นเดียวกับคู่ถ้ายังไม่มีพ่อแม่ในผัง; เพิ่มพ่อแม่เหนือ root แล้วเลื่อนรุ่นลูกหลานอัตโนมัติ**; ความสัมพันธ์ (ลูกของใคร หลานของใคร พี่น้องใคร จำนวนลูก/หลาน) คำนวณจากกราฟ; **วันที่ของความทรงจำ/เหตุการณ์เก็บได้ 3 ระดับ: ปีอย่างเดียว / เดือน+ปี / วัน+เดือน+ปี** (ส่วนปีเกิด-เสียชีวิตของ Member เก็บเฉพาะปี)
- **Realtime บอร์ด (แทน MB-06 lease เดิม):** online multiplayer — Owner/Editor แก้บอร์ดพร้อมกันได้, merge ข้อขัดแย้งอัตโนมัติระดับ object, undo/redo แยกตามผู้ใช้, มี presence และ cursor/selection, Viewer ดูการเปลี่ยนแปลงสดแบบอ่านอย่างเดียว; ไม่รองรับ offline editing (แจ้งเตือนเมื่อออฟไลน์)
- **ทิศทาง stack (ค่าตั้งต้น, รายละเอียดยืนยันผ่าน ticket 01–06):** Next.js App Router + TypeScript full-stack บน Vercel; Neon Postgres free สำหรับ staging/production และ Postgres local (Docker) ผ่าน `DATABASE_URL` สำหรับ dev/test; Prisma เป็น ORM ตั้งต้น; Better Auth บนฐานข้อมูลเดียวกัน; Cloudflare R2 private bucket; realtime ใช้ managed service ที่เลือกหลัง research; R2 + Supabase ไม่ใช่ทั้งคู่ — Supabase Auth ไม่ได้เลือก
- **โฮสติ้ง/บริการ:** Vercel (Next.js + Cron สำหรับ Should-have), Cloudflare R2 (private + presigned URL), LINE Messaging API (opt-in); ไม่มี billing/subscription
- **ข้อมูลอ่อนไหว:** ไม่เก็บข้อมูลการเงิน เลขบัตรประชาชน รหัสผ่านจริงแบบอ่านกลับได้ หรือข้อมูลสุขภาพโดยเจตนา; auth เก็บเฉพาะ credential hash แยกจาก Member Profile ตาม ADR-0009 ข้อมูลที่ต้องปกป้องคือข้อมูลครอบครัว ภาพ เสียง วิดีโอ ข้อความ ความทรงจำ และแคปซูล; **ไม่มีวันเกิด/วันเสียชีวิตแบบเต็มวันในระบบ** เพราะเก็บเฉพาะปี พ.ศ. (null ได้) — ความอ่อนไหวด้านอื่นเป็นเรื่อง visibility/สิทธิ์ใน ticket 09
- **สถานะชีวิตและอายุ:** `lifeStatus` = living / deceased / unknown (default unknown), แยกจากปีเสียชีวิต; อายุ = ปีปัจจุบัน (พ.ศ.) − ปีเกิด (ผู้เสียชีวิตใช้ปีเสียชีวิตถ้ามี); ไม่มีปีเกิด = ไม่คำนวณอายุ; วันเกิด/วันเสียชีวิตของ Member ไม่มีวัน/เดือน
- **ความเป็นส่วนตัว:** ข้อกำหนด PDPA/consent/retention/export/delete อยู่ในขอบเขตเอกสารผลิตภัณฑ์ (ไม่ใช่คำแนะนำทางกฎหมาย; ต้องให้ผู้เชี่ยวชาญตรวจก่อนเปิดใช้จริง) — ticket 10
- **UX/Design:** Modern Heritage ตาม SRS/prototype; เนื้อหา ≥16px, touch target 48×48px, WCAG 2.2 AA, reduced motion, ไม่ autoplay เสียง, 360–1440px, bottom navigation 5 เมนู
- **นอกขอบเขต:** billing/Subscription/paywall และข้อมูลการเงิน/เลขบัตรประชาชน/รหัสผ่านจริง; public guest link และ public social network; native mobile app; AI สร้างภาพ/การ์ตูนอัตโนมัติ (ใช้ API AI สร้างภาพไม่อยู่ใน MVP); video rendering/export; offline-first editing/offline sync; ภาษาอังกฤษเต็มรูปแบบใน UI รุ่นแรก; การเชื่อมกับ Recipe Book เดิม
- **Source of truth:** เริ่มจาก `docs/requirements.md` ที่รวม baseline + ข้อตัดสินใจยืนยันแล้ว และตารางสิ่งที่แทนที่ SRS; ADR/คำตอบใน ticket เป็นหลักฐานรายละเอียด; `Our_Roots_SRS.md` คงเป็น baseline ที่ไม่เขียนทับ หากข้อตกลงยังขัดกันใช้ `docs/open-questions.md` ไม่ให้ agent เลือกคำตอบเอง; เอกสารยังไม่ freeze schema/API
- **Login ปัจจุบัน:** บัญชีรายคนแบบ invite + activation code + passphrase + จำเครื่อง ตาม [ADR-0009](../../docs/adr/0009-local-invite-login-and-device-sessions.md)/[authentication](../../docs/authentication.md); ไม่มี email/LINE/social/public user dropdown ผู้ใช้เป็น Super Admin คนเดียวก่อน มี offline recovery codes; ไม่ใช้ข้อเสนอ OTP/email เดิมเป็น default และยังไม่เลือก library
- **Inactive/สิทธิ์สร้างเพิ่ม:** [ADR-0010](../../docs/adr/0010-account-deactivation-preserves-family-data.md) ระงับ User โดยคงข้อมูล/เครดิตทุกอย่างและตัด session; [ADR-0011](../../docs/adr/0011-single-use-additional-family-creation-grants.md) หนึ่ง grant สร้างเพิ่มหนึ่ง Family ผู้ที่เข้าร่วม Family แล้วต้องขอแม้ยังไม่เคยสร้างเอง ไม่รีเซ็ตสิทธิ์แรกเมื่อออก/ลบ Family
- **Family/กลุ่ม/ผู้ดูแล:** [ADR-0013](../../docs/adr/0013-family-membership-and-group-exit.md) ไม่มี self-leave ตระกูลใหญ่ แต่ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงเดิม User มีศูนย์หรือหลายกลุ่มย่อยและออกกลุ่มไม่ออกตระกูล; [ADR-0012](../../docs/adr/0012-last-active-super-admin-protection.md) ป้องกัน Active Super Admin คนสุดท้าย; grant ไม่หมดอายุเองจนใช้/ถูกถอน ดู [account lifecycle](../../docs/account-lifecycle.md)

### ข้อตกลงการทำงาน (wayfinder + local markdown)
- Tracker คือ local markdown: map = `.scratch/product-docs/map.md`; ticket = `.scratch/product-docs/issues/NN-<slug>.md`; `Type:` = `research`/`grilling`/`prototype`/`task`; `Status:` = `open`/`claimed`/`resolved`; `Blocked by:` = เลข ticket ที่ต้อง resolved ก่อน
- หนึ่ง session ทำงานที่ไม่ใช่ research ได้ไม่เกินหนึ่ง ticket; **research tickets** ให้ subagent ทำพร้อมกันและปิดเองได้; **HITL tickets** ต้องคุยกับผู้ใช้จริง ห้าม agent ตอบแทนฝั่งผู้ใช้
- Research findings เก็บใน `.scratch/product-docs/research/NN-<slug>.md` แล้วผูกจาก `## Answer` ของ ticket; repo ใช้ git แล้ว — ทำงานบน branch ที่เหมาะสมและไม่ push/PR เว้นแต่ผู้ใช้สั่ง
- เมื่อ ticket resolved: เพิ่ม `## Answer` (gist + pointer), ตั้ง `Status: resolved`, แล้วเพิ่ม gist + link ใต้ `## Decisions so far

- 2026-12-21: [17 ODเว็บ](issues/17-on-this-day-line.md) resolvedเฉพาะข้อกำหนดเว็บ ตาม [review/trace/ส่งต่อ](on-this-day-review.md)/OTD-01–13Planned LINEภายหลัง. Claim19หลังdepsครบเพื่อรวมcontract ไม่ใช่Phase0 exit.

- 2026-12-21: 17ยืนยันEvent Dateครบตรงวันเดือนในปีก่อนตามFamily timezoneเริ่มAsia/Bangkok และส่วนหน้าแรกวันนี้ในความทรงจำเปิดต้นฉบับไม่มีpopupบังคับ; [สเปก](../../docs/on-this-day.md)/ADR-0026/OTD-01–04Planned. ยังclaimedรอedge cases ไม่ใช่LINEหรือcode approval.

- 2026-12-21: [23 Media/Life Book](issues/23-memory-media-life-book.md) resolvedเฉพาะโมเดล ตาม [review/trace/ส่งต่อ19–21](media-life-book-review.md); outputJPEG/PNGยืนยันADR-0032แล้ว. 17กลับclaimedรอคำตอบOD; ไม่ใช่Phase0 exit.` ของ map; ถ้า ticket ใดอยู่นอก destination ให้ปิดพร้อมย้ายไป `## Out of scope`
- ก่อน resolve ticket ประเภท grilling ให้เรียก skill `grilling` + `domain-modeling` (หรือ `@grill-with-docs` เมื่อผู้ใช้เรียกเอง); บันทึกคำศัพท์ใหม่ใน `GLOSSARY.md` และ decision ใน `docs/adr/NNNN-*.md` เมื่อตัดสินแล้ว
- Research เป็น snapshot ณ วันที่ตรวจ (2026-12-17/18) — ราคา/โควตา/เวอร์ชันต้องตรวจซ้ำตอน implement; เอกสาร final ต้องระบุวันที่ตรวจและ caveat

## Decisions so far

- [19 — สัญญา API](issues/19-api-contract.md): **resolved 2026-12-23** — v1 contract/field/enum/route/RF-11/schema S1–S11/realtime/media/rate freeze ตาม [ADR-0046](../../docs/adr/0046-v1-freeze-and-phase0-gate.md); runtime/security tests เป็น Phase 2–6/QA gates. ดู [api-freeze-checklist](api-freeze-checklist.md), [api-signoff-sheet](api-signoff-sheet.md).
- [20 — Ops / go-live](issues/20-ops-go-live.md): **resolved 2026-12-23** — Ops plan/defaults (environments, backup media 1+1/DB weekly 2, RPO/RTO, retention, alert in-app, timezone Asia/Bangkok, storage guard 4.5GB primary, operator owner, undated go-live) freeze ตาม ADR-0046 §2; scheduled job/restore drill เป็น Phase 2/6 gates.
- [21 — Testing/a11y/performance](issues/21-testing-accessibility-performance.md): **resolved 2026-12-23** — test layers/thresholds/CI gates/DoD freeze ตาม ADR-0046 §2.3 + [test-plan-draft](../../docs/test-plan-draft.md); หลักฐาน Phase 0 EV-001–021 + deferred runtime gates.

- [18 — Time Capsule](issues/18-time-capsule.md): ปิดโมเดล/พฤติกรรมใน [สเปก](../../docs/time-capsule.md), ADR-0027/0028/0029 และ CAP-01–34/TC-AC trace. รวมสิทธิ์/ผู้รับ/วันเวลา/แจ้งเตือนต่อบัญชี/cancel/delete/restore/validation คงฉบับพร้อมส่ง; ยังไม่รันจริงและไม่ปิด API/Media/ops/QA หรือผ่าน Phase 0.

- [17 — On This Day บนเว็บหลัง main features](issues/17-on-this-day-line.md): open / Delivery: after-main-features ตาม ADR-0026 ฉบับชี้แจงล่าสุด ไม่ deferred ทั้งโมดูล. คุยเอกสารและคืน API dependency สำหรับเว็บ; LINE ทีหลัง. ประวัติพัก/ถอน dependency รอบก่อนถูกแทนแล้ว.

- [16 — ตัด Family Legacy ออก](issues/16-family-legacy.md): ผู้ใช้สั่ง “Legacy ตัดออก ไม่ทำ”; resolved เพราะ removed ไม่ใช่ implementation complete. ADR-0025 แทน ADR-0023/FL-01–02/AC-FL/LG; ไม่มี API/สิทธิ์/phase/backlog ของโมดูลนี้. ประวัติเดิมด้านล่างไม่ใช่ scope ปัจจุบัน.

- [15 — ความทรงจำ (Memories)](issues/15-living-stories-model.md): [สเปก](../../docs/stories.md), ADR-0021/0022/0024; ปิดรอบปรับ 5 หมวด/3 ธีม/อัลบั้ม-ภาพเป็นฉาก/Family-หนึ่งกลุ่ม/Like และ lifecycle. MM-01–18/ST trace ครบ 20 กรณี Planned ไม่ใช่ runtime/Phase exit. API/Media/ops/QA รับรายละเอียดและหลักฐานต่อ.

- [14 — Realtime semantics และทิศทางข้อมูล](issues/14-realtime-collaboration-semantics.md): [collaboration](../../docs/board-collaboration.md), ADR-0019/0020 และ logical contract สรุป active edit/lock/lifecycle/draft/presence/Undo/Redo/หน่วย gesture และส่วนกลางยืนยัน saved; resolved เฉพาะ semantics/logical architecture. API/expiry/retention/provider/library และผลทดสอบจริงยังต้องปิดในงานปลายทาง ไม่ใช่ Phase 0 exit.

- [13 — โมเดลวัตถุและ UX บอร์ด](issues/13-board-object-model.md): [boards](../../docs/boards.md), ADR-0017/0018 และแผน MBT-01–29 รวมธีม/ห้าวัตถุ/mobile/ownership/crop/reaction/คลัง/ลบกู้/แท็ก; resolved เฉพาะขอบเขตเอกสารบอร์ด. Realtime/API/media/QA ยังรับช่วงและยังไม่ใช่ Phase 0 exit หรือ runtime ผ่าน.

<!-- เพิ่มหนึ่งบรรทัดต่อ ticket ที่ปิดแล้ว: - [ชื่อ ticket](issues/NN-slug.md): gist -->

- [ตรวจสอบ stack หลัก เวอร์ชัน และ free-tier baseline](issues/01-core-stack.md): research baseline ของ runtime/UI/data/QA พร้อม peer/license/quota caveats; รายละเอียดและ sources อยู่ใน [รายงาน stack](research/01-core-stack.md) ยังไม่ใช่หลักฐาน install/build ผ่าน
- [ตรวจสอบ Auth และช่องทางส่งอีเมล](issues/02-auth-email.md): research Better Auth/Prisma/Neon และ email providers พร้อมข้อจำกัด invite/rate limiting; รายละเอียดใน [รายงาน auth/email](research/02-auth-email.md) วิธี login/provider ต้องตัดสินต่อในชีวิตบัญชี
- [ตรวจสอบผู้ให้บริการ realtime multiplayer สำหรับบอร์ด](issues/03-realtime.md): เปรียบเทียบ managed realtime/self-host และข้อจำกัด merge/undo/offline/persistence; รายละเอียดใน [รายงาน realtime](research/03-realtime.md) ยังไม่เลือก provider หรือ semantics สุดท้าย
- [ตรวจสอบ Cloudflare R2 และ media pipeline](issues/04-r2-media.md): [รายงานสื่อ](research/04-r2-media.md) ครอบคลุม private upload/validation/derived/codecs/cleanup; R2 allowance ไม่ใช่ hard bill cap ที่ยืนยันได้ และ runtime/video limits ยังต้องพิสูจน์ ไม่เลือก provider
- [ตรวจสอบ LINE Messaging API และ Vercel Cron](issues/05-line-cron.md): [รายงาน LINE/งานตามเวลา](research/05-line-cron.md) แยก LINE OA ไทย 300 ข้อความ/เดือน, retry/privacy และ legacy Cron จาก Schedules beta; ความถี่/quota fallback ยังต้องคุยผู้ใช้
- [ตรวจสอบ backup/restore, observability และ ops บน free tier](issues/06-ops-backup.md): [รายงาน operations](research/06-ops-backup.md) แยก provider restore จาก off-provider backups; RPO/RTO รอ operator/capacity/drill และ 30 วันกับ weekly×4 ต้อง clarify
- [โมเดล Family, Member profile และปี พ.ศ.](issues/07-family-member-model.md): Member ผูกกับ Family เดียว (User เดียวผูกข้าม Family ได้แบบแยก record); ใช้ชื่อเล่น+ฉายา ไม่มีชื่อจริง/นามสกุล; เก็บปีเกิด-เสียชีวิตเป็นปี พ.ศ. เท่านั้น; lifeStatus 3 ค่า; generation คำนวณจากพ่อแม่และ Editor override ได้; event date เก็บได้ 3 ระดับความละเอียด
- [ความหมายของความสัมพันธ์และเครือญาติ](issues/08-relationship-kinship.md): เก็บจริงแค่ `parent` (subtype biological/adoptive/step/foster/unknown + roleLabel) และ `partner` (married/partnered/former + ปี พ.ศ.); พี่น้อง/ปู่ย่าตายาย/หลาน derive จากกราฟอัตโนมัติ; biological เกิน 2 เตือนไม่ block; ญาติทางเลือดเป็น partner ได้พร้อมเตือน; soft delete/restore; v1 derive 6 กลุ่มหลัก
- [กลุ่มครอบครัว/สาขา และผู้ชมเนื้อหา](issues/22-family-groups-audience.md): กลุ่มย่อยแบนมี Group Owner; 7 scoped role แบบ additive; ผู้ชม 3 ระดับ `family`/`groups`/`private` (default `family`); หลายกลุ่มเห็นแบบ union; `private` เห็นเฉพาะเจ้าของ + allowlist; ลบกลุ่มที่ถูกเนื้อหาอ้างอิงไม่ได้; Family แรกสร้างเองได้ Family เพิ่มเติมต้องได้สิทธิ์ `canCreateFamily`
- [บทบาท การมองเห็น และการเข้าถึงข้อมูลอ่อนไหว](issues/09-roles-visibility.md): Permission Matrix ระดับ Family/Group + capability override; Super Admin เท่านั้นสร้าง/เชิญ User; private allowlist เฉพาะ Member ที่มี User; Member Profile เห็นทุกคนใน Family (อีเมลเฉพาะเจ้าของ+Super Admin); 401/403/404 + signed URL ≤5 นาที; realtime ตรวจสิทธิ์ทุกครั้ง; audit log เฉพาะเหตุการณ์สำคัญ; export/delete/ownership มีกฎ last-owner
- [ความยินยอม ความเป็นส่วนตัว การเก็บรักษา export และการลบ](issues/10-privacy-retention-export.md): consent attestation + ป้าย AI + ลบ GPS จาก preview; soft delete 30 วัน → purge; sealed Capsule ไม่ถูก purge ก่อนวันเปิด; retention ตามประเภทข้อมูล; export ZIP signed link 7 วันกรองตาม visibility; incident แจ้งภายใน 72 ชม.
- [ชีวิตบัญชี การเชิญ และหลายครอบครัวต่อผู้ใช้](issues/11-auth-invite-multifamily.md): local invite/passphrase/session, Viewer self-profile, Inactive คงข้อมูล, single-use creation grant ไม่หมดอายุเอง, ป้องกันผู้ดูแลคนสุดท้าย และ no self-leave Family/optional groups; รายละเอียด [account lifecycle](../../docs/account-lifecycle.md)/[authentication](../../docs/authentication.md), ADR-0008–0013
- [ผังต้นไม้ ขนาดใหญ่ และการนำทาง](issues/12-tree-layout-scale.md): root ตามบริบท/ผังร่วม auto-only/การพับกราฟหลายสาย/search/list/fallback/PDF พร้อมสิทธิ์โปรไฟล์ owner/custodian/helper และ conflict UX ยืนยันแล้ว; [สรุปและแผนตรวจรับ](../../docs/tree-layout.md), ADR-0014–0016; ส่งต่อ API/realtime/QA/media โดย runtime/benchmark/library ยังไม่ผ่านหรือเลือกจากการปิดเอกสาร

## Not yet specified

<!-- fog: สิ่งที่อยู่ในขอบเขตแต่ยังระบุเป็น ticket ที่คมชัดไม่ได้ จนกว่า frontier จะถึง -->

- การแตกเอกสาร final รายหัวข้อและตาราง traceability (FR/AC → เอกสาร → test → milestone) — รอให้ข้อตัดสินใจหลักปิดก่อนจึงกำหนด granularity ที่เหมาะสมได้
- รายละเอียด UX และ acceptance ของ Should-have ทั้งสามโมดูล — จะชัดขึ้นเมื่อ ticket 16–18 resolved; อาจ graduate เป็น ticket เจาะจงถ้ายังมีคำถามเปิด
- การพิสูจน์ผัง 1,000 คน 10 รุ่นบนมือถือรุ่นล่าง — พฤติกรรม/fallback และแผนตรวจรับปิดใน ticket 12 แล้ว ดู [tree-layout](../../docs/tree-layout.md); methodology/device/runtime evidence อยู่ ticket 21 ยังไม่ทดสอบจริง

## Documentation reconciliation

2026-12-18: รวมข้อกำหนดปัจจุบันและตาราง supersession ใน [requirements](../../docs/requirements.md), แยกข้อขัดแย้ง/ช่องว่างใน [open questions](../../docs/open-questions.md) และเพิ่ม research pointers ข้างต้น สถานะ tickets ยังเดิม: resolved 8, open 14; ไม่ได้ resolve decision ใหม่หรือยืนยัน research ซ้ำ

คำถามที่ระบุได้แล้ว เช่น self-profile ของ Viewer, capability precedence และ media visibility อยู่ใน open questions พร้อม ticket ที่ต้องรับคำตอบ; ช่องว่าง Memory/Media/Life Book แตกเป็น [ความทรงจำ คลังสื่อ และการประกอบ Life Book](issues/23-memory-media-life-book.md) แล้ว และเป็น dependency ของ API contract; ยังไม่ resolve ไม่ถือว่ารวมเอกสารแล้ว destination สำเร็จ

## Out of scope

- Billing/subscription/paywall/payment และการเก็บข้อมูลการเงิน เลขบัตรประชาชน หรือรหัสผ่านจริงแบบอ่านกลับได้ (auth hash อยู่ในขอบเขตตาม ADR-0009)
- Public access สำหรับบุคคลภายนอก/อินเทอร์เน็ต (public guest link, public social network และการเข้าถึงโดยไม่ได้รับเชิญ) — “Public” ภายในผลิตภัณฑ์หมายถึงสมาชิกทุกคนในตระกูลเท่านั้น
- Native mobile app (iOS/Android)
- AI สร้างภาพ/การ์ตูนอัตโนมัติ และ video rendering/export
- Offline-first editing / offline sync (realtime online multiplayer อยู่ในขอบเขต)
- ภาษาอังกฤษเต็มรูปแบบใน UI รุ่นแรก (เตรียมโครงสร้าง i18n ได้)
- การเชื่อมต่อหรือนำ Recipe Book เดิมมาเป็น dependency

## Comments

### 2026-12-20 — Legacy หมวดและสิทธิ์ยืนยันแล้ว

Ticket 16 ยัง claimed: หมวดอาหาร/ประเพณี/กิจกรรม-เกม/คำสอน/อื่น ๆ แนบรูป/คลิป และสิทธิ์ทุก active member รวม Viewer สร้าง ผู้สร้าง/Family Owner ที่ดูได้จัดการ ไม่ bypass privacy/เพิ่มสิทธิ์กู้. ดู [legacy](../../docs/legacy.md)/ADR-0023/LG-01–04 (ยังไม่รัน). Next: structured recipe แบบไม่บังคับ และผู้ถ่ายทอดแยกจากผู้สร้างโดยไม่เพิ่มสิทธิ์ ไม่ใช้ flow/media exclusions ของ Story มาเอง.

### 2026-12-20 — เริ่มคลังความรู้ครอบครัว ticket 16

หลัง 15 resolved ที่ 608971b ตรวจ frontier/07/09 resolved แล้ว Codex claim 16. เตรียม [legacy](../../docs/legacy.md) และคำถามหมวดเนื้อหา/สิทธิ์รอบแรก ยังเป็นข้อเสนอไม่ใช้กฎ Story/Board แทนคำตอบเอง. Should เป็นลำดับส่งมอบ ไม่ตัดออกจาก destination เอกสาร และยังไม่เริ่ม implementation/เลือก library/provider.

### 2026-12-20 — Story creation/lifecycle/private ยืนยันแล้ว

Ticket 15 ยัง claimed: ทุก active Family member รวม Viewer สร้าง Story ตน ผู้สร้าง/Family Owner ที่ดูได้เท่านั้นจัดการ edit/publish/unpublish/archive/เปิดกลับ/ลบ ไม่มี private/groups bypass; restore สิทธิ์เดิม/OQ-09 และ tag ไม่เพิ่มสิทธิ์. ดู [stories](../../docs/stories.md)/ADR-0022/ST-01–18 (ยังไม่รัน). Next: จบเรื่อง/transition และข้อความสำหรับคลิปมีเสียงพูดก่อนสรุป Player/a11y/contract.

### 2026-12-20 — Story ผู้สร้าง/Family Owner เท่านั้นที่แก้

Ticket 15 ยัง claimed: tags ระดับเรื่องและ optimistic draft conflict ยืนยันแล้ว; ผู้ใช้เพิ่มสิทธิ์แก้เฉพาะผู้สร้าง/Family Owner ตาม [ADR-0022](../../docs/adr/0022-story-creator-and-family-owner-editing.md) ไม่ใช่ Editors ทั่วไปหรือผู้ถูกแท็ก. [ST-01–16](../../docs/stories.md) ยังไม่รัน. Next: creation/lifecycle actors/private access ให้ชัด ไม่ขยายเพียงจากสิทธิ์แก้ และไม่ใช้กฎนี้เปลี่ยน Legacy/Profile/Board.

### 2026-12-20 — Story restore เป็นร่างและไม่มีสำเนา

Ticket 15 ยัง claimed: restore กลับร่างไม่เผยแพร่เอง คงคลังเดิมถ้ามีตามสิทธิ์/30 วัน ADR-0007; ผู้ใช้ย้ำไม่มีสำเนา Story ไม่เพิ่ม Should เอง. ดู [stories](../../docs/stories.md)/ST-01–14 (ยังไม่รัน). Next: แท็กสมาชิกระดับเรื่องและ draft save conflict ก่อน player/a11y/reference/contract.

### 2026-12-20 — Story archive และ unpublish

Ticket 15 ยัง claimed: archive แยกรายการปกติแต่ผู้มีสิทธิ์ดู published ในคลังได้/read-only จนเปิดกลับ; unpublish ซ่อนจากผู้ชมคงข้อมูล/ร่างและ original. ดู [stories](../../docs/stories.md)/ตารางสถานะ/ST-01–12 (ยังไม่รัน). Next: restore-as-draft และ no-duplicate รุ่นแรกเป็นข้อเสนอ ไม่ใช้ archive เท่ากับ unpublish หรือเพิ่มสิทธิ์จาก role ของ Board.

### 2026-12-20 — Story publish readiness/failure

Ticket 15 ยัง claimed: ยืนยัน publish มีชื่อ/อย่างน้อยหนึ่งฉาก/สื่อพร้อมตามสิทธิ์ ร่างเก็บงานไม่เสร็จได้; สื่อดูไม่ได้หยุดฉากพร้อม retry/skip ไม่ข้ามเงียบ fallback ตามสิทธิ์. ดู [stories](../../docs/stories.md)/ST-01–10 ที่ยังไม่รันจริง. Next: archive/unpublish ก่อน lifecycle/tags/player/concurrency/Media/API/QA; ไม่ขยายสิทธิ์จาก Board.

### 2026-12-20 — Story ใช้เสียงคลิป/สื่อเต็ม ไม่มี crop-trim

Ticket 15 ยัง claimed: เสียงเดิมวิดีโอเปิด/ปิดได้ ไม่มีเพลง/นำเข้าเสียงเพิ่ม รูปครบกรอบ คลิปเต็ม ไม่มี crop/trim Story รุ่นแรก. ดู [stories](../../docs/stories.md)/แผน ST-01–08 ที่ยังไม่รันจริง ไม่เปลี่ยน crop Board/audio โมดูลอื่น. Next: publish readiness และ media failure retry/skip/fallback ตามสิทธิ์ ก่อน lifecycle/permissions ต่อ.

### 2026-12-20 — Story playback/metadata และไม่มี narration

Ticket 15 ยัง claimed: ยืนยันเปิดเรื่องรอกดเล่น ภาพ 5 วินาทีปรับได้ คลิปจบไปต่อ หยุด/ย้อน/ข้าม และตัดเสียงบรรยายเพิ่มออก ไม่เลื่อนเป็น Should เอง. ชื่อเรื่องบังคับ ปกจากสื่อแรกเปลี่ยนได้ เรื่องย่อ/วันที่ไม่บังคับ ดู [stories](../../docs/stories.md)/แผน ST-01–06 (ยังไม่รัน). เสียงเดิมคลิป/เพลงและ crop/trim Story ยังรอคำตอบ ไม่ตัด audio ของระบบทั้งหมดโดยปริยาย.

### 2026-12-20 — ฉากเรื่องเล่าหนึ่งสื่อและข้อความ/เสียงไม่บังคับ

Ticket 15 ยัง claimed: ยืนยันเลือกรูป/คลิปหลายชิ้นแล้วหนึ่งชิ้นต่อ Scene จัดลำดับใหม่ได้ และทำเรื่องจากภาพ/คลิปโดยไม่ใส่ข้อความหรือเสียงบรรยายได้. ดู [stories](../../docs/stories.md)/Glossary; caption/transcript/alt baseline ไม่ถูกตัด. Next: playback/duration และ metadata ที่บังคับ/ค่าเริ่มต้น ไม่เดาค่าจาก prototype.

### 2026-12-20 — Stories หลายรูป/วิดีโอ และร่างแยก

ผู้ใช้ขอคุย Stories ต่อทันทีหลังถามเรื่องข้าม จึงไม่ defer/drop. Ticket 15 ยัง claimed: ยืนยันเน้นหลายรูป/วิดีโอและแก้ published ผ่านร่างแยกจน publish ใหม่ ดู [stories](../../docs/stories.md)/ADR-0021. จำนวนสื่อต่อฉากและข้อความ/เสียงบังคับหรือไม่ยังต้องคุย ไม่ใช้คำตอบ many photos เป็นการ freeze ว่าฉากละหนึ่งใบ และไม่เลือก library/provider.

### 2026-12-20 — เริ่ม Story ticket 15

หลัง 14 resolved ที่ 1ee48aa ตรวจ frontier/dependencies 04/07/09 resolved แล้ว Codex claim 15. เริ่ม [stories](../../docs/stories.md) ด้วยคำถามโครงสร้างฉากและแก้ฉบับเผยแพร่เป็นร่างแยก; ยังเป็นข้อเสนอ ไม่ใช้กฎ Board/no-video หรือ Family Owner ทุกวัตถุไปตัดหรือเพิ่มสิทธิ์ Story. ยังไม่เลือก library/provider/ทำ implementation.

### 2026-12-20 — Draft lifetime/หลายหน้า และร่าง contract

Ticket 14 ยัง claimed: ผู้ใช้ยืนยัน draft เครื่อง/บัญชีเดิม ≤24 ชั่วโมงข้าม refresh ล้างตามเหตุการณ์/ตรวจสิทธิ์ก่อนคืน และ User เดียวหลายหน้า/เครื่องยังรอชิ้น busy/history แยกหน้า. [Contract draft](../../docs/board-realtime-contract-draft.md) เป็นข้อเสนอของ agent ให้ส่วนกลางรับรองข้อมูล/สิทธิ์และป้องกันคำสั่งซ้ำ ยังไม่ใช่การเลือก architecture/library/provider. Next: ยืนยันแนวทางและหน่วย Undo ก่อนสรุป semantics/งานส่งต่อ.

### 2026-12-20 — Undo coverage/skip/redo ยืนยันแล้ว

Ticket 14 ยัง claimed: Undo/Redo ย้อนคำสั่งตนด้านวัตถุ/จัดแผ่น ไม่รวม reaction/lifecycle/metadata ทั้งบอร์ดหรือสิทธิ์ถังขยะ; conflict แจ้ง/ข้ามโดยไม่ย้อนอย่างอื่นในการกดครั้งเดียว คำสั่งใหม่ในขอบเขต Undo ล้าง Redo ของแผ่นนั้นของตน. ดู [collaboration](../../docs/board-collaboration.md)/ADR-0019/MBT-26. Next: draft lifetime และบัญชีเดียวหลายหน้า/เครื่อง; ยังไม่เลือก protocol/provider/library.

### 2026-12-20 — Busy-object และ presence ยืนยันแล้ว

Ticket 14 ยัง claimed: ยืนยันให้ lock/layer/delete รายชิ้นรอจนว่างแม้เป็น Owner และ presence ใช้ชื่อเล่น/รูปโปรไฟล์/บอร์ด/ชิ้น/ตำแหน่งปัจจุบัน ไม่แสดงข้อความร่างหรือเก็บ cursor history ถาวร. ดู [collaboration](../../docs/board-collaboration.md)/ADR-0019 และแผน MBT-25/26. ถัดไป undo coverage/skip/redo และ draft/pending command/expiry/contract; ไม่เลือก provider/library จากข้อยืนยันนี้.

### 2026-12-20 — Board action ระหว่างแก้และ undo lifetime

Ticket 14 ยัง claimed: ยืนยัน delete/archive ระหว่างมีคนแก้ต้องเตือนและหยุดแก้/บันทึกที่ขัดสถานะ ไม่ส่งร่างกลับเอง; history Undo/Redo ของตนแยกแต่ละแผ่นในรอบหน้า Boards ไม่อยู่ข้าม refresh/ออกหน้า แต่งานบันทึกอยู่. ดู [collaboration](../../docs/board-collaboration.md)/ADR-0019. Next: ชิ้น busy กับ manual lock/layer/delete และ presence/ความเป็นส่วนตัว; ไม่กำหนด protocol/timeout จากคำตอบนี้.

### 2026-12-20 — ยืนยันการปล่อยวัตถุและร่างข้อความ

Ticket 14 ยัง claimed: ผู้ใช้ยืนยัน save/cancel ปล่อยอัตโนมัติ หลุด/ปิดแอปไม่ค้าง; offline หยุดแก้แต่คงข้อความร่างชั่วคราว กลับมาโหลดล่าสุดและทบทวนก่อนส่ง. ดู [collaboration](../../docs/board-collaboration.md)/ADR-0019. ยังไม่เลือก timeout/อายุและที่เก็บร่าง หรือรับรอง pending command/retry/history/presence ว่าปิดครบแล้ว.

### 2026-12-20 — Realtime รอบแรกยืนยันแล้ว (14 ยัง claimed)

ผู้ใช้ยืนยันแก้วัตถุทีละคนเฉพาะระหว่างลงมือ ไม่ยึดจากแค่เลือก และ undo ไม่ย้อนทับชิ้นที่คนอื่นแก้ต่อพร้อมแจ้งเหตุผล. ดู [ADR-0019](../../docs/adr/0019-board-object-edit-reservation-and-safe-undo.md)/[collaboration](../../docs/board-collaboration.md). ยังรอ release/reconnect/history/presence/contract; ไม่ใช้คำตอบนี้เลือก timeout/protocol/provider หรือ resolve 14.

### 2026-12-19 — เริ่ม realtime ticket 14

หลังปิด 13 ที่ 2ba4eb9 ตรวจ frontier/dependencies 03/09/13 resolved แล้ว Codex claim 14. [ร่าง collaboration](../../docs/board-collaboration.md) แยกข้อยืนยันจากข้อเสนอ conflict/undo รอบแรก; ยังไม่มีคำตอบให้แก้ทีละคนต่อชิ้นหรือเลือก protocol/provider และไม่เริ่ม implementation. ขอบเขตรูป profile/คลังและ media matrix ส่ง 23/19 ตาม Comments ล่าสุด ไม่ทำเหมือนทุก Media ถูกประกาศทั้ง Family แล้ว.

### 2026-12-19 — ความคืบหน้าบอร์ด (ticket 13 ยัง claimed)

ข้อกำหนดบอร์ดล่าสุดดู [boards](../../docs/boards.md) / ADR-0017/0018 และแผน [MBT-01–29](../../docs/board-acceptance.md). บอร์ดเฉพาะ Family ทุกสมาชิกรวม Viewer สร้าง/ร่วมเพิ่มได้, Family Owner จัดการทุกบอร์ด/ทุกวัตถุได้ คงเครดิตเดิม; ข้อนี้แทนข้อความ Board private/group และ Viewer read-only ในบันทึกเดิมเฉพาะโมดูลบอร์ด. สรุปเครื่องมือ/ธีม/mobile/crop/reaction/lifecycle จากคำตอบผู้ใช้แล้ว; ไม่ใช่ผล runtime หรือการ resolve realtime/media/API และไม่เริ่ม Phase 1.

### 2026-12-18 — ขนาด pilot และประสบการณ์แก้ร่วมกัน (คำตอบผู้ใช้)

ผู้ใช้แนบภาพผังตัวอย่างที่แบ่งสาขา A/B/C และยืนยันว่าตายายมีลูกจริง 8 คน คาดว่าสัปดาห์แรกมีคนเข้าใช้พร้อมกันประมาณ 10 คน ส่วนใหญ่เป็นการดู ผู้ใช้กังวลการแก้ข้อมูลหรือรูปภาพพร้อมกัน และต้องการให้ประสบการณ์บอร์ดคล้าย FigJam

สิ่งที่ยืนยัน: ประมาณ 10 concurrent users ช่วงสัปดาห์แรก, ส่วนใหญ่ดู, ต้องรองรับการแก้ร่วมกันบนบอร์ด ภาพตัวอย่างไม่ใช่ผังครบทั้งหมดและไม่ใช่ข้อกำหนดให้จำกัดจำนวนลูก/สาขา; ไม่ได้ยืนยันจำนวน Family ที่เปิดทดลอง จำนวน User รวม จำนวน editors ต่อบอร์ด หรือว่า 10 คนจะอยู่ห้องเดียวกัน

สิ่งที่ยังต้องถาม: ต้องรองรับทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันหรือไม่, งบรวมบริการ/เดือน และรายละเอียด conflict/undo ของบอร์ดกับการแก้ Member Profile/เปลี่ยนรูป แยกกัน คำว่า “คล้าย FigJam” ยังไม่ใช่การรับรองทุก feature ของ FigJam หรือการเลือก library/provider

นำข้อมูลนี้ไปใช้ประกอบ [วัตถุบอร์ด](issues/13-board-object-model.md), [realtime semantics](issues/14-realtime-collaboration-semantics.md), [API contract](issues/19-api-contract.md) และ [QA/performance](issues/21-testing-accessibility-performance.md); ยังไม่ resolve tickets จากคำตอบบางส่วนนี้

### 2026-12-18 — ยืนยัน 10 editors และการใช้งานฟรี (คำตอบผู้ใช้เพิ่มเติม)

ผู้ใช้ตอบ yes ให้เผื่อทั้ง 10 คนแก้บอร์ดเดียวกันพร้อมกันได้ แม้ปกติส่วนใหญ่จะดู และยืนยันว่าเว็บใช้กันเองในครอบครัว ไม่มีการเก็บเงินหรือเสียเงินในการใช้บริการ และไม่ใช้ library ที่เสียเงิน

ข้อกำหนดปัจจุบัน: รองรับอย่างน้อย 10 concurrent editors ในบอร์ดเดียว; ไม่มี billing/subscription/paywall สำหรับผู้ใช้ และเลือก library ที่ใช้ฟีเจอร์จำเป็นได้โดยไม่ซื้อ license/paid add-on ยึดงบบริการตั้งต้น 0 บาทและประเมินแนวทางบนบริการฟรี/free tiers หากข้อจำกัดทำให้ต้องเสียเงิน ห้ามเลือก paid plan/อัปเกรดโดยอัตโนมัติ ต้องนำข้อจำกัดและทางเลือกกลับมาคุยก่อน ไม่ตัด requirement 10 editors เอง

ยังต้องตรวจข้อเท็จจริงจาก research ว่าบริการฟรีรองรับ 10 editors พร้อม viewers, ปริมาณการใช้งาน/สื่อ/backup และฟีเจอร์ที่จำเป็นได้จริงหรือไม่; การยืนยันงบไม่ใช่หลักฐานว่า free tier พอ และยังไม่ได้เลือก provider/library ส่วนจำนวน Family/User รวมยังไม่ยืนยัน

### 2026-12-18 — บัญชีรอบ 1: self-profile ยืนยันแล้ว, login ยังเปิด

ผู้ใช้ยืนยัน Viewer แก้ข้อมูลพื้นฐาน/รูปตัวเองได้ ไม่แก้ relationships/คนอื่น บันทึก [ADR-0008](../../docs/adr/0008-viewer-self-member-profile-edit.md) และ Glossary แล้ว; เป็นข้อยกเว้นจาก Viewer read-only เดิม ไม่ใช่การ resolve [ชีวิตบัญชี/คำเชิญ](issues/11-auth-invite-multifamily.md) ทั้ง ticket

ผู้ใช้ขอข้อเสนอ login สำหรับผู้สูงอายุในครอบครัวที่ไม่ใช้อีเมล/ชื่อจริง และขอพักการยอมรับคำเชิญจน login ชัดเจน [ทางเลือก login](login-options.md) แยกข้อเท็จจริง/ข้อเสนอ LINE, ลงทะเบียนเครื่องและ PIN; ยังไม่ได้เลือก login/provider/library และไม่ถือว่าถ้อยคำ “ไม่มีข้อมูลลับ” เป็นการยกเลิกกฎ Family/roles/private ที่ตกลงแล้ว

### 2026-12-18 — ทิศทาง login ไม่ผูกบริการภายนอก

ผู้ใช้ต้องการหลีกเลี่ยง LINE/การผูกข้อมูลส่วนตัวกับบริการภายนอก และเสนอให้สร้างลิงก์ส่งให้ A, A กด/กรอกรหัสแล้วจำ session หรือมี dropdown User บนหน้า login โดยถามความปลอดภัย ยังไม่ได้เลือก flow, ชนิด/ความยาวรหัส, อายุ session หรือการยืนยันผู้รับครั้งแรก

ข้อเสนอ/แหล่งประกอบอยู่ใน [ทางเลือก login ล่าสุด](login-options.md): เชิญเฉพาะคนและแยก login ปกติ, ไม่แสดงรายชื่อทุกคนบนหน้า public เป็นค่าเริ่มต้น, ใช้ session มีอายุ/เพิกถอนได้ และ recovery โดยผู้ดูแล; ยังไม่ยืนยันข้อเสนอแทนผู้ใช้

### 2026-12-18 — เลือก local login และผู้ดูแลคนเดียว

ผู้ใช้มอบหมายให้ agent เลือกวิธีที่ใช้ง่ายและปลอดภัยในขอบเขต login จึงเลือก [local invite/passphrase/session](../../docs/authentication.md) ตาม ADR-0009 แทน email OTP/LINE และ public dropdown: invitation+activation code อายุ 24 ชม./ใช้ครั้งเดียว, passphrase ส่วนตัว, จำเครื่องสูงสุด 30 วัน, ยอมรับก่อนเข้า Family, reset/revoke ได้ ไม่เลือก library หรือเริ่ม code

ผู้ใช้ยืนยันเป็น Super Admin คนเดียวก่อน จึงมี private bootstrap และ recovery codes แสดงครั้งเดียวให้เก็บนอกระบบ ไม่เพิ่ม backup admin เอง; ส่วน account lifecycle/หลาย Family/วิธีกู้ผ่าน infrastructure ยังต้องปิดใน tickets ที่เกี่ยวข้อง

### 2026-12-18 — Inactive และสิทธิ์สร้าง Family เพิ่ม

ผู้ใช้ยืนยันปิดบัญชี/Inactive คือเข้าใช้ไม่ได้แต่ทุกอย่างอยู่เหมือนเดิม จึงไม่ลบ User/credentials/Member/Profile/เนื้อหาหรือเปลี่ยนเครดิตผู้สร้างอัตโนมัติ ตาม ADR-0010; privacy deletion/ออก Family เป็นอีก action

ผู้ใช้ยืนยัน “อนุญาตหนึ่งครั้ง สร้างเพิ่มได้หนึ่ง Family” และ A ที่เข้าตระกูลแล้วแต่ยังไม่เคยสร้างเอง “ต้องขออนุญาตสร้างเพิ่มหนึ่ง Family” ตาม ADR-0011; การสร้างล้มเหลวไม่กิน grant และ retry ไม่สร้างเกินหนึ่ง Family จากสิทธิ์เดียว ยังไม่ถือว่าคำตอบส่วนนี้ปิด ticket บัญชีทั้งหมด

### 2026-12-18 — ยืนยัน Family หลัก/กลุ่ม optional และปิดงานบัญชี

ผู้ใช้ยืนยัน grant รอใช้ได้จนถูกถอนและป้องกัน Super Admin คนสุดท้าย จากนั้นแยกกรณีออกกลุ่มย่อยจากตระกูลใหญ่ และยืนยันไม่มี self-leave ตระกูลใหญ่แต่ผู้ดูแลถอดสิทธิ์ได้โดยข้อมูลคงเดิม User จะไม่มีหรือมีหลายกลุ่มก็ได้ ถ้าหยุดทั้งบัญชีใช้ Inactive ตาม ADR-0012/0013; ผลตรวจรับและ resolution อยู่ใน ticket ชีวิตบัญชี/คำเชิญ

### 2026-12-21 — ประมาณการบัญชีและคนใช้งานจริง

ผู้ใช้ตอบ “all user อาจจะมี 30 คน แต่คนที่เข้ามาใช้งานจริงๆ อาจจะมี 12 คน”. เป็นประมาณการทั้งหมด/ใช้งานจริง ไม่ใช่hardcapหรือ12concurrent ไม่ลด10editorsบอร์ดเดียว. ถามจำนวนFamilyใหญ่แยกพื้นที่แล้ว ยังรอคำตอบ; กลุ่มย่อยไม่ใช่Familyเพิ่ม. ดู [กรอบพื้นที่ไฟล์](../../docs/storage-planning.md) สำหรับสูตรสมมติที่ไม่ใช่provider allowance.

### 2026-12-21 — เริ่มต้น1ตระกูลใหญ่และประมาณ3กลุ่มย่อย

ผู้ใช้ชี้แจง “ตระกุลหรือ family ใหญ่ มีอันเดียวดิ่ แต่แยกตระกูลย่อย อาจจะมีคนแยกออกมาสักสาม ตระกุลย่อย”. บันทึกเริ่มต้น1Family/อาจ3Family Groupsภายใน ไม่ใช่3Familyแยก. กองกลางพื้นที่1Family/count quotaรายUser-Familyไม่คูณกลุ่ม ไม่สมมติแบ่ง30บัญชีเท่ากัน; หลายFamily/grantsอนาคตและกลุ่ม0+เดิมยังใช้. จำนวนกลุ่มประมาณการไม่hardcap. ไม่ถามจำนวนFamilyเริ่มต้นซ้ำ เหลือปริมาณไฟล์/viewersพร้อมกัน.

### 2026-12-21 — จำนวนไฟล์ยังไม่ทราบ เดินเอกสารต่อ

ผู้ใช้ตอบ “ยังไม่ทราบจำนวนรูปกับวิดีโอ ทำเอกสารต่อได้เลย”. บันทึกunknownไม่ใช้0/ยอดเต็มquotaแทนforecast ไม่ถามตัวเลขเดิมซ้ำเพื่อบล็อกdocs; 1Family/อาจ3กลุ่ม/30บัญชี/12คนใช้งานจริงและ10editorsเดิมคงอยู่. เพิ่ม [ผลทบทวนขอบเขต23](media-life-book-review.md) เป็นคิวproduct decisions+งานcontract/QA ไม่ใช่resolve23หรือเลือกGB/provider/library.

### 2026-12-22 — ความคืบหน้าAPI19

มีdraftสัญญากลางที่ไม่ผูกlibraryและAPI-C-01–12Planned; HTTP/error/fields/TTLไม่ใช่คำตอบที่ยืนยันแล้ว. รอยืนยัน: หากเปิดลิงก์ไปยังเนื้อหาที่ไม่มีสิทธิ์อ่าน ให้แสดง “ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง” โดยไม่แสดงชื่อ/รูปหรือบอกว่ารายการนั้นยังอยู่จริง; ถ้ายังอ่านได้แต่แก้ไม่ได้ จึงบอกว่าไม่มีสิทธิ์แก้ไข. เป็นข้อเสนอUXสำหรับ403/404 ยังไม่ถือว่าผู้ใช้ตอบแล้ว. ยังไม่resolve19หรือผ่านPhase0.

### 2026-12-22 — ยืนยัน 403/404 และเริ่ม action map

19claimed owner OpenCodeรับช่วงจากCodex. ผู้ใช้ยืนยันข้อความ 404/403 หลัง login: อ่านไม่ได้→“ไม่พบรายการหรือคุณไม่มีสิทธิ์เข้าถึง”โดยไม่เผยชื่อ/รูป/preview/การมีอยู่; อ่านได้แต่แก้ไม่ได้→“ไม่มีสิทธิ์แก้ไข”; login/activation/คำเชิญคงgeneric. บันทึก ADR-0006/requirements/api-contract/open-questions. ร่าง [route/action map](../../docs/api-action-map.md) ครบกลุ่มในinventory พร้อมactor/guards/trace Planned; fields/limits/TTL/deny scope/security ยังไม่freeze ไม่resolve19.

### 2026-12-22 — คำเชิญ User เดิม, explicit deny และสัญญาต่อ action Foundation

ผู้ใช้ยืนยันเพิ่ม: Owner เชิญ User เดิมด้วย username แบบตรงตัว ไม่มี list/search/directory ข้าม Family และตอบ generic เมื่อไม่พบ/Inactive/ไม่มีสิทธิ์ (ADR-0009/authentication/account lifecycle); explicit deny ใช้เฉพาะ adjustable capability เหนือ grant ไม่ตัดสิทธิ์พื้นฐานสมาชิก Family และไม่ข้าม privacy/visibility/time/ownership/consent/quota/last-owner-safety (ADR-0006/permissions/OQ-02). ร่าง [api-action-contract](../../docs/api-action-contract.md) Foundation: envelope/error/idempotency/revision/atomic/paging + per-action A/B/C/G; ยังไม่ freeze/TBD หลายค่า ไม่resolve19.

### 2026-12-22 — สัญญาต่อ action รอบ Modules

ร่าง [api-action-contract-modules](../../docs/api-action-contract-modules.md): per-action Boards/Realtime, Memories, Media, On This Day เว็บ, Time Capsule, Privacy/export/admin ops พร้อม revision/state/validation/atomic/idempotency/errors และ OQ ที่ยังเปิด (OQ-02/04/07/08/09/11/12/13, break-glass, technical values). รอบนี้ไม่มีการตัดสินผลิตภัณฑ์ใหม่ ไม่resolve19/ไม่เริ่ม code/library.

### 2026-12-22 — ผู้มีอำนาจ explicit deny และผลกระทบ URL/export

- Explicit deny authority: FO ตั้ง/ถอน deny ได้เฉพาะสมาชิกที่ไม่ใช่ Family Owner (รวม Group role); capability ระดับ FO/platform เป็นของ SA เท่านั้น; คง last-owner/last-SA safeguards. Representation/catalog/inheritance/revocation ยังเปิด OQ-02. บันทึก ADR-0006/permissions/requirements/open-questions/api-action-contract.
- OQ-07: ผู้ใช้ยืนยันผลกระทบ — media/preview/thumbnail URL ที่ออกแล้วใช้ได้จนหมดอายุ ≤5 นาทีหลังถอนสิทธิ์/ซ่อน/ถอน consent; export download ตรวจสิทธิ์/ตัดทันทีทุกครั้งที่โหลด (ไม่พึ่ง signed bearer link 7 วัน); ไฟล์ที่ดาวน์โหลดออกนอกระบบแล้วเรียกคืนไม่ได้. เหลือ mechanism/cache/artifact proof ใน API19/Ops20/QA21. บันทึก ADR-0007/0010/requirements/open-questions/api-action-contract-modules. ยังไม่resolve19/ไม่เริ่ม code/library.

### 2026-12-22 — OQ-08/OQ-09 และ Family invariant

- OQ-08: Family ถูกลบแต่ sealed Capsule ยังไม่ถึงกำหนด → เก็บ Capsule+รายชื่อผู้รับเดิมจนถึงวันเปิด; ผู้รับ User เดิม active login เปิดได้แม้ไม่มี membership ของ Family ที่ลบ; เจ้าของ active ยกเลิก/ลบก่อนกำหนด; FO/SA ไม่อ่าน body/preview/URL; ไม่เพิ่มผู้รับ/ไม่ฟื้น Family; ไม่มีผู้รับที่ใช้ได้เหลืออยู่คงถึงกำหนดแล้ว purge; CAP-33/34. เหลือกลไก/หลักฐานใน API19/Ops20/QA21.
- Family invariant: Active User ต้องมี Family ใหญ่ ≥1 Family เสมอ; ถอด membership/ลบ Family ที่ทำให้เหลือศูนย์ถูกบล็อกจนกว่าจะเพิ่มเข้า Family อื่น (ไม่มี auto-move); บัญชีรอรับคำเชิญ/ยังไม่เปิดใช้ยกเว้นจนกว่า accept/activate; Inactive ก่อนเปิด Active ต้องมี ≥1 Family.
- OQ-09: Blind restore โดย FO/SA ใน 30 วัน เห็นเฉพาะ metadata ที่ไม่ใช่เนื้อหา (ชนิด/วันที่ลบ/เจ้าของ/จำนวน refs) ไม่มีชื่อ/preview/body/สื่อ; restore คืน visibility/ผู้ชม/เจ้าของ/สิทธิ์เดิม ไม่เพิ่มสิทธิ์อ่าน/admin; audit; เจ้าของกู้คืนของตนได้. เหลือ authorization/transaction/หลักฐาน Ops/QA.
- บันทึก ADR-0007/0013/0027/0029, requirements, permissions, account-lifecycle, open-questions, time-capsule, API docs, tickets 18/19/20/21. ยังไม่resolve19/ไม่เริ่ม code/library.

### 2026-12-22 — OQ-02 capability catalog และไม่ทำ break-glass

- OQ-02: ผู้ใช้ยืนยัน capability override ครอบคลุมเฉพาะงานบริหาร/จัดการที่เหนือ baseline — catalog `graph.manage`, `tree.root.manage`, `group.manage`, `board.manage_all`, `quota.manage`, `export.family`, `audit.read` ตาม scope; ไม่มี capability ให้แก้ Memories/Profile/Capsule ของคนอื่น/time/privacy/สิทธิ์เจ้าของไฟล์; role-only powers (ตั้งค่า Family/membership/role/Owner/creation grant/GB/storage cap/platform role) ไม่อยู่ใน override รุ่นแรก; FO ตั้ง/ถอน allow/deny เฉพาะ non-FO และไม่เกินระดับ/scope, ระดับ FO/platform/Family Owner เป็นของ SA; representation/inheritance/revocation/role-preset mapping ยังเปิด OQ-02. บันทึก ADR-0006, permissions, requirements, open-questions, api-action-contract ข้อ 2, api-action-map.
- Break-glass: ผู้ใช้ยืนยัน **ไม่ทำช่องทาง break-glass ในแอปรุ่นแรก**; ไม่มี role/ปุ่ม/API ให้ SA/FO อ่าน private; คำขอตามกฎหมาย/ฉุกเฉินเป็นกระบวนการนอกระบบ (ขอความยินยอมเจ้าของ/คำสั่งศาล); offline infrastructure runbook มี audit/แจ้งเจ้าของ ไม่นับเป็น feature. บันทึก ADR-0005/0006, requirements, permissions, open-questions, api-action-contract-modules/map. ยังไม่resolve19/ไม่เริ่ม code/library.

### 2026-12-22 — OQ-12 backup rotation: 5 weekly snapshots ≥30 วัน

ผู้ใช้ยืนยัน: backup weekly 5 snapshots ลบชุดเก่าสุดหลัง backup ใหม่สำเร็จและอายุครบ 30 วัน; RPO ≤7 วัน/RTO เป้า 24 ชม.; พื้นที่≈5× snapshot + temporary/drill; capacity/provider/operator/drill ยังต้องพิสูจน์ Ops20/OQ-11/QA21. บันทึก ADR-0007/requirements/open-questions/api-action-contract-modules/map, tickets 19/20/21. ยังไม่resolve19/ไม่เริ่ม code/library.

### 2026-12-22 — Cross-cutting contract: idempotency/security/paging/errors

ร่าง [api-cross-cutting-contract](../../docs/api-cross-cutting-contract.md) รวบ idempotency key/result retention K0–K3 ต่อ action, security/cookie/CSRF/CORS/session/reauth/rate-limit buckets (ตัวเลขใหม่ยังเปิด), paging/cursor/query/tie-breakers (Life Book EventDate comparator, OD roundKey, search/cache), canonical error catalog. เป็นข้อเสนอ ไม่ freeze TTL/header/algorithm/library และไม่ resolve19.

### 2026-12-22 — Capability override contract และ trace matrix

ร่าง [api-capability-contract](../../docs/api-capability-contract.md) (OQ-02: catalog 7 capabilities, role presets, evaluation/inheritance/deny precedence, endpoints/audit/K2, tests CAP-OV-01–12) และ [api-trace-matrix](../../docs/api-trace-matrix.md) (API-C-01–12 + module acceptance→contract rows→QA/Ops scenarios + open proofs). ยังไม่ freeze enum/field/UI/tests/library/ไม่ resolve19/ไม่เริ่ม code/library.

### 2026-12-22 — Reference/cleanup/storage contract (OQ-04)

ร่าง [api-reference-cleanup-contract](../../docs/api-reference-cleanup-contract.md): reference graph ต่อ Board/Memories/Profile/Capsule/Media derived/export/backup, cleanup eligibility/claim/race, count quota vs bytes/reservation/reclaim, retention/export/backup/deletion-ledger, tests CLEAN-01–12. ยังไม่ freeze schedule/provider/GB/reservation/library/ไม่ resolve19.

### 2026-12-22 — Capsule หลังลบ Family และ blind restore mechanism

ร่าง [api-capsule-restore-mechanism](../../docs/api-capsule-restore-mechanism.md): OQ-08 preserved sealed Capsule/frozen recipients/owner cancel-delete/no-membership open/no-recipient due-then-purge/due-time races/export-backup deletion ledger; OQ-09 blind restore metadata-only/no extra rights/30-day retention/races/audit + tests CAP-RS-01–08. ยังไม่ freeze schema/scheduler/fields/UI/library/ไม่ resolve19.

### 2026-12-22 — Media access URL/export download และ parameter register

ร่าง [api-access-export-contract](../../docs/api-access-export-contract.md) (OQ-07: signed URL ≤5 นาที/ทางเลือก proxy/cache, export download ตรวจสิทธิ์ทุกครั้ง/ไม่ใช่ bearer 7 วัน/revocation invalidation, URL-EXP-01–10) และ [api-parameter-register](../../docs/api-parameter-register.md) (แยกยืนยันแล้ว/ข้อเสนอ/เปิด: auth/session/quota/media/retention/TTL/limits/rate/GB + PARAM-01–08). ยังไม่ freeze mechanism/ค่าเทคนิค/provider/library/ไม่ resolve19.

### 2026-12-22 — Field/ID/revision conventions

ร่าง [api-field-conventions](../../docs/api-field-conventions.md): JSON/ID opaque/null-omit/unknown fields/partial update/timezone-Instant/EventDate/precision/revision units รวม/envelope/paging/idempotency/projection/error precedence + FIELD-01–06. ยังไม่ freeze schema/field/enum/library/ไม่ resolve19.

### 2026-12-22 — API freeze checklist

สร้าง [api-freeze-checklist](api-freeze-checklist.md): ตาราง deliverables → ร่าง → ช่องว่างก่อน freeze → เจ้าของ/เกต ครบทุก contract, คำถามผลิตภัณฑ์ที่ยังต้องถาม (ยังไม่มี blocking; OQ-08 owner cancel draft location รอตอน freeze mechanism), เงื่อนไขปิด 19/Phase 0. ยังไม่ resolve19.

### 2026-12-22 — Routing/URL/versioning conventions

ร่าง [api-routing-conventions](../../docs/api-routing-conventions.md): namespace `/api/auth|me|admin|families`, action subresource/HTTP method/status/async, versioning `/api` v1 + `/api/v2` breaking (ข้อเสนอ), query allowlist/no bulk/no client field-selection v1, header/CORS policy + ROUTE-01–06. ยังไม่ freeze route/method/header/library/ไม่ resolve19.

### 2026-12-22 — Enum/field register และ action trace map

ร่าง [api-enums-fields-draft](../../docs/api-enums-fields-draft.md) รวม enum/field wire ที่เสนอเทียบความหมายที่ยืนยัน + naming conflicts + open freeze; [api-trace-matrix](../../docs/api-trace-matrix.md) §4 scenario ID index และ §2.1 action-group → scenario ID map (Planned); enum register ตรวจกับ boards/stories/ADR แล้ว. ยังไม่ freeze enum/field/schema/library/ไม่ resolve19.
