/* Our Roots HTML prototype — Family board space. Local mock only; no realtime backend. */
'use strict';

const BOARD_SPACE = {
  view: { scale: 0.4, tx: 0, ty: 0 }, overview: null, pendingView: null,
  abort: null, pointers: new Map(), gesture: null, arrange: false, tool: 'select',
  demoPresence: true, histories: new Map(), actor: null, ignoreClickUntil: 0, wheelTimer: null
};
const BOARD_COLORS = ['#c99763', '#9cae99', '#b3a2c3', '#87a5b5', '#cda3a1'];

function initializeBoardSpace() {
  DATA.boards.forEach((b, index) => {
    b.visibility = 'family'; b.groupIds = []; b.allowedMemberIds = [];
    if (!Array.isArray(b.objects)) b.objects = [];
    b.objects.forEach((o) => { if (!o.createdBy) o.createdBy = b.ownerId; });
    const right = Math.max(960, ...b.objects.map((o) => Number(o.x || 0) + Number(o.w || 0) + 60));
    const bottom = Math.max(680, ...b.objects.map((o) => Number(o.y || 0) + Number(o.h || 0) + 60));
    if (!b.frame) b.frame = { x: 100 + (index % 2) * 1280, y: 100 + Math.floor(index / 2) * 980, w: right, h: bottom };
    ['x', 'y', 'w', 'h'].forEach((key) => { if (!Number.isFinite(b.frame[key])) b.frame[key] = key === 'w' ? 1040 : key === 'h' ? 720 : 100; });
    b.frame.w = Math.max(480, b.frame.w); b.frame.h = Math.max(360, b.frame.h);
    b.color = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : BOARD_COLORS[index % BOARD_COLORS.length];
    b.objects.forEach((o) => keepObjectInsideBoard(o, b));
  });
}
function boardIcon(name) { return '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>'; }
function boardButton(action, icon, text, extra) {
  return '<button type="button" class="space-button" data-action="' + action + '"' + (extra || '') + '>' + boardIcon(icon) + '<span>' + text + '</span></button>';
}
function boardAuthor(id) { const m = findMember(id); return m ? m.nickname : 'สมาชิกในครอบครัว'; }
function boardWritable() {
  if (!isFamilyMember() || currentAccount().status === 'inactive') { showToast('บัญชีนี้เข้าใช้บอร์ดของตระกูลไม่ได้'); return false; }
  if (state.settings.simulateOffline) { showToast('ขณะออฟไลน์ดูได้ แต่ยังเพิ่มหรือแก้ไขไม่ได้'); return false; }
  return true;
}
function keepObjectInsideBoard(o, b) {
  const f = b.frame, pad = 18;
  o.w = Math.max(24, Number(o.w) || 160); o.h = Math.max(12, Number(o.h) || 100);
  o.x = Number(o.x) || 0; o.y = Number(o.y) || 0; o.rotation = Number(o.rotation) || 0;
  const a = o.rotation * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  let ex = (c * o.w + s * o.h) / 2, ey = (s * o.w + c * o.h) / 2;
  const ratio = Math.min(1, (f.w - pad * 2) / (ex * 2), (f.h - pad * 2) / (ey * 2));
  o.w *= ratio; o.h *= ratio;
  ex = (c * o.w + s * o.h) / 2; ey = (s * o.w + c * o.h) / 2;
  const cx = clamp(o.x + o.w / 2, pad + ex, f.w - pad - ex);
  const cy = clamp(o.y + o.h / 2, pad + ey, f.h - pad - ey);
  o.x = Math.round((cx - o.w / 2) * 100) / 100; o.y = Math.round((cy - o.h / 2) * 100) / 100;
  return o;
}
function boardHistory(b) {
  const key = b.id + ':' + currentAccount().id;
  if (!BOARD_SPACE.histories.has(key)) BOARD_SPACE.histories.set(key, { undo: [], redo: [] });
  return BOARD_SPACE.histories.get(key);
}
function objectChanges(before, after) {
  const ids = new Set(before.map((o) => o.id).concat(after.map((o) => o.id)));
  return Array.from(ids).map((id) => ({ id, before: before.find((o) => o.id === id) || null, after: after.find((o) => o.id === id) || null }))
    .filter((change) => JSON.stringify(change.before) !== JSON.stringify(change.after));
}
function mutateBoardObjects(fn) {
  const b = currentBoard();
  if (!b || !canEditBoard(b) || !boardWritable()) return false;
  const before = clone(b.objects), next = clone(b.objects);
  fn(next);
  if (new Set(next.map((o) => o.id)).size !== next.length) return false;
  const initial = objectChanges(before, next);
  for (const change of initial) {
    if (change.before && (!canEditBoardObject(b, change.before) || (change.after && change.after.createdBy !== change.before.createdBy))) {
      showToast('แก้ได้เฉพาะสิ่งที่คุณเพิ่ม ผู้สร้างบอร์ดจึงจะจัดการของทุกคนได้'); return false;
    }
    if (!change.before && change.after && change.after.createdBy !== currentAccount().memberId) return false;
    if (change.after) keepObjectInsideBoard(change.after, b);
  }
  const changes = objectChanges(before, next);
  if (!changes.length) return false;
  b.objects = next;
  const history = boardHistory(b);
  history.undo.push({ changes, actor: currentAccount().id });
  if (history.undo.length > 40) history.undo.shift();
  history.redo = [];
  saveBoardChange(b); renderSpaceWorld(); renderSpaceTools();
  return true;
}
function persistBoardSpaceData() {
  const saved = persist();
  state.board.saveError = !saved;
  if (!saved) showToast('พื้นที่เก็บในเบราว์เซอร์ไม่พร้อม ข้อมูลล่าสุดยังอยู่ในหน้านี้แต่ยังไม่บันทึกข้ามการเปิดใหม่');
  return saved;
}
function saveBoardChange(b) {
  b.version = (b.version || 1) + 1; b.updatedAt = { ...PROTO.TODAY };
  state.board.savedAt = Date.now(); state.board.dirty = false;
  const saved = persistBoardSpaceData();
  const badge = $('#spaceSaveStatus'); if (badge) badge.textContent = saved ? 'บันทึกในเครื่องแล้ว' : 'ยังเก็บได้เฉพาะหน้านี้';
}
function applyBoardHistory(redo) {
  const b = currentBoard(); if (!b || !boardWritable()) return false;
  const h = boardHistory(b), source = redo ? h.redo : h.undo, target = redo ? h.undo : h.redo;
  const command = source[source.length - 1]; if (!command || command.actor !== currentAccount().id) return false;
  for (const change of command.changes) {
    const expected = redo ? change.before : change.after, desired = redo ? change.after : change.before;
    const live = b.objects.find((o) => o.id === change.id) || null;
    if (JSON.stringify(live) !== JSON.stringify(expected) || !canEditBoardObject(b, live || desired)) {
      showToast('รายการนี้เปลี่ยนไปแล้ว จึงไม่ย้อนทับการเปลี่ยนแปลงล่าสุด'); return false;
    }
  }
  const next = clone(b.objects);
  command.changes.forEach((change) => {
    const desired = redo ? change.after : change.before, i = next.findIndex((o) => o.id === change.id);
    if (!desired && i >= 0) next.splice(i, 1);
    else if (desired && i >= 0) next[i] = clone(desired);
    else if (desired) next.push(clone(desired));
  });
  b.objects = next; source.pop(); target.push(command); state.board.selectedId = null;
  saveBoardChange(b); renderSpaceWorld(); renderSpaceTools(); return true;
}
function boardUndo() { return applyBoardHistory(false); }
function boardRedo() { return applyBoardHistory(true); }

function renderBoards() { renderBoardSpace(null); }
function enterBoard(id) {
  const b = DATA.boards.find((item) => item.id === id);
  if (!canViewBoard(b)) { renderNotFound('ไม่พบบอร์ดนี้ หรือคุณไม่ได้เป็นสมาชิกตระกูลนี้'); return; }
  state.board.id = id; state.board.selectedId = null; state.board.mode = 'edit';
  renderBoardSpace(id);
}
function leaveBoard() {
  if (BOARD_SPACE.abort) BOARD_SPACE.abort.abort();
  BOARD_SPACE.abort = null; BOARD_SPACE.gesture = null; BOARD_SPACE.pointers.clear();
  clearTimeout(BOARD_SPACE.wheelTimer);
  state.board.id = null; state.board.selectedId = null; state.board.mode = 'view';
}
function renderBoardSpace(id) {
  if (!isFamilyMember() || currentAccount().status === 'inactive') {
    $('#app').innerHTML = '<section class="screen screen--scroll"><div class="wrap"><div class="card restricted-card"><div><h1>พื้นที่ของสมาชิกในตระกูล</h1><p>บัญชีสาธิตนี้ไม่มีสิทธิ์เปิดบอร์ดของตระกูล</p><a class="btn" href="#/more">เปลี่ยนบัญชีสาธิต</a></div></div></div></section>'; return;
  }
  initializeBoardSpace();
  if (BOARD_SPACE.actor !== currentAccount().id) { BOARD_SPACE.overview = null; BOARD_SPACE.actor = currentAccount().id; }
  BOARD_SPACE.arrange = false; BOARD_SPACE.tool = 'select';
  const b = id ? currentBoard() : null;
  const person = currentMember();
  $('#app').innerHTML = '<section class="screen screen--canvas boards-workspace" id="boardsWorkspace">' +
    '<header class="space-header"><a class="space-brand" href="#/boards" aria-label="พื้นที่รวมบอร์ด">' + boardIcon('i-board') + '</a>' +
    '<div class="space-heading"><div class="space-eyebrow">OUR FAMILY · MEMORY SPACE</div><h1 id="boardTitle">' + esc(b ? b.title : 'พื้นที่ความทรงจำของเรา') +
    '</h1><p>' + (b ? 'ทั้งตระกูลร่วมเติมความทรงจำ · แก้สิ่งที่คุณเพิ่มได้' : 'แต่ละบอร์ด คือเรื่องราวที่เราเก็บไว้ด้วยกัน') + '</p></div>' +
    '<div class="space-header-actions"><button type="button" class="presence-toggle" data-action="space-presence" aria-pressed="' + BOARD_SPACE.demoPresence + '">' +
    '<span class="presence-dots"><i>ต</i><i>พ</i><i>ก</i></span><span>ผู้ร่วมงาน<span class="demo-label">ตัวอย่างจำลอง</span></span></button>' +
    '<button type="button" class="space-account" data-action="space-account" aria-label="สลับบัญชีสาธิต"><img src="' + portraitOf(person) + '" alt=""><span>' + esc(currentAccount().displayName) + '</span></button>' +
    (b ? boardButton('board-menu', 'i-more', 'ตัวเลือก') : (canCreateBoard() ? '<button type="button" class="btn btn--primary space-create" data-action="create-board" aria-label="สร้างบอร์ดใหม่">' + boardIcon('i-plus') + '<span>สร้างบอร์ด</span></button>' : '')) +
    '</div></header>' +
    '<div class="space-subbar"><div class="space-breadcrumb"><button type="button" data-action="space-overview">' + boardIcon('i-board') + 'บอร์ดตระกูล</button>' +
    (b ? '<span> / </span><strong>' + esc(b.title) + '</strong>' : '<span class="space-count">' + visibleBoards().length + ' เรื่องราว</span>') + '</div>' +
    '<div class="space-sub-actions">' + (b ? '<span class="space-save" id="spaceSaveStatus">' + (state.board.saveError ? 'ยังเก็บได้เฉพาะหน้านี้' : 'บันทึกในเครื่อง') + '</span>' : boardButton('space-arrange', 'i-fit', 'จัดตำแหน่งบอร์ด')) +
    boardButton('space-list', 'i-search', 'หาบอร์ด') + '</div></div>' +
    '<div class="space-stage" id="boardSpaceStage" tabindex="0" aria-label="พื้นที่รวมบอร์ด เลื่อนและซูมได้ ใช้ปุ่มลูกศรเพื่อเลื่อน">' +
    '<div class="space-world" id="boardSpaceWorld"></div><span class="space-demo-badge">ผู้ร่วมงานในภาพนี้เป็นตัวอย่างจำลอง</span><div class="space-empty" id="spaceEmpty" hidden></div>' +
    '<div class="space-tools" id="spaceTools"></div><div class="space-context" id="spaceContext" hidden></div>' +
    '<div class="space-bottom"><span class="space-hint" id="spaceHint"></span><div class="space-navigation">' +
    boardButton('space-pan-left', 'i-back', '<span class="sr-only">เลื่อนซ้าย</span>') + boardButton('space-pan-right', 'i-next', '<span class="sr-only">เลื่อนขวา</span>') +
    boardButton('space-zoom-out', 'i-minus', '<span class="sr-only">ซูมออก</span>') + '<output id="spaceZoom">40%</output>' +
    boardButton('space-zoom-in', 'i-plus', '<span class="sr-only">ซูมเข้า</span>') + boardButton('space-fit', 'i-fit', '<span class="sr-only">พอดีหน้าจอ</span>') +
    '</div></div></div></section>';
  renderSpaceWorld(); renderSpaceTools(); bindBoardSpace();
  if (BOARD_SPACE.pendingView) { BOARD_SPACE.view = BOARD_SPACE.pendingView; BOARD_SPACE.pendingView = null; applySpaceCamera(); }
  else if (!b && BOARD_SPACE.overview) { BOARD_SPACE.view = clone(BOARD_SPACE.overview); applySpaceCamera(); }
  else fitBoard(false);
}
function objectHtml(o, b, active) {
  const p = o.payload || {}, editable = canEditBoardObject(b, o);
  let inner = '';
  if (o.type === 'photo') {
    const src = /^data:image\/(?:jpeg|png|webp);base64,/i.test(p.src || '') ? p.src : scenic(p.palette || 'morning', p.motif || 'garden');
    inner = '<figure class="obj-photo"><img draggable="false" src="' + esc(src) + '" alt="' + esc(p.caption || 'ภาพความทรงจำ') + '">' +
      (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>';
  } else if (o.type === 'sticky') inner = '<div class="obj-sticky" style="--note:' + esc(/^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#f8e8a5') + '"><p>' + esc(p.text || '').replace(/\n/g, '<br>') + '</p></div>';
  else if (o.type === 'member') {
    const member = findMember(o.memberId);
    inner = member ? '<div class="space-member-tag"><img src="' + portraitOf(member) + '" alt="" draggable="false"><div><strong>' + esc(member.nickname) + '</strong><span>' + esc(member.alias || 'สมาชิกในตระกูล') + '</span></div></div>' : '<div class="obj-sticky">ไม่พบสมาชิก</div>';
  } else if (o.type === 'shape') inner = '<div class="obj-shape obj-shape--' + (['circle', 'rect', 'tape'].includes(p.shape) ? p.shape : 'rect') + '" style="--shape:' + esc(/^#[0-9a-f]{6}$/i.test(p.color || '') ? p.color : '#d9b98c') + '"></div>';
  else if (o.type === 'line') inner = '<div class="obj-line"></div>';
  else inner = '<div class="obj-text">' + esc(p.text || '').replace(/\n/g, '<br>') + '</div>';
  const selected = active && state.board.selectedId === o.id;
  return '<div class="bobj bobj--' + esc(o.type) + (selected ? ' is-selected' : '') + (!editable ? ' is-peer-object' : '') + '" data-obj-id="' + esc(o.id) +
    '" data-owner-id="' + esc(o.createdBy) + '" style="left:' + o.x + 'px;top:' + o.y + 'px;width:' + o.w + 'px;height:' + o.h +
    'px;transform:rotate(' + o.rotation + 'deg);z-index:' + (Number(o.zIndex) || 1) + '"' +
    (active ? ' tabindex="0" role="button" aria-pressed="' + selected + '" aria-label="' + esc((p.text || p.caption || (o.type === 'member' ? boardAuthor(o.memberId) : 'องค์ประกอบ')) + ' · เพิ่มโดย ' + boardAuthor(o.createdBy)) + '"' : '') + '>' + inner +
    (selected ? '<span class="space-object-owner">' + esc(boardAuthor(o.createdBy)) + (editable ? ' · แก้ไขได้' : ' · ผลงานของคนอื่น') + '</span>' : '') +
    (selected && editable && !o.locked ? '<span class="bobj__handle" data-object-resize aria-hidden="true"></span>' : '') +
    (o.locked ? '<span class="bobj__lock">' + boardIcon('i-lock') + '</span>' : '') + '</div>';
}
function renderSpaceWorld() {
  const world = $('#boardSpaceWorld'); if (!world) return;
  const activeId = state.board.id;
  world.innerHTML = visibleBoards().map((b) => {
    const f = b.frame, active = b.id === activeId;
    const arrange = BOARD_SPACE.arrange && canArrangeBoard(b);
    return '<section class="space-frame' + (active ? ' is-active' : '') + (arrange ? ' can-arrange' : '') + '" data-frame-id="' + esc(b.id) +
      '" style="left:' + f.x + 'px;top:' + f.y + 'px;width:' + f.w + 'px;height:' + f.h + 'px;--board-tint:' + b.color + '">' +
      '<div class="space-frame-heading"' + (arrange ? ' data-frame-move' : '') + '><button type="button" data-action="space-open-board" data-board="' + esc(b.id) + '">' +
      '<span class="space-frame-dot"></span><strong>' + esc(b.title) + '</strong><span class="space-frame-number">' + b.objects.length + ' ชิ้น</span></button>' +
      '<span class="space-frame-by">สร้างโดย ' + esc(boardAuthor(b.ownerId)) + '</span></div>' +
      '<div class="space-paper"' + (!active && !BOARD_SPACE.arrange ? ' data-action="space-open-board" data-board="' + esc(b.id) + '"' : '') + '>' +
      '<div class="space-board-placeholder"><span class="space-placeholder-line"></span><strong>' + esc(b.title) + '</strong><span>ซูมเข้า หรือกดเพื่อเปิดบอร์ด</span></div>' +
      '<div class="space-board-content">' + b.objects.slice().sort((a, c) => (a.zIndex || 0) - (c.zIndex || 0)).map((o) => objectHtml(o, b, active)).join('') +
      (!b.objects.length && active ? '<div class="space-board-empty"><span>เรื่องราวใหม่ เริ่มจากความทรงจำเล็ก ๆ</span><button type="button" class="btn" data-action="board-add-photo">' + boardIcon('i-image') + 'เพิ่มรูปแรก</button><button type="button" class="btn btn--ghost" data-action="board-add-sticky">เขียนโน้ต</button></div>' : '') +
      '</div>' + renderDemoPresence(b, active) + '</div>' +
      (arrange ? '<span class="space-frame-resize" data-frame-resize aria-hidden="true"></span>' : '') + '</section>';
  }).join('');
  const empty = $('#spaceEmpty'); if (empty) { empty.hidden = visibleBoards().length > 0; empty.innerHTML = '<h2>พื้นที่สำหรับเรื่องราวของครอบครัว</h2><p>เริ่มด้วยการสร้างบอร์ดแรก</p>'; }
  applySpaceCamera(); renderSpaceContext();
}
function renderDemoPresence(b, active) {
  if (!BOARD_SPACE.demoPresence) return '';
  const people = PROTO.accounts.filter((a) => a.memberId && a.id !== currentAccount().id).slice(0, 2);
  if (!active && b.id !== 'b1' && b.id !== 'b3') return '';
  return people.map((a, i) => '<div class="demo-cursor demo-cursor--' + i + '" style="left:' + (i ? 69 : 35) + '%;top:' + (i ? 65 : 34) + '%" aria-label="ผู้ร่วมงานจำลอง">' +
    '<svg viewBox="0 0 22 26" aria-hidden="true"><path d="M2 2 20 15 11 16 7 24Z" fill="currentColor" stroke="white" stroke-width="2"/></svg><span>' + esc(a.displayName) +
    '<small>' + (i ? 'กำลังวางรูป · จำลอง' : 'กำลังเขียนโน้ต · จำลอง') + '</small></span></div>').join('');
}
function renderSpaceTools() {
  const host = $('#spaceTools'); if (!host) return;
  const b = currentBoard(), offline = state.settings.simulateOffline;
  host.innerHTML = boardButton('space-select', 'i-next', 'เลือก', BOARD_SPACE.tool === 'select' ? ' aria-pressed="true"' : '') +
    boardButton('space-hand', 'i-fit', 'เลื่อน', BOARD_SPACE.tool === 'hand' ? ' aria-pressed="true"' : '') +
    (b ? '<span class="space-tool-divider"></span>' +
    boardButton('board-add-photo', 'i-image', 'รูปภาพ', offline ? ' disabled' : '') +
    boardButton('board-add-text', 'i-edit', 'ข้อความ', offline ? ' disabled' : '') +
    boardButton('board-add-sticky', 'i-note', 'โน้ต', offline ? ' disabled' : '') +
    boardButton('board-add-member', 'i-member', 'แท็กชื่อ', offline ? ' disabled' : '') +
    boardButton('board-add-shape', 'i-shape', 'รูปทรง', offline ? ' disabled' : '') +
    '<span class="space-tool-divider"></span>' +
    boardButton('board-undo', 'i-undo', 'เลิกทำ', !boardHistory(b).undo.length || offline ? ' disabled' : '') +
    boardButton('board-redo', 'i-redo', 'ทำซ้ำ', !boardHistory(b).redo.length || offline ? ' disabled' : '') : '');
  const hint = $('#spaceHint');
  if (hint) hint.textContent = offline ? 'ออฟไลน์จำลอง · ดูได้แต่ยังแก้ไม่ได้' : BOARD_SPACE.arrange ? 'ลากหัวบอร์ดเพื่อจัดวาง · ปรับได้เฉพาะบอร์ดที่มีสิทธิ์' :
    b ? (b.ownerId === currentAccount().memberId ? 'คุณสร้างบอร์ดนี้ · จัดการองค์ประกอบทั้งหมดได้' : 'เพิ่มได้ทุกคน · แก้ ย้าย และลบเฉพาะสิ่งที่คุณเพิ่ม') : 'เลื่อนเพื่อสำรวจ · ซูมหรือกดบอร์ดเพื่อเข้าไปเติมเรื่องราว';
  const arrange = document.querySelector('[data-action="space-arrange"]'); if (arrange) arrange.setAttribute('aria-pressed', String(BOARD_SPACE.arrange));
}
function renderSpaceContext() {
  const host = $('#spaceContext'), b = currentBoard(); if (!host) return;
  const o = b && b.objects.find((item) => item.id === state.board.selectedId);
  if (!o) { host.hidden = true; host.innerHTML = ''; return; }
  host.hidden = false;
  const canEdit = canEditBoardObject(b, o) && !state.settings.simulateOffline, disabled = !canEdit || o.locked ? ' disabled' : '';
  host.innerHTML = '<div class="space-context-owner"><strong>' + esc(boardAuthor(o.createdBy)) + '</strong><span>' + (canEdit ? 'คุณจัดการชิ้นนี้ได้' : 'คุณดูได้ แต่แก้ผลงานคนอื่นไม่ได้') + '</span></div>' +
    ((o.type === 'text' || o.type === 'sticky') ? boardButton('board-edit-text', 'i-edit', 'แก้ข้อความ', disabled) : '') +
    (o.type === 'member' ? '<a class="space-button" href="#/members/' + esc(o.memberId) + '">' + boardIcon('i-member') + '<span>เปิดหนังสือ</span></a>' : '') +
    boardButton('board-move-left', 'i-back', 'ซ้าย', disabled) + boardButton('board-move-right', 'i-next', 'ขวา', disabled) +
    boardButton('board-move-up', 'i-up', 'ขึ้น', disabled) + boardButton('board-move-down', 'i-down', 'ลง', disabled) +
    boardButton('board-scale-up', 'i-plus', 'ขยาย', disabled) + boardButton('board-scale-down', 'i-minus', 'ย่อ', disabled) +
    boardButton('board-rotate-right', 'i-rotr', 'หมุน', disabled) +
    boardButton('board-lock', 'i-lock', o.locked ? 'ปลดล็อก' : 'ล็อก', !canEdit ? ' disabled' : '') +
    boardButton('board-delete', 'i-trash', 'ลบ', disabled) + boardButton('board-deselect', 'i-x', 'ปิด');
}
function applySpaceCamera() {
  const world = $('#boardSpaceWorld'), root = $('#boardsWorkspace'); if (!world || !root) return;
  const v = BOARD_SPACE.view;
  world.style.transform = 'translate(' + v.tx + 'px,' + v.ty + 'px) scale(' + v.scale + ')';
  root.classList.toggle('is-distant', !state.board.id && v.scale < 0.58);
  root.classList.toggle('is-arranging', BOARD_SPACE.arrange);
  root.classList.toggle('is-hand-tool', BOARD_SPACE.tool === 'hand');
  root.style.setProperty('--frame-label-size', clamp(17 / v.scale, 20, 160) + 'px');
  root.style.setProperty('--cursor-size', clamp(22 / v.scale, 24, 90) + 'px');
  const zoom = $('#spaceZoom'); if (zoom) zoom.textContent = Math.round(v.scale * 100) + '%';
  const stage = $('#boardSpaceStage'); if (stage) { stage.style.backgroundPosition = v.tx + 'px ' + v.ty + 'px'; stage.style.backgroundSize = (24 * v.scale) + 'px ' + (24 * v.scale) + 'px'; }
}
function fitBoard() {
  const stage = $('#boardSpaceStage'); if (!stage) return;
  const b = currentBoard(), boards = b ? [b] : visibleBoards();
  if (!boards.length) { BOARD_SPACE.view = { scale: 0.55, tx: stage.clientWidth / 4, ty: stage.clientHeight / 4 }; applySpaceCamera(); return; }
  const left = Math.min(...boards.map((item) => item.frame.x)), top = Math.min(...boards.map((item) => item.frame.y - 105));
  const right = Math.max(...boards.map((item) => item.frame.x + item.frame.w)), bottom = Math.max(...boards.map((item) => item.frame.y + item.frame.h));
  const padX = stage.clientWidth < 600 ? 26 : 115, padY = stage.clientWidth < 600 ? 140 : 110;
  const scale = clamp(Math.min((stage.clientWidth - padX * 2) / (right - left), (stage.clientHeight - padY) / (bottom - top)), 0.1, b ? 1.1 : 0.48);
  BOARD_SPACE.view = { scale, tx: (stage.clientWidth - (right - left) * scale) / 2 - left * scale, ty: (stage.clientHeight - (bottom - top) * scale) / 2 - top * scale - 15 };
  if (!b) BOARD_SPACE.overview = clone(BOARD_SPACE.view);
  applySpaceCamera();
}
function boardZoom(factor, x, y) {
  const stage = $('#boardSpaceStage'); if (!stage) return;
  const v = BOARD_SPACE.view, cx = x == null ? stage.clientWidth / 2 : x, cy = y == null ? stage.clientHeight / 2 : y;
  const next = clamp(v.scale * factor, 0.1, 2.4);
  v.tx = cx - ((cx - v.tx) / v.scale) * next; v.ty = cy - ((cy - v.ty) / v.scale) * next; v.scale = next;
  applySpaceCamera();
}
function openSpaceBoard(id, preserveCamera) {
  closeSheet();
  if (!state.board.id) BOARD_SPACE.overview = clone(BOARD_SPACE.view);
  if (preserveCamera) BOARD_SPACE.pendingView = clone(BOARD_SPACE.view);
  if (state.board.id === id) { fitBoard(); return; }
  location.hash = '#/boards/' + id;
}
function spaceOverview(preserveCamera) {
  if (preserveCamera) BOARD_SPACE.pendingView = clone(BOARD_SPACE.view);
  if (location.hash === '#/boards') { fitBoard(); return; }
  location.hash = '#/boards';
}
function boardObjectNode(id) { return $$('#boardSpaceWorld .bobj').find((node) => node.dataset.objId === id); }
function spaceFrameNode(id) { return $$('#boardSpaceWorld .space-frame').find((node) => node.dataset.frameId === id); }

function bindBoardSpace() {
  const stage = $('#boardSpaceStage'), S = BOARD_SPACE;
  if (S.abort) S.abort.abort(); S.abort = new AbortController();
  const signal = S.abort.signal;
  stage.addEventListener('wheel', (event) => {
    if (event.target.closest('.space-tools,.space-context,.space-bottom')) return;
    event.preventDefault();
    const rect = stage.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
    boardZoom(Math.exp(-event.deltaY * 0.0015), x, y);
    clearTimeout(S.wheelTimer);
    S.wheelTimer = setTimeout(() => {
      if (!state.board.id && S.view.scale >= 0.7 && !S.arrange) {
        const wx = (x - S.view.tx) / S.view.scale, wy = (y - S.view.ty) / S.view.scale;
        const b = visibleBoards().find((item) => wx >= item.frame.x && wx <= item.frame.x + item.frame.w && wy >= item.frame.y && wy <= item.frame.y + item.frame.h);
        if (b) openSpaceBoard(b.id, true);
      } else if (state.board.id && S.view.scale < 0.3) spaceOverview(true);
    }, 180);
  }, { passive: false, signal });
  stage.addEventListener('click', (event) => { if (Date.now() < S.ignoreClickUntil) { event.preventDefault(); event.stopPropagation(); } }, { capture: true, signal });
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || (event.target.closest('button,a,input,textarea,.space-tools,.space-context,.space-bottom') && !(S.arrange && event.target.closest('[data-frame-move]')))) return;
    S.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (S.pointers.size === 2) {
      S.gesture = null; renderSpaceWorld();
      const ps = Array.from(S.pointers.values()), rect = stage.getBoundingClientRect();
      S.gesture = { kind: 'pinch', distance: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y), scale: S.view.scale, wx: ((ps[0].x + ps[1].x) / 2 - rect.left - S.view.tx) / S.view.scale, wy: ((ps[0].y + ps[1].y) / 2 - rect.top - S.view.ty) / S.view.scale };
      return;
    }
    const node = event.target.closest('.bobj'), frameNode = event.target.closest('.space-frame');
    const b = frameNode && DATA.boards.find((item) => item.id === frameNode.dataset.frameId);
    const base = { pointer: event.pointerId, sx: event.clientX, sy: event.clientY, moved: false, scale: S.view.scale };
    if (S.arrange && b && (event.target.closest('[data-frame-move]') || event.target.closest('[data-frame-resize]'))) {
      if (!canArrangeBoard(b) || !boardWritable()) return;
      S.gesture = { ...base, kind: event.target.closest('[data-frame-resize]') ? 'frame-resize' : 'frame-move', boardId: b.id, frame: clone(b.frame) };
      event.preventDefault(); return;
    }
    if (node && b && b.id === state.board.id && S.tool !== 'hand') {
      const o = b.objects.find((item) => item.id === node.dataset.objId);
      state.board.selectedId = o.id; renderSpaceWorld();
      if (canEditBoardObject(b, o) && !o.locked && !state.settings.simulateOffline) S.gesture = { ...base, kind: event.target.closest('[data-object-resize]') ? 'resize' : 'object', boardId: b.id, object: clone(o), draft: clone(o) };
      else if (!canEditBoardObject(b, o)) showToast('ชิ้นนี้เพิ่มโดย ' + boardAuthor(o.createdBy) + ' คุณดูได้แต่แก้ไม่ได้');
      return;
    }
    S.gesture = { ...base, kind: 'pan', view: clone(S.view) };
  }, { signal });
  window.addEventListener('pointermove', (event) => {
    if (!S.pointers.has(event.pointerId)) return;
    S.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = S.gesture; if (!g) return;
    if (g.kind === 'pinch') {
      if (S.pointers.size !== 2) return;
      const ps = Array.from(S.pointers.values()), rect = stage.getBoundingClientRect();
      const scale = clamp(g.scale * Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) / Math.max(1, g.distance), 0.1, 2.4);
      S.view = { scale, tx: (ps[0].x + ps[1].x) / 2 - rect.left - g.wx * scale, ty: (ps[0].y + ps[1].y) / 2 - rect.top - g.wy * scale };
      S.ignoreClickUntil = Date.now() + 300; applySpaceCamera(); return;
    }
    const dx = (event.clientX - g.sx) / g.scale, dy = (event.clientY - g.sy) / g.scale;
    if (!g.moved && Math.hypot(dx, dy) * g.scale < 5) return;
    g.moved = true; S.ignoreClickUntil = Date.now() + 300;
    if (g.kind === 'pan') { S.view.tx = g.view.tx + event.clientX - g.sx; S.view.ty = g.view.ty + event.clientY - g.sy; applySpaceCamera(); return; }
    const b = DATA.boards.find((item) => item.id === g.boardId); if (!b) return;
    if (g.kind === 'object' || g.kind === 'resize') {
      g.draft = clone(g.object);
      if (g.kind === 'object') { g.draft.x += dx; g.draft.y += dy; } else { g.draft.w = Math.max(50, g.object.w + dx); g.draft.h = Math.max(30, g.object.h + dy); }
      keepObjectInsideBoard(g.draft, b);
      const element = boardObjectNode(g.object.id);
      if (element) { element.style.left = g.draft.x + 'px'; element.style.top = g.draft.y + 'px'; element.style.width = g.draft.w + 'px'; element.style.height = g.draft.h + 'px'; }
    } else {
      g.draft = clone(g.frame);
      if (g.kind === 'frame-move') { g.draft.x += dx; g.draft.y += dy; }
      else {
        g.draft.w = Math.max(minimumFrameSize(b).w, g.frame.w + dx);
        g.draft.h = Math.max(minimumFrameSize(b).h, g.frame.h + dy);
      }
      const element = spaceFrameNode(b.id);
      if (element) { element.style.left = g.draft.x + 'px'; element.style.top = g.draft.y + 'px'; element.style.width = g.draft.w + 'px'; element.style.height = g.draft.h + 'px'; }
    }
  }, { signal });
  const end = (event) => {
    if (!S.pointers.has(event.pointerId)) return;
    S.pointers.delete(event.pointerId);
    const g = S.gesture; S.gesture = null;
    if (event.type === 'pointercancel' || !g || !g.moved || !g.draft) { if (g && g.kind !== 'pan') renderSpaceWorld(); return; }
    const b = DATA.boards.find((item) => item.id === g.boardId);
    if (g.kind === 'object' || g.kind === 'resize') {
      mutateBoardObjects((objects) => { const o = objects.find((item) => item.id === g.object.id); if (o) Object.assign(o, g.draft); });
    } else if (b && canArrangeBoard(b) && boardWritable()) { b.frame = g.draft; saveBoardChange(b); renderSpaceWorld(); }
  };
  window.addEventListener('pointerup', end, { signal }); window.addEventListener('pointercancel', end, { signal });
  stage.addEventListener('keydown', (event) => {
    if (event.target.closest('input,textarea,button,a')) return;
    const object = event.target.closest('.bobj');
    if (object && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); state.board.selectedId = object.dataset.objId; renderSpaceWorld(); return; }
    if (event.key === 'Escape') { state.board.selectedId = null; renderSpaceContext(); return; }
    if (event.key === '+' || event.key === '=') { event.preventDefault(); boardZoom(1.2); return; }
    if (event.key === '-') { event.preventDefault(); boardZoom(1 / 1.2); return; }
    const directions = { ArrowLeft: [48, 0], ArrowRight: [-48, 0], ArrowUp: [0, 48], ArrowDown: [0, -48] };
    if (directions[event.key]) { event.preventDefault(); S.view.tx += directions[event.key][0]; S.view.ty += directions[event.key][1]; applySpaceCamera(); }
  }, { signal });
}
function minimumFrameSize(b) {
  let w = 480, h = 360;
  b.objects.forEach((o) => {
    const a = o.rotation * Math.PI / 180;
    w = Math.max(w, o.x + o.w / 2 + (Math.abs(Math.cos(a)) * o.w + Math.abs(Math.sin(a)) * o.h) / 2 + 20);
    h = Math.max(h, o.y + o.h / 2 + (Math.abs(Math.sin(a)) * o.w + Math.abs(Math.cos(a)) * o.h) / 2 + 20);
  });
  return { w, h };
}
function nextBoardFrame(boards) {
  for (let index = 0; index < boards.length + 100; index++) {
    const frame = { x: 100 + (index % 2) * 1280, y: 100 + Math.floor(index / 2) * 980, w: 1040, h: 720 };
    const free = boards.every((b) => frame.x + frame.w + 70 <= b.frame.x || b.frame.x + b.frame.w + 70 <= frame.x || frame.y + frame.h + 70 <= b.frame.y || b.frame.y + b.frame.h + 70 <= frame.y);
    if (free) return frame;
  }
  return { x: Math.max(100, ...boards.map((b) => b.frame.x + b.frame.w + 180)), y: 100, w: 1040, h: 720 };
}
function addBoardObject(def) {
  const b = currentBoard(); if (!b || !boardWritable()) return null;
  const o = { id: uid('o'), x: b.frame.w / 2 - (def.w || 180) / 2, y: b.frame.h / 2 - (def.h || 130) / 2, w: 180, h: 130, rotation: 0, locked: false, payload: {}, ...def,
    createdBy: currentAccount().memberId, zIndex: Math.max(0, ...b.objects.map((item) => Number(item.zIndex) || 1)) + 1 };
  keepObjectInsideBoard(o, b);
  if (!mutateBoardObjects((objects) => objects.push(o))) return null;
  state.board.selectedId = o.id; BOARD_SPACE.tool = 'select'; renderSpaceWorld(); renderSpaceTools();
  return o;
}
function openBoardTextEditor(id, initialType) {
  const b = currentBoard(), o = id && b && b.objects.find((item) => item.id === id);
  if (!b || !boardWritable() || (o && (!canEditBoardObject(b, o) || o.locked))) return;
  const boardId = b.id, actor = currentAccount().id;
  openSheet({ title: o ? 'แก้ข้อความของคุณ' : initialType === 'sticky' ? 'เพิ่มโน้ตความทรงจำ' : 'เพิ่มข้อความ',
    body: '<label class="sheet-label" for="spaceTextInput">อยากเล่าอะไรไว้บนบอร์ดนี้?</label><textarea id="spaceTextInput" class="sheet-textarea" maxlength="600">' + esc(o ? o.payload.text || '' : '') +
    '</textarea><div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button><button type="button" class="btn btn--primary" id="spaceTextSave">วางบนบอร์ด</button></div>',
    mount: (overlay) => {
      const input = $('#spaceTextInput', overlay); input.focus();
      $('#spaceTextSave', overlay).addEventListener('click', () => {
        if (currentAccount().id !== actor || !currentBoard() || currentBoard().id !== boardId) return;
        const value = input.value.trim(); if (!value) { input.focus(); return; }
        const ok = o ? mutateBoardObjects((objects) => { const target = objects.find((item) => item.id === o.id); if (target) target.payload.text = value; }) :
          addBoardObject({ type: initialType || 'text', w: initialType === 'sticky' ? 220 : 300, h: initialType === 'sticky' ? 180 : 100, payload: { text: value, color: '#f8e8a5' } });
        if (ok) closeSheet();
      });
    }
  });
}
function openBoardPhotoPicker() {
  if (!currentBoard() || !boardWritable()) return;
  const boardId = currentBoard().id, actor = currentAccount().id;
  openSheet({ title: 'เติมรูปลงในความทรงจำ', body: '<label class="space-upload" for="spacePhotoFile">' + boardIcon('i-plus') + '<strong>เลือกรูปจากเครื่อง</strong><span>ภาพในต้นแบบเก็บเฉพาะบนเครื่องนี้</span></label>' +
    '<input type="file" id="spacePhotoFile" class="sr-only" accept="image/jpeg,image/png,image/webp"><p id="spaceUploadStatus" class="sheet-note" role="status"></p><h3 class="space-picker-title">หรือเลือกภาพตัวอย่าง</h3>' +
    '<div class="pick-grid">' + PROTO.mediaLibrary.map((m) => '<button type="button" class="pick-item" data-photo="' + esc(m.id) + '"><img src="' + scenic(m.palette, m.motif) + '" alt=""><span>' + esc(m.label) + '</span></button>').join('') + '</div>',
    mount: (overlay) => {
      $$('[data-photo]', overlay).forEach((button) => button.addEventListener('click', () => {
        if (currentAccount().id !== actor || !currentBoard() || currentBoard().id !== boardId) return;
        const media = PROTO.mediaLibrary.find((m) => m.id === button.dataset.photo);
        if (media && addBoardObject({ type: 'photo', w: 270, h: 210, rotation: -2, payload: { mediaId: media.id, palette: media.palette, motif: media.motif, caption: media.label } })) closeSheet();
      }));
      const fileInput = $('#spacePhotoFile', overlay);
      fileInput.addEventListener('change', async (event) => {
        const file = event.target.files[0], status = $('#spaceUploadStatus', overlay);
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) { status.textContent = 'เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB'; return; }
        status.textContent = 'กำลังเตรียมรูป…';
        try {
          const bitmap = await createImageBitmap(file), canvas = document.createElement('canvas');
          const ratio = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
          canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
          const context = canvas.getContext('2d'); context.fillStyle = '#fffdf7'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
          const src = canvas.toDataURL('image/jpeg', 0.82);
          if (currentAccount().id !== actor || !currentBoard() || currentBoard().id !== boardId || !fileInput.isConnected || overlay.hidden) return;
          if (addBoardObject({ type: 'photo', w: 280, h: 220, payload: { src, mediaId: uid('local'), caption: file.name.slice(0, 80) } })) closeSheet();
        } catch (error) { status.textContent = 'เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น'; }
      });
    }
  });
}
function createBoard() {
  if (!canCreateBoard() || !boardWritable()) return;
  const actor = currentAccount().id;
  openSheet({ title: 'สร้างพื้นที่สำหรับเรื่องราวใหม่', body: '<label class="sheet-label" for="spaceNewBoardName">ชื่อบอร์ด</label><input id="spaceNewBoardName" class="sheet-input" maxlength="90" placeholder="เช่น วันรวมญาติ หรือ เรื่องเล่าของคุณยาย">' +
    '<p class="sheet-note">สมาชิกทุกคนในตระกูลร่วมเพิ่มรูป ข้อความ และแท็กชื่อได้</p><div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button><button type="button" class="btn btn--primary" id="spaceCreateSave">สร้างบอร์ด</button></div>',
    mount: (overlay) => {
      const input = $('#spaceNewBoardName', overlay); input.focus();
      $('#spaceCreateSave', overlay).addEventListener('click', () => {
        if (currentAccount().id !== actor || !canCreateBoard() || !boardWritable()) return;
        const title = input.value.trim(); if (!title) { input.focus(); return; }
        const boards = DATA.boards.filter((b) => !b.deletedAt);
        const b = { id: uid('b'), title, description: '', visibility: 'family', groupIds: [], allowedMemberIds: [], ownerId: currentAccount().memberId,
          frame: nextBoardFrame(boards), color: BOARD_COLORS[boards.length % BOARD_COLORS.length], version: 1, objects: [],
          updatedAt: { ...PROTO.TODAY }, cover: { palette: 'morning', motif: 'garden' }, memberIds: [] };
        DATA.boards.push(b); addAudit('board.create', b.id, 'สร้างบอร์ดสำหรับทั้งตระกูล'); persistBoardSpaceData(); closeSheet();
        BOARD_SPACE.overview = null; openSpaceBoard(b.id, false); showToast('สร้างบอร์ดแล้ว เริ่มเติมเรื่องราวได้เลย');
      });
    }
  });
}
function openBoardMenu() {
  const b = currentBoard(); if (!b) return;
  const mine = canManageBoard(b);
  openSheet({ title: b.title, body: '<p class="sheet-note">สร้างโดย ' + esc(boardAuthor(b.ownerId)) + ' · สมาชิกทั้งตระกูลร่วมเพิ่มสิ่งของได้</p><div class="menu-list">' +
    (mine ? '<button type="button" class="menu-item" data-action="board-rename">' + boardIcon('i-edit') + 'เปลี่ยนชื่อบอร์ด</button>' : '') +
    '<button type="button" class="menu-item" data-action="space-overview">' + boardIcon('i-board') + 'กลับพื้นที่รวมบอร์ด</button>' +
    (mine ? '<button type="button" class="menu-item menu-item--danger" data-action="board-delete-board">' + boardIcon('i-trash') + 'ลบบอร์ด</button>' : '') + '</div>' });
}
function mutateSelectedBoardObject(action) {
  const b = currentBoard(), o = b && b.objects.find((item) => item.id === state.board.selectedId);
  if (!o || !canEditBoardObject(b, o)) { showToast('คุณจัดการได้เฉพาะสิ่งที่คุณเพิ่ม'); return false; }
  if (o.locked && action !== 'board-lock') { showToast('ชิ้นนี้ล็อกอยู่ ปลดล็อกก่อนเปลี่ยนแปลง'); return false; }
  return mutateBoardObjects((objects) => {
    const target = objects.find((item) => item.id === o.id);
    if (action === 'board-delete') { objects.splice(objects.indexOf(target), 1); state.board.selectedId = null; }
    else if (action === 'board-lock') target.locked = !target.locked;
    else if (action === 'board-rotate-right') target.rotation += 15;
    else if (action === 'board-scale-up' || action === 'board-scale-down') { const ratio = action === 'board-scale-up' ? 1.12 : 1 / 1.12; target.w *= ratio; target.h *= ratio; }
    else if (action === 'board-move-left') target.x -= 24;
    else if (action === 'board-move-right') target.x += 24;
    else if (action === 'board-move-up') target.y -= 24;
    else if (action === 'board-move-down') target.y += 24;
  });
}
function handleBoardAction(action, element) {
  if (action === 'create-board') { createBoard(); return true; }
  if (!action.startsWith('space-') && !action.startsWith('board-')) return false;
  if (Date.now() < BOARD_SPACE.ignoreClickUntil) return true;
  if (action === 'space-open-board') { openSpaceBoard(element.dataset.board, false); return true; }
  if (action === 'space-switch-account') { closeSheet(); handleMoreAction('switch-account', element); return true; }
  if (action === 'space-overview') { closeSheet(); spaceOverview(false); return true; }
  if (action === 'space-zoom-in' || action === 'space-zoom-out') { boardZoom(action.endsWith('in') ? 1.25 : 0.8); return true; }
  if (action === 'space-fit') { fitBoard(); return true; }
  if (action === 'space-pan-left' || action === 'space-pan-right') { BOARD_SPACE.view.tx += action.endsWith('left') ? 120 : -120; applySpaceCamera(); return true; }
  if (action === 'space-hand' || action === 'space-select') { BOARD_SPACE.tool = action === 'space-hand' ? 'hand' : 'select'; applySpaceCamera(); renderSpaceTools(); return true; }
  if (action === 'space-arrange') { BOARD_SPACE.arrange = !BOARD_SPACE.arrange; renderSpaceWorld(); renderSpaceTools(); return true; }
  if (action === 'space-presence') { BOARD_SPACE.demoPresence = !BOARD_SPACE.demoPresence; element.setAttribute('aria-pressed', String(BOARD_SPACE.demoPresence)); renderSpaceWorld(); return true; }
  if (action === 'space-account') {
    openSheet({ title: 'ลองใช้งานด้วยบัญชีสาธิต', body: '<p class="sheet-note">ดูสิทธิ์ผู้สร้างบอร์ด สมาชิกผู้ร่วมเพิ่ม และ Family Owner</p><div class="space-account-list">' +
      PROTO.accounts.map((a) => '<button type="button" class="account-option" data-action="space-switch-account" data-account="' + esc(a.id) + '">' + esc(a.displayName) + '<span>' + esc(roleSummaryShort(a)) + '</span></button>').join('') + '</div>' });
    return true;
  }
  if (action === 'space-list') {
    openSheet({ title: 'เลือกเรื่องราวที่อยากเปิด', body: '<div class="space-board-list">' + visibleBoards().map((b) => '<button type="button" data-action="space-open-board" data-board="' + esc(b.id) + '"><span style="background:' + b.color + '"></span><div><strong>' + esc(b.title) + '</strong><small>โดย ' + esc(boardAuthor(b.ownerId)) + ' · ' + b.objects.length + ' ชิ้น</small></div>' + boardIcon('i-next') + '</button>').join('') + '</div>' }); return true;
  }
  const b = currentBoard(); if (!b || !canViewBoard(b)) return true;
  if (action === 'board-menu') { openBoardMenu(); return true; }
  if (action === 'board-undo') { boardUndo(); return true; }
  if (action === 'board-redo') { boardRedo(); return true; }
  if (action === 'board-deselect') { state.board.selectedId = null; renderSpaceWorld(); return true; }
  if (action === 'board-add-photo') { openBoardPhotoPicker(); return true; }
  if (action === 'board-add-text' || action === 'board-add-sticky') { openBoardTextEditor(null, action === 'board-add-sticky' ? 'sticky' : 'text'); return true; }
  if (action === 'board-edit-text') { openBoardTextEditor(state.board.selectedId); return true; }
  if (action === 'board-add-member') {
    openSheet({ title: 'แท็กสมาชิกในความทรงจำ', body: '<div class="pick-grid">' + DATA.members.map((m) => '<button type="button" class="pick-item" data-member-tag="' + esc(m.id) + '"><img src="' + portraitOf(m) + '" alt=""><span>' + esc(m.nickname) + '</span></button>').join('') + '</div>',
      mount: (overlay) => { const actor = currentAccount().id, id = b.id; $$('[data-member-tag]', overlay).forEach((button) => button.addEventListener('click', () => { if (currentAccount().id !== actor || !currentBoard() || currentBoard().id !== id) return; if (addBoardObject({ type: 'member', w: 210, h: 76, memberId: button.dataset.memberTag, payload: {} })) closeSheet(); })); } }); return true;
  }
  if (action === 'board-add-shape') { addBoardObject({ type: 'shape', w: 180, h: 110, payload: { shape: 'rect', color: '#dce6da' } }); return true; }
  if (['board-delete','board-lock','board-rotate-right','board-scale-up','board-scale-down','board-move-left','board-move-right','board-move-up','board-move-down'].includes(action)) { mutateSelectedBoardObject(action); return true; }
  if (action === 'board-rename') {
    if (!canManageBoard(b) || !boardWritable()) return true;
    const actor = currentAccount().id;
    openSheet({ title: 'เปลี่ยนชื่อบอร์ด', body: '<label class="sheet-label" for="spaceRename">ชื่อบอร์ด</label><input class="sheet-input" id="spaceRename" maxlength="90" value="' + esc(b.title) + '"><div class="sheet-actions"><button type="button" class="btn btn--primary" id="spaceRenameSave">บันทึก</button></div>',
      mount: (overlay) => $('#spaceRenameSave', overlay).addEventListener('click', () => { const title = $('#spaceRename', overlay).value.trim(); if (!title || currentAccount().id !== actor || !canManageBoard(b) || !boardWritable()) return; b.title = title; saveBoardChange(b); closeSheet(); renderBoardSpace(b.id); }) }); return true;
  }
  if (action === 'board-delete-board') {
    if (!canManageBoard(b) || !boardWritable()) return true;
    const actor = currentAccount().id;
    openConfirm({ title: 'ลบบอร์ดนี้?', message: 'ซ่อนบอร์ด “' + b.title + '” ออกจากพื้นที่รวม ภาพต้นฉบับไม่ถูกลบ', confirmLabel: 'ลบบอร์ด', danger: true, onConfirm: () => {
      if (currentAccount().id !== actor || !canManageBoard(b) || !boardWritable()) return;
      b.deletedAt = true; addAudit('board.delete', b.id, b.title); persistBoardSpaceData(); spaceOverview(false);
      showToast('ลบบอร์ดแล้ว', { actionLabel: 'กู้คืน', onAction: () => { if (currentAccount().id !== actor) return; b.deletedAt = false; persistBoardSpaceData(); renderBoards(); } });
    } }); return true;
  }
  return true;
}
