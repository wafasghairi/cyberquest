/*
  CyberQuest mini-game: HASHLAB. A real SHA-256 hasher (js/sha256.js) and two puzzle kinds:
    { kind: 'compare', q, texts: ['A', 'B'], why }
        hash each listed text in the hasher; solved when all of them have been hashed.
    { kind: 'crack', q, account, secret, inList: true|false, why, wrongHint }
        a leaked hash (made from "secret"). Try words from the step's wordlist.
        If inList: solved when your hash matches. If not: the right move is "Not in the wordlist".
  Step data: { type: 'hashlab', title, intro, wordlist: [...], puzzles: [...], hints: [] }
  Score = share of puzzles solved without a wrong move. After 2 wrong moves, "Show answer" appears.
*/
CQ.games.hashlab = {
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const total = step.puzzles.length;
    let pi = 0;
    let clean = 0;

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

      function solved(revealed) {
        if (over) return;
        over = true;
        if (tries === 0 && !revealed) clean += 1;
        api.sound(revealed ? 'hint' : 'ok');
        say('ok', (revealed ? '<strong>' + esc(CQ.missionI18n.ui('game.shown')) + '</strong> ' : '') + g.render(p.why) + g.newTermsBox(p.why));
        box.querySelectorAll('button, input').forEach(el => { el.disabled = true; });
        const slot = root.querySelector('#q-next');
        if (pi + 1 < total) {
          slot.innerHTML = '<button type="button" class="btn primary">' + esc(CQ.missionI18n.ui('game.nextPuzzle')) + '</button>';
          const b = slot.querySelector('button');
          b.addEventListener('click', () => { pi += 1; draw(); });
          b.focus({ preventScroll: true });
        } else {
          slot.innerHTML = '';
          api.done(clean / total);
        }
      }

      function wrong(msg, reveal) {
        tries += 1;
        api.sound('bad');
        if (api.fail) api.fail();
        say('bad', esc(msg));
        const slot = root.querySelector('#q-next');
        if (tries >= 2 && reveal && !slot.querySelector('.reveal')) {
          slot.innerHTML = '<button type="button" class="btn ghost reveal">' + esc(CQ.missionI18n.ui('game.showPuzzle')) + '</button>';
          slot.querySelector('.reveal').addEventListener('click', () => { slot.innerHTML = ''; reveal(); solved(true); });
        }
      }

      if (p.kind === 'crack') crack(p, box, solved, wrong);
      else compare(p, box, solved);
    }

    /* The hasher: an input whose SHA-256 updates as you type. */
    function hasher(box, label) {
      box.insertAdjacentHTML('beforeend', '<div class="hasher"><label class="label" for="hash-in">' + esc(label) + '</label>' +
        '<input id="hash-in" class="decode-in" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '<p class="hash-row"><span class="label">SHA-256</span><code class="hash-out" aria-live="polite">' + CQ.sha256('') + '</code></p></div>');
      const input = box.querySelector('#hash-in');
      const out = box.querySelector('.hash-out');
      return {
        input,
        set(text) { input.value = text; input.dispatchEvent(new Event('input')); },
        onHash(fn) {
          input.addEventListener('input', () => { const h = CQ.sha256(input.value); out.textContent = h; fn(input.value, h); });
        }
      };
    }

    function compare(p, box, solved) {
      const seen = {};
      box.innerHTML = '<ul class="targets">' + p.texts.map((t, i) => '<li data-i="' + i + '"><span class="tick" aria-hidden="true">○</span> ' + esc(CQ.missionI18n.ui('game.hashWord')) + ' <code>' + esc(t) + '</code></li>').join('') + '</ul>';
      const h = hasher(box, CQ.missionI18n.ui('game.typeExactly'));
      box.insertAdjacentHTML('beforeend', '<ol class="hash-log" aria-label="' + esc(CQ.missionI18n.ui('game.yourHashes')) + '"></ol>');
      const log = box.querySelector('.hash-log');
      h.onHash((text, hash) => {
        const i = p.texts.indexOf(text);
        if (i < 0 || seen[i]) return;
        seen[i] = true;
        api.sound('key');
        const li = box.querySelector('.targets li[data-i="' + i + '"]');
        li.classList.add('done');
        li.querySelector('.tick').textContent = '●';
        log.insertAdjacentHTML('beforeend', '<li><code>' + esc(text) + '</code><code class="hash-out">' + hash + '</code></li>');
        if (p.texts.every((t, k) => seen[k])) solved(false);
      });
      h.input.focus({ preventScroll: true });
    }

    function crack(p, box, solved, wrong) {
      const target = CQ.sha256(p.secret);
      box.innerHTML = '<div class="leak"><span class="sim-tag">' + esc(CQ.missionI18n.ui('game.simLeak')) + '</span> <span class="label">' + esc(CQ.missionI18n.ui('game.account')) + '</span> <code>' + esc(p.account) + '</code>' +
        '<p class="hash-row"><span class="label">' + esc(CQ.missionI18n.ui('game.leaked')) + '</span><code class="hash-out target">' + target + '</code></p></div>' +
        '<p class="label">' + esc(CQ.missionI18n.ui('game.wordlist')) + '</p>' +
        '<div class="chips wordlist">' + step.wordlist.map(w => '<button type="button" class="chip" dir="auto" data-w="' + esc(w) + '">' + esc(w) + '</button>').join('') + '</div>';
      const h = hasher(box, CQ.missionI18n.ui('game.typeGuess'));
      box.insertAdjacentHTML('beforeend', '<p class="match-status mono" aria-live="polite">' + esc(CQ.missionI18n.ui('game.noMatchYet')) + '</p>' +
        '<div class="row"><button type="button" class="btn" id="not-in-list">' + esc(CQ.missionI18n.ui('game.notInList')) + '</button></div>');
      const status = box.querySelector('.match-status');
      box.querySelectorAll('.wordlist .chip').forEach(c => c.addEventListener('click', () => {
        c.classList.add('tried');
        h.set(c.dataset.w);
      }));
      h.onHash((text, hash) => {
        api.sound('key');
        if (hash === target) {
          status.textContent = CQ.missionI18n.ui('game.match', { x: text });
          status.classList.add('is-match');
          if (p.inList) solved(false);
        } else {
          status.textContent = text ? CQ.missionI18n.ui('game.noMatchFor', { x: text }) : CQ.missionI18n.ui('game.noMatchYet');
        }
      });
      box.querySelector('#not-in-list').addEventListener('click', () => {
        if (!p.inList) { status.textContent = CQ.missionI18n.ui('game.notCracked'); solved(false); return; }
        wrong(p.wrongHint || CQ.missionI18n.ui('game.itIsInList'), () => h.set(p.secret));
      });
    }

    draw();
  }
};
