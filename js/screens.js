/* CyberQuest: the side menu and its screens: Missions, Labs, Skills, Achievements, Profile. */
CQ.screens = (() => {
  const esc = s => CQ.ui.esc(s);
  const t = (k, v) => CQ.i18n.t(k, v);
  const P = () => CQ.progress;
  const st = () => CQ.state.get();
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const rankName = r => CQ.i18n.maybe('rank.' + r.name, r.name);
  const back = () => '<div class="row"><button type="button" class="btn" data-go="hub">' + esc(t('s.backHome')) + '</button></div>';
  let last = 'home';

  /* Highlight the menu entry of the screen on show. */
  function mark(name) {
    document.querySelectorAll('.side-btn').forEach(b => {
      const on = b.dataset.nav === name;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  function wide(html, title, nav) {
    CQ.desk.maximize('ops', true);
    const el = CQ.ui.show(html, title);
    mark(nav);
    last = nav;
    el.querySelectorAll('[data-mission]').forEach(b => b.addEventListener('click', () => CQ.mission.start(b.dataset.mission)));
    return el;
  }

  const worldHead = w => {
    const open = P().worldUnlocked(w.n);
    const list = P().missionsOf(w.n);
    const status = st().bosses['w' + w.n] ? t('hub.secured') : open ? t('hub.done', { done: P().doneCount(w.n), total: list.length }) : t('hub.locked');
    return '<div class="group-head"><h2>' + esc(t('hub.world', { n: String(w.n).padStart(2, '0') })) + ' · ' + esc(CQ.hub.worldName(w)) + '</h2>' +
      '<span class="world-status">' + esc(status) + '</span></div>';
  };

  function missions() {
    const body = CQ.data.worlds.map(w => {
      const list = P().missionsOf(w.n);
      const next = list.find(x => P().missionUnlocked(x.id) && !st().missions[x.id]);
      const inner = P().worldUnlocked(w.n)
        ? '<ol class="mission-list path">' + list.map((m, i) => CQ.hub.missionRow(m, i, next)).join('') + '</ol>'
        : '<p class="muted small">' + esc(t('s.openThese', { prev: w.n - 1, n: list.length })) + '</p>';
      return '<section class="group">' + worldHead(w) + inner + '</section>';
    }).join('');
    wide('<h1>' + esc(t('s.missions')) + '</h1><p class="muted">' + esc(t('s.missionsIntro')) + '</p>' + body + back(), t('s.missions'), 'missions');
  }

  function labs() {
    const kinds = { lab: t('s.kind.lab'), code: 'Code', siem: t('s.kind.siem') };
    const rows = [];
    CQ.data.worlds.forEach(w => P().missionsOf(w.n).forEach(m => {
      const found = [];
      m.steps.forEach(s => {
        let k = kinds[s.type];
        if (s.type === 'code') k = s.lang === 'sql' ? 'SQL' : 'Python';
        if (k && !found.includes(k)) found.push(k);
      });
      if (!found.length) return;
      const open = P().missionUnlocked(m.id);
      const rec = st().missions[m.id];
      const cls = rec ? 'is-done' : open ? 'is-open' : 'is-locked';
      rows.push('<li><button type="button" class="mission-btn ' + cls + '" data-mission="' + esc(m.id) + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="mission-num" aria-hidden="true">W' + w.n + '</span>' +
        '<span class="mission-body"><span class="mission-name" dir="auto">' + esc(CQ.missionI18n.title(m)) + '</span><span class="mission-meta">' +
        found.map(k => '<span class="tag-chip">' + esc(k) + '</span>').join(' ') + '</span></span>' +
        '<span class="mission-state' + (rec ? ' done' : '') + '">' + esc(rec ? t('m.best', { n: rec.best }) : open ? t('m.ready') : t('m.locked')) + '</span></button></li>');
    }));
    wide('<h1>' + esc(t('s.labs')) + '</h1><p class="muted">' + t('s.labsIntro') + '</p>' +
      '<ul class="mission-list">' + rows.join('') + '</ul>' + back(), t('s.labs'), 'labs');
  }

  function skills() {
    const s = st();
    const cards = CQ.data.worlds.map(w => {
      const list = P().missionsOf(w.n);
      const done = P().doneCount(w.n);
      const xpMax = list.reduce((a, m) => a + m.xp, 0);
      const xpGot = list.reduce((a, m) => a + ((s.missions[m.id] && s.missions[m.id].bestXp) || 0), 0);
      const p = pct(done, list.length);
      const name = CQ.hub.worldName(w);
      return '<li class="skill' + (P().worldUnlocked(w.n) ? '' : ' is-locked') + '">' +
        '<span class="skill-ico">' + CQ.art.world(w.n) + '</span>' +
        '<span class="skill-body"><span class="skill-name">' + esc(name) + '</span>' +
        '<span class="meter" role="progressbar" aria-label="' + esc(name) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><span style="width:' + p + '%"></span></span>' +
        '<span class="muted small">' + esc(t('s.skillLine', { done, total: list.length, xp: xpGot, max: xpMax })) + (s.bosses['w' + w.n] ? ' · ' + esc(t('s.bossPassed')) : '') + '</span></span></li>';
    }).join('');
    wide('<h1>' + esc(t('s.skills')) + '</h1><p class="muted">' + esc(t('s.skillsIntro')) + '</p>' +
      '<ul class="skill-list">' + cards + '</ul>' + back(), t('s.skills'), 'skills');
  }

  function achievements() {
    const s = st();
    const r = P().rank(s.xp);
    const ladder = '<ol class="ladder">' + CQ.data.ranks.map((k, i) => '<li class="' + (i < r.index ? 'past' : i === r.index ? 'now' : '') + '">' +
      '<span class="ladder-name">' + esc(rankName(k)) + '</span><span class="muted small">' + k.xp + ' XP</span></li>').join('') + '</ol>';
    const got = CQ.data.badges.filter(b => s.badges.includes(b.id)).length;
    const badges = '<ul class="badge-list">' + CQ.data.badges.map(b => {
      const on = s.badges.includes(b.id);
      return '<li class="badge-item' + (on ? ' earned' : '') + '"><span class="badge-icon" aria-hidden="true">' + esc(b.icon) + '</span>' +
        '<span><span class="badge-name">' + esc(CQ.missionI18n.tx(b.name)) + (on ? '' : ' <span class="muted small">' + esc(t('s.lockedBadge')) + '</span>') + '</span>' +
        '<span class="muted small">' + esc(CQ.missionI18n.tx(b.desc)) + '</span></span></li>';
    }).join('') + '</ul>';
    wide('<h1>' + esc(t('s.achievements')) + '</h1><h2>' + esc(t('s.rank')) + '</h2><p class="muted">' + t('s.rankText', { r: esc(rankName(r.current)), xp: s.xp }) +
      ' ' + esc(r.next ? t('s.rankNext', { left: r.next.xp - s.xp, r: rankName(r.next) }) : t('s.rankTop')) + '</p>' + ladder +
      '<h2>' + esc(t('s.badges', { got, total: CQ.data.badges.length })) + '</h2>' + badges + back(), t('s.achievements'), 'achievements');
  }

  function profile() {
    const s = st();
    const r = P().rank(s.xp);
    const u = CQ.cloud.user();
    const pick = CQ.art.AVATARS.map(id => '<button type="button" class="avatar-pick" data-avatar="' + id + '" aria-pressed="' + (s.settings.avatar === id) + '">' +
      '<span class="avatar big">' + CQ.art.avatar(id) + '</span><span>' + esc(CQ.art.avatarName(id)) + '</span></button>').join('');
    const account = u
      ? '<p>' + t('s.signedAs', { who: esc(u.email || t('s.yourAccount')) }) + '</p>' +
        '<div class="row"><button type="button" class="btn" id="pf-signout">' + esc(t('nav.signOut')) + '</button></div>'
      : '<p class="muted">' + esc(t(CQ.cloud.configured() ? 's.playingOffline' : 's.noAccounts')) + '</p>';
    const el = wide('<div class="profile-top"><span class="avatar huge">' + CQ.art.avatar(s.settings.avatar) + '</span><div>' +
      '<span class="label">' + esc(t('s.agentFile')) + '</span><h1>' + esc(s.codename || t('s.unknown')) + '</h1>' +
      '<p class="muted">' + esc(t('s.stats', { r: rankName(r.current), xp: s.xp, m: Object.keys(s.missions).length, b: s.badges.length })) + '</p></div></div>' +
      '<h2>' + esc(t('s.avatar')) + '</h2><div class="avatar-grid">' + pick + '</div>' +
      '<h2>' + esc(t('s.account')) + '</h2>' + account +
      '<div class="row"><button type="button" class="btn" id="pf-settings">' + esc(t('s.changeName')) + '</button><button type="button" class="btn" data-go="hub">' + esc(t('s.backHome')) + '</button></div>',
    t('nav.profile') + ' · ' + (s.codename || ''), 'profile');
    el.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => {
      s.settings.avatar = b.dataset.avatar;
      CQ.state.save();
      CQ.ui.player();
      el.querySelectorAll('[data-avatar]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      el.querySelector('.profile-top .avatar').innerHTML = CQ.art.avatar(s.settings.avatar);
    }));
    el.querySelector('#pf-settings').addEventListener('click', () => CQ.settings.open());
    const so = el.querySelector('#pf-signout');
    if (so) so.addEventListener('click', () => { so.disabled = true; so.textContent = t('s.signingOut'); CQ.cloud.signOut(); });
  }

  const ROUTES = {
    home: () => CQ.hub.show(), missions, labs, skills, achievements, profile,
    glossary: () => CQ.ui.glossaryScreen(), guides: () => CQ.guide.list()
  };
  function go(name) { (ROUTES[name] || ROUTES.home)(); }
  const remember = name => { last = name; };
  /* Draw the last screen again (after a language change). */
  const refresh = () => go(last);

  /* Every element with data-nav (side menu, agent menu) opens its screen. */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-nav]');
    if (b) go(b.dataset.nav);
  });

  return { go, mark, remember, refresh, missions, labs, skills, achievements, profile };
})();
