/*
  CyberQuest mini-game: DECODER. A list of puzzles, three kinds:
    { kind: 'bits', q, target, why }
        8 switches worth 128..1; turn them on to build the target number.
    { kind: 'type', q, code, table: [[code, meaning], ...], answer, accept: [], wrongHint, why }
        read the code (with an optional lookup table) and type the answer.
    { kind: 'tool', q, code, answer, accept: [], wrongHint, why }
        a simulated decoding workbench: try Binary, Hex or Base64 on the code, then type what it says.
        Trying decodings is free; only wrong typed answers count.
  Step data: { type: 'decoder', title, intro, puzzles: [...], hints: [] }
  Score = share of puzzles solved on the first try. After 2 wrong tries, "Show answer" appears.
*/
CQ.games.decoder = {
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const total = step.puzzles.length;
    const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
    let pi = 0;
    let firstTry = 0;

    function draw() {
      const p = step.puzzles[pi];
      let tries = 0;
      let over = false;
      root.innerHTML = '<p class="label">' + esc(CQ.missionI18n.ui('game.puzzle', { i: pi + 1, n: total })) + '</p>' +
        '<p class="question">' + g.render(p.q) + '</p>' + g.newTermsBox(p.q) +
        '<div class="puzzle"></div><ul class="feedback" aria-live="polite"></ul><div class="row" id="q-next"></div>';
      const box = root.querySelector('.puzzle');
      const fb = root.querySelector('.feedback');
      const say = (cls, html) => fb.insertAdjacentHTML('beforeend', '<li class="' + cls + '">' + html + '</li>');

      function lock() { box.querySelectorAll('button, input').forEach(el => { el.disabled = true; }); }

      function solved(clean, revealed) {
        if (over) return;
        over = true;
        if (clean) firstTry += 1;
        api.sound(revealed ? 'hint' : 'ok');
        say('ok', (revealed ? '<strong>' + esc(CQ.missionI18n.ui('game.shown')) + '</strong> ' : '') + g.render(p.why) + g.newTermsBox(p.why));
        lock();
        const slot = root.querySelector('#q-next');
        if (pi + 1 < total) {
          slot.innerHTML = '<button type="button" class="btn primary">' + esc(CQ.missionI18n.ui('game.nextPuzzle')) + '</button>';
          const b = slot.querySelector('button');
          b.addEventListener('click', () => { pi += 1; draw(); });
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
        const slot = root.querySelector('#q-next');
        if (tries >= 2 && !slot.querySelector('.reveal')) {
          slot.innerHTML = '<button type="button" class="btn ghost reveal">' + esc(CQ.missionI18n.ui('game.showPuzzle')) + '</button>';
          slot.querySelector('.reveal').addEventListener('click', () => { reveal(); slot.innerHTML = ''; solved(false, true); });
        }
      }

      const ok = () => solved(tries === 0);
      if (p.kind === 'bits') bits(p, box, ok, wrong);
      else if (p.kind === 'tool') tool(p, box, ok, wrong);
      else typed(p, box, ok, wrong);
    }

    /* 8 switches. Each one is worth double the one on its right. */
    function bits(p, box, ok, wrong) {
      const on = PLACES.map(() => false);
      const value = () => PLACES.reduce((sum, v, i) => sum + (on[i] ? v : 0), 0);
      box.innerHTML = '<div class="bits" role="group" aria-label="' + esc(CQ.missionI18n.ui('game.switches')) + '">' +
        PLACES.map((v, i) => '<button type="button" class="bit" data-i="' + i + '" aria-pressed="false" aria-label="' + esc(CQ.missionI18n.ui('game.switchWorth', { n: v })) + '">' +
          '<span class="bit-val">0</span><span class="bit-place">' + v + '</span></button>').join('') + '</div>' +
        '<p class="bit-total mono">' + esc(CQ.missionI18n.ui('game.binary')) + ' <b class="bit-bin">00000000</b> = <b class="bit-num">0</b> <span class="muted">· ' + esc(CQ.missionI18n.ui('game.target')) + ' ' + p.target + '</span></p>' +
        '<div class="row"><button type="button" class="btn primary" id="bits-check">' + esc(CQ.missionI18n.ui('game.check')) + '</button></div>';

      function refresh() {
        box.querySelectorAll('.bit').forEach((b, i) => {
          b.setAttribute('aria-pressed', String(on[i]));
          b.querySelector('.bit-val').textContent = on[i] ? '1' : '0';
        });
        box.querySelector('.bit-bin').textContent = on.map(x => (x ? '1' : '0')).join('');
        box.querySelector('.bit-num').textContent = String(value());
      }

      box.querySelectorAll('.bit').forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        on[i] = !on[i];
        api.sound('key');
        refresh();
      }));
      box.querySelector('#bits-check').addEventListener('click', () => {
        const v = value();
        if (v === p.target) { ok(); return; }
        const gap = v < p.target ? CQ.missionI18n.ui('game.needMore', { n: p.target - v }) : CQ.missionI18n.ui('game.tooMuch', { n: v - p.target });
        wrong(CQ.missionI18n.ui('game.youMade', { v, t: p.target, gap }), () => {
          PLACES.forEach((v2, i) => { on[i] = (p.target & v2) !== 0; });
          refresh();
        });
      });
    }

    /* Answer box shared by 'type' and 'tool'. Spaces and letter case do not matter. */
    function answerForm(p, box, ok, wrong) {
      const norm = s => String(s).toUpperCase().replace(/\s+/g, '');
      const answers = [p.answer].concat(p.accept || []).map(norm);
      box.insertAdjacentHTML('beforeend', '<form class="decode-form"><label class="label" for="decode-in">' + esc(CQ.missionI18n.ui('game.yourAnswer')) + '</label>' +
        '<div class="row tight"><input id="decode-in" class="decode-in" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<button type="submit" class="btn primary">' + esc(CQ.missionI18n.ui('game.check')) + '</button></div></form>');
      const input = box.querySelector('#decode-in');
      box.querySelector('form').addEventListener('submit', e => {
        e.preventDefault();
        const v = norm(input.value);
        if (!v) { input.focus(); return; }
        if (answers.includes(v)) { ok(); return; }
        wrong(CQ.missionI18n.ui('game.notIt', { x: input.value.trim(), hint: p.wrongHint || CQ.missionI18n.ui('game.checkGroups') }), () => { input.value = p.answer; });
      });
    }

    /* Read a code (with an optional lookup table) and type the answer. */
    function typed(p, box, ok, wrong) {
      const table = p.table ? '<table class="dtable"><caption class="label">' + esc(CQ.missionI18n.ui('game.lookup')) + '</caption><tbody>' +
        p.table.map(r => '<tr><td class="mono">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table>' : '';
      box.innerHTML = '<pre class="code-block" aria-label="' + esc(CQ.missionI18n.ui('game.codeToDecode')) + '">' + esc(p.code) + '</pre>' + table;
      answerForm(p, box, ok, wrong);
    }

    /* Real decoders used by the simulated workbench. Unprintable bytes show as a dot. */
    const printable = codes => codes.map(c => (c >= 32 && c <= 126 ? String.fromCharCode(c) : '·')).join('');
    const DECODE = {
      binary: s => {
        const groups = s.trim().split(/\s+/);
        if (!groups.every(x => /^[01]{8}$/.test(x))) return { error: CQ.missionI18n.ui('game.notBinary') };
        return { text: printable(groups.map(x => parseInt(x, 2))) };
      },
      hex: s => {
        const t = s.replace(/\s+/g, '');
        if (!/^[0-9a-fA-F]+$/.test(t) || t.length % 2) return { error: CQ.missionI18n.ui('game.notHex') };
        return { text: printable(t.match(/../g).map(x => parseInt(x, 16))) };
      },
      base64: s => {
        const t = s.replace(/\s+/g, '');
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(t) || t.length % 4) return { error: CQ.missionI18n.ui('game.notBase64') };
        try { return { text: printable(Array.from(atob(t), ch => ch.charCodeAt(0))) }; }
        catch (e) { return { error: CQ.missionI18n.ui('game.badBase64') }; }
      }
    };
    const LABEL = { binary: CQ.missionI18n.ui('game.binName'), hex: CQ.missionI18n.ui('game.hexName'), base64: 'Base64' };

    function tool(p, box, ok, wrong) {
      box.innerHTML = '<pre class="code-block" aria-label="' + esc(CQ.missionI18n.ui('game.codeToDecode')) + '">' + esc(p.code) + '</pre>' +
        '<div class="workbench"><span class="label">' + esc(CQ.missionI18n.ui('game.workbench')) + '</span>' +
        '<div class="row tight tool-btns" role="group" aria-label="' + esc(CQ.missionI18n.ui('game.chooseDecoding')) + '">' +
        Object.keys(DECODE).map(m => '<button type="button" class="btn tool-btn" data-m="' + m + '" aria-pressed="false">' + LABEL[m] + '</button>').join('') +
        '</div><pre class="code-block tool-out is-empty" aria-live="polite" dir="auto">' + esc(CQ.missionI18n.ui('game.output')) + '</pre></div>';
      const out = box.querySelector('.tool-out');
      box.querySelectorAll('.tool-btn').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('.tool-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        const r = DECODE[b.dataset.m](p.code);
        out.classList.remove('is-empty');
        out.classList.toggle('is-error', !!r.error);
        out.textContent = LABEL[b.dataset.m] + (r.error ? ': ' + r.error : ' → ' + r.text);
        api.sound(r.error ? 'bad' : 'key');
      }));
      answerForm(p, box, ok, wrong);
    }

    draw();
  }
};
