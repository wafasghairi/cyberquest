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
    const t = CQ.i18n.t;
    const rankName = k => CQ.i18n.maybe('rank.' + k.name, k.name);
    let pct = 100;
    let next = t('top.xpTop', { xp: s.xp });
    if (r.next) {
      pct = Math.round((s.xp - r.current.xp) / (r.next.xp - r.current.xp) * 100);
      next = t('top.xpNext', { xp: s.xp, left: r.next.xp - s.xp, rank: rankName(r.next) });
    }
    document.getElementById('tb-codename').textContent = s.codename || '-';
    document.getElementById('tb-rank').textContent = rankName(r.current);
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
    const t = CQ.i18n.t;
    const list = keys.length
      ? '<dl class="glossary-list" dir="ltr" lang="en">' + keys.map(k => '<dt>' + esc(CQ.data.terms[k].term) + '</dt><dd>' + esc(CQ.data.terms[k].def) + '</dd>').join('') + '</dl>'
      : '<p class="muted">' + esc(t('s.glossaryEmpty')) + '</p>';
    CQ.desk.maximize('ops', true);
    show('<h1>' + esc(t('s.glossary')) + '</h1><p class="muted">' + esc(t('s.glossaryIntro', { n: keys.length, total: Object.keys(CQ.data.terms).length })) + '</p>' + list +
      '<div class="row"><button type="button" class="btn" data-go="hub">' + esc(t('s.backHome')) + '</button></div>', t('s.glossary'));
    CQ.screens.remember('glossary');
  }

  const profileScreen = () => CQ.screens.profile();

  /* Buttons with data-go="hub" anywhere on the page return to the map. */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-go="hub"]')) CQ.hub.show();
  });

  return { esc, show, player, toast, glossaryScreen, profileScreen };
})();
