/* CyberQuest: the Real Lab: guides for real Linux and virtual machines (texts in data/guides.js) */
CQ.guide = (() => {
  const esc = s => CQ.ui.esc(s);
  const g = () => CQ.glossary;
  const ticks = () => CQ.state.get().setup;
  const find = id => CQ.data.guides.find(x => x.id === id);
  const doneOf = x => x.steps.filter(s => ticks().includes(s.id)).length;

  function list() {
    const el = CQ.ui.show('<span class="label">Outside the game</span><h1>Real Lab</h1>' +
      '<p>Every lab in CyberQuest runs in your browser, so <strong>you never have to install anything to play</strong>. When you want to use the same commands on real machines, these guides take you there step by step. All tools are free.</p>' +
      '<ul class="mission-list">' + CQ.data.guides.map((x, i) => {
        const n = doneOf(x), all = x.steps.length;
        return '<li><button type="button" class="mission-btn" data-guide="' + esc(x.id) + '"><span class="mission-code">' + (i + 1) + '</span>' +
          '<span><span class="mission-name">' + esc(x.title) + '</span><span class="mission-meta">' + esc(x.time + ' · ' + x.install) + '</span><span class="mission-meta">' + esc(x.when) + '</span></span>' +
          '<span class="mission-state' + (n === all ? ' done' : '') + '">' + (n === all ? 'DONE' : n + '/' + all) + '</span></button></li>';
      }).join('') + '</ul>' +
      '<div class="fail-tip next-world" style="margin-top:1rem"><b>NOT SURE?</b> Start with 1. Do 2 when you reach World 3. You only need 3 later. Read 4 before you attack anything outside this game.</div>' +
      '<div class="row"><button type="button" class="btn" data-go="hub">Back to map</button></div>', 'REAL LAB');
    return el;
  }

  function open(id) {
    const x = find(id);
    if (!x) { list(); return; }
    CQ.desk.maximize('ops', true);
    const el = CQ.ui.show('<span class="label">Real Lab · ' + esc(x.time) + ' · ' + esc(x.install) + '</span><h1>' + esc(x.title) + '</h1>' +
      '<p>' + g().render(x.goal) + '</p><p class="muted small">' + g().render(x.note) + '</p>' +
      '<div class="xpbar guide-bar" role="progressbar" aria-label="Steps done" aria-valuemin="0" aria-valuemax="' + x.steps.length + '"><span></span></div>' +
      '<p class="mono small guide-count" aria-live="polite"></p><ol class="guide-steps">' + x.steps.map((s, i) => '<li class="panel guide-step">' +
        '<div class="guide-head"><h2>' + (i + 1) + '. ' + esc(s.title) + '</h2>' + (s.where ? '<span class="label">' + esc(s.where) + '</span>' : '') + '</div>' +
        '<p>' + g().render(s.text) + '</p>' +
        (s.cmd || []).map(c => '<div class="guide-cmd"><code>' + esc(c) + '</code><button type="button" class="btn" data-copy="' + esc(c) + '">Copy</button></div>').join('') +
        (s.links ? '<p>' + s.links.map(l => '<a href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.name) + ' ↗</a>').join(' &nbsp; ') + '</p>' : '') +
        (s.expect ? '<p class="guide-expect"><b>You should see:</b> ' + g().render(s.expect) + '</p>' : '') +
        (s.fail ? '<details><summary>It does not work</summary><p>' + g().render(s.fail) + '</p></details>' : '') +
        '<label class="toggle"><input type="checkbox" data-tick="' + esc(s.id) + '"' + (ticks().includes(s.id) ? ' checked' : '') + '> ' + (s.expect ? 'Done' : 'Understood') + '</label></li>').join('') + '</ol>' +
      (x.undo ? '<details class="panel"><summary>How to remove it</summary><p>' + g().render(x.undo) + '</p></details>' : '') +
      '<p class="muted small">Programs and websites change. If a page looks different, trust the official page over this guide.</p>' +
      '<div class="row"><button type="button" class="btn" id="guide-all">All guides</button><button type="button" class="btn" data-go="hub">Back to map</button></div>', 'REAL LAB // ' + x.title.toUpperCase());

    const count = () => {
      const n = doneOf(x);
      el.querySelector('.guide-count').textContent = n + ' of ' + x.steps.length + ' steps done' + (n === x.steps.length ? '. Well done!' : '');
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
      b.textContent = ok ? 'Copied' : 'Select it by hand';
      setTimeout(() => { b.textContent = 'Copy'; }, 1800);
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
  const box = real => '<div class="newterms"><span class="label">Do it for real (optional)</span><p>' + g().render(real.text) + '</p>' +
    '<button type="button" class="btn" data-guide="' + esc(real.guide) + '">No Linux yet? Guide: ' + esc(find(real.guide).title) + '</button></div>';

  /* Any button with data-guide opens that guide. */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-guide]');
    if (b) open(b.dataset.guide);
  });

  return { list, open, box };
})();
