/* Our Roots prototype — Living Stories: film list, 35mm player, studio, publish */
'use strict';

/* ---------- helpers ---------- */
function storyTotalMs(s) { return (s.scenes || []).reduce((a, c) => a + (c.durationMs || 0), 0); }
function storyElapsedMs(s, st) {
  let t = 0;
  for (let i = 0; i < st.scene && i < s.scenes.length; i++) t += s.scenes[i].durationMs || 0;
  return t + st.elapsed;
}
function transitionLabel(t) {
  if (t === 'pan') return 'แพนภาพ (pan)';
  if (t === 'zoom') return 'ซูมเข้า (zoom)';
  return 'จาง (fade)';
}

/* ---------- stories list ---------- */
function storyCardHtml(s) {
  const draft = s.status !== 'published';
  const total = storyTotalMs(s);
  const members = (s.memberIds || []).map(findMember).filter(Boolean);
  const avatars = members.slice(0, 4).map((m) =>
    '<img src="' + portraitOf(m) + '" alt="' + esc(m.nickname) + '" title="' + esc(m.nickname) + '">').join('');
  const more = members.length > 4 ? '<span class="avatar-more">+' + (members.length - 4) + '</span>' : '';
  const tags = (s.tags || []).length
    ? '<div class="tag-row">' + s.tags.map((t) => '<span class="pill">#' + esc(t) + '</span>').join('') + '</div>'
    : '';
  const badge = draft
    ? '<span class="pill pill--draft">ร่าง · เฉพาะผู้แก้ไข</span>'
    : '<span class="pill pill--published">เผยแพร่</span>';
  return '<a class="story-card" href="#/stories/' + esc(s.id) + '">' +
    '<div class="film-cover">' +
      '<img src="' + scenic(s.cover.palette, s.cover.motif) + '" alt="">' +
      '<span class="film-cover__badge">' + badge + '</span>' +
      '<span class="film-cover__time">' + s.scenes.length + ' ฉาก · ' + fmtTime(total) + ' นาที</span>' +
    '</div>' +
    '<div class="story-card__body">' +
      '<h3>' + esc(s.title) + '</h3>' +
      '<p>' + esc(s.synopsis) + '</p>' +
      tags +
      '<div class="story-card__meta">' +
        audiencePill(s, 'pill--xs') +
        (avatars ? '<span class="avatar-stack">' + avatars + more + '</span>' : '') +
        (s.eventDate ? '<span>เหตุการณ์ ' + esc(fmtThaiDate(s.eventDate, { short: true })) + '</span>' : '') +
      '</div>' +
      '<p class="story-card__audience">' + esc(audienceDetail(s)) + '</p>' +
    '</div></a>';
}

function renderStories() {
  const acc = currentAccount();
  if (!isFamilyMember(acc)) {
    $('#app').innerHTML = '<section class="screen screen--scroll"><div class="wrap">' +
      '<div class="page-head"><div><div class="page-head__kicker">Living Stories</div><h1>เรื่องเล่ามีชีวิต</h1></div></div>' +
      '<div class="card restricted-card"><div class="restricted-card__icon"><svg class="icon" aria-hidden="true"><use href="#i-lock"/></svg></div>' +
      '<div><h2>เนื้อหาเรื่องเล่าถูกซ่อนตามขอบเขตสิทธิ์</h2><p>Platform Super Admin ที่ไม่ได้เป็นสมาชิกของ ' + esc(PROTO.FAMILY.name) +
      ' เห็นได้เฉพาะ metadata/สิทธิ์ ไม่เห็นเรื่องเล่า ข้อความ หรือภาพฉาก · จำนวนเรื่องเล่าในระบบ ' + DATA.stories.length + ' รายการ</p>' +
      '<a class="btn btn--primary" href="#/more">ไปที่ข้อมูลตระกูลและสิทธิ์</a></div></div></div></section>';
    return;
  }
  const stories = visibleStories();
  const editable = canCreateContent(acc);
  let html = '<section class="screen screen--scroll"><div class="wrap">' +
    '<div class="page-head"><div><div class="page-head__kicker">Living Stories</div><h1>เรื่องเล่ามีชีวิต</h1>' +
    '<p>เรื่องเล่าแบบฟิล์ม 35 มม. ที่ร้อยภาพ ข้อความ และเสียงบรรยายไว้ด้วยกัน — แตะเพื่อเปิดชมเหมือนฉายฟิล์มม้วนเก่า · คุณเห็นเฉพาะเรื่องเล่าที่ผู้ชมกำหนดให้คุณเข้าถึง</p></div>' +
    (editable
      ? '<button type="button" class="btn btn--primary" data-action="create-story"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>สร้างเรื่องเล่า</button>'
      : '<span class="pill pill--role"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>อ่านอย่างเดียว</span>') +
    '</div>';
  if (!stories.length) {
    html += '<div class="empty"><div class="empty__icon"><svg class="icon" aria-hidden="true"><use href="#i-film"/></svg></div><p>ยังไม่มีเรื่องเล่าที่คุณเข้าถึงได้</p></div>';
  } else {
    html += '<div class="stories-grid">' + stories.map(storyCardHtml).join('') + '</div>';
  }
  html += '<p class="sheet-note" style="margin-top:16px">' + (editable
    ? 'ฉบับร่างเห็นได้เฉพาะผู้ที่แก้ไขได้และจะยังไม่ปรากฏต่อผู้ชมจนกว่าจะกดเผยแพร่ · เรื่องเล่าเฉพาะกลุ่ม/เฉพาะผู้ที่เลือกจะแสดงตามผู้ชมเท่านั้น · ภาพในต้นแบบเป็นภาพวาดจำลองและไม่มีไฟล์เสียงจริง ระบบจึงไม่เล่นเสียงอัตโนมัติ'
    : 'คุณดูเรื่องเล่าได้อย่างเดียว: เห็นเฉพาะเรื่องเล่าที่เผยแพร่แล้วและผู้ชมอนุญาตให้คุณเข้าถึง · ฉบับร่างและเรื่องเล่าเฉพาะกลุ่ม/เฉพาะผู้ที่เลือกที่ไม่ถึงคุณจะไม่ปรากฏ') +
    '</p></div></section>';
  $('#app').innerHTML = html;
}

function createStory() {
  const acc = currentAccount();
  if (!canCreateContent(acc)) { showToast('บัญชีนี้ไม่มีสิทธิ์สร้างเรื่องเล่า — ต้องเป็น Editor หรือ Group Owner/Editor'); return; }
  const me = acc.memberId;
  const aud = defaultAudienceForNew();
  const s = {
    id: uid('s'), title: 'เรื่องเล่าใหม่ของครอบครัว', status: 'draft', ownerId: me,
    visibility: aud.visibility, groupIds: aud.groupIds, allowedMemberIds: aud.allowedMemberIds,
    synopsis: 'ร่างเรื่องเล่าใหม่ — จัดลำดับฉากในสตูดิโอ ตั้งชื่อ แล้วค่อยกดเผยแพร่ให้ครอบครัวชม',
    eventDate: { year: PROTO.TODAY.year, month: PROTO.TODAY.month, day: PROTO.TODAY.day },
    tags: ['ร่างใหม่'], cover: { palette: 'morning', motif: 'house' }, memberIds: [me],
    scenes: [
      { id: uid('sc'), media: { palette: 'morning', motif: 'house', alt: 'ฉากแรกของเรื่องเล่าใหม่' }, label: 'ฉากแรก', text: 'เริ่มเล่าความทรงจำแรกของเรื่องนี้ได้เลย', durationMs: 6000, transition: 'fade', audio: 'เสียงบรรยายจำลอง' },
      { id: uid('sc'), media: { palette: 'dusk', motif: 'house', alt: 'ฉากที่สองของเรื่องเล่าใหม่' }, label: 'ฉากที่สอง', text: 'พิมพ์ข้อความของฉากถัดไปตรงนี้ เพื่อชวนคนในครอบครัวย้อนนึกถึงวันเก่า ๆ', durationMs: 6000, transition: 'pan', audio: 'เสียงบรรยายจำลอง' }
    ]
  };
  DATA.stories.push(s);
  addAudit('story.create', s.id, 'สร้างเรื่องเล่า “' + s.title + '” (ร่าง) ผู้ชม: ' + audienceLabel(s) + (s.visibility === 'groups' ? ' (' + s.groupIds.map(groupName).join(', ') + ')' : ''));
  persist();
  state.story.forceStudio = true;
  location.hash = '#/stories/' + s.id;
  showToast('สร้างเรื่องเล่าใหม่ (ร่าง) แล้ว — ผู้ชม: ' + audienceLabel(s));
}

/* ---------- entering a story ---------- */
function enterStory(id) {
  stopStoryPlayback();
  const s = DATA.stories.find((x) => x.id === id);
  if (!s || !canViewStory(s)) {
    state.story.id = null;
    renderNotFound('ไม่พบเรื่องเล่านี้ อาจถูกลบไปแล้ว ยังไม่ถูกเผยแพร่ หรือคุณไม่มีสิทธิ์เข้าถึง');
    return;
  }
  const prev = state.story;
  const forceStudio = !!prev.forceStudio;
  const muted = prev ? prev.muted !== false : true;
  const volume = prev && typeof prev.volume === 'number' ? prev.volume : 0.7;
  state.story = {
    id: id, scene: 0, elapsed: 0, playing: false, muted: muted, volume: volume,
    studio: forceStudio && canEditStory(s), raf: 0, lastTs: 0, forceStudio: false
  };
  renderStoryScreen();
}

/* ---------- screen shell ---------- */
function renderStoryScreen() {
  const s = currentStory();
  if (!s) { renderNotFound('ไม่พบเรื่องเล่านี้'); return; }
  const st = state.story;
  const editing = canEditStory(s);
  if (!editing) st.studio = false;
  const draft = s.status !== 'published';
  const total = storyTotalMs(s);
  let html = '<section class="screen screen--scroll"><div class="story-screen" data-story-id="' + esc(s.id) + '">' +
    '<div class="story-top">' +
      '<a class="icon-btn icon-btn--plain" href="#/stories" aria-label="กลับไปหน้าเรื่องเล่า"><svg class="icon" aria-hidden="true"><use href="#i-back"/></svg></a>' +
      '<div class="story-top__title"><h1>' + esc(s.title) + '</h1>' +
        '<div class="story-top__meta">' +
          (draft ? '<span class="pill pill--draft">ร่าง</span>' : '<span class="pill pill--published">เผยแพร่</span>') +
          audiencePill(s) +
          '<span>' + s.scenes.length + ' ฉาก · ' + fmtTime(total) + ' นาที</span>' +
          (s.eventDate ? '<span>' + esc(fmtThaiDate(s.eventDate, { short: true })) + '</span>' : '') +
          (!editing ? '<span class="pill pill--role"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>อ่านอย่างเดียว</span>' : '') +
        '</div>' +
        (!editing ? '<p class="story-top__aud">ผู้ชม: ' + esc(audienceDetail(s)) + '</p>' : '') +
      '</div>' +
      '<div class="story-top__actions">' +
      (editing
        ? '<button type="button" class="btn btn--sm btn--outline" data-action="story-audience" aria-label="ตั้งค่าผู้ชมเรื่องเล่า"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>ผู้ชม</button>' +
          '<button type="button" class="btn btn--sm ' + (st.studio ? 'btn--primary' : 'btn--outline') + '" data-action="story-studio-toggle">' + (st.studio ? 'ดูตัวอย่าง' : 'สตูดิโอ') + '</button>'
        : '') +
      '</div>' +
    '</div>';

  if (draft && editing) {
    html += '<div class="draft-banner" role="status"><span><strong>ฉบับร่าง</strong> — ร่างเห็นได้เฉพาะผู้ที่แก้ไขได้ และผู้ชมจะยังไม่เห็นเรื่องนี้จนกว่าจะกดเผยแพร่</span>' +
      '<button type="button" class="btn btn--gold btn--sm" data-action="story-publish">เผยแพร่เรื่องเล่า</button></div>';
  }
  if (st.studio && editing) html += renderStoryStudio(s);
  else html += renderStoryPlayer(s);
  html += '</div></section>';
  $('#app').innerHTML = html;
  if (!(st.studio && editing)) syncStorySceneUi(true, false);
}

/* ---------- player ---------- */
function renderStoryPlayer(s) {
  const st = state.story;
  const total = storyTotalMs(s);
  return '<div class="film" id="film">' +
      '<div class="film__perfs" aria-hidden="true"></div>' +
      '<div class="film__frame" id="filmFrame"></div>' +
      '<div class="film__perfs" aria-hidden="true"></div>' +
    '</div>' +
    '<div class="scene-progress" role="group" aria-label="ความคืบหน้าของแต่ละฉาก">' +
      s.scenes.map((sc, i) =>
        '<button type="button" class="scene-progress__seg" data-action="story-seek" data-index="' + i + '" aria-label="ไปยังฉากที่ ' + (i + 1) + ': ' + esc(sc.label) + '">' +
          '<span class="scene-progress__fill" data-fill="' + i + '"></span></button>').join('') +
    '</div>' +
    '<div class="transport">' +
      '<button type="button" class="icon-btn" id="storyPrev" data-action="story-prev" aria-label="ฉากก่อนหน้า"><svg class="icon" aria-hidden="true"><use href="#i-prev"/></svg></button>' +
      '<button type="button" class="play-btn" id="storyPlay" data-action="story-play" aria-label="เล่นเรื่องเล่า"><svg class="icon" aria-hidden="true"><use id="playIcon" href="#i-play"/></svg></button>' +
      '<button type="button" class="icon-btn" id="storyNext" data-action="story-next" aria-label="ฉากถัดไป"><svg class="icon" aria-hidden="true"><use href="#i-skipnext"/></svg></button>' +
      '<button type="button" class="icon-btn" id="storyMute" data-action="story-mute" aria-label="เสียงบรรยาย" aria-pressed="false"><svg class="icon" aria-hidden="true"><use id="muteIcon" href="#i-mute"/></svg></button>' +
      '<label class="vol"><span class="sr-only">ระดับเสียงบรรยาย</span><svg class="icon" aria-hidden="true"><use href="#i-volume"/></svg>' +
        '<input id="storyVol" type="range" min="0" max="100" step="5" value="' + Math.round(st.volume * 100) + '"></label>' +
      '<span class="time" id="storyTime">' + fmtTime(storyElapsedMs(s, st)) + ' / ' + fmtTime(total) + '</span>' +
    '</div>' +
    '<p class="audio-note" id="audioNote"></p>' +
    '<div class="transcript" id="storyTranscript"></div>' +
    '<ol class="scene-strip" id="sceneStrip" aria-label="รายการฉาก">' +
      s.scenes.map((sc, i) =>
        '<li><button type="button" class="scene-thumb' + (i === st.scene ? ' is-active' : '') + '" data-action="story-seek" data-index="' + i + '" aria-label="ฉากที่ ' + (i + 1) + ': ' + esc(sc.label) + '">' +
          '<img src="' + scenic(sc.media.palette, sc.media.motif) + '" alt="">' +
          '<span>' + (i + 1) + '. ' + esc(sc.label) + '</span></button></li>').join('') +
    '</ol>' +
    (canEditStory(s)
      ? '<p class="sheet-note" style="padding:0 16px">อยากจัดลำดับฉาก เปลี่ยนชื่อ ตั้งค่าผู้ชม หรือเผยแพร่? กด “สตูดิโอ” หรือ “ผู้ชม” ที่มุมขวาบน</p>'
      : '');
}

function storyFrameHtml(s, idx) {
  const sc = s.scenes[idx];
  const alt = sc.media && sc.media.alt ? sc.media.alt : sc.label;
  return '<img src="' + scenic(sc.media.palette, sc.media.motif) + '" alt="' + esc(alt) + '">' +
    '<div class="film__vignette"></div>' +
    '<span class="film__count">ฉาก ' + (idx + 1) + ' / ' + s.scenes.length + '</span>' +
    '<p class="film__caption">' + esc(sc.text) + '</p>';
}

function audioNoteHtml() {
  const st = state.story;
  if (st.muted) {
    return '<svg class="icon" aria-hidden="true"><use href="#i-mute"/></svg>' +
      '<span>เสียงปิดอยู่ — เรื่องเล่าจะไม่เล่นเสียงอัตโนมัติ กดปุ่มลำโพงเพื่อเปิดเสียงบรรยายจำลอง (ต้นแบบนี้ยังไม่มีไฟล์เสียงจริง)</span>';
  }
  return '<svg class="icon" aria-hidden="true"><use href="#i-volume"/></svg>' +
    '<span>เปิดเสียงบรรยายจำลองที่ระดับ ' + Math.round(st.volume * 100) + '% — ต้นแบบนี้ยังไม่มีไฟล์เสียงจริง จึงแสดงข้อความถอดความแทนเสียง</span>';
}

function updateAudioUi() {
  const st = state.story;
  const soundOn = !st.muted;
  const btn = $('#storyMute');
  if (btn) {
    btn.classList.toggle('is-on', soundOn);
    btn.setAttribute('aria-pressed', String(soundOn));
  }
  const icon = $('#muteIcon');
  if (icon) icon.setAttribute('href', soundOn ? '#i-volume' : '#i-mute');
  const note = $('#audioNote');
  if (note) note.innerHTML = audioNoteHtml();
  const vol = $('#storyVol');
  if (vol && Math.abs(Number(vol.value) - Math.round(st.volume * 100)) > 0.5) vol.value = String(Math.round(st.volume * 100));
}

function updatePlayButton() {
  const st = state.story;
  const use = $('#playIcon');
  if (use) use.setAttribute('href', st.playing ? '#i-pause' : '#i-play');
  const btn = $('#storyPlay');
  if (btn) btn.setAttribute('aria-label', st.playing ? 'หยุดชั่วคราว' : 'เล่นเรื่องเล่า');
  const frame = $('#filmFrame');
  if (frame) frame.classList.toggle('is-playing', !!st.playing);
}

function updateStoryProgressDom() {
  const s = currentStory(); const st = state.story;
  if (!s) return;
  s.scenes.forEach((sc, i) => {
    const fill = document.querySelector('.scene-progress__fill[data-fill="' + i + '"]');
    if (!fill) return;
    let pct = 0;
    if (i < st.scene) pct = 100;
    else if (i === st.scene) pct = clamp((st.elapsed / (sc.durationMs || 1)) * 100, 0, 100);
    fill.style.width = pct.toFixed(1) + '%';
  });
  const time = $('#storyTime');
  if (time) time.textContent = fmtTime(storyElapsedMs(s, st)) + ' / ' + fmtTime(storyTotalMs(s));
}

function updateStoryFrame(restart) {
  const s = currentStory(); const st = state.story;
  if (!s || !s.scenes.length) return;
  st.scene = clamp(st.scene, 0, s.scenes.length - 1);
  const sc = s.scenes[st.scene];
  const frame = $('#filmFrame');
  if (frame) {
    if (restart) frame.innerHTML = storyFrameHtml(s, st.scene);
    frame.style.setProperty('--dur', (sc.durationMs || 5000) + 'ms');
    frame.classList.toggle('is-playing', !!st.playing);
  }
  const tr = $('#storyTranscript');
  if (tr) {
    tr.innerHTML = '<strong>คำบรรยาย / ถอดความ · ฉากที่ ' + (st.scene + 1) + ' จาก ' + s.scenes.length + '</strong>' + esc(sc.text);
  }
  const strip = $('#sceneStrip');
  if (strip) {
    $$('.scene-thumb', strip).forEach((b, i) => {
      const on = i === st.scene;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  const prev = $('#storyPrev'); if (prev) prev.disabled = st.scene <= 0;
  const next = $('#storyNext'); if (next) next.disabled = st.scene >= s.scenes.length - 1;
  $$('.scene-progress__seg').forEach((b, i) => {
    if (i === st.scene) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}

function scrollStripToActive() {
  const strip = $('#sceneStrip');
  if (!strip) return;
  const active = $('.scene-thumb.is-active', strip);
  if (!active) return;
  const sRect = strip.getBoundingClientRect();
  const aRect = active.getBoundingClientRect();
  const delta = (aRect.left + aRect.width / 2) - (sRect.left + sRect.width / 2);
  if (Math.abs(delta) < 4) return;
  const behavior = redMot() ? 'auto' : 'smooth';
  if (typeof strip.scrollBy === 'function') strip.scrollBy({ left: delta, behavior: behavior });
  else strip.scrollLeft += delta;
}

function syncStorySceneUi(restartFrame, scrollStrip) {
  updateStoryFrame(!!restartFrame);
  updateStoryProgressDom();
  updatePlayButton();
  updateAudioUi();
  if (scrollStrip) scrollStripToActive();
}

/* ---------- playback (simulated, never autoplays audio) ---------- */
function stopStoryPlayback() {
  const st = state.story;
  if (!st) return;
  if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
  st.lastTs = 0;
  if (st.playing) {
    st.playing = false;
    updatePlayButton();
  }
}

function startStoryPlay() {
  const s = currentStory(); const st = state.story;
  if (!s || !s.scenes.length) return;
  const last = s.scenes.length - 1;
  if (st.scene >= last && st.elapsed >= (s.scenes[last].durationMs || 0) - 40) {
    /* เล่นจบแล้วกดเล่นอีกครั้ง: เริ่มจากฉากแรก */
    st.scene = 0; st.elapsed = 0; st.playing = true;
    syncStorySceneUi(true, true);
  } else {
    st.playing = true;
    updatePlayButton();
  }
  st.lastTs = 0;
  if (st.raf) cancelAnimationFrame(st.raf);
  const runId = st.id;
  const step = (ts) => {
    const S = state.story;
    const story = currentStory();
    if (!S || !S.playing || S.id !== runId || !story) return;
    if (!S.lastTs) S.lastTs = ts;
    const dt = Math.min(250, Math.max(0, ts - S.lastTs));
    S.lastTs = ts;
    const sc = story.scenes[S.scene];
    if (!sc) { stopStoryPlayback(); return; }
    S.elapsed += dt;
    if (S.elapsed >= (sc.durationMs || 0)) {
      if (S.scene < story.scenes.length - 1) {
        S.scene += 1; S.elapsed = 0;
        syncStorySceneUi(true, true);
      } else {
        S.elapsed = sc.durationMs || 0;
        stopStoryPlayback();
        updateStoryProgressDom();
        return;
      }
    } else {
      updateStoryProgressDom();
    }
    S.raf = requestAnimationFrame(step);
  };
  st.raf = requestAnimationFrame(step);
}

function storySeek(index) {
  const s = currentStory(); const st = state.story;
  if (!s || !s.scenes.length) return;
  const i = clamp(parseInt(index, 10) || 0, 0, s.scenes.length - 1);
  st.scene = i; st.elapsed = 0; st.lastTs = 0;
  syncStorySceneUi(true, true);
}

/* ---------- studio ---------- */
function renderStoryStudio(s) {
  let html = '<div class="studio">' +
    '<p class="studio-note"><strong>โหมดสตูดิโอ:</strong> สลับลำดับฉากด้วยปุ่มลูกศร แล้วกด “ดูตัวอย่าง” เพื่อชมแบบฟิล์ม — เรื่องที่เป็นร่างจะยังไม่ปรากฏให้ผู้ชมจนกว่าจะเผยแพร่</p>' +
    '<div class="studio-audience card"><div><strong>ผู้ชม: ' + esc(audienceLabel(s)) + '</strong><small>' + esc(audienceDetail(s)) +
      ' · เปลี่ยนได้ว่าให้ทั้งตระกูล เฉพาะกลุ่ม หรือเฉพาะผู้ที่เลือก</small></div>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-action="story-audience"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg>ตั้งค่าผู้ชม</button></div>';
  html += s.scenes.map((sc, i) => {
    const first = i === 0, last = i === s.scenes.length - 1;
    const secs = Math.round((sc.durationMs || 0) / 100) / 10;
    return '<div class="scene-row' + (first ? ' is-first' : '') + (last ? ' is-last' : '') + '">' +
      '<img src="' + scenic(sc.media.palette, sc.media.motif) + '" alt="' + esc(sc.media.alt || sc.label) + '">' +
      '<div class="scene-row__body">' +
        '<strong>' + (i + 1) + '. ' + esc(sc.label) + '</strong>' +
        '<small>' + esc(sc.text) + '</small>' +
        '<div class="scene-row__meta">' +
          '<span class="pill pill--soon">' + secs + ' วินาที</span>' +
          '<span class="pill pill--soon">' + transitionLabel(sc.transition) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="scene-row__actions">' +
        '<button type="button" class="order-btn" data-action="story-scene-up" data-index="' + i + '" aria-label="เลื่อนฉากที่ ' + (i + 1) + ' ขึ้นไปก่อนหน้า"' + (first ? ' disabled' : '') + '><svg class="icon" aria-hidden="true"><use href="#i-up"/></svg></button>' +
        '<button type="button" class="order-btn" data-action="story-scene-down" data-index="' + i + '" aria-label="เลื่อนฉากที่ ' + (i + 1) + ' ลงไปถัดไป"' + (last ? ' disabled' : '') + '><svg class="icon" aria-hidden="true"><use href="#i-down"/></svg></button>' +
      '</div>' +
    '</div>';
  }).join('');
  html += '<div class="studio-actions">' +
      '<button type="button" class="btn btn--ghost btn--sm" data-action="story-rename"><svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg>เปลี่ยนชื่อเรื่องเล่า</button>' +
      '<button type="button" class="btn btn--outline btn--sm" data-action="story-studio-toggle"><svg class="icon" aria-hidden="true"><use href="#i-play"/></svg>ดูตัวอย่างในโหมดฟิล์ม</button>' +
      (s.status === 'draft'
        ? '<button type="button" class="btn btn--gold btn--sm" data-action="story-publish"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>เผยแพร่เรื่องเล่า</button>'
        : '') +
    '</div>' +
    '<p class="sheet-note">ในต้นแบบนี้สาธิตการสลับลำดับฉาก การเปลี่ยนชื่อ และการเผยแพร่ — ยังไม่มีการแก้ข้อความ เพิ่ม–ลบฉาก หรืออัปโหลดสื่อจริง</p>' +
    '</div>';
  return html;
}

/* ---------- rename / publish sheets ---------- */
function openStoryRename(storyId) {
  const s = DATA.stories.find((x) => x.id === storyId);
  if (!s) return;
  if (!canEditStory(s)) { showToast('บัญชีนี้แก้ไขเรื่องเล่านี้ไม่ได้'); return; }
  openSheet({
    title: 'เปลี่ยนชื่อเรื่องเล่า',
    body: '<label class="sheet-label" for="storyTitleInput">ชื่อเรื่องเล่า</label>' +
      '<input id="storyTitleInput" class="sheet-input" maxlength="60" value="' + esc(s.title) + '">' +
      '<p class="sheet-note">ชื่อจะแสดงบนปกฟิล์มและหัวเรื่อง (ไม่เกิน 60 ตัวอักษร)</p>' +
      '<div class="sheet-actions"><button type="button" class="btn btn--ghost" data-close>ยกเลิก</button>' +
      '<button type="button" class="btn btn--primary" id="storyTitleSave">บันทึกชื่อ</button></div>',
    mount: (ov) => {
      const inp = $('#storyTitleInput', ov);
      const save = () => {
        const val = inp.value.trim();
        if (!val) { inp.focus(); showToast('กรุณาพิมพ์ชื่อเรื่องเล่าก่อนบันทึก'); return; }
        const target = DATA.stories.find((x) => x.id === storyId);
        if (!target) { closeSheet(); return; }
        const oldTitle = target.title;
        target.title = val;
        addAudit('story.rename', target.id, 'เปลี่ยนชื่อเรื่องเล่า “' + oldTitle + '” เป็น “' + val + '”');
        persist();
        closeSheet();
        if (state.route.name === 'story' && state.story.id === storyId) renderStoryScreen();
        else renderStories();
        showToast('เปลี่ยนชื่อเรื่องเล่าแล้ว');
      };
      $('#storyTitleSave', ov).addEventListener('click', save);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
      setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 30);
    }
  });
}

function openStoryPublish(storyId) {
  const s = DATA.stories.find((x) => x.id === storyId);
  if (!s) return;
  if (!canEditStory(s)) { showToast('บัญชีนี้เผยแพร่เรื่องเล่านี้ไม่ได้'); return; }
  if (s.status === 'published') { showToast('เรื่องเล่านี้เผยแพร่แล้ว'); return; }
  const vis = s.visibility || 'family';
  const who = vis === 'groups' ? 'สมาชิกในกลุ่ม ' + groupIdsOf(s).map(groupName).join(' + ') + ' ที่มีสิทธิ์เข้าชม'
    : vis === 'private' ? 'เฉพาะเจ้าของและผู้ที่เลือกไว้ (allowlist) เท่านั้น — ไม่ปรากฏใน search, On This Day หรือการแจ้งเตือน'
    : 'สมาชิกทุกคนในตระกูลที่มีสิทธิ์เข้าชม รวมถึงผู้ชม (Viewer)';
  openConfirm({
    title: 'เผยแพร่เรื่องเล่านี้?',
    message: 'เรื่อง “' + s.title + '” (ผู้ชม: ' + audienceLabel(s) + ') จะปรากฏให้' + who + 'เปิดดูได้ทันที — ฉบับร่างจะกลายเป็นเผยแพร่',
    confirmLabel: 'เผยแพร่เรื่องเล่า',
    danger: false,
    onConfirm: () => {
      const target = DATA.stories.find((x) => x.id === storyId);
      if (!target) return;
      target.status = 'published';
      addAudit('story.publish', target.id, 'เผยแพร่เรื่องเล่า “' + target.title + '” ผู้ชม: ' + audienceLabel(target));
      persist();
      if (state.route.name === 'story' && state.story.id === storyId) {
        stopStoryPlayback();
        renderStoryScreen();
      } else {
        renderStories();
      }
      showToast('เผยแพร่เรื่องเล่าแล้ว — ผู้ชมเปิดชมได้ทันที', { duration: 3600 });
    }
  });
}

/* ---------- actions ---------- */
function handleStoryAction(action, el) {
  if (action === 'create-story') { createStory(); return true; }
  if (!action || action.indexOf('story-') !== 0) return false;
  const st = state.story;
  const s = currentStory();

  if (action === 'story-studio-toggle') {
    if (!s) return true;
    if (!canEditStory(s)) { showToast('บัญชีนี้แก้ไขเรื่องเล่านี้ไม่ได้ — ดูได้อย่างเดียว'); return true; }
    stopStoryPlayback();
    st.studio = !st.studio;
    renderStoryScreen();
    return true;
  }
  if (!s) return true;
  if (action === 'story-audience') {
    if (!canEditStory(s)) { showToast('บัญชีนี้เปลี่ยนผู้ชมเรื่องเล่านี้ไม่ได้'); return true; }
    openAudienceSheet('story', s.id);
    return true;
  }

  if (action === 'story-play') {
    if (st.playing) { stopStoryPlayback(); updateStoryProgressDom(); }
    else startStoryPlay();
    return true;
  }
  if (action === 'story-prev') {
    if (st.scene > 0) storySeek(st.scene - 1);
    return true;
  }
  if (action === 'story-next') {
    if (st.scene < s.scenes.length - 1) storySeek(st.scene + 1);
    return true;
  }
  if (action === 'story-seek') {
    storySeek(el.dataset.index);
    return true;
  }
  if (action === 'story-mute') {
    st.muted = !st.muted;
    updateAudioUi();
    return true;
  }
  if (action === 'story-scene-up' || action === 'story-scene-down') {
    if (!canEditStory(s)) { showToast('บัญชีนี้จัดลำดับฉากไม่ได้'); return true; }
    const i = parseInt(el.dataset.index, 10);
    const j = action === 'story-scene-up' ? i - 1 : i + 1;
    if (!(i >= 0 && i < s.scenes.length) || j < 0 || j >= s.scenes.length) return true;
    const tmp = s.scenes[i]; s.scenes[i] = s.scenes[j]; s.scenes[j] = tmp;
    persist();
    renderStoryScreen();
    const row = $$('.scene-row')[j];
    const target = row ? row.querySelector('.order-btn:not([disabled])') : null;
    if (target) target.focus();
    showToast('ย้ายฉากที่ ' + (i + 1) + ' ไปเป็นลำดับที่ ' + (j + 1) + ' แล้ว');
    return true;
  }
  if (action === 'story-rename') {
    if (!canEditStory(s)) { closeSheet(); return true; }
    openStoryRename(s.id);
    return true;
  }
  if (action === 'story-publish') {
    if (!canEditStory(s)) { closeSheet(); return true; }
    openStoryPublish(s.id);
    return true;
  }
  return true;
}

/* ---------- input wiring (volume slider is re-created on every render) ---------- */
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t || t.id !== 'storyVol') return;
  const v = clamp((Number(t.value) || 0) / 100, 0, 1);
  state.story.volume = v;
  updateAudioUi();
});
