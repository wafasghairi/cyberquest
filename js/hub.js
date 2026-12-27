/* CyberQuest: hub: map + the selected world's missions in the Ops window.
   The world panel shows, from top to bottom: the world, its progress, ONE clear "next mission" button,
   then every mission of the world as a numbered path. */
CQ.hub = (() => {
  const esc = s => CQ.ui.esc(s);
  const t = (k, v) => CQ.i18n.t(k, v);
  const P = () => CQ.progress;
  const st = () => CQ.state.get();

  const worldName = w => CQ.i18n.maybe('world.' + w.n + '.name', w.name);
  const worldTag = w => CQ.i18n.maybe('world.' + w.n + '.tag', w.tagline);
  const level = l => CQ.i18n.maybe('level.' + l, l);
  const chip = (text, cls) => '<span class="tag-chip' + (cls ? ' ' + cls : '') + '">' + esc(text) + '</span>';

  /* The small labels under a mission name: level, minutes, XP (and the pass mark of a boss). */
  function chips(m) {
    return (m.level ? chip(level(m.level)) : '') + chip(t('m.min', { n: m.minutes })) + chip(t('m.xp', { n: m.xp }), 'xp') +
      (m.boss ? chip(t('m.pass', { n: P().PASS_MARK }), 'boss') : '');
  }

  /* One mission as a row: a numbered circle (a tick once done, a lock while closed), its name, its labels, its state. */
  function missionRow(m, i, next) {
    const rec = st().missions[m.id];
    const open = P().missionUnlocked(m.id);
    const cls = rec ? 'is-done' : !open ? 'is-locked' : next && next.id === m.id ? 'is-next' : 'is-open';
    const num = rec ? CQ.art.icon('check') : !open ? CQ.art.icon('lock') : m.boss ? esc(t('m.boss')) : String((i || 0) + 1);
    const state = rec ? t('m.best', { n: rec.best }) : open ? t('m.ready') : t('m.locked');
    const meta = open ? chips(m) : '<span class="muted small">' + esc(t('m.unlockPrev')) + '</span>';
    return '<li><button type="button" class="mission-btn ' + cls + (m.boss ? ' is-boss' : '') + '" data-mission="' + esc(m.id) + '"' + (open ? '' : ' disabled') + '>' +
      '<span class="mission-num" aria-hidden="true">' + num + '</span>' +
      '<span class="mission-body"><span class="mission-name" dir="auto">' + esc(CQ.missionI18n.title(m)) + '</span><span class="mission-meta">' + meta + '</span></span>' +
      '<span class="mission-state' + (rec ? ' done' : '') + '">' + esc(state) + '</span></button></li>';
  }

  function practice(w) {
    return '<div class="newterms"><span class="label">' + esc(t('hub.practiceTitle')) + '</span>' +
      '<p class="small">' + esc(t('hub.practiceNote')) + '</p><ul>' +
      w.practice.map(p => '<li><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.name) + '</a>: ' + esc(CQ.missionI18n.tx(p.what)) + '</li>').join('') +
      '</ul></div>';
  }

  /* Highest world the player can enter that already has missions. */
  function currentWorld() {
    let n = 1;
    CQ.data.worlds.forEach(w => { if (P().worldUnlocked(w.n) && P().missionsOf(w.n).length) n = w.n; });
    return n;
  }

  /* The mission to play next in a world: a mission left half-way first, then the first open one not done yet. */
  function nextIn(n) {
    const list = P().missionsOf(n);
    const r = st().resume;
    const half = r && list.find(m => m.id === r.id && P().missionUnlocked(m.id));
    if (half) return { m: half, resume: true };
    const m = list.find(x => P().missionUnlocked(x.id) && !st().missions[x.id]);
    return m ? { m, resume: false } : null;
  }

  function nextCard(n) {
    const nx = nextIn(n);
    if (!nx) return '<p class="next-card all-done">' + esc(t('hub.allDone')) + '</p>';
    const m = nx.m;
    const list = P().missionsOf(n);
    const pos = list.indexOf(m) + 1;
    return '<div class="next-card"><span class="label">' + esc(t('hub.nextUp')) + ' · ' + esc(m.boss ? t('m.bossMission') : t('m.mission', { n: pos, total: list.length })) + '</span>' +
      '<h2 class="next-name" dir="auto">' + esc(CQ.missionI18n.title(m)) + '</h2><div class="next-chips">' + chips(m) + '</div>' +
      '<button type="button" class="btn primary big" data-mission="' + esc(m.id) + '">' + CQ.art.icon('play') +
      '<span>' + esc(t(nx.resume ? 'hub.resume' : 'hub.start')) + '</span></button></div>';
  }

  /* First visit only: the four steps of the game, in plain words. */
  const how = () => '<ol class="how">' + [1, 2, 3, 4].map(i => '<li><span class="how-n">' + i + '</span>' + esc(t('hub.how' + i)) + '</li>').join('') + '</ol>';

  /* Show one world in the right-hand panel. */
  function world(n) {
    const w = P().world(n);
    const open = P().worldUnlocked(n);
    const list = P().missionsOf(n);
    const done = P().doneCount(n);
    const pct = list.length ? Math.round(done / list.length * 100) : 0;
    const num = String(n).padStart(2, '0');
    CQ.map.select(n);
    CQ.desk.maximize('ops', false);

    let body;
    if (!open) {
      body = '<p class="fail-tip"><b>' + esc(t('hub.locked')) + '.</b> ' + esc(t('hub.lockedText', { prev: n - 1 })) + '</p>' +
        '<p class="muted small">' + esc(t('hub.waiting', { n: list.length })) + '</p>';
    } else {
      const nx = nextIn(n);
      body = '<h3 class="wd-sub">' + esc(t('hub.list')) + '</h3>' +
        '<ol class="mission-list path">' + list.map((m, i) => missionRow(m, i, nx && nx.m)).join('') + '</ol>';
      if (st().bosses['w' + n] && w.practice) body += practice(w);
    }
    const first = n === 1 && !Object.keys(st().missions).length;
    const intro = first ? t('hub.intro') : '';
    const keys = intro ? CQ.glossary.keysIn(intro) : [];
    const terms = keys.length ? '<div class="newterms"><span class="label"><span class="nt-ico">' + CQ.art.icon('book') + '</span>' + esc(t('hub.newTerms')) + '</span><dl>' +
      keys.map(k => '<dt dir="auto">' + esc(CQ.missionI18n.term(k).term) + '</dt><dd dir="auto">' + esc(CQ.missionI18n.term(k).def) + '</dd>').join('') + '</dl></div>' : '';
    const status = !open ? t('hub.locked') : st().bosses['w' + n] ? t('hub.secured') : t('hub.done', { done, total: list.length });

    const el = CQ.ui.show('<div class="wd">' +
      '<div class="wd-head"><span class="wd-kicker">' + esc(t('hub.world', { n: num })) + '</span>' +
      '<span class="wd-count">' + esc(status) + '</span></div>' +
      '<h1 class="wd-title">' + esc(worldName(w)) + '</h1>' +
      '<p class="wd-tag">' + esc(worldTag(w)) + '</p>' +
      (open ? '<div class="wd-progress"><span class="meter" role="progressbar" aria-label="' + esc(t('hub.progress', { done, total: list.length })) +
        '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></span>' +
        '<span class="muted small">' + esc(t('hub.progress', { done, total: list.length })) + '</span></div>' + nextCard(n) : '') +
      (n <= 2 ? CQ.journey.html() : '') +
      (first ? '<h3 class="wd-sub">' + esc(t('hub.howTitle')) + '</h3>' + how() + '<p class="wd-intro">' + CQ.glossary.render(intro) + '</p>' + terms : '') +
      body + '</div>', t('hub.world', { n: num }));
    CQ.screens.mark('home');
    CQ.journey.mount(el);
    el.querySelectorAll('[data-mission]').forEach(b => b.addEventListener('click', () => CQ.mission.start(b.dataset.mission)));
  }

  /* Back to the map: refresh everything and show the current world. */
  function show() {
    CQ.ui.player();
    CQ.map.render();
    world(currentWorld());
    CQ.screens.remember('home');
    if (CQ.desk.isMobile()) CQ.desk.open('ops');
  }

  return { show, world, currentWorld, practice, missionRow, chips, worldName, worldTag };
})();
