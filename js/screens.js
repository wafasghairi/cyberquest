/* CyberQuest: the side menu and its screens: Missions, Labs, Skills, Achievements, Profile. */
CQ.screens = (() => {
  const esc = s => CQ.ui.esc(s);
  const P = () => CQ.progress;
  const st = () => CQ.state.get();
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const back = '<div class="row"><button type="button" class="btn" data-go="hub">Back to home</button></div>';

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
    el.querySelectorAll('[data-mission]').forEach(b => b.addEventListener('click', () => CQ.mission.start(b.dataset.mission)));
    return el;
  }

  const worldHead = w => {
    const open = P().worldUnlocked(w.n);
    const list = P().missionsOf(w.n);
    const status = st().bosses['w' + w.n] ? 'SECURED' : open ? P().doneCount(w.n) + '/' + list.length + ' done' : 'LOCKED';
    return '<div class="group-head"><h2>WORLD ' + String(w.n).padStart(2, '0') + ' // ' + esc(w.name.toUpperCase()) + '</h2>' +
      '<span class="world-status">' + status + '</span></div>';
  };

  function missions() {
    const body = CQ.data.worlds.map(w => {
      const list = P().missionsOf(w.n);
      const inner = P().worldUnlocked(w.n)
        ? '<ul class="mission-list">' + list.map(CQ.hub.missionRow).join('') + '</ul>'
        : '<p class="muted small">Pass the World ' + (w.n - 1) + ' boss mission to open these ' + list.length + ' missions.</p>';
      return '<section class="group">' + worldHead(w) + inner + '</section>';
    }).join('');
    wide('<h1>Missions</h1><p class="muted">Every mission in the game, world by world. Finish a mission to unlock the next one.</p>' + body + back, 'MISSIONS', 'missions');
  }

  const KINDS = { lab: 'Linux / network lab', code: 'Code', siem: 'SIEM search' };
  function labs() {
    const rows = [];
    CQ.data.worlds.forEach(w => P().missionsOf(w.n).forEach(m => {
      const kinds = [];
      m.steps.forEach(s => {
        let k = KINDS[s.type];
        if (s.type === 'code') k = s.lang === 'sql' ? 'SQL' : 'Python';
        if (k && !kinds.includes(k)) kinds.push(k);
      });
      if (!kinds.length) return;
      const open = P().missionUnlocked(m.id);
      const rec = st().missions[m.id];
      rows.push('<li><button type="button" class="mission-btn" data-mission="' + esc(m.id) + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="mission-code">W' + w.n + '</span>' +
        '<span><span class="mission-name">' + esc(m.title) + '</span><span class="mission-meta">' +
        kinds.map(k => '<span class="chip">' + esc(k) + '</span>').join(' ') + '</span></span>' +
        '<span class="mission-state' + (rec ? ' done' : '') + '">' + (rec ? 'BEST ' + rec.best + '%' : open ? 'READY' : 'LOCKED') + '</span></button></li>');
    }));
    wide('<h1>Labs</h1><p class="muted">Hands-on missions: simulated Linux machines and networks, real Python and SQL that runs in your browser, and a SIEM to search. ' +
      'Every machine here is a simulation. For real machines, open <b>Real Lab</b> in the top bar.</p>' +
      '<ul class="mission-list">' + rows.join('') + '</ul>' + back, 'LABS', 'labs');
  }

  function skills() {
    const s = st();
    const cards = CQ.data.worlds.map(w => {
      const list = P().missionsOf(w.n);
      const done = P().doneCount(w.n);
      const xpMax = list.reduce((a, m) => a + m.xp, 0);
      const xpGot = list.reduce((a, m) => a + ((s.missions[m.id] && s.missions[m.id].bestXp) || 0), 0);
      const p = pct(done, list.length);
      return '<li class="skill' + (P().worldUnlocked(w.n) ? '' : ' is-locked') + '">' +
        '<span class="skill-ico">' + CQ.art.world(w.n) + '</span>' +
        '<span class="skill-body"><span class="skill-name">' + esc(w.name) + '</span>' +
        '<span class="meter" role="progressbar" aria-label="' + esc(w.name) + ' progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><span style="width:' + p + '%"></span></span>' +
        '<span class="muted small">' + done + ' of ' + list.length + ' missions · ' + xpGot + ' of ' + xpMax + ' XP' + (s.bosses['w' + w.n] ? ' · boss passed' : '') + '</span></span></li>';
    }).join('');
    wide('<h1>Skills</h1><p class="muted">How far you are in each area of cybersecurity. Replay a mission to raise your best score and earn the XP you missed.</p>' +
      '<ul class="skill-list">' + cards + '</ul>' + back, 'SKILLS', 'skills');
  }

  function achievements() {
    const s = st();
    const r = P().rank(s.xp);
    const ladder = '<ol class="ladder">' + CQ.data.ranks.map((k, i) => '<li class="' + (i < r.index ? 'past' : i === r.index ? 'now' : '') + '">' +
      '<span class="ladder-name">' + esc(k.name) + '</span><span class="muted small">' + k.xp + ' XP</span></li>').join('') + '</ol>';
    const got = CQ.data.badges.filter(b => s.badges.includes(b.id)).length;
    const badges = '<ul class="badge-list">' + CQ.data.badges.map(b => {
      const on = s.badges.includes(b.id);
      return '<li class="badge-item' + (on ? ' earned' : '') + '"><span class="badge-icon" aria-hidden="true">' + esc(b.icon) + '</span>' +
        '<span><span class="badge-name">' + esc(b.name) + (on ? '' : ' <span class="muted small">(locked)</span>') + '</span>' +
        '<span class="muted small">' + esc(b.desc) + '</span></span></li>';
    }).join('') + '</ul>';
    wide('<h1>Achievements</h1><h2>Rank</h2><p class="muted">You are <b>' + esc(r.current.name) + '</b> with ' + s.xp + ' XP.' +
      (r.next ? ' ' + (r.next.xp - s.xp) + ' XP more to reach ' + esc(r.next.name) + '.' : ' This is the top rank.') + '</p>' + ladder +
      '<h2>Badges (' + got + ' of ' + CQ.data.badges.length + ')</h2>' + badges + back, 'ACHIEVEMENTS', 'achievements');
  }

  function profile() {
    const s = st();
    const r = P().rank(s.xp);
    const u = CQ.cloud.user();
    const pick = CQ.art.AVATARS.map(id => '<button type="button" class="avatar-pick" data-avatar="' + id + '" aria-pressed="' + (s.settings.avatar === id) + '">' +
      '<span class="avatar big">' + CQ.art.avatar(id) + '</span><span>' + esc(CQ.art.avatarName(id)) + '</span></button>').join('');
    const account = u
      ? '<p>Signed in as <b>' + esc(u.email || 'your account') + '</b>. Your progress is saved online and in this browser.</p>' +
        '<div class="row"><button type="button" class="btn" id="pf-signout">Sign out</button></div>'
      : CQ.cloud.configured()
        ? '<p class="muted">Playing offline. Progress is saved in this browser until you sign in again (reload the page).</p>'
        : '<p class="muted">Online accounts are not set up for this copy of the game, so progress is saved in this browser only. SETUP-ACCOUNTS.md explains how to turn them on.</p>';
    const el = wide('<div class="profile-top"><span class="avatar huge">' + CQ.art.avatar(s.settings.avatar) + '</span><div>' +
      '<span class="label">Agent file</span><h1>' + esc(s.codename || 'Unknown agent') + '</h1>' +
      '<p class="muted">' + esc(r.current.name) + ' · ' + s.xp + ' XP · ' + Object.keys(s.missions).length + ' missions done · ' + s.badges.length + ' badges</p></div></div>' +
      '<h2>Avatar</h2><div class="avatar-grid">' + pick + '</div>' +
      '<h2>Account</h2>' + account +
      '<div class="row"><button type="button" class="btn" id="pf-settings">Change codename</button><button type="button" class="btn" data-go="hub">Back to home</button></div>',
    'PROFILE // ' + (s.codename || 'AGENT').toUpperCase(), 'profile');
    el.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => {
      s.settings.avatar = b.dataset.avatar;
      CQ.state.save();
      CQ.ui.player();
      el.querySelectorAll('[data-avatar]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      el.querySelector('.profile-top .avatar').innerHTML = CQ.art.avatar(s.settings.avatar);
    }));
    el.querySelector('#pf-settings').addEventListener('click', () => CQ.settings.open());
    const so = el.querySelector('#pf-signout');
    if (so) so.addEventListener('click', () => { so.disabled = true; so.textContent = 'Signing out…'; CQ.cloud.signOut(); });
  }

  const ROUTES = { home: () => CQ.hub.show(), missions, labs, skills, achievements, profile };
  function go(name) { (ROUTES[name] || ROUTES.home)(); }

  /* Every element with data-nav (side menu, agent menu) opens its screen. */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-nav]');
    if (b) go(b.dataset.nav);
  });

  return { go, mark, missions, labs, skills, achievements, profile };
})();
