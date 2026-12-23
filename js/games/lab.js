/*
  CyberQuest game: LAB. A real-feeling terminal on simulated machines, with objectives to solve.
  The machines and commands live in js/lab/. This file is only the screen.
  Step data: { type: 'lab', title, intro, lab: { scope, start, hosts, objectives: [
      { title, text, learn, answers: [], flag: true|false, why, hints: [small, big] },
      { title, text, learn, check: (net, sh) => '' or 'what is still wrong', solve: [['hostId', 'command'], ...], award: 'CQ{...}', why, hints } ] } }
  An objective with "check" has no answer to type: the player changes the machines, then presses Check my work.
  "learn" is free. Hints cost XP. Objective score: 1 first try, half after one wrong answer,
  a quarter after more, 0 if the answer is shown. Lab score = average.
*/
CQ.games.lab = {
  ownHints: true,
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const list = step.lab.objectives;
    let sh = CQ.labshell.create(step.lab);
    const scores = [];
    let at = 0, tries = 0, editing = false, back = 0, draft = '', drawn = 0;

    root.innerHTML = '<div class="lab"><div class="lab-side"><div class="lab-goal"></div>' +
      '<ol class="lab-list" aria-label="Objectives"></ol></div>' +
      '<div class="lab-term"><div class="log-bar"><span class="lab-host mono"></span> <button type="button" class="lab-reset">Reset machines</button><span class="sim-tag">SIMULATED</span></div>' +
      '<div class="lab-out" role="log" aria-live="polite" tabindex="0" aria-label="Terminal output"></div>' +
      '<form class="lab-edit" hidden><p class="label"></p><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="File content"></textarea>' +
      '<div class="row"><button type="submit" class="btn primary">Save</button><button type="button" class="btn" data-cancel>Cancel</button></div></form>' +
      '<form class="lab-in" autocomplete="off"><label class="lab-prompt" for="lab-cmd"></label>' +
      '<input id="lab-cmd" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"></form>' +
      '<div class="lab-keys" role="group" aria-label="Helper keys">' +
      [['up', '↑'], ['tab', 'Tab'], ['|', '|'], ['-', '-'], ['/', '/'], ['~', '~'], ['stop', '^C']].map(k => '<button type="button" data-k="' + k[0] + '" aria-label="' + ({ up: 'Previous command', tab: 'Complete the word', stop: 'Stop, clear the line' }[k[0]] || 'Key ' + k[1]) + '">' + k[1] + '</button>').join('') +
      '</div></div></div>';
    const $ = s => root.querySelector(s);
    const goal = $('.lab-goal'), out = $('.lab-out'), input = $('#lab-cmd'), prompt = $('.lab-prompt');

    /* ---- Terminal ---- */
    function print(text, cls) {
      const t = text.replace(/\n$/, '');
      if (!t) return;
      const p = document.createElement('pre');
      if (cls) p.className = cls;
      p.textContent = t;
      out.appendChild(p);
      drawn += 1;
      while (drawn > 300) { out.firstChild.remove(); drawn -= 1; }
    }
    function refresh() {
      prompt.textContent = sh.ask ? sh.ask.text : sh.prompt();
      input.classList.toggle('secret', !!(sh.ask && sh.ask.secret));
      $('.lab-host').textContent = sh.at.host.hostname + (sh.sessions.length > 1 ? '  (via ssh)' : '');
      out.scrollTop = out.scrollHeight;
    }
    function send(line) {
      const asked = sh.ask;
      print((asked ? asked.text : sh.prompt() + ' ') + (asked && asked.secret ? '' : line), 'lab-cmdline');
      const r = asked ? sh.answer(line) : sh.run(line);
      if (r.clear) { out.innerHTML = ''; drawn = 0; }
      print(r.out);
      print(r.err, 'lab-err');
      if (r.err) api.sound('bad'); else api.sound('key');
      back = 0;
      refresh();
      if (sh.edit) editor();
    }

    /* nano: a plain text box over the terminal. */
    function editor() {
      const f = $('.lab-edit'), t = f.querySelector('textarea'), e = sh.edit;
      sh.edit = null;
      editing = true;
      f.querySelector('.label').textContent = 'nano ' + e.name;
      t.value = e.text;
      f.hidden = false;
      out.hidden = $('.lab-in').hidden = $('.lab-keys').hidden = true;
      t.focus();
      const close = msg => {
        editing = false;
        f.hidden = true;
        out.hidden = $('.lab-in').hidden = $('.lab-keys').hidden = false;
        print(msg.text, msg.cls);
        refresh();
        input.focus({ preventScroll: true });
      };
      f.onsubmit = ev => { ev.preventDefault(); const err = e.save(t.value); close(err ? { text: 'nano: ' + err, cls: 'lab-err' } : { text: 'Saved ' + e.name, cls: 'lab-dim' }); };
      f.querySelector('[data-cancel]').onclick = () => close({ text: 'Not saved.', cls: 'lab-dim' });
    }
    function older(step2) {
      if (sh.ask) return;
      if (!back) draft = input.value;
      back = Math.max(0, Math.min(sh.history.length, back + step2));
      input.value = back ? sh.history[sh.history.length - back] : draft;
      input.setSelectionRange(input.value.length, input.value.length);
    }
    function complete() {
      if (sh.ask) return;
      const r = sh.complete(input.value);
      if (r.line !== undefined) input.value = r.line;
      else if (r.options.length) { print(sh.prompt() + ' ' + input.value, 'lab-cmdline'); print(r.options.join('  '), 'lab-dim'); refresh(); }
    }
    function stop() {
      print((sh.ask ? sh.ask.text : sh.prompt() + ' ') + (sh.ask ? '' : input.value) + '^C', 'lab-cmdline');
      sh.ask = null;
      input.value = '';
      refresh();
    }

    $('.lab-in').addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; send(v); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); older(1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); older(-1); }
      else if (e.key === 'Tab' && !e.shiftKey && input.value.trim()) { e.preventDefault(); complete(); }
      else if (e.ctrlKey && e.key.toLowerCase() === 'l') { e.preventDefault(); out.innerHTML = ''; drawn = 0; }
      else if (e.ctrlKey && e.key.toLowerCase() === 'c' && input.selectionStart === input.selectionEnd) { e.preventDefault(); stop(); }
    });
    $('.lab-keys').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = b.dataset.k;
      if (k === 'up') older(1);
      else if (k === 'tab') complete();
      else if (k === 'stop') stop();
      else { input.setRangeText(k, input.selectionStart, input.selectionEnd, 'end'); }
      input.focus({ preventScroll: true });
    });
    out.addEventListener('click', () => { if (!String(window.getSelection())) input.focus({ preventScroll: true }); });

    function fresh() {
      const old = sh.history;
      sh = CQ.labshell.create(step.lab);
      list.slice(0, at).forEach(o => sh.replay(o));
      sh.history.length = 0;
      sh.history.push(...old);
    }
    /* Fresh machines, with the finished objectives done again, so a mistake never costs the whole lab. */
    $('.lab-reset').addEventListener('click', () => {
      if (!confirm('Put all machines back to how they were? Objectives you finished stay done.')) return;
      if (editing) $('[data-cancel]').click();
      fresh();
      out.innerHTML = '';
      drawn = 0;
      print('Machines reset to the start of this objective. You are on ' + sh.at.host.hostname + '.', 'lab-dim');
      refresh();
    });

    /* ---- Objectives ---- */
    function drawList() {
      $('.lab-list').innerHTML = list.map((o, i) => '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '">' +
        '<span aria-hidden="true">' + (i < at ? '✓' : i === at ? '▶' : '•') + '</span> ' + esc(o.flag ? '⚑ ' + o.title : o.title) + '</li>').join('');
    }
    function drawGoal() {
      const o = list[at];
      tries = 0;
      api.hints(o.hints || []);
      goal.innerHTML = '<p class="label">Objective ' + (at + 1) + ' of ' + list.length + '</p><h3>' + esc(o.title) + '</h3>' + g.block(o.text) +
        (o.learn ? '<div class="lab-learn"><span class="label">How to</span><p>' + g.render(o.learn) + '</p></div>' + g.newTermsBox(o.learn) : '') +
        (o.check ? '<form class="lab-answer"><button type="submit" class="btn primary">Check my work</button></form>' :
        '<form class="lab-answer" autocomplete="off"><label class="label" for="lab-ans">' + (o.flag ? 'Flag, like CQ{...}' : 'Your answer') + '</label>' +
        '<div class="row tight"><input id="lab-ans" class="decode-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">' +
        '<button type="submit" class="btn primary">Submit</button></div></form>') + '<ul class="feedback" aria-live="polite"></ul><div class="row lab-next"></div>';
      drawList();
      const norm = s => String(s).toLowerCase().replace(/\s+/g, '').replace(/^flag\d*:/, '');
      const ans = goal.querySelector('#lab-ans');
      goal.querySelector('form').addEventListener('submit', e => {
        e.preventDefault();
        if (o.check) {
          const left = o.check(sh.net, sh);
          if (!left) solved(tries === 0 ? 1 : tries === 1 ? 0.5 : 0.25); else miss(esc(left));
          return;
        }
        if (!norm(ans.value)) { ans.focus(); return; }
        if (o.answers.map(norm).includes(norm(ans.value))) solved(tries === 0 ? 1 : tries === 1 ? 0.5 : 0.25);
        else miss(esc('"' + ans.value.trim() + '" is not it. ' + (o.flag ? 'A flag starts with CQ{ and ends with }. Copy it exactly.' : 'Read the output again, or use a hint.')));
      });

      function miss(html) {
        tries += 1;
        api.sound('bad');
        api.fail();
        say('bad', html);
        if (tries < 3 || goal.querySelector('.reveal')) return;
        goal.querySelector('.lab-next').innerHTML = '<button type="button" class="btn ghost reveal">Show answer (no points for this objective)</button>';
        goal.querySelector('.reveal').addEventListener('click', () => {
          if (o.check) {
            say('ok', 'Done for you: ' + o.solve.map(c => '<code class="cmd-code">' + esc(c[1]) + '</code> on ' + esc(sh.net.hosts[c[0]].hostname)).join(', then '));
            o.solve.forEach(c => sh.exec(c[0], c[1]));
          } else ans.value = o.answers[0];
          solved(0);
        });
      }

      function say(cls, html) { goal.querySelector('.feedback').insertAdjacentHTML('beforeend', '<li class="' + cls + '">' + html + '</li>'); }
      function solved(score) {
        scores.push(score);
        if (scores.length < list.length) api.save(scores);
        api.sound(o.flag ? 'win' : 'ok');
        goal.querySelectorAll('.lab-answer input, .lab-answer button').forEach(x => { x.disabled = true; });
        say('ok', (score ? '<strong>' + (o.flag ? 'Flag captured.' : 'Correct.') + '</strong> ' : '<strong>Answer shown.</strong> ') + (o.award && score ? '<code class="cmd-code">' + esc(o.award) + '</code> ' : '') + g.render(o.why) + g.newTermsBox(o.why));
        const slot = goal.querySelector('.lab-next');
        at += 1;
        drawList();
        if (at < list.length) {
          slot.innerHTML = '<button type="button" class="btn primary">Next objective</button>';
          const b = slot.querySelector('button');
          b.addEventListener('click', () => { drawGoal(); goal.scrollIntoView({ block: 'nearest' }); if (!CQ.desk.isMobile()) input.focus({ preventScroll: true }); });
          b.focus({ preventScroll: true });
        } else {
          slot.innerHTML = '';
          api.done(scores.reduce((a, b) => a + b, 0) / list.length);
        }
      }
    }

    if (api.saved && api.saved.at < list.length) {
      scores.push(...api.saved.scores);
      at = scores.length;
      fresh();
      print('Welcome back. The work you finished is still in place.', 'lab-dim');
      print('You are on ' + sh.at.host.hostname + '.', 'lab-dim');
    }
    else print('Connected to ' + sh.at.host.hostname + ' (simulated). Type help to see your tools.', 'lab-dim');
    drawGoal();
    refresh();
  }
};
