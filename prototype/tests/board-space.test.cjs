/* Functional checks for the local HTML mock. No backend or external packages. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture() {
  const saved = new Map(), notices = [], badge = { textContent: '' };
  const context = {
    console, URLSearchParams, setTimeout, clearTimeout, AbortController,
    document: { querySelector: (selector) => selector === '#spaceSaveStatus' ? badge : null, querySelectorAll: () => [], documentElement: { classList: { toggle() {} } } },
    localStorage: { getItem: (key) => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) },
    location: { hash: '#/boards' }, addEventListener() {}, matchMedia: () => ({ matches: false })
  };
  context.window = context;
  vm.createContext(context);
  for (const file of ['media.js', 'data.js', 'app-core.js', 'app-boards.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
  }
  context.notices = notices;
  vm.runInContext('showToast = (message) => notices.push(message); loadData(); state.board.id = "b1";', context);
  const run = (source) => vm.runInContext(source, context);
  const actor = (id) => run('state.settings.accountId = ' + JSON.stringify(id));
  const object = (id, owner = 'm5') => ({ id, type: 'text', createdBy: owner, x: 60, y: 80, w: 180, h: 80, rotation: 0, zIndex: 1, locked: false, payload: { text: id } });
  return { context, run, actor, object, notices, saved, badge };
}

test('Family Viewer sees shared boards and can create/contribute without Story editing rights', () => {
  const f = fixture(); f.actor('u5');
  assert.equal(f.run('visibleBoards().length'), 4);
  assert.equal(f.run('DATA.boards.every(b => b.visibility === "family" && !b.groupIds.length && !b.allowedMemberIds.length)'), true);
  assert.equal(f.run('canCreateBoard() && canEditBoard(currentBoard())'), true);
  assert.equal(f.run('canEditStory(DATA.stories[0])'), false);
});

test('creator controls every object; contributors control only their own', () => {
  const f = fixture(); f.actor('u2');
  assert.equal(f.run('currentBoard().objects.every(o => canEditBoardObject(currentBoard(), o))'), true);
  f.actor('u5');
  assert.equal(f.run('canEditBoardObject(currentBoard(), currentBoard().objects.find(o => o.id === "o5"))'), true);
  assert.equal(f.run('canEditBoardObject(currentBoard(), currentBoard().objects.find(o => o.id === "o1"))'), false);
});

test('Family Owner arranges other boards without gaining object or board deletion rights', () => {
  const f = fixture(); f.actor('u1');
  assert.equal(f.run('canArrangeBoard(currentBoard())'), true);
  assert.equal(f.run('canManageBoard(currentBoard())'), false);
  assert.equal(f.run('canEditBoardObject(currentBoard(), currentBoard().objects[0])'), false);
  f.actor('u3'); assert.equal(f.run('canArrangeBoard(currentBoard())'), false);
  f.actor('u2'); assert.equal(f.run('canArrangeBoard(currentBoard()) && canManageBoard(currentBoard())'), true);
});

test('non-member Super Admin and inactive accounts cannot use Family board actions', () => {
  const f = fixture(); f.actor('u9');
  assert.equal(f.run('canViewBoard(currentBoard()) || canCreateBoard() || canArrangeBoard(currentBoard())'), false);
  f.actor('u5'); f.run('currentAccount().status = "inactive"');
  assert.equal(f.run('canEditBoard(currentBoard()) || canCreateBoard()'), false);
});

test('model rejects foreign edits and deletion atomically even when UI is bypassed', () => {
  const f = fixture(); f.actor('u5');
  const before = f.run('JSON.stringify(currentBoard().objects)');
  assert.equal(f.run('mutateBoardObjects(objects => { objects[0].x += 50; objects.find(o => o.id === "o5").x += 50; })'), false);
  assert.equal(f.run('JSON.stringify(currentBoard().objects)'), before);
  assert.equal(f.run('mutateBoardObjects(objects => objects.splice(0, 1))'), false);
  assert.equal(f.run('JSON.stringify(currentBoard().objects)'), before);
});

test('object author cannot be forged or reassigned', () => {
  const f = fixture(); f.actor('u5'); f.context.newObject = f.object('new-own');
  assert.equal(f.run('mutateBoardObjects(objects => objects.push(newObject))'), true);
  assert.equal(f.run('mutateBoardObjects(objects => { objects.find(o => o.id === "new-own").createdBy = "m9"; })'), false);
  f.context.forged = f.object('forged', 'm10');
  assert.equal(f.run('mutateBoardObjects(objects => objects.push(forged))'), false);
});

test('rotated object corners remain in bounds after extreme moves and resizing', () => {
  const f = fixture();
  for (const rotation of [0, 15, 45, 90, 135, 180, 270, -30]) {
    for (const position of [-1e6, 1e6]) {
      f.context.candidate = { ...f.object('bounds'), x: position, y: -position, w: 20000, h: 12000, rotation };
      const result = f.run('keepObjectInsideBoard(candidate, currentBoard())'), frame = f.run('currentBoard().frame');
      const a = rotation * Math.PI / 180;
      const ex = (Math.abs(Math.cos(a)) * result.w + Math.abs(Math.sin(a)) * result.h) / 2;
      const ey = (Math.abs(Math.sin(a)) * result.w + Math.abs(Math.cos(a)) * result.h) / 2;
      const cx = result.x + result.w / 2, cy = result.y + result.h / 2;
      assert.ok(cx - ex >= 17.99 && cy - ey >= 17.99);
      assert.ok(cx + ex <= frame.w - 17.99 && cy + ey <= frame.h - 17.99);
    }
  }
});

test('minimum frame size contains existing objects without moving peer contributions', () => {
  const f = fixture(), before = f.run('JSON.stringify(currentBoard().objects)');
  const size = f.run('minimumFrameSize(currentBoard())');
  assert.ok(size.w >= 480 && size.h >= 360);
  assert.equal(f.run('JSON.stringify(currentBoard().objects)'), before);
});

test('undo/redo touches only this actor’s command and preserves other contributions', () => {
  const f = fixture(); f.context.first = f.object('first', 'm5'); f.context.second = f.object('second', 'm9');
  f.actor('u5'); assert.equal(f.run('mutateBoardObjects(objects => objects.push(first))'), true);
  f.actor('u3'); assert.equal(f.run('mutateBoardObjects(objects => objects.push(second))'), true);
  f.actor('u5'); assert.equal(f.run('boardUndo()'), true);
  assert.equal(f.run('currentBoard().objects.some(o => o.id === "first")'), false);
  assert.equal(f.run('currentBoard().objects.some(o => o.id === "second")'), true);
  assert.equal(f.run('boardRedo()'), true);
  assert.equal(f.run('currentBoard().objects.some(o => o.id === "first")'), true);
});

test('undo refuses to overwrite a newer edit by the board creator', () => {
  const f = fixture(); f.context.first = f.object('first');
  f.actor('u5'); f.run('mutateBoardObjects(objects => objects.push(first))');
  f.actor('u2'); f.run('mutateBoardObjects(objects => { objects.find(o => o.id === "first").payload.text = "newer owner edit"; })');
  f.actor('u5'); assert.equal(f.run('boardUndo()'), false);
  assert.equal(f.run('currentBoard().objects.find(o => o.id === "first").payload.text'), 'newer owner edit');
});

test('offline blocks mutations and undo without changing the board', () => {
  const f = fixture(); f.actor('u5'); f.context.first = f.object('first');
  f.run('mutateBoardObjects(objects => objects.push(first)); state.settings.simulateOffline = true');
  const before = f.run('JSON.stringify(currentBoard().objects)');
  assert.equal(f.run('mutateBoardObjects(objects => { objects.find(o => o.id === "first").x += 24; })'), false);
  assert.equal(f.run('boardUndo()'), false);
  assert.equal(f.run('JSON.stringify(currentBoard().objects)'), before);
});

test('persistence failure is visible instead of claiming successful saving', () => {
  const f = fixture(); f.context.localStorage.setItem = () => { throw new Error('QuotaExceeded'); };
  f.run('saveBoardChange(currentBoard())');
  assert.equal(f.badge.textContent, 'ยังเก็บได้เฉพาะหน้านี้');
  assert.ok(f.notices.some((text) => text.includes('ยังไม่บันทึก')));
});

test('saved frame positions and object authors survive reload', () => {
  const f = fixture(); f.actor('u5'); f.context.first = f.object('persisted');
  f.run('mutateBoardObjects(objects => objects.push(first)); currentBoard().frame.x = 777; persist(); loadData(); state.board.id = "b1"');
  assert.equal(f.run('currentBoard().frame.x'), 777);
  assert.equal(f.run('currentBoard().objects.find(o => o.id === "persisted").createdBy'), 'm5');
});

test('new board placement avoids existing frames, including manually moved boards', () => {
  const f = fixture();
  const candidate = f.run('nextBoardFrame(DATA.boards)');
  const boards = f.run('DATA.boards');
  assert.ok(boards.every((b) => candidate.x + candidate.w <= b.frame.x || b.frame.x + b.frame.w <= candidate.x || candidate.y + candidate.h <= b.frame.y || b.frame.y + b.frame.h <= candidate.y));
});

test('object labels and text remain escaped and arbitrary image URLs are not used', () => {
  const f = fixture();
  f.context.example = { ...f.object('unsafe'), payload: { text: '<script>alert(1)</script>' } };
  const text = f.run('objectHtml(example, currentBoard(), true)');
  assert.ok(text.includes('&lt;script&gt;'));
  assert.ok(!text.includes('<script>'));
  f.context.example.type = 'photo'; f.context.example.payload = { src: 'javascript:alert(1)', caption: '<img onerror=alert(1)>' };
  const photo = f.run('objectHtml(example, currentBoard(), true)');
  assert.ok(!photo.includes('javascript:'));
  assert.ok(photo.includes('&lt;img'));
});
