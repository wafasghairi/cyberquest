/*
  CyberQuest mini-game: PHISHING. A simulated inbox. For each email:
    1. read it (links can be inspected safely: hover, focus or tap shows the real address),
    2. Report phishing or Mark safe,
    3. for phishing: tap every clue (sender, subject, a body line, the link or the attachment).
  Email data:
    { from: { name, addr }, subject, body: ['line', ...], link: { text, url }, attachment: 'file.ext',
      verdict: 'phish' | 'safe', clues: ['sender', 'subject', 'b0', 'link', 'attachment', ...],
      need: 3, clueWhy: { sender: '...', b1: '...' }, why }
  "clues" lists EVERY red flag in the email; the player must find "need" of them (default: all).
  The ones not found are explained afterwards.
  Step data: { type: 'phishing', title, intro, emails: [...], hints: [] }
  Email score: half for the right verdict first time, half for clues found without wrong taps
  (1-2 wrong taps = a quarter). Safe emails get the clue half automatically.
*/
CQ.games.phishing = {
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const mails = step.emails;
    const states = mails.map(() => 'new');
    const scores = [];
    let i = 0;

    root.innerHTML = '<div class="inbox"><div class="mail-side"><p class="label">Inbox · halcyon-freight.example <span class="sim-tag">SIMULATED</span></p>' +
      '<ol class="mail-list"></ol></div><div class="mail-view"></div></div>';
    const listEl = root.querySelector('.mail-list');
    const view = root.querySelector('.mail-view');

    function drawList() {
      listEl.innerHTML = mails.map((m, k) => {
        const st = states[k];
        const icon = st === 'phish' ? '⚠' : st === 'safe' ? '✓' : k === i ? '▶' : '•';
        return '<li class="mail-item ' + st + (k === i ? ' current' : '') + '"' + (k === i ? ' aria-current="true"' : '') + '>' +
          '<span class="mail-icon" aria-hidden="true">' + icon + '</span><span><span class="mail-from">' + esc(m.from.name) + '</span>' +
          '<span class="mail-subj">' + esc(m.subject) + '</span></span></li>';
      }).join('');
    }

    function part(id, html) { return '<span class="part" data-part="' + id + '">' + html + '</span>'; }

    function openMail() {
      const m = mails[i];
      let verdictTries = 0;
      let wrongTaps = 0;
      let phase = 'read';
      const found = [];
      const need = Math.min(m.need || m.clues.length, m.clues.length);
      drawList();

      view.innerHTML = '<p class="label">Email ' + (i + 1) + ' of ' + mails.length + '</p>' +
        '<article class="mail" aria-label="Email">' +
        '<div class="mail-head"><p><span class="label">From</span> ' + part('sender', '<b>' + esc(m.from.name) + '</b> &lt;' + esc(m.from.addr) + '&gt;') + '</p>' +
        '<p><span class="label">Subject</span> ' + part('subject', esc(m.subject)) + '</p></div>' +
        '<div class="mail-body">' + m.body.map((t, k) => '<p>' + part('b' + k, esc(t)) + '</p>').join('') +
        (m.link ? '<p><button type="button" class="mail-link part" data-part="link">' + esc(m.link.text) + '</button></p>' : '') +
        (m.attachment ? '<p>' + part('attachment', '<span class="attach">📎 ' + esc(m.attachment) + '</span>') + '</p>' : '') +
        '</div>' + (m.link ? '<p class="link-status mono" aria-live="polite">Hover, focus or tap the link to see where it really goes.</p>' : '') + '</article>' +
        '<div class="row verdict"><button type="button" class="btn danger" data-v="phish">Report phishing</button>' +
        '<button type="button" class="btn" data-v="safe">Mark safe</button></div>' +
        '<p class="clue-count mono" hidden></p><ul class="feedback" aria-live="polite"></ul><div class="row" id="mail-next"></div>';

      const fb = view.querySelector('.feedback');
      const say = (cls, html) => fb.insertAdjacentHTML('beforeend', '<li class="' + cls + '">' + html + '</li>');
      const counter = view.querySelector('.clue-count');
      const status = view.querySelector('.link-status');
      const linkBtn = view.querySelector('.mail-link');

      // Safe link inspection: show the real address instead of opening anything.
      if (linkBtn) {
        const show = () => { status.textContent = 'Real address: ' + m.link.url; status.classList.add('shown'); };
        linkBtn.addEventListener('mouseenter', show);
        linkBtn.addEventListener('focus', show);
        linkBtn.addEventListener('click', () => {
          if (phase === 'clues') return;
          show();
          status.textContent += '  ·  Tip: never click to check a link. Hover over it (or long-press on a phone) and read the address first.';
        });
      }

      view.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => {
        if (phase !== 'read') return;
        if (b.dataset.v === m.verdict) {
          api.sound('ok');
          if (m.verdict === 'safe') {
            say('ok', '<strong>Correct: safe.</strong> ' + g.render(m.why) + g.newTermsBox(m.why));
            finish(verdictTries, 0, 'safe');
          } else {
            say('ok', '<strong>Correct: phishing.</strong> Now tap ' + need + ' red flags in the email.');
            startClues();
          }
        } else {
          verdictTries += 1;
          b.disabled = true;
          api.sound('bad');
          if (api.fail) api.fail();
          say('bad', m.verdict === 'phish'
            ? 'Look again before trusting it. Check the sender address letter by letter, the real link address, and any pressure or unusual request.'
            : 'This one is actually fine. Check the sender domain and what it asks you to do before reporting.');
        }
      }));

      function startClues() {
        phase = 'clues';
        view.querySelectorAll('[data-v]').forEach(b => { b.disabled = true; });
        view.querySelector('.mail').classList.add('picking');
        counter.hidden = false;
        updateCount();
        view.querySelectorAll('.part').forEach(p => {
          if (p.tagName !== 'BUTTON') { p.setAttribute('role', 'button'); p.tabIndex = 0; }
          p.addEventListener('click', () => pick(p));
          p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p); } });
        });
      }

      function updateCount() {
        counter.textContent = 'Red flags found: ' + Math.min(found.length, need) + ' / ' + need +
          (m.clues.length > need ? '  (' + m.clues.length + ' in this email)' : '');
      }

      /* Explain the red flags the player did not tap, then close the email. */
      function revealRest(prefix, taps) {
        m.clues.filter(c => !found.includes(c)).forEach(c => {
          found.push(c);
          const el = view.querySelector('[data-part="' + c + '"]');
          if (el) el.classList.add('found');
          say('ok', '<strong>' + prefix + '</strong> ' + g.render(m.clueWhy[c] || 'Red flag.') + g.newTermsBox(m.clueWhy[c] || ''));
        });
        updateCount();
        say('ok', g.render(m.why) + g.newTermsBox(m.why));
        finish(verdictTries, taps, 'phish');
      }

      function pick(p) {
        if (phase !== 'clues') return;
        const id = p.dataset.part;
        if (found.includes(id)) return;
        if (m.clues.includes(id)) {
          found.push(id);
          p.classList.add('found');
          api.sound('ok');
          say('ok', g.render(m.clueWhy[id] || 'Red flag.') + g.newTermsBox(m.clueWhy[id] || ''));
          updateCount();
          if (found.length >= need) revealRest('Also a red flag:', wrongTaps);
        } else {
          wrongTaps += 1;
          p.classList.add('nope');
          setTimeout(() => p.classList.remove('nope'), 500);
          api.sound('bad');
          say('bad', 'That part looks normal here. Look for the sender address, pressure, unusual requests, the real link or a risky attachment.');
          if (wrongTaps >= 3 && !view.querySelector('.reveal')) {
            view.querySelector('#mail-next').innerHTML = '<button type="button" class="btn ghost reveal">Show the red flags</button>';
            view.querySelector('.reveal').addEventListener('click', () => {
              view.querySelector('#mail-next').innerHTML = '';
              revealRest('Shown:', 99);
            });
          }
        }
      }

      function finish(vTries, taps, verdict) {
        phase = 'done';
        view.querySelector('.mail').classList.remove('picking');
        const verdictPart = vTries === 0 ? 0.5 : 0;
        const cluePart = taps === 0 ? 0.5 : taps <= 2 ? 0.25 : 0;
        scores.push(verdictPart + cluePart);
        states[i] = verdict;
        drawList();
        const slot = view.querySelector('#mail-next');
        if (i + 1 < mails.length) {
          slot.innerHTML = '<button type="button" class="btn primary">Next email</button>';
          const b = slot.querySelector('button');
          b.addEventListener('click', () => { i += 1; openMail(); view.scrollIntoView({ block: 'start' }); });
          b.focus({ preventScroll: true });
        } else {
          slot.innerHTML = '';
          api.done(scores.reduce((a, b) => a + b, 0) / mails.length);
        }
      }
    }

    openMail();
  }
};
