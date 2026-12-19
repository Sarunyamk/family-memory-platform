/* Our Roots prototype — core: utils, roles/scopes, state, persistence, router, home, sheets, toasts */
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

/* ---------- roles & scopes (ADR-0004 / 0005 / 0006) ---------- */
const ROLE_DEFS = {
  platform_super_admin: {
    label: 'Platform Super Admin', thai: 'ผู้ดูแลแพลตฟอร์ม', level: 'Platform',
    desc: 'จัดการ User, Family และ role ทั้งระบบ — แก้เนื้อหาได้เฉพาะ Family ที่ตนเป็นสมาชิก/Family Owner; Family อื่นเห็นเฉพาะ metadata/สิทธิ์ และทุกการจัดการมี audit'
  },
  family_owner: {
    label: 'Family Owner', thai: 'เจ้าของตระกูล', level: 'Family',
    desc: 'จัดการสมาชิก role และกลุ่มของตระกูล; แก้เนื้อหาสาธารณะของตระกูลและกลุ่มที่ตนเป็นสมาชิก; ไม่เห็นเนื้อหากลุ่มอื่นหรือ private ของผู้อื่น; มีได้หลายคนแต่ต้องเหลืออย่างน้อยหนึ่งคน'
  },
  group_owner: {
    label: 'Group Owner', thai: 'เจ้าของกลุ่ม', level: 'Family Group',
    desc: 'หนึ่งคนต่อกลุ่ม (ต้องเป็น Member ที่มี User) — ดู/แก้เนื้อหาทั้งหมดในกลุ่มที่ดูแลยกเว้น private และจัดการสมาชิก/สิทธิ์ในกลุ่ม; ไม่สร้าง User และไม่สร้างกลุ่มเอง'
  },
  family_editor: {
    label: 'Family Editor', thai: 'ผู้แก้ไขระดับตระกูล', level: 'Family',
    desc: 'สร้าง/แก้เนื้อหาของตระกูลและกลุ่มที่ตนเข้าถึง; แก้หนังสือชีวิตของตนเอง; จัดการ role ไม่ได้'
  },
  group_editor: {
    label: 'Group Editor', thai: 'ผู้แก้ไขกลุ่ม', level: 'Family Group',
    desc: 'เพิ่ม/แก้เนื้อหาในกลุ่มที่ตนอยู่; ไม่แก้เนื้อหาระดับตระกูลหรือกลุ่มอื่น'
  },
  family_viewer: {
    label: 'Family Viewer', thai: 'ผู้ชมระดับตระกูล', level: 'Family',
    desc: 'อ่านเนื้อหาสาธารณะของตระกูล หนังสือชีวิต และผังตระกูลได้อย่างเดียว; Member ที่ไม่มี role ถือเป็น Viewer โดยปริยาย'
  },
  group_viewer: {
    label: 'Group Viewer', thai: 'ผู้ชมกลุ่ม', level: 'Family Group',
    desc: 'อ่านเนื้อหาของกลุ่มที่ตนอยู่ได้อย่างเดียว'
  }
};
const ROLE_ORDER = ['platform_super_admin', 'family_owner', 'group_owner', 'family_editor', 'group_editor', 'family_viewer', 'group_viewer'];
const PRIMARY_ORDER = ['platform_super_admin', 'family_owner', 'family_editor', 'group_owner', 'group_editor', 'family_viewer', 'group_viewer'];
const EDIT_ROLES = ['family_owner', 'family_editor', 'group_owner', 'group_editor'];

/* ---------- state ---------- */
const SEED_POS = {};
let DATA = null;
const state = {
  settings: { accountId: 'u2', reduceMotion: false, simulateOffline: false },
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
function groupById(id) { return DATA.groups.find((g) => g.id === id); }
function groupName(id) { const g = groupById(id); return g ? g.name : id; }
function groupOwnerMember(g) { return g ? findMember(g.ownerMemberId) : null; }
function groupIdsOf(item) { return item ? (Array.isArray(item.groupIds) ? item.groupIds : (item.groupId ? [item.groupId] : [])) : []; }
function portraitOf(m) { return ProtoArt.portraitSVG(m); }
function scenic(palette, motif) { return ProtoArt.scenicSVG(palette, motif); }

/* ---------- accounts & roles ---------- */
function currentAccount() {
  return PROTO.accounts.find((a) => a.id === state.settings.accountId) ||
    PROTO.accounts.find((a) => a.id === PROTO.currentAccountId) || PROTO.accounts[0];
}
function accountById(id) { return PROTO.accounts.find((a) => a.id === id); }
function accountForMember(memberId) { return PROTO.accounts.find((a) => a.memberId === memberId) || null; }
function accountMember(acc) { acc = acc || currentAccount(); return acc && acc.memberId ? findMember(acc.memberId) : null; }
function currentMember() { return accountMember(currentAccount()); }
function isFamilyMember(acc) { acc = acc || currentAccount(); return !!(acc && acc.memberId && findMember(acc.memberId)); }
function roleEntries(acc) { acc = acc || currentAccount(); return (acc && acc.roles) || []; }
function hasRole(role, acc) { acc = acc || currentAccount(); return roleEntries(acc).some((r) => r.role === role); }
function hasAnyRole(roles, acc) { return roles.some((r) => hasRole(r, acc)); }
function hasGroupRole(role, groupId, acc) { acc = acc || currentAccount(); return roleEntries(acc).some((r) => r.role === role && r.groupId === groupId); }
function hasGroupRoleAny(acc, groupId) { acc = acc || currentAccount(); return roleEntries(acc).some((r) => r.groupId === groupId); }
function isSuperAdmin(acc) { return hasRole('platform_super_admin', acc); }
function isGroupMember(memberId, groupId) { const g = groupById(groupId); return !!(g && memberId && g.memberIds.includes(memberId)); }
function accessibleGroupIds(acc) {
  acc = acc || currentAccount();
  const set = new Set();
  DATA.groups.forEach((g) => {
    if (acc.memberId && g.memberIds.includes(acc.memberId)) set.add(g.id);
    if (roleEntries(acc).some((r) => r.groupId === g.id)) set.add(g.id);
  });
  return set;
}
function accessibleGroups(acc) {
  const ids = accessibleGroupIds(acc);
  return DATA.groups.filter((g) => ids.has(g.id));
}
function isFamilyLevelEditor(acc) {
  acc = acc || currentAccount();
  if (!isFamilyMember(acc)) return false;
  return hasAnyRole(['family_owner', 'family_editor'], acc) || isSuperAdmin(acc);
}
function hasEditingRole(acc) {
  acc = acc || currentAccount();
  if (!isFamilyMember(acc)) return false;
  return hasAnyRole(EDIT_ROLES, acc) || isSuperAdmin(acc);
}
function canEditFamilyStructure(acc) { return isFamilyLevelEditor(acc); }
function canCreateContent(acc) { return hasEditingRole(acc); }
function canManageFamily(acc) {
  acc = acc || currentAccount();
  return isSuperAdmin(acc) || (isFamilyMember(acc) && hasRole('family_owner', acc));
}
function canInviteNewUsers(acc) { return isSuperAdmin(acc); }
function canRequestInvite(acc) { return isFamilyMember(acc) && hasRole('family_owner', acc); }
function canViewAuditLog(acc) {
  acc = acc || currentAccount();
  return isSuperAdmin(acc) || (isFamilyMember(acc) && hasRole('family_owner', acc));
}
function canPostToGroup(groupId, acc) {
  acc = acc || currentAccount();
  if (!isFamilyMember(acc)) return false;
  if (hasGroupRole('group_owner', groupId, acc) || hasGroupRole('group_editor', groupId, acc)) return true;
  const linked = isGroupMember(acc.memberId, groupId) || hasGroupRoleAny(acc, groupId);
  if (hasRole('family_editor', acc) && linked) return true;
  if (hasRole('family_owner', acc) && linked) return true;
  return false;
}
function editableAudienceGroups(acc) {
  return DATA.groups.filter((g) => canPostToGroup(g.id, acc));
}

/* ---------- visibility & permission checks (ADR-0005 / 0006) ---------- */
function canViewContent(item, acc) {
  acc = acc || currentAccount();
  if (!item) return false;
  if (!isFamilyMember(acc)) return false; /* Platform Super Admin ที่ไม่ใช่สมาชิกเห็นเฉพาะ metadata/สิทธิ์ */
  const me = acc.memberId;
  const vis = item.visibility || 'family';
  if (vis === 'private') return item.ownerId === me || (item.allowedMemberIds || []).includes(me);
  if (vis === 'groups') {
    return groupIdsOf(item).some((gid) => isGroupMember(me, gid) || hasGroupRoleAny(acc, gid));
  }
  return true;
}
function canEditContent(item, acc) {
  acc = acc || currentAccount();
  if (!item || !isFamilyMember(acc)) return false;
  if (!canViewContent(item, acc)) return false;
  if (!hasEditingRole(acc)) return false;
  const me = acc.memberId;
  const vis = item.visibility || 'family';
  if (vis === 'private') return item.ownerId === me; /* allowlist ดูได้ แต่แก้ไม่ได้ */
  if (isFamilyLevelEditor(acc)) {
    if (vis === 'groups') return groupIdsOf(item).some((gid) => canPostToGroup(gid, acc));
    return true;
  }
  if (hasAnyRole(['group_owner', 'group_editor'], acc) && vis === 'groups') {
    return groupIdsOf(item).some((gid) => hasGroupRole('group_owner', gid, acc) || hasGroupRole('group_editor', gid, acc));
  }
  return false;
}
/* Board-only prototype rules: shared Family space; contribution is independent of profile/Story roles. */
function canViewBoard(b, acc) {
  acc = acc || currentAccount();
  return !!(b && !b.deletedAt && isFamilyMember(acc) && acc.status !== 'inactive');
}
function canEditBoard(b, acc) { return canViewBoard(b, acc); }
function canCreateBoard(acc) {
  acc = acc || currentAccount();
  return isFamilyMember(acc) && acc.status !== 'inactive';
}
function canManageBoard(b, acc) {
  acc = acc || currentAccount();
  return canViewBoard(b, acc) && b.ownerId === acc.memberId;
}
function canArrangeBoard(b, acc) {
  acc = acc || currentAccount();
  return canViewBoard(b, acc) && (b.ownerId === acc.memberId || hasRole('family_owner', acc));
}
function canEditBoardObject(b, object, acc) {
  acc = acc || currentAccount();
  return !!(object && canViewBoard(b, acc) && (b.ownerId === acc.memberId || (object.createdBy || b.ownerId) === acc.memberId));
}
function canEditStory(s, acc) {
  acc = acc || currentAccount();
  if (!s) return false;
  if (!canViewContent(s, acc)) return false;
  return canEditContent(s, acc);
}
function canViewStory(s, acc) {
  acc = acc || currentAccount();
  if (!s) return false;
  if (!canViewContent(s, acc)) return false;
  if (s.status === 'published') return true;
  return canEditContent(s, acc); /* ฉบับร่างเห็นได้เฉพาะผู้ที่แก้ไขได้ */
}
function visibleBoards() {
  return DATA.boards.filter((b) => canViewBoard(b)).slice().sort((a, b) => dateKey(b.updatedAt) - dateKey(a.updatedAt));
}
function visibleStories() {
  return DATA.stories.filter((s) => canViewStory(s)).slice().sort((a, b) => dateKey(b.eventDate) - dateKey(a.eventDate));
}
function visibleMemories() { return DATA.memories.filter((mm) => canViewContent(mm)); }

/* ---------- audience labels & pills ---------- */
function audienceLabel(item) {
  const vis = (item && item.visibility) || 'family';
  if (vis === 'private') return 'เฉพาะผู้ที่เลือก';
  if (vis === 'groups') return 'เฉพาะกลุ่ม';
  return 'ทั้งตระกูล';
}
function audiencePill(item, extraClass) {
  const vis = (item && item.visibility) || 'family';
  const cls = vis === 'private' ? 'pill--private' : vis === 'groups' ? 'pill--group' : 'pill--family';
  const names = vis === 'groups' ? groupIdsOf(item).map(groupName).join(', ') : '';
  return '<span class="pill ' + cls + (extraClass ? ' ' + extraClass : '') + '"' + (names ? ' title="เฉพาะกลุ่ม: ' + esc(names) + '"' : '') + '>' + audienceLabel(item) + '</span>';
}
function audienceDetail(item) {
  const vis = (item && item.visibility) || 'family';
  if (vis === 'groups') return groupIdsOf(item).map(groupName).join(' + ') || 'ยังไม่ได้เลือกกลุ่ม';
  if (vis === 'private') {
    const n = (item.allowedMemberIds || []).filter((id) => id !== item.ownerId).length;
    return 'เจ้าของ' + (n ? ' + ' + n + ' คน' : ' เท่านั้น');
  }
  return 'สมาชิกทุกคนในตระกูล';
}
function defaultAudienceForNew() {
  const acc = currentAccount();
  if (isFamilyLevelEditor(acc)) return { visibility: 'family', groupIds: [], allowedMemberIds: [] };
  const gs = editableAudienceGroups(acc);
  if (gs.length) return { visibility: 'groups', groupIds: [gs[0].id], allowedMemberIds: [] };
  return { visibility: 'private', groupIds: [], allowedMemberIds: [] };
}

/* ---------- role labels, pills, avatars ---------- */
function roleLabel(role) { return (ROLE_DEFS[role] && ROLE_DEFS[role].label) || role; }
function roleEntryLabel(entry) { return roleLabel(entry.role) + (entry.groupId ? ' · ' + groupName(entry.groupId) : ''); }
function rolePillHtml(entry) {
  return '<span class="pill pill--role role-pill" data-role="' + esc(entry.role) + '">' + esc(roleEntryLabel(entry)) + '</span>';
}
function sortedRoles(acc) {
  return roleEntries(acc).slice().sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
}
function roleSummaryShort(acc) {
  const entries = sortedRoles(acc);
  if (!entries.length) return 'ผู้ชม (ค่าเริ่มต้น)';
  return entries.map(roleEntryLabel).join(' + ');
}
function primaryRoleSummary(acc) {
  const entries = roleEntries(acc).slice().sort((a, b) => PRIMARY_ORDER.indexOf(a.role) - PRIMARY_ORDER.indexOf(b.role));
  if (!entries.length) return 'ผู้ชม (ค่าเริ่มต้น)';
  return roleEntryLabel(entries[0]) + (entries.length > 1 ? ' +' + (entries.length - 1) : '');
}
function accountAvatarHtml(acc, cls) {
  const m = accountMember(acc);
  if (m) return '<img src="' + portraitOf(m) + '" alt="">';
  return '<span class="avatar-fallback' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><svg class="icon"><use href="#i-users"/></svg></span>';
}
function memberLabel(m) { return m ? m.nickname + (m.alias ? ' (' + m.alias + ')' : '') : '—'; }

/* Member years: BE only, no day/month (ADR-0002) */
function lifeYears(m) {
  if (!m || !m.birthYear) return m && m.lifeStatus === 'deceased' ? 'ไม่ทราบปีเกิด · เสียชีวิต' : 'ไม่ทราบปีเกิด';
  const died = m.lifeStatus === 'deceased' || !!m.deathYear;
  if (died && m.deathYear) return m.birthYear + ' – ' + m.deathYear;
  if (died) return 'เกิด ' + m.birthYear + ' · เสียชีวิต';
  return 'เกิด ' + m.birthYear;
}
function memberAgeText(m) {
  if (!m || !m.birthYear) return '';
  const died = m.lifeStatus === 'deceased' || !!m.deathYear;
  const refYear = died ? (m.deathYear || null) : (PROTO.TODAY ? PROTO.TODAY.year : null);
  if (!refYear) return '';
  const age = refYear - m.birthYear;
  return age >= 0 ? String(age) : '';
}
function lifeStatusLabel(status) {
  if (status === 'living') return 'มีชีวิต';
  if (status === 'deceased') return 'เสียชีวิต';
  return 'ไม่ทราบ';
}

/* ---------- persistence ---------- */
function applySettingsToDom() { document.documentElement.classList.toggle('reduce-motion', !!state.settings.reduceMotion); }
function loadData() {
  DATA = clone({
    members: PROTO.members, relationships: PROTO.relationships, groups: PROTO.groups,
    boards: PROTO.boards, stories: PROTO.stories, memories: PROTO.memories,
    inviteRequests: PROTO.inviteRequests || [], auditLog: PROTO.auditLog || []
  });
  PROTO.members.forEach((m) => { SEED_POS[m.id] = { x: m.x, y: m.y }; });
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.v === 1) {
    if (Array.isArray(saved.boards)) DATA.boards = saved.boards;
    if (Array.isArray(saved.stories)) DATA.stories = saved.stories;
    if (Array.isArray(saved.groups)) DATA.groups = saved.groups;
    if (Array.isArray(saved.inviteRequests)) DATA.inviteRequests = saved.inviteRequests;
    if (Array.isArray(saved.auditLog)) DATA.auditLog = saved.auditLog;
    if (saved.memberPos) Object.keys(saved.memberPos).forEach((id) => { const m = findMember(id); const p = saved.memberPos[id]; if (m && p && typeof p.x === 'number') { m.x = p.x; m.y = p.y; } });
    if (saved.settings) {
      if (typeof saved.settings.accountId === 'string' && accountById(saved.settings.accountId)) state.settings.accountId = saved.settings.accountId;
      state.settings.reduceMotion = !!saved.settings.reduceMotion;
      state.settings.simulateOffline = !!saved.settings.simulateOffline;
    }
    if (saved.treeView && typeof saved.treeView.scale === 'number') { state.tree.view = saved.treeView; state.tree.initialized = true; }
  }
  if (!accountById(state.settings.accountId)) state.settings.accountId = PROTO.currentAccountId;
  if (typeof initializeBoardSpace === 'function') initializeBoardSpace();
  applySettingsToDom();
}
function persist() {
  try {
    const memberPos = {};
    DATA.members.forEach((m) => { memberPos[m.id] = { x: m.x, y: m.y }; });
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: 1, boards: DATA.boards, stories: DATA.stories, groups: DATA.groups,
      inviteRequests: DATA.inviteRequests, auditLog: DATA.auditLog, memberPos,
      settings: state.settings, treeView: state.tree.initialized ? state.tree.view : null
    }));
    return true;
  } catch (e) { return false; /* ต้นแบบยังทำงานในหน่วยความจำ แต่ต้องไม่อ้างว่าบันทึกข้าม reload แล้ว */ }
}
function addAudit(action, target, detail) {
  const acc = currentAccount();
  DATA.auditLog.unshift({
    id: uid('a'), at: 'วันนี้ · ' + (PROTO.TODAY ? PROTO.TODAY.day + ' ' + TH_MONTHS_SHORT[PROTO.TODAY.month - 1] + ' ' + PROTO.TODAY.year : ''),
    actor: acc.id, actorName: acc.displayName, action: action, target: target || '', detail: detail || ''
  });
  if (DATA.auditLog.length > 60) DATA.auditLog.length = 60;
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
  const vis = audiencePill(b);
  const mine = b.ownerId === currentAccount().memberId ? '<span class="pill">ของฉัน</span>' : '';
  return '<a class="mini-board" href="#/boards/' + b.id + '">' +
    '<div class="mini-board__cover"><img src="' + scenic(b.cover.palette, b.cover.motif) + '" alt=""><div class="mini-board__tags">' + vis + mine + '</div></div>' +
    '<div class="mini-board__body"><h3>' + esc(b.title) + '</h3><p>' + esc(b.description) + '</p>' +
    '<div class="meta-row"><span>โดย ' + esc(owner ? owner.nickname : '—') + '</span><span class="dot">อัปเดต ' + fmtThaiDate(b.updatedAt, { short: true }) + '</span><span class="dot">' + (b.objects || []).length + ' วัตถุ</span></div>' +
    '</div></a>';
}
function miniStoryRow(s) {
  const total = s.scenes.reduce((a, c) => a + c.durationMs, 0);
  return '<a class="mini-story" href="#/stories/' + s.id + '">' +
    '<div class="mini-story__cover"><img src="' + scenic(s.cover.palette, s.cover.motif) + '" alt=""></div>' +
    '<div><h3>' + esc(s.title) + '</h3><p>' + esc(s.synopsis) + '</p>' +
    '<div class="meta-row">' + audiencePill(s) + '<span class="pill pill--forest">' + (s.status === 'draft' ? 'ร่าง' : 'เผยแพร่') + '</span><span>' + s.scenes.length + ' ฉาก</span><span class="dot">' + fmtTime(total) + ' นาที</span></div></div></a>';
}
function homeUserChip(acc) {
  const m = accountMember(acc);
  return '<a class="home-user" href="#/more" aria-label="บัญชีของฉันและการตั้งค่า">' + accountAvatarHtml(acc) +
    '<span>' + esc(m ? m.nickname : acc.displayName) + '<small>' + esc(primaryRoleSummary(acc)) + '</small></span></a>';
}
function renderHome() {
  const acc = currentAccount();
  const isMember = isFamilyMember(acc);
  let html = '<section class="screen screen--scroll"><div class="wrap">' +
    '<header class="home-hero">' +
      '<div class="brand"><span class="brand__mark"><svg class="icon" aria-hidden="true"><use href="#i-tree"/></svg></span>' +
        '<div><div class="brand__name">Our Roots</div><div class="brand__sub">' + esc(PROTO.FAMILY.name) + '</div></div></div>' +
      homeUserChip(acc) +
    '</header>';

  if (!isMember) {
    /* Platform Super Admin ที่ไม่ใช่สมาชิก: ไม่เห็นเนื้อหา เห็นเฉพาะ metadata/สิทธิ์ */
    html += '<div class="card restricted-card" role="status">' +
      '<div class="restricted-card__icon"><svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg></div>' +
      '<div><h2>เนื้อหาของตระกูลถูกซ่อนตามขอบเขตสิทธิ์</h2>' +
      '<p>บัญชี <strong>' + esc(acc.displayName) + '</strong> เป็น Platform Super Admin แต่ไม่ได้เป็นสมาชิกของ ' + esc(PROTO.FAMILY.name) +
      ' จึงเห็นได้เฉพาะข้อมูลตระกูล กลุ่ม สิทธิ์ผู้ใช้ และ Audit Log — ไม่เห็นผังตระกูล หนังสือชีวิต บอร์ด เรื่องเล่า หรือความทรงจำ</p>' +
      '<a class="btn btn--primary" href="#/more">ไปที่ข้อมูลตระกูลและสิทธิ์</a></div></div>' +
      '<div class="quick-stats">' +
        '<div class="stat"><strong>' + DATA.members.length + '</strong><span>สมาชิก (metadata)</span></div>' +
        '<div class="stat"><strong>' + DATA.groups.length + '</strong><span>กลุ่ม</span></div>' +
        '<div class="stat"><strong>' + PROTO.accounts.length + '</strong><span>บัญชีผู้ใช้</span></div>' +
        '<div class="stat"><strong>' + DATA.boards.filter((b) => !b.deletedAt).length + '</strong><span>บอร์ด (ไม่แสดงเนื้อหา)</span></div>' +
      '</div>' +
      '<p class="home-foot"><strong>ต้นแบบหน้าจอ (Prototype)</strong> · ข้อมูลและภาพทั้งหมดเป็นตัวอย่างสมมติ</p></div></section>';
    $('#app').innerHTML = html;
    return;
  }

  const boards = visibleBoards();
  const stories = visibleStories();
  const feat = stories.find((s) => s.id === 's1' && s.status === 'published') || stories.find((s) => s.status === 'published') || stories[0];
  const otd = PROTO.onThisDay[0];
  const yearsAgo = PROTO.TODAY.year - otd.year;
  const otdStory = otd.linkedStoryId ? DATA.stories.find((s) => s.id === otd.linkedStoryId) : null;
  const showOtd = !!otd && (!otdStory || canViewStory(otdStory));
  const otdVisible = showOtd && otdStory && canViewStory(otdStory) ? otdStory : null;

  html += '<div class="home-grid"><div>';
  if (feat) {
    html += '<a class="feature-story" href="#/stories/' + feat.id + '">' +
      '<img src="' + scenic(feat.cover.palette === 'morning' ? 'morning' : feat.cover.palette, feat.cover.motif) + '" alt="">' +
      '<span class="feature-story__content">' +
        '<span class="feature-story__badge"><svg class="icon" aria-hidden="true"><use href="#i-film"/></svg>เรื่องเล่าแนะนำ' + (feat.status === 'draft' ? ' · ร่าง' : '') + ' · ' + audienceLabel(feat) + '</span>' +
        '<h2>' + esc(feat.title) + '</h2><p>' + esc(feat.synopsis) + '</p>' +
        '<span class="feature-story__cta">ชมเรื่องเล่า <svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></span>' +
      '</span></a>';
  }
  html += '<div class="quick-stats">' +
    '<a class="stat" href="#/tree"><strong>' + DATA.members.length + '</strong><span>สมาชิก</span></a>' +
    '<a class="stat" href="#/tree"><strong>4</strong><span>รุ่น</span></a>' +
    '<a class="stat" href="#/boards"><strong>' + boards.length + '</strong><span>บอร์ดที่เห็นได้</span></a>' +
    '<a class="stat" href="#/stories"><strong>' + stories.length + '</strong><span>เรื่องเล่าที่เห็นได้</span></a>' +
    '</div></div><aside class="home-side">';
  if (showOtd) {
    html += '<div class="section-head"><h2>เมื่อวันนี้ในอดีต</h2></div>' +
      '<article class="card otd-card"><div class="otd-date"><strong>' + otd.day + '</strong><span>' + TH_MONTHS_SHORT[otd.month - 1] + '</span></div>' +
      '<div class="otd-body"><div class="otd-meta" style="margin:0 0 4px"><span class="pill">' + yearsAgo + ' ปีที่แล้ว</span><span class="pill pill--soon">ฟีเจอร์เสริม · ตัวอย่าง</span></div>' +
      '<h3>' + esc(otd.title) + '</h3><p>' + esc(otd.text) + '</p>' +
      (otdVisible && otdVisible.status === 'published' && canViewContent(otdVisible) ? '<div class="otd-meta"><a href="#/stories/' + otdVisible.id + '">ชมเรื่องเล่าที่เกี่ยวข้อง <svg class="icon icon--sm" aria-hidden="true"><use href="#i-next"/></svg></a></div>' : '') +
      '</div></article>';
  }
  html += '<div class="section-head"><h2>เรื่องเล่าล่าสุด</h2><a href="#/stories">ทั้งหมด <svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></a></div>' +
    (stories.length ? stories.slice(0, 2).map(miniStoryRow).join('') : '<p class="empty-line">ยังไม่มีเรื่องเล่าที่คุณเข้าถึงได้</p>') +
    '</aside></div>' +
    '<div class="section-head"><h2>บอร์ดความทรงจำ</h2><a href="#/boards">ทั้งหมด <svg class="icon" aria-hidden="true"><use href="#i-next"/></svg></a></div>' +
    '<div class="card-scroller">' + (boards.length ? boards.slice(0, 3).map(miniBoardCard).join('') : '<p class="empty-line">ยังไม่มีบอร์ดที่คุณเข้าถึงได้</p>') + '</div>' +
    '<p class="home-foot"><strong>ต้นแบบหน้าจอ (Prototype)</strong> · ข้อมูลและภาพทั้งหมดเป็นตัวอย่างสมมติ · เนื้อหาที่เห็นขึ้นกับผู้ชมและบทบาทของบัญชี</p>' +
    '</div></section>';
  $('#app').innerHTML = html;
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
    if (typeof handleMoreAction === 'function') handleMoreAction(action, el);
  });
  const ov = $('#overlay');
  ov.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
window.addEventListener('load', init);
