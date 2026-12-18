/* Our Roots prototype — More: role/permission map, groups, accounts, invites, audit, audience sheet */
'use strict';

/* ---------- helpers for More ---------- */
function referencesForGroup(groupId) {
  const refs = [];
  DATA.boards.filter((b) => !b.deletedAt && groupIdsOf(b).includes(groupId)).forEach((b) => refs.push({ kind: 'บอร์ด', title: b.title }));
  DATA.stories.filter((s) => groupIdsOf(s).includes(groupId)).forEach((s) => refs.push({ kind: 'เรื่องเล่า', title: s.title }));
  DATA.memories.filter((mm) => groupIdsOf(mm).includes(groupId)).forEach((mm) => refs.push({ kind: 'ความทรงจำ', title: mm.title }));
  return refs;
}

function capabilityItems(acc) {
  const member = isFamilyMember(acc);
  const familyEditor = isFamilyLevelEditor(acc);
  const anyEditRole = roleEntries(acc).some((r) => r.role === 'group_owner' || r.role === 'group_editor');
  const ownerGroups = DATA.groups.filter((g) => hasGroupRole('group_owner', g.id, acc));
  const items = [];
  if (member && roleEntries(acc).length === 0) items.push({ ok: true, text: 'Member ที่ไม่มี role = Viewer โดยปริยาย (อ่านอย่างเดียว)' });
  items.push({ ok: member, text: member ? 'ดูเนื้อหาตามระดับผู้ชม: ทั้งตระกูล / เฉพาะกลุ่ม / เฉพาะผู้ที่เลือก' : 'ไม่เห็นเนื้อหาของตระกูล — บัญชีนี้ไม่ได้เป็นสมาชิก' });
  items.push({ ok: familyEditor, text: familyEditor ? 'สร้าง/แก้เนื้อหาระดับตระกูล และกลุ่มที่เข้าถึง' : anyEditRole ? 'สร้าง/แก้เนื้อหาเฉพาะกลุ่มที่ดูแลหรืออยู่ (ไม่รวมระดับตระกูล)' : 'อ่านอย่างเดียว — สร้าง/แก้เนื้อหาไม่ได้' });
  items.push({ ok: member, text: member ? 'ดูผังตระกูลและหนังสือชีวิตของสมาชิกทุกคน (รวม Viewer)' : 'ไม่เห็นผังตระกูลและหนังสือชีวิต' });
  items.push({ ok: canEditFamilyStructure(acc), text: canEditFamilyStructure(acc) ? 'จัดตำแหน่งผังตระกูล' : 'ดูผังตระกูลได้อย่างเดียว' });
  items.push({
    ok: canManageFamily(acc) || ownerGroups.length > 0,
    text: canManageFamily(acc)
      ? (isSuperAdmin(acc) && !member ? 'จัดการข้อมูลตระกูล กลุ่ม และสิทธิ์ผู้ใช้ในฐานะ Platform Super Admin (ไม่เห็นเนื้อหา)' : 'จัดการสมาชิก role และกลุ่มของตระกูล (มอบหมาย Group Owner ได้)')
      : ownerGroups.length ? 'จัดการสมาชิกและสิทธิ์ในกลุ่มที่ตนเป็น Group Owner: ' + ownerGroups.map((g) => g.name).join(', ') : 'จัดการ role/สมาชิกไม่ได้'
  });
  items.push({ ok: canInviteNewUsers(acc), text: canInviteNewUsers(acc) ? 'สร้าง/เชิญ User ใหม่ (Platform Super Admin เท่านั้น)' : canRequestInvite(acc) ? 'ส่งคำขอเชิญ User ให้ Platform Super Admin (สร้างบัญชีเองไม่ได้)' : 'เชิญ User ใหม่ไม่ได้ — เพิ่มได้เฉพาะ Member/User ที่มีอยู่แล้วในตระกูล' });
  items.push({ ok: canViewAuditLog(acc), text: canViewAuditLog(acc) ? 'ดู Audit Log' : 'ดู Audit Log ไม่ได้' });
  items.push({ ok: member, text: member ? 'เนื้อหา private: เห็นเฉพาะที่ตนเป็นเจ้าของหรือได้รับอนุญาต (allowlist ดูได้แต่แก้ไม่ได้)' : 'เนื้อหา private: ไม่เห็นผ่านหน้าจอปกติ' });
  return items;
}

function matrixCell(yes) {
  return '<td class="mx-cell">' + (yes ? '<span class="mx-yes" aria-label="ได้">✓</span>' : '<span class="mx-no" aria-label="ไม่ได้">–</span>') + '</td>';
}
function permissionMatrixHtml(acc) {
  const member = isFamilyMember(acc);
  const rows = [];
  rows.push('<tr><th scope="row"><strong>ทั้งตระกูล</strong><small>Family public · เนื้อหารวมของตระกูล</small></th>' +
    matrixCell(member) + matrixCell(isFamilyLevelEditor(acc)) + matrixCell(canManageFamily(acc)) + '</tr>');
  DATA.groups.forEach((g) => {
    const view = member && (isGroupMember(acc.memberId, g.id) || hasGroupRoleAny(acc, g.id));
    const edit = member && canPostToGroup(g.id, acc);
    const manage = isSuperAdmin(acc) || (member && hasRole('family_owner', acc)) || hasGroupRole('group_owner', g.id, acc);
    const owner = groupOwnerMember(g);
    rows.push('<tr><th scope="row"><strong>' + esc(g.name) + '</strong><small>เจ้าของกลุ่ม ' + esc(owner ? owner.nickname : '—') + '</small></th>' +
      matrixCell(view) + matrixCell(edit) + matrixCell(manage) + '</tr>');
  });
  let note = '✓ = ได้ · – = ไม่ได้ · ตารางนี้คำนวณจาก role ทั้งหมดของบัญชีแบบ additive + scoped (role หนึ่งไม่แทนที่อีก role)';
  if (isSuperAdmin(acc) && !member) note += ' · Platform Super Admin ที่ไม่ใช่สมาชิกเห็นเฉพาะ metadata/สิทธิ์และไม่เห็นเนื้อหา (แถว “ทั้งตระกูล” หมายถึงเนื้อหา)';
  if (member && roleEntries(acc).length === 0) note += ' · บัญชีนี้ไม่มี role จึงเป็น Viewer โดยปริยาย';
  return '<div class="matrix-wrap"><table class="matrix" id="permMatrix"><caption class="sr-only">ตารางสิทธิ์ที่มีผลของบัญชี ' + esc(acc.displayName) + '</caption>' +
    '<thead><tr><th scope="col">ขอบเขต</th><th scope="col">ดูเนื้อหา</th><th scope="col">สร้าง/แก้เนื้อหา</th><th scope="col">จัดการสมาชิก/สิทธิ์</th></tr></thead>' +
    '<tbody>' + rows.join('') + '</tbody></table></div><p class="sheet-note" style="padding:0 2px">' + esc(note) + '</p>';
}

function groupAccessText(g, acc) {
  const member = isFamilyMember(acc);
  const mine = roleEntries(acc).filter((r) => r.groupId === g.id);
  if (mine.length) {
    const canEdit = mine.some((r) => r.role === 'group_owner' || r.role === 'group_editor');
    return 'บทบาทในกลุ่ม: ' + mine.map((r) => ROLE_DEFS[r.role].label).join(' + ') + ' — ' + (canEdit ? 'ดูและแก้เนื้อหาในกลุ่มได้ (ยกเว้น private ของผู้อื่น)' : 'อ่านเนื้อหาในกลุ่มได้อย่างเดียว');
  }
  if (!member) return 'เห็นเฉพาะ metadata/สิทธิ์ของกลุ่ม — ไม่เห็นเนื้อหาในกลุ่ม';
  if (isGroupMember(acc.memberId, g.id)) return 'คุณเป็นสมาชิกกลุ่ม — เห็นเนื้อหาเฉพาะกลุ่มนี้' + (isFamilyLevelEditor(acc) ? ' และแก้ไขได้' : '');
  if (hasRole('family_owner', acc)) return 'ไม่ได้เป็นสมาชิกกลุ่ม — เห็นเฉพาะ metadata และจัดการสิทธิ์กลุ่มได้ (เนื้อหาถูกซ่อน)';
  return 'ไม่ได้เป็นสมาชิกกลุ่ม — ไม่เห็นเนื้อหาเฉพาะกลุ่ม';
}

function groupsSectionHtml(acc) {
  let html = '<div class="more-section" id="groupsSection"><h2>Family Groups (กลุ่มแบนในตระกูล)</h2>' +
    '<p class="section-lede">กลุ่มเป็นเพียงชุดสมาชิกสำหรับกำหนดผู้ชม/ตัวกรอง ไม่ใช่พื้นที่ทำงานแยก — หนึ่งคนอยู่ได้หลายกลุ่ม และการเพิ่มสมาชิกไม่ sync อัตโนมัติ</p>' +
    '<div class="group-grid">';
  DATA.groups.forEach((g) => {
    const owner = groupOwnerMember(g);
    const refs = referencesForGroup(g.id);
    const mine = roleEntries(acc).filter((r) => r.groupId === g.id);
    html += '<article class="card group-card" data-group="' + g.id + '">' +
      '<div class="group-card__head"><h3>' + esc(g.name) + '</h3><div class="role-pills">' + (mine.length ? mine.map(rolePillHtml).join('') : '') + '</div></div>' +
      '<p class="group-card__desc">' + esc(g.description || '— ไม่มีคำอธิบาย —') + '</p>' +
      '<div class="meta-row"><span>เจ้าของกลุ่ม: ' + esc(owner ? owner.nickname : '—') + '</span><span class="dot">' + g.memberIds.length + ' สมาชิก</span>' +
      '<span class="dot">เนื้อหาอ้างอิง ' + refs.length + ' รายการ</span></div>' +
      '<p class="group-card__members"><strong>สมาชิก:</strong> ' + g.memberIds.map((id) => { const m = findMember(id); return m ? esc(m.nickname) : ''; }).filter(Boolean).join(' · ') + '</p>' +
      '<p class="group-card__access">' + esc(groupAccessText(g, acc)) + '</p>' +
      (canManageFamily(acc) ? '<div class="group-card__actions"><button type="button" class="btn btn--ghost btn--sm" data-action="group-delete-info" data-group="' + g.id + '"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>ตรวจสอบการลบกลุ่ม</button></div>' : '') +
      '</article>';
  });
  html += '</div></div>';
  return html;
}

function roleLegendHtml() {
  return '<div class="more-section" id="roleLegendSection"><h2>Role ทั้ง 7 แบบ (additive + scoped)</h2>' +
    '<p class="section-lede">หนึ่งบัญชีถือได้หลาย role พร้อมกัน แต่ละ role มีขอบเขตของตัวเอง (Platform / Family / Family Group) และไม่แทนที่กัน</p>' +
    '<div class="role-legend">' + ROLE_ORDER.map((r) => {
      const d = ROLE_DEFS[r];
      return '<div class="card role-legend__item"><div class="role-legend__head"><span class="pill pill--role role-pill" data-role="' + r + '">' + esc(d.label) + '</span><span class="pill pill--soon">' + esc(d.level) + '</span></div>' +
        '<strong>' + esc(d.thai) + '</strong><p>' + esc(d.desc) + '</p></div>';
    }).join('') + '</div></div>';
}

function accountsSectionHtml(acc) {
  const adminViewer = isSuperAdmin(acc);
  const sorted = PROTO.accounts.slice().sort((a, b) => {
    const ra = roleEntries(a).slice().sort((x, y) => PRIMARY_ORDER.indexOf(x.role) - PRIMARY_ORDER.indexOf(y.role))[0];
    const rb = roleEntries(b).slice().sort((x, y) => PRIMARY_ORDER.indexOf(x.role) - PRIMARY_ORDER.indexOf(y.role))[0];
    return PRIMARY_ORDER.indexOf(ra ? ra.role : 'family_viewer') - PRIMARY_ORDER.indexOf(rb ? rb.role : 'family_viewer');
  });
  const rows = sorted.map((a) => {
    const m = accountMember(a);
    const own = a.id === acc.id;
    const emailVisible = own || adminViewer;
    const emailText = emailVisible ? a.email : 'อีเมลถูกซ่อน — เห็นได้เฉพาะเจ้าของบัญชีและ Platform Super Admin';
    const rolesHtml = roleEntries(a).length ? sortedRoles(a).map(rolePillHtml).join('') : '<span class="pill pill--role">ผู้ชม (ค่าเริ่มต้น)</span>';
    return '<div class="list-row account-row" data-account="' + a.id + '">' + accountAvatarHtml(a) +
      '<div class="list-row__main"><strong>' + esc(a.displayName) + (own ? ' (คุณ)' : '') +
      (m ? ' <em class="account-handle">@' + esc(m.nickname) + '</em>' : ' <em class="account-handle">ไม่ผูกกับ Member</em>') + '</strong>' +
      '<small>' + esc(emailText) + '</small><div class="role-pills">' + rolesHtml + '</div></div></div>';
  }).join('');
  const withoutUser = DATA.members.filter((m) => !PROTO.accounts.some((a) => a.memberId === m.id));
  return '<div class="more-section" id="accountsSection"><h2>บัญชีผู้ใช้และสิทธิ์ในตระกูล</h2><div class="card list-card">' + rows + '</div>' +
    '<p class="sheet-note">Member ที่ไม่มีบัญชีผู้ใช้ (' + withoutUser.map((m) => esc(m.nickname)).join(' · ') + ') ยังมีหนังสือชีวิตและปรากฏในผังได้ แต่เข้าสู่ระบบ แก้ไข หรือรับแจ้งเตือนไม่ได้ · 1 User ผูก Member ได้ไม่เกิน 1 คนในตระกูลนี้</p></div>';
}

function inviteStatusLabel(status) { return status === 'invited' ? 'ส่งคำเชิญแล้ว' : 'รอ Platform Super Admin'; }
function inviteRowsHtml() {
  return (DATA.inviteRequests || []).map((r) => {
    const reqBy = accountById(r.requestedBy);
    return '<div class="list-row"><span class="soon-item__icon"><svg class="icon" aria-hidden="true"><use href="#i-users"/></svg></span>' +
      '<div class="list-row__main"><strong>' + esc(r.email) + '</strong><small>ผู้ขอ: ' + esc(reqBy ? reqBy.displayName : '—') + ' · ' + esc(r.requestedAt || '') + (r.memberName ? ' · Member: ' + esc(r.memberName) : '') + '</small>' +
      '<div class="role-pills" style="margin-top:6px"><span class="pill ' + (r.status === 'invited' ? 'pill--published' : 'pill--draft') + '">' + inviteStatusLabel(r.status) + '</span></div></div></div>';
  }).join('');
}
function invitesSectionHtml(acc) {
  const reqs = DATA.inviteRequests || [];
  let inner = '';
  if (canInviteNewUsers(acc)) {
    inner = (reqs.length ? inviteRowsHtml() : '<div class="setting-row"><div class="setting-row__text"><strong>ยังไม่มีคำขอเชิญ</strong><small>Platform Super Admin สร้าง/เชิญ User ใหม่ได้โดยตรง</small></div></div>') +
      '<div class="setting-row"><div class="setting-row__text"><strong>สร้าง/เชิญ User ใหม่</strong><small>เฉพาะ Platform Super Admin เท่านั้น (override กฎเดิมใน SRS) — บัญชีใหม่ต้องผูก Member หรือได้รับเชิญเข้า Family</small></div>' +
      '<button type="button" class="btn btn--primary btn--sm" data-action="create-invite">สร้าง/เชิญ User</button></div>';
  } else if (canRequestInvite(acc)) {
    inner = (reqs.length ? inviteRowsHtml() : '') +
      '<div class="setting-row"><div class="setting-row__text"><strong>ส่งคำขอเชิญให้ Platform Super Admin</strong><small>Family Owner ส่งคำขอได้ แต่สร้างบัญชี/ส่งคำเชิญเองไม่ได้ · การเพิ่ม Member/User ที่มีอยู่แล้วในตระกูลทำได้ทันที</small></div>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-action="request-invite">ส่งคำขอเชิญ</button></div>';
  } else {
    inner = '<div class="locked-note"><svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg><span>เฉพาะ <strong>Platform Super Admin</strong> สร้าง/เชิญ User ใหม่ และเฉพาะ <strong>Family Owner</strong> ส่งคำขอเชิญให้ Platform Super Admin — Group Owner/Family Owner เพิ่มได้เฉพาะ Member/User ที่มีอยู่แล้วในตระกูล</span></div>';
  }
  return '<div class="more-section" id="inviteSection"><h2>คำเชิญและการสร้าง User</h2><div class="card list-card">' + inner + '</div></div>';
}

function auditSectionHtml(acc) {
  if (!canViewAuditLog(acc)) {
    return '<div class="more-section" id="auditSection"><h2>Audit Log</h2><div class="card"><div class="locked-note"><svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg><span>Audit Log เห็นได้เฉพาะ <strong>Platform Super Admin</strong> (ทั้งหมด) และ <strong>Family Owner</strong> (เฉพาะตระกูลของตน) — บันทึกเฉพาะเหตุการณ์ด้านการดูแล/ความปลอดภัย ไม่ได้บันทึกการอ่านเนื้อหาปกติ</span></div></div></div>';
  }
  const title = isSuperAdmin(acc) && !isFamilyMember(acc) ? 'Audit Log (ทั้งแพลตฟอร์ม)' : 'Audit Log (ตระกูลนี้)';
  return '<div class="more-section" id="auditSection"><h2>' + title + '</h2><div class="card list-card">' +
    DATA.auditLog.map((a) => '<div class="list-row audit-row"><span class="audit-dot" aria-hidden="true"></span>' +
      '<div class="list-row__main"><strong>' + esc(a.detail) + '</strong><small>' + esc(a.actorName) + ' · ' + esc(a.action) + ' · ' + esc(a.at) + '</small></div></div>').join('') +
    '</div><p class="sheet-note">บันทึกการเปลี่ยน role/สิทธิ์/ผู้ชม/กลุ่ม และการส่งคำเชิญ — เก็บ 1 ปีตาม ADR-0007</p></div>';
}

/* ---------- More page ---------- */
function renderMore() {
  const acc = currentAccount();
  const member = currentMember();
  const isMember = isFamilyMember(acc);
  const settings = state.settings;
  const soon = [
    { icon: 'i-edit', title: 'Family Legacy — บทความครอบครัว', text: 'สูตรอาหาร ประเพณี คำสอน และกิจกรรม พร้อมโครงสร้างส่วนผสม/ขั้นตอน (R1.1)' },
    { icon: 'i-spark', title: 'On This Day + LINE', text: 'ค้นความทรงจำตามวันและเดือนของเหตุการณ์ และแจ้งเตือนแบบ opt-in ผ่าน LINE (R1.2)' },
    { icon: 'i-lock', title: 'Time Capsule — แคปซูลเวลา', text: 'ฝากข้อความถึงคนในอนาคต เปิดได้เมื่อถึงเวลาจริงเท่านั้น (R1.2)' }
  ];

  const rolePills = roleEntries(acc).length ? sortedRoles(acc).map(rolePillHtml).join('') : '<span class="pill pill--role">ผู้ชม (ค่าเริ่มต้น)</span>';
  let html = '<section class="screen screen--scroll"><div class="wrap">' +
    '<div class="page-head"><div><div class="page-head__kicker">ตั้งค่าและข้อมูลครอบครัว</div><h1>เพิ่มเติม</h1>' +
    '<p>สลับบัญชีสาธิตเพื่อดูสิทธิ์แบบหลาย role/หลายระดับ ตรวจสอบแผนผังสิทธิ์ กลุ่มย่อย คำเชิญ และ Audit Log — เป็นการจำลองในต้นแบบ ไม่ใช่ระบบยืนยันตัวตนจริง</p></div></div>' +
    '<div class="card profile-card" id="currentAccountCard">' + accountAvatarHtml(acc) +
      '<div class="profile-card__info"><h2>' + esc(acc.displayName) + '</h2>' +
      '<p>' + (member ? '@' + esc(member.nickname) + (member.alias ? ' · ' + esc(member.alias) : '') + ' · ' : '') + esc(acc.email) + '</p>' +
      '<div class="meta-row" style="margin-top:4px">' +
        (isMember ? '<span class="pill pill--family">' + esc(PROTO.FAMILY.name) + '</span>' : '<span class="pill pill--private">ไม่ใช่สมาชิกตระกูล</span>') + rolePills +
      '</div></div></div>';

  /* account switcher */
  html += '<div class="role-box" id="accountSwitchBox"><h3>สาธิตสิทธิ์การใช้งาน (Role หลายระดับ)</h3>' +
    '<p>แต่ละบัญชีถือหลาย role พร้อมกันได้ และแต่ละ role มีขอบเขตของตัวเอง (Platform / Family / Family Group) — เลือกบัญชีเพื่อดูว่าหน้าจอและสิทธิ์เปลี่ยนอย่างไร</p>' +
    '<div class="account-switch" role="group" aria-label="เลือกบัญชีสาธิต">' +
    PROTO.accounts.map((a) => {
      const m = accountMember(a);
      const on = a.id === acc.id;
      return '<button type="button" class="account-option' + (on ? ' is-on' : '') + '" data-action="switch-account" data-account="' + a.id + '" aria-pressed="' + on + '">' +
        accountAvatarHtml(a, 'avatar-fallback--sm') +
        '<span class="account-option__main"><strong>' + esc(a.displayName) + (m ? ' <em>@' + esc(m.nickname) + '</em>' : '') + '</strong>' +
        '<small>' + esc(roleSummaryShort(a)) + '</small></span>' +
        (on ? '<svg class="icon account-option__check" aria-hidden="true"><use href="#i-check"/></svg>' : '') + '</button>';
    }).join('') + '</div></div>';

  /* effective capabilities */
  html += '<div class="more-section" id="capSection"><h2>สิทธิ์ที่มีผลของบัญชีนี้</h2><div class="card cap-card"><ul class="cap-list">' +
    capabilityItems(acc).map((it) => '<li class="cap-item ' + (it.ok ? 'is-yes' : 'is-no') + '"><span class="cap-mark" aria-hidden="true">' + (it.ok ? '✓' : '–') + '</span><span>' + esc(it.text) + '</span></li>').join('') +
    '</ul></div></div>';

  /* permission matrix */
  html += '<div class="more-section" id="matrixSection"><h2>แผนผังสิทธิ์ตามขอบเขต</h2>' + permissionMatrixHtml(acc) + '</div>';

  html += groupsSectionHtml(acc);
  html += roleLegendHtml();
  html += accountsSectionHtml(acc);
  html += invitesSectionHtml(acc);
  html += auditSectionHtml(acc);

  /* prototype settings */
  html += '<div class="more-section" id="protoSettings"><h2>การตั้งค่าต้นแบบ</h2><div class="card list-card">' +
    '<div class="setting-row"><div class="setting-row__text"><strong>ลดการเคลื่อนไหว</strong><small>ปิดแอนิเมชันเปิดหนังสือ ฟิล์ม และ Ken Burns (รองรับ prefers-reduced-motion ด้วย)</small></div>' +
    '<button type="button" class="switch" role="switch" aria-checked="' + (!!settings.reduceMotion) + '" aria-label="ลดการเคลื่อนไหว" data-action="toggle-reduced"></button></div>' +
    '<div class="setting-row"><div class="setting-row__text"><strong>จำลองเครือข่ายขัดข้อง</strong><small>สาธิตสถานะบันทึกไม่สำเร็จบนบอร์ด พร้อมปุ่มลองอีกครั้งโดยข้อมูลไม่หาย</small></div>' +
    '<button type="button" class="switch" role="switch" aria-checked="' + (!!settings.simulateOffline) + '" aria-label="จำลองเครือข่ายขัดข้อง" data-action="toggle-offline"></button></div>' +
    '<div class="setting-row"><div class="setting-row__text"><strong>รีเซ็ตข้อมูลตัวอย่าง</strong><small>ล้างบอร์ด เรื่องเล่า ตำแหน่งผัง คำขอเชิญ และการตั้งค่าที่บันทึกในเบราว์เซอร์นี้ (รวมบัญชีสาธิตที่เลือก)</small></div>' +
    '<button type="button" class="btn btn--ghost btn--sm" data-action="reset-data">รีเซ็ต</button></div>' +
    '</div></div>';

  html += '<div class="more-section"><h2>ฟีเจอร์ที่กำลังจะมา (Should-have)</h2><div class="card list-card">' +
    soon.map((x) => '<div class="soon-item"><span class="soon-item__icon"><svg class="icon" aria-hidden="true"><use href="#' + x.icon + '"/></svg></span>' +
      '<div class="soon-item__body"><strong>' + esc(x.title) + ' <span class="pill pill--soon">หลัง MVP</span></strong><p>' + esc(x.text) + '</p></div></div>').join('') +
    '</div></div>' +
    '<div class="about-note"><strong>เกี่ยวกับต้นแบบนี้:</strong> เป็น HTML/CSS/JS แบบไม่มี build step สำหรับรีวิวทิศทางดีไซน์และตรวจสอบโครงสร้าง role/สิทธิ์ตาม ADR-0004 ถึง ADR-0007 · ข้อมูลเก็บใน localStorage ของเบราว์เซอร์เท่านั้น ภาพบุคคลและภาพฉากเป็นภาพวาด SVG สมมติ ไม่มีไฟล์สื่อ ข้อมูลส่วนบุคคลจริง ระบบยืนยันตัวตน หรือ realtime หลังบ้าน</div>' +
    '</div></section>';
  $('#app').innerHTML = html;
}

/* ---------- audience setting sheet ( boards / stories ) ---------- */
function openAudienceSheet(kind, id) {
  const isBoard = kind === 'board';
  const item = isBoard ? DATA.boards.find((b) => b.id === id) : DATA.stories.find((s) => s.id === id);
  if (!item) return;
  if (isBoard ? !canEditBoard(item) : !canEditStory(item)) { showToast('คุณไม่มีสิทธิ์เปลี่ยนผู้ชมรายการนี้'); return; }
  const acc = currentAccount();
  const familyOk = isFamilyLevelEditor(acc);
  const groups = editableAudienceGroups(acc);
  const currentVis = item.visibility || 'family';
  let chosenGroups = groupIdsOf(item).filter((gid) => groups.some((g) => g.id === gid));
  if (currentVis === 'groups' && !chosenGroups.length && groups.length) chosenGroups = [groups[0].id];
  let initial = currentVis;
  if (initial === 'family' && !familyOk) initial = groups.length ? 'groups' : 'private';
  if (initial === 'groups' && !groups.length) initial = familyOk ? 'family' : 'private';
  const allowed = item.allowedMemberIds || [];
  const ownerId = item.ownerId;
  const ownerM = findMember(ownerId);
  const userMembers = DATA.members.filter((m) => PROTO.accounts.some((a) => a.memberId === m.id));

  const radio = (value, title, desc, disabled) =>
    '<label class="aud-option' + (disabled ? ' is-disabled' : '') + '"><input type="radio" name="audienceVis" value="' + value + '"' +
    (initial === value ? ' checked' : '') + (disabled ? ' disabled' : '') + '>' +
    '<span class="aud-option__body"><strong>' + title + '</strong><small>' + desc + '</small></span></label>';

  const familySub = '<div class="aud-sub" id="audFamily"' + (initial === 'family' ? '' : ' hidden') + '>' +
    '<p class="sheet-note">เนื้อหานี้เป็นเนื้อหาสาธารณะของตระกูล — สมาชิกทุกคนใน Family เห็นได้ รวมถึง Viewer และปรากฏใน search / On This Day / การแจ้งเตือน</p></div>';

  const groupsSub = '<div class="aud-sub" id="audGroups"' + (initial === 'groups' ? '' : ' hidden') + '>' +
    (groups.length ? groups.map((g) => {
      const ow = groupOwnerMember(g);
      return '<label class="aud-check"><input type="checkbox" class="aud-group" value="' + g.id + '"' + (chosenGroups.includes(g.id) ? ' checked' : '') + '>' +
        '<span><strong>' + esc(g.name) + '</strong><small>เจ้าของกลุ่ม ' + esc(ow ? ow.nickname : '—') + ' · ' + g.memberIds.length + ' สมาชิก</small></span></label>';
    }).join('') : '<p class="sheet-note">คุณไม่มีกลุ่มที่สามารถกำหนดผู้ชมได้</p>') +
    '<p class="sheet-note">เห็นได้เฉพาะสมาชิกในกลุ่มที่เลือก (เลือกหลายกลุ่มใช้การรวมแบบ union) — เลือกได้เฉพาะกลุ่มที่คุณเข้าถึงหรือดูแล; สมาชิกนอกกลุ่มไม่เห็นเนื้อหานี้เลย</p></div>';

  const privateSub = '<div class="aud-sub" id="audPrivate"' + (initial === 'private' ? '' : ' hidden') + '>' +
    userMembers.map((m) => {
      const isOwner = m.id === ownerId;
      const checked = isOwner || allowed.includes(m.id);
      const accOf = accountForMember(m.id);
      return '<label class="aud-check' + (isOwner ? ' is-owner' : '') + '"><input type="checkbox" class="aud-allow" value="' + m.id + '"' +
        (checked ? ' checked' : '') + (isOwner ? ' disabled' : '') + '>' +
        '<span><strong>' + esc(m.nickname) + (isOwner ? ' (เจ้าของ)' : '') + '</strong><small>' + (isOwner ? 'เจ้าของรายการ — เห็นและแก้ได้เสมอ' : (accOf ? '@' + esc(accOf.displayName) : '')) + '</small></span></label>';
    }).join('') +
    '<p class="sheet-note">เห็นเฉพาะเจ้าของ' + (ownerM ? ' (' + esc(ownerM.nickname) + ')' : '') + ' และสมาชิกที่เลือก — Group Owner / Family Owner / Platform Super Admin ไม่เห็นผ่านหน้าปกติ และเนื้อหานี้ไม่ปรากฏใน search, On This Day หรือการแจ้งเตือน · allowlist ดูได้แต่แก้ไม่ได้</p></div>';

  openSheet({
    title: 'ผู้ชม' + (isBoard ? 'บอร์ด' : 'เรื่องเล่า') + ' · ' + item.title,
    body: '<div class="aud-form" id="audienceForm">' +
      '<p class="sheet-note" style="margin-top:0">เลือกผู้ที่เห็นเนื้อหานี้ — ค่าเริ่มต้นคือ “ทั้งตระกูล” · การเปลี่ยนผู้ชมจะถูกบันทึกใน Audit Log</p>' +
      radio('family', 'ทั้งตระกูล', 'สมาชิกทุกคนใน Family เห็นได้ รวมถึง Viewer' + (familyOk ? '' : ' — ต้องมีสิทธิ์ระดับตระกูล (Family Owner / Family Editor)'), !familyOk) +
      radio('groups', 'เฉพาะกลุ่ม', 'สมาชิกในกลุ่มที่เลือกเห็นได้ (union) — กลุ่มเป็นเพียงผู้ชม ไม่ใช่พื้นที่ทำงานแยก', !groups.length) +
      radio('private', 'เฉพาะผู้ที่เลือก', 'เจ้าของ + allowlist เท่านั้น; ไม่ปรากฏใน search / On This Day / แจ้งเตือน', false) +
      familySub + groupsSub + privateSub +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button>' +
      '<button type="button" class="btn btn--primary" id="audienceSave">บันทึกผู้ชม</button></div></div>',
    mount: (ov) => {
      const sync = () => {
        const sel = $('input[name="audienceVis"]:checked', ov);
        const v = sel ? sel.value : 'family';
        const fam = $('#audFamily', ov), grp = $('#audGroups', ov), priv = $('#audPrivate', ov);
        if (fam) fam.hidden = v !== 'family';
        if (grp) grp.hidden = v !== 'groups';
        if (priv) priv.hidden = v !== 'private';
        if (v === 'groups') {
          const boxes = $$('.aud-group', ov);
          if (boxes.length && !boxes.some((b) => b.checked)) boxes[0].checked = true;
        }
      };
      $$('input[name="audienceVis"]', ov).forEach((r) => r.addEventListener('change', sync));
      sync();
      $('#audienceSave', ov).addEventListener('click', () => {
        const sel = $('input[name="audienceVis"]:checked', ov);
        if (!sel) return;
        const newVis = sel.value;
        if (newVis === 'family' && !familyOk) { showToast('ต้องมีสิทธิ์ระดับตระกูลจึงตั้งผู้ชมเป็นทั้งตระกูลได้'); return; }
        let newGroups = [], newAllowed = [];
        if (newVis === 'groups') {
          newGroups = $$('.aud-group:checked', ov).map((c) => c.value);
          if (!newGroups.length) { showToast('เลือกอย่างน้อยหนึ่งกลุ่มก่อนบันทึก'); return; }
        }
        if (newVis === 'private') {
          newAllowed = $$('.aud-allow:checked', ov).map((c) => c.value);
          if (!newAllowed.includes(ownerId)) newAllowed.push(ownerId);
          newAllowed = Array.from(new Set(newAllowed));
        }
        const oldVis = item.visibility;
        item.visibility = newVis;
        item.groupIds = newGroups;
        item.allowedMemberIds = newAllowed;
        addAudit('content.audience', item.id, 'เปลี่ยนผู้ชม “' + item.title + '” เป็น ' + audienceLabel(item) +
          (newVis === 'groups' ? ' (' + newGroups.map(groupName).join(', ') + ')' : newVis === 'private' ? ' (' + newAllowed.length + ' คน)' : ''));
        persist(); closeSheet();
        showToast('เปลี่ยนผู้ชมจาก “' + (oldVis === 'private' ? 'เฉพาะผู้ที่เลือก' : oldVis === 'groups' ? 'เฉพาะกลุ่ม' : 'ทั้งตระกูล') + '” เป็น “' + audienceLabel(item) + '” แล้ว');
        refreshAfterAudienceChange(kind, item);
      });
    }
  });
}

function refreshAfterAudienceChange(kind, item) {
  if (kind === 'board') {
    if (state.route.name === 'board' && state.board.id === item.id) {
      if (!canViewContent(item)) { handleRoute(); return; }
      if (!canEditBoard(item) && state.board.mode === 'edit') { state.board.mode = 'view'; state.board.selectedId = null; }
      renderBoardScreen();
    } else if (state.route.name === 'boards') renderBoards();
  } else {
    if (state.route.name === 'story' && state.story.id === item.id) {
      if (!canViewStory(item)) { stopStoryPlayback(); handleRoute(); return; }
      if (!canEditStory(item)) state.story.studio = false;
      renderStoryScreen();
    } else if (state.route.name === 'stories') renderStories();
  }
}

/* ---------- invite / group-delete info sheets ---------- */
function openInviteSheet(mode) {
  const isAdmin = mode === 'create';
  if (isAdmin && !canInviteNewUsers()) { showToast('เฉพาะ Platform Super Admin เท่านั้นที่สร้าง/เชิญ User ได้'); return; }
  if (!isAdmin && !canRequestInvite()) { showToast('เฉพาะ Family Owner เท่านั้นที่ส่งคำขอเชิญได้'); return; }
  openSheet({
    title: isAdmin ? 'สร้าง/เชิญ User ใหม่' : 'ส่งคำขอเชิญให้ Platform Super Admin',
    body: '<label class="sheet-label" for="inviteEmail">อีเมลผู้ใช้ใหม่</label>' +
      '<input id="inviteEmail" class="sheet-input" type="email" inputmode="email" autocomplete="off" placeholder="name@example.test" maxlength="120">' +
      '<label class="sheet-label" for="inviteName">ชื่อที่ใช้แสดง / Member ที่จะผูก (ไม่บังคับ)</label>' +
      '<input id="inviteName" class="sheet-input" maxlength="60" placeholder="เช่น น้าสุนีย์">' +
      '<p class="sheet-note">' + (isAdmin
        ? 'Platform Super Admin เท่านั้นที่สร้างบัญชีและส่งคำเชิญได้ (override กฎเดิมใน SRS) · ลิงก์เชิญใช้ได้ครั้งเดียวและหมดอายุใน 7 วัน (ตัวอย่าง)'
        : 'Family Owner ส่งคำขอให้ Platform Super Admin อนุมัติ/สร้างบัญชี — ต้นแบบนี้บันทึกเป็นรายการคำขอเท่านั้น') + '</p>' +
      '<p class="sheet-error" id="inviteError" role="alert" hidden></p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button>' +
      '<button type="button" class="btn btn--primary" id="inviteSend">' + (isAdmin ? 'ส่งคำเชิญ' : 'ส่งคำขอ') + '</button></div>',
    mount: (ov) => {
      const email = $('#inviteEmail', ov), name = $('#inviteName', ov), err = $('#inviteError', ov);
      const send = () => {
        const val = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) { err.hidden = false; err.textContent = 'กรุณากรอกอีเมลให้ถูกต้อง'; email.focus(); return; }
        DATA.inviteRequests.unshift({
          id: uid('iq'), email: val, memberName: name.value.trim(), requestedBy: currentAccount().id,
          requestedAt: 'วันนี้', status: isAdmin ? 'invited' : 'pending_super_admin'
        });
        addAudit(isAdmin ? 'user.invite' : 'user.invite.request', val, isAdmin ? 'ส่งคำเชิญ User ใหม่ ' + val : 'ส่งคำขอเชิญ User ใหม่ ' + val);
        persist(); closeSheet(); renderMore();
        showToast(isAdmin ? 'ส่งคำเชิญให้ ' + val + ' แล้ว (ตัวอย่าง)' : 'ส่งคำขอเชิญให้ Platform Super Admin แล้ว');
      };
      $('#inviteSend', ov).addEventListener('click', send);
      email.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    }
  });
}

function openGroupDeleteInfo(groupId) {
  if (!canManageFamily()) { showToast('เฉพาะ Family Owner หรือ Platform Super Admin เท่านั้น'); return; }
  const g = groupById(groupId);
  if (!g) return;
  const refs = referencesForGroup(groupId);
  const body = refs.length
    ? '<p class="sheet-msg">ลบกลุ่ม “' + esc(g.name) + '” ไม่ได้ — ยังมีเนื้อหาอ้างอิงกลุ่มอยู่ ' + refs.length + ' รายการ ต้องย้ายหรือเปลี่ยนผู้ชม/ลบเนื้อหาเหล่านั้นก่อน</p>' +
      '<div class="ref-list">' + refs.map((r) => '<div class="ref-item"><span class="pill">' + esc(r.kind) + '</span><span>' + esc(r.title) + '</span></div>').join('') + '</div>' +
      '<p class="sheet-note">การลบกลุ่มไม่เคยลบ Member เนื้อหา หรือสื่อ · เมื่อลบได้จะลบถาวรเฉพาะกลุ่มที่ไม่มีเนื้อหาอ้างอิง และการนำ Member ออกจากกลุ่มมีผลทันที</p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ปิด</button></div>'
    : '<p class="sheet-msg">กลุ่ม “' + esc(g.name) + '” ไม่มีเนื้อหาอ้างอิง จึงลบแบบถาวรได้ การลบกลุ่มจะไม่ลบ Member เนื้อหา หรือสื่อ</p>' +
      '<p class="sheet-note">สมาชิกกลุ่ม: ' + esc(g.memberIds.map((id) => { const m = findMember(id); return m ? m.nickname : ''; }).filter(Boolean).join(' · ')) + ' · ในต้นแบบนี้แสดงเฉพาะผลการตรวจสอบ ไม่ได้ลบข้อมูลจริง</p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ปิด</button></div>';
  openSheet({ title: 'การลบกลุ่ม “' + g.name + '”', body: body });
}

/* ---------- core actions ---------- */
function handleMoreAction(action, el) {
  if (action === 'switch-account') {
    const id = el.dataset.account;
    const a = accountById(id);
    if (!a || id === state.settings.accountId) return true;
    state.settings.accountId = id;
    state.tree.editLayout = false; state.tree.selectedId = null; state.tree.resultsOpen = false;
    state.board.mode = 'view'; state.board.openInEdit = false; state.board.selectedId = null;
    state.story.studio = false; state.story.forceStudio = false;
    persist();
    handleRoute();
    showToast('สลับบัญชีสาธิตเป็น ' + a.displayName + ' · ' + roleSummaryShort(a), { duration: 4200 });
    return true;
  }
  if (action === 'create-invite') { openInviteSheet('create'); return true; }
  if (action === 'request-invite') { openInviteSheet('request'); return true; }
  if (action === 'group-delete-info') { openGroupDeleteInfo(el.dataset.group); return true; }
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
      title: 'รีเซ็ตข้อมูลตัวอย่าง?', message: 'ล้างข้อมูลที่บันทึกไว้ในเบราว์เซอร์นี้ (บอร์ด เรื่องเล่า ตำแหน่งผัง คำขอเชิญ Audit Log และการตั้งค่า รวมบัญชีสาธิตที่เลือก) แล้วกลับไปใช้ข้อมูลตัวอย่างเริ่มต้น', confirmLabel: 'รีเซ็ต', danger: true,
      onConfirm: () => { try { localStorage.removeItem(STORE_KEY); } catch (e) {} location.hash = '#/home'; location.reload(); }
    });
    return true;
  }
  return false;
}
