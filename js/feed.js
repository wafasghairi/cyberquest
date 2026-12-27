/* CyberQuest: side feed of fictional security alerts, plus your own game events */
CQ.feed = (() => {
  const MAX = 30;
  let list = null;
  let order = [];
  let pos = 0;

  const time = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  function push(lvl, text, quiet) {
    if (!list) return;
    const li = document.createElement('li');
    li.className = lvl + (quiet ? '' : ' new');
    const tag = { info: 'INFO', warn: 'WARN', crit: 'CRIT', game: 'YOU' }[lvl] || 'INFO';
    li.innerHTML = '<time></time><span class="lvl">' + tag + '</span><span class="msg"></span>';
    li.querySelector('time').textContent = time();
    li.querySelector('.msg').textContent = text;
    list.prepend(li);
    while (list.children.length > MAX) list.lastChild.remove();
    if (!quiet && lvl === 'crit') { CQ.audio.play('alert'); CQ.desk.ping('feed'); }
  }

  function randomAlert(quiet) {
    if (pos >= order.length) { order.sort(() => Math.random() - 0.5); pos = 0; }
    const found = CQ.data.alerts[order[pos++]], a = { lvl: found.lvl, text: CQ.missionI18n.tx(found.text) };
    push(a.lvl, a.text, quiet);
  }

  function schedule() {
    setTimeout(() => {
      if (!document.hidden) randomAlert(false);
      schedule();
    }, 7000 + Math.random() * 7000);
  }

  function init() {
    list = document.getElementById('feed');
    order = CQ.data.alerts.map((a, i) => i).sort(() => Math.random() - 0.5);
    for (let i = 0; i < 4; i++) randomAlert(true);
    schedule();
  }

  /* Events from your own play (mission start, results, badges). */
  const game = text => push('game', text);

  return { init, push, game };
})();
