/* CyberQuest: "How a message travels". An isometric scene of one request going from a phone to a bank.
   Each stop has an attacker and a defense the player can switch on and off. Everything in it is made up. */
CQ.journey = (() => {
  const t = (k, v) => CQ.i18n.t(k, v);
  const esc = s => CQ.glossary.esc(s);

  /* ---- Small isometric drawing kit ---- */
  const C = 0.866;
  const pt = (o, x, y, z) => [o[0] + (x - y) * C, o[1] + (x + y) * 0.5 - (z || 0)];
  const poly = (pts, fill, extra) => '<polygon points="' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
  const line = (a, b, color, w) => '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="' + color + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"/>';
  /* A box centred on (x, y): tone = [top, left face, right face]. */
  function box(o, x, y, z, w, d, h, tone) {
    const a = x - w / 2, b = x + w / 2, c = y - d / 2, e = y + d / 2, q = z + h;
    return poly([pt(o, a, e, z), pt(o, b, e, z), pt(o, b, e, q), pt(o, a, e, q)], tone[1]) +
      poly([pt(o, b, c, z), pt(o, b, e, z), pt(o, b, e, q), pt(o, b, c, q)], tone[2]) +
      poly([pt(o, a, c, q), pt(o, b, c, q), pt(o, b, e, q), pt(o, a, e, q)], tone[0]);
  }
  const tile = o => box(o, 0, 0, -16, 120, 120, 16, ['#24404A', '#13262D', '#183039']);

  /* ---- The five places ---- */
  const AT = [[105, 385], [285, 255], [495, 375], [700, 250], [890, 385]];

  function person(o, skin, shirt, hair) {
    const [x, y] = o;
    return '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="30" ry="14" fill="#000" opacity=".3"/>' +
      '<path d="M' + (x - 14) + ' ' + y + 'v-34h11v34zM' + (x + 3) + ' ' + y + 'v-34h11v34z" fill="#2E3A59"/>' +
      '<path d="M' + (x - 22) + ' ' + (y - 30) + 'q0-44 22-44t22 44z" fill="' + shirt + '"/>' +
      '<circle cx="' + x + '" cy="' + (y - 90) + '" r="18" fill="' + skin + '"/>' +
      '<path d="M' + (x - 20) + ' ' + (y - 88) + 'q-2-26 20-26t20 26q-8-4-10-14q-10 12-30 14z" fill="' + hair + '"/>' +
      '<circle cx="' + (x - 6) + '" cy="' + (y - 88) + '" r="2" fill="#1b1b1b"/><circle cx="' + (x + 7) + '" cy="' + (y - 88) + '" r="2" fill="#1b1b1b"/>';
  }

  const phone = o => person(o, '#F1C29B', '#1FB58F', '#4A2E22') +
    '<rect x="' + (o[0] + 18) + '" y="' + (o[1] - 68) + '" width="20" height="34" rx="4" fill="#0E1720" stroke="#D7E4EA" stroke-width="2"/>' +
    '<rect x="' + (o[0] + 22) + '" y="' + (o[1] - 62) + '" width="12" height="18" rx="1" fill="#39FF88"/>';

  function tower(o) {
    const leg = (sx, sy, k) => pt(o, sx * (34 - k * 27), sy * (34 - k * 27), k * 175);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    let s = box(o, 0, 0, 0, 84, 84, 8, ['#8A99A8', '#56636F', '#6B7A88']);
    corners.forEach(c => { s += line(leg(c[0], c[1], 0.05), leg(c[0], c[1], 1), '#D5DEE6', 3.5); });
    [0.05, 0.3, 0.55, 0.8].forEach(k => corners.forEach((c, i) => {
      const n = corners[(i + 1) % 4];
      s += line(leg(c[0], c[1], k), leg(n[0], n[1], k + 0.2), '#A9B8C4', 1.6) + line(leg(c[0], c[1], k + 0.2), leg(n[0], n[1], k + 0.2), '#A9B8C4', 1.6);
    }));
    const top = pt(o, 0, 0, 190);
    s += line(pt(o, 0, 0, 175), top, '#D5DEE6', 4) + '<circle cx="' + top[0] + '" cy="' + top[1] + '" r="7" fill="#FF5D6C"/>';
    [20, 34].forEach(r => { s += '<path class="iso-wave" d="M' + (top[0] - r) + ' ' + (top[1] - r * 0.8) + 'q' + (-r * 0.5) + ' ' + (r * 0.8) + ' 0 ' + (r * 1.6) + 'M' + (top[0] + r) + ' ' + (top[1] - r * 0.8) + 'q' + (r * 0.5) + ' ' + (r * 0.8) + ' 0 ' + (r * 1.6) + '" fill="none" stroke="#5FD6FF" stroke-width="3" stroke-linecap="round"/>'; });
    return s;
  }

  function carrier(o) {
    let s = box(o, 0, 0, 0, 80, 80, 116, ['#B9A4FF', '#6C55C4', '#8770DD']);
    for (let z = 18; z < 100; z += 26) for (let k = -24; k <= 16; k += 20) {
      s += poly([pt(o, k, 40, z), pt(o, k + 11, 40, z), pt(o, k + 11, 40, z + 14), pt(o, k, 40, z + 14)], '#FFE28A') +
        poly([pt(o, 40, k, z), pt(o, 40, k + 11, z), pt(o, 40, k + 11, z + 14), pt(o, 40, k, z + 14)], '#D9F3FF');
    }
    const r = pt(o, 0, 0, 116);
    return s + line(r, [r[0], r[1] - 30], '#D5DEE6', 3) + '<ellipse cx="' + r[0] + '" cy="' + (r[1] - 36) + '" rx="17" ry="12" fill="#E8EEF2" stroke="#8A99A8" stroke-width="3" transform="rotate(-24 ' + r[0] + ' ' + (r[1] - 36) + ')"/>';
  }

  function cloud(o) {
    let s = '';
    [-40, 0, 40].forEach((x, i) => {
      s += box(o, x, -x * 0.2, 0, 30, 56, 78, ['#57718C', '#2A3B50', '#364B63']);
      for (let z = 12; z < 72; z += 13) {
        const a = pt(o, x - 9, -x * 0.2 + 28, z), b = pt(o, x + 5, -x * 0.2 + 28, z);
        s += line(a, b, '#14202C', 4) + '<circle class="iso-led" style="animation-delay:' + ((i + z) % 7) / 5 + 's" cx="' + (b[0] + 4) + '" cy="' + (b[1] + 2) + '" r="2.6" fill="#39FF88"/>';
      }
    });
    const [x, y] = [o[0], o[1] - 138];
    return s + '<path class="iso-float" d="M' + (x - 44) + ' ' + (y + 18) + 'a22 22 0 0 1 4-43a32 32 0 0 1 60-9a25 25 0 0 1 24 52z" fill="#EAF6FF" stroke="#8CC8F0" stroke-width="3" stroke-linejoin="round"/>';
  }

  function bank(o) {
    const sand = ['#F2DCA8', '#B8975A', '#D5B878'];
    let s = box(o, 0, 0, 0, 108, 92, 10, sand) + box(o, -6, -6, 10, 74, 62, 62, ['#C9AE74', '#8E7443', '#A88C56']);
    [-34, -12, 10, 32].forEach(x => { s += box(o, x, 36, 10, 9, 9, 62, ['#FFF4D6', '#D9C394', '#EBD9AE']); });
    [-18, 8].forEach(y => { s += box(o, 42, y, 10, 9, 9, 62, ['#FFF4D6', '#D9C394', '#EBD9AE']); });
    s += box(o, 0, 0, 72, 104, 90, 10, sand);
    const a = pt(o, -52, 45, 82), b = pt(o, 52, 45, 82), c = pt(o, 52, -45, 82), r1 = pt(o, 0, 45, 122), r2 = pt(o, 0, -45, 122), d = pt(o, -52, -45, 82);
    return s + poly([d, a, r1, r2], '#E58F6B') + poly([r1, r2, c, b], '#C96F4F') + poly([a, b, r1], '#F2DCA8') +
      '<circle cx="' + pt(o, 0, 45, 96)[0] + '" cy="' + pt(o, 0, 45, 96)[1] + '" r="8" fill="#FFD34D" stroke="#8E7443" stroke-width="2"/>';
  }

  const DRAW = [phone, tower, carrier, cloud, bank];
  const ATTACK_AT = [[215, 455], [385, 190], [600, 450], [805, 180], [775, 470]];

  function floor() {
    let s = '';
    for (let k = -20; k <= 20; k++) {
      const x = k * 70;
      s += line([x, 0], [x + 940, 543], '#1D343D', 1) + line([x + 940, 0], [x, 543], '#1D343D', 1);
    }
    return s;
  }

  function scene(full) {
    let s = '<svg class="iso" viewBox="0 0 1000 ' + (full ? 540 : 500) + '" direction="ltr" aria-hidden="true">' + floor();
    for (let i = 0; i < 4; i++) s += '<line class="iso-wire" data-wire="' + (i + 2) + '" x1="' + AT[i][0] + '" y1="' + AT[i][1] + '" x2="' + AT[i + 1][0] + '" y2="' + AT[i + 1][1] + '"/>';
    AT.forEach((o, i) => { s += '<g class="iso-place" data-s="' + (i + 1) + '">' + tile(o) + DRAW[i](o) + '</g>'; });
    if (full) {
      AT.forEach((o, i) => {
        s += '<g class="iso-label" data-s="' + (i + 1) + '"><rect rx="14" height="30"/><text x="' + o[0] + '" y="' + (o[1] + 92) + '" text-anchor="middle">' + (i + 1) + ' · ' + esc(t('journey.' + (i + 1) + '.name')) + '</text></g>';
      });
      s += '<g class="iso-foe">' + person([0, 0], '#C99B7A', '#6E1F2B', '#2A1014') + '<path d="M-24-84q0-38 24-38t24 38q-4 12-6 14q2-34-18-34t-18 34q-4-4-6-14z" fill="#8F2C3B"/>' +
        '<g class="iso-mark"><circle cx="30" cy="-116" r="17"/><text x="30" y="-109" text-anchor="middle"></text></g></g>' +
        '<g class="iso-mail"><g class="iso-mail-in"><rect x="-24" y="-17" width="48" height="34" rx="4"/><path class="flap" d="M-24-15L0 3L24-15"/><path class="open" d="M-24-17L0-38L24-17"/><circle class="seal" cy="4" r="8"/></g></g>';
    }
    return s + '</svg>';
  }

  /* ---- The card on the home panel ---- */
  const html = () => '<section class="journey"><h3 class="wd-sub">' + esc(t('journey.title')) + '</h3><p class="muted small">' + esc(t('journey.intro')) + '</p>' +
    '<button type="button" class="jr-card">' + scene(false) + '<span class="btn primary">' + CQ.art.icon('play') + '<span>' + esc(t('journey.open')) + '</span></span></button></section>';

  /* ---- The big view ---- */
  function open() {
    const d = document.createElement('dialog');
    d.className = 'jr-dialog';
    d.setAttribute('aria-label', t('journey.title'));
    d.innerHTML = '<div class="jr-head"><h2>' + esc(t('journey.title')) + '</h2><span class="sim-tag">' + esc(t('tag.sim')) + '</span>' +
      '<form method="dialog"><button class="btn">' + esc(t('set.close')) + '</button></form></div>' +
      '<div class="jr-body"><div class="jr-stage"><div class="jr-scroll" dir="ltr">' + scene(true) + '</div>' +
      '<p class="jr-legend"><span class="k-open">' + esc(t('journey.plain')) + '</span><span class="k-shut">' + esc(t('journey.sealed')) + '</span><span class="k-foe">' + esc(t('journey.foe')) + '</span></p></div>' +
      '<div class="jr-side"><p class="jr-step" dir="ltr"></p><h3 class="jr-name"></h3><p class="jr-text"></p>' +
      '<button type="button" class="jr-shield" role="switch"><span class="jr-knob"></span><span class="jr-shield-txt"></span></button>' +
      '<div class="jr-result" aria-live="polite"></div>' +
      '<div class="jr-nav"><button type="button" class="btn" data-go="-1">' + esc(t('journey.back')) + '</button>' +
      '<button type="button" class="btn" data-play></button>' +
      '<button type="button" class="btn primary" data-go="1">' + esc(t('journey.next')) + '</button></div></div></div>';
    document.body.appendChild(d);
    d.showModal();

    const $ = s => d.querySelector(s);
    d.querySelectorAll('.iso-label').forEach(g => {
      const b = g.querySelector('text').getBBox(), r = g.querySelector('rect');
      r.setAttribute('x', b.x - 14); r.setAttribute('y', b.y + b.height / 2 - 15); r.setAttribute('width', b.width + 28);
    });

    let n = 1, shield = false, timer = 0, frame = 0;
    let pos = [AT[0][0], AT[0][1] - 150];
    const mail = $('.iso-mail'), foe = $('.iso-foe');
    const place = p => { pos = p; mail.setAttribute('transform', 'translate(' + p[0] + ' ' + p[1] + ')'); };

    function fly(to) {
      cancelAnimationFrame(frame);
      if (!CQ.fx.motion()) { place(to); return; }
      const from = pos, start = performance.now();
      const step = now => {
        const k = Math.min(1, (now - start) / 900), e = k * k * (3 - 2 * k);
        place([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - Math.sin(Math.PI * e) * 60]);
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    function draw() {
      $('.jr-step').textContent = n + ' / 5';
      $('.jr-name').textContent = t('journey.' + n + '.name');
      $('.jr-text').textContent = t('journey.' + n + '.what');
      $('.jr-shield').setAttribute('aria-checked', String(shield));
      $('.jr-shield-txt').textContent = t(shield ? 'journey.on' : 'journey.off');
      $('.jr-result').className = 'jr-result ' + (shield ? 'good' : 'bad');
      $('.jr-result').innerHTML = '<b>' + esc(t(shield ? 'journey.fix' : 'journey.risk')) + '</b><p>' + esc(t('journey.' + n + (shield ? '.fix' : '.risk'))) + '</p>';
      d.querySelectorAll('.iso-place, .iso-label').forEach(g => g.classList.toggle('on', Number(g.dataset.s) === n));
      d.querySelectorAll('.iso-wire').forEach(w => w.classList.toggle('on', Number(w.dataset.wire) <= n));
      foe.setAttribute('transform', 'translate(' + ATTACK_AT[n - 1][0] + ' ' + ATTACK_AT[n - 1][1] + ') scale(.78)');
      foe.classList.toggle('blocked', shield);
      foe.querySelector('.iso-mark text').textContent = shield ? '✕' : '!';
      mail.classList.toggle('sealed', shield);
      d.querySelector('[data-go="-1"]').disabled = n === 1;
      d.querySelector('[data-go="1"]').disabled = n === 5;
      $('[data-play]').textContent = t(timer ? 'journey.pause' : 'journey.play');
    }

    function go(to) {
      n = Math.max(1, Math.min(5, to));
      shield = false;
      draw();
      fly([AT[n - 1][0], AT[n - 1][1] - [150, 232, 205, 215, 165][n - 1]]);
      const sc = $('.jr-scroll');
      sc.scrollLeft = sc.scrollWidth * AT[n - 1][0] / 1000 - sc.clientWidth / 2;
    }
    const pause = () => { clearTimeout(timer); timer = 0; };
    /* Play shows the attack, then the defense, then moves to the next stop. */
    function tick() {
      timer = setTimeout(() => {
        if (!shield) { shield = true; draw(); tick(); }
        else if (n < 5) { go(n + 1); tick(); }
        else { pause(); draw(); }
      }, 4500);
    }

    d.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { pause(); go(n + Number(b.dataset.go)); }));
    $('[data-play]').addEventListener('click', () => {
      if (timer) pause();
      else { if (n === 5 && shield) go(1); tick(); }
      draw();
    });
    $('.jr-shield').addEventListener('click', () => { pause(); shield = !shield; draw(); });
    d.querySelectorAll('.iso-place, .iso-label').forEach(g => g.addEventListener('click', () => { pause(); go(Number(g.dataset.s)); }));
    d.addEventListener('close', () => { pause(); cancelAnimationFrame(frame); d.remove(); });
    go(1);
  }

  function mount(root) {
    const card = root.querySelector('.jr-card');
    if (card) card.addEventListener('click', open);
  }

  return { html, mount };
})();
