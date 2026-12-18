/* Our Roots prototype — Personal Profile: Life Book */
'use strict';

function parentsOf(id) {
  return DATA.relationships.filter((r) => r.type === 'parent' && r.to === id).map((r) => findMember(r.from)).filter(Boolean);
}
function childrenOf(id) {
  return DATA.relationships.filter((r) => r.type === 'parent' && r.from === id).map((r) => findMember(r.to)).filter(Boolean);
}
function partnersOf(id) {
  return DATA.relationships.filter((r) => r.type === 'partner' && (r.from === id || r.to === id)).map((r) => findMember(r.from === id ? r.to : r.from)).filter(Boolean);
}
function siblingsOf(id) {
  const parentIds = new Set(parentsOf(id).map((p) => p.id));
  if (!parentIds.size) return [];
  return DATA.members.filter((m) => m.id !== id && DATA.relationships.some((r) => r.type === 'parent' && parentIds.has(r.from) && r.to === m.id));
}
function profileCurrentMember() {
  const last = state.profile.trail[state.profile.trail.length - 1];
  return last ? findMember(last.id) : null;
}
function rerenderProfile() {
  const last = state.profile.trail[state.profile.trail.length - 1];
  if (last) renderProfile(last.id, { keep: true });
}
function openMember(id) {
  const P = state.profile;
  const target = findMember(id);
  if (!target) return;
  const cur = profileCurrentMember();
  if (cur && cur.id === id) return;
  if (cur) P.trail.push({ id: target.id, name: target.nickname });
  else P.trail = [{ id: target.id, name: target.nickname }];
  P.page = 0;
  P.internalNav = true;
  const hash = '#/members/' + id;
  if (location.hash === hash) { P.internalNav = false; rerenderProfile(); }
  else location.hash = hash;
}

function renderProfile(id, opts) {
  const m = findMember(id);
  if (!m || !isFamilyMember()) { renderNotFound('ไม่พบสมาชิกคนนี้ในครอบครัว หรือคุณไม่มีสิทธิ์เข้าถึง'); return; }
  const P = state.profile;
  const last = P.trail[P.trail.length - 1];
  if (opts && opts.keep) {
    P.internalNav = false;
  } else if (P.internalNav && last && last.id === id) {
    P.internalNav = false;
  } else {
    P.trail = [{ id: m.id, name: m.nickname }];
    P.page = 0;
    P.internalNav = false;
  }
  P.page = clamp(P.page, 0, 3);
  const page = P.page;
  const isDesktop = window.matchMedia('(min-width: 900px)').matches;
  const chapter = page === 0 ? 1 : page;
  const activeChapter = page === 0 ? (isDesktop ? 1 : 0) : page;
  const backLabel = P.trail.length > 1 ? 'กลับไปยัง ' + P.trail[P.trail.length - 2].name : 'กลับสู่ผังตระกูล';
  const crumbs = '<a class="crumb" href="#/tree">ผังตระกูล</a>' +
    P.trail.map((t, i) => {
      const isLast = i === P.trail.length - 1;
      return '<span class="crumb-sep" aria-hidden="true">/</span>' +
        (isLast ? '<span class="crumb is-current" aria-current="page">' + esc(t.name) + '</span>'
          : '<button type="button" class="crumb" data-action="profile-crumb" data-index="' + i + '">' + esc(t.name) + '</button>');
    }).join('');

  const html = '<section class="screen screen--scroll book-screen">' +
    '<header class="book-top">' +
      '<button type="button" class="icon-btn icon-btn--plain" data-action="profile-back" aria-label="' + esc(backLabel) + '"><svg class="icon" aria-hidden="true"><use href="#i-back"/></svg></button>' +
      '<nav class="crumbs" aria-label="เส้นทางย้อนกลับ">' + crumbs + '</nav>' +
    '</header>' +
    '<div class="book" data-page="' + page + '">' +
      '<div class="book__spread">' +
        bookCoverHtml(m, activeChapter) +
        '<article class="book-page book-content" aria-label="เนื้อหาบทที่ ' + chapter + '">' + renderChapter(m, chapter) + '</article>' +
      '</div>' +
    '</div>' +
    '<div class="book-nav">' +
      '<button type="button" class="btn btn--ghost" data-action="profile-prev"' + (page === 0 ? ' disabled' : '') + '><svg class="icon" aria-hidden="true"><use href="#i-back"/></svg>ก่อนหน้า</button>' +
      '<div class="book-nav__mid"><label class="sr-only" for="bookChapter">เลือกบท</label>' +
        '<select id="bookChapter">' +
          '<option value="0"' + (page === 0 ? ' selected' : '') + '>ปกหนังสือ</option>' +
          '<option value="1"' + (page === 1 ? ' selected' : '') + '>บทที่ 1 · แนะนำตัว</option>' +
          '<option value="2"' + (page === 2 ? ' selected' : '') + '>บทที่ 2 · ครอบครัว</option>' +
          '<option value="3"' + (page === 3 ? ' selected' : '') + '>บทที่ 3 · ความทรงจำ</option>' +
        '</select><span class="page-count">หน้า ' + (page + 1) + ' / 4</span></div>' +
      '<button type="button" class="btn btn--primary" data-action="profile-next"' + (page === 3 ? ' disabled' : '') + '>ถัดไป<svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></button>' +
    '</div></section>';
  $('#app').innerHTML = html;
  const sel = $('#bookChapter');
  if (sel) sel.addEventListener('change', () => { state.profile.page = clamp(parseInt(sel.value, 10) || 0, 0, 3); rerenderProfile(); });
}

function bookCoverHtml(m, activeChapter) {
  const died = m.lifeStatus === 'deceased' || !!m.deathYear;
  const years = m.birthYear ? (died && m.deathYear ? 'พ.ศ. ' + m.birthYear + ' – ' + m.deathYear : 'เกิด พ.ศ. ' + m.birthYear) : 'ยังไม่มีข้อมูลปีเกิด';
  const toc = [
    { page: 1, title: 'บทที่ 1 · แนะนำตัว', meta: 'ชื่อ ชีวิต งาน และคำพูด' },
    { page: 2, title: 'บทที่ 2 · ครอบครัว', meta: 'พ่อแม่ คู่สมรส บุตร พี่น้อง' },
    { page: 3, title: 'บทที่ 3 · ความทรงจำ', meta: 'ภาพ บอร์ด และเรื่องเล่าที่ติดแท็ก' }
  ];
  return '<aside class="book-page book-cover" aria-label="ปกหนังสือชีวิตและสารบัญ">' +
    '<div class="book-cover__frame">' +
      '<div class="book-cover__kicker">หนังสือชีวิต · OUR ROOTS</div>' +
      '<div class="book-cover__portrait"><img src="' + portraitOf(m) + '" alt="ภาพบุคคลตัวอย่างของ ' + esc(m.nickname) + '"></div>' +
      '<h1 class="book-cover__name">' + esc(m.nickname) + '</h1>' +
      '<p class="book-cover__fullname">' + esc(m.alias || '— ไม่มีฉายา —') + '</p>' +
      '<p class="book-cover__years">' + years + '</p>' +
      (m.occupation ? '<p class="book-cover__job">' + esc(m.occupation) + '</p>' : '') +
      (died ? '<span class="memorial-tag">อนุสรณ์ · รุ่นที่ ' + m.generation + '</span>' : '<span class="memorial-tag">รุ่นที่ ' + m.generation + ' แห่งตระกูล</span>') +
    '</div>' +
    '<nav class="toc" aria-label="สารบัญ"><h2 class="toc__title">สารบัญ</h2>' +
      toc.map((t) => '<button type="button" class="toc-item' + (activeChapter === t.page ? ' is-active' : '') + '" data-action="goto-page" data-page="' + t.page + '"' + (activeChapter === t.page ? ' aria-current="true"' : '') + '>' +
        '<span class="toc-item__num">' + t.page + '</span><span>' + t.title + '<span class="toc-item__meta">' + t.meta + '</span></span></button>').join('') +
    '</nav></aside>';
}

function chapterHead(m, chapterNo, chapterName) {
  return '<div class="chapter-head"><img src="' + portraitOf(m) + '" alt="">' +
    '<div><div class="chapter-head__kicker">บทที่ ' + chapterNo + ' · ' + chapterName + '</div>' +
    '<h2>' + esc(m.nickname) + '</h2><small>' + esc(m.alias || '— ไม่มีฉายา —') + ' · ' + esc(lifeYears(m)) + '</small></div></div>';
}

function fieldRow(label, valueHtml, note) {
  return '<div class="field"><dt>' + label + '</dt><dd>' + (valueHtml || '<span class="muted">— ยังไม่มีข้อมูล —</span>') +
    (note ? '<span class="field-note">' + note + '</span>' : '') + '</dd></div>';
}
function renderChapter(m, chapter) {
  if (chapter === 2) return chapterFamily(m);
  if (chapter === 3) return chapterMemories(m);
  return chapterIntro(m);
}

function chapterIntro(m) {
  const died = m.lifeStatus === 'deceased' || !!m.deathYear;
  const bioParas = (m.bio || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const age = memberAgeText(m);
  let ageNote = '';
  if (m.birthYear) {
    if (died) ageNote = m.deathYear ? 'คำนวณถึงปีเสียชีวิต (พ.ศ. ' + m.deathYear + ') − ปีเกิด' : 'ไม่ทราบปีเสียชีวิต — ไม่คำนวณอายุ';
    else ageNote = 'คำนวณจากปีปัจจุบัน (พ.ศ. ' + PROTO.TODAY.year + ') − ปีเกิด';
  } else {
    ageNote = 'ไม่คำนวณอายุหากไม่มีปีเกิด';
  }
  let html = chapterHead(m, 1, 'แนะนำตัว') +
    '<dl class="field-list">' +
    fieldRow('ชื่อเล่น', esc(m.nickname), 'ชื่อหลักที่ต้องกรอก — ไม่เก็บชื่อจริงหรือนามสกุล') +
    fieldRow('ฉายา', m.alias ? esc(m.alias) : '', 'ไม่บังคับ — ข้อความช่องเดียว ใส่หลายชื่อคั่นด้วยจุลภาคได้') +
    fieldRow('ปีเกิด (พ.ศ.)', m.birthYear ? 'พ.ศ. ' + m.birthYear : '', 'ระบุเฉพาะปี พ.ศ. — ไม่เก็บวัน/เดือนเกิดของ Member') +
    (died || m.deathYear ? fieldRow('ปีเสียชีวิต (พ.ศ.)', m.deathYear ? 'พ.ศ. ' + m.deathYear : '', 'ระบุเฉพาะปี พ.ศ. — ไม่เก็บวัน/เดือนเสียชีวิตของ Member') : '') +
    fieldRow('สถานะชีวิต', esc(lifeStatusLabel(m.lifeStatus)), 'living / deceased / unknown — ค่าเริ่มต้น unknown') +
    fieldRow('อายุตามปี', age ? age + ' ปี' : '', ageNote) +
    fieldRow('อาชีพ', m.occupation ? esc(m.occupation) : '') +
    fieldRow('งานอดิเรก', (m.hobbies && m.hobbies.length) ? '<span class="tag-list">' + m.hobbies.map((h) => '<span class="tag">' + esc(h) + '</span>').join('') + '</span>' : '') +
    fieldRow('คำพูดติดปาก', m.quote ? '<span class="quote-block">“' + esc(m.quote) + '”</span>' : '') +
    fieldRow('สิ่งที่ชอบ', m.likes ? esc(m.likes) : '') +
    fieldRow('สิ่งที่ไม่ชอบ', m.dislikes ? esc(m.dislikes) : '') +
    '</dl>' +
    '<h3 class="subhead">ประวัติย่อ</h3>';
  if (bioParas.length) html += '<div class="bio-block">' + bioParas.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div>';
  else html += '<p class="empty-line">— ยังไม่มีประวัติย่อ —</p>';
  return html;
}

function miniPersonBtn(p) {
  const died = p.lifeStatus === 'deceased' || !!p.deathYear;
  const yrs = p.birthYear ? (p.birthYear + (died && p.deathYear ? ' – ' + p.deathYear : '')) : 'ไม่ทราบปีเกิด';
  return '<button type="button" class="mini-person" data-action="open-member" data-id="' + p.id + '" aria-label="เปิดหนังสือชีวิตของ ' + esc(p.nickname) + '">' +
    '<img src="' + portraitOf(p) + '" alt=""><span><strong>' + esc(p.nickname) + '</strong><small>' + esc(p.alias || '—') + '</small><em>' + esc(yrs) + '</em></span></button>';
}
function kinGroup(title, list, emptyText) {
  return '<div class="kin-group"><h3>' + title + ' <span class="kin-count">' + list.length + '</span></h3>' +
    (list.length ? '<div class="kin-grid">' + list.map(miniPersonBtn).join('') + '</div>' : '<p class="empty-line">' + emptyText + '</p>') + '</div>';
}
function chapterFamily(m) {
  const parents = parentsOf(m.id), partners = partnersOf(m.id), children = childrenOf(m.id), siblings = siblingsOf(m.id);
  return chapterHead(m, 2, 'ครอบครัว') +
    '<p class="chapter-lede">ความสัมพันธ์ในผังตระกูล — แตะที่การ์ดเพื่อเปิดหนังสือชีวิตของคนนั้น</p>' +
    kinGroup('พ่อแม่ / ผู้ปกครอง', parents, '— ยังไม่มีข้อมูลพ่อแม่ในผัง —') +
    kinGroup('คู่สมรส', partners, '— ไม่มีข้อมูลคู่สมรส —') +
    kinGroup('บุตร', children, '— ยังไม่มีข้อมูลบุตร —') +
    kinGroup('พี่น้อง (พ่อแม่ร่วมกัน)', siblings, '— ไม่มีพี่น้องที่ทราบข้อมูล —') +
    '<p class="sheet-note" style="margin-top:16px">พี่น้องคำนวณจากพ่อแม่ร่วมกันอัตโนมัติ · รองรับพ่อแม่คนเดียวหรือไม่ทราบข้อมูล โดยไม่บังคับเพศหรือสถานะ</p>';
}

function memberMentions(id) {
  const items = [];
  DATA.memories.forEach((mm) => {
    if (!canViewContent(mm)) return;
    if ((mm.memberIds || []).includes(id)) items.push({ kind: 'memory', id: mm.id, title: mm.title, date: mm.eventDate, desc: mm.description, img: scenic(mm.media.palette, mm.media.motif), href: null, badge: 'ความทรงจำ · ' + audienceLabel(mm) });
  });
  DATA.boards.filter((b) => !b.deletedAt && canViewContent(b)).forEach((b) => {
    if ((b.memberIds || []).includes(id)) items.push({ kind: 'board', id: b.id, title: b.title, date: b.updatedAt, desc: b.description, img: scenic(b.cover.palette, b.cover.motif), href: '#/boards/' + b.id, badge: 'บอร์ด · ' + audienceLabel(b) });
  });
  DATA.stories.forEach((s) => {
    if (!canViewStory(s)) return;
    if (!(s.memberIds || []).includes(id)) return;
    items.push({ kind: 'story', id: s.id, title: s.title, date: s.eventDate, desc: s.synopsis, img: scenic(s.cover.palette, s.cover.motif), href: '#/stories/' + s.id, badge: (s.status === 'draft' ? 'เรื่องเล่า · ร่าง' : 'เรื่องเล่า') + ' · ' + audienceLabel(s) });
  });
  items.sort((a, b) => dateKey(b.date) - dateKey(a.date));
  return items;
}
function chapterMemories(m) {
  const items = memberMentions(m.id);
  let html = chapterHead(m, 3, 'ความทรงจำ') +
    '<p class="chapter-lede">ภาพ บอร์ด และเรื่องเล่าที่ติดแท็กบุคคลนี้ — เฉพาะรายการที่คุณเข้าถึงได้ เรียงจากวันที่เหตุการณ์ล่าสุด</p>';
  if (!items.length) {
    html += '<div class="empty"><div class="empty__icon"><svg class="icon" aria-hidden="true"><use href="#i-image"/></svg></div><p>ยังไม่มีความทรงจำที่ติดแท็กกับ ' + esc(m.nickname) + '</p></div>';
  } else {
    html += items.map((it) => {
      const inner = '<div class="mem-meta"><span class="pill ' + (it.kind === 'story' ? 'pill--forest' : it.kind === 'board' ? 'pill--draft' : '') + '">' + it.badge + '</span><span>' + esc(fmtThaiDate(it.date)) + '</span></div>' +
        '<h4>' + esc(it.title) + '</h4><p>' + esc(it.desc) + '</p>';
      const img = '<div class="mem-thumb"><img src="' + it.img + '" alt=""></div>';
      return it.href
        ? '<a class="mem-item" href="' + it.href + '">' + img + '<div class="mem-body">' + inner + '</div></a>'
        : '<article class="mem-item">' + img + '<div class="mem-body">' + inner + '</div></article>';
    }).join('');
  }
  html += '<p class="sheet-note" style="margin-top:14px">รายการเหล่านี้ดึงจากแท็กของภาพ บอร์ด และเรื่องเล่าโดยตรง ไม่มีการอัปโหลดหรือคัดลอกไฟล์ซ้ำ · เนื้อหาเฉพาะกลุ่ม/เฉพาะผู้ที่เลือกจะแสดงเฉพาะผู้ที่มีสิทธิ์เห็นเท่านั้น (หนังสือชีวิตและผังตระกูลเองเห็นได้โดยสมาชิกทุกคนรวมถึง Viewer)</p>';
  return html;
}

/* ---------- profile actions ---------- */
function handleProfileAction(action, el) {
  const P = state.profile;
  if (action === 'open-member') { openMember(el.dataset.id); return true; }
  if (action === 'profile-prev') { P.page = clamp(P.page - 1, 0, 3); rerenderProfile(); return true; }
  if (action === 'profile-next') { P.page = clamp(P.page + 1, 0, 3); rerenderProfile(); return true; }
  if (action === 'goto-page') { P.page = clamp(parseInt(el.dataset.page, 10) || 0, 0, 3); rerenderProfile(); return true; }
  if (action === 'profile-crumb') {
    const idx = parseInt(el.dataset.index, 10);
    if (isNaN(idx) || idx >= P.trail.length - 1) return true;
    P.trail = P.trail.slice(0, idx + 1);
    P.page = 0;
    const target = P.trail[P.trail.length - 1].id;
    const hash = '#/members/' + target;
    if (location.hash === hash) { P.internalNav = false; rerenderProfile(); }
    else { P.internalNav = true; location.hash = hash; }
    return true;
  }
  if (action === 'profile-back') {
    if (P.trail.length > 1) {
      P.trail.pop();
      P.page = 0;
      const target = P.trail[P.trail.length - 1].id;
      const hash = '#/members/' + target;
      if (location.hash === hash) { P.internalNav = false; rerenderProfile(); }
      else { P.internalNav = true; location.hash = hash; }
    } else {
      persist();
      location.hash = '#/tree';
    }
    return true;
  }
  return false;
}
