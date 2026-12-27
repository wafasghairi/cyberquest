/*
  CyberQuest mini-game: CHOICE. One question at a time; every answer explains itself.
  Step data: { type: 'choice', title, intro, questions: [{ q, options: [{ text, correct, why }] }], hints: [] }
  Score = share of questions answered right on the first try.
*/
CQ.games.choice = {
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const total = step.questions.length;
    let qi = 0;
    let firstTry = 0;

    function draw() {
      const q = step.questions[qi];
      const opts = q.options.map((o, i) => ({ o, i })).sort(() => Math.random() - 0.5);
      let tries = 0;
      root.innerHTML = '<p class="label">' + esc(CQ.missionI18n.ui('game.question', { i: qi + 1, n: total })) + '</p>' +
        '<p class="question">' + g.render(q.q) + '</p>' + g.newTermsBox(q.q) +
        '<div class="options">' + opts.map(x => '<button type="button" class="option" data-i="' + x.i + '">' + esc(x.o.text) + '</button>').join('') + '</div>' +
        '<ul class="feedback" aria-live="polite"></ul><div class="row" id="q-next"></div>';
      const fb = root.querySelector('.feedback');

      root.querySelectorAll('.option').forEach(btn => btn.addEventListener('click', () => {
        const o = q.options[Number(btn.dataset.i)];
        tries += 1;
        btn.disabled = true;
        btn.classList.add(o.correct ? 'ok' : 'bad');
        fb.insertAdjacentHTML('beforeend', '<li class="' + (o.correct ? 'ok' : 'bad') + '">' + g.render(o.why) + g.newTermsBox(o.why) + '</li>');
        if (!o.correct) { api.sound('bad'); if (api.fail) api.fail(); return; }

        api.sound('ok');
        if (tries === 1) firstTry += 1;
        root.querySelectorAll('.option').forEach(b => { b.disabled = true; });
        if (qi + 1 < total) {
          const slot = root.querySelector('#q-next');
          slot.innerHTML = '<button type="button" class="btn primary">' + esc(CQ.missionI18n.ui('game.nextQuestion')) + '</button>';
          const nextBtn = slot.querySelector('button');
          nextBtn.addEventListener('click', () => { qi += 1; api.sound('click'); draw(); });
          nextBtn.focus({ preventScroll: true });
        } else {
          api.done(firstTry / total);
        }
      }));
    }

    draw();
  }
};
