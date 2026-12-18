/* Our Roots prototype — Family Tree (portrait cards on an infinite canvas) */
'use strict';

const CARD_W = 132;
const CARD_H = 176;

function treeCardHtml(m) {
  const T = state.tree;
  const active = T.selectedId === m.id;
  const pip = TH_NUMS[m.generation] || String(m.generation);
  const died = m.lifeStatus === 'deceased' || !!m.deathYear;
  const years = m.birthYear ? (m.birthYear + (died && m.deathYear ? '–' + m.deathYear : '')) : '—';
  const aria = m.nickname + (m.alias ? ' ' + m.alias : '') + ' ' + lifeYears(m) + ' แตะเพื่อเปิดหนังสือชีวิต';
  return '<button type="button" class="tcard' + (active ? ' is-active' : '') + '" data-action="open-member" data-id="' + m.id + '"' +
    ' style="left:' + m.x + 'px;top:' + m.y + 'px" aria-label="' + esc(aria) + '" aria-pressed="' + active + '">' +
    '<span class="tcard__portrait"><img src="' + portraitOf(m) + '" alt="" draggable="false" loading="lazy">' +
    '<span class="tcard__pip" aria-hidden="true">' + pip + '</span></span>' +
    '<span class="tcard__body"><span class="tcard__nick">' + esc(m.nickname) + '</span>' +
    '<span class="tcard__years">' + (died ? '<span class="mem" aria-hidden="true">✦</span>' : '') + years + '</span></span></button>';
}

function treeLegendHtml() {
  return '<div class="tree-legend" aria-label="คำอธิบายสัญลักษณ์">' +
    '<span class="legend-item"><span class="legend-swatch legend-swatch--partner"></span>คู่สมรส</span>' +
    '<span class="legend-item"><span class="legend-swatch legend-swatch--parent"></span>พ่อแม่–บุตร</span>' +
    '<span class="legend-item"><span class="legend-pip" aria-hidden="true">๒</span>รุ่นที่</span></div>';
}

function treeControlsHtml() {
  return '<div class="tree-controls">' +
    '<button type="button" class="icon-btn" data-action="tree-zoom-in" aria-label="ซูมเข้า"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></button>' +
    '<button type="button" class="icon-btn" data-action="tree-zoom-out" aria-label="ซูมออก"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg></button>' +
    '<button type="button" class="icon-btn" data-action="tree-fit" aria-label="แสดงสมาชิกทั้งหมด"><svg class="icon" aria-hidden="true"><use href="#i-fit"/></svg></button>' +
    '<button type="button" class="icon-btn" data-action="tree-center" aria-label="จัดการ์ดที่เลือกให้อยู่กึ่งกลาง"><svg class="icon" aria-hidden="true"><use href="#i-member"/></svg></button>' +
    '<span class="tree-zoom-label" id="treeZoomLabel" aria-hidden="true">100%</span></div>';
}

function treeListHtml() {
  let html = '';
  [1, 2, 3, 4].forEach((gen) => {
    const ms = DATA.members.filter((m) => m.generation === gen);
    if (!ms.length) return;
    html += '<div class="gen-block"><div class="gen-block__title">รุ่นที่ ' + gen + ' · ' + TH_NUMS[gen] + '</div>' +
      ms.map((m) => {
        const search = (m.alias + ' ' + m.nickname + ' ' + (m.occupation || '')).toLowerCase();
        return '<button type="button" class="member-row" data-action="open-member" data-id="' + m.id + '" data-search="' + esc(search) + '">' +
          '<img src="' + portraitOf(m) + '" alt=""><span class="member-row__info"><strong>' + esc(m.nickname) + '</strong>' +
          '<span>' + esc(m.alias || '— ไม่มีฉายา —') + '</span><em>' + esc(lifeYears(m)) + (m.occupation ? ' · ' + esc(m.occupation) : '') + '</em></span>' +
          '<svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></button>';
      }).join('') + '</div>';
  });
  html += '<p class="empty-line" id="treeListEmpty" hidden>ไม่พบสมาชิกที่ตรงกับคำค้นหา</p>';
  return html;
}

function renderTree() {
  if (!isFamilyMember()) { renderNotFound('ผังตระกูลและหนังสือชีวิตเห็นได้เฉพาะสมาชิกของตระกูลนี้'); return; }
  const T = state.tree;
  const canLayout = canEditFamilyStructure();
  let html = '<section class="screen screen--canvas screen--tree">' +
    '<header class="tree-top"><div class="tree-top__title"><h1>ผัง' + esc(PROTO.FAMILY.name) + '</h1>' +
    '<p>' + DATA.members.length + ' สมาชิก · 4 รุ่น' + (T.editLayout && canLayout ? ' · โหมดจัดตำแหน่ง' : '') + '</p></div>' +
    (canLayout ? '' : '<span class="pill pill--role"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>อ่านอย่างเดียว</span>') +
    (!T.listView && canLayout ? '<button type="button" class="chip-btn ' + (T.editLayout ? 'is-on' : '') + '" data-action="tree-edit-toggle" aria-pressed="' + T.editLayout + '">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-' + (T.editLayout ? 'check' : 'edit') + '"/></svg>' + (T.editLayout ? 'เสร็จสิ้น' : 'จัดตำแหน่ง') + '</button>' : '') +
    '</header>' +
    '<div class="tree-tools">' +
      '<div class="search-wrap"><div class="search-box"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg>' +
      '<input id="treeSearch" type="text" role="searchbox" placeholder="ค้นหาชื่อหรือชื่อเล่น..." aria-label="ค้นหาสมาชิกในผัง" value="' + esc(T.query) + '" autocomplete="off" enterkeyhint="search">' +
      '<button type="button" class="search-clear" data-action="tree-clear-search" aria-label="ล้างคำค้นหา"' + (T.query ? '' : ' hidden') + '><svg class="icon icon--sm" aria-hidden="true"><use href="#i-x"/></svg></button></div>' +
      '<div class="search-results" id="treeResults" hidden></div></div>' +
      '<div class="seg" role="group" aria-label="มุมมองผัง">' +
        '<button type="button" data-action="tree-set-view" data-view="cards" class="' + (!T.listView ? 'is-on' : '') + '" aria-pressed="' + (!T.listView) + '"><svg class="icon" aria-hidden="true"><use href="#i-board"/></svg>การ์ด</button>' +
        '<button type="button" data-action="tree-set-view" data-view="list" class="' + (T.listView ? 'is-on' : '') + '" aria-pressed="' + T.listView + '"><svg class="icon" aria-hidden="true"><use href="#i-member"/></svg>รายชื่อ</button>' +
      '</div>' +
    '</div>';
  if (!T.listView && T.editLayout && canEditFamilyStructure()) {
    html += '<div class="tree-editbar"><p>ลากการ์ดเพื่อย้ายตำแหน่งได้อย่างอิสระ ระบบบันทึกตำแหน่งแยกจากความสัมพันธ์ให้อัตโนมัติ</p>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-action="tree-reset-layout"><svg class="icon" aria-hidden="true"><use href="#i-undo"/></svg>รีเซ็ตตำแหน่งผัง</button></div>';
  }
  if (T.listView) {
    html += '<div class="tree-list" id="treeList">' + treeListHtml() + '</div>';
  } else {
    html += '<div class="tree-viewport" id="treeViewport" role="application" aria-label="ผังตระกูลแบบการ์ด เลื่อนและซูมได้">' +
      '<div class="tree-world" id="treeWorld"><svg class="tree-edges" id="treeEdges" aria-hidden="true"></svg>' +
      DATA.members.map(treeCardHtml).join('') + '</div>' +
      '<div class="tree-hint" id="treeHint">ลากเพื่อเลื่อน · แตะการ์ดเพื่อเปิดหนังสือชีวิต · ใช้ปุ่ม + − หรือ Fit เพื่อซูม</div>' +
      treeLegendHtml() + treeControlsHtml() + '</div>';
  }
  html += '</section>';
  $('#app').innerHTML = html;
  setupTreeSearch();
  if (T.listView) { applyTreeListFilter(); }
  else { mountTree(); }
}

function setupTreeSearch() {
  const T = state.tree;
  const input = $('#treeSearch');
  if (!input) return;
  input.addEventListener('input', () => {
    T.query = input.value;
    T.resultsOpen = true;
    updateTreeClearBtn();
    renderTreeResults();
    if (T.listView) applyTreeListFilter();
  });
  input.addEventListener('focus', () => {
    if (T.query.trim()) { T.resultsOpen = true; renderTreeResults(); }
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { T.resultsOpen = false; renderTreeResults(); }
    if (e.key === 'Enter') {
      const first = $('#treeResults .search-result');
      if (first) first.click();
    }
  });
}
function updateTreeClearBtn() {
  const b = $('[data-action="tree-clear-search"]');
  if (b) b.hidden = !state.tree.query;
}
function renderTreeResults() {
  const T = state.tree;
  const box = $('#treeResults');
  if (!box) return;
  const q = T.query.trim().toLowerCase();
  if (!q || !T.resultsOpen) { box.hidden = true; box.innerHTML = ''; return; }
  const matches = DATA.members.filter((m) => (m.alias + ' ' + m.nickname + ' ' + (m.occupation || '')).toLowerCase().includes(q));
  box.hidden = false;
  box.innerHTML = '<div class="search-results__hint">' + (matches.length ? 'แตะเพื่อโฟกัสการ์ดในผัง' : 'ไม่พบสมาชิกที่ค้นหา') + '</div>' +
    matches.slice(0, 8).map((m) => '<button type="button" class="search-result" data-action="tree-focus" data-id="' + m.id + '">' +
      '<img src="' + portraitOf(m) + '" alt=""><span><strong>' + esc(m.nickname) + '</strong><small>' + esc(m.alias || '—') + ' · รุ่นที่ ' + m.generation + '</small></span></button>').join('');
}
function applyTreeListFilter() {
  const q = state.tree.query.trim().toLowerCase();
  let visible = 0;
  $$('.gen-block').forEach((block) => {
    let any = false;
    $$('.member-row', block).forEach((row) => {
      const match = !q || (row.dataset.search || '').includes(q);
      row.hidden = !match;
      if (match) { any = true; visible++; }
    });
    block.hidden = !any;
  });
  const empty = $('#treeListEmpty');
  if (empty) empty.hidden = visible > 0;
}

/* ---------- canvas transforms ---------- */
function applyTreeTransform(animate) {
  const T = state.tree;
  const world = $('#treeWorld');
  if (!world) return;
  world.style.transition = animate && !redMot() ? 'transform .28s ease' : 'none';
  world.style.transform = 'translate(' + T.view.tx.toFixed(2) + 'px,' + T.view.ty.toFixed(2) + 'px) scale(' + T.view.scale.toFixed(4) + ')';
  const zl = $('#treeZoomLabel');
  if (zl) zl.textContent = Math.round(T.view.scale * 100) + '%';
}
function treeBounds() {
  const ms = DATA.members;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  ms.forEach((m) => {
    minX = Math.min(minX, m.x); minY = Math.min(minY, m.y);
    maxX = Math.max(maxX, m.x + CARD_W); maxY = Math.max(maxY, m.y + CARD_H);
  });
  return { minX, minY, maxX, maxY };
}
function fitTree(animate) {
  const T = state.tree;
  const vp = $('#treeViewport');
  if (!vp) return;
  const pad = 28;
  const b = treeBounds();
  const minX = b.minX - pad, minY = b.minY - pad, maxX = b.maxX + pad, maxY = b.maxY + pad;
  const vw = Math.max(200, vp.clientWidth), vh = Math.max(200, vp.clientHeight);
  const bw = maxX - minX, bh = maxY - minY;
  /* เว้นที่ด้านบนให้คำแนะนำ และด้านล่างให้คำอธิบายสัญลักษณ์/ปุ่มซูม ไม่ให้ทับการ์ด
     จอแคบ: ปุ่มซูมเป็นแถวล่างและคำอธิบายอยู่เหนือปุ่ม รวมแล้วสูงราว 124px */
  const narrow = vw < 760;
  const topPad = 58, bottomPad = narrow ? 124 : 64;
  const sideInset = narrow ? 14 : 24;
  const availW = vw - sideInset * 2, availH = Math.max(140, vh - topPad - bottomPad);
  const s = clamp(Math.min(availW / bw, availH / bh), 0.12, 1.05);
  T.view.scale = s;
  T.view.tx = sideInset + (availW - bw * s) / 2 - minX * s;
  T.view.ty = topPad + (availH - bh * s) / 2 - minY * s;
  T.initialized = true;
  applyTreeTransform(animate);
}
function centerTreeMember(id, opts) {
  const T = state.tree;
  const vp = $('#treeViewport');
  const m = findMember(id);
  if (!vp || !m) return;
  const vw = vp.clientWidth, vh = vp.clientHeight;
  const zoom = !opts || opts.zoom !== false;
  const targetScale = zoom ? clamp(Math.max(T.view.scale, vw < 640 ? 0.72 : 0.86), 0.14, 2.2) : T.view.scale;
  T.view.scale = targetScale;
  T.view.tx = vw / 2 - (m.x + CARD_W / 2) * targetScale;
  T.view.ty = vh / 2 - (m.y + CARD_H / 2) * targetScale;
  T.initialized = true;
  applyTreeTransform(true);
  scheduleTreePersist();
}
function zoomTree(factor, cx, cy) {
  const T = state.tree;
  const vp = $('#treeViewport');
  if (!vp) return;
  const vw = vp.clientWidth, vh = vp.clientHeight;
  if (cx == null) { cx = vw / 2; cy = vh / 2; }
  const s2 = clamp(T.view.scale * factor, 0.14, 2.4);
  const wx = (cx - T.view.tx) / T.view.scale;
  const wy = (cy - T.view.ty) / T.view.scale;
  T.view.tx = cx - wx * s2;
  T.view.ty = cy - wy * s2;
  T.view.scale = s2;
  T.initialized = true;
  applyTreeTransform(false);
}
function scheduleTreePersist() {
  clearTimeout(state.tree._persistTimer);
  state.tree._persistTimer = setTimeout(() => { if (state.route.name === 'tree') persist(); }, 350);
}
function focusTreeMember(id) {
  const T = state.tree;
  const m = findMember(id);
  if (!m) return;
  T.selectedId = id;
  $$('.tcard').forEach((c) => {
    const on = c.dataset.id === id;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-pressed', String(on));
  });
  T.resultsOpen = false;
  renderTreeResults();
  centerTreeMember(id, { zoom: true });
}

/* ---------- edges ---------- */
function drawTreeEdges() {
  const svg = $('#treeEdges');
  if (!svg) return;
  const byId = {};
  DATA.members.forEach((m) => { byId[m.id] = m; });
  let out = '';
  const partnerMid = {};

  DATA.relationships.filter((r) => r.type === 'partner').forEach((r) => {
    const a = byId[r.from], b = byId[r.to];
    if (!a || !b) return;
    const l = a.x <= b.x ? a : b;
    const rr = a.x <= b.x ? b : a;
    const x1 = l.x + CARD_W, x2 = rr.x;
    if (x2 <= x1) return;
    const y = Math.min(l.y, rr.y) + CARD_H * 0.58;
    out += '<path class="edge-partner" d="M' + x1 + ' ' + (y - 3) + ' H' + x2 + '"/>';
    out += '<path class="edge-partner" d="M' + x1 + ' ' + (y + 3) + ' H' + x2 + '"/>';
    const mx = (x1 + x2) / 2;
    out += '<path class="edge-knot" d="M' + mx + ' ' + (y - 6.5) + ' l6.5 6.5 l-6.5 6.5 l-6.5 -6.5 z"/>';
    partnerMid[[r.from, r.to].sort().join('|')] = { x: mx, y };
  });

  const childParents = {};
  DATA.relationships.filter((r) => r.type === 'parent').forEach((r) => {
    if (!byId[r.from] || !byId[r.to]) return;
    (childParents[r.to] = childParents[r.to] || []).push(r.from);
  });
  const groups = {};
  Object.keys(childParents).forEach((childId) => {
    const child = byId[childId];
    const pids = childParents[childId].filter((id) => byId[id]);
    if (!child || !pids.length) return;
    let anchor = null;
    if (pids.length >= 2) anchor = partnerMid[pids.slice(0, 2).sort().join('|')] || null;
    if (!anchor) { const p = byId[pids[0]]; anchor = { x: p.x + CARD_W / 2, y: p.y + CARD_H }; }
    const key = pids.slice().sort().join('|') + '@' + Math.round(anchor.x) + ',' + Math.round(anchor.y);
    if (!groups[key]) groups[key] = { anchor: anchor, children: [] };
    groups[key].children.push(child);
  });
  Object.keys(groups).forEach((key) => {
    const g = groups[key];
    const anchor = g.anchor;
    const minChildY = Math.min.apply(null, g.children.map((c) => c.y));
    const busY = minChildY - 72;
    const cxs = g.children.map((c) => c.x + CARD_W / 2);
    const minCx = Math.min.apply(null, cxs), maxCx = Math.max.apply(null, cxs);
    if (busY > anchor.y) out += '<path class="edge-parent" d="M' + anchor.x + ' ' + anchor.y + ' V' + busY + '"/>';
    if (maxCx - minCx > 0.5) out += '<path class="edge-parent" d="M' + minCx + ' ' + busY + ' H' + maxCx + '"/>';
    g.children.forEach((c) => { out += '<path class="edge-parent" d="M' + (c.x + CARD_W / 2) + ' ' + busY + ' V' + c.y + '"/>'; });
  });
  svg.innerHTML = out;
}

/* ---------- pointer interactions ---------- */
function mountTree() {
  const T = state.tree;
  const vp = $('#treeViewport');
  if (!vp) return;
  drawTreeEdges();
  if (!T.initialized) { fitTree(false); persist(); }
  else applyTreeTransform(false);
  bindTreePointer(vp);
  clearTimeout(mountTree._hintTimer);
  mountTree._hintTimer = setTimeout(() => { const h = $('#treeHint'); if (h) h.classList.add('is-hidden'); }, 6000);
}

function bindTreePointer(vp) {
  const T = state.tree;
  T.pointers = new Map(); T.pan = null; T.pinch = null; T.dragCard = null;
  if (T.abort) T.abort.abort();
  T.abort = new AbortController();
  const sig = T.abort.signal;

  vp.addEventListener('wheel', (e) => {
    if (e.target.closest('.tree-controls, .tree-legend')) return;
    e.preventDefault();
    const rect = vp.getBoundingClientRect();
    zoomTree(Math.exp(-e.deltaY * 0.0014), e.clientX - rect.left, e.clientY - rect.top);
    scheduleTreePersist();
  }, { passive: false });

  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tree-controls, .tree-legend')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    T.dragMoved = false;
    const card = e.target.closest('.tcard');
    if (T.editLayout && canEditFamilyStructure() && card) {
      const m = findMember(card.dataset.id);
      if (!m) return;
      e.preventDefault();
      T.dragCard = { id: m.id, startX: m.x, startY: m.y, cx: e.clientX, cy: e.clientY, pointerId: e.pointerId, moved: false };
      return;
    }
    T.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (T.pointers.size === 1) {
      T.pan = { x: e.clientX, y: e.clientY, tx: T.view.tx, ty: T.view.ty, moved: false };
      T.pinch = null;
    } else if (T.pointers.size === 2) {
      const pts = Array.from(T.pointers.values());
      const rect = vp.getBoundingClientRect();
      const mx = (pts[0].x + pts[1].x) / 2 - rect.left, my = (pts[0].y + pts[1].y) / 2 - rect.top;
      T.pinch = {
        dist: Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
        scale: T.view.scale,
        wx: (mx - T.view.tx) / T.view.scale, wy: (my - T.view.ty) / T.view.scale
      };
      T.pan = null;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (T.dragCard && T.dragCard.pointerId === e.pointerId) {
      const d = T.dragCard;
      const dx = (e.clientX - d.cx) / T.view.scale, dy = (e.clientY - d.cy) / T.view.scale;
      if (!d.moved && Math.hypot(dx, dy) * T.view.scale < 4) return;
      const m = findMember(d.id);
      if (!m) return;
      if (!d.moved) { d.moved = true; T.dragMoved = true; }
      m.x = Math.round(d.startX + dx); m.y = Math.round(d.startY + dy);
      const node = vp.querySelector('.tcard[data-id="' + d.id + '"]');
      if (node) { node.style.left = m.x + 'px'; node.style.top = m.y + 'px'; node.classList.add('is-moving'); }
      drawTreeEdges();
      return;
    }
    if (!T.pointers.has(e.pointerId)) return;
    T.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (T.pinch && T.pointers.size >= 2) {
      const pts = Array.from(T.pointers.values());
      const rect = vp.getBoundingClientRect();
      const mx = (pts[0].x + pts[1].x) / 2 - rect.left, my = (pts[0].y + pts[1].y) / 2 - rect.top;
      const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
      const s2 = clamp(T.pinch.scale * (dist / T.pinch.dist), 0.14, 2.4);
      T.view.scale = s2;
      T.view.tx = mx - T.pinch.wx * s2;
      T.view.ty = my - T.pinch.wy * s2;
      T.dragMoved = true;
      applyTreeTransform(false);
    } else if (T.pan) {
      const dx = e.clientX - T.pan.x, dy = e.clientY - T.pan.y;
      if (!T.pan.moved && Math.hypot(dx, dy) > 5) { T.pan.moved = true; T.dragMoved = true; vp.classList.add('is-dragging'); }
      if (T.pan.moved) {
        T.view.tx = T.pan.tx + dx; T.view.ty = T.pan.ty + dy;
        T.initialized = true;
        applyTreeTransform(false);
      }
    }
  }, { signal: sig });

  const onEnd = (e) => {
    if (T.dragCard && T.dragCard.pointerId === e.pointerId) {
      const d = T.dragCard;
      T.dragCard = null;
      const node = vp.querySelector('.tcard[data-id="' + d.id + '"]');
      if (node) node.classList.remove('is-moving');
      if (d.moved) {
        // แก้ข้อมูลตำแหน่งในหน่วยความจำ + บันทึกทันที
        persist();
        showToast('บันทึกตำแหน่งผังแล้ว (ความสัมพันธ์ไม่เปลี่ยนแปลง)');
        /* กันคลิกที่ตามหลังการลาก (click ยิงก่อน timer) แต่ไม่ให้ค้างไปกลืนคลิกการ์ดครั้งถัดไป */
        setTimeout(() => { T.dragMoved = false; }, 60);
      }
      return;
    }
    if (!T.pointers.has(e.pointerId)) return;
    T.pointers.delete(e.pointerId);
    vp.classList.remove('is-dragging');
    if (T.pointers.size < 2) T.pinch = null;
    if (T.pointers.size === 1) {
      const p = Array.from(T.pointers.values())[0];
      if (T.pan) T.pan = { x: p.x, y: p.y, tx: T.view.tx, ty: T.view.ty, moved: T.pan.moved };
    } else if (T.pointers.size === 0) {
      if (T.pan && T.pan.moved) {
        scheduleTreePersist();
        setTimeout(() => { T.dragMoved = false; }, 60);
      }
      T.pan = null;
    }
  };
  window.addEventListener('pointerup', onEnd, { signal: sig });
  window.addEventListener('pointercancel', onEnd, { signal: sig });
}

function openFromTree(id) {
  const m = findMember(id);
  if (!m) return;
  state.tree.selectedId = id;
  state.profile.trail = [];
  state.profile.internalNav = false;
  state.profile.page = 0;
  persist();
  location.hash = '#/members/' + id;
}

/* ---------- actions ---------- */
function handleTreeAction(action, el) {
  const T = state.tree;
  if (action === 'open-member' && state.route.name === 'tree') {
    if (T.dragMoved) { T.dragMoved = false; return true; }
    openFromTree(el.dataset.id);
    return true;
  }
  if (action === 'tree-zoom-in') { zoomTree(1.25); scheduleTreePersist(); return true; }
  if (action === 'tree-zoom-out') { zoomTree(0.8); scheduleTreePersist(); return true; }
  if (action === 'tree-fit') { fitTree(true); scheduleTreePersist(); return true; }
  if (action === 'tree-center') {
    if (T.selectedId) centerTreeMember(T.selectedId, { zoom: true });
    else showToast('แตะการ์ดบุคคลก่อนหนึ่งครั้ง แล้วกดปุ่มนี้เพื่อจัดกึ่งกลาง');
    return true;
  }
  if (action === 'tree-set-view') {
    const toList = el.dataset.view === 'list';
    if (toList === T.listView) return true;
    T.listView = toList;
    T.resultsOpen = false;
    if (toList) T.editLayout = false;
    renderTree();
    return true;
  }
  if (action === 'tree-edit-toggle') {
    if (!canEditFamilyStructure()) { showToast('บัญชีนี้ไม่มีสิทธิ์จัดตำแหน่งผัง — ต้องเป็น Family Owner หรือ Family Editor'); return true; }
    T.editLayout = !T.editLayout;
    T.resultsOpen = false;
    renderTree();
    showToast(T.editLayout ? 'โหมดจัดตำแหน่ง: ลากการ์ดเพื่อย้าย ระบบบันทึกอัตโนมัติเมื่อปล่อย' : 'ออกจากโหมดจัดตำแหน่งแล้ว');
    return true;
  }
  if (action === 'tree-reset-layout') {
    if (!canEditFamilyStructure()) return true;
    openConfirm({
      title: 'รีเซ็ตตำแหน่งผัง?', message: 'คืนตำแหน่งการ์ดทั้งหมดเป็นค่าเริ่มต้น ข้อมูลความสัมพันธ์และประวัติยังเหมือนเดิม',
      confirmLabel: 'รีเซ็ตตำแหน่ง', danger: false,
      onConfirm: () => {
        DATA.members.forEach((m) => { const p = SEED_POS[m.id]; if (p) { m.x = p.x; m.y = p.y; } });
        T.editLayout = false; T.initialized = false; persist(); renderTree();
        showToast('รีเซ็ตตำแหน่งผังเป็นค่าเริ่มต้นแล้ว');
      }
    });
    return true;
  }
  if (action === 'tree-focus') {
    const id = el.dataset.id;
    T.query = '';
    T.resultsOpen = false;
    T.selectedId = id;
    const input = $('#treeSearch');
    if (input) input.value = '';
    updateTreeClearBtn();
    if (T.listView) {
      T.listView = false;
      T.initialized = true;
      renderTree();
      requestAnimationFrame(() => focusTreeMember(id));
    } else {
      focusTreeMember(id);
    }
    return true;
  }
  if (action === 'tree-clear-search') {
    T.query = ''; T.resultsOpen = false;
    const input = $('#treeSearch');
    if (input) { input.value = ''; input.focus(); }
    updateTreeClearBtn();
    renderTreeResults();
    if (T.listView) applyTreeListFilter();
    return true;
  }
  return false;
}
