# UI / Theme Direction — ข้อเสนอภาพจำสำหรับ Our Roots (Draft)

> **สถานะเอกสาร (2026-12-26):** v1 frozen specification ตาม [ADR-0046](adr/0046-v1-freeze-and-phase0-gate.md) — เอกสารนี้เป็นข้อกำหนด/แนวทาง ไม่ใช่สถานะงานปัจจุบัน; ถ้อยคำเช่น “ร่าง/กำลังปิดคำถาม/Planned/ยังไม่ freeze” ในเนื้อหาเป็นสถานะ ณ วันที่จัดทำ/ก่อน freeze. สถานะ implement และงานที่เหลือดู [STATUS](STATUS.md) · [PROGRESS](PROGRESS.md) · [work-plan](work-plan.md)

> **อัปเดต design 2026-12-23 — [ADR-0047](adr/0047-mascot-and-motion-design.md):** ตัวการ์ตูน **อาตี๋ (`attee`)** + แนว **Modern Heritage 2.0 × Playful Modern** + motion/scroll storytelling + ธีมบอร์ดแบบมีลวดลาย 3 แบบ อยู่ใน [mascot-design-and-motion.md](mascot-design-and-motion.md) และภาพต้นแบบ [design/attee-mascot-concept.html](design/attee-mascot-concept.html); เอกสารนี้คงสี/ตัวอักษร/contrast ของ Theme A และชื่อธีมบอร์ดเดิม — ข้อความเดิมที่ระบุว่าห้าม auto-moving/parallax หรือข้อเสนอธีมบอร์ดแบบสีพื้น/ข้อเสนอเก่า ให้ยึด ADR-0047/spec ใหม่.

สถานะ: **ผู้ใช้เลือกแนวทาง A — Modern Heritage 2.0 เป็น theme หลักแล้ว 2026-12-22 ([ADR-0040](adr/0040-ui-theme-modern-heritage-2.md))**; รายละเอียด tokens/typography/contrast/component/Board themes/Memories themes ในเอกสารนี้ยังเป็นข้อเสนอ implementation baseline ที่ต้อง finalize/ทดสอบก่อน freeze และ**ยังไม่เริ่ม UI implementation**; ต่อยอดจาก [requirements](requirements.md) (Modern Heritage เป็นทิศทางปัจจุบัน, UX-01–06), [prototype](../prototype/README.md), [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md) และ [ux-flows-draft](ux-flows-draft.md). สี/ฟอนต์/animation tokens ทั้งหมดในเอกสารนี้เป็นข้อเสนอออกแบบ ไม่ใช่ข้อกำหนดผลิตภัณฑ์ที่ยืนยันแล้วทั้งหมด.

## 0. สรุปรวมสำหรับตัดสินใจ

- **แนวทางหลักที่ผู้ใช้เลือก 2026-12-22: A — Modern Heritage 2.0 (“สมุดครอบครัวไทย”)** — ต่อยอด Modern Heritage เดิมให้ชัดเรื่อง token/contrast/Thai typography: กระดาษครีมอุ่น เขียวป่าลึก ทองเหลือง และอิฐแดงเป็นจุดเน้น; อ่านง่ายสำหรับทุกวัยและยังดูทันสมัย ([ADR-0040](adr/0040-ui-theme-modern-heritage-2.md)).
- **ทางเลือกภาพจำ 3 แนวทางที่ไม่ได้เลือกเป็น theme หลัก (เก็บไว้เป็นทางเลือกในอนาคต):** B — Indigo Loom (ครามทอมือ × ดินเผา), C — Sunlit Scrapbook (อัลบั้มแดดอุ่น), D — Botanical Calm (สวนพฤกษาเงียบ) — รายละเอียดใน §3.
- **ไม่เปลี่ยนสินค้า/ฟีเจอร์:** ธีมเป็นชั้นภาพ (visual layer) เท่านั้น; ธีมบอร์ด 3 แบบและธีม Memories 3 แบบยังใช้ชื่อ/ค่าเริ่มต้นตาม [boards](boards.md), [stories](stories.md) — รายละเอียดใน §5–§6.
- **หลักที่ยึดทุกแนวทาง:** mobile-first 360–1440px, ภาษาไทย-first, เนื้อหา ≥17–18px (ไม่ต่ำกว่า 16px), touch target ≥48×48px, WCAG 2.2 AA, zoom 200%, reduced motion, ไม่มี autoplay เสียง, ไม่พึ่งสีอย่างเดียว, ไม่มี horizontal overflow, ทุก flow มี loading/empty/error/conflict/no-permission.
- **สิ่งที่ผู้ใช้เลือก/ยืนยันแล้ว:** Theme หลัก A — Modern Heritage 2.0 (2026-12-22, [ADR-0040](adr/0040-ui-theme-modern-heritage-2.md)); ตัวการ์ตูนอาตี๋ + ทิศทาง Modern Heritage 2.0 × Playful Modern + motion/scroll storytelling + ลวดลายธีมบอร์ด 3 แบบ (2026-12-23, [ADR-0047](adr/0047-mascot-and-motion-design.md), [mascot-design-and-motion.md](mascot-design-and-motion.md)); **สิ่งที่ยังต้อง finalize/ทดสอบก่อน implement:** รายละเอียด token/typography ที่ผ่านการทดสอบจริง, ฟอนต์/น้ำหนักที่ใช้, ระดับลวดลาย/ภาพประกอบจริง, ธีม Memories 3 แบบ (คงชื่อ/ค่าเริ่มต้นเดิม), dark mode ยังไม่ทำในรุ่นแรก (ต้องยืนยันหรือขอเพิ่มเป็น phased ภายหลัง).

## 1. เป้าหมาย ข้อจำกัด และหลักการออกแบบ

### 1.1 ผู้ใช้และบริบท
- ครอบครัวไทยหลายรุ่น ผู้ใช้หลักอายุ 30–70 ปี ใช้งากมือถือเป็นหลัก; ทั้ง iPhone/Android และเดสก์ท็อป; เนื้อหาเป็นเรื่องเล่า ภาพถ่าย วิดีโอ และผังครอบครัว.
- ต้องอ่านสบายในที่แสงจ้า/แสงในบ้านทั่วไป, ตัวอักษรไทยมีสระ/วรรณยุกต์บนล่าง จึงต้องมี line-height โปร่งพอ (ไม่บีบ), ไม่ใช้ italic กับภาษาไทย, ไม่ใช้ตัวบางมาก และไม่ใช้ตัวพิมพ์เล็กทั้งหมดกับข้อความไทย.
- งบ 0 บาท: ฟอนต์ที่เสนอเป็น Google Fonts ภายใต้ SIL Open Font License (OFL) และใช้ผ่าน `next/font/google` ได้; ไอคอน/ภาพประกอบใช้ SVG ที่สร้างเองหรือชุด open-source ที่ตรวจ license แล้ว.

### 1.2 หลักการภาพ
1. **Calm paper, clear hierarchy** — พื้นผิวกระดาษอุ่นละเอียด ไม่รบกวนตัวอักษร; ใช้หัวเรื่องเซริฟไทยเป็นจุดจำ, body เป็น sans ไทยที่อ่านง่าย.
2. **Photo & story first** — ภาพถ่าย/เรื่องเล่าเป็นพระเอก; เส้น/กรอบ/ตราประทับเป็นตัวประกอบ ไม่แย่งความสนใจ.
3. **Heritage without cliches** — ได้กลิ่นอายไทย/ครอบครัวจากวัสดุ สี และจังหวะ ไม่ใช้ลวดลายวัด/ทองอร่าม/ฟอนต์ลายมือทั้งหน้า.
4. **Accessible by construction** — ทุกคู่สีที่ใช้กับข้อความ/key component ต้องผ่าน 4.5:1 (ข้อความปกติ) หรือ 3:1 (ตัวใหญ่/UI boundary); โฟกัสมองเห็นชัด; สถานะไม่ใช้สีอย่างเดียว.
5. **Theme = tokens ไม่ใช่ layout** — เปลี่ยนธีมแล้วเนื้อหา ตำแหน่ง ขนาดตัวอักษร และโครงสร้างต้องคงเดิม; หลีกเลี่ยงฟอนต์ที่เปลี่ยน metric จนข้อความล้น.
6. **Light-first** — ยังไม่เสนอ dark mode เป็นค่าเริ่มต้นในรุ่นแรก เพราะเป้าหมายคือผู้สูงอายุอ่านง่ายและภาพถ่าย/กระดาษเป็นแกน; หากอนาคตต้องมี dark mode ต้องออกแบบ contrast/OLED แยกและทดสอบใหม่.

### 1.3 Accessibility ที่ต้องผ่าน (ข้อเสนอระดับ design system)
- ข้อความปกติ ≥4.5:1; ตัวใหญ่/หัวเรื่อง/UI boundary ≥3:1; ตรวจ tokens ด้วยสคริปต์ก่อน merge.
- Focus ring: 2px solid `#1D5B66` (หรือ accent เข้มตามธีม) + offset 2px, มองเห็นบนพื้นทุกสี; ห้าม remove outline โดยไม่มีตัวแทน.
- Touch target ≥48×48px (มี spacing อย่างน้อย 8px ระหว่างเป้าที่ติดกัน); ปุ่ม icon-only ต้องมี `aria-label` และเป้า 48px.
- Input: label อยู่เหนือช่องเสมอ, helper/error อยู่ชิดช่อง, error summary ตอน submit + focus ไปยัง summary, คงค่าที่กรอกเมื่อ error; ใช้ `inputmode` ที่เหมาะสม (ปี พ.ศ./ตัวเลข).
- Motion: micro 120–180ms, sheet/dialog 220–260ms, easing `ease-out`; เคารพ `prefers-reduced-motion` (ลดเป็น 0.01ms/ไม่ทำ reveal/ไม่เลื่อนพื้นหลัง); ไม่มี parallax/auto-carousel/เสียง autoplay.
- ไม่ใช้สีอย่างเดียวบอกสถานะ/ประเภทเส้น/บทบาท: ใช้ข้อความ/ไอคอน/รูปทรง/น้ำหนักตัวอักษรเพิ่ม.
- เนื้อหาไทย: `lang="th"`, `overflow-wrap` ที่เหมาะสม, zoom 200% ไม่มี horizontal scroll ที่ 360px, ไม่ตัดคำสำคัญ/ตัวเลขปี พ.ศ. อ่านไม่ออก.

## 2. ที่มา/แรงบันดาลใจจาก research

- **UI UX Pro Max (local data):** product match ใกล้สุดคือ **Diary & Journal App** (Soft UI Evolution + Minimalism & Swiss Style; warm paper tones: cream/linen + muted ink + mood-coded accents) และ **Notes & Writing App** (warm ink + amber accent on cream, palette `#FFFBEB`/`#78716C`/`#D97706`); style ที่เกี่ยวข้อง: **E-Ink/Paper** (อ่าน-focused, calm, paper surface), **Editorial Grid/Magazine** (serif hierarchy, pull quotes, strong imagery), **Anti-Polish/Raw Aesthetic** (collage/paper texture/tape—ใช้อย่างควบคุม), **Soft UI Evolution** (soft shadows, 8–12px radii, 200–300ms transitions); **Micro-interactions** (small tactile feedback).
- **Auto design-system suggestions** จาก query แรก (เช่น Dark Mode/landing hero pattern, ฟอนต์ละติน Varela Round/Nunito Sans) ถูกคัดออก เพราะไม่เหมาะกับ Thai-first/light reading app และฟอนต์ไม่รองรับไทย.
- **Thai font data (OFL):** Noto Sans Thai, Noto Serif Thai, IBM Plex Sans Thai, IBM Plex Sans Thai Looped, Maitree, Mali, Trirong, Charm, Playpen Sans Thai, Sarabun, Prompt — เลือกใช้เท่าที่จำเป็นต่อแนวทาง.
- **Inspiration อุตสาหกรรม (ไม่คัดลอก; ตรวจซ้ำก่อนใช้จริง):** memoir-warm product sites (เช่น [Autograph — Design Reference](https://devdojo.com/inspiration/app-autograph/DESIGN.md)), family heritage/graduation editorial projects (เช่น [GIA — Graduation Project](https://behance.net/gallery/227526321/GIA-Graduation-Project)), family history photo books (เช่น [Bob Books — family history photo book](https://bobbooks.co.uk/blog/how-to-make-a-family-history-book), [Logan Wells — Family Heritage](https://loganwellsdesign.com/ancestry)), และแนวทาง editorial/photobook อย่าง Kinfolk/Monocle. แนวคิดที่ยืม: พื้นที่ว่างเป็นส่วนหนึ่งของเรื่องเล่า, ภาพถ่ายเต็มกรอบ, caption สั้น, ลำดับชั้นแบบหนังสือ.
- **Thai type guidance:** IBM Plex Sans Thai Looped / Noto Sans Thai Looped เหมาะกับความอ่านง่ายแบบไทยดั้งเดิม; Trirong/Noto Serif Thai/Maitree เหมาะกับ editorial/long-form; คู่ที่ปลอดภัยคือ superfamily หรือ serif ไทย + sans ไทยที่น้ำหนัก/hierarchy ตรงกัน.

## 3. 4 แนวทางภาพจำหลัก

### A. Modern Heritage 2.0 — “สมุดครอบครัวไทย” (แนะนำ)

- **อารมณ์:** สมุดปกแข็งของครอบครัวที่ถูกดูแลมาหลายรุ่น — อบอุ่น น่าเชื่อถือ มีศิลปะแบบ editorial แต่ไม่แก่; ต่อยอดจาก Modern Heritage ใน prototype ที่มีอยู่.
- **จุดเด่น:** ใกล้กับทิศทางเดิม/ภาพตัวอย่างของผู้ใช้ (กระดาษครีม + กรอบทอง/น้ำตาล + เขียวอมเทา); ใช้ได้กับทุกโมดูล และเข้ากับภาพถ่ายแนว vintage/อบอุ่น.
- **ฟอนต์:** Heading **Noto Serif Thai 600**; Body/UI **Noto Sans Thai 400/500/600**; Accent (คำคม/ป้ายเท่านั้น) **Noto Serif Thai 500** หรือ Mali แบบใช้อย่างจำกัดมาก.
- **รูปทรง/พื้นผิว:** การ์ด radius 18–20px, soft shadow, เส้นขอบบาง `#E1D6C2`, พื้นผิวกระดาษแบบ CSS grain/dot opacity ต่ำ; ใช้กรอบภาพมุม/photocorner แบบบางเป็น decorative ในบางจุด.
- **สีหลัก:**

| Token | Hex | บทบาท |
| --- | --- | --- |
| `--or-paper` | `#F7F3E9` | พื้นหลังกระดาษ |
| `--or-surface` | `#FFFCF5` | การ์ด/แผ่น |
| `--or-ink` | `#223A30` | ข้อความหลัก |
| `--or-ink-2` | `#4E6157` | ข้อความรอง |
| `--or-muted` | `#58695E` | ข้อมูลประกอบ (ยังผ่าน 4.5:1) |
| `--or-primary` | `#2F5243` | ปุ่มหลัก/ลิงก์สำคัญ (ข้อความขาว 8.72:1) |
| `--or-primary-soft` | `#E5EDE5` | selected/chip พื้นอ่อน |
| `--or-accent` | `#8C4B3B` | ปุ่มรอง/จุดเน้นสีอิฐ (ขาว 6.59:1) |
| `--or-accent-soft` | `#F4E0D8` | พื้นรองสีอิฐ |
| `--or-gold` | `#775A20` | ข้อความ/ไอคอนทองเข้ม (บนกระดาษ 5.80:1) |
| `--or-gold-decor` | `#A17C42` | เส้น/กรอบตกแต่งเท่านั้น (ไม่ใช้ข้อความเล็ก) |
| `--or-gold-soft` / `--or-gold-pale` | `#D9C39A` / `#F0E4CC` | ป้าย/ไฮไลต์พื้น |
| `--or-border` | `#E1D6C2` | เส้นขอบการ์ด |
| `--or-input-border` | `#7B705B` | ขอบช่องกรอก (4.75:1 บน surface) |
| `--or-focus` | `#1D5B66` | focus ring (6.92:1 บนกระดาษ) |
| `--or-success` / `--or-warning` / `--or-danger` | `#2E6B4E` / `#7A5518` / `#9E342B` | สถานะ (ใช้คู่พื้น soft `#DDEBE0`/`#F6E8C9`/`#F5DFDB`) |

- **Contrast ที่ตรวจแล้ว:** ink/paper 11.04:1 · ink-2/paper 5.98:1 · muted/paper 5.27:1 · muted/backdrop 4.75:1 · white/primary 8.72:1 · white/accent 6.59:1 · gold/paper 5.80:1 · input/surface 4.75:1 · focus/paper 6.92:1 · success/paper 5.69:1 · warning/paper 6.04:1 · danger/paper 6.36:1.
- **ตรวจซ้ำ 2026-12-22 (สูตร WCAG):** ink/surface 11.94:1 · ink-2/surface 6.46:1 · muted/surface 5.70:1 · primary/paper 7.87:1 · accent/paper 5.95:1 · gold/surface 6.27:1 · focus/surface 7.48:1 · primary on primary-soft 7.30:1 · accent on accent-soft 5.18:1 · ink on gold-pale 9.72:1 · success on success-soft 5.12:1 · warning on warning-soft 5.51:1 · danger on danger-soft 5.52:1. **ข้อควรระวัง:** `--or-input-border` บน paper ได้ 4.40:1 (ต่ำกว่า 4.5) — ใช้ขอบช่องบน surface (4.75:1) หรือเปลี่ยนเป็นสีขอบเข้มเมื่อวางบน paper; `gold-decor`/paper 3.46:1 เป็น decorative เท่านั้น; ขอบการ์ด `--or-border` เป็นเส้นตกแต่ง ไม่ใช่ตัวบ่งชี้สถานะเดียว.
- **ระวัง:** `gold-decor`/gold อ่อนเป็น decorative; อย่าใช้เป็นข้อความตัวเล็กบนกระดาษ; ใช้ gold เข้ม `#775A20` แทน; หลีกเลี่ยงพื้นหลังทองอร่ามหรือ gradient หลายชั้น.

### B. Indigo Loom — “ครามทอมือ × ดินเผา”

- **อารมณ์:** ไทยร่วมสมัยจากผ้าทอมือ/งานคราฟต์ — ครามลึก ดินเผา กระดาษข้าว และทองเหลือง; สุภาพ มีเอกลักษณ์ไทยชัดกว่า A.
- **ฟอนต์:** Heading **Maitree 600/700**; Body/UI **IBM Plex Sans Thai Looped 400/500/600** (มีหัวตัวอักษรแบบไทยดั้งเดิม อ่านง่าย); Accent **Maitree 500**.
- **รูปทรง/ลวดลาย:** radius 12–16px (เหลี่ยมกว่า A เล็กน้อย), เส้นตารางทอ/ลายข้าวหลามตัดบาง ๆ ที่ขอบการ์ด, ป้าย/stamp แบบปั๊ม; หลีกเลี่ยงการใส่ลายทอหลังข้อความยาว.
- **สีหลัก:**

| Token | Hex | บทบาท |
| --- | --- | --- |
| `--or-paper` | `#F5F0E6` | กระดาษข้าว |
| `--or-surface` | `#FFFDF8` | การ์ด |
| `--or-ink` / `--or-ink-2` / `--or-muted` | `#1E2A38` / `#455463` / `#586776` | ข้อความ |
| `--or-primary` | `#234A6B` | คราม (ขาว 9.28:1) |
| `--or-primary-soft` | `#DDE7EF` | พื้น selected (ข้อความ `#1A3A56` 9.39:1) |
| `--or-accent` | `#A65135` | ดินเผา (ขาว 5.45:1) |
| `--or-accent-soft` | `#F1DDD2` | พื้นดินเผา (ข้อความ `#6A2D1D` 7.98:1) |
| `--or-gold` / `--or-gold-decor` | `#7B5A1C` / `#9A7430` | ทองเหลือง (ข้อความ/ตกแต่ง) |
| `--or-input-border` / `--or-focus` | `#766B5B` / `#1C6070` | ขอบช่องกรอก 4.59:1 บนกระดาษ; focus 6.25:1 |

- **Contrast:** ink/paper 12.81:1 · ink-2/paper 6.84:1 · muted/paper 5.11:1 · white/primary 9.28:1 · white/accent 5.45:1 · gold/paper 5.57:1 · input/paper 4.59:1 · focus/paper 6.25:1.
- **เหมาะกับ:** ครอบครัวที่อยากให้อัตลักษณ์ไทย/modern craft ชัดขึ้น; อาจใช้เป็นธีมสำรองในอนาคตหรือ theme ของ Memories “สมุดภาพ”.

### C. Sunlit Scrapbook — “อัลบั้มแดดอุ่น”

- **อารมณ์:** อัลบั้มภาพกลางแดดบ่าย — ครีมอุ่น ดินเผา ฟ้าสดชื่น และเทปวาชิ; เป็นกันเอง สดใส เหมาะกับวันดีดี/ภาพครอบครัว.
- **ฟอนต์:** Heading **Noto Serif Thai 600**; Body/UI **Noto Sans Thai 400/500/600**; Accent **Mali 500/600** เฉพาะคำคม/ป้ายสั้น (ห้ามใช้กับ body/ปุ่ม/ข้อมูลสำคัญ).
- **รูปทรง/ลวดลาย:** radius 18–24px, เงาเบา, ภาพถ่ายเต็มกรอบ, มุมภาพ/เทป/สติ๊กเกอร์ข้อความแบบบาง; หลีกเลี่ยงการหมุนข้อความเนื้อหา.
- **สีหลัก:**

| Token | Hex | บทบาท |
| --- | --- | --- |
| `--or-paper` / `--or-surface` | `#FFF6E9` / `#FFFDF7` | พื้น/การ์ด |
| `--or-ink` / `--or-ink-2` / `--or-muted` | `#2E2A26` / `#594F45` / `#6B5F53` | ข้อความ |
| `--or-primary` / `--or-primary-soft` | `#A64B2E` / `#F7DCCB` | ดินเผา (ขาว 5.73:1); ข้อความบน soft `#5E2A18` 8.82:1 |
| `--or-accent` | `#3D6B7D` | ฟ้าทะเล (ขาว 5.84:1; บนกระดาษ 5.45:1) |
| `--or-accent-soft` | `#DCE9ED` | พื้นฟ้า (ข้อความ `#234554` 8.25:1) |
| `--or-sun` / `--or-on-sun` | `#F4E2B3` / `#4A3512` | ไฮไลต์แดด (9.05:1) |
| `--or-sage-soft` / `--or-on-sage` | `#E3ECDD` / `#314A31` | พื้นเขียวเสจ (8.03:1) |
| `--or-gold` / `--or-input-border` / `--or-focus` | `#7B5A1C` / `#806E58` / `#1C6070` | ทอง; ขอบช่อง 4.57:1; focus 6.63:1 |

- **Contrast:** ink/paper 13.29:1 · ink-2/paper 7.46:1 · muted/paper 5.79:1 · white/primary 5.73:1 · blue/paper 5.45:1 · blue/soft 4.70:1.
- **ระวัง:** เขียวเสจ `#7C9A72` ไม่ผ่านเป็นข้อความบนครีม (2.92:1) — ใช้เป็นพื้น/ตกแต่งเท่านั้น; อย่าใส่เทป/มุมภาพจนรก; ใช้ Mali อย่างจำกัด.

### D. Botanical Calm — “สวนพฤกษาเงียบ”

- **อารมณ์:** สวนหลังบ้านยามเช้า — เขียวป่า เขียวเสจ ดินเผา และงาช้าง; โปร่ง สงบ เหมาะกับ Life Book และการอ่านยาวของผู้สูงอายุ.
- **ฟอนต์:** Heading **Trirong 600**; Body/UI **IBM Plex Sans Thai 400/500/600**; Accent **Trirong 500**.
- **รูปทรง/ลวดลาย:** radius 16–20px, เส้นคั่นบาง, ลายใบไม้/กิ่งไม้ SVG เส้นบาง, จังหวะระยะห่างโปร่งขึ้นเล็กน้อย; ไม่มีภาพพื้นหลังรบกวน.
- **สีหลัก:**

| Token | Hex | บทบาท |
| --- | --- | --- |
| `--or-paper` / `--or-surface` | `#F7F4EC` / `#FFFEF9` | พื้น/การ์ด |
| `--or-ink` / `--or-ink-2` / `--or-muted` | `#22342D` / `#4C6055` / `#5D7064` | ข้อความ |
| `--or-primary` / `--or-primary-soft` | `#315B4D` / `#E2ECE4` | เขียวป่า (ขาว 7.68:1); ข้อความบน soft `#224235` 9.14:1 |
| `--or-accent` / `--or-accent-soft` | `#A65D42` / `#F2DFD6` | ดินเผา (ขาว 4.92:1); ข้อความบน soft `#632E1E` 8.40:1 |
| `--or-gold` / `--or-gold-decor` | `#785C22` / `#A88A52` | ทอง (gold-decor เป็น decorative เท่านั้น) |
| `--or-input-border` / `--or-focus` | `#7A6F5E` / `#1B5C67` | ขอบช่อง 4.48:1 บนกระดาษ; focus 6.89:1 |

- **Contrast:** ink/paper 11.96:1 · ink-2/paper 6.14:1 · muted/paper 4.82:1 · white/primary 7.68:1 · white/clay 4.92:1 · gold/paper 5.70:1.
- **เหมาะกับ:** ธีมที่ต้องการความสงบ อ่านยาว และknowledge ของสวน/ธรรมชาติ; อาจดูเรียบน้อยกว่า A ถ้าต้องการ “สมบัติเก่าแก่” ให้เลือก A.

### 3.1 ตารางเปรียบเทียบ

| เกณฑ์ | A Modern Heritage (แนะนำ) | B Indigo Loom | C Sunlit Scrapbook | D Botanical Calm |
| --- | --- | --- | --- | --- |
| ความต่อเนื่องจาก prototype/Modern Heritage | สูงสุด | ปานกลาง | ปานกลาง | ปานกลาง |
| ความเป็นไทยร่วมสมัย | อบอุ่น editorial | ชัดสุด (คราม/ทอ) | อบอุ่นเป็นกันเอง | ธรรมชาติ/สงบ |
| ความอ่านง่าย/Older-friendly | สูง | สูง (looped body) | ดี (ระวังสี/ลวดลาย) | สูงมาก (โปร่ง) |
| ความสดใส/สนุก | กลาง | กลาง–สุขุม | สูง | กลาง |
| ความเสี่ยงหลัก | ต้องคุม gold/พื้นผิวไม่ให้ดู vintage เกิน | ลายทอ/สีครามอาจดูทางการ | รก/การ์ตูนถ้าใช้ผิด | ซีด/ไม่โดดเด่นถ้าใช้สีไม่พอ |
| เหมาะกับ | core UI ทั้งแอป | ธีมสำรอง/สมุดภาพ | บอร์ดวันดีดี/โพลารอยด์ | Life Book/ไปเที่ยว/เรียบง่าย |

## 4. รายละเอียด Design System — แนวทาง A (ข้อเสนอเริ่มต้น)

### 4.1 Typography tokens

| บทบาท | ฟอนต์/น้ำหนัก | ขนาด/บรรทัด (มือถือ) | หมายเหตุ |
| --- | --- | --- | --- |
| Display | Noto Serif Thai 600 | 32/40 (ย่อ 28/36) | เฉพาะหน้าแรก/ปก ไม่ใช้ทุกการ์ด |
| H1 | Noto Serif Thai 600 | 28/38 | ชื่อหน้า/ชื่อเรื่องหลัก |
| H2 | Noto Serif Thai 600 | 24/34 | หัวข้อ section |
| H3 | Noto Serif Thai 600 | 20/30 | ชื่อการ์ด/ตอน |
| Body L | Noto Sans Thai 400 | 18/30 | เนื้อหาเรื่องเล่า/บทอ่าน |
| Body | Noto Sans Thai 400 | 17/28 | ค่าเริ่มต้นของ UI/content |
| UI/Label | Noto Sans Thai 500–600 | 16/24 | ปุ่ม, label, tab |
| Meta/Caption | Noto Sans Thai 400–500 | 14/22 | เฉพาะข้อมูลประกอบ; ข้อมูลสำคัญต้อง ≥16 |

- ภาษาไทย: `line-height` 1.6–1.7 สำหรับ paragraph; หัวเรื่อง 1.3–1.4; ไม่ใช้ `letter-spacing` กับข้อความไทย; ไม่ใช้ `text-transform: uppercase`; ไม่ใช้ italic กับไทย; `lang="th"`.
- โหลดฟอนต์ผ่าน `next/font/google` (self-host/optimized) เฉพาะ subset `thai,latin` และน้ำหนักที่ใช้; `display: swap`; ตรวจ OFL notices.
- กลุ่ม beneficiary: ถ้าต้องการอารมณ์ไทยแบบมีหัวมากขึ้น ให้สลับ body เป็น `IBM Plex Sans Thai Looped` ทั้งชุด (ไม่ผสมสองแบบในย่อหน้าเดียว) — ต้องทดสอบกับผู้สูงอายุ.

### 4.2 Spacing / radius / elevation / focus / motion

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64; gutter มือถือ 16px, แท็บเล็ต 24px, เดสก์ท็อป 32px; section gap 24–32px.
- Radius: `sm 10px`, `md 14px`, `lg 18px`, `pill 999px`; bottom sheet ด้านบน 24px; card 18px.
- Shadow: soft (`0 4px 14px rgba(38,59,49,.07)`) และ card (`0 10px 30px rgba(38,59,49,.10)`); หลีกเลี่ยง neumorphism/เงาหนักหลายชั้น.
- Focus: `outline: 2px solid var(--or-focus); outline-offset: 2px`; บนพื้นสีเข้มใช้ ring ขาว 2px + offset; ห้ามตัด outline ทิ้ง.
- Motion: **อัปเดต 2026-12-23 (ADR-0047):** ใช้ controlled micro/scroll-linked motion สำหรับ mascot/หน้าแรก/onboarding ตาม [mascot-design-and-motion.md](mascot-design-and-motion.md); ในแอปใช้ micro/activity feedback เบา ๆ; ยังต้องเคารพ `prefers-reduced-motion` (ปิดการวิ่ง/parallax/scroll-linked เหลือ fade ≤120ms) และไม่มี auto-loop บนเนื้อหา/เสียงอัตโนมัติ; ค่า fast/base/sheet เดิมยังใช้เป็นพื้นฐาน
- Opacity/texture: grain/dot ≤0.03–0.05; ไม่ใช้ภาพ texture หนักหรือ CSS filter ที่มีผลต่อ performance.

### 4.3 Component guidance

| Component | ข้อเสนอ |
| --- | --- |
| ปุ่มหลัก | สูง ≥48px, radius 14px, padding 12–16px 20px, bg primary, ข้อความขาว 16–17px 600; hover/active เข้มขึ้น; disabled ต้องยังอ่านออก/มีคำอธิบาย |
| ปุ่มรอง | surface + border `--or-border`, ข้อความ primary; ใช้คู่กับ primary; ปุ่ม accent ใช้เมื่อเป็น action สำคัญรอง (เช่น แชร์) ไม่ใช้ทุกปุ่ม |
| ปุ่มลบ/ทำลาย | danger `#9E342B`; ใช้ dialog ยืนยัน + อธิบายผลกระทบ; ไม่ใช้สีแดงเป็นพื้นทั้งหน้า |
| Input/Select | สูง 48–52px; label เหนือช่อง 16px; helper 14–16px; error inline + error summary; focus ring ชัด; ช่องปีใช้ `inputmode="numeric"`; password show/hide เป็น icon button 48px พร้อม aria-label |
| Chip/Tag | แสดงผล	static: สูง 28–32px, ข้อความ 14–15px, contrast ผ่าน; ตัวกรองที่กดได้: เป้า ≥48px (padding รอบ ๆ), `aria-pressed`, ไม่ใช้ `<div onclick>` |
| การ์ด | radius 18px, border `--or-border`, bg surface, padding 16–20px; รูปภาพกำหนด aspect-ratio/reserve space กัน CLS; หัวเรื่อง serif, meta sans; ไม่ใส่เงาซ้อนหลายชั้น |
| Bottom nav | ≤5 รายการ, icon 24px + label 14–15px 600, สูง 64px + safe-area; item ที่ active ใช้พื้น primary-soft + indicator/น้ำหนักตัวอักษร ไม่ใช้สีอย่างเดียว; เป้า ≥48×48px |
| App bar | Chips บอก Family ปัจจุบัน/role; ปุ่มย้อนกลับ/ปิดมี label; sticky ต้องไม่บัง focus; พื้นหลังทึบหรือ blur เบาและมี border ล่าง |
| Dialog/Bottom sheet | `dialog`/Base UI Dialog, focus trap, Esc ปิด, คืน focus ไปตัวเปิด; มือถือเป็น bottom sheet ที่มีหัวเรื่อง/ปุ่มชัดเจน; ความสูงไม่เกินที่เนื้อหาเลื่อนได้ |
| Loading/Empty/Error | Skeleton กระดาษ/เส้นบาง ๆ (ไม่ shimmer เมื่อ reduced motion); ข้อความไทยตรงไปตรงมา + ปุ่มลองใหม่; แยก “ยังไม่มีข้อมูล” กับ “โหลดไม่สำเร็จ/ไม่มีสิทธิ์” ตาม contract |
| Icons/Illustration | เส้น 24px stroke 1.8–2, ไม่ใช้ emoji เป็น icon; ใช้ SVG sprite/ชุด icon ที่มี license; ภาพประกอบลายเส้น/journal motif ใช้เฉพาะ decorative (aria-hidden) |

### 4.4 รูปแบบหน้า (layout patterns)

- **มือถือ (360–430px):** top app bar แบบบาง (brand/Family + avatar/notification); เนื้อหา 1 คอลัมน์; card เต็มความกว้าง minus gutter 16px; bottom nav 5 รายการ; หลีกเลี่ยงปุ่มลอยบังเนื้อหา; respect safe-area.
- **แท็บเล็ต (768px):** เนื้อหา 2 คอลัมน์สำหรับการ์ด/อัลบั้ม; ยังคง bottom nav หรือเปลี่ยนเป็น rail ถ้าทดสอบแล้วไม่สับสน.
- **เดสก์ท็อป (≥1024px):** left rail navigation (brand + 5 เมนูหลัก) + content width ~1120px; หน้าอ่าน Life Book/Memories จำกัดความกว้างบรรทัด ~60–72 ตัวอักษร; sidebar ต้องไม่บังเนื้อหา/โฟกัส.
- **Home:** greeting สั้น + Family context + “ความทรงจำแนะนำ” 1 ใบ + ทางลัด 2 ปุ่ม + บอร์ดล่าสุด + คนในครอบครัว; ไม่ยัด widget หลายชั้น.
- **Life Book:** หน้ารวมโปรไฟล์ + Memories ตามสิทธิ์; การ์ด/hierarchy แบบ editorial; ใช้ภาพ portrait/card fallback ชัดเจน; ไม่เปิดเผย preview/ชื่อรายการที่ผู้ชมไม่มีสิทธิ์.
- **Board:** toolbar รวมเครื่องมือ 5 ชนิด + undo/redo + save state; ปุ่ม/autor ต้องมี label; theme เปลี่ยนแค่สี/พื้นหลัง; พื้นที่วาดต้องไม่ชนกับ bottom nav.
- **Memories:** viewer/player เน้นภาพ/ฉาก; controls มี label; ปุ่มปิดเสียง/เล่น/ย้อนชัด; ไม่ autoplay เสียง; พื้นที่ข้อความไม่ทับภาพสำคัญ.
- **Capsule:** สื่อสารสถานะ locked/opened/recipient ชัด; ปุ่มเปิดต้องอธิบายเงื่อนไขเวลา; ไม่ใช้สีอย่างเดียวบอกสถานะ.

## 5. Board Themes — 3 แบบตาม requirement

> หลัก: ธีมบอร์ดเปลี่ยนเฉพาะสี/พื้นผิว/ของตกแต่ง (theme tokens) ไม่เปลี่ยนเนื้อหา ตำแหน่ง ขนาด หรือ metric ของข้อความ/วัตถุ; ต้องทดสอบ contrast ของข้อความในวัตถุทุกสีที่เลือก; ชื่อ/ค่าเริ่มต้นตาม [boards](boards.md).
>
> **อัปเดต 2026-12-23 — ยืนยันลวดลาย v2 แล้ว ([ADR-0047](adr/0047-mascot-and-motion-design.md), [mascot-design-and-motion.md](mascot-design-and-motion.md) §4):** ทั้ง 3 ธีมเป็นแนว **layered paper-cut + ภาพประกอบ editorial** (organic blob + ขอบกระดาษครีมซ้อน + ภาพประกอบรอบขอบ) ไม่ใช่สีพื้น/ลายจุด-ลายทางแบนแบบเด็ก ๆ — `good_memories` blob เขียวป่า + ใบไม้/ส้มมงคล/การ์ดรูป; `good_days` blob อิฐ/ส้มอาทิตย์ + ดวงอาทิตย์/ว่าว/ลูกโป่ง/ดอกไม้; `travel` blob เขียวทะเล + เครื่องบินกระดาษ/แสตมป์/เข็มทิศ/ตั๋ว; ภาพต้นแบบ [design/board-themes-concept.html](design/board-themes-concept.html); ข้อความ token/ตารางด้านล่างเป็นข้อมูลประกอบก่อนหน้า.

| Theme | พื้นหลัง/พื้นผิว | Ink/Accent | ฟอนต์/ลวดลาย |
| --- | --- | --- | --- |
| **ความทรงจำดีดี** (ค่าเริ่มต้น) | stage `#F7F3E9`; surface `#FFFCF5`; dotted grid `#A17C42` opacity ต่ำ (~.25–.3) | ink `#223A30`; primary `#2F5243`; accent `#8C4B3B`; gold `#775A20` | Noto Serif Thai หัวเรื่อง; Noto Sans Thai เนื้อหา; โทนกระดาษ+dotted grid; sticky 6 สีอุ่น |
| **วันดีดี** | stage `#FFF3E0`; surface `#FFFDF7`; แสงแดด/confetti dots บาง (`#F1D48B`/`#E4EEDD`) | ink `#33281F`; ink2 `#5C4D40`; primary `#A64B2E` (ขาว 5.73:1); sun `#F1D48B` ข้อความ `#3E2D0F` 9.16:1; sage-soft `#E4EEDD` ข้อความ `#2F4A2F` 8.21:1 | Noto Serif Thai; รูปร่างโค้ง/มีชีวิตขึ้น; ใช้จุดแสงแดด/ดวงกลมเล็กที่มุม ไม่ได้อยู่หลังข้อความ |
| **ไปเที่ยว** | stage `#F1F4EF`; surface `#FFFDF8`; ตารางแผนที่บาง/เส้นทาง dashed opacity ต่ำ | ink `#233A3A`; ink2 `#4B6160`; primary `#1F5F63` (ขาว 7.30:1); sand `#E8D5AE` ข้อความ `#3A2D17` 9.29:1; coral `#B5583C` (ขาว 4.74:1); sky `#DCEBE9` ข้อความ `#1E4445` 8.69:1 | Noto Serif Thai; postage/stamp corner, ticket notch, dotted route; ภาพถ่ายเป็นพระเอก |

- **Sticky palette ที่เสนอ (ข้อความเข้มบนพื้นอุ่น ตรวจ ≥4.5:1):** butter `#F4D97B` / ink `#2B2A25` (10.31:1), blush `#F2B8AE` / `#3C2421` (8.35:1), sage `#B9D1B0` / `#23352A` (7.94:1), sky `#B9D7E8` / `#20313A` (8.93:1), lilac `#D6C6E8` / `#2F2738` (8.92:1), sand `#E8D4AD` / `#342C1F` (9.47:1).
- **กฎการเปลี่ยนธีม:** เปลี่ยนแค่ CSS variables ของ `[data-board-theme]`; ไม่เปลี่ยนฟอนต์หลัก/metric ของ object; ถ้าเปลี่ยนสีพื้น sticky ต้องตรวจ contrast กับสีข้อความที่เลือก; ต้องทดสอบ reduced motion/ไม่มีการเคลื่อนไหวอัตโนมัติ.

## 6. Memories Themes — 3 แบบตาม requirement

| Theme | พื้นหลัง/พื้นผิว | สี/ฟอนต์ | โครงภาพ/ของตกแต่ง |
| --- | --- | --- | --- |
| **สมุดภาพ** (ค่าเริ่มต้น) | backdrop `#EFE7D8`; page `#FFFDF7`; line `#E1D6C2` | ink `#263B31`; ink2 `#4E6157`; muted `#58695E`; gold `#775A20`; Noto Serif Thai + Noto Sans Thai | หน้ากระดาษ editorial, รูปมีขอบขาว/มุมภาพบาง, เส้นทองบาง, เลขหน้า; contrast: ink/page 11.78:1 · ink2/backdrop 5.39:1 · muted/backdrop 4.75:1 |
| **โพลารอยด์** | backdrop `#F8EFE5`; frame/card `#FFFDF8`; tape `#E7BFAE`/`#D8C9A8` | ink `#2C2A28`; ink2 `#594F45`; muted `#6B5F53`; accent `#A64B2E`; heading Noto Serif Thai; accent caption ได้ Mali เฉพาะข้อความสั้น | กรอบขาวโพลารอยด์, เทปวาชิ/มุมภาพ decorative, เอียงกรอบได้เล็กน้อยเฉพาะ decorative; ข้อความ/content ตรง; contrast: ink/card 14.06:1 · muted/card 6.10:1 · accent/bg 5.04:1 |
| **เรียบง่าย** | bg `#FAF9F5`; surface `#FFFFFF`; border `#E7E5DF` | ink `#1F2523`; ink2 `#4F5955`; muted `#5B6561`; accent `#2F5D57`; Noto Sans Thai (หัวเรื่อง 600) | single column, whitespace มาก, รูปเต็มความกว้าง, ไม่มี texture/กรอบตกแต่ง, เส้นคั่นบาง; contrast: ink/bg 14.80:1 · ink2/bg 6.89:1 · muted/bg 5.73:1 · accent/bg 7.06:1 |

- ตรวจ contrast ซ้ำ 2026-12-22 ด้วยสูตร WCAG: คู่สีที่ระบุใน §5–§6 ตรงตามตัวเลขทั้งหมด (เช่น วันดีดี ink/stage 13.08:1, ไปเที่ยว ink/stage 10.89:1, sticky 7.94–10.31:1, Memories themes 4.75–14.80:1); ยังต้องทดสอบ token จริงใน Phase 1/QA21.
- ธีม Memories ต้องไม่เปลี่ยนสิทธิ์/ผู้ชม/เนื้อหา/Like; การเปลี่ยนธีมไม่ทำให้ภาพหรือข้อความถูกลบ/ย้ายลำดับ; ต้องทดสอบกับทั้งโหมดอัลบั้มและภาพเป็นฉาก.
- หลีกเลี่ยงการหมุนข้อความ/frame ที่ทำให้อ่านไม่ได้; `Mali` ใช้เฉพาะ caption สั้น/ป้าย decorative; body ยังเป็น Noto Sans Thai ≥16–17px.

## 7. แนวทาง implement (Tailwind 4 + shadcn/ui Base UI + Motion)

- **Token layers:** primitive palette → semantic tokens (`--or-bg`, `--or-surface`, `--or-ink`, `--or-primary`, …) → component tokens (`--or-btn-height: 48px`, `--or-radius-card`, `--or-focus-ring`). ห้ามเขียน hex ตรงใน component.
- **Scope ธีม:** `[data-ui-theme="modern-heritage"|"indigo-loom"|"sunlit-scrapbook"|"botanical-calm"]`, `[data-board-theme="memory"|"good-days"|"travel"]`, `[data-memory-theme="photo-book"|"polaroid"|"simple"]`; แม้ไม่ระบุก็ใช้ A/ค่าเริ่มต้นตาม requirement ได้; เปลี่ยนธีมแล้วไม่ remount เนื้อหา.
- **Tailwind 4:** กำหนด CSS variables/`@theme inline` ที่ `globals.css`; shadcn/ui components ใช้ semantic mapping (`--background`, `--foreground`, `--primary`, …) ที่ derive จาก `--or-*` ภายใน scope นั้น; หลีกเลี่ยงการ override token ของ Orca chat (ไม่เกี่ยวข้องกับ product).
- **Fonts:** `next/font/google` โหลด Noto Sans Thai, Noto Serif Thai, (และ IBM Plex Sans Thai/Looped, Maitree, Mali, Trirong เฉพาะเมื่อเลือกใช้ธีมที่เกี่ยวข้อง) โดยกำหนด CSS variables `--font-heading`, `--font-body`, `--font-accent`; ตรวจ subset/weights จริงตอน scaffold; OFL notices.
- **Motion:** ใช้ Motion library เฉพาะ micro-interaction/transition ที่มีประโยชน์; ใช้ `prefers-reduced-motion`; ห้าม animation ที่ block interaction/ทำให้ layout shift.
- **Assets:** สร้าง illustration/pattern เป็น inline SVG/CSS; ถ้าใช้ชุด icon ภายนอกต้องเป็น license permissive และบันทึกใน dependency list; ห้ามใช้ภาพ/ฟอนต์ที่ไม่มี license.
- **Tests ที่ต้องมีภายหลัง:** script ตรวจ contrast ของ token pairs ต่อธีม; Playwright/axe ตรวจทุกธีมหลัก+ธีมบอร์ด/Memories; ตรวจ zoom 200%, viewport 360/390/768/1440, reduced-motion, keyboard focus; visual regression; performance (LCP/CLS) ตาม [test-plan-draft](test-plan-draft.md)/QA21.

## 8. สถานะการตัดสินและข้อที่ยังต้อง finalize

1. **แนวทางหลัก — ตัดสินแล้ว 2026-12-22:** ผู้ใช้เลือก **A — Modern Heritage 2.0** ([ADR-0040](adr/0040-ui-theme-modern-heritage-2.md)); B/C/D ไม่ได้เลือกเป็น theme หลัก (เก็บเป็นทางเลือกในเอกสาร).
2. **ฟอนต์ — baseline ที่บันทึกใน ADR-0040:** Noto Serif Thai (หัวเรื่อง) + Noto Sans Thai (เนื้อหา/UI); ตัวเลือก `IBM Plex Sans Thai Looped` เป็นข้อเสนอสำรองสำหรับทดสอบกับผู้สูงอายุใน Phase 1/QA21 — ยังไม่เปลี่ยน decision.
3. **ธีมบอร์ด/Memories — ธีมบอร์ดยืนยันลวดลายแล้ว 2026-12-23 ([ADR-0047](adr/0047-mascot-and-motion-design.md), [mascot-design-and-motion.md](mascot-design-and-motion.md) §4):** ชื่อ/ค่าเริ่มต้นคงตาม [boards](boards.md)/[stories](stories.md) (`ความทรงจำดีดี`/`good_memories` ค่าเริ่มต้น, `good_days`, `travel`; Memories `สมุดภาพ` ฯลฯ ยังตามเดิม); รายละเอียด palette/ของตกแต่ง/sticky palette ของ Memories และ contrast ของคู่สีจริงยังต้องทดสอบ/freeze ก่อน implement.
4. **Dark mode:** เอกสารนี้เสนอ light-first และยังไม่ทำ dark mode ในรุ่นแรก — ยังไม่ใช่คำตอบผู้ใช้; หากจะเพิ่มต้องออกแบบ/ตรวจ contrast/ทดสอบแยกก่อน implement.
5. **รายการที่ต้อง freeze ก่อน implement:** semantic token mapping → Tailwind 4/shadcn, สคริปต์ตรวจ contrast ของ token จริงทุกธีม (รวม sticky/สถานะ/ขอบช่อง), OFL/asset license, การทดสอบ a11y/visual/performance ตาม [test-plan-draft](test-plan-draft.md); ดูข้อจำกัดใน ADR-0040.

## 9. อ้างอิง

- ข้อกำหนดเดิม: [requirements — UX-01–06/NFR](requirements.md), [boards](boards.md), [stories](stories.md), [ux-flows-draft](ux-flows-draft.md), [test-plan-draft](test-plan-draft.md), [ADR-0035](adr/0035-tech-stack-libraries-conventions-and-scaffold.md).
- Design intelligence: UI UX Pro Max local datasets (product: Diary & Journal App; palette: Notes & Writing App / Home Decoration; styles: E-Ink/Paper, Editorial Grid/Magazine, Anti-Polish/Raw Aesthetic, Soft UI Evolution, Micro-interactions; Thai Google Fonts + OFL licenses).
- Google Fonts (OFL): [Noto Sans Thai](https://fonts.google.com/specimen/Noto+Sans+Thai), [Noto Serif Thai](https://fonts.google.com/specimen/Noto+Serif+Thai), [IBM Plex Sans Thai Looped](https://fonts.google.com/specimen/IBM+Plex+Sans+Thai+Looped), [Maitree](https://fonts.google.com/specimen/Maitree), [Mali](https://fonts.google.com/specimen/Mali), [Trirong](https://fonts.google.com/specimen/Trirong).
- Inspiration (ไม่คัดลอก): memoir-warm product design reference (Autograph), family heritage editorial project (GIA), family history photo books (Bob Books), ภาพอ้างอิงผังของผู้ใช้ [asset/image1.png](../asset/image1.png) และ [asset/image2.png](../asset/image2.png).
- หมายเหตุ: ค่า contrast คำนวณจาก hex ในเอกสารนี้ด้วยสูตร WCAG relative luminance; ต้องรันซ้ำกับ token จริงใน Phase 1 และรวม alpha/เพดานพื้นหลังจริง.
