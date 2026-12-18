/* Our Roots prototype — Memory Boards (list + infinite canvas editor) */
'use strict';

/* ---------- Boards list ---------- */
function renderBoards() {
  const acc = currentAccount();
  if (!isFamilyMember(acc)) {
    $('#app').innerHTML = '<section class="screen screen--scroll"><div class="wrap">' +
      '<div class="page-head"><div><div class="page-head__kicker">Memory Boards</div><h1>บอร์ดความทรงจำ</h1></div></div>' +
      '<div class="card restricted-card"><div class="restricted-card__icon"><svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg></div>' +
      '<div><h2>เนื้อหาบอร์ดถูกซ่อนตามขอบเขตสิทธิ์</h2><p>Platform Super Admin ที่ไม่ได้เป็นสมาชิกของ ' + esc(PROTO.FAMILY.name) +
      ' เห็นได้เฉพาะ metadata/สิทธิ์ ไม่เห็นเนื้อหาบอร์ด·ภาพ·โน้ต · จำนวนบอร์ดในระบบ ' + DATA.boards.filter((b) => !b.deletedAt).length + ' รายการ</p>' +
      '<a class="btn btn--primary" href="#/more">ไปที่ข้อมูลตระกูลและสิทธิ์</a></div></div></div></section>';
    return;
  }
  const boards = visibleBoards();
  const editable = canCreateContent(acc);
  let html = '<section class="screen screen--scroll"><div class="wrap">' +
    '<div class="page-head"><div><div class="page-head__kicker">Memory Boards</div><h1>บอร์ดความทรงจำ</h1>' +
    '<p>พื้นที่คอลลาจสำหรับภาพถ่าย โน้ต และการ์ดสมาชิก — ใช้ภาพเดิมซ้ำได้หลายบอร์ดโดยไม่คัดลอกไฟล์ · คุณเห็นเฉพาะบอร์ดที่ผู้ชมกำหนดให้คุณเข้าถึง</p></div>' +
    (editable ? '<button type="button" class="btn btn--primary" data-action="create-board"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>สร้างบอร์ดใหม่</button>'
      : '<span class="pill pill--role"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>อ่านอย่างเดียว</span>') +
    '</div>';
  if (!boards.length) {
    html += '<div class="empty"><div class="empty__icon"><svg class="icon" aria-hidden="true"><use href="#i-board"/></svg></div><p>ยังไม่มีบอร์ดที่คุณเข้าถึงได้</p></div>';
  } else {
    html += '<div class="boards-grid">' + boards.map((b) => {
      const owner = findMember(b.ownerId);
      const mine = b.ownerId === acc.memberId ? '<span class="pill">ของฉัน</span>' : '';
      const canEditThis = canEditBoard(b, acc);
      return '<a class="board-card" href="#/boards/' + b.id + '" data-board="' + b.id + '">' +
        '<div class="board-card__cover"><img src="' + scenic(b.cover.palette, b.cover.motif) + '" alt=""><div class="board-card__tags">' +
        audiencePill(b) + mine + (canEditThis ? '' : '<span class="pill pill--role">ดูอย่างเดียว</span>') + '</div></div>' +
        '<div class="board-card__body"><h3>' + esc(b.title) + '</h3><p>' + esc(b.description) + '</p>' +
        '<div class="meta-row"><span>โดย ' + esc(owner ? owner.nickname : '—') + '</span><span class="dot">' + b.objects.length + ' วัตถุ</span><span class="dot">อัปเดต ' + fmtThaiDate(b.updatedAt, { short: true }) + '</span></div>' +
        '<p class="board-card__audience">' + esc(audienceDetail(b)) + '</p>' +
        '</div></a>';
    }).join('') + '</div>';
  }
  html += '<p class="sheet-note" style="margin-top:16px">' + (editable
    ? 'บอร์ดถูกบันทึกอัตโนมัติหลังหยุดแก้ไข · ตำแหน่งจัดเก็บเป็น world coordinate และใช้ Media ID เดิมร่วมกันได้หลายบอร์ด · การเปลี่ยนผู้ชมบันทึกใน Audit Log'
    : 'คุณดูบอร์ดได้อย่างเดียว: เปิดดูและแตะการ์ดสมาชิกได้ แต่สร้างหรือแก้ไขไม่ได้ — เนื้อหาเฉพาะกลุ่ม/เฉพาะผู้ที่เลือกจะไม่ปรากฏหากคุณไม่ใช่ผู้ชม') + '</p></div></section>';
  $('#app').innerHTML = html;
}

function createBoard() {
  const acc = currentAccount();
  if (!canCreateContent(acc)) { showToast('บัญชีนี้ไม่มีสิทธิ์สร้างบอร์ด — ต้องเป็น Editor หรือ Group Owner/Editor'); return; }
  const me = acc.memberId;
  const aud = defaultAudienceForNew();
  const b = {
    id: uid('b'), title: 'บอร์ดความทรงจำใหม่', visibility: aud.visibility, groupIds: aud.groupIds, allowedMemberIds: aud.allowedMemberIds, ownerId: me,
    description: 'บอร์ดใหม่ — แตะเมนู ⋯ เพื่อเปลี่ยนชื่อหรือผู้ชม',
    version: 1,
    updatedAt: { year: PROTO.TODAY.year, month: PROTO.TODAY.month, day: PROTO.TODAY.day },
    cover: { palette: 'morning', motif: 'garden' }, memberIds: [me],
    objects: [
      { id: uid('o'), type: 'sticky', x: 90, y: 90, w: 190, h: 150, rotation: -2, zIndex: 1, locked: false, payload: { color: '#f4dd7c', text: 'เริ่มเล่าความทรงจำใหม่ตรงนี้…' } },
      { id: uid('o'), type: 'member', x: 320, y: 80, w: 150, h: 196, rotation: 2, zIndex: 2, locked: false, memberId: me, payload: {} }
    ]
  };
  DATA.boards.push(b);
  addAudit('board.create', b.id, 'สร้างบอร์ด “' + b.title + '” ผู้ชม: ' + audienceLabel(b) + (b.visibility === 'groups' ? ' (' + b.groupIds.map(groupName).join(', ') + ')' : ''));
  persist();
  state.board.openInEdit = true;
  location.hash = '#/boards/' + b.id;
  showToast('สร้างบอร์ดใหม่แล้ว (ผู้ชม: ' + audienceLabel(b) + ') — แตะ ⋯ เพื่อเปลี่ยนชื่อหรือผู้ชม');
}

/* ---------- Board session ---------- */
function enterpriseDates() { return { year: PROTO.TODAY.year, month: PROTO.TODAY.month, day: PROTO.TODAY.day }; }

function enterBoard(id) {
  const b = DATA.boards.find((x) => x.id === id && !x.deletedAt);
  if (!b || !canViewContent(b)) { renderNotFound('ไม่พบบอร์ดนี้ บอร์ดถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง'); return; }
  const B = state.board;
  B.id = id; B.selectedId = null; B.dirty = false; B.saveError = false; B.savedAt = null;
  B.undo = []; B.redo = []; B.pointers = new Map(); B.drag = null; B.pan = null; B.pinch = null;
  B.needFit = true;
  B.mode = (B.openInEdit && canEditBoard(b)) ? 'edit' : 'view';
  B.openInEdit = false;
  if (!canEditBoard(b)) B.mode = 'view';
  B.view = { scale: 1, tx: 0, ty: 0 };
  renderBoardScreen();
}

function leaveBoard() {
  const B = state.board;
  if (!B.id) return;
  clearTimeout(B.saveTimer); B.saveTimer = null;
  if (B.dirty && !state.settings.simulateOffline) { attemptBoardSave(); }
  if (B.abort) { B.abort.abort(); B.abort = null; }
  B.id = null; B.selectedId = null; B.dirty = false; B.saveError = false; B.savedAt = null;
  B.undo = []; B.redo = []; B.drag = null; B.pan = null; B.pinch = null; B.pointers = new Map();
  B.mode = 'view'; B.openInEdit = false; B.needFit = true;
}

function renderBoardScreen() {
  const b = currentBoard();
  if (!b) return;
  $('#app').innerHTML = '<section class="screen screen--canvas screen--board">' +
    '<header class="board-top">' +
      '<a href="#/boards" class="icon-btn icon-btn--plain" aria-label="กลับรายการบอร์ด"><svg class="icon" aria-hidden="true"><use href="#i-back"/></svg></a>' +
      '<div class="board-top__meta"><h1 class="board-title" id="boardTitle">' + esc(b.title) + '</h1>' +
        '<div id="saveBadge" class="save-badge" role="status" aria-live="polite"></div></div>' +
      '<button type="button" class="icon-btn icon-btn--plain" data-action="board-menu" aria-label="ตัวเลือกบอร์ด"><svg class="icon" aria-hidden="true"><use href="#i-more"/></svg></button>' +
    '</header>' +
    '<div class="board-stage" id="boardStage" role="application" aria-label="พื้นที่บอร์ดความทรงจำ เลื่อนและซูมได้">' +
      '<div class="board-world" id="boardWorld"></div>' +
      '<div class="board-floating-top"><span class="mode-pill" id="boardModePill"></span><span class="mode-pill" id="boardVisPill"></span>' +
        '<span class="mode-pill mode-pill--offline" id="boardOfflinePill" hidden>ออฟไลน์ (จำลอง)</span></div>' +
      '<div class="board-zoom">' +
        '<button type="button" class="icon-btn" data-action="board-zoom-in" aria-label="ซูมเข้า"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></button>' +
        '<button type="button" class="icon-btn" data-action="board-zoom-out" aria-label="ซูมออก"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg></button>' +
        '<button type="button" class="icon-btn" data-action="board-fit" aria-label="แสดงทั้งหมด"><svg class="icon" aria-hidden="true"><use href="#i-fit"/></svg></button>' +
      '</div>' +
      '<div class="board-ctx" id="boardCtx" hidden></div>' +
    '</div>' +
    '<div class="board-toolbar" id="boardToolbar"></div>' +
  '</section>';
  renderBoardObjects();
  bindBoardStage();
  if (state.board.needFit) { state.board.needFit = false; fitBoard(false); }
  else applyBoardTransform(false);
}

function applyBoardTransform(animate) {
  const world = $('#boardWorld');
  if (!world) return;
  const v = state.board.view;
  world.style.transition = animate && !redMot() ? 'transform .26s ease' : 'none';
  world.style.transform = 'translate(' + v.tx.toFixed(2) + 'px,' + v.ty.toFixed(2) + 'px) scale(' + v.scale.toFixed(4) + ')';
}

/* ---------- object rendering ---------- */
function objAriaLabel(o) {
  if (o.type === 'photo') return 'ภาพ: ' + ((o.payload && o.payload.caption) || 'ไม่ระบุคำบรรยาย');
  if (o.type === 'sticky') return 'โน้ต: ' + ((o.payload && o.payload.text) || '');
  if (o.type === 'member') { const m = findMember(o.memberId); return 'การ์ดสมาชิก: ' + (m ? m.nickname : 'ไม่ทราบ'); }
  if (o.type === 'shape') return 'รูปทรง: ' + ((o.payload && o.payload.shape) || '');
  if (o.type === 'line') return 'เส้นตกแต่ง';
  return 'ข้อความ: ' + ((o.payload && o.payload.text) || '');
}
function objectHtml(o, B) {
  const selected = B.mode === 'edit' && B.selectedId === o.id;
  let inner = '';
  const p = o.payload || {};
  if (o.type === 'photo') {
    inner = '<figure class="obj-photo"><img src="' + scenic(p.palette, p.motif) + '" alt="' + esc(p.caption || 'ภาพประกอบ') + '" draggable="false">' +
      (p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : '') + '</figure>';
  } else if (o.type === 'sticky') {
    inner = '<div class="obj-sticky" style="--note:' + esc(p.color || '#f4dd7c') + '"><p>' + esc(p.text || '').replace(/\n/g, '<br>') + '</p></div>';
  } else if (o.type === 'member') {
    const m = findMember(o.memberId);
    if (m) {
      inner = '<div class="obj-member"><img src="' + portraitOf(m) + '" alt="" draggable="false"><strong>' + esc(m.nickname) + '</strong><span>' + esc(m.alias || '— ไม่มีฉายา —') + '</span><em>การ์ดสมาชิก</em></div>' +
        (B.mode === 'view' ? '<a class="obj-link" href="#/members/' + m.id + '" aria-label="เปิดหนังสือชีวิตของ ' + esc(m.nickname) + '"></a>' : '');
    } else {
      inner = '<div class="obj-sticky" style="--note:#e7dcc7"><p>ไม่พบสมาชิก</p></div>';
    }
  } else if (o.type === 'shape') {
    const shape = p.shape || 'rect';
    inner = '<div class="obj-shape obj-shape--' + shape + '" style="--shape:' + esc(p.color || '#d9b98c') + '"></div>';
  } else if (o.type === 'line') {
    inner = '<div class="obj-line" style="--line-color:' + esc(p.color || '#80443c') + '"></div>';
  } else if (o.type === 'text') {
    inner = '<p class="obj-text">' + esc(p.text || '').replace(/\n/g, '<br>') + '</p>';
  }
  const cls = 'bobj bobj--' + o.type + (selected ? ' is-selected' : '') + (o.locked ? ' is-locked' : '');
  const attrs = B.mode === 'edit'
    ? ' role="button" tabindex="0" aria-label="' + esc(objAriaLabel(o)) + (o.locked ? ' (ล็อกอยู่)' : '') + '" aria-pressed="' + selected + '"'
    : '';
  const style = 'left:' + o.x + 'px;top:' + o.y + 'px;width:' + o.w + 'px;height:' + o.h + 'px;transform:rotate(' + (o.rotation || 0) + 'deg);z-index:' + (o.zIndex || 1);
  return '<div class="' + cls + '" data-obj-id="' + o.id + '" style="' + style + '"' + attrs + '>' + inner +
    (selected && !o.locked ? '<span class="bobj__handle" data-handle="resize" aria-hidden="true"></span>' : '') +
    (o.locked ? '<span class="bobj__lock" aria-hidden="true"><svg class="icon"><use href="#i-lock"/></svg></span>' : '') + '</div>';
}

function renderBoardObjects() {
  const b = currentBoard();
  const world = $('#boardWorld');
  if (!b || !world) return;
  const B = state.board;
  const objs = b.objects.slice().sort((a, c) => (a.zIndex || 0) - (c.zIndex || 0));
  world.innerHTML = objs.map((o) => objectHtml(o, B)).join('');
  applyBoardTransform(false);
  renderBoardToolbar();
  renderBoardCtx();
  updateBoardPills();
  updateSaveBadge();
}

function ctxBtn(action, icon, label, disabled) {
  return '<button type="button" class="ctx-btn" data-action="' + action + '"' + (disabled ? ' disabled' : '') + '>' +
    '<svg class="icon" aria-hidden="true"><use href="#' + icon + '"/></svg>' + label + '</button>';
}
function renderBoardCtx() {
  const host = $('#boardCtx');
  if (!host) return;
  const b = currentBoard();
  const B = state.board;
  if (!b || B.mode !== 'edit' || !B.selectedId) { host.hidden = true; host.innerHTML = ''; return; }
  const o = b.objects.find((x) => x.id === B.selectedId);
  if (!o) { host.hidden = true; host.innerHTML = ''; return; }
  host.hidden = false;
  const locked = !!o.locked;
  let html = '';
  if (!locked && (o.type === 'sticky' || o.type === 'text')) html += ctxBtn('board-edit-text', 'i-edit', 'แก้ข้อความ');
  if (!locked && o.type === 'member') { const m = findMember(o.memberId); if (m) html += '<a class="ctx-btn" href="#/members/' + m.id + '" style="text-decoration:none" aria-label="เปิดหนังสือชีวิตของ ' + esc(m.nickname) + '"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>เปิดหนังสือ</a>'; }
  html += ctxBtn('board-rotate-left', 'i-rotl', 'หมุนซ้าย', locked) +
    ctxBtn('board-rotate-right', 'i-rotr', 'หมุนขวา', locked) +
    ctxBtn('board-scale-down', 'i-minus', 'ย่อ', locked) +
    ctxBtn('board-scale-up', 'i-plus', 'ขยาย', locked) +
    ctxBtn('board-back', 'i-down', 'ลง layer', locked) +
    ctxBtn('board-forward', 'i-up', 'ขึ้น layer', locked) +
    '<button type="button" class="ctx-btn" data-action="board-lock"><svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg>' + (locked ? 'ปลดล็อก' : 'ล็อก') + '</button>' +
    '<button type="button" class="ctx-btn ctx-btn--danger" data-action="board-delete"' + (locked ? ' disabled' : '') + '><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>ลบ</button>' +
    '<button type="button" class="ctx-btn" data-action="board-deselect"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>ปิด</button>';
  host.innerHTML = html;
}
function renderBoardToolbar() {
  const host = $('#boardToolbar');
  const b = currentBoard();
  const B = state.board;
  if (!host || !b) return;
  const editable = canEditBoard(b);
  let html = '';
  if (B.mode === 'view') {
    if (editable) html += '<button type="button" class="tool-btn tool-btn--primary" data-action="board-mode-edit"><svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg>แก้ไขบอร์ด</button>';
    html += '<span class="toolbar-note"><svg class="icon icon--sm" aria-hidden="true"><use href="#i-board"/></svg>' + b.objects.length + ' วัตถุ · ' +
      (editable ? 'โหมดดู — แตะปุ่มเพื่อแก้ไข' : 'ดูได้อย่างเดียว (อ่านอย่างเดียว)') + '</span>';
  } else {
    html += '<button type="button" class="tool-btn" data-action="board-undo"' + (B.undo.length ? '' : ' disabled') + '><svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg>เลิกทำ</button>' +
      '<button type="button" class="tool-btn" data-action="board-redo"' + (B.redo.length ? '' : ' disabled') + '><svg class="icon" aria-hidden="true"><use href="#i-redo"/></svg>ทำซ้ำ</button>' +
      '<button type="button" class="tool-btn" data-action="board-add-photo"><svg class="icon" aria-hidden="true"><use href="#i-image"/></svg>รูปภาพ</button>' +
      '<button type="button" class="tool-btn" data-action="board-add-sticky"><svg class="icon" aria-hidden="true"><use href="#i-note"/></svg>โน้ต</button>' +
      '<button type="button" class="tool-btn" data-action="board-add-member"><svg class="icon" aria-hidden="true"><use href="#i-member"/></svg>การ์ดสมาชิก</button>' +
      '<button type="button" class="tool-btn" data-action="board-add-shape"><svg class="icon" aria-hidden="true"><use href="#i-shape"/></svg>รูปทรง</button>' +
      '<button type="button" class="tool-btn" data-action="board-add-line"><svg class="icon" aria-hidden="true"><use href="#i-line"/></svg>เส้น</button>' +
      '<span class="toolbar-spacer"></span>' +
      '<button type="button" class="tool-btn tool-btn--primary" data-action="board-mode-view"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>เสร็จสิ้น</button>';
  }
  host.innerHTML = html;
}
function updateBoardPills() {
  const b = currentBoard();
  const B = state.board;
  if (!b) return;
  const mode = $('#boardModePill');
  if (mode) { mode.textContent = B.mode === 'edit' ? 'โหมดแก้ไข' : 'โหมดดู'; mode.className = 'mode-pill' + (B.mode === 'edit' ? ' mode-pill--edit' : ''); }
  const vis = $('#boardVisPill');
  if (vis) {
    const v = b.visibility || 'family';
    vis.textContent = audienceLabel(b) + (v === 'groups' ? ' · ' + groupIdsOf(b).map(groupName).join(', ') : '');
    vis.className = 'mode-pill' + (v === 'private' ? ' mode-pill--private' : v === 'groups' ? ' mode-pill--group' : '');
  }
  const off = $('#boardOfflinePill');
  if (off) off.hidden = !state.settings.simulateOffline;
}
function saveBadgeInner() {
  const B = state.board;
  const b = currentBoard();
  if (B.saveError) {
    return '<span class="save-badge save-badge--error"><svg class="icon" aria-hidden="true"><use href="#i-warn"/></svg>บันทึกไม่สำเร็จ — ข้อมูลยังอยู่ในหน้านี้</span>' +
      '<button type="button" class="save-retry" data-action="board-retry-save">ลองอีกครั้ง</button>';
  }
  if (B.dirty) return '<span class="save-badge save-badge--saving">กำลังบันทึก…</span>';
  if (B.savedAt) return '<span class="save-badge save-badge--saved"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>บันทึกแล้ว</span>';
  return '<span class="save-badge">บันทึกอัตโนมัติ · v' + (b ? b.version : 1) + (state.settings.simulateOffline ? ' · จำลองออฟไลน์' : '') + '</span>';
}
function updateSaveBadge() {
  const el = $('#saveBadge');
  if (el) el.innerHTML = saveBadgeInner();
}

/* ---------- save / mutate ---------- */
function markBoardDirty() {
  const B = state.board;
  B.dirty = true; B.saveError = false;
  updateSaveBadge();
  clearTimeout(B.saveTimer);
  B.saveTimer = setTimeout(() => { if (state.board.dirty && currentBoard()) attemptBoardSave(); }, 800);
}
function attemptBoardSave() {
  const B = state.board;
  const b = currentBoard();
  if (!b) return false;
  if (state.settings.simulateOffline) {
    B.saveError = true; B.dirty = true;
    updateSaveBadge();
    return false;
  }
  b.version = (b.version || 1) + 1;
  b.updatedAt = enterpriseDates();
  const upd = $('#boardModePill'); // no-op reference to keep DOM simple
  B.dirty = false; B.saveError = false; B.savedAt = Date.now();
  persist();
  updateSaveBadge();
  if (upd) { /* badge already updated */ }
  return true;
}
function pushBoardUndo(snap) {
  const B = state.board;
  B.undo.push(snap);
  if (B.undo.length > 40) B.undo.shift();
  B.redo = [];
}
function boardMutate(fn, opts) {
  const B = state.board;
  const b = currentBoard();
  if (!b) return;
  if (!canEditBoard(b)) { showToast('บัญชีนี้แก้ไขบอร์ดนี้ไม่ได้'); return; }
  const snap = clone(b.objects);
  fn(b);
  /* keepUndo: ใช้ต่อจากการเพิ่มวัตถุในชุดเดียวกัน (เช่น เพิ่มโน้ตแล้วพิมพ์ข้อความต่อ) เพื่อให้ Undo ครั้งเดียวย้อนทั้งการเพิ่ม */
  if (!(opts && opts.keepUndo)) pushBoardUndo(snap);
  renderBoardObjects();
  if (!(opts && opts.noDirty)) markBoardDirty();
}
function boardUndo() {
  const B = state.board;
  const b = currentBoard();
  if (!b || !B.undo.length) return;
  B.redo.push(clone(b.objects));
  b.objects = B.undo.pop();
  B.selectedId = null;
  renderBoardObjects();
  markBoardDirty();
}
function boardRedo() {
  const B = state.board;
  const b = currentBoard();
  if (!b || !B.redo.length) return;
  B.undo.push(clone(b.objects));
  b.objects = B.redo.pop();
  B.selectedId = null;
  renderBoardObjects();
  markBoardDirty();
}

/* ---------- viewport transform ---------- */
function fitBoard(animate) {
  const b = currentBoard();
  const stage = $('#boardStage');
  if (!b || !stage) return;
  const vw = Math.max(200, stage.clientWidth), vh = Math.max(200, stage.clientHeight);
  if (!b.objects.length) { state.board.view = { scale: 0.8, tx: 24, ty: 24 }; applyBoardTransform(animate); return; }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  b.objects.forEach((o) => { minX = Math.min(minX, o.x); minY = Math.min(minY, o.y); maxX = Math.max(maxX, o.x + o.w); maxY = Math.max(maxY, o.y + o.h); });
  const pad = 40;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const bw = maxX - minX, bh = maxY - minY;
  const s = clamp(Math.min((vw - 20) / bw, (vh - 20) / bh), 0.22, 1.15);
  state.board.view = { scale: s, tx: (vw - bw * s) / 2 - minX * s, ty: (vh - bh * s) / 2 - minY * s };
  applyBoardTransform(animate);
}
function boardZoom(factor, cx, cy) {
  const stage = $('#boardStage');
  if (!stage) return;
  const v = state.board.view;
  const vw = stage.clientWidth, vh = stage.clientHeight;
  if (cx == null) { cx = vw / 2; cy = vh / 2; }
  const s2 = clamp(v.scale * factor, 0.2, 2.6);
  const wx = (cx - v.tx) / v.scale, wy = (cy - v.ty) / v.scale;
  v.tx = cx - wx * s2; v.ty = cy - wy * s2; v.scale = s2;
  applyBoardTransform(false);
}

/* ---------- stage interactions ---------- */
function bindBoardStage() {
  const stage = $('#boardStage');
  const world = $('#boardWorld');
  const B = state.board;
  if (!stage || !world) return;
  if (B.abort) B.abort.abort();
  B.abort = new AbortController();
  const sig = B.abort.signal;
  B.pointers = new Map(); B.pan = null; B.pinch = null; B.drag = null;

  stage.addEventListener('wheel', (e) => {
    if (e.target.closest('.board-zoom, .board-ctx')) return;
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    boardZoom(Math.exp(-e.deltaY * 0.0014), e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });

  /* เลือกวัตถุด้วยคีย์บอร์ด (Enter/Space) ในโหมดแก้ไข */
  world.addEventListener('keydown', (e) => {
    if (B.mode !== 'edit' || (e.key !== 'Enter' && e.key !== ' ')) return;
    const node = e.target.closest('.bobj');
    if (!node) return;
    e.preventDefault();
    B.selectedId = node.dataset.objId;
    renderBoardObjects();
    const n2 = document.querySelector('#boardWorld .bobj[data-obj-id="' + B.selectedId + '"]');
    if (n2) n2.focus({ preventScroll: true });
  });

  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('.board-zoom, .board-ctx, .obj-link')) return;
    const handle = e.target.closest('.bobj__handle');
    const node = e.target.closest('.bobj');
    if (B.mode === 'edit' && (handle || node)) {
      e.preventDefault();
      const id = node.dataset.objId;
      const b = currentBoard();
      const o = b && b.objects.find((x) => x.id === id);
      if (!o) return;
      if (!canEditBoard(b)) { showToast('บัญชีนี้แก้ไขบอร์ดนี้ไม่ได้'); return; }
      const wasSelected = B.selectedId === id;
      B.selectedId = id;
      if (!wasSelected) renderBoardObjects();
      if (o.locked) { showToast('วัตถุถูกล็อก — แตะ “ปลดล็อก” ในแถบเครื่องมือก่อน'); return; }
      const snap = clone(b.objects);
      if (handle) startBoardResize(e, o, snap); else startBoardDrag(e, o, snap);
      return;
    }
    /* พื้นที่ว่าง: ยกเลิกการเลือก (โหมดแก้ไข) แล้วเริ่ม pan / pinch */
    if (B.mode === 'edit' && B.selectedId) { B.selectedId = null; renderBoardObjects(); }
    B.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (B.pointers.size === 1) {
      B.pan = { x: e.clientX, y: e.clientY, tx: B.view.tx, ty: B.view.ty, moved: false };
      B.pinch = null;
    } else if (B.pointers.size === 2) {
      const pts = Array.from(B.pointers.values());
      const rect = stage.getBoundingClientRect();
      const mx = (pts[0].x + pts[1].x) / 2 - rect.left, my = (pts[0].y + pts[1].y) / 2 - rect.top;
      B.pinch = {
        dist: Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
        scale: B.view.scale,
        wx: (mx - B.view.tx) / B.view.scale, wy: (my - B.view.ty) / B.view.scale
      };
      B.pan = null;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!B.pointers.has(e.pointerId)) return;
    B.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (B.pinch && B.pointers.size >= 2) {
      const pts = Array.from(B.pointers.values());
      const rect = stage.getBoundingClientRect();
      const mx = (pts[0].x + pts[1].x) / 2 - rect.left, my = (pts[0].y + pts[1].y) / 2 - rect.top;
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const s2 = clamp(B.pinch.scale * (dist / B.pinch.dist), 0.2, 2.6);
      B.view.scale = s2;
      B.view.tx = mx - B.pinch.wx * s2;
      B.view.ty = my - B.pinch.wy * s2;
      applyBoardTransform(false);
    } else if (B.pan) {
      const dx = e.clientX - B.pan.x, dy = e.clientY - B.pan.y;
      if (!B.pan.moved && Math.hypot(dx, dy) > 5) { B.pan.moved = true; stage.classList.add('is-panning'); }
      if (B.pan.moved) {
        B.view.tx = B.pan.tx + dx; B.view.ty = B.pan.ty + dy;
        applyBoardTransform(false);
      }
    }
  }, { signal: sig });

  const onEnd = (e) => {
    if (!B.pointers.has(e.pointerId)) return;
    B.pointers.delete(e.pointerId);
    stage.classList.remove('is-panning');
    if (B.pointers.size < 2) B.pinch = null;
    if (B.pointers.size === 1) {
      const p = Array.from(B.pointers.values())[0];
      if (B.pan) B.pan = { x: p.x, y: p.y, tx: B.view.tx, ty: B.view.ty, moved: B.pan.moved };
    } else if (B.pointers.size === 0) {
      B.pan = null;
    }
  };
  window.addEventListener('pointerup', onEnd, { signal: sig });
  window.addEventListener('pointercancel', onEnd, { signal: sig });
}

function startBoardDrag(e, o, snap) {
  const B = state.board;
  const start = { cx: e.clientX, cy: e.clientY, x: o.x, y: o.y };
  let moved = false;
  const findNode = () => document.querySelector('#boardWorld .bobj[data-obj-id="' + o.id + '"]');
  const move = (ev) => {
    const dx = (ev.clientX - start.cx) / B.view.scale, dy = (ev.clientY - start.cy) / B.view.scale;
    if (!moved && Math.hypot(dx, dy) * B.view.scale < 3) return;
    moved = true;
    o.x = Math.round(start.x + dx); o.y = Math.round(start.y + dy);
    const n = findNode();
    if (n) { n.style.left = o.x + 'px'; n.style.top = o.y + 'px'; n.classList.add('is-moving'); }
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    const n = findNode();
    if (n) n.classList.remove('is-moving');
    if (moved) { pushBoardUndo(snap); markBoardDirty(); renderBoardToolbar(); }
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}
function startBoardResize(e, o, snap) {
  const B = state.board;
  const start = { cx: e.clientX, cy: e.clientY, w: o.w, h: o.h };
  const minW = o.type === 'line' ? 40 : 70;
  const minH = o.type === 'line' ? 8 : 56;
  let moved = false;
  const findNode = () => document.querySelector('#boardWorld .bobj[data-obj-id="' + o.id + '"]');
  const move = (ev) => {
    const dx = (ev.clientX - start.cx) / B.view.scale, dy = (ev.clientY - start.cy) / B.view.scale;
    if (!moved && Math.hypot(dx, dy) * B.view.scale < 3) return;
    moved = true;
    o.w = Math.round(clamp(start.w + dx, minW, 1600));
    o.h = Math.round(clamp(start.h + dy, minH, 1200));
    const n = findNode();
    if (n) { n.style.width = o.w + 'px'; n.style.height = o.h + 'px'; }
  };
  const up = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    if (moved) { pushBoardUndo(snap); markBoardDirty(); renderBoardToolbar(); }
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

/* ---------- adding objects ---------- */
function openPicker(title, itemsHtml, onPick) {
  openSheet({
    title: title,
    body: '<div class="pick-grid">' + itemsHtml + '</div>',
    mount: (ov) => {
      $$('.pick-item', ov).forEach((btn) => btn.addEventListener('click', () => {
        const val = btn.dataset.pick;
        closeSheet();
        onPick(val);
      }));
    }
  });
}
function addBoardObject(def) {
  const B = state.board;
  const b = currentBoard();
  const stage = $('#boardStage');
  if (!b || !stage) return null;
  if (!canEditBoard(b)) { showToast('บัญชีนี้เพิ่มวัตถุในบอร์ดนี้ไม่ได้'); return null; }
  const vw = stage.clientWidth, vh = stage.clientHeight;
  const v = B.view;
  const wx = (vw / 2 - v.tx) / v.scale, wy = (vh / 2 - v.ty) / v.scale;
  const maxZ = b.objects.reduce((m, o) => Math.max(m, o.zIndex || 0), 0);
  const obj = Object.assign(
    { id: uid('o'), x: Math.round(wx - def.w / 2), y: Math.round(wy - def.h / 2), rotation: 0, locked: false, payload: {} },
    def, { zIndex: maxZ + 1 }
  );
  B.selectedId = obj.id;
  boardMutate((bb) => { bb.objects.push(obj); });
  return obj;
}
function smallRot() { return Math.round((Math.random() * 6 - 3) * 10) / 10; }

function openBoardTextEditor(objId, opts) {
  const b = currentBoard();
  if (!b || !canEditBoard(b)) { showToast('บัญชีนี้แก้ไขบอร์ดนี้ไม่ได้'); return; }
  const o = b && b.objects.find((x) => x.id === objId);
  if (!o) return;
  if (o.locked) { showToast('วัตถุถูกล็อก — ปลดล็อกก่อนแก้ข้อความ'); return; }
  openSheet({
    title: o.type === 'sticky' ? 'แก้ข้อความโน้ต' : 'แก้ข้อความ',
    body: '<label class="sheet-label" for="objTextInput">ข้อความ</label>' +
      '<textarea id="objTextInput" class="sheet-textarea" maxlength="400">' + esc(o.payload.text || '') + '</textarea>' +
      '<p class="sheet-note">ข้อความถูกเก็บเป็นข้อความธรรมดา ระบบไม่ตีความ HTML หรือสคริปต์</p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button>' +
      '<button type="button" class="btn btn--primary" id="objTextSave">บันทึกข้อความ</button></div>',
    mount: (ov) => {
      const ta = $('#objTextInput', ov);
      $('#objTextSave', ov).addEventListener('click', () => {
        const val = ta.value.trim();
        if (!val) { ta.focus(); showToast('กรุณาพิมพ์ข้อความก่อนบันทึก'); return; }
        closeSheet();
        boardMutate((bb) => { const t = bb.objects.find((x) => x.id === objId); if (t) t.payload.text = val; }, { keepUndo: !!(opts && opts.keepUndo) });
      });
    }
  });
}

function openBoardMenu() {
  const b = currentBoard();
  if (!b) return;
  const editable = canEditBoard(b);
  const ov = findMember(b.ownerId);
  openSheet({
    title: 'ตัวเลือกบอร์ด',
    body: '<p class="sheet-note" style="margin-top:0">ผู้ชมปัจจุบัน: <strong>' + esc(audienceLabel(b)) + '</strong> · ' + esc(audienceDetail(b)) +
      ' · เจ้าของ ' + esc(ov ? ov.nickname : '—') + (editable ? '' : ' · คุณดูได้อย่างเดียว') + '</p>' +
      '<div class="menu-list">' +
      (editable ? '<button type="button" class="menu-item" data-action="board-open-audience"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>ตั้งค่าผู้ชม (ทั้งตระกูล / เฉพาะกลุ่ม / เฉพาะผู้ที่เลือก)</button>' : '') +
      (editable ? '<button type="button" class="menu-item" data-action="board-rename"><svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg>เปลี่ยนชื่อบอร์ด</button>' : '') +
      '<button type="button" class="menu-item" data-action="board-info"><svg class="icon" aria-hidden="true"><use href="#i-board"/></svg>ข้อมูลบอร์ด (v' + b.version + ' · ' + b.objects.length + ' วัตถุ)</button>' +
      (editable ? '<button type="button" class="menu-item menu-item--danger" data-action="board-delete-board"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>ลบบอร์ด (กู้คืนได้)</button>' : '') +
      '</div>'
  });
}

/* ---------- actions ---------- */
function handleBoardAction(action, el) {
  const B = state.board;
  if (action === 'create-board') { createBoard(); return true; }
  if (!action.startsWith('board-')) return false;
  const b = currentBoard();
  if (!b) return true;

  if (action === 'board-mode-edit') {
    if (!canEditBoard(b)) { showToast('บัญชีนี้แก้ไขบอร์ดนี้ไม่ได้ — ดูได้อย่างเดียว'); return true; }
    B.mode = 'edit'; B.selectedId = null; renderBoardObjects(); return true;
  }
  if (action === 'board-mode-view') { B.mode = 'view'; B.selectedId = null; renderBoardObjects(); return true; }
  if (action === 'board-zoom-in') { boardZoom(1.22); return true; }
  if (action === 'board-zoom-out') { boardZoom(0.82); return true; }
  if (action === 'board-fit') { fitBoard(true); return true; }

  if (action === 'board-undo') { boardUndo(); return true; }
  if (action === 'board-redo') { boardRedo(); return true; }

  if (action === 'board-add-photo') {
    if (!canEditBoard(b)) return true;
    openPicker('เลือกรูปจากคลังสื่อ (ตัวอย่าง)', PROTO.mediaLibrary.map((m) =>
      '<button type="button" class="pick-item" data-pick="' + m.id + '"><img src="' + scenic(m.palette, m.motif) + '" alt=""><span>' + esc(m.label) + '</span></button>').join(''),
      (id) => {
        const lib = PROTO.mediaLibrary.find((x) => x.id === id); if (!lib) return;
        addBoardObject({ type: 'photo', w: 230, h: 170, rotation: smallRot(), payload: { mediaId: lib.id, palette: lib.palette, motif: lib.motif, caption: lib.label } });
      });
    return true;
  }
  if (action === 'board-add-sticky') {
    if (!canEditBoard(b)) return true;
    const obj = addBoardObject({ type: 'sticky', w: 180, h: 150, rotation: smallRot(), payload: { color: '#f4dd7c', text: 'เขียนความทรงจำตรงนี้…' } });
    if (obj) openBoardTextEditor(obj.id, { keepUndo: true });
    return true;
  }
  if (action === 'board-add-member') {
    if (!canEditBoard(b)) return true;
    openPicker('เลือกการ์ดสมาชิก', DATA.members.map((m) =>
      '<button type="button" class="pick-item" data-pick="' + m.id + '"><img src="' + portraitOf(m) + '" alt=""><span>' + esc(m.nickname) + '</span></button>').join(''),
      (id) => { addBoardObject({ type: 'member', w: 150, h: 196, rotation: smallRot(), memberId: id, payload: {} }); });
    return true;
  }
  if (action === 'board-add-shape') {
    if (!canEditBoard(b)) return true;
    const items = [
      { v: 'circle', color: '#d9b98c', label: 'วงกลม', style: 'border-radius:50%;background:#d9b98c' },
      { v: 'rect', color: '#c7d3bb', label: 'สี่เหลี่ยม', style: 'border-radius:12px;background:#c7d3bb' },
      { v: 'tape', color: '#c9a45c', label: 'เทปวาชิ', style: 'border-radius:3px;height:34px;margin:14px 0;background:repeating-linear-gradient(45deg, rgba(255,255,255,.3) 0 8px, transparent 8px 16px), #c9a45c' }
    ];
    openPicker('เลือกรูปทรง', items.map((it) =>
      '<button type="button" class="pick-item" data-pick="' + it.v + '"><span class="swatch" style="' + it.style + '"></span><span>' + it.label + '</span></button>').join(''),
      (v) => {
        const it = items.find((x) => x.v === v); if (!it) return;
        if (v === 'circle') addBoardObject({ type: 'shape', w: 110, h: 110, rotation: 0, payload: { shape: 'circle', color: it.color } });
        else if (v === 'rect') addBoardObject({ type: 'shape', w: 170, h: 110, rotation: smallRot(), payload: { shape: 'rect', color: it.color } });
        else addBoardObject({ type: 'shape', w: 150, h: 32, rotation: -6, payload: { shape: 'tape', color: it.color } });
      });
    return true;
  }
  if (action === 'board-add-line') {
    if (!canEditBoard(b)) return true;
    addBoardObject({ type: 'line', w: 200, h: 16, rotation: smallRot(), payload: { color: '#80443c' } });
    return true;
  }

  if (action === 'board-deselect') { B.selectedId = null; renderBoardObjects(); return true; }
  if (action === 'board-edit-text') { if (B.selectedId) openBoardTextEditor(B.selectedId); return true; }

  if (action === 'board-rotate-left' || action === 'board-rotate-right' || action === 'board-scale-down' || action === 'board-scale-up') {
    if (!canEditBoard(b)) return true;
    boardMutate((bb) => {
      const o = bb.objects.find((x) => x.id === B.selectedId);
      if (!o || o.locked) return;
      if (action === 'board-rotate-left') o.rotation = (o.rotation || 0) - 15;
      else if (action === 'board-rotate-right') o.rotation = (o.rotation || 0) + 15;
      else if (action === 'board-scale-down') { o.w = Math.round(clamp(o.w * 0.9, 50, 1600)); o.h = Math.round(clamp(o.h * 0.9, 20, 1200)); }
      else { o.w = Math.round(clamp(o.w * 1.1, 50, 1600)); o.h = Math.round(clamp(o.h * 1.1, 20, 1200)); }
    });
    return true;
  }
  if (action === 'board-back' || action === 'board-forward') {
    if (!canEditBoard(b)) return true;
    const o = b.objects.find((x) => x.id === B.selectedId);
    if (!o) return true;
    if (o.locked) { showToast('วัตถุถูกล็อก — ปลดล็อกก่อนจัดลำดับ layer'); return true; }
    const dir = action === 'board-forward' ? 1 : -1;
    const sorted = b.objects.slice().sort((a, c) => (a.zIndex || 0) - (c.zIndex || 0));
    const i = sorted.findIndex((x) => x.id === o.id);
    const j = i + dir;
    if (j < 0 || j >= sorted.length) { showToast(dir > 0 ? 'วัตถุนี้อยู่ชั้นบนสุดแล้ว' : 'วัตถุนี้อยู่ชั้นล่างสุดแล้ว'); return true; }
    const snap = clone(b.objects);
    const tmp = sorted[i]; sorted[i] = sorted[j]; sorted[j] = tmp;
    sorted.forEach((x, k) => { x.zIndex = k + 1; });
    b.objects = sorted;
    pushBoardUndo(snap);
    renderBoardObjects();
    markBoardDirty();
    return true;
  }
  if (action === 'board-lock') {
    if (!canEditBoard(b)) return true;
    const targetId = B.selectedId;
    boardMutate((bb) => { const o = bb.objects.find((x) => x.id === targetId); if (o) o.locked = !o.locked; });
    const after = currentBoard().objects.find((x) => x.id === targetId);
    if (after) showToast(after.locked ? 'ล็อกวัตถุแล้ว — ปลดล็อกก่อนย้ายหรือลบ' : 'ปลดล็อกวัตถุแล้ว');
    return true;
  }
  if (action === 'board-delete') {
    if (!canEditBoard(b)) return true;
    const o = b.objects.find((x) => x.id === B.selectedId);
    if (!o) return true;
    if (o.locked) { showToast('วัตถุถูกล็อก — ปลดล็อกก่อนลบ'); return true; }
    const targetId = o.id;
    openConfirm({
      title: 'ลบวัตถุออกจากบอร์ด?', message: 'วัตถุจะถูกซ่อนจากบอร์ดนี้ (soft delete) แต่ไฟล์/media ต้นฉบับยังอยู่ และสามารถกด “เลิกทำ” ได้',
      confirmLabel: 'ลบวัตถุ', danger: true,
      onConfirm: () => {
        if (!currentBoard()) return;
        B.selectedId = null;
        boardMutate((bb) => { bb.objects = bb.objects.filter((x) => x.id !== targetId); });
        showToast('ลบวัตถุออกจากบอร์ดแล้ว (ไฟล์ต้นฉบับยังอยู่)', { actionLabel: 'เลิกทำ', onAction: () => { if (state.board.id && currentBoard()) boardUndo(); } });
      }
    });
    return true;
  }

  if (action === 'board-retry-save') {
    if (attemptBoardSave()) showToast('บันทึกแล้ว');
    else showToast('ยังเชื่อมต่อไม่ได้ — การเปลี่ยนแปลงยังอยู่ในหน้านี้ ลองใหม่อีกครั้ง');
    return true;
  }
  if (action === 'board-menu') { openBoardMenu(); return true; }
  if (action === 'board-rename') {
    if (!canEditBoard(b)) { closeSheet(); return true; }
    openSheet({
      title: 'เปลี่ยนชื่อบอร์ด',
      body: '<label class="sheet-label" for="boardTitleInput">ชื่อบอร์ด</label>' +
        '<input id="boardTitleInput" class="sheet-input" maxlength="60" value="' + esc(b.title) + '">' +
        '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button>' +
        '<button type="button" class="btn btn--primary" id="boardTitleSave">บันทึกชื่อ</button></div>',
      mount: (ov) => {
        const inp = $('#boardTitleInput', ov);
        $('#boardTitleSave', ov).addEventListener('click', () => {
          const val = inp.value.trim();
          if (!val) { inp.focus(); return; }
          b.title = val; persist();
          const t = $('#boardTitle'); if (t) t.textContent = val;
          closeSheet(); showToast('เปลี่ยนชื่อบอร์ดแล้ว');
        });
      }
    });
    return true;
  }
  if (action === 'board-open-audience' || action === 'board-toggle-vis') {
    if (!canEditBoard(b)) { closeSheet(); return true; }
    closeSheet();
    openAudienceSheet('board', b.id);
    return true;
  }
  if (action === 'board-info') {
    closeSheet();
    showToast('บอร์ด v' + b.version + ' · ' + b.objects.length + ' วัตถุ · เจ้าของ ' + ((findMember(b.ownerId) || {}).nickname || '—') + ' · บันทึกอัตโนมัติในเบราว์เซอร์');
    return true;
  }
  if (action === 'board-delete-board') {
    if (!canEditBoard(b)) { closeSheet(); return true; }
    const bb = b;
    openConfirm({
      title: 'ลบบอร์ดนี้?', message: 'บอร์ด “' + bb.title + '” จะถูกซ่อนจากรายการ (soft delete) และกู้คืนได้ทันทีจากข้อความแจ้งเตือน ไฟล์สื่อต้นฉบับไม่ถูกลบ',
      confirmLabel: 'ลบบอร์ด', danger: true,
      onConfirm: () => {
        bb.deletedAt = true;
        addAudit('board.delete', bb.id, 'ลบบอร์ด “' + bb.title + '” (soft delete · กู้คืนได้)');
        persist();
        location.hash = '#/boards';
        showToast('ลบบอร์ด “' + bb.title + '” แล้ว', {
          actionLabel: 'เลิกทำ',
          onAction: () => {
            delete bb.deletedAt;
            addAudit('board.restore', bb.id, 'กู้คืนบอร์ด “' + bb.title + '”');
            persist();
            if (state.route.name === 'boards') renderBoards();
            showToast('กู้คืนบอร์ดแล้ว');
          }
        });
      }
    });
    return true;
  }
  return true;
}
