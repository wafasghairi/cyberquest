/*
  CyberQuest game: CODE. Write real Python or SQL; hidden tests check it.
  Step data: { type: 'code', lang: 'python' | 'sql', title, intro,
    files: { 'auth.log': 'text' }                 (python: files the program can open)
    setup: 'CREATE TABLE ...', hidden: '...'      (sql: visible data, and other data for the test)
    tasks: [{ title, text, learn, start, tests | solution, ordered, solution, why, award, hints: [small, big] }] }
  A task may bring its own files / setup / hidden. "solution" is shown after three wrong tries. Scores work like in a lab.
*/
CQ.games.code = {
  ownHints: true,
  mount(root, step, api) {
    const u = (k, v) => CQ.missionI18n.ui(k, v);
    const esc = CQ.glossary.esc, g = CQ.glossary, list = step.tasks, sql = step.lang === 'sql';
    const scores = api.saved && api.saved.at < list.length ? api.saved.scores.slice() : [];
    let at = scores.length, tries = 0, busy = false;

    root.innerHTML = '<div class="lab"><div class="lab-side"><div class="lab-goal"></div><ol class="lab-list" aria-label="' + esc(u('code.tasks')) + '"></ol></div>' +
      '<div class="lab-term" dir="ltr"><div class="log-bar"><span class="mono">' + (sql ? 'query.sql' : 'program.py') + '</span><button type="button" class="lab-reset">' + esc(u('code.startOver')) + '</button><span class="sim-tag">REAL ' + (sql ? 'SQL' : 'PYTHON') + '</span></div>' +
      '<textarea class="code-edit" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="' + esc(u('code.yourCode')) + '"></textarea>' +
      '<div class="row code-bar"><button type="button" class="btn" data-run>' + esc(u('code.run')) + '</button><button type="button" class="btn primary" data-check>' + esc(u('code.check')) + '</button><span class="muted small code-state" role="status"></span></div>' +
      '<div class="lab-out code-out" role="log" aria-live="polite" tabindex="0" aria-label="' + esc(u('code.output')) + '"></div><div class="code-files"></div></div></div>';
    const $ = s => root.querySelector(s), edit = $('.code-edit'), out = $('.code-out'), state = $('.code-state'), goal = $('.lab-goal');
    const task = () => list[at];
    const job = test => { const t = task(); return sql ? { lang: 'sql', code: edit.value, setup: t.setup || step.setup, hidden: test ? t.hidden || step.hidden : '', solution: test ? t.solution : '', ordered: t.ordered } : { lang: 'python', code: edit.value, files: Object.assign({}, step.files, t.files), tests: test ? t.tests : '' }; };

    edit.addEventListener('keydown', e => {
      const a = edit.selectionStart, before = edit.value.slice(0, a);
      if (e.key === 'Tab' && !e.shiftKey && !sql) { e.preventDefault(); edit.setRangeText('    ', a, edit.selectionEnd, 'end'); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(false); }
      else if (e.key === 'Enter' && !sql) { e.preventDefault(); const l = before.slice(before.lastIndexOf('\n') + 1); edit.setRangeText('\n' + /^ */.exec(l)[0] + (/:\s*(#.*)?$/.test(l) ? '    ' : ''), a, edit.selectionEnd, 'end'); }
    });
    $('[data-run]').addEventListener('click', () => go(false));
    $('[data-check]').addEventListener('click', () => go(true));
    $('.lab-reset').addEventListener('click', () => { if (confirm(u('code.throw'))) edit.value = task().start || ''; });

    function show(r) {
      const pre = (t, c) => (t ? '<pre' + (c ? ' class="' + c + '"' : '') + '>' + esc(t.replace(/\n$/, '')) + '</pre>' : '');
      const table = r.table ? '<div class="code-table"><table><thead><tr>' + r.table.head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + r.table.rows.map(x => '<tr>' + x.map(v => '<td>' + (v === null ? '<i>NULL</i>' : esc(v)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div><p class="muted small">' + esc(u('code.rows', { n: r.table.count })) + '</p>' : '';
      out.innerHTML = pre(r.out) + table + pre(r.err, 'lab-err') || '<pre class="lab-dim" dir="auto">' + esc(u('code.nothing')) + '</pre>';
    }

    async function go(test) {
      if (busy) return;
      busy = true;
      const slow = setTimeout(() => { state.textContent = u('code.loading'); }, 700);
      state.textContent = u('code.running');
      const mine = at, r = await CQ.runner.run(job(test));
      clearTimeout(slow);
      busy = false;
      if (!root.isConnected || mine !== at) return;
      state.textContent = '';
      show(r);
      if (r.offline) { state.textContent = r.message; return; }
      if (!test) { api.sound(r.err ? 'bad' : 'key'); if (r.message) state.textContent = r.message; return; }
      if (r.ok) solved(tries === 0 ? 1 : tries === 1 ? 0.5 : 0.25); else miss(r.message);
    }

    const say = (cls, html) => goal.querySelector('.feedback').insertAdjacentHTML('beforeend', '<li class="' + cls + '">' + html + '</li>');
    function miss(m) {
      tries += 1;
      api.sound('bad');
      api.fail();
      say('bad', esc(m || u('code.notYet')));
      if (tries < 3 || goal.querySelector('.reveal')) return;
      goal.querySelector('.lab-next').innerHTML = '<button type="button" class="btn ghost reveal">' + esc(u('code.showSolution')) + '</button>';
      goal.querySelector('.reveal').addEventListener('click', () => { edit.value = task().solution; solved(0); });
    }
    function solved(score) {
      const t = task();
      scores.push(score);
      if (scores.length < list.length) api.save(scores);
      api.sound(t.award ? 'win' : 'ok');
      root.querySelectorAll('[data-check], [data-run], .lab-reset').forEach(b => { b.disabled = true; });
      say('ok', '<strong>' + esc(u(score ? t.award ? 'lab.flag' : 'code.passed' : 'code.solutionShown')) + '</strong> ' + (t.award && score ? '<code class="cmd-code">' + esc(t.award) + '</code> ' : '') + g.render(t.why) + g.newTermsBox(t.why));
      const slot = goal.querySelector('.lab-next');
      at += 1;
      drawList();
      if (at < list.length) {
        slot.innerHTML = '<button type="button" class="btn primary">' + esc(u('code.next')) + '</button>';
        const b = slot.querySelector('button');
        b.addEventListener('click', () => { draw(); goal.scrollIntoView({ block: 'nearest' }); });
        b.focus({ preventScroll: true });
      } else { slot.innerHTML = ''; api.done(scores.reduce((a, b) => a + b, 0) / list.length); }
    }
    const drawList = () => { $('.lab-list').innerHTML = list.map((t, i) => '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"><span aria-hidden="true">' + (i < at ? '✓' : i === at ? '▶' : '•') + '</span> ' + esc((t.award ? '⚑ ' : '') + t.title) + '</li>').join(''); };
    function draw() {
      const t = task(), files = Object.assign({}, step.files, t.files);
      tries = 0;
      api.hints(t.hints || []);
      goal.innerHTML = '<p class="label">' + esc(u('code.task', { i: at + 1, n: list.length })) + '</p><h3>' + esc(t.title) + '</h3>' + g.block(t.text) +
        (t.learn ? '<div class="lab-learn"><span class="label">' + esc(u('lab.how')) + '</span><p>' + g.render(t.learn) + '</p></div>' + g.newTermsBox(t.learn) : '') + '<ul class="feedback" aria-live="polite"></ul><div class="row lab-next"></div>';
      edit.value = t.start || '';
      root.querySelectorAll('[data-check], [data-run], .lab-reset').forEach(b => { b.disabled = false; });
      out.innerHTML = '<pre class="lab-dim" dir="auto">' + esc(u('code.intro')) + '</pre>';
      const about = sql ? { 'tables in this database': (t.setup || step.setup).split(';').filter(x => /CREATE TABLE/i.test(x)).map(x => x.trim().replace(/CREATE TABLE /i, '').replace(/\s+/g, ' ')).join('\n') } : files;
      $('.code-files').innerHTML = Object.keys(about).map((n, i) => '<details' + (sql || i === 0 && Object.keys(about).length === 1 ? ' open' : '') + '><summary>' + esc(n) + '</summary><pre>' + esc(about[n].length > 3000 ? about[n].slice(0, 3000) + '\n... (longer)' : about[n]) + '</pre></details>').join('');
      drawList();
    }
    draw();
    CQ.runner.start().catch(() => {});
  }
};
