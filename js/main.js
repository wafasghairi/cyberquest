/* CyberQuest: start-up. Loaded last. */
(async () => {
  CQ.state.load();
  CQ.settings.apply();
  CQ.settings.bind();
  CQ.art.paint();
  CQ.i18n.bind();
  document.getElementById('side-art').innerHTML = CQ.art.FIGURE;
  CQ.desk.init();

  // Changing the language redraws whatever is on screen (a running mission goes back to its world).
  let ready = false;
  CQ.i18n.onChange(() => {
    CQ.ui.player();
    CQ.desk.relabel();
    if (ready && !CQ.mission.running()) CQ.screens.refresh();
  });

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

  await CQ.loader.loadMissions();
  CQ.term.init();
  CQ.feed.init();
  CQ.rain.init();
  CQ.hub.show();

  await CQ.boot.run();

  const join = document.getElementById('btn-signin');
  join.hidden = !CQ.cloud.configured() || !!CQ.cloud.user();
  join.addEventListener('click', () => CQ.boot.signIn());

  // Signing in may have loaded another save: redraw everything with it.
  CQ.settings.apply();
  CQ.hub.show();
  ready = true;
  CQ.term.greet();
  if (CQ.state.get().codename) CQ.feed.game(CQ.i18n.t('feed.signedIn', { who: CQ.state.get().codename }));
  if (CQ.cloud.user()) CQ.boot.resume();
})();
