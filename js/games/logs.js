/*
  CyberQuest mini-game: LOGS. A simulated log viewer with a live filter, then questions about it.
  Step data:
    { type: 'logs', title, intro, source: 'file.log', filters: ['FAIL', ...], lines: ['2026-03-14 02:52:10 ...', ...],
      puzzles: [
        { kind: 'pick', q, line: 12, wrongHint, why }                      select the right line, press Check
        { kind: 'type', q, answer: '10', accept: [], wrongHint, why }       type a value found in the log
      ], hints: [] }
  "line" is the index in "lines" (first line = 0). The filter is case-insensitive and keeps working
  across puzzles. Score = share of puzzles right on the first try. After 2 wrong tries, "Show answer".
*/
CQ.games.logs = {
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const lines = step.lines;
    const total = step.puzzles.length;
    const pad = String(lines.length).length;
    let pi = 0;
    let firstTry = 0;
    let selected = null;

    root.innerHTML = '<div class="logview">' +
      '<div class="log-bar"><span class="label">file</span> <code>' + esc(step.source) + '</code> <span class="sim-tag">SIMULATED</span></div>' +
      '<div class="log-filter"><label class="label" for="log-q">Filter</label>' +
      '<div class="row tight"><input id="log-q" class="decode-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type to filter, e.g. FAIL">' +
      '<button type="button" class="btn" id="log-clear">Clear</button></div>' +
      (step.filters && step.filters.length ? '<div class="chips log-chips"><span class="label">Quick filters:</span>' +
        step.filters.map(f => '<button type="button" class="chip" data-f="' + esc(f) + '">' + esc(f) + '</button>').join('') + '</div>' : '') +
      '<p class="log-count mono" aria-live="polite"></p></div>' +
      '<ol class="log-lines" aria-label="Log lines">' + lines.map((l, i) => '<li><button type="button" class="log-line" data-i="' + i + '" aria-pressed="false">' +
        '<span class="ln">' + String(i + 1).padStart(pad, '0') + '</span><code class="lt"></code></button></li>').join('') + '</ol></div>' +
      '<div class="log-task"></div>';

    const input = root.querySelector('#log-q');
    const count = root.querySelector('.log-count');
    const rows = Array.from(root.querySelectorAll('.log-line'));
    const task = root.querySelector('.log-task');

    /* Show matching lines, with the filter text highlighted. */
    function applyFilter() {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach((row, i) => {
        const text = lines[i];
        const hit = !q || text.toLowerCase().includes(q);
        row.parentElement.hidden = !hit;
        if (hit) shown += 1;
        const code = row.querySelector('.lt');
        if (!q || !hit) { code.textContent = text; return; }
        const at = text.toLowerCase().indexOf(q);
        code.innerHTML = esc(text.slice(0, at)) + '<mark>' + esc(text.slice(at, at + q.length)) + '</mark>' + esc(text.slice(at + q.length));
      });
      count.textContent = q ? shown + ' of ' + lines.length + ' lines match "' + input.value.trim() + '"' : lines.length + ' lines';
    }
    input.addEventListener('input', applyFilter);
    root.querySelector('#log-clear').addEventListener('click', () => { input.value = ''; applyFilter(); input.focus(); });
    root.querySelectorAll('[data-f]').forEach(c => c.addEventListener('click', () => { input.value = c.dataset.f; applyFilter(); api.sound('key'); }));

    function select(i) {
      selected = i;
      rows.forEach((r, k) => r.setAttribute('aria-pressed', String(k === i)));
      const pickInfo = task.querySelector('.pick-info');
      if (pickInfo) pickInfo.textContent = 'Selected: line ' + (i + 1);
      const check = task.querySelector('#pick-check');
      if (check) check.disabled = false;
    }
    rows.forEach((r, i) => r.addEventListener('click', () => { select(i); api.sound('key'); }));

    function draw() {
      const p = step.puzzles[pi];
      let tries = 0;
      let over = false;
      task.innerHTML = '<p class="label">Question ' + (pi + 1) + ' of ' + total + '</p>' +
        '<p class="question">' + g.render(p.q) + '</p>' + g.newTermsBox(p.q) +
        (p.kind === 'pick'
          ? '<div class="row"><span class="pick-info mono muted">' + (selected === null ? 'Select a line in the log above.' : 'Selected: line ' + (selected + 1)) + '</span>' +
            '<button type="button" class="btn primary" id="pick-check"' + (selected === null ? ' disabled' : '') + '>Check this line</button></div>'
          : '<form class="decode-form"><label class="label" for="log-ans">Your answer</label><div class="row tight">' +
            '<input id="log-ans" class="decode-in" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="btn primary">Check</button></div></form>') +
        '<ul class="feedback" aria-live="polite"></ul><div class="row" id="q-next"></div>';
      const fb = task.querySelector('.feedback');
      const say = (cls, html) => fb.insertAdjacentHTML('beforeend', '<li class="' + cls + '">' + html + '</li>');

      function solved(revealed) {
        if (over) return;
        over = true;
        if (tries === 0 && !revealed) firstTry += 1;
        api.sound(revealed ? 'hint' : 'ok');
        say('ok', (revealed ? '<strong>Answer shown.</strong> ' : '') + g.render(p.why) + g.newTermsBox(p.why));
        task.querySelectorAll('.decode-form input, .decode-form button, #pick-check').forEach(el => { el.disabled = true; });
        const slot = task.querySelector('#q-next');
        if (pi + 1 < total) {
          slot.innerHTML = '<button type="button" class="btn primary">Next question</button>';
          const b = slot.querySelector('button');
          b.addEventListener('click', () => { pi += 1; draw(); task.scrollIntoView({ block: 'nearest' }); });
          b.focus({ preventScroll: true });
        } else {
          slot.innerHTML = '';
          api.done(firstTry / total);
        }
      }

      function wrong(msg, reveal) {
        tries += 1;
        api.sound('bad');
        if (api.fail) api.fail();
        say('bad', esc(msg));
        const slot = task.querySelector('#q-next');
        if (tries >= 2 && !slot.querySelector('.reveal')) {
          slot.innerHTML = '<button type="button" class="btn ghost reveal">Show answer (no points for this question)</button>';
          slot.querySelector('.reveal').addEventListener('click', () => { slot.innerHTML = ''; reveal(); solved(true); });
        }
      }

      if (p.kind === 'pick') {
        task.querySelector('#pick-check').addEventListener('click', () => {
          if (selected === null) return;
          if (selected === p.line) { solved(false); return; }
          wrong('Line ' + (selected + 1) + ' is not the one. ' + (p.wrongHint || 'Use the filter to narrow the log down.'), () => {
            input.value = '';
            applyFilter();
            select(p.line);
            rows[p.line].scrollIntoView({ block: 'center' });
          });
        });
      } else {
        const norm = s => String(s).toLowerCase().replace(/\s+/g, '');
        const answers = [p.answer].concat(p.accept || []).map(norm);
        const ans = task.querySelector('#log-ans');
        task.querySelector('form').addEventListener('submit', e => {
          e.preventDefault();
          const v = norm(ans.value);
          if (!v) { ans.focus(); return; }
          if (answers.includes(v)) { solved(false); return; }
          wrong('"' + ans.value.trim() + '" is not it. ' + (p.wrongHint || 'Filter the log and look again.'), () => { ans.value = p.answer; });
        });
      }
    }

    applyFilter();
    draw();
  }
};
