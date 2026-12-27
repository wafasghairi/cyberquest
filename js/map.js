/* CyberQuest: the Learning Worlds map: 8 nodes on a night-side globe (locked, open, secured). */
CQ.map = (() => {
  const esc = s => CQ.ui.esc(s);
  // Pedestal centres in % of the map: top row left to right, bottom row right to left.
  const POS = [[14, 24], [38, 17], [62, 15], [86, 21], [86, 60], [62, 63], [38, 58], [14, 63]];
  let selected = 1;
  let globe = '';

  function stateOf(n) {
    if (CQ.state.get().bosses['w' + n]) return 'done';
    return CQ.progress.worldUnlocked(n) ? 'open' : 'locked';
  }

  /* The globe is drawn once: a horizon arc, grid lines and "city lights" where a simple noise says there is land. */
  function drawGlobe() {
    if (globe) return globe;
    const cx = 500, cy = 980, r = 860;
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const land = (x, y) => Math.sin(x * 0.011) * Math.cos(y * 0.019) + Math.sin(x * 0.023 + y * 0.007) * 0.7 + Math.cos(x * 0.004 - y * 0.013) * 0.6;
    let dots = '';
    for (let y = 130; y < 500; y += 7) {
      for (let x = 0; x < 1000; x += 7) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy > r * r) continue;
        const v = land(x, y);
        if (v < 0.55) continue;
        const b = rnd();
        if (b < 0.35) continue;
        const hot = v > 1.1 && b > 0.8;
        dots += '<circle cx="' + (x + rnd() * 4 - 2).toFixed(1) + '" cy="' + (y + rnd() * 4 - 2).toFixed(1) + '" r="' + (hot ? 1.6 : 0.9) + '" class="' + (hot ? 'city hot' : 'city') + '"/>';
      }
    }
    let grid = '';
    for (let i = 1; i <= 5; i++) grid += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (r * i / 5.2) + '" ry="' + r + '" class="grid"/>';
    for (let i = 1; i <= 5; i++) grid += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - i * 70) + '" class="grid"/>';
    globe = '<svg class="globe" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="globe-fill" cx=".5" cy=".15" r=".9"><stop offset="0" stop-color="#0E2A22"/><stop offset=".6" stop-color="#081613"/><stop offset="1" stop-color="#050B09"/></radialGradient>' +
      '<radialGradient id="globe-haze" cx=".5" cy="1" r=".75"><stop offset=".72" stop-color="rgba(57,255,136,0)"/><stop offset=".8" stop-color="rgba(57,255,136,.18)"/><stop offset=".86" stop-color="rgba(57,255,136,0)"/></radialGradient>' +
      '<clipPath id="globe-clip"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '"/></clipPath></defs>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 60) + '" fill="url(#globe-haze)"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#globe-fill)"/>' +
      '<g clip-path="url(#globe-clip)">' + grid + dots + '</g>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="rim"/></svg>';
    return globe;
  }

  function render() {
    const worlds = CQ.data.worlds;
    const links = worlds.slice(0, -1).map((w, i) => {
      const a = POS[i], b = POS[i + 1];
      const vertical = Math.abs(a[0] - b[0]) < 5;
      const mx = (a[0] + b[0]) / 2 + (vertical ? 6 : 0);
      const my = (a[1] + b[1]) / 2 - (vertical ? 0 : 7);
      const next = stateOf(w.n + 1);
      const cls = next !== 'locked' ? 'live' : stateOf(w.n) !== 'locked' ? 'next' : '';
      return '<path class="link ' + cls + '" d="M' + a[0] + ' ' + a[1] + ' Q' + mx + ' ' + my + ' ' + b[0] + ' ' + b[1] + '"/>';
    }).join('');

    const nodes = worlds.map((w, i) => {
      const st = stateOf(w.n);
      const list = CQ.progress.missionsOf(w.n);
      const done = CQ.progress.doneCount(w.n);
      const t = CQ.i18n.t;
      const name = CQ.hub.worldName(w);
      const meta = st === 'done' ? t('map.metaDone') : st === 'open' ? t('map.metaOpen', { done, total: list.length }) : t('map.metaLocked');
      const label = t('map.aria', { n: w.n, name, state: st === 'done' ? t('map.metaDone') : st === 'open' ? t('map.stOpen', { done, total: list.length }) : t('map.metaLocked') });
      const top = st === 'locked' ? CQ.art.icon('lock') : st === 'done' ? CQ.art.icon('check') : CQ.art.world(w.n);
      return '<button type="button" class="node is-' + st + (w.n === selected ? ' is-selected' : '') + '" data-world="' + w.n + '"' +
        ' style="--x:' + POS[i][0] + '%;--y:' + POS[i][1] + '%" aria-label="' + esc(label) + '">' +
        '<span class="pedestal"><span class="beam"></span><span class="ped-top">' + top + '</span><span class="ped-base"></span></span>' +
        '<span class="node-card"><span class="node-name">' + String(w.n).padStart(2, '0') + '. ' + esc(name) + '</span>' +
        '<span class="node-meta">' + meta + '</span></span></button>';
    }).join('');

    const box = document.getElementById('map');
    box.innerHTML = '<div class="netmap">' + drawGlobe() + '<svg class="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + links + '</svg>' + nodes + '</div>';
    box.querySelectorAll('.node').forEach(b => b.addEventListener('click', () => CQ.hub.world(Number(b.dataset.world))));

    const secured = worlds.filter(w => stateOf(w.n) === 'done').length;
    document.getElementById('map-count').innerHTML = '<span>' + esc(CQ.i18n.t('map.secured', { n: secured, total: worlds.length })) + '</span>' +
      '<span class="mini-bar" aria-hidden="true"><span style="width:' + Math.round(secured / worlds.length * 100) + '%"></span></span>';
  }

  function select(n) {
    selected = n;
    document.querySelectorAll('#map .node').forEach(b => b.classList.toggle('is-selected', Number(b.dataset.world) === n));
  }

  return { render, select, stateOf };
})();
