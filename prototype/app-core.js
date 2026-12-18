/* Our Roots prototype — core: utils, state, persistence, router, home, more, sheets, toasts */
'use strict';

const STORE_KEY = 'our-roots-proto-v1';
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const clone = (v) => JSON.parse(JSON.stringify(v));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const TH_NUMS = ['', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙', '๑๐'];

function fmtThaiDate(d, opts) {
  if (!d) return '';
  const short = !!(opts && opts.short);
  const months = short ? TH_MONTHS_SHORT : TH_MONTHS;
  if (d.month && d.day) return d.day + ' ' + months[d.month - 1] + ' ' + d.year;
  if (d.month) return months[d.month - 1] + ' ' + d.year;
  return 'พ.ศ. ' + d.year;
}
function dateKey(d) { return d ? (d.year || 0) * 10000 + (d.month || 0) * 100 + (d.day || 0) : 0; }
function fmtTime(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function redMot() { return state.settings.reduceMotion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

/* ---------- state ---------- */
const SEED_POS = {};
let DATA = null;
const state = {
  settings: { role: 'editor', reduceMotion: false, simulateOffline: false },
  route: { name: 'home', parts: [], q: new URLSearchParams('') },
  tree: { view: { scale: 1, tx: 0, ty: 0 }, initialized: false, selectedId: null, listView: false, editLayout: false, query: '', resultsOpen: false, dragMoved: false, pointers: new Map(), pan: null, pinch: null, dragCard: null },
  profile: { trail: [], page: 0, internalNav: false },
  board: { id: null, mode: 'view', view: { scale: 1, tx: 0, ty: 0 }, selectedId: null, dirty: false, saveError: false, saveTimer: null, undo: [], redo: [], needFit: true, openInEdit: false, pointers: new Map(), drag: null, pan: null, pinch: null, moved: false },
  story: { id: null, scene: 0, playing: false, elapsed: 0, muted: true, volume: 0.7, studio: false, raf: 0, lastTs: 0, forceStudio: false }
};

/* ---------- data access ---------- */
function findMember(id) { return DATA.members.find((m) => m.id === id); }
function currentBoard() { return DATA.boards.find((b) => b.id === state.board.id); }
function currentStory() { return DATA.stories.find((s) => s.id === state.story.id); }
function currentUserMember() { return findMember(PROTO.currentUser.memberId); }
function role() { return state.settings.role; }
function canEdit() { return role() === 'owner' || role() === 'editor'; }
function isViewer() { return role() === 'viewer'; }
function isOwner() { return role() === 'owner'; }
function roleLabel(r) { return r === 'owner' ? 'เจ้าของ' : r === 'editor' ? 'ผู้แก้ไข' : 'ผู้ชม'; }
function portraitOf(m) { return ProtoArt.portraitSVG(m); }
function scenic(palette, motif) { return ProtoArt.scenicSVG(palette, motif); }
function lifeYears(m) {
  if (!m.birth) return 'ไม่ทราบปีเกิด';
  if (m.death) return m.birth.year + ' – ' + m.death.year;
  return 'เกิด ' + m.birth.year;
}
function viewerPill() { return isViewer() ? '<span class="pill pill--role"><svg class="icon"><use href="#i-eye"/></svg>ผู้ชม · อ่านอย่างเดียว</span>' : ''; }

/* ---------- persistence ---------- */
function applySettingsToDom() { document.documentElement.classList.toggle('reduce-motion', !!state.settings.reduceMotion); }
function loadData() {
  DATA = clone({ members: PROTO.members, relationships: PROTO.relationships, boards: PROTO.boards, stories: PROTO.stories, memories: PROTO.memories });
  PROTO.members.forEach((m) => { SEED_POS[m.id] = { x: m.x, y: m.y }; });
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.v === 1) {
    if (Array.isArray(saved.boards)) DATA.boards = saved.boards;
    if (Array.isArray(saved.stories)) DATA.stories = saved.stories;
    if (saved.memberPos) Object.keys(saved.memberPos).forEach((id) => { const m = findMember(id); const p = saved.memberPos[id]; if (m && p && typeof p.x === 'number') { m.x = p.x; m.y = p.y; } });
    if (saved.settings) {
      if (['owner', 'editor', 'viewer'].includes(saved.settings.role)) state.settings.role = saved.settings.role;
      state.settings.reduceMotion = !!saved.settings.reduceMotion;
      state.settings.simulateOffline = !!saved.settings.simulateOffline;
    }
    if (saved.treeView && typeof saved.treeView.scale === 'number') { state.tree.view = saved.treeView; state.tree.initialized = true; }
  }
  applySettingsToDom();
}
function persist() {
  try {
    const memberPos = {};
    DATA.members.forEach((m) => { memberPos[m.id] = { x: m.x, y: m.y }; });
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: 1, boards: DATA.boards, stories: DATA.stories, memberPos,
      settings: state.settings, treeView: state.tree.initialized ? state.tree.view : null
    }));
  } catch (e) { /* localStorage อาจไม่พร้อมใช้งาน — ต้นแบบทำงานต่อในหน่วยความจำ */ }
}

/* ---------- router ---------- */
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return { parts, q: new URLSearchParams(query || '') };
}
function handleRoute() {
  if (typeof stopStoryPlayback === 'function') stopStoryPlayback();
  if (typeof leaveBoard === 'function') leaveBoard();
  const parsed = parseHash();
  state.route = { name: 'home', parts: parsed.parts, q: parsed.q };
  const p0 = parsed.parts[0] || 'home';
  const p1 = parsed.parts[1];
  let navKey = 'home';
  let title = 'Our Roots';
  window.scrollTo(0, 0);
  if (p0 === 'tree') { state.route.name = 'tree'; navKey = 'tree'; title = 'ผังตระกูล'; renderTree(); }
  else if (p0 === 'members' && p1) { state.route.name = 'profile'; navKey = 'tree'; title = 'หนังสือชีวิต'; renderProfile(p1); }
  else if (p0 === 'boards' && p1) { state.route.name = 'board'; navKey = 'boards'; title = 'บอร์ดความทรงจำ'; enterBoard(p1); }
  else if (p0 === 'boards') { state.route.name = 'boards'; navKey = 'boards'; title = 'บอร์ดความทรงจำ'; renderBoards(); }
  else if (p0 === 'stories' && p1) { state.route.name = 'story'; navKey = 'stories'; title = 'เรื่องเล่า'; enterStory(p1); }
  else if (p0 === 'stories') { state.route.name = 'stories'; navKey = 'stories'; title = 'เรื่องเล่า'; renderStories(); }
  else if (p0 === 'more') { state.route.name = 'more'; navKey = 'more'; title = 'เพิ่มเติม'; renderMore(); }
  else { state.route.name = 'home'; navKey = 'home'; title = 'หน้าหลัก'; renderHome(); }
  document.title = title + ' · Our Roots';
  updateNav(navKey);
}
function updateNav(key) {
  $$('.nav-item').forEach((a) => {
    const on = a.dataset.nav === key;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
function renderNotFound(msg) {
  $('#app').innerHTML = '<section class="screen screen--scroll"><div class="notfound">' +
    '<div class="notfound__icon"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg></div>' +
    '<h1>ไม่พบสิ่งที่ค้นหา</h1><p>' + esc(msg || 'รายการนี้อาจถูกลบหรือคุณไม่มีสิทธิ์เข้าถึง') + '</p>' +
    '<a class="btn btn--primary" href="#/home">กลับหน้าหลัก</a></div></section>';
}

/* ---------- sheet / confirm / toast ---------- */
function openSheet(opts) {
  const ov = $('#overlay');
  ov.innerHTML = '<div class="overlay__backdrop" data-close></div>' +
    '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '') + '">' +
    '<div class="sheet__grip" aria-hidden="true"></div>' +
    '<div class="sheet__head"><h2>' + esc(opts.title || '') + '</h2>' +
    '<button type="button" class="icon-btn icon-btn--plain" data-close aria-label="ปิด"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg></button></div>' +
    '<div class="sheet__body">' + (opts.body || '') + '</div></div>';
  ov.hidden = false;
  document.body.classList.add('no-scroll');
  if (typeof opts.mount === 'function') opts.mount(ov);
}
function closeSheet() {
  const ov = $('#overlay');
  if (!ov || ov.hidden) return;
  ov.hidden = true;
  ov.innerHTML = '';
  document.body.classList.remove('no-scroll');
}
function openConfirm(opts) {
  openSheet({
    title: opts.title || 'ยืนยัน',
    body: '<p class="sheet-msg">' + esc(opts.message || '') + '</p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button>' +
      '<button type="button" class="btn ' + (opts.danger === false ? 'btn--primary' : 'btn--danger') + '" id="confirmOk">' + esc(opts.confirmLabel || 'ยืนยัน') + '</button></div>',
    mount: (ov) => {
      $('#confirmOk', ov).addEventListener('click', () => { closeSheet(); if (typeof opts.onConfirm === 'function') opts.onConfirm(); });
    }
  });
}
function showToast(msg, opts) {
  opts = opts || {};
  const host = $('#toasts');
  if (!host) return;
  while (host.children.length >= 3) host.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  const span = document.createElement('span');
  span.textContent = msg;
  el.appendChild(span);
  if (opts.actionLabel) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast__btn'; b.textContent = opts.actionLabel;
    b.addEventListener('click', () => { el.remove(); if (typeof opts.onAction === 'function') opts.onAction(); });
    el.appendChild(b);
  }
  host.appendChild(el);
  setTimeout(() => { if (!el.isConnected) return; el.classList.add('is-leaving'); setTimeout(() => el.remove(), 260); }, opts.duration || (opts.actionLabel ? 5200 : 3200));
}

/* ---------- Home ---------- */
function miniBoardCard(b) {
  const owner = findMember(b.ownerId);
  const vis = b.visibility === 'private' ? '<span class="pill pill--private">ส่วนตัว</span>' : '<span class="pill pill--forest">ครอบครัว</span>';
  return '<a class="mini-board" href="#/boards/' + b.id + '">' +
    '<div class="mini-board__cover"><img src="' + scenic(b.cover.palette, b.cover.motif) + '" alt="">' + vis + '</div>' +
    '<div class="mini-board__body"><h3>' + esc(b.title) + '</h3><p>' + esc(b.description) + '</p>' +
    '<div class="meta-row"><span>โดย ' + esc(owner ? owner.nickname : '—') + '</span><span class="dot">อัปเดต ' + fmtThaiDate(b.updatedAt, { short: true }) + '</span><span class="dot">' + (b.objects || []).length + ' วัตถุ</span></div>' +
    '</div></a>';
}
function miniStoryRow(s) {
  const total = s.scenes.reduce((a, c) => a + c.durationMs, 0);
  return '<a class="mini-story" href="#/stories/' + s.id + '">' +
    '<div class="mini-story__cover"><img src="' + scenic(s.cover.palette, s.cover.motif) + '" alt=""></div>' +
    '<div><h3>' + esc(s.title) + '</h3><p>' + esc(s.synopsis) + '</p>' +
    '<div class="meta-row"><span class="pill pill--forest">' + (s.status === 'draft' ? 'ร่าง' : 'เผยแพร่') + '</span><span>' + s.scenes.length + ' ฉาก</span><span class="dot">' + fmtTime(total) + ' นาที</span></div></div></a>';
}
function renderHome() {
  const u = currentUserMember();
  const boards = DATA.boards.filter((b) => !b.deletedAt).slice().sort((a, b) => dateKey(b.updatedAt) - dateKey(a.updatedAt));
  const stories = DATA.stories.slice().sort((a, b) => dateKey(b.eventDate) - dateKey(a.eventDate));
  const visibleStories = canEdit() ? stories : stories.filter((s) => s.status === 'published');
  const feat = DATA.stories.find((s) => s.id === 's1' && s.status === 'published') || visibleStories.find((s) => s.status === 'published') || visibleStories[0];
  const otd = PROTO.onThisDay[0];
  const yearsAgo = PROTO.TODAY.year - otd.year;
  const otdStory = otd.linkedStoryId ? DATA.stories.find((s) => s.id === otd.linkedStoryId) : null;
  const showOtd = !(isViewer() && otdStory && otdStory.status !== 'published');
  let html = '<section class="screen screen--scroll"><div class="wrap">' +
    '<header class="home-hero">' +
      '<div class="brand"><span class="brand__mark"><svg class="icon" aria-hidden="true"><use href="#i-tree"/></svg></span>' +
        '<div><div class="brand__name">Our Roots</div><div class="brand__sub">' + esc(PROTO.FAMILY.name) + '</div></div></div>' +
      '<a class="home-user" href="#/more" aria-label="บัญชีของฉันและการตั้งค่า"><img src="' + portraitOf(u) + '" alt=""><span>' + esc(u.nickname) + '<small>' + roleLabel(role()) + '</small></span></a>' +
    '</header>' +
    '<div class="home-grid"><div>';
  if (feat) {
    html += '<a class="feature-story" href="#/stories/' + feat.id + '">' +
      '<img src="' + scenic(feat.cover.palette === 'morning' ? 'morning' : feat.cover.palette, feat.cover.motif) + '" alt="">' +
      '<span class="feature-story__content">' +
        '<span class="feature-story__badge"><svg class="icon" aria-hidden="true"><use href="#i-film"/></svg>เรื่องเล่าแนะนำ' + (feat.status === 'draft' ? ' · ร่าง' : '') + '</span>' +
        '<h2>' + esc(feat.title) + '</h2><p>' + esc(feat.synopsis) + '</p>' +
        '<span class="feature-story__cta">ชมเรื่องเล่า <svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></span>' +
      '</span></a>';
  }
  html += '<div class="quick-stats">' +
    '<a class="stat" href="#/tree"><strong>' + DATA.members.length + '</strong><span>สมาชิก</span></a>' +
    '<a class="stat" href="#/tree"><strong>4</strong><span>รุ่น</span></a>' +
    '<a class="stat" href="#/boards"><strong>' + boards.length + '</strong><span>บอร์ด</span></a>' +
    '<a class="stat" href="#/stories"><strong>' + visibleStories.length + '</strong><span>เรื่องเล่า</span></a>' +
    '</div></div><aside class="home-side">';
  if (showOtd) {
    html += '<div class="section-head"><h2>เมื่อวันนี้ในอดีต</h2></div>' +
      '<article class="card otd-card"><div class="otd-date"><strong>' + otd.day + '</strong><span>' + TH_MONTHS_SHORT[otd.month - 1] + '</span></div>' +
      '<div class="otd-body"><div class="otd-meta" style="margin:0 0 4px"><span class="pill">' + yearsAgo + ' ปีที่แล้ว</span><span class="pill pill--soon">ฟีเจอร์เสริม · ตัวอย่าง</span></div>' +
      '<h3>' + esc(otd.title) + '</h3><p>' + esc(otd.text) + '</p>' +
      (otdStory && otdStory.status === 'published' ? '<div class="otd-meta"><a href="#/stories/' + otdStory.id + '">ชมเรื่องเล่าที่เกี่ยวข้อง <svg class="icon icon--sm" aria-hidden="true"><use href="#i-next"/></svg></a></div>' : '') +
      '</div></article>';
  }
  html += '<div class="section-head"><h2>เรื่องเล่าล่าสุด</h2><a href="#/stories">ทั้งหมด <svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></a></div>' +
    (visibleStories.length ? visibleStories.slice(0, 2).map(miniStoryRow).join('') : '<p class="empty-line">ยังไม่มีเรื่องเล่าที่เผยแพร่</p>') +
    '</aside></div>' +
    '<div class="section-head"><h2>บอร์ดความทรงจำ</h2><a href="#/boards">ทั้งหมด <svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></a></div>' +
    '<div class="card-scroller">' + (boards.length ? boards.slice(0, 3).map(miniBoardCard).join('') : '<p class="empty-line">ยังไม่มีบอร์ด</p>') + '</div>' +
    '<p class="home-foot"><strong>ต้นแบบหน้าจอ (Prototype)</strong> · ข้อมูลและภาพทั้งหมดเป็นตัวอย่างสมมติ</p>' +
    '</div></section>';
  $('#app').innerHTML = html;
}

/* ---------- More ---------- */
function renderMore() {
  const u = currentUserMember();
  const settings = state.settings;
  const users = PROTO.familyUsers.slice().sort((a, b) => ({ owner: 0, editor: 1, viewer: 2 }[a.role] - { owner: 0, editor: 1, viewer: 2 }[b.role]));
  const soon = [
    { icon: 'i-edit', title: 'Family Legacy — บทความครอบครัว', text: 'สูตรอาหาร ประเพณี คำสอน และกิจกรรม พร้อมโครงสร้างส่วนผสม/ขั้นตอน (R1.1)' },
    { icon: 'i-spark', title: 'On This Day + LINE', text: 'ค้นความทรงจำตามวันและเดือนของเหตุการณ์ และแจ้งเตือนแบบ opt-in ผ่าน LINE (R1.2)' },
    { icon: 'i-lock', title: 'Time Capsule — แคปซูลเวลา', text: 'ฝากข้อความถึงคนในอนาคต เปิดได้เมื่อถึงเวลาจริงเท่านั้น (R1.2)' }
  ];
  let html = '<section class="screen screen--scroll"><div class="wrap">' +
    '<div class="page-head"><div><div class="page-head__kicker">ตั้งค่าและข้อมูลครอบครัว</div><h1>เพิ่มเติม</h1><p>จัดการสิทธิ์การใช้งานของต้นแบบ ดูสมาชิกในครอบครัว และทดลองสถานะต่าง ๆ ได้จากหน้านี้</p></div></div>' +
    '<div class="card profile-card"><img src="' + portraitOf(u) + '" alt=""><div class="profile-card__info"><h2>' + esc(u.name) + '</h2><p>@' + esc(u.nickname) + ' · ' + esc(PROTO.currentUser.email) + '</p>' +
    '<div class="meta-row" style="margin-top:4px"><span class="pill pill--forest">' + esc(PROTO.FAMILY.name) + '</span><span class="pill">' + roleLabel(role()) + '</span></div></div></div>' +
    '<div class="role-box"><h3>สาธิตสิทธิ์การใช้งาน (Role)</h3><p>สลับมุมมองเพื่อทดสอบว่าเจ้าของ ผู้แก้ไข และผู้ชมเห็นหรือทำอะไรได้บ้าง — เป็นการสาธิตในต้นแบบ ไม่ใช่ระบบยืนยันตัวตนจริง</p>' +
    '<div class="role-switch" role="group" aria-label="เลือกสิทธิ์สาธิต">' +
    ['owner', 'editor', 'viewer'].map((r) => '<button type="button" data-action="set-role" data-role="' + r + '" class="' + (settings.role === r ? 'is-on' : '') + '" aria-pressed="' + (settings.role === r) + '">' + roleLabel(r) + '</button>').join('') +
    '</div></div>';

  html += '<div class="more-section"><h2>สมาชิกที่ใช้งานในครอบครัว</h2><div class="card list-card">' +
    users.map((fu) => {
      const m = findMember(fu.memberId); if (!m) return '';
      const isMe = fu.memberId === PROTO.currentUser.memberId;
      return '<div class="list-row"><img src="' + portraitOf(m) + '" alt=""><div class="list-row__main"><strong>' + esc(m.nickname) + (isMe ? ' (คุณ)' : '') + '</strong><small>' + esc(m.name) + '</small></div>' +
        '<div class="list-row__side"><span class="pill pill--role">' + roleLabel(fu.role) + '</span></div></div>';
    }).join('') +
    '</div><p class="sheet-note" style="padding:0 4px">สมาชิกที่ไม่มีบัญชีผู้ใช้ (เช่น ทวดดี ทวดใจ) ยังมีหนังสือชีวิตและปรากฏในผังได้ตามข้อกำหนด Member ≠ User</p></div>';

  if (isOwner()) {
    html += '<div class="more-section"><h2>คำเชิญ (เฉพาะเจ้าของ)</h2><div class="card list-card">' +
      (PROTO.invites.length ? PROTO.invites.map((inv) => '<div class="list-row"><div class="list-row__main"><strong>' + esc(inv.memberName) + '</strong><small>' + esc(inv.email) + ' · สิทธิ์ ' + roleLabel(inv.role) + ' · หมดอายุใน ' + inv.expiresInDays + ' วัน</small></div><span class="pill pill--draft">รอตอบรับ</span></div>').join('') : '') +
      '<div class="setting-row"><div class="setting-row__text"><strong>สร้างลิงก์คำเชิญใหม่</strong><small>โทเคนใช้ได้ครั้งเดียวและหมดอายุใน 7 วัน (ตัวอย่าง)</small></div>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-action="create-invite">สร้างคำเชิญ</button></div></div></div>';
  } else {
    html += '<div class="more-section"><h2>คำเชิญ</h2><div class="card"><p class="sheet-msg" style="padding:14px">เฉพาะเจ้าของครอบครัวเท่านั้นที่จัดการคำเชิญและสิทธิ์ได้ — สลับเป็น “เจ้าของ” ด้านบนเพื่อดูตัวอย่าง</p></div></div>';
  }

  html += '<div class="more-section"><h2>การตั้งค่าต้นแบบ</h2><div class="card list-card">' +
    '<div class="setting-row"><div class="setting-row__text"><strong>ลดการเคลื่อนไหว</strong><small>ปิดแอนิเมชันเปิดหนังสือ ฟิล์ม และ Ken Burns (รองรับ prefers-reduced-motion ด้วย)</small></div>' +
    '<button type="button" class="switch" role="switch" aria-checked="' + (!!settings.reduceMotion) + '" aria-label="ลดการเคลื่อนไหว" data-action="toggle-reduced"></button></div>' +
    '<div class="setting-row"><div class="setting-row__text"><strong>จำลองเครือข่ายขัดข้อง</strong><small>สาธิตสถานะบันทึกไม่สำเร็จบนบอร์ด พร้อมปุ่มลองอีกครั้งโดยข้อมูลไม่หาย</small></div>' +
    '<button type="button" class="switch" role="switch" aria-checked="' + (!!settings.simulateOffline) + '" aria-label="จำลองเครือข่ายขัดข้อง" data-action="toggle-offline"></button></div>' +
    '<div class="setting-row"><div class="setting-row__text"><strong>รีเซ็ตข้อมูลตัวอย่าง</strong><small>ล้างบอร์ด เรื่องเล่า ตำแหน่งผัง และการตั้งค่าที่บันทึกในเบราว์เซอร์นี้</small></div>' +
    '<button type="button" class="btn btn--ghost btn--sm" data-action="reset-data">รีเซ็ต</button></div>' +
    '</div></div>';

  html += '<div class="more-section"><h2>ฟีเจอร์ที่กำลังจะมา (Should-have)</h2><div class="card list-card">' +
    soon.map((x) => '<div class="soon-item"><span class="soon-item__icon"><svg class="icon" aria-hidden="true"><use href="#' + x.icon + '"/></svg></span>' +
      '<div class="soon-item__body"><strong>' + esc(x.title) + ' <span class="pill pill--soon">หลัง MVP</span></strong><p>' + esc(x.text) + '</p></div></div>').join('') +
    '</div></div>' +
    '<div class="about-note"><strong>เกี่ยวกับต้นแบบนี้:</strong> เป็น HTML/CSS/JS แบบไม่มี build step สำหรับรีวิวทิศทางดีไซน์ก่อน Freeze schema ข้อมูลเก็บใน localStorage ของเบราว์เซอร์เท่านั้น ภาพบุคคลและภาพฉากเป็นภาพวาด SVG สมมติ ไม่มีไฟล์สื่อหรือข้อมูลส่วนบุคคลจริง และยังไม่มีการเชื่อมต่อระบบหลังบ้าน</div>' +
    '</div></section>';
  $('#app').innerHTML = html;
}

/* ---------- core actions ---------- */
function handleCoreAction(action, el) {
  if (action === 'set-role') {
    const r = el.dataset.role;
    if (!['owner', 'editor', 'viewer'].includes(r) || r === state.settings.role) return true;
    state.settings.role = r;
    persist();
    if (state.route.name === 'more') renderMore(); else handleRoute();
    showToast('สลับสิทธิ์สาธิตเป็น “' + roleLabel(r) + '” แล้ว');
    return true;
  }
  if (action === 'toggle-reduced') {
    state.settings.reduceMotion = !state.settings.reduceMotion;
    applySettingsToDom(); persist(); renderMore();
    showToast(state.settings.reduceMotion ? 'เปิดโหมดลดการเคลื่อนไหว' : 'ปิดโหมดลดการเคลื่อนไหว');
    return true;
  }
  if (action === 'toggle-offline') {
    state.settings.simulateOffline = !state.settings.simulateOffline;
    persist(); renderMore();
    showToast(state.settings.simulateOffline ? 'จำลองเครือข่ายขัดข้อง: การบันทึกบอร์ดจะล้มเหลว' : 'กลับสู่การเชื่อมต่อปกติ');
    return true;
  }
  if (action === 'reset-data') {
    openConfirm({
      title: 'รีเซ็ตข้อมูลตัวอย่าง?', message: 'ล้างข้อมูลที่บันทึกไว้ในเบราว์เซอร์นี้ (บอร์ด เรื่องเล่า ตำแหน่งผัง และการตั้งค่า) แล้วกลับไปใช้ข้อมูลตัวอย่างเริ่มต้น', confirmLabel: 'รีเซ็ต', danger: true,
      onConfirm: () => { try { localStorage.removeItem(STORE_KEY); } catch (e) {} location.hash = '#/home'; location.reload(); }
    });
    return true;
  }
  if (action === 'create-invite') {
    if (!isOwner()) { showToast('เฉพาะเจ้าของครอบครัวเท่านั้น'); return true; }
    showToast('สร้างลิงก์คำเชิญแล้ว (ตัวอย่าง) — ใช้ได้ครั้งเดียว หมดอายุใน 7 วัน', { duration: 4200 });
    return true;
  }
  return false;
}

/* ---------- boot ---------- */
function init() {
  loadData();
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (handleTreeAction(action, el, e)) return;
    if (handleProfileAction(action, el, e)) return;
    if (handleBoardAction(action, el, e)) return;
    if (handleStoryAction(action, el, e)) return;
    handleCoreAction(action, el);
  });
  const ov = $('#overlay');
  ov.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
window.addEventListener('load', init);
