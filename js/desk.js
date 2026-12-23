/* CyberQuest: the dashboard panels. Desktop: a fixed grid (map, world, terminal, alerts) where a panel can
   be minimized or maximized, and missions take the whole area. Phones: one panel at a time, picked in the dock. */
CQ.desk = (() => {
  const mq = window.matchMedia('(max-width: 820px)');
  let tab = 'map';

  const desk = () => document.getElementById('desk');
  const win = id => document.querySelector('.win[data-win="' + id + '"]');
  const all = () => Array.from(document.querySelectorAll('.win'));
  const isMobile = () => mq.matches;
  const icon = n => CQ.art.icon(n);

  function syncDock() {
    document.querySelectorAll('#dock [data-open]').forEach(b => {
      const on = b.dataset.open === tab;
      b.setAttribute('aria-pressed', String(on));
      if (on) b.classList.remove('ping');
    });
  }

  function setTab(id) {
    tab = id;
    all().forEach(w => w.classList.toggle('tab-on', w.dataset.win === id));
    syncDock();
  }

  /* Bottom row: when both panels are minimized the top row takes the space. */
  function syncRows() {
    desk().classList.toggle('bottom-min', win('term').classList.contains('min') && win('feed').classList.contains('min'));
  }

  function minimize(id, on) {
    const w = win(id);
    const b = w.querySelector('[data-min]');
    if (!b) return;
    if (on && w.classList.contains('max')) maximize(id, false);
    w.classList.toggle('min', on);
    b.setAttribute('aria-label', (on ? 'Show ' : 'Minimize ') + 'this panel');
    b.setAttribute('aria-expanded', String(!on));
    if (!on) w.querySelector('.win-bar').classList.remove('ping');
    syncRows();
  }

  /* Maximize a panel over the whole dashboard. The "ops" panel is maximized while a mission or a full screen runs. */
  function maximize(id, on) {
    const w = win(id);
    if (on && w.classList.contains('min')) minimize(id, false);
    w.classList.toggle('max', on);
    desk().classList.toggle('has-max', all().some(x => x.classList.contains('max')));
    const b = w.querySelector('[data-max]');
    if (b) {
      b.setAttribute('aria-label', (on ? 'Restore ' : 'Maximize ') + 'this panel');
      b.innerHTML = icon(on ? 'restore' : 'max');
    }
    if (on) all().forEach(x => { if (x !== w && x.classList.contains('max')) maximize(x.dataset.win, false); });
  }

  /* Show a panel (on phones: switch to its tab). */
  function open(id) {
    const w = win(id);
    if (!w) return;
    if (w.classList.contains('min')) minimize(id, false);
    if (!isMobile() && id !== 'ops' && win('ops').classList.contains('max')) maximize('ops', false);
    if (isMobile()) { setTab(id); window.scrollTo(0, 0); }
    if (CQ.fx.motion()) {
      w.classList.remove('flash');
      void w.offsetWidth;
      w.classList.add('flash');
    }
  }

  function isOpen(id) {
    const w = win(id);
    if (isMobile()) return tab === id;
    if (w.classList.contains('min')) return false;
    const big = all().find(x => x.classList.contains('max'));
    return !big || big === w;
  }

  /* Flag a panel that got something important while you could not see it. */
  function ping(id) {
    if (isOpen(id)) return;
    if (isMobile()) document.querySelector('#dock [data-open="' + id + '"]').classList.add('ping');
    else win(id).querySelector('.win-bar').classList.add('ping');
  }

  function mode() {
    if (isMobile()) setTab(tab); else all().forEach(w => w.classList.remove('tab-on'));
    syncDock();
  }

  function init() {
    all().forEach(w => {
      const id = w.dataset.win;
      const min = w.querySelector('[data-min]');
      const max = w.querySelector('[data-max]');
      if (min) { min.innerHTML = icon('min'); min.addEventListener('click', () => minimize(id, !w.classList.contains('min'))); }
      if (max) { max.innerHTML = icon('max'); max.addEventListener('click', () => maximize(id, !w.classList.contains('max'))); }
      w.querySelector('.win-bar').addEventListener('dblclick', e => {
        if (!isMobile() && max && !e.target.closest('button,a')) maximize(id, !w.classList.contains('max'));
      });
    });
    document.querySelectorAll('#dock [data-open]').forEach(b => b.addEventListener('click', () => open(b.dataset.open)));
    mq.addEventListener('change', mode);
    mode();
  }

  return { init, open, maximize, minimize, isMobile, isOpen, ping };
})();
