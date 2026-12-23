/*
  CyberQuest game: SIEM. A small security event search, like Splunk or the Elastic stack, but tiny and offline.
  Step data: { type: 'siem', title, intro, fields: ['user','src',...], events: [{time, ...fields}], questions: [
    { q, learn, answer | count: N, needParts: ['user=','| stats'], why, hints:[a,b] } ] }
  The player types a query: "search" words, then pipes. Supported:
    field=value   field!=value   field=*part*   free text    where count > 3
    | stats count by FIELD        | sort [-]FIELD|count      | head N      | table F1 F2      | rare FIELD | top FIELD
  A pick question (count) wants the number of result rows; a text question wants one value, or a value the query must surface.
*/
CQ.games.siem = {
  ownHints: true,
  mount(root, step, api) {
    const esc = CQ.glossary.esc, g = CQ.glossary, list = step.questions;
    const scores = api.saved && api.saved.at < list.length ? api.saved.scores.slice() : [];
    let at = scores.length, tries = 0;

    root.innerHTML = '<div class="lab"><div class="lab-side"><div class="lab-goal"></div><ol class="lab-list"></ol></div>' +
      '<div class="lab-term"><div class="log-bar"><span class="mono">events: ' + step.events.length + ' · fields: ' + step.fields.join(', ') + '</span><span class="sim-tag">SIMULATED SIEM</span></div>' +
      '<form class="siem-in"><span class="term-prompt">search&gt;</span><input id="siem-q" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. action=login_fail | stats count by src | sort -count"></form>' +
      '<div class="lab-out code-out" tabindex="0" aria-live="polite"></div></div></div>';
    const $ = s => root.querySelector(s), out = $('.lab-out'), input = $('#siem-q'), goal = $('.lab-goal');
    let rows = [];

    function run(q) {
      let data = step.events.slice();
      const parts = q.split('|').map(s => s.trim());
      const search = parts.shift() || '';
      search.match(/(?:[^\s"]+|"[^"]*")+/g)?.forEach(tok => {
        const m = /^(\w+)(!?=)(.*)$/.exec(tok);
        if (m) {
          const f = m[1], neg = m[2] === '!=', raw = m[3].replace(/"/g, ''), re = raw.includes('*') ? new RegExp('^' + raw.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i') : null;
          data = data.filter(e => { const v = String(e[f] ?? ''); const hit = re ? re.test(v) : v.toLowerCase() === raw.toLowerCase(); return neg ? !hit : hit; });
        } else { const t = tok.replace(/"/g, '').toLowerCase(); data = data.filter(e => Object.values(e).some(v => String(v).toLowerCase().includes(t))); }
      });
      let cols = step.fields.concat('time').filter(f => data.some(e => f in e));
      parts.forEach(p => {
        let m;
        if (m = /^stats count by (\w+)$/.exec(p)) { const by = {}; data.forEach(e => { by[e[m[1]]] = (by[e[m[1]]] || 0) + 1; }); data = Object.keys(by).map(k => ({ [m[1]]: k, count: by[k] })); cols = [m[1], 'count']; }
        else if (m = /^(top|rare) (\w+)$/.exec(p)) { const by = {}; data.forEach(e => { by[e[m[2]]] = (by[e[m[2]]] || 0) + 1; }); data = Object.keys(by).map(k => ({ [m[2]]: k, count: by[k] })).sort((a, b) => m[1] === 'top' ? b.count - a.count : a.count - b.count); cols = [m[2], 'count']; }
        else if (m = /^sort (-?)(\w+)$/.exec(p)) { const k = m[2], d = m[1] ? -1 : 1; data.sort((a, b) => { const x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * d; }); }
        else if (m = /^head (\d+)$/.exec(p)) data = data.slice(0, +m[1]);
        else if (m = /^where count ?([<>]=?) ?(\d+)$/.exec(p)) data = data.filter(e => { const c = e.count, n = +m[2]; return m[1] === '>' ? c > n : m[1] === '<' ? c < n : m[1] === '>=' ? c >= n : c <= n; });
        else if (m = /^table (.+)$/.exec(p)) cols = m[1].split(/[\s,]+/).filter(Boolean);
        else if (p) throw new Error('I do not understand "| ' + p + '". See the How to box.');
      });
      return { data, cols };
    }

    function show(res) {
      const cols = res.cols.filter(c => res.data.some(e => c in e));
      out.innerHTML = '<p class="muted small">' + res.data.length + ' result row(s)</p>' + (res.data.length ? '<div class="code-table"><table><thead><tr>' + cols.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
        res.data.slice(0, 60).map(e => '<tr>' + cols.map(c => '<td>' + esc(c in e ? String(e[c]) : '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '');
    }
    $('.siem-in').addEventListener('submit', e => {
      e.preventDefault();
      try { const res = run(input.value); rows = res.data; show(res); api.sound('key'); }
      catch (x) { out.innerHTML = '<pre class="lab-err">' + esc(x.message) + '</pre>'; rows = []; api.sound('bad'); }
    });

    const say = (c, h) => goal.querySelector('.feedback').insertAdjacentHTML('beforeend', '<li class="' + c + '">' + h + '</li>');
    function check() {
      const t = list[at], q = input.value.trim();
      if (t.needParts && !t.needParts.every(p => q.replace(/\s+/g, ' ').includes(p))) return miss('Your query is missing a part. Hint: it should contain "' + esc(t.needParts.find(p => !q.replace(/\s+/g, ' ').includes(p))) + '".');
      let res; try { res = run(q); } catch (x) { return miss(esc(x.message)); }
      if (t.count !== undefined) { if (res.data.length === t.count) return solved(); return miss('Your query returns ' + res.data.length + ' rows, I am looking for ' + t.count + '.'); }
      const flat = res.data.flatMap(e => Object.values(e).map(String));
      if (t.answer && flat.includes(String(t.answer)) && res.data.length <= (t.within || 1)) return solved();
      if (t.answer && flat.includes(String(t.answer))) return miss('The answer is in your result, but narrow it down to ' + (t.within || 1) + ' row(s).');
      return miss('Not there yet. Build the query step by step and read the table.');
    }
    function miss(m) {
      tries++; api.sound('bad'); api.fail(); say('bad', m);
      if (tries < 3 || goal.querySelector('.reveal')) return;
      goal.querySelector('.lab-next').innerHTML = '<button type="button" class="btn ghost reveal">Show the query (no points)</button>';
      goal.querySelector('.reveal').addEventListener('click', () => { input.value = list[at].solution || (list[at].hints[1].match(/`([^`]+)`/) || [])[1] || ''; try { show(run(input.value)); } catch (e) {} solved(true); });
    }
    function solved(shown) {
      const t = list[at];
      scores.push(shown ? 0 : tries === 0 ? 1 : tries === 1 ? 0.5 : 0.25);
      if (scores.length < list.length) api.save(scores);
      api.sound(t.award ? 'win' : 'ok');
      say('ok', '<strong>' + (shown ? 'Query shown.' : t.award ? 'Flag found.' : 'Correct.') + '</strong> ' + (t.award && !shown ? '<code class="cmd-code">' + esc(t.award) + '</code> ' : '') + g.render(t.why) + g.newTermsBox(t.why));
      at++; drawList();
      const slot = goal.querySelector('.lab-next');
      if (at < list.length) { slot.innerHTML = '<button type="button" class="btn primary">Next question</button>'; const b = slot.querySelector('button'); b.onclick = () => { draw(); goal.scrollIntoView({ block: 'nearest' }); }; b.focus({ preventScroll: true }); }
      else { slot.innerHTML = ''; api.done(scores.reduce((a, b) => a + b, 0) / list.length); }
    }
    const drawList = () => { $('.lab-list').innerHTML = list.map((t, i) => '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"><span aria-hidden="true">' + (i < at ? '✓' : i === at ? '▶' : '•') + '</span> ' + esc((t.award ? '⚑ ' : '') + (t.title || 'Question ' + (i + 1))) + '</li>').join(''); };
    function draw() {
      const t = list[at];
      tries = 0; api.hints(t.hints || []);
      goal.innerHTML = '<p class="label">Question ' + (at + 1) + ' of ' + list.length + '</p><h3>' + esc(t.title || 'Search') + '</h3>' + g.block(t.q) +
        (t.learn ? '<div class="lab-learn"><span class="label">How to</span><p>' + g.render(t.learn) + '</p></div>' + g.newTermsBox(t.learn) : '') +
        '<div class="row"><button type="button" class="btn primary" data-check>Check this query</button></div><ul class="feedback"></ul><div class="row lab-next"></div>';
      goal.querySelector('[data-check]').onclick = check;
      input.value = t.start || ''; out.innerHTML = '<pre class="lab-dim">Type a query and press Enter to see results. Then press Check.</pre>';
      drawList();
    }
    draw();
  }
};
