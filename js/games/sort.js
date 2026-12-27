/*
  CyberQuest mini-game: SORT. Tap an item, then tap the box it belongs in.
  Step data: { type: 'sort', title, prompt, bins: [{ id, label }], items: [{ text, bin, why }], hints: [] }
  Score = share of items placed correctly at the first check.
*/
CQ.games.sort = {
  mount(root, step, api) {
    const esc = CQ.glossary.esc;
    const g = CQ.glossary;
    const items = step.items.map(it => Object.assign({}, it, { at: null, locked: false, wrong: false }))
      .sort(() => Math.random() - 0.5);
    let pick = null;
    let checks = 0;
    let firstRight = 0;

    const zones = [{ id: '', label: CQ.missionI18n.ui('game.notSorted') }].concat(step.bins);
    root.innerHTML = '<div class="sort">' +
      '<div class="sort-pool">' + head(zones[0]) + '<div class="chips" data-zone=""></div></div>' +
      '<div class="bins">' + step.bins.map(b => '<section class="bin">' + head(b) + '<div class="chips" data-zone="' + esc(b.id) + '"></div></section>').join('') + '</div>' +
      '<p class="small" id="sort-status" aria-live="polite"></p>' +
      '<div class="row"><button type="button" class="btn primary" id="sort-check" disabled>' + esc(CQ.missionI18n.ui('game.check')) + '</button></div>' +
      '<ul class="feedback" id="sort-fb"></ul>' +
      '<div class="pick-bar">' + step.bins.map(head).join('') + '</div></div>';

    function head(z) {
      return '<button type="button" class="bin-head" data-bin="' + esc(z.id) + '" aria-label="' + esc(CQ.missionI18n.ui('game.putIn', { x: z.label })) + '">' +
        esc(z.label) + ' <span class="place">' + esc(CQ.missionI18n.ui(z.id ? 'game.placeHere' : 'game.putBack')) + '</span></button>';
    }

    const box = root.querySelector('.sort');
    const status = root.querySelector('#sort-status');
    const checkBtn = root.querySelector('#sort-check');

    function draw() {
      box.classList.toggle('has-pick', pick !== null);
      zones.forEach(z => {
        const zone = root.querySelector('.chips[data-zone="' + z.id + '"]');
        const here = items.filter(it => (it.at || '') === z.id);
        zone.innerHTML = here.length ? here.map(it => {
          const i = items.indexOf(it);
          return '<button type="button" class="chip' + (it.locked ? ' locked' : '') + (it.wrong ? ' wrong' : '') + '" data-i="' + i + '"' +
            (it.locked ? ' disabled' : ' aria-pressed="' + (pick === i) + '"') + '>' + (it.locked ? '✓ ' : '') + '<bdi>' + esc(it.text) + '</bdi>' + '</button>';
        }).join('') : '<span class="empty-note">' + esc(CQ.missionI18n.ui(z.id ? 'game.empty' : 'game.allPlaced')) + '</span>';
      });
      checkBtn.disabled = items.some(it => it.at === null);
    }

    root.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      const bin = e.target.closest('.bin-head');
      if (chip && !chip.disabled) {
        const i = Number(chip.dataset.i);
        pick = pick === i ? null : i;
        status.textContent = pick === null ? '' : CQ.missionI18n.ui('game.selected', { x: items[i].text });
        api.sound('click');
        draw();
      } else if (bin && pick !== null) {
        items[pick].at = bin.dataset.bin || null;
        items[pick].wrong = false;
        pick = null;
        status.textContent = '';
        api.sound('click');
        draw();
      } else if (bin) {
        status.textContent = CQ.missionI18n.ui('game.tapItemFirst');
      }
    });

    checkBtn.addEventListener('click', () => {
      checks += 1;
      const fb = root.querySelector('#sort-fb');
      const wrong = [];
      items.forEach(it => {
        if (it.locked) return;
        if (it.at === it.bin) {
          it.locked = true;
          if (checks === 1) firstRight += 1;
          fb.insertAdjacentHTML('beforeend', '<li class="ok"><strong>' + esc(it.text) + '</strong>: ' + g.render(it.why) + g.newTermsBox(it.why) + '</li>');
        } else {
          it.wrong = true;
          it.at = null;
          wrong.push(it.text);
        }
      });
      pick = null;
      draw();
      if (wrong.length) {
        api.sound('bad');
        if (api.fail) api.fail();
        status.textContent = CQ.missionI18n.ui('game.notYet', { n: wrong.length, x: wrong.join(', ') });
      } else {
        api.sound('ok');
        status.textContent = CQ.missionI18n.ui('game.allSorted') + ' ' + (firstRight === items.length ? CQ.missionI18n.ui('game.perfect') : CQ.missionI18n.ui('game.firstCheck', { n: firstRight, total: items.length }));
        checkBtn.hidden = true;
        api.done(firstRight / items.length);
      }
    });

    draw();
  }
};
