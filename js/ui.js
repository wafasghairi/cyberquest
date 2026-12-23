/* CyberQuest: Ops window screens, top bar, toasts, glossary and profile screens */
CQ.ui = (() => {
  const esc = s => CQ.glossary.esc(s);

  /* Put a screen in the Ops window, open it and move keyboard focus to it. */
  function show(html, title) {
    const el = document.getElementById('app');
    el.innerHTML = '<div class="screen">' + html + '</div>';
    document.getElementById('ops-title').textContent = title || 'OPS';
    if (CQ.screens) CQ.screens.mark(null);
    CQ.desk.open('ops');
    el.closest('.win-body').scrollTop = 0;
    el.focus({ preventScroll: true });
    return el;
  }

  /* Top bar: codename, rank, XP bar (it fills with an animation). */
  function player() {
    const s = CQ.state.get();
    const r = CQ.progress.rank(s.xp);
    let pct = 100;
    let next = s.xp + ' XP · top rank';
    if (r.next) {
      pct = Math.round((s.xp - r.current.xp) / (r.next.xp - r.current.xp) * 100);
      next = s.xp + ' XP \u2192 ' + r.next.xp + ' XP to ' + r.next.name;
    }
    document.getElementById('tb-codename').textContent = s.codename || '-';
    document.getElementById('tb-rank').textContent = r.current.name;
    document.getElementById('tb-xp').textContent = next;
    document.getElementById('tb-avatar').innerHTML = CQ.art.avatar(s.settings.avatar);
    document.getElementById('tb-xpbar').setAttribute('aria-valuenow', String(pct));
    requestAnimationFrame(() => { document.getElementById('tb-xpfill').style.width = pct + '%'; });
    if (CQ.term) CQ.term.setPrompt();
  }

  function toast(msg, bad) {
    const t = document.createElement('div');
    t.className = 'toast' + (bad ? ' bad' : '');
    t.textContent = msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  function glossaryScreen() {
    const seen = CQ.state.get().seenTerms;
    const keys = Object.keys(CQ.data.terms).filter(k => seen.includes(k))
      .sort((a, b) => CQ.data.terms[a].term.localeCompare(CQ.data.terms[b].term));
    const list = keys.length
      ? '<dl class="glossary-list">' + keys.map(k => '<dt>' + esc(CQ.data.terms[k].term) + '</dt><dd>' + esc(CQ.data.terms[k].def) + '</dd>').join('') + '</dl>'
      : '<p class="muted">No terms yet. Every new word you meet in a mission is added here.</p>';
    CQ.desk.maximize('ops', true);
    show('<h1>Glossary</h1><p class="muted">The terms you have met so far (' + keys.length + ' of ' + Object.keys(CQ.data.terms).length + ').</p>' + list +
      '<div class="row"><button type="button" class="btn" data-go="hub">Back to home</button></div>', 'GLOSSARY');
  }

  const profileScreen = () => CQ.screens.profile();

  /* Buttons with data-go="hub" anywhere on the page return to the map. */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-go="hub"]')) CQ.hub.show();
  });

  return { esc, show, player, toast, glossaryScreen, profileScreen };
})();
