/* CyberQuest: opening sequence. Full boot for new players, about 2 seconds for returning ones.
   Any key or tap skips the typing (but never skips choosing a codename). */
CQ.boot = (() => {
  const FULL = [
    'HALCYON-SOC BIOS v2.6 ............... OK',
    'Memory check ........................ OK',
    'Loading training kernel ............. OK',
    'Mounting /training (SIMULATION) ..... OK',
    'Starting network sensors ............ OK',
    'Linking to Halcyon Freight SOC ...... OK',
    'Verifying recruit credentials ....... OK'
  ];
  const SHORT = ['Resuming session ........ OK', 'Verifying credentials ... OK'];

  const WANTED = 'cyberquest.wanted'; // the mission a visitor asked for, started once they are signed in

  /* The sign-in panel on its own, opened by a visitor who decided to join: from the top bar, or by
     starting a mission. */
  async function signIn(mission) {
    const why = document.getElementById('auth-why');
    why.hidden = !mission;
    try { if (mission) sessionStorage.setItem(WANTED, mission); else sessionStorage.removeItem(WANTED); } catch (e) { /* storage blocked */ }
    const root = document.getElementById('boot');
    root.querySelectorAll('.boot-lines, .granted, .boot-name, .boot-greet, .boot-skip').forEach(el => { el.hidden = true; });
    root.classList.remove('out');
    root.hidden = false;
    const how = await CQ.cloud.gate();
    if (how === 'signed-in') { location.reload(); return; } // start again, now with the online save
    root.hidden = true;
    if (how === 'offline') resume(); else wanted(); // the account service is down: let them play; otherwise forget
  }

  /* The mission asked for before signing in, if any. It is forgotten once read. */
  function wanted() {
    try {
      const id = sessionStorage.getItem(WANTED);
      sessionStorage.removeItem(WANTED);
      return id;
    } catch (e) { return null; }
  }
  function resume() {
    const id = wanted();
    if (id) CQ.mission.start(id);
  }

  function run() {
    return new Promise(resolve => {
      const root = document.getElementById('boot');
      // A visitor sees the site first: no start-up screen until they ask to sign in.
      if (!CQ.cloud.needsGate() && (CQ.cloud.configured() || !CQ.state.get().codename)) { root.hidden = true; resolve(); return; }
      const out = root.querySelector('.boot-lines');
      const granted = root.querySelector('.granted');
      const form = document.getElementById('boot-name');
      const greet = root.querySelector('.boot-greet');
      const skipNote = root.querySelector('.boot-skip');
      let returning = !!CQ.state.get().codename;
      const motion = CQ.fx.motion();
      let skipped = !motion;
      let asking = false;

      const wait = ms => (skipped ? Promise.resolve() : CQ.fx.wait(ms));
      const skip = e => {
        if (asking) return;
        if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
        skipped = true;
      };
      document.addEventListener('keydown', skip);
      root.addEventListener('pointerdown', skip);

      async function type(text, speed) {
        const p = document.createElement('p');
        out.appendChild(p);
        for (let i = 1; i <= text.length; i++) {
          if (skipped) { p.textContent = text; return; }
          p.textContent = text.slice(0, i);
          if (i % 3 === 0) CQ.audio.play('key');
          await CQ.fx.wait(speed);
        }
      }

      function askName() {
        return new Promise(done => {
          asking = true;
          skipNote.hidden = true;
          form.hidden = false;
          const input = document.getElementById('codename-input');
          const error = form.querySelector('.boot-error');
          input.focus();
          form.addEventListener('submit', function onSubmit(e) {
            e.preventDefault();
            if (!CQ.state.setCodename(input.value)) {
              error.textContent = CQ.i18n.t('boot.codenameBad');
              CQ.audio.play('bad');
              return;
            }
            form.removeEventListener('submit', onSubmit);
            form.hidden = true;
            asking = false;
            skipped = !motion; // show the greeting even if the boot was skipped
            done();
          });
        });
      }

      (async () => {
        const lines = returning ? SHORT : FULL;
        for (const l of lines.slice(0, -1)) {
          await type(l, returning ? 7 : 16);
          await wait(returning ? 40 : 90);
        }
        // Online accounts: sign in here (does nothing when accounts are not set up).
        asking = true;
        skipNote.hidden = true;
        const how = await CQ.cloud.gate();
        asking = false;
        if (how === 'guest') { root.hidden = true; resolve(); return; }
        returning = !!CQ.state.get().codename;
        await type(lines[lines.length - 1], returning ? 7 : 16);
        await wait(returning ? 40 : 90);
        granted.hidden = false;
        CQ.audio.play('granted');
        await wait(returning ? 550 : 1100);
        if (!returning) await askName();
        greet.hidden = false;
        greet.textContent = CQ.i18n.t(returning ? 'boot.welcomeBack' : 'boot.welcome', { name: CQ.state.get().codename });
        await wait(returning ? 600 : 1200);

        document.removeEventListener('keydown', skip);
        root.removeEventListener('pointerdown', skip);
        root.classList.add('out');
        setTimeout(() => { root.hidden = true; resolve(); }, motion ? 400 : 0);
      })();
    });
  }

  return { run, signIn, resume };
})();
