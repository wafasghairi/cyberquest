/* CyberQuest: live terminal. Commands: help, missions, start, profile, theme, clear (+ map, setup, glossary, settings). */
CQ.term = (() => {
  let out, input;
  const history = [];
  let hpos = 0;
  const queue = [];
  let busy = false;

  /* Lines are typed out quickly when animations are on. */
  function print(text, cls) {
    queue.push({ text: String(text), cls: cls || '' });
    if (!busy) flush();
  }

  function flush() {
    const item = queue.shift();
    if (!item) { busy = false; return; }
    busy = true;
    const p = document.createElement('p');
    if (item.cls) p.className = item.cls;
    out.appendChild(p);
    if (!CQ.fx.motion() || item.text.length < 2) {
      p.textContent = item.text;
      out.scrollTop = out.scrollHeight;
      flush();
      return;
    }
    let i = 0;
    (function type() {
      i = Math.min(item.text.length, i + 4);
      p.textContent = item.text.slice(0, i);
      out.scrollTop = out.scrollHeight;
      if (i < item.text.length) setTimeout(type, 12); else flush();
    })();
  }

  const lines = arr => arr.forEach(l => print(l[0], l[1]));

  /* Every mission in open worlds, numbered for "start N". */
  function openMissions() {
    const list = [];
    CQ.data.worlds.forEach(w => { if (CQ.progress.worldUnlocked(w.n)) CQ.progress.missionsOf(w.n).forEach(m => list.push(m)); });
    return list;
  }

  const COMMANDS = {
    help: {
      about: 'list the commands',
      run() {
        print('Available commands:', 'ok');
        Object.keys(COMMANDS).forEach(k => print('  ' + k.padEnd(10) + COMMANDS[k].about));
        print('Tip: arrow up/down for history, Tab to complete.', 'dim');
      }
    },
    missions: {
      about: 'list missions you can see',
      run() {
        const list = openMissions();
        if (!list.length) { print('No missions loaded.', 'err'); return; }
        list.forEach((m, i) => {
          const rec = CQ.state.get().missions[m.id];
          const st = rec ? 'DONE ' + rec.best + '%' : CQ.progress.missionUnlocked(m.id) ? 'READY' : 'LOCKED';
          print('  [' + (i + 1) + '] ' + m.id.padEnd(8) + st.padEnd(10) + m.title, rec ? 'ok' : st === 'LOCKED' ? 'dim' : '');
        });
        print('Start one with: start 1   or   start ' + list[0].id, 'dim');
      }
    },
    start: {
      about: 'start a mission: start, start 1, start w1-m1',
      run(arg) {
        const list = openMissions();
        let m;
        if (!arg) m = list.find(x => CQ.progress.missionUnlocked(x.id) && !CQ.progress.completed(x.id)) || list.find(x => CQ.progress.missionUnlocked(x.id));
        else if (/^\d+$/.test(arg)) m = list[Number(arg) - 1];
        else m = CQ.missions[arg.toLowerCase()];
        if (!m) { print('No mission "' + arg + '". Type: missions', 'err'); return; }
        if (!CQ.progress.missionUnlocked(m.id)) { print('Access denied: ' + m.title + ' is locked. Finish the mission before it.', 'err'); return; }
        print('Connecting to training target for "' + m.title + '"...', 'ok');
        CQ.mission.start(m.id);
      }
    },
    profile: {
      about: 'your codename, rank, XP and badges',
      run() {
        const s = CQ.state.get();
        const r = CQ.progress.rank(s.xp);
        const badges = CQ.data.badges.filter(b => s.badges.includes(b.id)).map(b => b.name);
        lines([
          ['  agent     ' + (s.codename || '-'), 'ok'],
          ['  rank      ' + r.current.name],
          ['  xp        ' + s.xp + (r.next ? '  (' + (r.next.xp - s.xp) + ' to ' + r.next.name + ')' : '')],
          ['  missions  ' + Object.keys(s.missions).length + ' completed'],
          ['  badges    ' + (badges.length ? badges.join(', ') : 'none yet')]
        ]);
      }
    },
    theme: {
      about: 'accent colour: theme green | cyan | violet',
      run(arg) {
        const themes = CQ.state.THEMES;
        if (!arg) { print('Current theme: ' + CQ.state.get().settings.theme + '. Options: ' + themes.join(', ')); return; }
        if (!themes.includes(arg.toLowerCase())) { print('Unknown theme. Options: ' + themes.join(', '), 'err'); return; }
        CQ.state.get().settings.theme = arg.toLowerCase();
        CQ.state.save();
        CQ.settings.apply();
        print('Theme set to ' + arg.toLowerCase() + '.', 'ok');
      }
    },
    clear: { about: 'clear the terminal', run() { queue.length = 0; out.innerHTML = ''; } },
    map: { about: 'open the network map', run() { CQ.desk.open('map'); print('Map opened.', 'ok'); } },
    setup: { about: 'guides for real Linux and virtual machines', run() { CQ.guide.list(); print('Real Lab opened.', 'ok'); } },
    glossary: { about: 'open the glossary', run() { CQ.ui.glossaryScreen(); print('Glossary opened.', 'ok'); } },
    settings: { about: 'sound, animations, matrix rain', run() { CQ.settings.open(); } }
  };

  function run(raw) {
    const text = raw.trim();
    const p = document.createElement('p');
    p.className = 'cmd';
    p.innerHTML = '<b></b> ';
    p.querySelector('b').textContent = promptText();
    p.appendChild(document.createTextNode(text));
    out.appendChild(p);
    out.scrollTop = out.scrollHeight;
    if (!text) return;
    history.push(text);
    hpos = history.length;
    const [name, ...rest] = text.split(/\s+/);
    const cmd = COMMANDS[name.toLowerCase()];
    if (!cmd) { print('command not found: ' + name + '. Type help.', 'err'); CQ.audio.play('bad'); return; }
    cmd.run(rest.join(' '));
  }

  const promptText = () => (CQ.state.get().codename || 'agent').toLowerCase() + '@halcyon-soc:~$';
  function setPrompt() { document.getElementById('term-prompt').textContent = promptText(); }

  function init() {
    out = document.getElementById('term-out');
    input = document.getElementById('term-input');
    setPrompt();
    document.getElementById('term-form').addEventListener('submit', e => {
      e.preventDefault();
      run(input.value);
      input.value = '';
    });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' && history.length) { hpos = Math.max(0, hpos - 1); input.value = history[hpos]; e.preventDefault(); }
      else if (e.key === 'ArrowDown' && history.length) { hpos = Math.min(history.length, hpos + 1); input.value = history[hpos] || ''; e.preventDefault(); }
      else if (e.key === 'Tab' && input.value && !input.value.includes(' ')) {
        const hit = Object.keys(COMMANDS).find(k => k.startsWith(input.value.toLowerCase()));
        if (hit) { input.value = hit + ' '; e.preventDefault(); }
      } else if (e.key.length === 1) CQ.audio.play('key');
    });
    // Clicking empty terminal space puts the cursor in the input.
    document.getElementById('term').addEventListener('click', e => {
      if (!window.getSelection().toString() && !e.target.closest('button, a')) input.focus({ preventScroll: true });
    });
  }

  function greet() {
    setPrompt();
    lines([
      ['HALCYON-SOC training shell (simulated). Nothing here reaches a real system.', 'dim'],
      ['Welcome, ' + (CQ.state.get().codename || 'agent') + '. Type help to see commands.', 'ok']
    ]);
  }

  return { init, greet, print, setPrompt };
})();
