/* CyberQuest: runs one mission: connect -> briefing -> steps (mini-games) -> results */
CQ.mission = (() => {
  const esc = s => CQ.ui.esc(s);
  const g = CQ.glossary;
  const HINT_COST = [5, 10]; // first hint, second hint (and any after)
  let run = null;            // { m, i, scores, hints, stepHints, stepOver, list }

  /* Labs and code are the core of the game: they count three times as much as the other steps. */
  const weight = s => s.weight || (['lab', 'code', 'siem'].includes(s.type) ? 3 : 1);

  function keep(lab) {
    CQ.state.get().resume = run.i < 0 && !lab ? null : { id: run.m.id, i: run.scores.length, scores: run.scores.slice(), hints: run.hints, lab: lab || null };
    CQ.state.save();
  }
  const saved = m => { const r = CQ.state.get().resume; return r && r.id === m.id && r.i < m.steps.length && (r.i > 0 || r.lab) ? r : null; };

  const title = () => 'MISSION // ' + run.m.title.toUpperCase();

  function start(id) {
    const m = CQ.missions[id];
    if (!m || !CQ.progress.missionUnlocked(id)) { CQ.hub.show(); return false; }
    run = { m, i: -1, scores: [], hints: 0, stepHints: 0, stepOver: false };
    CQ.map.select(m.world);
    CQ.desk.maximize('ops', true);
    CQ.feed.game('Agent ' + (CQ.state.get().codename || 'recruit') + ' connected to training target for "' + m.title + '".');
    const mine = run;
    CQ.fx.connect(m).then(() => { if (run === mine) briefing(); });
    return true;
  }

  function top(sub) {
    const m = run.m;
    return '<div class="mission-top"><div><span class="label">World ' + m.world + ' · ' + esc(m.boss ? 'Boss mission' : m.code) + (sub ? ' · ' + esc(sub) : '') + '</span>' +
      '<h1>' + esc(m.title) + '</h1></div><span class="sim-tag" title="Fictional training scenario">SIMULATION</span></div>';
  }

  function briefing() {
    const b = run.m.briefing, old = saved(run.m);
    const lines = b.lines.map((l, i) => '<p class="term-line" style="animation-delay:' + (i * 0.3) + 's">' + g.render(l) + '</p>').join('');
    const el = CQ.ui.show(top('Briefing') +
      '<div class="term-window"><div class="term-bar"><span>halcyon-soc · team chat (simulated)</span><span>BRIEFING</span></div>' +
      '<div class="term-body"><p class="term-from">From: ' + esc(b.from) + '</p>' + lines + '</div></div>' +
      g.newTermsBox(b.lines) +
      '<div class="row">' + (old ? '<button type="button" class="btn primary" id="resume">Continue where you stopped</button>' : '') +
      '<button type="button" class="btn' + (old ? '' : ' primary') + '" id="go">' + (old ? 'Start again' : 'Start mission') + '</button>' +
      '<button type="button" class="btn" data-go="hub">Back to map</button></div>', title());
    el.querySelector('#go').addEventListener('click', () => { if (old) { CQ.state.get().resume = null; CQ.state.save(); } next(); });
    if (old) el.querySelector('#resume').addEventListener('click', () => {
      run.i = old.i - 1;
      run.scores = old.scores.slice();
      run.hints = old.hints;
      run.lab = old.lab;
      next();
    });
  }

  function next() {
    run.i += 1;
    if (run.i >= run.m.steps.length) results(); else step();
  }

  function step() {
    const m = run.m;
    const s = m.steps[run.i];
    run.stepHints = 0;
    run.stepOver = false;
    const dots = m.steps.map((x, j) => '<span class="' + (j < run.i ? 'on' : j === run.i ? 'now' : '') + '"></span>').join('');
    const intro = [s.intro, s.prompt].filter(Boolean).map(t => g.block(t)).join('');
    const game = CQ.games[s.type];
    run.list = s.hints || [];
    const hasHints = run.list.length > 0 || !!(game && game.ownHints);
    const el = CQ.ui.show(top('Step ' + (run.i + 1) + ' of ' + m.steps.length) +
      '<div class="steps-dots" aria-hidden="true">' + dots + '</div>' +
      '<section class="panel"><h2>' + esc(s.title) + '</h2>' + intro + '<div id="game"></div>' +
      (hasHints ? '<div class="hint-box" id="hints"><div class="row" style="margin:0"><button type="button" class="btn" id="hint-btn"></button>' +
        '<span class="muted small">Stuck? Hints cost XP.</span></div></div>' : '') +
      '<div class="step-foot"><button type="button" class="btn ghost" data-go="hub">Leave mission</button><span id="next-slot"></span></div></section>', title());

    if (hasHints) {
      el.querySelector('#hint-btn').addEventListener('click', hint);
      hintButton();
    }
    if (!game) {
      el.querySelector('#game').innerHTML = '<p class="muted">This step needs the "' + esc(s.type) + '" mini-game, which this version does not have yet.</p>';
      stepDone(1);
      return;
    }
    game.mount(el.querySelector('#game'), s, {
      done: stepDone,
      sound: CQ.audio.play,
      fail: () => CQ.fx.glitch(document.getElementById('win-ops')),
      hints: setHints,
      saved: run.lab || null,
      save: scores => keep({ at: scores.length, scores })
    });
  }

  /* Labs change the hints for every objective. */
  function setHints(list) {
    run.list = list;
    run.stepHints = 0;
    document.querySelectorAll('#hints > p').forEach(p => p.remove());
    const btn = document.getElementById('hint-btn');
    if (btn) btn.disabled = false;
    hintButton();
  }

  function hintButton() {
    const btn = document.getElementById('hint-btn');
    if (!btn) return;
    const hints = run.list;
    if (run.stepOver || run.stepHints >= hints.length) {
      btn.disabled = true;
      btn.textContent = run.stepOver ? 'Step complete' : 'No more hints';
      return;
    }
    const cost = HINT_COST[Math.min(run.stepHints, HINT_COST.length - 1)];
    btn.textContent = 'Hint ' + (run.stepHints + 1) + ' of ' + hints.length + ' (−' + cost + ' XP)';
  }

  function hint() {
    const hints = run.list;
    if (run.stepOver || run.stepHints >= hints.length) return;
    const cost = HINT_COST[Math.min(run.stepHints, HINT_COST.length - 1)];
    const spent = CQ.progress.spendXp(cost);
    CQ.ui.player();
    const p = document.createElement('p');
    p.innerHTML = g.render(hints[run.stepHints]) + ' <span class="muted small">(−' + spent + ' XP)</span>';
    document.getElementById('hints').appendChild(p);
    run.stepHints += 1;
    run.hints += 1;
    CQ.audio.play('hint');
    hintButton();
  }

  /* Mini-games call this once, with a score from 0 to 1. */
  function stepDone(score) {
    if (run.stepOver) return;
    run.stepOver = true;
    run.scores.push(Math.max(0, Math.min(1, score)));
    run.lab = null;
    keep();
    hintButton();
    const last = run.i === run.m.steps.length - 1;
    const slot = document.getElementById('next-slot');
    slot.innerHTML = '<button type="button" class="btn primary" id="next-btn">' + (last ? 'See results' : 'Continue') + '</button>';
    const btn = slot.querySelector('#next-btn');
    btn.addEventListener('click', next);
    btn.focus({ preventScroll: true });
  }

  /* The first hint of the weakest step: shown when a boss is failed. */
  function weakestTip() {
    let low = 0;
    run.scores.forEach((s, i) => { if (s < run.scores[low]) low = i; });
    const step = run.m.steps[low];
    return { title: step.title, tip: (step.hints || [])[0] || 'Read the explanations again, then retry.' };
  }

  function results() {
    const m = run.m;
    const total = m.steps.reduce((a, s) => a + weight(s), 0);
    const score = Math.round(run.scores.reduce((a, x, i) => a + x * weight(m.steps[i]), 0) / total * 100);
    CQ.state.get().resume = null;
    const res = CQ.progress.finish(m, score, run.hints);
    const failed = !!m.boss && !res.passedBoss;
    CQ.ui.player();
    CQ.map.render();
    CQ.map.select(m.world);
    CQ.audio.play(failed ? 'bad' : 'win');

    let banner;
    if (failed) {
      const t = weakestTip();
      banner = '<div class="result-banner"><p class="result-big bad glitch" data-text="ACCESS DENIED">ACCESS DENIED</p>' +
        '<p class="score-line">Score ' + score + '% · you need ' + CQ.progress.PASS_MARK + '% to pass</p></div>' +
        '<p class="fail-tip"><b>TIP</b> · Weakest step: ' + esc(t.title) + '. ' + g.render(t.tip) + '</p>';
    } else {
      banner = '<div class="result-banner"><p class="result-big ok glitch" data-text="SYSTEM SECURED">SYSTEM SECURED</p>' +
        '<p class="xp-count">+<span id="xp-count">0</span> XP</p><p class="score-line">Score ' + score + '%</p></div>';
    }

    let extra = '';
    if (res.gain < res.earned) extra += '<p class="muted small">Replays only pay XP for beating your best score.</p>';
    if (m.boss && res.passedBoss) extra += '<p><strong>Boss passed.</strong> World ' + (m.world + 1) + ' is now unlocked on the map.</p>' + (CQ.progress.world(m.world).practice ? CQ.hub.practice(CQ.progress.world(m.world)) : '');
    if (res.rankUp) extra += '<p><strong>Promotion!</strong> You are now ' + esc(res.rankUp.name) + '.</p>';
    if (res.newBadges.length) {
      extra += '<p><strong>New badge' + (res.newBadges.length > 1 ? 's' : '') + ':</strong> ' + res.newBadges.map(b => esc(b.name) + ' (' + esc(b.desc) + ')').join(', ') + '</p>';
    }
    const list = arr => '<ul class="check-list">' + arr.map(t => '<li>' + g.render(t) + '</li>').join('') + '</ul>';
    const nextM = CQ.progress.nextMission(m.id);

    const el = CQ.ui.show(top('Results') + '<section class="panel">' + banner +
      '<div class="stats"><span class="stat">Hints used: <b>' + run.hints + '</b></span>' +
      '<span class="stat">Rank: <b>' + esc(CQ.progress.rank(CQ.state.get().xp).current.name) + '</b></span>' +
      '<span class="stat">Total XP: <b>' + CQ.state.get().xp + '</b></span></div>' + extra +
      (failed ? '' : '<h2>What you defended</h2>' + list(m.debrief.defended)) +
      '<h2>Key ideas</h2>' + list(m.debrief.learned) + (m.real ? CQ.guide.box(m.real) : '') +
      '<div class="row">' + (nextM ? '<button type="button" class="btn primary" id="next-m">Next mission: ' + esc(nextM.title) + '</button>' : '') +
      '<button type="button" class="btn' + (nextM ? '' : ' primary') + '" data-go="hub">Back to map</button>' +
      '<button type="button" class="btn" id="replay">Replay mission</button></div></section>', title());

    if (failed) CQ.fx.glitch(document.getElementById('win-ops'));
    else CQ.fx.counter(el.querySelector('#xp-count'), res.gain);
    el.querySelector('#replay').addEventListener('click', () => start(m.id));
    if (nextM) el.querySelector('#next-m').addEventListener('click', () => start(nextM.id));

    CQ.feed.game((failed ? 'Training target still at risk: ' : 'System secured: ') + m.title + ' (' + score + '%).');
    res.newBadges.forEach(b => { CQ.ui.toast('Badge earned: ' + b.name); CQ.feed.game('Badge earned: ' + b.name + '.'); });
    if (res.rankUp) CQ.ui.toast('Promoted to ' + res.rankUp.name);
  }

  return { start };
})();
