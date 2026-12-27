/* CyberQuest: runs one mission: connect -> briefing -> steps (mini-games) -> results */
CQ.mission = (() => {
  const esc = s => CQ.ui.esc(s);
  const g = CQ.glossary;
  const t = (k, v) => CQ.i18n.t(k, v);
  const T = (k, v) => esc(t(k, v));
  const HINT_COST = [5, 10]; // first hint, second hint (and any after)
  let run = null;            // { m, i, scores, hints, stepHints, stepOver, list }

  /* Labs and code are the core of the game: they count three times as much as the other steps. */
  const weight = s => s.weight || (['lab', 'code', 'siem'].includes(s.type) ? 3 : 1);

  function keep(lab) {
    CQ.state.get().resume = run.i < 0 && !lab ? null : { id: run.m.id, i: run.scores.length, scores: run.scores.slice(), hints: run.hints, lab: lab || null };
    CQ.state.save();
  }
  const saved = m => { const r = CQ.state.get().resume; return r && r.id === m.id && r.i < m.steps.length && (r.i > 0 || r.lab) ? r : null; };

  /* The mission on screen, in the language chosen right now. */
  function load() {
    run.m = CQ.missionI18n.mission(CQ.missions[run.m.id]);
    return CQ.missionI18n.use(run.m.id);
  }
  /* Mission content keeps the English left-to-right layout until it is translated. */
  const block = () => { const l = CQ.missionI18n.shown(); return ' dir="' + (l === 'ar' || l === 'tn' ? 'rtl' : 'ltr') + '" lang="' + (l === 'tn' ? 'ar-TN' : l) + '"'; };

  const title = () => t('m.title') + ' · ' + run.m.title;

  function start(id) {
    const m = CQ.missions[id];
    if (!m || !CQ.progress.missionUnlocked(id)) { CQ.hub.show(); return false; }
    // Visitors may look around; playing a mission and earning XP needs an account.
    if (CQ.cloud.configured() && !CQ.cloud.user() && !CQ.cloud.offline()) { CQ.boot.signIn(id); return false; }
    run = { m, i: -1, scores: [], hints: 0, stepHints: 0, stepOver: false };
    CQ.map.select(m.world);
    CQ.desk.maximize('ops', true);
    load();
    CQ.feed.game(t('feed.connected', { who: CQ.state.get().codename || t('s.unknown'), m: CQ.missionI18n.title(CQ.missions[id]) }));
    const mine = run;
    CQ.fx.connect(run.m).then(() => { if (run === mine) briefing(); });
    return true;
  }

  /* Header: breadcrumb (world / mission), title, labels, and the steps of the mission as numbered circles. */
  function top(sub, at) {
    const m = run.m;
    const list = CQ.progress.missionsOf(m.world);
    const pos = list.findIndex(x => x.id === m.id) + 1;
    const w = CQ.progress.world(m.world);
    const n = m.steps.length;
    const circles = [T('m.briefing')].concat(m.steps.map((s, j) => String(j + 1))).concat(['✓']).map((label, j) => {
      const idx = j - 1; // -1 = briefing, n = results
      const cls = at === undefined ? '' : idx < at ? 'past' : idx === at ? 'now' : '';
      const name = j === 0 ? t('m.briefing') : j === n + 1 ? t('m.results') : t('m.step', { i: j, n }) + ': ' + m.steps[j - 1].title;
      return '<li class="' + cls + (j === 0 ? ' wide' : '') + '" title="' + esc(name) + '"' + (idx === at ? ' aria-current="step"' : '') + '><span>' + label + '</span></li>';
    }).join('');
    return '<div class="mission-top"><div class="crumb"><button type="button" class="linkish crumb-link" data-go="hub">' + esc(t('hub.world', { n: m.world })) + ' · ' + esc(CQ.hub.worldName(w)) + '</button>' +
      '<span aria-hidden="true"> / </span><span>' + esc(m.boss ? t('m.bossMission') : t('m.mission', { n: pos, total: list.length })) + '</span>' + (sub ? '<span aria-hidden="true"> / </span><b>' + esc(sub) + '</b>' : '') + '</div>' +
      '<span class="sim-tag" title="' + T('tag.simTip') + '">' + T('tag.simulation') + '</span></div>' +
      '<h1 class="mission-h1" dir="auto">' + esc(m.title) + '</h1>' +
      '<div class="next-chips">' + CQ.hub.chips(m) + '</div>' +
      '<ol class="stepper" aria-label="' + esc(sub || '') + '">' + circles + '</ol>' +
      (CQ.i18n.lang() !== 'en' && !CQ.missionI18n.has(m.id) ? '<p class="muted small lang-hint">' + T('m.contentNote') + '</p>' : '');
  }

  function briefing() {
    load();
    const b = run.m.briefing, old = saved(run.m);
    const lines = b.lines.map((l, i) => '<p class="term-line" style="animation-delay:' + (i * 0.3) + 's">' + g.render(l) + '</p>').join('');
    const el = CQ.ui.show(top(t('m.briefing'), -1) +
      '<div class="en-block"' + block() + '><div class="term-window"><div class="term-bar"><span><bdi>halcyon-soc</bdi> · ' + esc(CQ.missionI18n.ui('game.teamChat')) + '</span><span>' + esc(CQ.missionI18n.ui('m.briefing')) + '</span></div>' +
      '<div class="term-body"><p class="term-from">' + esc(CQ.missionI18n.ui('game.from')) + ' ' + esc(b.from) + '</p>' + lines + '</div></div>' +
      g.newTermsBox(b.lines) + '</div>' +
      '<div class="step-foot sticky"><button type="button" class="btn ghost" data-go="hub">' + T('m.backMap') + '</button><span class="row tight">' +
      (old ? '<button type="button" class="btn" id="go">' + T('m.restart') + '</button><button type="button" class="btn primary big" id="resume">' + T('m.resume') + '</button>'
        : '<button type="button" class="btn primary big" id="go">' + T('m.start') + '</button>') + '</span></div>', title());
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
    load();
    const m = run.m;
    const s = m.steps[run.i];
    run.stepHints = 0;
    run.stepOver = false;
    const intro = [s.intro, s.prompt].filter(Boolean).map(t => g.block(t)).join('');
    const game = CQ.games[s.type];
    run.list = s.hints || [];
    const hasHints = run.list.length > 0 || !!(game && game.ownHints);
    const el = CQ.ui.show(top(t('m.step', { i: run.i + 1, n: m.steps.length }), run.i) +
      '<section class="panel step-panel"><div class="en-block"' + block() + '><h2>' + esc(s.title) + '</h2>' + intro + '<div id="game"></div>' +
      (hasHints ? '<div class="hint-box" id="hints"><div class="row" style="margin:0"><button type="button" class="btn" id="hint-btn"></button>' +
        '<span class="muted small" dir="auto">' + T('m.hintNote') + '</span></div></div>' : '') + '</div>' +
      '<div class="step-foot sticky"><button type="button" class="btn ghost" data-go="hub">' + T('m.leave') + '</button><span id="next-slot"></span></div></section>', title());

    if (hasHints) {
      el.querySelector('#hint-btn').addEventListener('click', hint);
      hintButton();
    }
    if (!game) {
      el.querySelector('#game').innerHTML = '<p class="muted" dir="auto">' + T('m.missingGame', { type: s.type }) + '</p>';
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
      btn.textContent = t(run.stepOver ? 'm.stepDone' : 'm.noHints');
      return;
    }
    const cost = HINT_COST[Math.min(run.stepHints, HINT_COST.length - 1)];
    btn.textContent = t('m.hint', { i: run.stepHints + 1, n: hints.length, c: cost });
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
    slot.innerHTML = '<button type="button" class="btn primary big" id="next-btn">' + T(last ? 'm.seeResults' : 'm.continue') + ' <span class="arrow" aria-hidden="true">' + CQ.art.icon('arrow') + '</span></button>';
    const btn = slot.querySelector('#next-btn');
    btn.addEventListener('click', next);
    btn.focus({ preventScroll: true });
  }

  /* The first hint of the weakest step: shown when a boss is failed. */
  function weakestTip() {
    let low = 0;
    run.scores.forEach((s, i) => { if (s < run.scores[low]) low = i; });
    const step = run.m.steps[low];
    return { title: step.title, tip: (step.hints || [])[0] || t('m.weakestDefault') };
  }

  function results() {
    load();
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
      const w = weakestTip();
      banner = '<div class="result-banner"><p class="result-big bad glitch" data-text="' + T('m.denied') + '">' + T('m.denied') + '</p>' +
        '<p class="score-line">' + T('m.scoreNeed', { n: score, p: CQ.progress.PASS_MARK }) + '</p></div>' +
        '<p class="fail-tip"><b>' + T('m.tip') + '</b> · ' + T('m.weakest', { t: w.title }) + ' <span' + block() + '>' + g.render(w.tip) + '</span></p>';
    } else {
      banner = '<div class="result-banner"><p class="result-big ok glitch" data-text="' + T('m.secured') + '">' + T('m.secured') + '</p>' +
        '<p class="xp-count" dir="ltr">+<span id="xp-count">0</span> XP</p><p class="score-line">' + T('m.score', { n: score }) + '</p></div>';
    }

    let extra = '';
    const rankName = r => CQ.i18n.maybe('rank.' + r.name, r.name);
    if (res.gain < res.earned) extra += '<p class="muted small">' + T('m.replayXp') + '</p>';
    if (m.boss && res.passedBoss) extra += '<p><strong>' + T('m.bossPassed') + '</strong> ' + T('m.unlocked', { n: m.world + 1 }) + '</p>' + (CQ.progress.world(m.world).practice ? CQ.hub.practice(CQ.progress.world(m.world)) : '');
    if (res.rankUp) extra += '<p><strong>' + T('m.promo') + '</strong> ' + T('m.youAre', { r: rankName(res.rankUp) }) + '</p>';
    if (res.newBadges.length) {
      extra += '<p><strong>' + T(res.newBadges.length > 1 ? 'm.newBadges' : 'm.newBadge') + '</strong> <span dir="ltr">' + res.newBadges.map(b => esc(b.name) + ' (' + esc(b.desc) + ')').join(', ') + '</span></p>';
    }
    const list = arr => '<ul class="check-list"' + block() + '>' + arr.map(x => '<li>' + g.render(x) + '</li>').join('') + '</ul>';
    const nextM = CQ.progress.nextMission(m.id);

    const el = CQ.ui.show(top(t('m.results'), m.steps.length) + '<section class="panel">' + banner +
      '<div class="stats"><span class="stat">' + T('m.hintsUsed') + ' <b>' + run.hints + '</b></span>' +
      '<span class="stat">' + T('m.rank') + ' <b>' + esc(rankName(CQ.progress.rank(CQ.state.get().xp).current)) + '</b></span>' +
      '<span class="stat">' + T('m.totalXp') + ' <b>' + CQ.state.get().xp + '</b></span></div>' + extra +
      (failed ? '' : '<h2>' + T('m.defended') + '</h2>' + list(m.debrief.defended)) +
      '<h2>' + T('m.ideas') + '</h2>' + list(m.debrief.learned) + (m.real ? CQ.guide.box(m.real) : '') +
      '<div class="step-foot sticky"><span class="row tight"><button type="button" class="btn ghost" data-go="hub">' + T('m.backMap') + '</button>' +
      '<button type="button" class="btn" id="replay">' + T('m.replay') + '</button></span>' +
      (nextM ? '<button type="button" class="btn primary big" id="next-m"><span>' + T('m.next', { t: '' }) + '</span><b dir="auto">' + esc(CQ.missionI18n.title(nextM)) + '</b></button>' : '') +
      '</div></section>', title());

    if (failed) CQ.fx.glitch(document.getElementById('win-ops'));
    else CQ.fx.counter(el.querySelector('#xp-count'), res.gain);
    el.querySelector('#replay').addEventListener('click', () => start(m.id));
    if (nextM) el.querySelector('#next-m').addEventListener('click', () => start(nextM.id));

    CQ.feed.game(t(failed ? 'feed.atRisk' : 'feed.secured', { m: CQ.missionI18n.title(CQ.missions[m.id]), n: score }));
    res.newBadges.forEach(b => { const name = CQ.missionI18n.tx(b.name); CQ.ui.toast(t('m.badgeToast', { b: name })); CQ.feed.game(t('m.badgeToast', { b: name })); });
    if (res.rankUp) CQ.ui.toast(t('m.promoToast', { r: rankName(res.rankUp) }));
  }

  /* A mission is on screen (the language switch then leaves it alone). */
  const running = () => !!run && !!document.querySelector('#app .mission-top');

  return { start, running };
})();
