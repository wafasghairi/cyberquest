/* CyberQuest: the Real Lab: guides for real Linux and virtual machines (texts in data/guides.js) */
CQ.guide = (() => {
  const esc = s => CQ.ui.esc(s);
  const t = (k, v) => CQ.i18n.t(k, v);
  const tx = s => CQ.missionI18n.tx(s);
  const g = () => CQ.glossary;
  const ticks = () => CQ.state.get().setup;
  const find = id => CQ.data.guides.find(x => x.id === id);
  const doneOf = x => x.steps.filter(s => ticks().includes(s.id)).length;

  function list() {
    CQ.desk.maximize('ops', true);
    const el = CQ.ui.show('<span class="label">' + esc(t('g.outside')) + '</span><h1>' + esc(t('g.title')) + '</h1>' +
      '<p>' + t('g.intro') + '</p>' +
      '<ul class="mission-list">' + CQ.data.guides.map((x, i) => {
        const n = doneOf(x), all = x.steps.length;
        return '<li><button type="button" class="mission-btn" data-guide="' + esc(x.id) + '"><span class="mission-code">' + (i + 1) + '</span>' +
          '<span><span class="mission-name">' + esc(tx(x.title)) + '</span><span class="mission-meta">' + esc(tx(x.time) + ' · ' + tx(x.install)) + '</span><span class="mission-meta">' + esc(tx(x.when)) + '</span></span>' +
          '<span class="mission-state' + (n === all ? ' done' : '') + '">' + (n === all ? esc(t('g.done')) : n + '/' + all) + '</span></button></li>';
      }).join('') + '</ul>' +
      '<div class="fail-tip next-world" style="margin-top:1rem">' + t('g.notSure') + '</div>' +
      '<div class="row"><button type="button" class="btn" data-go="hub">' + esc(t('m.backMap')) + '</button></div>', t('g.title'));
    CQ.screens.remember('guides');
    return el;
  }

  function open(id) {
    const x = find(id);
    if (!x) { list(); return; }
    CQ.desk.maximize('ops', true);
    const el = CQ.ui.show('<div><span class="label">' + esc(t('g.title')) + ' · ' + esc(tx(x.time)) + ' · ' + esc(tx(x.install)) + '</span><h1>' + esc(tx(x.title)) + '</h1>' +
      '<p>' + g().render(tx(x.goal)) + '</p><p class="muted small">' + g().render(tx(x.note)) + '</p>' +
      '<div class="xpbar guide-bar" role="progressbar" aria-label="' + esc(t('g.stepsAria')) + '" aria-valuemin="0" aria-valuemax="' + x.steps.length + '"><span></span></div>' +
      '<p class="mono small guide-count" aria-live="polite"></p><ol class="guide-steps">' + x.steps.map((s, i) => '<li class="panel guide-step">' +
        '<div class="guide-head"><h2>' + (i + 1) + '. ' + esc(tx(s.title)) + '</h2>' + (s.where ? '<span class="label">' + esc(tx(s.where)) + '</span>' : '') + '</div>' +
        '<p>' + g().render(tx(s.text)) + '</p>' +
        (s.cmd || []).map(c => '<div class="guide-cmd" dir="ltr"><code>' + esc(c) + '</code><button type="button" class="btn" data-copy="' + esc(c) + '">' + esc(t('g.copy')) + '</button></div>').join('') +
        (s.links ? '<p>' + s.links.map(l => '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(tx(l.name)) + ' ↗</a>').join(' &nbsp; ') + '</p>' : '') +
        (s.expect ? '<p class="guide-expect"><b>' + esc(t('g.expect')) + '</b> ' + g().render(tx(s.expect)) + '</p>' : '') +
        (s.fail ? '<details><summary>' + esc(t('g.fail')) + '</summary><p>' + g().render(tx(s.fail)) + '</p></details>' : '') +
        '<label class="toggle"><input type="checkbox" data-tick="' + esc(s.id) + '"' + (ticks().includes(s.id) ? ' checked' : '') + '> ' + esc(s.expect ? t('g.done') : t('g.understood')) + '</label></li>').join('') + '</ol>' +
      (x.undo ? '<details class="panel"><summary>' + esc(t('g.remove')) + '</summary><p>' + g().render(tx(x.undo)) + '</p></details>' : '') +
      '</div><p class="muted small">' + esc(t('g.change')) + '</p>' +
      '<div class="row"><button type="button" class="btn" id="guide-all">' + esc(t('g.all')) + '</button><button type="button" class="btn" data-go="hub">' + esc(t('m.backMap')) + '</button></div>', t('g.title') + ' · ' + tx(x.title));

    const count = () => {
      const n = doneOf(x);
      el.querySelector('.guide-count').textContent = t('g.count', { n, total: x.steps.length }) + (n === x.steps.length ? t('g.wellDone') : '');
      el.querySelector('.guide-bar').setAttribute('aria-valuenow', String(n));
      el.querySelector('.guide-bar span').style.width = (n / x.steps.length * 100) + '%';
    };
    count();
    el.querySelector('#guide-all').addEventListener('click', () => { CQ.desk.maximize('ops', false); list(); });
    el.querySelectorAll('[data-tick]').forEach(b => b.addEventListener('change', () => {
      const s = CQ.state.get();
      s.setup = s.setup.filter(t => t !== b.dataset.tick);
      if (b.checked) s.setup.push(b.dataset.tick);
      CQ.state.save();
      CQ.audio.play(b.checked ? 'ok' : 'click');
      count();
    }));
    el.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      const ok = await copy(b.dataset.copy);
      b.textContent = t(ok ? 'g.copied' : 'g.copyHand');
      setTimeout(() => { b.textContent = t('g.copy'); }, 1800);
    }));
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* older browsers: try the old way */ }
    const t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  /* The "Do it for real" box on a mission's result page. */
  const box = real => '<div class="newterms"><span class="label">' + esc(t('g.forReal')) + '</span><p dir="auto">' + g().render(real.text) + '</p>' +
    '<button type="button" class="btn" data-guide="' + esc(real.guide) + '">' + esc(t('g.noLinux', { t: tx(find(real.guide).title) })) + '</button></div>';

  /* Any button with data-guide opens that guide. */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-guide]');
    if (b) open(b.dataset.guide);
  });

  return { list, open, box };
})();
