/* CyberQuest: hub: map + the selected world's missions in the Ops window */
CQ.hub = (() => {
  const esc = s => CQ.ui.esc(s);
  const P = () => CQ.progress;
  const st = () => CQ.state.get();

  function missionRow(m) {
    const rec = CQ.state.get().missions[m.id];
    const open = P().missionUnlocked(m.id);
    let state = open ? 'READY' : 'LOCKED';
    if (rec) state = 'BEST ' + rec.best + '%';
    const meta = open ? ((m.level ? m.level + ' · ' : '') + m.minutes + ' min · ' + m.xp + ' XP' + (m.boss ? ' · pass ' + P().PASS_MARK + '%' : ''))
      : 'Finish the previous mission to unlock.';
    return '<li><button type="button" class="mission-btn" data-mission="' + esc(m.id) + '"' + (open ? '' : ' disabled') + '>' +
      '<span class="mission-code">' + esc(m.boss ? 'BOSS' : m.code) + '</span>' +
      '<span><span class="mission-name">' + esc(m.title) + '</span><span class="mission-meta">' + esc(meta) + '</span></span>' +
      '<span class="mission-state' + (rec ? ' done' : '') + '">' + state + '</span></button></li>';
  }

  function practice(w) {
    return '<div class="newterms"><span class="label">Real practice, for free</span>' +
      '<p class="small">These sites are run by other people. Check that they are still free before you sign up.</p><ul>' +
      w.practice.map(p => '<li><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.name) + '</a>: ' + esc(p.what) + '</li>').join('') +
      '</ul></div>';
  }

  /* Highest world the player can enter that already has missions. */
  function currentWorld() {
    let n = 1;
    CQ.data.worlds.forEach(w => { if (P().worldUnlocked(w.n) && P().missionsOf(w.n).length) n = w.n; });
    return n;
  }

  /* Show one world in the right-hand panel: title, story, missions, new terms. */
  function world(n) {
    const w = P().world(n);
    const open = P().worldUnlocked(n);
    const list = P().missionsOf(n);
    const done = P().doneCount(n);
    const num = String(n).padStart(2, '0');
    CQ.map.select(n);
    CQ.desk.maximize('ops', false);

    let body;
    if (!open) {
      body = '<p class="fail-tip"><b>LOCKED.</b> Pass the World ' + (n - 1) + ' boss mission to open this world.</p>' +
        '<p class="muted small">' + list.length + ' missions are waiting here.</p>';
    } else {
      body = '<ul class="mission-list">' + list.map(missionRow).join('') + '</ul>';
      if (CQ.state.get().bosses['w' + n] && w.practice) body += practice(w);
    }
    const intro = n === 1 && !Object.keys(CQ.state.get().missions).length
      ? 'You defend Halcyon Freight, a fictional shipping company. Each mission is a short [[simulation]]: a briefing, then you play. Earn [[xp|XP]] to rank up, and pass each world\'s boss mission to unlock the next node.'
      : '';
    const keys = intro ? CQ.glossary.keysIn(intro) : [];
    const terms = keys.length ? '<div class="newterms"><span class="label"><span class="nt-ico">' + CQ.art.icon('book') + '</span>New terms</span><dl>' +
      keys.map(k => '<dt>' + esc(CQ.data.terms[k].term) + '</dt><dd>' + esc(CQ.data.terms[k].def) + '</dd>').join('') + '</dl></div>' : '';

    const el = CQ.ui.show('<div class="wd">' +
      '<div class="wd-head"><span class="wd-kicker">&raquo; WORLD ' + num + '</span>' +
      '<span class="wd-count">' + (!open ? 'LOCKED' : st().bosses['w' + n] ? 'SECURED' : done + '/' + list.length + ' done') + '</span></div>' +
      '<h1 class="wd-title">' + esc(w.name.toUpperCase()) + '</h1>' +
      '<p class="wd-tag">' + esc(w.tagline) + '</p><hr class="wd-rule">' +
      (intro ? '<p class="wd-intro">' + CQ.glossary.render(intro) + '</p>' : '') + terms + body + '</div>', 'WORLD ' + num);
    CQ.screens.mark('home');
    el.querySelectorAll('[data-mission]').forEach(b => b.addEventListener('click', () => CQ.mission.start(b.dataset.mission)));
  }

  /* Back to the map: refresh everything and show the current world. */
  function show() {
    CQ.ui.player();
    CQ.map.render();
    world(currentWorld());
    if (CQ.desk.isMobile()) CQ.desk.open('map');
  }

  return { show, world, currentWorld, practice, missionRow };
})();
