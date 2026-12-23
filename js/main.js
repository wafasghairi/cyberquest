/* CyberQuest: start-up. Loaded last. */
(async () => {
  CQ.state.load();
  CQ.settings.apply();
  CQ.settings.bind();
  CQ.art.paint();
  document.getElementById('side-art').innerHTML = CQ.art.FIGURE;
  CQ.desk.init();

  document.getElementById('btn-home').addEventListener('click', () => CQ.hub.show());
  document.getElementById('btn-guide').addEventListener('click', () => { CQ.desk.maximize('ops', true); CQ.guide.list(); });
  document.getElementById('btn-glossary').addEventListener('click', () => CQ.ui.glossaryScreen());

  // Agent menu under the avatar: Profile, Achievements, Settings, Sign out.
  const whoBtn = document.getElementById('btn-profile');
  const whoMenu = document.getElementById('who-menu');
  const menu = on => {
    whoMenu.hidden = !on;
    whoBtn.setAttribute('aria-expanded', String(on));
    if (on) whoMenu.querySelector('button:not([hidden])').focus();
  };
  whoBtn.addEventListener('click', () => menu(whoMenu.hidden));
  whoMenu.addEventListener('click', e => { if (e.target.closest('button')) menu(false); });
  document.addEventListener('click', e => { if (!whoMenu.hidden && !e.target.closest('.who-wrap')) menu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !whoMenu.hidden) { menu(false); whoBtn.focus(); } });
  document.getElementById('menu-settings').addEventListener('click', () => CQ.settings.open());
  document.getElementById('menu-signout').addEventListener('click', () => CQ.cloud.signOut());

  // Soft click sound for every button (only if sound is on).
  document.addEventListener('click', e => { if (e.target.closest('button')) CQ.audio.play('click'); }, true);

  // Live clock in the top bar.
  const clock = document.getElementById('clock');
  const tick = () => {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    clock.dateTime = now.toISOString();
  };
  tick();
  setInterval(tick, 1000);

  await CQ.loader.loadMissions();
  CQ.term.init();
  CQ.feed.init();
  CQ.rain.init();
  CQ.hub.show();

  await CQ.boot.run();

  // Signing in may have loaded another save: redraw everything with it.
  CQ.settings.apply();
  CQ.hub.show();
  CQ.term.greet();
  CQ.feed.game('Agent ' + CQ.state.get().codename + ' signed in to the training network.');
})();
