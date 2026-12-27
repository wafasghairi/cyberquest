/* CyberQuest: visual effects: motion check, glitch, number counter, "connecting to target" */
CQ.fx = (() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* True when animations are allowed by the player AND the device. */
  const motion = () => CQ.state.get().settings.motion && !reduce.matches;

  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* Restart a CSS animation class on an element. */
  function glitch(el, cls) {
    if (!el || !motion()) return;
    const c = cls || 'fail-glitch';
    el.classList.remove(c);
    void el.offsetWidth;
    el.classList.add(c);
    setTimeout(() => el.classList.remove(c), 600);
  }

  /* Count a number up from 0 inside an element. */
  function counter(el, to, ms) {
    if (!motion() || to <= 0) { el.textContent = String(to); return; }
    const dur = ms || 1200;
    const start = performance.now();
    function step(t) {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) { CQ.audio.play('key'); requestAnimationFrame(step); }
    }
    requestAnimationFrame(step);
  }

  /* Short animation before a mission. Any click or key skips it. */
  function connect(mission) {
    if (!motion()) return Promise.resolve();
    return new Promise(resolve => {
      const el = CQ.ui.show('<div class="connect"><span class="label">' + CQ.ui.esc(CQ.i18n.t('fx.link')) + '</span>' +
        '<div class="connect-lines" aria-live="polite" dir="ltr"></div><div class="cbar"><span></span></div>' +
        '<p class="small muted">' + CQ.ui.esc(CQ.i18n.t('fx.skip')) + '</p></div>', CQ.i18n.t('m.title') + ' · ' + mission.title);
      const lines = [
        ['> target: training-range.halcyon-freight.example', ''],
        ['> type: SIMULATED TARGET (no real machine)', 'warn'],
        ['> opening secure channel ...', ''],
        ['> handshake ................ OK', ''],
        ['> CONNECTED', '']
      ];
      const box = el.querySelector('.connect-lines');
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        document.removeEventListener('keydown', finish, true);
        el.removeEventListener('click', finish);
        resolve();
      };
      document.addEventListener('keydown', finish, true);
      el.addEventListener('click', finish);
      CQ.audio.play('connect');
      const bar = el.querySelector('.cbar span');
      requestAnimationFrame(() => { bar.style.width = '100%'; }); // safe even if the screen has changed meanwhile
      lines.forEach((l, i) => setTimeout(() => {
        if (done) return;
        const p = document.createElement('p');
        p.textContent = l[0];
        if (l[1]) p.className = l[1];
        box.appendChild(p);
      }, i * 280));
      setTimeout(finish, 1650);
    });
  }

  return { motion, wait, glitch, counter, connect };
})();
